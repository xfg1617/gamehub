"""Owner X-ray (Dec 2026, Inna): only the owner gets the 👁 chip; it shows every hidden hand / role / answer in each game
with hidden information; a game where it was opened adds no points. Screenshots test/shots/ow_*.png. Prints only
whether something was shown, never the hidden content (Case Files solutions stay private)."""
import sys, os; sys.path.insert(0, 'test')
from tlib import *
fails = []
def check(ok, what): print('PASS' if ok else 'FAIL', what); fails.append(what) if not ok else None
GAMES = ['poker', 'colorclash', 'kittens', 'fibber', 'thirteen', 'dominoes', 'blackjack', 'trivia', 'tunnel', 'guild', 'manor', 'casefiles']
def start(pg, g):
    pg.evaluate(f"openGame('{g}')"); pg.wait_for_timeout(500)
    pg.evaluate("(() => { const s = document.querySelector('[data-mode=\"solo\"],[data-mode=\"local\"]'); s && s.click(); })()"); pg.wait_for_timeout(200)
    if pg.query_selector('#su-go'): pg.click('#su-go')
    else: pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play|deal)/i.test(x.textContent)); b && b.click(); })()")
    pg.wait_for_timeout(3000)
with sync_playwright() as p:
    br = launch(p)
    # a normal player: no chip
    pg = br.new_page(viewport={'width': 1440, 'height': 900}); pg.goto('file://' + os.path.abspath('dist/gamehub.html')); pg.wait_for_timeout(2200)
    start(pg, 'poker'); check(not pg.query_selector('.ow-chip') and not pg.evaluate("window.OWNER && OWNER.on"), 'a normal player has no X-ray button')
    pg.close()
    ctx = br.new_context(viewport={'width': 1440, 'height': 900}); ctx.add_init_script("window.__ownerTools = true;")
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + os.path.abspath('dist/gamehub.html')); pg.wait_for_timeout(2200)
    for g in GAMES:
        start(pg, g)
        if g == 'blackjack': pg.evaluate("(() => { const b = document.querySelector('[data-ch=\"25\"]'); b && b.click(); const d = document.getElementById('bj-deal'); d && d.click(); })()"); pg.wait_for_timeout(2500)
        chip = pg.query_selector('.ow-chip')
        if chip: chip.click(); pg.wait_for_timeout(800)
        rows = pg.evaluate("document.querySelectorAll('#ow-pop .ow-row, #ow-pop .ow-pl').length")
        check(chip is not None and rows > (0 if g == 'trivia' else 1), f'{g}: the owner sees hidden information ({rows} lines)')
        if g != 'casefiles': pg.locator('#ow-pop').screenshot(path=f'test/shots/ow_{g}.png')
        pg.evaluate("OWNER.open && OWNER.toggle()")
        pg.evaluate("GT.started = false; GT.over = true; navigateTo('play')"); pg.wait_for_timeout(300)
    # points: a game where X-ray was opened adds nothing
    start(pg, 'tictactoe'); pg.evaluate("window.__ownerUsed = true"); before = pg.evaluate("profile.points || 0")
    pg.evaluate("recordMatch('tictactoe', 'win', 0, {})"); after = pg.evaluate("profile.points || 0")
    check(after == before, 'a game played with X-ray adds no points')
    pg.evaluate("window.__ownerUsed = false; recordMatch('tictactoe', 'win', 0, {})")
    check(pg.evaluate("profile.points || 0") > after, 'a normal game still adds points')
    check(not errs, f'no page errors {errs[:3]}')
    ctx.close()
    # online: the owner (A) sees B's Uno hand; B, a normal player, has no button
    from nplib import players, open_table, join, start as npstart
    A, B = players(p, 2)
    A.evaluate("sessionStorage.setItem('ps_owner_test', '1'); document.dispatchEvent(new Event('ps-online'))"); A.wait_for_timeout(800)
    code = open_table(A, 'colorclash', 'room', {'n': 2, 'hand': 5, 'clock': 0}); join(B, code); A.wait_for_timeout(2000)
    if not A.evaluate('!!NP.S'): npstart(A)
    A.wait_for_timeout(3000)
    A.click('.ow-chip'); A.wait_for_timeout(900)
    bname = B.evaluate("NP.S ? NP.S.name(NP.S.me) : ''") or '?'; txt = A.evaluate("document.getElementById('ow-pop').innerText")
    check(bname in txt and txt.count(' · ') >= 4, "online: the owner sees the other player's hand")
    check(not B.query_selector('.ow-chip'), 'online: the other player has no X-ray button')
sys.exit(1 if fails else 0)
