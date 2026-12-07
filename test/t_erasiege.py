"""Era Siege (Dec 2026): opens vs the computer, buttons work (buy, turret, special, advance), the battle engine fights
(rock-paper-scissors bonus), a whole game between two computers ends with a result screen, phone width fits."""
import sys, time; sys.path.insert(0, 'test')
from tlib import *
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
E = "GAME_MODS.erasiege.engine"
def start(pg, lvl='normal'):
    pg.evaluate(f"setupSave('erasiege', Object.assign({{}}, setupLoad('erasiege'), {{lvl: '{lvl}'}}))")
    pg.evaluate("openGame('erasiege')"); pg.wait_for_timeout(600)
    if pg.query_selector('[data-mode="here"]'): pg.click('[data-mode="here"]')
    pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play)/i.test(x.textContent)); b && b.click(); })()")
    pg.wait_for_timeout(1200)
with sync_playwright() as p:
    br = launch(p); pg = open_page(br, 1440, 900)
    # engine: a fighter group beats an equal-cost ranged group (fighters beat ranged)
    r = pg.evaluate(f"""(() => {{ const W = {E}.newSim(null); W.sides[0].gold = W.sides[1].gold = 1000;
      for (let i = 0; i < 5; i++) {{ {E}.command(W, 0, 'buy', 0); }} for (let i = 0; i < 3; i++) {{ {E}.command(W, 1, 'buy', 1); }}
      for (let i = 0; i < 30 * 90; i++) {{ {E}.step(W); }}
      return [W.sides[0].kills, W.sides[1].kills, W.sides[1].hp < W.sides[1].max]; }})()""")
    print('   fighters vs ranged: kills', r)
    check(r[0] >= 3 and r[0] > r[1], 'fighters beat ranged soldiers')
    start(pg)
    check(pg.query_selector('#es-cv') is not None and len(pg.query_selector_all('.es-btn')) == 6 and len(pg.query_selector_all('.es-up')) == 4, 'game opens with the battlefield and 6 buttons')
    g0 = pg.evaluate(f"{E}.G.view.sides[0].gold")
    pg.click('.es-btn.unit[data-k="0"]'); pg.wait_for_timeout(200)
    s = pg.evaluate(f"(() => {{ const sd = {E}.G.view.sides[0]; return [sd.gold, sd.q.length]; }})()")
    check(s[1] == 1 and s[0] < g0, f'buying a soldier takes gold and queues it ({g0:.0f} -> {s[0]:.0f})')
    pg.wait_for_timeout(1800)
    check(pg.evaluate(f"{E}.G.view.units.some(u => u.team === 0)"), 'the soldier marches out')
    pg.evaluate(f"(() => {{ const sd = {E}.G.view.sides[0]; sd.gold = 500; sd.xp = 2000; }})()")
    pg.keyboard.press('t'); pg.keyboard.press('s'); pg.keyboard.press('a'); pg.wait_for_timeout(300)
    s = pg.evaluate(f"(() => {{ const sd = {E}.G.view.sides[0]; return [sd.turrets.filter(Boolean).length, sd.spCd > 0, sd.era]; }})()")
    check(s == [1, True, 1], f'keys T / S / A: turret, special, advance era ({s})')
    check('KINGDOM' in pg.inner_text('#es-era') and 'Swordsman' in pg.inner_text('#es-bar'), 'buttons switch to the Kingdom soldiers')
    pg.screenshot(path=SHOTS + '/erasiege_play.png')
    # upgrades: Q = fighters, R = gold mine; new fighters come out stronger
    pg.evaluate(f"{E}.G.view.sides[0].gold = 2000")
    pg.keyboard.press('q'); pg.click('.es-up[data-up="3"]'); pg.wait_for_timeout(200)
    u = pg.evaluate(f"{E}.G.view.sides[0].ups")
    check(u[0] == 1 and u[3] == 1, f'upgrades: fighters and gold mine level 1 ({u})')
    check('★' in pg.inner_text('.es-up[data-up="0"]'), 'upgrade button shows the star')
    W2 = pg.evaluate(f"""(() => {{ const W = {E}.newSim(null); W.sides[0].gold = 5000; {E}.command(W, 0, 'up', 0); {E}.command(W, 0, 'up', 0); {E}.command(W, 0, 'buy', 0);
      for (let i = 0; i < 60; i++) {E}.step(W); const x = W.units[0]; return [x.lv, x.hp]; }})()""")
    check(W2[0] == 2 and W2[1] > 55 * 1.4, f'an upgraded soldier has more health ({W2})')
    # stat card on hover
    pg.hover('.es-btn.unit[data-k="2"]'); pg.wait_for_timeout(200)
    tip = pg.inner_text('#es-tip') if pg.is_visible('#es-tip') else ''
    check('Health' in tip and 'Strong vs' in tip, 'hovering a soldier button shows its stats')
    pg.hover('.es-up[data-up="3"]'); pg.wait_for_timeout(200)
    check('Gold per second' in pg.inner_text('#es-tip'), 'hovering the gold mine shows its stats')
    pg.mouse.move(5, 5); pg.wait_for_timeout(100)
    # third era
    pg.evaluate(f"{E}.G.view.sides[0].xp = 9000"); pg.keyboard.press('a'); pg.wait_for_timeout(300)
    check('GUNPOWDER' in pg.inner_text('#es-era') and 'Musketeer' in pg.inner_text('#es-bar'), 'third era: Gunpowder soldiers')
    pg.evaluate(f"{E}.G.view.sides[0].gold = 3000"); pg.click('.es-btn.unit[data-k="2"]'); pg.click('.es-btn.unit[data-k="1"]'); pg.wait_for_timeout(5500)
    pg.screenshot(path=SHOTS + '/erasiege_era3.png')
    # whole game: the computer plays both sides, fast
    pg.evaluate("window.__esBoth = 'hard'; window.__esFast = 40;")
    start(pg, 'normal')
    t0 = time.time()
    while time.time() - t0 < 120 and not pg.evaluate("!!document.querySelector('#g-modal:not(.hidden)')"): pg.wait_for_timeout(500)
    over = pg.evaluate(f"(() => {{ const W = {E}.G && {E}.G.view; return W ? [W.over, Math.round(W.t), W.sides.map(s => s.kills), W.sides.map(s => s.era)] : null; }})()")
    print('   finished:', over)
    check(pg.evaluate("!!document.querySelector('#g-modal:not(.hidden)')"), 'a whole computer-vs-computer game ends with the result screen')
    check(over and over[1] < 600, 'it ends within siege time + a bit')
    pg.evaluate("window.__esBoth = null; window.__esFast = 0;")
    check(not pg.errs, 'no page errors: %s' % pg.errs[:3])
    pg.context.close()
    # phone
    pg = open_page(br, 390, 844, mobile=True)
    start(pg)
    w = pg.evaluate("document.documentElement.scrollWidth")
    bb = pg.query_selector('#es-stage').bounding_box()
    check(w <= 390 and bb['height'] > 150, f'phone: no sideways scroll ({w}), battlefield {bb["height"]:.0f} px tall')
    pg.click('.es-btn.unit[data-k="1"]'); pg.wait_for_timeout(200)
    check(pg.evaluate(f"{E}.G.view.sides[0].q.length") == 1, 'phone: tapping a soldier button works')
    pg.screenshot(path=SHOTS + '/erasiege_phone.png')
    check(not pg.errs, 'no page errors (phone): %s' % pg.errs[:3])
    br.close()
print('ALL PASS' if not fails else f'{len(fails)} FAILED')
sys.exit(1 if fails else 0)
