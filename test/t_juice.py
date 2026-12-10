"""Rewards everywhere (zz_juice.js): reward block on the result screen, missions, streak, chests, level up,
collection (wear an item), combos, Rewards page, home strip, phone width, Vietnamese."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from tlib import sync_playwright, launch, open_page, SHOTS

FINISH = """(o) => { openGame('tictactoe'); reportGame('tictactoe', o.res, { xp: o.xp, label: 'test' });
  gameResult({ title: o.res === 'win' ? 'You win!' : 'You lose', sub: 'test', tone: 'amber', rows: [], again: () => {} }); }"""

with sync_playwright() as p:
    br = launch(p)
    ok = True
    def check(c, m):
        global ok
        print(('PASS ' if c else 'FAIL ') + m)
        ok = ok and c

    # 1. quiet mode (automated tests): no pop-ups, the reward block is drawn at once
    pg = open_page(br)
    check(pg.evaluate("() => !!window.JUICE && !!document.getElementById('nav-rewards') && !!document.getElementById('jr-home')"), 'rewards module, side menu button, home strip')
    pg.evaluate(FINISH, {'res': 'win', 'xp': 30})
    pg.wait_for_timeout(500)
    txt = pg.evaluate("() => document.querySelector('#g-modal .jr') && document.querySelector('#g-modal .jr').innerText")
    check(bool(txt) and 'XP' in txt and 'First game today' in txt, 'reward block on the result screen: ' + (txt or '').replace('\n', ' | ')[:160])
    check(pg.evaluate("() => !!document.querySelector('#g-modal .jr-chest-btn')"), 'first win of the day drops a chest')
    check(pg.evaluate("() => !document.querySelector('.jr-lvup')"), 'no LEVEL UP pop-up under webdriver')
    check(pg.evaluate("() => !!document.getElementById('g-modal-again') && !!document.getElementById('g-modal-lobby')"), 'result buttons still there')
    pg.click('#g-modal .jr-chest-btn'); pg.wait_for_timeout(300)
    check(pg.evaluate("() => !!document.querySelector('#g-modal .jr-reveal [data-wear]')"), 'chest opens to an item with WEAR IT')
    pg.click('#g-modal [data-wear]'); pg.wait_for_timeout(100)
    eq = pg.evaluate("() => profile.rw.eq")
    check(len(eq) == 1, 'wearing the chest item: %s' % eq)
    st = pg.evaluate("() => myPublicStats().cos")
    kind = pg.evaluate("() => { const id = Object.values(profile.rw.eq)[0]; return JUICE.ITEMS.find(x => x.id === id).k; }")
    check((st and any(st.values())) or kind not in ('frame', 'color', 'title'), 'public stats carry the look: %s (%s)' % (st, kind))
    check(pg.evaluate("() => profile.rw.st.n === 1 && profile.rw.mis.ids.length === 3"), 'streak day 1, 3 missions')
    pg.screenshot(path=os.path.join(SHOTS, 'juice_result.png'))

    # missions finish: play more games
    for i in range(4): pg.evaluate(FINISH, {'res': 'win', 'xp': 10})
    m = pg.evaluate("() => profile.rw.mis")
    check(len(m['done']) >= 1, 'missions finished after 5 games: %s' % m['done'])
    check(pg.evaluate("() => profile.rw.ws") == 5, 'win streak counted')

    # rewards page + wear / take off + Vietnamese
    pg.evaluate("() => { document.getElementById('g-modal').classList.add('hidden'); navigateTo('play'); openRewards(); }")
    pg.wait_for_timeout(200)
    check(pg.evaluate("() => document.querySelectorAll('#jr-page .jr2-it').length") >= 6, 'collection shows the frames')
    pg.evaluate("() => document.querySelector('#jr-page [data-tab=title]').click()")
    pg.wait_for_timeout(100)
    pg.evaluate("() => document.querySelector('#jr-page .jr2-it.locked').click()")
    pg.screenshot(path=os.path.join(SHOTS, 'juice_page.png'))
    pg.evaluate("() => setLang('vi')"); pg.wait_for_timeout(300)
    check('Bộ sưu tập' in pg.evaluate("() => document.getElementById('jr-page').innerText"), 'Rewards page in Vietnamese')
    pg.evaluate("() => setLang('en')")
    pg.evaluate("() => document.getElementById('jr-page').remove()")

    # combos
    pg.evaluate("() => { JUICE._reset(); for (let i = 0; i < 5; i++) JUICE.good(document.body, '+10'); }")
    check('ON FIRE' in pg.evaluate("() => document.getElementById('jr-combo').textContent"), 'x5 combo = ON FIRE')
    pg.evaluate("() => JUICE.miss()")
    check(pg.evaluate("() => document.getElementById('jr-combo').textContent") == 'COMBO LOST', 'miss after a run = COMBO LOST')
    check(not pg.errs, 'no page errors: %s' % pg.errs[:3])
    pg.context.close()

    # 2. full show: LEVEL UP pop-up with an unlock
    pg = open_page(br)
    pg.evaluate("() => { window.__juiceFx = true; profile.xp = 95; }")
    pg.evaluate(FINISH, {'res': 'win', 'xp': 30})
    pg.wait_for_selector('.jr-lvup', timeout=8000)
    t = pg.evaluate("() => document.querySelector('.jr-lvup').innerText")
    check('2' in t and 'Teal name' in t, 'LEVEL UP 2 unlocks the teal name')
    pg.screenshot(path=os.path.join(SHOTS, 'juice_levelup.png'))
    pg.click('.jr-lvup [data-w="1"]'); pg.wait_for_timeout(1500)
    check(pg.evaluate("() => profile.rw.eq.color") == 'c-teal', 'Wear it now puts it on')
    check(pg.evaluate("() => getComputedStyle(document.getElementById('nav-username')).color") == 'rgb(45, 212, 191)', 'side menu name turns teal')
    check(not pg.errs, 'no page errors (full show): %s' % pg.errs[:3])
    pg.context.close()

    # 3. phone width: result screen and Rewards page fit
    pg = open_page(br, 390, 844, mobile=True)
    pg.evaluate(FINISH, {'res': 'loss', 'xp': 10}); pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(SHOTS, 'juice_phone_result.png'))
    w1 = pg.evaluate("() => document.documentElement.scrollWidth")
    pg.evaluate("() => { document.getElementById('g-modal').classList.add('hidden'); openRewards(); }"); pg.wait_for_timeout(200)
    pg.screenshot(path=os.path.join(SHOTS, 'juice_phone_page.png'))
    w2 = pg.evaluate("() => document.documentElement.scrollWidth")
    check(w1 <= 390 and w2 <= 390, 'no sideways scroll on a phone (%d, %d)' % (w1, w2))
    check(not pg.errs, 'no page errors (phone): %s' % pg.errs[:3])
    br.close()
    print('ALL PASS' if ok else 'SOME FAILED')
    sys.exit(0 if ok else 1)
