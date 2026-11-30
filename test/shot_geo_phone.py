"""Where Am I? on phones (390x844, 360x740, 430x932, 375x667, 844x390): screenshots of a round and its answer in
test/shots/geo_phone_*.png plus where every part sits."""
import sys, json; sys.path.insert(0, 'test')
from tlib import *
E = 'GAME_MODS.geo.engine'
SIZES = [(390, 844), (360, 740), (430, 932), (375, 667), (844, 390)]
OUT = sys.argv[1] if len(sys.argv) > 1 else 'test/shots/geo_phone'
with sync_playwright() as p:
    br = launch(p)
    for w, h in SIZES:
        pg = open_page(br, w, h, mobile=True)
        pg.evaluate(open('test/geo_stub.js').read() + '; 0')
        pg.evaluate("setupSave('geo', Object.assign({}, setupLoad('geo'), {n: 3, rounds: 3, secs: 90, region: 'world'}))")
        pg.evaluate("openGame('geo')"); pg.wait_for_timeout(400)
        if pg.query_selector('[data-mode="solo"]'): pg.click('[data-mode="solo"]')
        pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play)/i.test(x.textContent)); b && b.click(); })()")
        pg.wait_for_function(f"{E}.G && {E}.G.open", timeout=15000); pg.wait_for_timeout(600)
        m = pg.evaluate("""(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
          return { sh: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth, bar: r('#gs-wrap > *:first-child'), photo: r('.geo-photo'), img: r('#geo-img'), map: r('#geo-mapbox'), act: r('.geo-act'), msg: r('#geo-msg'), go: r('#geo-go'), tags: r('#geo-tags'), walk: r('#geo-walk'), chat: r('#chat-fab') || r('#chat-btn'), emote: r('#em-fab') }; })()""")
        print(f'{w}x{h}', json.dumps(m))
        pg.screenshot(path=f'{OUT}_{w}x{h}.png')
        # also the answer screen
        pl = pg.evaluate(f"(() => {{ const p = {E}.G.places[{E}.G.ri]; return [p.lat, p.lon]; }})()")
        pg.evaluate(f"{E}.place({pl[0] + 2}, {pl[1] + 3}); {E}.send()")
        try: pg.wait_for_function(f"{E}.G.reveal", timeout=40000)
        except Exception: pass
        pg.wait_for_timeout(500); pg.screenshot(path=f'{OUT}_{w}x{h}_answer.png')
        pg.close()
