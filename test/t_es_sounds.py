"""Era Siege real sounds (Dec 2026): the recordings (es*.mp3) are in the page, decode, and are what the battle plays."""
import sys, time; sys.path.insert(0, 'test')
from tlib import *
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
with sync_playwright() as p:
    br = launch(p); pg = open_page(br, 1440, 900)
    names = pg.evaluate("Object.keys(window.SFX_FILES || {}).filter(n => n.startsWith('es'))")
    print('   recordings:', sorted(names))
    need = ['esclang', 'esthud', 'esbow', 'essling', 'esmusket', 'escannon', 'esboom', 'escoin', 'esdrum', 'escrumble', 'eshorn', 'esgallop', 'estrumpet', 'eshammer', 'esrock', 'escclub', 'escstone', 'escgrunt', 'esccry', 'escdrum', 'escstomp', 'escslide']
    check(all(n in names for n in need), 'all Era Siege recordings are built into the page')
    pg.mouse.click(5, 5); pg.wait_for_timeout(2500)   # first tap: sound starts and the recordings are decoded
    pg.evaluate("""(() => { window.__played = {}; const o = window.realSnd; window.realSnd = (n, ...a) => { const ok = o(n, ...a); if (n.startsWith('es')) window.__played[n] = (window.__played[n] || 0) + (ok ? 1 : 0); return ok; }; })()""")
    pg.evaluate("window.__esBoth = 'hard'; window.__esFast = 6;")
    pg.evaluate("openGame('erasiege')"); pg.wait_for_timeout(600)
    pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play)/i.test(x.textContent)); b && b.click(); })()")
    pg.wait_for_timeout(25000)
    played = pg.evaluate("window.__played")
    print('   played:', played)
    check(sum(played.values()) > 20, 'the battle plays the recordings (not the made-up sounds)')
    check(len([k for k, v in played.items() if v]) >= 6, 'many different recordings are used')
    cave = [k for k in ('escclub', 'escstone', 'escgrunt', 'escstomp', 'escdrum', 'esccry', 'escslide') if played.get(k)]
    print('   cave era sounds heard:', cave)
    check(len(cave) >= 3, 'the Cave era uses its own sounds (clubs, stones, cavemen, mammoths...)')
    check(not pg.errs, 'no page errors: %s' % pg.errs[:3])
    br.close()
print('ALL PASS' if not fails else f'{len(fails)} FAILED')
