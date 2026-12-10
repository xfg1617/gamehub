"""Party (party.js): a voice lobby before choosing a game. The host starts a party from the home page button, two friends
join with the code, the host picks NEXT GAME = Uno in the room's settings, presses Start, and all three land at the same
Uno table. A game that doesn't fit the group falls back to a random game that does. Looks (zz_looks.js) ride along:
each seat carries its owner's frame / card back."""
import sys, time; sys.path.insert(0, 'test')
from nplib import *
def wait_game(pg, not_game='party', t=30):
    t0 = time.time()
    while time.time() - t0 < t:
        st = pg.evaluate("[activeGame, !!(NP.S && NP.S.online), NP.S && NP.S.code]")
        if st[0] and st[0] != not_game and st[1]: return st
        pg.wait_for_timeout(500)
    return pg.evaluate("[activeGame, !!(NP.S && NP.S.online), NP.S && NP.S.code]")
with sync_playwright() as p:
    A, B, C = players(p, 3)
    check(A.evaluate("!!document.getElementById('nh-party') && !!document.getElementById('nav-party')"), 'START A PARTY on the home page + Party in the side menu')
    # B wears a pixel frame and a card back: the others should see them at the table
    B.evaluate("() => { const r = JUICE.R(); r.own.push('fp-galaxy', 'b-cat'); r.eq.frame = 'fp-galaxy'; r.eq.back = 'b-cat'; }")
    A.click('#nh-party'); A.wait_for_timeout(1500)
    try: A.wait_for_function("document.querySelector('#np-lob .room-code')", timeout=15000)
    except Exception: pass
    code = A.evaluate("(document.querySelector('#np-lob .room-code') || {}).textContent || ''").strip()
    print('   party code', code)
    check(len(code) == 4 and A.evaluate("activeGame") == 'party', 'the party room opens with a code')
    check(A.evaluate("!!document.querySelector('.np-set-hero [data-sv=\"colorclash\"]')"), 'NEXT GAME lists the games')
    HOST['pg'] = None
    for pg in (B, C):
        pg.evaluate("navigateTo('play', true)"); pg.wait_for_timeout(200)
        pg.fill('#quick-room-input', code); pg.click('.code-row button'); pg.wait_for_timeout(2000)
    A.wait_for_function("document.querySelectorAll('#np-lob .np-seat.on').length >= 3", timeout=15000)
    check(B.evaluate("activeGame") == 'party' and C.evaluate("activeGame") == 'party', 'friends are in the party room')
    A.click('.np-set-hero [data-sv="colorclash"]'); A.wait_for_timeout(800)
    A.click('#np-start')
    ga, gb, gc = wait_game(A), wait_game(B), wait_game(C)
    print('   A:', ga, ' B:', gb, ' C:', gc)
    check(ga[0] == gb[0] == gc[0] == 'colorclash', 'everyone lands in Uno')
    check(ga[2] == gb[2] == gc[2] and ga[2] != code, 'at the same new table')
    A.wait_for_timeout(2500)
    seen = A.evaluate("() => { const S = NP.S; const i = S.seats.findIndex(x => x.name === %s); return [i, LOOKS.seatCos(i)]; }" % repr(B.evaluate("NET.me.name")))
    print('   B seen by A:', seen)
    check(seen[1].get('f') == 'galaxy' and seen[1].get('b') == 'cat', "B's frame and card back reach the other players")
    check(A.evaluate("engine => GAME_MODS.party.engine.fits('chess', 3)") is False and A.evaluate("GAME_MODS.party.engine.fits('colorclash', 3)"), 'chess does not fit 3 people, Uno does')
    done(A, B, C)
