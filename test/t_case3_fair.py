"""Big case "Gold on New Year's Eve" (Dec 2026): every version (5 culprits x 3 time nudges) must be solvable from the clues,
in English and in Vietnamese: the culprit is in the altar room at the right minute, nobody else is, every innocent suspect
has a record, all cameras are dark in the blackout, the culprit is seen at the office door before it, the gold is in exactly
one place and every key clue exists. Prints NO solutions."""
import sys; sys.path.insert(0, 'test')
from tlib import *
E = 'GAME_MODS.casefiles.engine'
with sync_playwright() as p:
    br = launch(p); pg = open_page(br, 1200, 800)
    pg.evaluate("openGame('casefiles')"); pg.wait_for_timeout(400)
    if pg.query_selector('[data-mode="solo"]'): pg.click('[data-mode="solo"]')
    pg.evaluate("(() => { const b = [...document.querySelectorAll('#gs-body button')].find(x => /^\\s*(start|play)/i.test(x.textContent)); b && b.click(); })()")
    pg.wait_for_timeout(600)
    res = pg.evaluate(f"""(() => {{ const out = [], seen = new Set();
      for (const lang of ['en', 'vi']) {{ LANG.code = lang; document.dispatchEvent(new Event('ps-lang')); const base = {E}.cases().find(c => c.id === 'tet');
        for (let v = 0; v < base.variants; v++) for (let off = 0; off < 3; off++) {{ const C = base.make({{ v, off, code: '1234' }}); seen.add(C.variant); const bad = {E}.fair(C); if (bad.length) out.push(lang + ' version ' + v + '/' + off + ': ' + bad.join('; ')); }} }}
      LANG.code = 'en'; document.dispatchEvent(new Event('ps-lang')); return {{ out, n: seen.size }}; }})()""")
    for line in res['out'][:10]: print('FAIL', line)
    print('PASS' if not res['out'] else 'FAIL', f"all {res['n']} culprits x 3 time nudges are fair, in English and Vietnamese")
    print('PASS' if not pg.errs else 'FAIL', 'no page errors', pg.errs[:3])
    sys.exit(1 if res['out'] or pg.errs else 0)
