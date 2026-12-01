"""Big case "Gold on New Year's Eve" (Dec 2026) solo: chapters open rooms / drawers / people step by step, the accusation
waits for the last chapter, the lab is slow (results next chapter), a locked phone and a locked chest open with codes,
progress is saved and can be continued, the case switches to Vietnamese mid-game, then a correct accusation (read from the
case, nothing printed). Screenshots: test/shots/cf3_*.png."""
import sys; sys.path.insert(0, 'test')
from tlib import *
fails = []
def check(ok, what): print('PASS' if ok else 'FAIL', what); fails.append(what) if not ok else None
E = 'GAME_MODS.casefiles.engine'
def opengame(pg):
    pg.evaluate("openGame('casefiles')"); pg.wait_for_timeout(500)
    if pg.query_selector('[data-mode="solo"]'): pg.click('[data-mode="solo"]')
    pg.wait_for_timeout(200)
    pg.evaluate("(() => { [...document.querySelectorAll('#gs-body button')].filter(x => /^\\s*Big/.test(x.textContent)).forEach(x => x.click()); })()"); pg.wait_for_timeout(150)
    pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play)/i.test(x.textContent)); b && b.click(); })()")
    pg.wait_for_timeout(900)
with sync_playwright() as p:
    br = launch(p); pg = open_page(br, 1440, 900)
    opengame(pg)
    G = lambda js: pg.evaluate(f"(() => {{ const G = {E}.G, C = G && G.C; return {js}; }})()")
    check(G("C && C.id") == 'tet', 'the big case opens')
    check(G("G.ch") == 1 and pg.query_selector('.cf-chap') is not None, 'chapter 1, shown at the top')
    pg.screenshot(path='test/shots/cf3_brief.png')
    pg.click('[data-tab="inv"]'); pg.wait_for_timeout(100)
    check(len(pg.query_selector_all('.cf-rbtn')) == 5, f'chapter 1: 5 rooms ({len(pg.query_selector_all(".cf-rbtn"))})')
    pg.screenshot(path='test/shots/cf3_room.png')
    pg.click('[data-tab="sus"]'); pg.wait_for_timeout(100)
    check(pg.query_selector('[data-sus="thao"]') is None, 'Thảo cannot be interviewed yet')
    pg.click('[data-tab="acc"]'); pg.wait_for_timeout(100)
    check(pg.query_selector('[data-propose]') is None and '🔒' in pg.inner_text('#cf-view'), 'no accusation before the last chapter')
    # bag the key box and test it: the result comes back next chapter
    pg.click('[data-tab="inv"]'); pg.click('[data-room="vp"]'); pg.click('[data-tool="bag"]'); pg.click('.cf-it[data-item="0"]'); pg.wait_for_timeout(100)
    pg.click('[data-view="B"]'); pg.wait_for_timeout(100); pg.click('[data-ctab="lab"]'); pg.wait_for_timeout(100)
    pg.click('[data-test="threads"]'); pg.wait_for_timeout(150)
    check('next chapter' in pg.inner_text('#cf-view'), 'slow lab: the result comes back next chapter')
    pg.click('[data-ctab="cams"]'); pg.wait_for_timeout(100); pg.screenshot(path='test/shots/cf3_cams.png')
    # chapter 1 check-in with the right answers
    def checkin():
        pg.click('[data-tab="brief"]'); pg.wait_for_timeout(100)
        n = G("C.CHAPTERS[G.ch - 1].check.length")
        for i in range(n):
            r = G(f"C.CHAPTERS[G.ch - 1].check[{i}].right")
            pg.click(f'[data-chsel="{i}"][data-v="{r}"]')
        pg.click('[data-chap]'); pg.wait_for_timeout(200)
    checkin()
    check(G("G.ch") == 2 and G("G.chMiss") == 0, 'chapter 2 after a right check-in')
    pg.click('[data-tab="inv"]'); pg.click('[data-view="A"]'); pg.wait_for_timeout(100)
    check(len(pg.query_selector_all('.cf-rbtn')) == 9, 'chapter 2: four more rooms')
    pg.click('[data-view="B"]'); pg.click('[data-ctab="lab"]'); pg.wait_for_timeout(100)
    check('next chapter' not in pg.inner_text('#cf-view') and pg.query_selector('[data-pin="lab:a_keybox:threads"]') is not None, 'the lab result is back now')
    pg.click('[data-pin="lab:a_keybox:threads"]')
    # the locked phone (Detective B) opens with the code from Thảo's calendar (Detective A)
    pg.click('[data-ctab="files"]'); pg.wait_for_timeout(100); pg.click('[data-drawer="3"]'); pg.click('[data-doc="b_phone"]'); pg.wait_for_timeout(100)
    check(pg.query_selector('.cf-lock') is not None, 'Thảo\'s phone is locked')
    pg.fill('#cf-code-b_phone', '1111'); pg.click('[data-unlock="b_phone"]'); pg.wait_for_timeout(150)
    check(pg.query_selector('.cf-lock') is not None, 'a wrong code keeps it locked')
    pg.fill('#cf-code-b_phone', '2611'); pg.click('[data-unlock="b_phone"]'); pg.wait_for_timeout(150)
    check(pg.query_selector('.cf-lock') is None and pg.query_selector('.cf-sheet .cf-row') is not None, 'the right code opens the phone')
    pg.click('[data-pin="b_phone"]'); pg.wait_for_timeout(100); pg.screenshot(path='test/shots/cf3_phone.png')
    sv = pg.evaluate("(() => { const s = (gstat('casefiles').saves || {}).tet; return s ? [s.ch, s.acts.length] : null; })()")
    check(bool(sv) and sv[0] == 2 and sv[1] > 5, f'progress is saved ({sv})')
    # leave and come back: continue the saved case
    pg.evaluate("navigateTo('play', true)"); pg.wait_for_timeout(200); opengame(pg)
    check(pg.query_selector('[data-continue]') is not None, 'opening the case again offers to continue')
    pg.screenshot(path='test/shots/cf3_continue.png')
    pg.click('[data-continue]'); pg.wait_for_timeout(300)
    check(G("G.ch") == 2 and G("G.pins.length") >= 2 and G("!!G.unlocked.b_phone"), 'continued: chapter 2, the board and the opened phone are back')
    # Vietnamese mid-game
    pg.evaluate("setLang('vi')"); pg.wait_for_timeout(400)
    check(G("C.title") == 'Vàng Đêm Giao Thừa', 'switching to Vietnamese rebuilds the case in Vietnamese')
    pg.click('[data-tab="brief"]'); pg.wait_for_timeout(100); pg.screenshot(path='test/shots/cf3_vi.png')
    pg.evaluate("setLang('en')"); pg.wait_for_timeout(400)
    checkin()
    check(G("G.ch") == 3, 'chapter 3')
    # the attic chest opens with the year on Grandpa's photo
    pg.click('[data-tab="inv"]'); pg.click('[data-view="A"]'); pg.click('[data-tool="light"]'); pg.click('[data-room="gac"]'); pg.wait_for_timeout(100)
    pg.evaluate("document.querySelector('.cf-it[data-item=\"0\"]').dispatchEvent(new MouseEvent('click', {bubbles: true}))"); pg.wait_for_timeout(150)
    check(pg.query_selector('[data-unlock]') is not None, 'the chest is locked')
    pg.evaluate("document.querySelector('[id^=\"cf-code-it_gac_0\"]').value = '1979'"); pg.click('[data-unlock]'); pg.wait_for_timeout(150)
    check(G("!!G.unlocked['it:gac:0']"), 'the chest opens with 1979')
    # pin the gold's hiding place + strong clues, then accuse correctly
    G("(C.STRONG.filter((id) => { try { return !!GAME_MODS.casefiles.engine.G && true; } catch (e) { return false; } }), 0)")
    for cid in G("C.STRONG.filter((id) => !/^lab:|^b_phone$/.test(id)).slice(0, 4)"):
        pg.evaluate(f"{E}.act({{ t: 'pin', id: '{cid}', x: 20, y: 20 }})")
    pg.wait_for_timeout(200)
    pg.click('[data-tab="acc"]'); pg.wait_for_timeout(100)
    key = G("C.KEY")
    pg.click(f'[data-acc="who"][data-v="{key["who"]}"]'); pg.click(f'[data-acc="how"][data-v="{key["how"]}"]'); pg.click(f'[data-acc="why"][data-v="{key["why"]}"]')
    for i in range(3): pg.evaluate(f"(() => {{ const b = [...document.querySelectorAll('[data-ev]')].filter(x => !x.classList.contains('on'))[0]; b && b.click(); }})()"); pg.wait_for_timeout(60)
    pg.click('[data-propose]'); pg.wait_for_timeout(300)
    check(G("G.solved") is True, 'the right accusation solves the case')
    pg.screenshot(path='test/shots/cf3_solved.png')
    check(not pg.evaluate("(gstat('casefiles').saves || {}).tet"), 'the save is cleared once solved')
    # phone width
    ph = open_page(br, 390, 844, mobile=True); ph.evaluate("openGame('casefiles')"); ph.wait_for_timeout(400)
    if ph.query_selector('[data-mode="solo"]'): ph.click('[data-mode="solo"]')
    ph.evaluate("(() => { [...document.querySelectorAll('#gs-body button')].filter(x => /^\\s*Big/.test(x.textContent)).forEach(x => x.click()); const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play)/i.test(x.textContent)); b && b.click(); })()")
    ph.wait_for_timeout(800); ph.click('[data-tab="inv"]'); ph.wait_for_timeout(150); ph.screenshot(path='test/shots/cf3_phone_w.png')
    check(ph.evaluate("document.documentElement.scrollWidth") <= 392, 'phone: no sideways scrolling')
    check(not pg.errs and not ph.errs, f'no page errors {pg.errs[:2]} {ph.errs[:2]}')
print('ALL GOOD' if not fails else f'{len(fails)} PROBLEMS')
sys.exit(1 if fails else 0)
