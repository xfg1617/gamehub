"""Dig Deep: prompt lists are well formed, answer matching, today's dig (same prompts, once a day), a whole solo dig with
typed answers, a table with 3 computer players, Vietnamese, phone width.  python3 test/t_digdeep.py"""
import sys, time; sys.path.insert(0, 'test')
from tlib import *
ok = True
def check(c, msg):
    global ok; ok = ok and bool(c); print(('PASS ' if c else 'FAIL ') + msg)

def play(pg, answers, limit=60):
    """type answers (the first of each prompt's list, or a rare one) until the dig ends"""
    t0 = time.time(); typed = 0
    while time.time() - t0 < limit:
        st = pg.evaluate("""(() => { const G = GAME_MODS.digdeep.engine.G; if (!G) return null; const inp = document.getElementById('dd-in');
            return { qi: G.qi, over: !!G.over, open: !!(inp && !inp.disabled), nx: !!document.getElementById('dd-nx'), go: !!document.getElementById('dd-go') }; })()""")
        if st is None: break
        if st['over']: return typed
        if st['go']: pg.click('#dd-go')
        elif st['open']:
            a = answers(st['qi'])
            pg.fill('#dd-in', a); pg.press('#dd-in', 'Enter'); typed += 1; pg.wait_for_timeout(120)
        elif st['nx']: pg.click('#dd-nx')
        pg.wait_for_timeout(100)
    return typed

with sync_playwright() as p:
    br = launch(p); pg = open_page(br)
    r = pg.evaluate("""(() => { const E = GAME_MODS.digdeep.engine, out = {};
      ['en', 'vi'].forEach((L) => { const P = E.prompts(L), ids = new Set(), bad = [];
        P.forEach((pr) => { if (ids.has(pr.id)) bad.push('dup id ' + pr.id); ids.add(pr.id);
          if (pr.a.length < 8) bad.push(pr.id + ' only ' + pr.a.length + ' answers');
          const names = new Set(); pr.a.forEach((e) => { const n = e.name.toLowerCase(); if (names.has(n)) bad.push(pr.id + ' twice: ' + e.name); names.add(n); if (!(e.p > 0)) bad.push(pr.id + ' no share: ' + e.name); }); });
        out[L] = { n: P.length, bad }; });
      return out; })()""")
    print('prompts:', r['en']['n'], 'English,', r['vi']['n'], 'Vietnamese')
    check(r['en']['n'] >= 1000 and r['vi']['n'] >= 1000, '1,000+ prompts in both languages')
    fr = pg.evaluate("""(() => { const E = GAME_MODS.digdeep.engine, st = gstat('digdeep'), old = st.seen; st.seen = {};
      const got = new Set(); let rep = 0, soon = 0; const today = new Set(); for (let d = E.dayNo(); d < E.dayNo() + 21; d++) E.dailySet('en', d).forEach((p) => today.add(p.id));
      for (let g = 0; g < 100; g++) E.freshPick('en', 7).forEach((id) => { if (got.has(id)) rep++; if (today.has(id)) soon++; got.add(id); E.markSeen('en', id); });
      st.seen = old; return { n: got.size, rep, soon }; })()""")
    check(fr['rep'] == 0 and fr['soon'] == 0 and fr['n'] == 700, f"100 practice games in a row: {fr['n']} different prompts, never a repeat, none from the next 3 weeks of daily digs")
    check(not r['en']['bad'] and not r['vi']['bad'], 'every prompt has 8+ different answers with shares ' + str((r['en']['bad'] + r['vi']['bad'])[:4]))
    m = pg.evaluate("""(() => { const E = GAME_MODS.digdeep.engine, en = E.prompts('en'), vi = E.prompts('vi');
      const f = (P, id, t) => { const e = E.find(P.find((x) => x.id === id), t); return e ? e.name : null; };
      return [f(en, 'e01', 'Strawberies'), f(en, 'e01', 'an apple'), f(en, 'e01', 'cherries'), f(en, 'e01', 'banana'), f(vi, 'v01', 'pho'), f(vi, 'v01', 'bun bo'), f(vi, 'v01', 'hu tieu'), f(en, 'e02', 'nu york'), f(en, 'e01', 'aple'), f(vi, 'v48', 'cờ'), f(vi, 'v36', 'dế')]; })()""")
    print('   matches:', m)
    check(m[0] == 'strawberry' and m[1] == 'apple' and m[2] == 'cherry' and m[3] is None, 'spelling slips, "an" and plurals are fine; wrong answers are refused')
    check(m[4] == 'phở' and m[5] == 'bún bò huế' and m[6] == 'hủ tiếu' and m[9] == 'cờ' and m[10] == 'dế', 'Vietnamese without accents matches')
    d = pg.evaluate("""(() => { const E = GAME_MODS.digdeep.engine; const a = E.dailySet('en', 5).map((p) => p.id), b = E.dailySet('en', 5).map((p) => p.id), c = E.dailySet('en', 6).map((p) => p.id);
      const seen = new Set(); let rep = 0; for (let d = 1; d <= 10; d++) E.dailySet('en', d).forEach((p) => { if (seen.has(p.id)) rep++; seen.add(p.id); });
      return { same: a.join() === b.join(), diff: a.join() !== c.join(), n: a.length, rep, today: E.dayNo() }; })()""")
    check(d['same'] and d['diff'] and d['n'] == 7 and d['rep'] == 0, f"today's dig: 7 prompts, the same for everyone, new each day, no repeats in 10 days (today = #{d['today']})")
    check(pg.evaluate("GAME_MODS.digdeep.engine.meters(30)") == 144 and pg.evaluate("GAME_MODS.digdeep.engine.rare(0.05)[1]") == 'LEGENDARY', 'meters and rarity names')

    # solo: today's dig
    pg.evaluate("openGame('digdeep')"); pg.wait_for_timeout(300)
    for k, v in (('lang', 'en'), ('n', '1'), ('mode', 'daily')): pg.click(f'[data-k="{k}"][data-v="{v}"]')
    pg.click('#su-go'); pg.wait_for_timeout(500)
    check(pg.query_selector('#dd-go') and pg.query_selector('#dd-earth'), 'intro panel and the earth')
    pg.screenshot(path='test/shots/digdeep_intro.png')
    pg.click('#dd-go'); pg.wait_for_timeout(300)
    # a wrong answer first
    pg.fill('#dd-in', 'zzqx'); pg.press('#dd-in', 'Enter'); pg.wait_for_timeout(150)
    check("isn't on our list" in pg.inner_text('#dd-msg') and not pg.evaluate("document.getElementById('dd-in').disabled"), 'an answer not on the list is refused and you can try again')
    pg.screenshot(path='test/shots/digdeep_prompt.png')
    rare_pick = lambda qi: pg.evaluate(f"(() => {{ const G = GAME_MODS.digdeep.engine.G, a = G.list[{qi}].a; return a[{qi} % 2 ? a.length - 1 : 0].name; }})()")
    pg.fill('#dd-in', rare_pick(0)); pg.press('#dd-in', 'Enter'); pg.wait_for_timeout(300)
    check(pg.query_selector('.dd-rare') and not pg.query_selector('.dd-bar'), 'result: rarity chip, no list of other answers')
    pg.wait_for_timeout(900); pg.screenshot(path='test/shots/digdeep_answer.png')
    pg.click('#dd-nx')
    n = play(pg, rare_pick)
    G = pg.evaluate("(() => { const G = GAME_MODS.digdeep.engine.G, d = G.dig[0]; return { total: d.total, finds: d.finds.length, got: d.finds.filter(Boolean).length, over: G.over }; })()")
    check(G['over'] and G['finds'] == 7 and G['got'] == 7, f"7 prompts dug, all found: {G['total']} m")
    pg.wait_for_timeout(1200); pg.screenshot(path='test/shots/digdeep_end.png')
    check(pg.query_selector('#dd-sh') and 'M DEEP' in pg.inner_text('#dd-panel'), 'summary with COPY RESULT')
    st = pg.evaluate("gstat('digdeep')")
    check(st.get('streak') == 1 and st['daily']['en']['day'] == d['today'], 'daily streak saved')
    # opening today's dig again: already done
    pg.evaluate("openGame('digdeep')"); pg.wait_for_timeout(300)
    pg.click('[data-k="mode"][data-v="daily"]'); pg.click('#su-go'); pg.wait_for_timeout(400)
    check('DUG TODAY' in pg.inner_text('#dd-panel'), "today's dig can only be played once (offers Practice)")
    pg.click('#dd-ag'); pg.wait_for_timeout(300)
    check(pg.evaluate("document.querySelector('[data-k=\"mode\"][data-v=\"practice\"]').classList.contains('on')"), 'Practice is picked after that')

    # a table with 3 computer players
    pg.evaluate("openGame('digdeep')"); pg.wait_for_timeout(300)
    for k, v in (('n', '4'), ('pn', '5'), ('lang', 'en')): pg.click(f'[data-k="{k}"][data-v="{v}"]')
    pg.click('#su-go'); pg.wait_for_timeout(400)
    check(len(pg.query_selector_all('#dd-tags .tg-seat')) == 4, 'four name tags at the table')
    pg.screenshot(path='test/shots/digdeep_table.png')
    play(pg, lambda qi: pg.evaluate(f"GAME_MODS.digdeep.engine.G.list[{qi}].a[0].name"), 120)
    pg.wait_for_timeout(2600)
    t = pg.evaluate("(() => { const G = GAME_MODS.digdeep.engine.G; return G.dig.map((d) => [d.name, d.total, d.finds.filter((f) => f && f.shared).length]); })()")
    print('   table:', t)
    check(pg.query_selector('#g-modal:not(.hidden)'), 'result screen at the end of the table game')
    check(all(x[1] >= 0 for x in t) and sum(x[1] for x in t[1:]) > 0, 'computer players dig too')
    pg.evaluate("document.getElementById('g-modal').classList.add('hidden')")

    # Vietnamese
    pg.evaluate("openGame('digdeep')"); pg.wait_for_timeout(300)
    for k, v in (('lang', 'vi'), ('n', '1'), ('mode', 'practice')): pg.click(f'[data-k="{k}"][data-v="{v}"]')
    pg.click('#su-go'); pg.wait_for_timeout(400); pg.click('#dd-go'); pg.wait_for_timeout(300)
    q = pg.inner_text('.dd-q')
    check('Kể tên' in q or any(ch in q for ch in 'ăâđêôơư'), 'Vietnamese prompt: ' + q)
    pg.evaluate("GAME_MODS.digdeep.engine.G && (GAME_MODS.digdeep.engine.G.tok = -1)")
    br.close()

    # phone
    br = launch(p); pg = open_page(br, 390, 844, mobile=True)
    pg.evaluate("openGame('digdeep')"); pg.wait_for_timeout(300)
    pg.click('[data-k="mode"][data-v="practice"]'); pg.click('#su-go'); pg.wait_for_timeout(400); pg.click('#dd-go'); pg.wait_for_timeout(300)
    w = pg.evaluate("[document.documentElement.scrollWidth, innerWidth]")
    check(w[0] <= w[1], f'phone: no sideways scrolling {w}')
    pg.screenshot(path='test/shots/digdeep_phone.png')
    check(not pg.errs, 'no page errors on phone ' + str(pg.errs[:2]))
    br.close()
print('ALL PASS' if ok else 'SOME FAILED')
