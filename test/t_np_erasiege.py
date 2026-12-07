"""Era Siege online: a private room with a friend. The host's screen runs the battle; the friend's buttons reach it,
both screens show the same battle (each sees itself on the left), and the game ends with one winner on both screens."""
import sys; sys.path.insert(0, 'test')
from nplib import *
REAL = 'real' in sys.argv
E = "GAME_MODS.erasiege.engine"
with sync_playwright() as p:
    A, B = players(p, 2, REAL)
    code = open_table(A, 'erasiege', 'room')
    join(B, code); A.wait_for_timeout(4000)
    check(A.query_selector('#es-cv') and B.query_selector('#es-cv'), 'friend joined: both see the battlefield')
    check(A.evaluate(f"{E}.G.host") and not B.evaluate(f"{E}.G.host"), 'the host runs the battle')
    B.click('.es-btn.unit[data-k="0"]'); B.wait_for_timeout(1500)
    sent = A.evaluate(f"(() => {{ const sd = {E}.G.sim.sides[1]; return sd.q.length + sd.sent; }})()")
    check(sent >= 1, "the friend's soldier reaches the host's battle")
    A.click('.es-btn.unit[data-k="1"]'); A.wait_for_timeout(3500)
    ua = A.evaluate(f"{E}.G.view.units.map(u => u.team + ':' + u.def.id).sort().join()")
    ub = B.evaluate(f"{E}.G.view.units.map(u => u.team + ':' + u.def.id).sort().join()")
    print('   A:', ua, '| B:', ub)
    check(ua and ua == ub, 'both screens show the same soldiers')
    xa = A.evaluate(f"{E}.G.view.units.filter(u => u.team === 1).map(u => Math.round(u.x))")
    xb = B.evaluate(f"{E}.G.view.units.filter(u => u.team === 1).map(u => Math.round(u.x))")
    check(xa and xb and abs(xa[0] - xb[0]) < 12, f"positions match ({xa} / {xb})")
    gb = B.evaluate(f"{E}.G.view.sides[1].gold"); ga = A.evaluate(f"{E}.G.sim.sides[1].gold")
    check(abs(gb - ga) < 5, f"the friend sees their own gold ({gb:.0f} / {ga:.0f})")
    A.evaluate(f"{E}.G.sim.sides[1].gold = 1000"); B.wait_for_timeout(600)
    B.keyboard.press('r'); B.wait_for_timeout(1500)
    ua = A.evaluate(f"{E}.G.sim.sides[1].ups[3]"); ub = B.evaluate(f"{E}.G.view.sides[1].ups[3]")
    check(ua == 1 and ub == 1, f"the friend's gold mine upgrade reaches the host ({ua} / {ub})")
    A.screenshot(path='test/shots/np_erasiege_a.png'); B.screenshot(path='test/shots/np_erasiege_b.png')
    # finish: knock the friend's fort down on the host
    A.evaluate(f"(() => {{ const W = {E}.G.sim; W.sides[1].hp = 5; W.sides[0].gold = 999; }})()")
    for i in range(6): A.evaluate(f"{E}.command({E}.G.sim, 0, 'buy', 0)")
    ra, rb = modal_text(A, 90000), modal_text(B, 30000)
    print('   A sees:', ra[:80]); print('   B sees:', rb[:80])
    check('VICTORY' in ra and 'FORT FELL' in rb, 'the host wins on both screens')
    done(A, B)
