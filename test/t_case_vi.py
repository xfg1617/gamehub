"""Case Files in Vietnamese (Dec 2026): the older cases (Harbor Pearl, Night Gallery) are translated by case_vi.js.
Checks: every version of the gallery case is still fair in Vietnamese, the case text really is Vietnamese (no English
lines left except names / ids), times turn into 24-hour form, and a solo game of each case opens and shows Vietnamese.
Prints NO solutions."""
import sys; sys.path.insert(0, 'test')
from tlib import *
E = 'GAME_MODS.casefiles.engine'
fails = 0
def check(ok, msg):
    global fails; print('PASS' if ok else 'FAIL', msg); fails += 0 if ok else 1
with sync_playwright() as p:
    br = launch(p); pg = open_page(br, 1200, 800)
    r = pg.evaluate(f"""(() => {{ const m = {E};
      const strs = (c) => {{ const set = new Set(); const walk = (o, k) => {{ if (typeof o === 'string') {{ if (o.length > 12 && !/^<svg/.test(o) && !['art','id','who','k','icon','look'].includes(k)) set.add(o); }}
        else if (Array.isArray(o)) o.forEach((x) => walk(x, k)); else if (o && typeof o === 'object') Object.entries(o).forEach(([kk, v]) => {{ if (!['S','KEY'].includes(kk)) walk(v, kk); }}); }};
        const vs = c.make ? Array.from({{ length: c.variants }}, (_, v) => [0, 1, 2].map((off) => c.make({{ v, off, code: '4417' }}))).flat() : [c];
        vs.forEach((C) => walk(C)); return set; }};
      const en = {{}}; m.cases().forEach((c) => {{ if (c.id !== 'tet') en[c.id] = strs(c); }});
      LANG.code = 'vi'; document.dispatchEvent(new Event('ps-lang'));
      const out = {{ left: {{}}, unfair: [], pm: [] }};
      m.cases().forEach((c) => {{ if (c.id === 'tet') return; const vi = strs(c);
        out.left[c.id] = [...vi].filter((s) => en[c.id].has(s) && /[a-z]{{3,}} [a-z]{{3,}}/.test(s) && !/^[A-Z][a-z]+ [A-Z][a-z]+$/.test(s));
        out.pm.push(...[...vi].filter((s) => /\\d:\\d\\d ?(am|pm)\\b/.test(s)));
        if (c.make) for (let v = 0; v < c.variants; v++) for (let off = 0; off < 3; off++) {{ const bad = m.fair(c.make({{ v, off, code: '1234' }})); if (bad.length) out.unfair.push(v + '/' + off + ': ' + bad.length); }} }});
      return out; }})()""")
    for k, v in r['left'].items(): check(not v, f'{k}: no English sentences left in Vietnamese ({len(v)})' + (' e.g. ' + v[0][:60] if v else ''))
    check(not r['pm'], f"times shown as 24-hour ({len(r['pm'])} with am/pm)")
    check(not r['unfair'], 'Night Gallery: every version still fair in Vietnamese')
    for cid, word in (('harbor', 'Khách sạn Grand Harbor'), ('gallery', 'Bảo tàng Mỹ thuật Seabright')):
        pg.evaluate(f"""(() => {{ const st = gstat('casefiles'); st.saves = {{}}; }})()""")
        pg.evaluate("openGame('casefiles')"); pg.wait_for_timeout(400)
        if pg.query_selector('[data-mode="solo"]'): pg.click('[data-mode="solo"]')
        cat, name = {'harbor': ('Quick|Nhanh|Ngắn', 'Harbor Pearl|Viên Ngọc'), 'gallery': ('Standard|Vừa|Thường', 'Night Gallery|Phòng Tranh')}[cid]
        pg.wait_for_timeout(200)
        pg.evaluate("(re) => [...document.querySelectorAll('#gs-body button')].filter(x => new RegExp('^\\\\s*(' + re + ')').test(x.textContent)).forEach(x => x.click())", cat); pg.wait_for_timeout(150)
        pg.evaluate("(re) => [...document.querySelectorAll('#gs-body button')].filter(x => new RegExp(re).test(x.textContent)).forEach(x => x.click())", name); pg.wait_for_timeout(200)
        pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play|bắt đầu|chơi)/i.test(x.textContent)); b && b.click(); })()")
        pg.wait_for_timeout(1500)
        txt = pg.evaluate("document.querySelector('#gs-body').innerText")
        check(word in txt, f'{cid}: the case opens with Vietnamese text')
        pg.screenshot(path=f'test/shots/case_vi_{cid}.png')
        pg.evaluate("GT.started = false; navigateTo('play')"); pg.wait_for_timeout(300)
        pg.evaluate("(() => { const b = [...document.querySelectorAll('button')].find(x => /Leave game|Rời/.test(x.textContent) && x.offsetParent); b && b.click(); })()"); pg.wait_for_timeout(300)
    check(not pg.errs, f'no page errors {pg.errs[:3]}')
sys.exit(1 if fails else 0)
