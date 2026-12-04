"""Owner X-ray, Poker: the STILL TO COME cards (burned cards skipped) are the cards the game really deals next.
Prints only match / no match."""
import sys, os; sys.path.insert(0, 'test')
from tlib import *
fails = []
def check(ok, what): print('PASS' if ok else 'FAIL', what); fails.append(what) if not ok else None
with sync_playwright() as p:
    br = launch(p); ctx = br.new_context(viewport={'width': 1440, 'height': 900}); ctx.add_init_script("window.__ownerTools = true; window.__fast = true;")
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + os.path.abspath('dist/gamehub.html')); pg.wait_for_timeout(2200)
    pg.evaluate("openGame('poker')"); pg.wait_for_timeout(500)
    if pg.query_selector('#su-go'): pg.click('#su-go')
    pg.wait_for_timeout(2500)
    pg.click('.ow-chip'); pg.wait_for_timeout(800)
    rd = "(() => { const o = {}; document.querySelectorAll('#ow-pop .ow-pl').forEach(r => { const k = r.children[0].textContent; if (/^(Flop|Turn|River)$/.test(k)) o[k] = r.children[1].textContent; }); return o; })()"
    pred = pg.evaluate(rd); check(set(pred) == {'Flop', 'Turn', 'River'}, 'before the flop it lists flop, turn and river')
    win = pg.evaluate("(document.querySelector('#ow-pop .ow-win') || {}).textContent || ''"); check('If nobody else folds' in win, 'says who would win')
    pg.locator('#ow-pop').screenshot(path='test/shots/ow_poker2.png')
    fmt = "(cs) => cs.map(c => ({11:'J',12:'Q',13:'K',14:'A'}[c.r] || c.r) + ({s:'♠',h:'♥',d:'♦',c:'♣'}[c.s])).join('')"
    seen = {}
    for _ in range(400):
        n = pg.evaluate("GAME_MODS.poker.engine.G.board.length")
        b = pg.evaluate(f"({fmt})(GAME_MODS.poker.engine.G.board)")
        if n >= 3 and 'Flop' not in seen: seen['Flop'] = pg.evaluate(f"({fmt})(GAME_MODS.poker.engine.G.board.slice(0,3))")
        if n >= 4 and 'Turn' not in seen: seen['Turn'] = pg.evaluate(f"({fmt})(GAME_MODS.poker.engine.G.board.slice(3,4))")
        if n >= 5: seen['River'] = pg.evaluate(f"({fmt})(GAME_MODS.poker.engine.G.board.slice(4,5))"); break
        if pg.evaluate("GAME_MODS.poker.engine.G.players[0].folded || !!document.querySelector('#gr-modal, .gr-modal')"): break
        pg.evaluate("(() => { const b = [...document.querySelectorAll('#pk-ctl button')].find(x => /check|call/i.test(x.textContent)); b && b.click(); })()")
        pg.wait_for_timeout(250)
    for k in seen: check(seen[k] == pred.get(k), f'{k}: predicted = really dealt')
    check(len(seen) >= 1, f'reached the flop ({len(seen)} streets seen)')
    check(not errs, f'no page errors {errs[:3]}')
    br.close()
print('FAILS:', fails if fails else 'none')
