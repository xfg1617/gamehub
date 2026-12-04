"""Owner X-ray, Where Am I?: the panel names the place and "Pin + guess" scores almost full points. Prints no place names."""
import sys, os; sys.path.insert(0, 'test')
from tlib import *
fails = []
def check(ok, what): print('PASS' if ok else 'FAIL', what); fails.append(what) if not ok else None
with sync_playwright() as p:
    br = launch(p); ctx = br.new_context(viewport={'width': 1440, 'height': 900}); ctx.add_init_script("window.__ownerTools = true;")
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + os.path.abspath('dist/gamehub.html')); pg.wait_for_timeout(2200)
    pg.evaluate("openGame('geo')"); pg.wait_for_timeout(500)
    pg.evaluate("(() => { const s = document.querySelector('[data-mode=\"solo\"],[data-mode=\"local\"]'); s && s.click(); })()"); pg.wait_for_timeout(200)
    if pg.query_selector('#su-go'): pg.click('#su-go')
    pg.wait_for_function("GAME_MODS.geo.engine.G && GAME_MODS.geo.engine.G.open", timeout=60000)
    pg.click('.ow-chip'); pg.wait_for_timeout(900)
    ok = pg.evaluate("(() => { const G = GAME_MODS.geo.engine.G, p = G.places[G.ri]; return document.querySelector('#ow-pop').textContent.includes(p.name); })()")
    check(ok, 'the panel names the right place')
    pg.locator('#ow-pop').screenshot(path='test/shots/ow_geo.png')
    pg.click('[data-ow="geo-send"]')
    pg.wait_for_function("GAME_MODS.geo.engine.G.reveal", timeout=60000)
    pts = pg.evaluate("(() => { const G = GAME_MODS.geo.engine.G; return G.reveal.res[G.me].pts; })()")
    check(pts >= 4900, f'Pin + guess scores almost full points ({pts})')
    check(not errs, f'no page errors {errs[:3]}')
    br.close()
print('FAILS:', fails if fails else 'none')
