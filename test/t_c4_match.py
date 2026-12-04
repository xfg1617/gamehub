"""Four-in-a-Row best of 3 / 5 (Dec 2026): vs the computer, the board resets between games, the score counts, the match
ends when someone reaches 2 (or 3) wins. Also an online best-of-3 between two players (stand-in)."""
import sys; sys.path.insert(0, 'test')
from nplib import *
def play_out(pgs, secs=120):
    import time as t; t0 = t.time()
    while t.time() - t0 < secs:
        for pg in pgs:
            if pg.evaluate("!!(document.getElementById('g-modal') && !document.getElementById('g-modal').classList.contains('hidden'))"): return True
            pg.evaluate("(() => { const c = [...document.querySelectorAll('.c4n-col.can')]; if (c.length) c[Math.floor(Math.random() * c.length)].click(); })()")
        pgs[0].wait_for_timeout(150)
    return False
with sync_playwright() as p:
    br = launch(p); ctx = br.new_context(viewport={'width': 1440, 'height': 900}); ctx.add_init_script("window.__fast = true;")
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    import os; pg.goto('file://' + os.path.abspath('dist/gamehub.html')); pg.wait_for_timeout(2000)
    pg.evaluate("setupSave('c4', Object.assign({}, setupLoad('c4'), {len: 3, mode: 'ai', lvl: 'easy'}))")
    pg.evaluate("openGame('c4')"); pg.wait_for_timeout(500)
    if pg.query_selector('[data-mode="local"],[data-mode="solo"]'): pg.click('[data-mode="local"],[data-mode="solo"]')
    pg.click('#su-go'); pg.wait_for_timeout(800)
    check('FIRST TO 2' in pg.inner_text('#c4n-game'), 'the bar says GAME 1 · FIRST TO 2')
    games = set()
    import time as t; t0 = t.time()
    while t.time() - t0 < 120:
        if pg.evaluate("!document.getElementById('g-modal') || document.getElementById('g-modal').classList.contains('hidden')"):
            games.add(pg.inner_text('#c4n-game'))
            pg.evaluate("(() => { const c = [...document.querySelectorAll('.c4n-col.can')]; if (c.length) c[Math.floor(Math.random() * c.length)].click(); })()")
            pg.wait_for_timeout(120)
        else: break
    txt = pg.inner_text('#g-modal')
    check('match' in txt.lower() or 'draw' in txt.lower(), f'the result is for the whole match')
    w = [int(pg.inner_text('#c4n-w0')), int(pg.inner_text('#c4n-w1'))]
    check(max(w) == 2 or 'draw' in txt.lower(), f'someone reached 2 wins {w}')
    check(len(games) >= 2, f'more than one game was played {sorted(games)}')
    pg.screenshot(path='test/shots/c4_match.png')
    check(not errs, f'no page errors {errs[:3]}')
    br.close()
    # online best of 3
    A, B = players(p, 2)
    for x in (A, B): x.evaluate("window.__fast = true")
    for x in (A, B): open_table(x, 'c4', 'quick', {'len': 3}); x.wait_for_timeout(400)
    A.wait_for_timeout(3000)
    check(play_out([A, B], 150), 'the online match finished')
    a, b = A.inner_text('#g-modal'), B.inner_text('#g-modal')
    check('Games' in a and 'Games' in b, 'both screens show the games score')
    import re
    sa = re.search(r'Games (\d+) – (\d+)', a); sb = re.search(r'Games (\d+) – (\d+)', b)
    check(sa and sb and sa.group(1) == sb.group(2) and sa.group(2) == sb.group(1), f'both screens agree on the score {sa and sa.groups()} / {sb and sb.groups()}')
    done(A, B)
