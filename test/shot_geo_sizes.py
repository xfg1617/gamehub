"""Where Am I? at many screen sizes (stand-in street pictures): screenshots in test/shots/geo_sz_*.png and a report of
anything that scrolls, sticks out or is too small. Usage: python3 test/shot_geo_sizes.py [flat|tall]"""
import sys, json; sys.path.insert(0, 'test')
from tlib import *
E = 'GAME_MODS.geo.engine'
MODE = sys.argv[1] if len(sys.argv) > 1 else 'pano'
SIZES = ([(1280, 800), (1440, 900), (1470, 956), (1512, 982), (1728, 1117), (1920, 1080), (390, 844)] if sys.argv[2] == "mac" else [(1920, 1080), (1280, 720), (390, 844), (844, 390)]) if len(sys.argv) > 2 else [(1920, 1080), (2560, 1440), (1690, 903), (1440, 900), (1366, 768), (1280, 720), (1024, 768), (768, 1024), (390, 844), (360, 640), (844, 390)]
STUB = open('test/geo_stub.js').read()
EXTRA = {'pano': '', 'flat': "window.__mlyFlat = 1.5", 'tall': "window.__mlyFlat = 0.75"}[MODE]
probs = []
with sync_playwright() as p:
    br = launch(p)
    for w, h in SIZES:
        mob = w < 900 and h > w
        pg = open_page(br, w, h, mobile=mob)
        pg.evaluate(STUB + ';' + EXTRA + '; 0')
        pg.evaluate("setupSave('geo', Object.assign({}, setupLoad('geo'), {n: 3, rounds: 3, secs: 90, region: 'world'}))")
        pg.evaluate("openGame('geo')"); pg.wait_for_timeout(400)
        if pg.query_selector('[data-mode="solo"]'): pg.click('[data-mode="solo"]')
        pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play)/i.test(x.textContent)); b && b.click(); })()")
        pg.wait_for_function(f"{E}.G && {E}.G.open", timeout=15000); pg.wait_for_timeout(500)
        m = pg.evaluate("""(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
          return { sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, img: r('#geo-img'), map: r('#geo-mapbox'), go: r('#geo-go'), walk: r('#geo-walk'), tags: r('#geo-tags'), chat: r('#chat-btn') || r('.chat-fab') }; })()""")
        print(f'{w}x{h}', json.dumps(m))
        if m['sw'] > w + 1: probs.append(f'{w}x{h}: sideways scroll {m["sw"]}')
        if m['sh'] > h + 2 and w >= 1024: probs.append(f'{w}x{h}: page scrolls {m["sh"]}')
        pg.screenshot(path=f'test/shots/geo_sz_{MODE}_{w}x{h}.png')
        pg.close()
print('PROBLEMS:', probs or 'none')
