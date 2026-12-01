"""Case Files job feel (Dec 2026): the case folder opens, the lab phones with a result, cameras zoom and play smoothly,
the police report with a rank at the end, the board fits every card. Effects are switched on with window.__cfFx
(tests normally skip them). Screenshots: test/shots/fx_*.png. Prints NO solutions."""
import sys; sys.path.insert(0, 'test')
from tlib import *
fails = []
def check(ok, what): print('PASS' if ok else 'FAIL', what); fails.append(what) if not ok else None
E = 'GAME_MODS.casefiles.engine'
with sync_playwright() as p:
    br = launch(p); pg = open_page(br, 1440, 900)
    pg.evaluate("window.__cfFx = true")
    pg.evaluate("openGame('casefiles')"); pg.wait_for_timeout(500)
    if pg.query_selector('[data-mode="solo"]'): pg.click('[data-mode="solo"]')
    pg.wait_for_timeout(200)
    pg.evaluate("(re) => [...document.querySelectorAll('#gs-body button')].filter(x => new RegExp('^\\\\s*' + re).test(x.textContent)).forEach(x => x.click())", 'Standard'); pg.wait_for_timeout(150)
    pg.evaluate("(re) => [...document.querySelectorAll('#gs-body button')].filter(x => new RegExp(re).test(x.textContent)).forEach(x => x.click())", 'Night Gallery'); pg.wait_for_timeout(200)
    pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play)/i.test(x.textContent)); b && b.click(); })()")
    pg.wait_for_timeout(1300); check(bool(pg.query_selector('.cf-intro .cf-folder')), 'the case folder appears'); pg.screenshot(path='test/shots/fx_intro1.png')
    pg.wait_for_timeout(700); pg.screenshot(path='test/shots/fx_intro2.png')
    pg.wait_for_timeout(1500)
    check(not pg.query_selector('.cf-intro'), 'the folder goes away by itself')
    # interviews: ask everything, look for nervous
    pg.evaluate("document.querySelector('[data-tab=\"sus\"]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-ask=\"0\"]').click()"); pg.wait_for_timeout(300)
    pg.screenshot(path='test/shots/fx_talk.png')
    # lab: bag an item and test
    G = lambda js: pg.evaluate(f"(() => {{ const G = {E}.G; return {js}; }})()")
    pg.evaluate("document.querySelector('[data-tab=\"inv\"]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-tool=\"bag\"]') && document.querySelector('[data-tool=\"bag\"]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('.cf-it[data-item=\"0\"]').dispatchEvent(new MouseEvent('click', {bubbles: true}))"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-view=\"B\"]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-ctab=\"lab\"]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("(() => { const s = document.querySelector('[data-labsel]'); s && s.click(); })()"); pg.wait_for_timeout(300)
    pg.evaluate("(() => { const s = document.querySelector('[data-test]'); s && s.click(); })()"); pg.wait_for_timeout(2600)
    pg.screenshot(path='test/shots/fx_call.png')
    check(bool(pg.query_selector('#cf-call')) and len(pg.evaluate("document.querySelector('#cf-call .res').textContent")) > 10, 'the lab phones and reads the result')
    # cameras zoom
    pg.evaluate("document.querySelector('[data-ctab=\"cams\"]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.cf-cam[data-cam]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-zoomcam]').click()"); pg.wait_for_timeout(500)
    check(bool(pg.query_selector('.cf-camsbig.zoom')), 'a big camera zooms in'); pg.screenshot(path='test/shots/fx_zoom.png')
    pg.evaluate("document.querySelector('[data-speed]').click()"); check(pg.evaluate("document.querySelector('[data-speed]').textContent") == '8×', 'the speed button changes the speed')
    # solve -> report
    pg.evaluate(f"(() => {{ const G = {E}.G; G.solved = true; G.mins = 37; }})()")
    pg.evaluate("document.querySelector('[data-view=\"A\"]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-tab=\"acc\"]').click()"); pg.wait_for_timeout(1400)
    pg.screenshot(path='test/shots/fx_report.png')
    check('CHIEF INSPECTOR' in pg.evaluate("(document.querySelector('.cf-report') || {}).textContent || ''"), 'the police report shows the rank')
    check(not pg.errs, f'no page errors {pg.errs[:3]}')
sys.exit(1 if fails else 0)
