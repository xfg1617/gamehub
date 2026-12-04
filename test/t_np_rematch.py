"""After an online game the group stays together: the next-game choice shows at once (no false "players have left"
message), "Tic-Tac-Toe again" starts a new table for both. (Rankings are gone since Nov 2026; see t_np_next.py too.)"""
import sys; sys.path.insert(0, 'test')
from nplib import *
REAL = 'real' in sys.argv
with sync_playwright() as p:
    A, B, C = players(p, 3, REAL)
    for pg in (A, B): open_table(pg, 'tictactoe', 'quick', {'len': 1}); pg.wait_for_timeout(500)
    A.wait_for_timeout(3000)
    B.click('#ttt-quit'); B.click('#ttt-quit', force=True)   # force: the second press must land inside the 3 s "Really resign?" window
    modal_text(A); modal_text(B)
    # after the game EVERY player gets a Rematch button at once (Dec 2026); the one who isn't choosing presses it
    import time as _t; t0 = _t.time()
    while _t.time() - t0 < 8 and not (A.query_selector('#np-rm') and B.query_selector('#np-rm')): A.wait_for_timeout(200)
    check(A.query_selector('#np-rm') and B.query_selector('#np-rm'), f'both players see a Rematch button within {(_t.time() - t0):.1f} s')
    other = A if 'wait for' in A.evaluate("document.getElementById('g-modal').innerText") else B
    txt = other.evaluate("document.getElementById('g-modal').innerText")
    check('left the table' not in txt and 'Rematch' in txt, 'the other player has Rematch (no "left" message)')
    other.click('#np-rm'); A.wait_for_timeout(6000)
    ok = A.query_selector('#ttt-board') and B.query_selector('#ttt-board') and A.evaluate("!!NP.S && NP.S.online && !NP.S.over")
    check(ok, 'pressing Rematch (not the choosing player) started a new Tic-Tac-Toe table for both')
    done(A, B, C)
