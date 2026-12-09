"""The live copy (dist/site) loads its big data file in the background; games that need it still open (Dec 9 2026)."""
import os, sys, glob
sys.path.insert(0, os.path.dirname(__file__))
from tlib import launch, ROOT
from playwright.sync_api import sync_playwright
SITE = os.path.join(ROOT, 'dist', 'site')
def serve(r, delay=0):
    path = r.request.url.split('gamehub.test', 1)[1].split('?')[0]
    f = os.path.join(SITE, path.lstrip('/'))
    if path.startswith('/d/') and os.path.isfile(f):
        return r.fulfill(path=f, content_type='application/javascript')
    r.fulfill(path=os.path.join(SITE, 'index.html'), content_type='text/html')
bad = []
with sync_playwright() as p:
    br = launch(p)
    for slow in (False, True):
        ctx = br.new_context(viewport={'width': 1280, 'height': 800})
        ctx.route('https://*.supabase.co/**', lambda r: r.abort())
        ctx.route('https://cdn.jsdelivr.net/npm/@supabase/**', lambda r: r.abort())
        held = []
        def h(r):
            if slow and '/d/' in r.request.url and not held: held.append(r); return
            serve(r)
        ctx.route('http://gamehub.test/**', h)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://gamehub.test/', wait_until='domcontentloaded'); pg.wait_for_timeout(1500)
        if slow:
            pg.evaluate("openGame('trivia')"); pg.wait_for_timeout(300)
            txt = pg.inner_text('#game-root')
            if 'LOADING' not in txt: bad.append('no loading box: ' + txt[:80])
            serve(held[0]); pg.wait_for_timeout(1500)
        for g in ['trivia', 'digdeep', 'casefiles', 'doodle', 'funny', 'chess', 'uno' if False else 'colorclash']:
            pg.evaluate(f"openGame('{g}')"); pg.wait_for_timeout(900)
            if not pg.evaluate("!!document.querySelector('#game-root #gs-wrap, #game-root .setup, #game-root [data-mode], #game-root #su-go')"):
                bad.append(f'{g} did not open (slow={slow}): ' + pg.inner_text('#game-root')[:80])
        ok = pg.evaluate("[PS_DATA.ready, (window.TRIVIA_Q||[]).length, (window.CASE_DEFS||[]).length, !!window.SFX_FILES, !!window.HOWTO_SCRIPT]")
        print('slow' if slow else 'fast', ok)
        if not ok[0] or ok[1] < 500 or ok[2] < 3 or not ok[3] or not ok[4]: bad.append('data missing ' + str(ok))
        bad += errs
        ctx.close()
    br.close()
print('PASS' if not bad else 'FAIL\n' + '\n'.join(bad))
