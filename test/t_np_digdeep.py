"""Dig Deep online: a private room, a friend joins, both get the same prompts, type answers at the same time, the same
answer digs half for both, and both screens agree on the depths."""
import sys, time; sys.path.insert(0, 'test')
from nplib import *
REAL = 'real' in sys.argv
Q = "(() => { const G = GAME_MODS.digdeep.engine.G; return G && G.list[G.qi] ? G.qi + '|' + G.list[G.qi].id : ''; })()"
with sync_playwright() as p:
    A, B = players(p, 2, REAL)
    code = open_table(A, 'digdeep', 'room', {'pn': '5', 'lang': 'en', 'n': 2})
    join(B, code); start(A); A.wait_for_timeout(2500)
    check(A.query_selector('#dd-in') and B.query_selector('#dd-in'), 'both screens show the prompt')
    t0 = time.time(); same = 0; asked = set()
    while time.time() - t0 < 160:
        if modal_text(A, 1) and modal_text(B, 1): break
        a, b = A.evaluate(Q), B.evaluate(Q)
        if a and a == b: same += 1; asked.add(a.split('|')[0])
        for pg, k in ((A, 0), (B, 1)):
            st = pg.evaluate("(() => { const G = GAME_MODS.digdeep.engine.G, i = document.getElementById('dd-in'); if (!G || !G.list[G.qi] || !i || i.disabled || G.mineAns !== undefined) return null; const a = G.list[G.qi].a; return [G.qi, a[0].name, a[a.length - 1].name]; })()")
            if st:
                # prompt 1: both give the same answer (half each); later: A goes rare, B goes common
                ans = st[1] if st[0] == 0 else (st[2] if k == 0 else st[1])
                pg.fill('#dd-in', ans); pg.press('#dd-in', 'Enter')
        A.wait_for_timeout(300)
    ra, rb = modal_text(A), modal_text(B)
    print('   A:', ra[:90].replace('\n', ' ')); print('   B:', rb[:90].replace('\n', ' '))
    check(len(asked) == 5 and same > 5, f'same prompts on both screens ({len(asked)} prompts)')
    da = A.evaluate("GAME_MODS.digdeep.engine.G.dig.map(d => d.total + ':' + d.finds.map(f => f ? f.name + (f.shared ? '*' : '') : '-').join('/')).join(' | ')")
    db = B.evaluate("GAME_MODS.digdeep.engine.G.dig.map(d => d.total + ':' + d.finds.map(f => f ? f.name + (f.shared ? '*' : '') : '-').join('/')).join(' | ')")
    print('   ', da)
    check(da == db, 'same answers and depths on both screens')
    check(da.split(' | ')[0].split(':')[1].split('/')[0].endswith('*'), 'the same answer is marked shared (half each)')
    check('dug deepest' in ra and 'dug deepest' not in rb, 'A went for rare answers and won on both screens')
    check(not A.errs and not B.errs, 'no page errors ' + str((A.errs + B.errs)[:2]))
    done(A, B)
