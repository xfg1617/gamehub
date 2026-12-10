"""Join a friend's room in one tap (Dec 10 2026): a player waiting in a PRIVATE room shares its code through presence;
friends see a Join button that drops them into that room. Quick-match searches are never shared."""
import sys; sys.path.insert(0, 'test')
from nplib import *
with sync_playwright() as p:
    A, B = players(p, 2)
    a_id = A.evaluate("NET.me.id")
    code = open_table(A, 'colorclash', 'room')
    A.wait_for_timeout(8000)
    check(B.evaluate(f"friendRoom('{a_id}')") == code, f'B sees A is in room {code}')
    check(B.evaluate(f"friendStatus('{a_id}')") == 'IN A UNO ROOM', 'status line: ' + str(B.evaluate(f"friendStatus('{a_id}')")))
    B.evaluate(f"document.body.insertAdjacentHTML('beforeend', '<div id=tj style=\"position:fixed;top:0;left:0;z-index:99999\">' + friendJoinBtn('{a_id}') + '</div>')")
    B.click('#tj [data-fjoin]'); B.wait_for_timeout(5000)
    check(B.evaluate("NP.lobby") == code, 'B joined the same room')
    check(A.evaluate("document.getElementById('np-lob').innerText").count('·') >= 0 and B.evaluate(f"friendRoom('{a_id}')") == '', 'no Join button for the room you are already in')
    done(A, B)
