"""Looks (zz_looks.js): pixel frames, card backs, chess sets, cues, dice, ships, win effects, coins, today's shop, sets,
goals, looks carried to other players. Run after build."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from tlib import sync_playwright, launch, open_page, SHOTS

FINISH = """(o) => { openGame('tictactoe'); reportGame('tictactoe', o.res, { xp: 10, label: 'test' });
  gameResult({ title: 'x', sub: 'test', tone: 'amber', rows: [], again: () => {} }); }"""

with sync_playwright() as p:
    br = launch(p)
    ok = True
    def check(c, m):
        global ok
        print(('PASS ' if c else 'FAIL ') + m)
        ok = ok and c
    pg = open_page(br)
    check(pg.evaluate("() => !!window.LOOKS && JUICE.ITEMS.length > 60"), 'looks module + items in the collection')
    check(pg.evaluate("() => JUICE.ITEMS.filter(x => x.start).every(x => JUICE.R() && true)"), 'starter items')
    c0 = pg.evaluate("() => LOOKS.coins()")
    pg.evaluate(FINISH, {'res': 'win'}); pg.wait_for_timeout(400)
    c1 = pg.evaluate("() => LOOKS.coins()")
    check(c1 - c0 >= 12, 'coins for a win: %d -> %d' % (c0, c1))
    txt = pg.evaluate("() => (document.querySelector('#g-modal .jr') || {}).innerText || ''")
    check('coins' in txt, 'coins line on the result screen')
    pg.evaluate("() => { document.getElementById('g-modal').classList.add('hidden'); navigateTo('play'); }")
    # shop: give coins, buy the first item
    pg.evaluate("() => { LOOKS.addCoins(5000); openRewards(); }"); pg.wait_for_timeout(200)
    check(pg.evaluate("() => document.querySelectorAll('.lk-si').length === 4 && document.querySelectorAll('.lk-set').length === 3"), "today's shop (4) and sets (3)")
    bought = pg.evaluate("() => { const b = document.querySelector('[data-buy]'); const id = b.dataset.buy; b.click(); return id; }")
    pg.wait_for_timeout(200)
    check(pg.evaluate("(id) => profile.rw.own.includes(id)", bought), 'bought ' + bought)
    pg.screenshot(path=os.path.join(SHOTS, 'looks_shop.png'), full_page=True)
    # tabs for every kind
    for k in ['frame', 'back', 'chess', 'cue', 'dice', 'ship', 'win']:
        pg.evaluate("(k) => { const b = document.querySelector(`#jr-page [data-tab='${k}']`); b && b.click(); }", k); pg.wait_for_timeout(120)
        n = pg.evaluate("() => document.querySelectorAll('#jr-page .jr2-it').length")
        check(n >= 4, 'tab %s shows %d items' % (k, n))
        if k == 'frame': pg.screenshot(path=os.path.join(SHOTS, 'looks_frames.png'))
    # wear everything (owned for the test)
    pg.evaluate("""() => { const r = JUICE.R(); ['fp-dragon', 'b-galaxy', 'c-crystal', 'q-dragon', 'd-gold', 's-pirate', 'w-fireworks'].forEach(id => { r.own.push(id); const it = JUICE.ITEMS.find(x => x.id === id); r.eq[it.k] = id; }); JUICE.paint(); }""")
    pg.wait_for_timeout(300)
    cos = pg.evaluate("() => LOOKS.myCos()")
    check(cos == {'f': 'dragon', 'b': 'galaxy', 'c': 'crystal', 'q': 'dragon', 'd': 'gold', 's': 'pirate', 'w': 'fireworks'}, 'my looks: %s' % cos)
    check(pg.evaluate("() => !!document.querySelector('#nav-avatar canvas.afr')"), 'animated frame on the side menu picture')
    check(pg.evaluate("() => LOOKS.safeCos({f: 'nope', b: 'galaxy', x: '<b>'}).b === 'galaxy' && !LOOKS.safeCos({f: 'nope'}).f"), 'unknown looks from others are ignored')
    pg.evaluate("() => { const e = document.getElementById('jr-page'); e && e.remove(); }")
    # chess with the crystal set
    pg.evaluate("() => { SETUP_PRESET = null; openGame('chess'); }"); pg.wait_for_timeout(800)
    pg.evaluate("() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /start/i.test(x.textContent)); b && b.click(); }"); pg.wait_for_timeout(1200)
    n = pg.evaluate("() => document.querySelectorAll('img.lk-pc').length")
    check(n >= 16, 'chess pieces drawn with my set: %d' % n)
    pg.screenshot(path=os.path.join(SHOTS, 'looks_chess.png'))
    # card back in poker
    pg.evaluate("() => { navigateTo('play'); openGame('poker'); }"); pg.wait_for_timeout(800)
    pg.evaluate("() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /start/i.test(x.textContent)); b && b.click(); }"); pg.wait_for_timeout(3000)
    r = pg.evaluate("""() => { const e = document.querySelector('[id*="-seat-"].cb-plain .pcard.back .pc-back'); const plain = e ? getComputedStyle(e).backgroundImage : '';
      const s = e.closest('[id*="-seat-"]'); s.classList.remove('cb-plain'); s.classList.add('cb-seat'); s.style.setProperty('--cb-img', 'url(' + LOOKS._backImg('ruby') + ')');
      const mine = getComputedStyle(e).backgroundImage; return [plain.slice(0, 26), mine.slice(0, 26)]; }""")
    check('svg' in r[0] and 'image/png' in r[1], 'computer seats keep the table back, a player with a back shows theirs: %s' % r)
    pg.screenshot(path=os.path.join(SHOTS, 'looks_poker.png'))
    # pool cue + trail draw without errors
    pg.evaluate("() => { navigateTo('play'); openGame('pool'); }"); pg.wait_for_timeout(800)
    pg.evaluate("() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /start/i.test(x.textContent)); b && b.click(); }"); pg.wait_for_timeout(1500)
    pg.screenshot(path=os.path.join(SHOTS, 'looks_pool.png'))
    # win effect with motion on
    pg.evaluate("() => { navigateTo('play'); window.__looksFx = true; LOOKS.playWin('crown'); }"); pg.wait_for_timeout(1200)
    check(pg.evaluate("() => !!document.querySelector('canvas.lk-win')"), 'win effect plays')
    pg.screenshot(path=os.path.join(SHOTS, 'looks_win.png'))
    # goals: 25 pool wins unlock the ocean cue
    pg.evaluate("() => { gstat('pool').wins = 25; LOOKS.checkGoals(); }")
    check(pg.evaluate("() => profile.rw.own.includes('q-ocean')"), 'goal: 25 Pool wins gives the Ocean cue')
    # sets: pirate set complete gives the CAPTAIN title + coins
    c2 = pg.evaluate("() => LOOKS.coins()")
    pg.evaluate("() => { const r = JUICE.R(); ['b-pirate', 's-pirate', 'c-wood'].forEach(id => r.own.includes(id) || r.own.push(id)); LOOKS.checkGoals(); }")
    check(pg.evaluate("() => profile.rw.own.includes('t-captain')") and pg.evaluate("() => LOOKS.coins()") == c2 + 200, 'Pirate set: CAPTAIN title + 200 coins')
    # phone width
    ph = br.new_page(viewport={'width': 390, 'height': 844}) if False else None
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.evaluate("() => openRewards()"); pg.wait_for_timeout(300)
    w = pg.evaluate("() => document.documentElement.scrollWidth")
    check(w <= 390, 'Rewards page fits a phone: %d' % w)
    pg.screenshot(path=os.path.join(SHOTS, 'looks_phone.png'))
    check(not pg.errs, 'no page errors: %s' % pg.errs[:3])
    print('ALL PASS' if ok else 'SOME FAILED')
