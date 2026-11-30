"""Where Am I? on a phone: a two-finger pinch zooms the map smoothly (the drawn map is only slid / scaled while the fingers
move, one redraw after), keeping the spot between the fingers in place."""
import sys, json; sys.path.insert(0, 'test')
from tlib import *
E = 'GAME_MODS.geo.engine'
with sync_playwright() as p:
    br = launch(p); pg = open_page(br, 390, 844, mobile=True)
    pg.evaluate(open('test/geo_stub.js').read() + '; 0')
    pg.evaluate("setupSave('geo', Object.assign({}, setupLoad('geo'), {n: 1, rounds: 3, secs: 90, region: 'world'}))")
    pg.evaluate("openGame('geo')"); pg.wait_for_timeout(400)
    if pg.query_selector('[data-mode="solo"]'): pg.click('[data-mode="solo"]')
    pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play)/i.test(x.textContent)); b && b.click(); })()")
    pg.wait_for_function(f"{E}.G && {E}.G.open", timeout=15000); pg.wait_for_timeout(500)
    res = pg.evaluate("""async () => {
      const svg = document.getElementById('geo-map'), r = svg.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const G = GAME_MODS.geo.engine.G, v0 = G.view.slice();
      const worldAt = (x, y) => { const v = G.drawn || G.view, b = svg.getBoundingClientRect(); return [v[0] + (x - b.left) / b.width * v[2], v[1] + (y - b.top) / b.height * v[3]]; };
      const before = worldAt(cx, cy);
      const ev = (type, id, x, y) => svg.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: id === 1 }));
      ev('pointerdown', 1, cx - 20, cy); ev('pointerdown', 2, cx + 20, cy);
      const frames = []; let last = performance.now();
      for (let i = 1; i <= 40; i++) { await new Promise((res) => requestAnimationFrame(res)); const now = performance.now(); frames.push(now - last); last = now;
        ev('pointermove', 1, cx - 20 - i * 3, cy); ev('pointermove', 2, cx + 20 + i * 3, cy); }
      const mid = worldAt(cx, cy), during = svg.style.transform;
      ev('pointerup', 1, cx - 140, cy); ev('pointerup', 2, cx + 140, cy);
      await new Promise((res) => setTimeout(res, 300));
      const after = worldAt(cx, cy);
      frames.sort((a, b) => a - b);
      return { widthBefore: v0[2], widthAfter: G.view[2], before, mid, after, transformDuring: !!during, transformAfter: svg.style.transform, medianFrame: frames[20], worstFrame: frames[39] };
    }""")
    print(json.dumps(res))
    print('errors', pg.errs[:2])
