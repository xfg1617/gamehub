"""Phone tray (zz_phtray.js): panels slide up from a bar at the bottom on phones; nothing on computers."""
import sys; sys.path.insert(0, 'test')
from tlib import *
bad = []
def check(ok, msg):
    print('OK  ' if ok else 'FAIL', msg)
    if not ok: bad.append(msg)
def start(pg, g):
    pg.evaluate(f"navigateTo('play', true); openGame('{g}')"); pg.wait_for_timeout(300)
    if pg.query_selector('#su-go'): pg.click('#su-go')
    pg.wait_for_timeout(3000)
with sync_playwright() as p:
    br = launch(p); pg = open_page(br, 390, 844, True)
    for g, n in [('manor', 2), ('tycoon', 1), ('isles', 3), ('tunnel', 1), ('guild', 2), ('poker', 1)]:
        start(pg, g)
        check(pg.evaluate("document.querySelectorAll('#ph-tray button').length") == n, f'{g}: tray with {n} button(s)')
        check(pg.evaluate("document.documentElement.scrollHeight") <= 844, f'{g}: nothing to scroll')
        pg.click('#ph-tray button'); pg.wait_for_timeout(500)
        r = pg.evaluate("(() => { const e = document.querySelector('.ph-sheet.open'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.top, r.bottom]; })()")
        check(r is not None and r[0] < 844 and r[1] <= 846, f'{g}: the panel slides up into view {r}')
        pg.click('#ph-dim', position={'x': 200, 'y': 80}); pg.wait_for_timeout(400)
        check(not pg.query_selector('.ph-sheet.open'), f'{g}: tapping outside closes it')
    pg.evaluate("navigateTo('play', true)"); pg.wait_for_timeout(500)
    check(not pg.query_selector('#ph-tray') and not pg.query_selector('.ph-sheet'), 'leaving the game removes the tray')
    check(not pg.errs, f'no page errors {pg.errs[:2]}')
    d = open_page(br, 1440, 900)
    start(d, 'manor')
    check(not d.query_selector('#ph-tray') and not d.query_selector('.ph-sheet'), 'computers: no tray')
print('ALL GOOD' if not bad else f'{len(bad)} PROBLEMS')
