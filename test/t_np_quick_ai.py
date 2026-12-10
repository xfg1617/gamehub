"""Quick match with nobody else around (Dec 10 2026, Inna): after a while the search offers
"Play the computer instead"; pressing it starts the game against computers on this device."""
import sys; sys.path.insert(0, 'test')
from nplib import *
with sync_playwright() as p:
    A, = players(p, 1)
    A.evaluate("window.__npOfferMs = 3000")
    for game, board in (('tictactoe', '#ttt-board'), ('colorclash', '#cc-hand'), ('chess', '#ch-board')):
        open_table(A, game, 'quick')
        A.wait_for_timeout(800)
        check(A.evaluate("!document.getElementById('np-vsai') || document.getElementById('np-vsai').hidden"), f'{game}: no offer at first')
        A.wait_for_timeout(3500)
        check(A.evaluate("!!document.getElementById('np-vsai') && !document.getElementById('np-vsai').hidden"), f'{game}: offer shows after waiting')
        A.click('#np-vsai-go'); A.wait_for_timeout(1500)
        go = A.query_selector('#sp-go, #setpop-go, [data-sp-go]')
        if go: go.click(); A.wait_for_timeout(1200)
        A.wait_for_timeout(1500)
        ok = A.query_selector(board) is not None and A.evaluate("!(NP.S && NP.S.online)")
        if not ok: print('   root:', A.evaluate('document.getElementById("game-root").innerText')[:200].replace('\n', ' '))
        check(ok, f'{game}: game against the computer started on this device')
        A.evaluate("GT.started = false; navigateTo('play', true)"); A.wait_for_timeout(600)
    check(not A.errs, f'no page errors {A.errs[:2]}')
done()
