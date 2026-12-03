"""Host removes a player during an online game (Dec 2026, Inna: "make it so host can kick other players while playing").
Uno with 3 people: the host opens C's player card / the chat list, presses Remove, confirms. C's seat becomes a
computer player on every screen, C goes back to the home page with a message, the game goes on for A and B, C's
rejoin is refused, and only the host sees the Remove button."""
import sys; sys.path.insert(0, 'test')
from nplib import *
with sync_playwright() as p:
    A, B, C = players(p, 3)
    code = open_table(A, 'colorclash', 'room', {'n': 3, 'hand': 5, 'clock': 0})
    join(B, code); join(C, code); A.wait_for_timeout(2500); start(A); A.wait_for_timeout(3000)
    check(all(pg.query_selector('#cc-hand') for pg in (A, B, C)), 'the game started on all three screens')
    cuid = C.evaluate("NET.me.id")
    check(A.evaluate(f"npCanKick('{cuid}')") and not B.evaluate(f"npCanKick('{cuid}')"), 'only the host can remove players')
    check(not A.evaluate("npCanKick(NET.me.id)"), "the host can't remove themself")
    A.evaluate(f"void npKick('{cuid}')"); A.wait_for_timeout(400)
    A.evaluate("document.getElementById('cf-yes').click()"); A.wait_for_timeout(3500)
    seatC = A.evaluate(f"npSeatOf('{cuid}')")
    check(A.evaluate(f"NP.S.seats[{seatC}].bot") and B.evaluate(f"NP.S && NP.S.seats[{seatC}].bot"), "C's seat is a computer player on A's and B's screens")
    check(C.evaluate("activeView") == 'play' and C.evaluate("!NP.S"), 'C is back on the home page')
    check('removed you' in C.evaluate("document.body.innerText"), 'C is told the host removed them')
    check(not C.evaluate("localStorage.getItem('ps_np_cur:' + NET.me.id)"), "C's browser forgot the table (no rejoin box)")
    A.wait_for_timeout(2500)
    check(A.query_selector('#cc-hand') is not None and B.query_selector('#cc-hand') is not None, 'the game goes on for A and B')
    check(not A.errs and not B.errs and not C.errs, f'no page errors {A.errs[:2]} {B.errs[:2]} {C.errs[:2]}')
done()
