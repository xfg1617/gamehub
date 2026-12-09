# Scenes (zz_scenes.js): every game opens with its place behind it, no errors, and the foreground never covers the top bar.
import sys; sys.path.insert(0, 'test')
from tlib import *
WANT = {'poker': 'room', 'blackjack': 'room', 'kittens': 'room', 'colorclash': 'room', 'fibber': 'room', 'thirteen': 'room',
        'dominoes': 'room', 'chess': 'park', 'checkers': 'park', 'caro': 'park', 'tictactoe': 'park', 'c4': 'park', 'hedge': 'park',
        'pool': 'hall', 'isles': 'sea', 'tunnel': 'mine', 'guild': 'castle', 'manor': 'mansion', 'tycoon': 'city', 'trivia': 'stage',
        'wordconnect': 'library', 'bowling': 'quiet', 'bumpoff': 'quiet', 'digdeep': None, 'casefiles': None}
bad = 0
with sync_playwright() as p:
    br = launch(p)
    for w, h in [(1690, 903), (390, 844)]:
        pg = open_page(br, w, h, mobile=w < 600)
        for g, k in WANT.items():
            pg.errs.clear()
            pg.evaluate(f"navigateTo('play', true); openGame('{g}')"); pg.wait_for_timeout(250)
            if pg.query_selector('[data-mode="solo"]'): pg.click('[data-mode="solo"]'); pg.wait_for_timeout(150)
            if pg.query_selector('#su-go'): pg.click('#su-go')
            pg.wait_for_timeout(900)
            r = pg.evaluate("""(() => { const fg = document.getElementById('sc-fg'); let cov = 0;
              if (fg && getComputedStyle(fg).display !== 'none') { const c = fg.getContext('2d'), sx = fg.width / innerWidth, sy = fg.height / innerHeight;
                const d = c.getImageData(0, 0, Math.ceil(600 * sx), Math.ceil(56 * sy)).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) cov++; }
              return { key: window.SCENES && (SCENES._draw(), SCENES.key || null), on: document.body.classList.contains('sc-on'), cov }; })()""")
            ok = r['key'] == k and r['on'] == (k not in (None, 'quiet')) and r['cov'] == 0 and not pg.errs
            if not ok: bad += 1; print('FAIL', w, g, r, pg.errs[:2])
        pg.evaluate("navigateTo('play', true)"); pg.wait_for_timeout(300)
        if pg.evaluate("document.body.classList.contains('sc-on')"): bad += 1; print('FAIL scene still on at home')
        pg.close()
    br.close()
print('t_scenes:', 'PASS' if not bad else f'{bad} FAIL')
