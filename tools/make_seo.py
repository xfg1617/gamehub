"""Search-engine pages (Dec 10 2026, Inna: "Google: per-game pages with title and description").
Run after `python3 build.py`: opens the built page and writes assets/site/seo.json = one entry per game
{id, slug, name, blurb, tag}. The next build turns it into functions/<slug>.js (each game's address gets its own
title, description and picture for Google and chat apps), sitemap.xml and robots.txt. Re-run when a game is added."""
import sys, os, json; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'test'))
from tlib import *
with sync_playwright() as p:
    br = launch(p); pg = br.new_page(); pg.goto('file://' + FILE); pg.wait_for_timeout(800)
    rows = pg.evaluate("""() => { const sl = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return Object.keys(GAME_MODS).filter((id) => !GAME_MODS[id].hidden).map((id) => {
      const m = GAME_MODS[id]; return { id, slug: sl(m.name), name: m.name, blurb: (m.blurb || '').replace(/<[^>]+>/g, ''), tag: ((m.rules || {}).tag || '').replace(/<[^>]+>/g, ''), solo: !!(typeof SOLO_MODE !== 'undefined' && SOLO_MODE[id]), bots: !(m.online && m.online.bots === false) };
    }); }""")
    rows.append({'id': 'naval', 'slug': 'sea-battle', 'name': 'Sea Battle', 'blurb': 'Hide your fleet, then call your shots and sink every enemy ship first.', 'tag': '', 'solo': False, 'bots': True})
    rows.append({'id': 'daily', 'slug': 'daily-word', 'name': 'Daily Word', 'blurb': 'Guess the five-letter word of the day in six tries.', 'tag': '', 'solo': True, 'bots': False})
    br.close()
seen = set(); out = []
for r in rows:
    if r['slug'] in seen: continue
    seen.add(r['slug']); out.append(r)
json.dump(out, open(os.path.join(ROOT, 'assets', 'site', 'seo.json'), 'w'), indent=1, ensure_ascii=False)
print(len(out), 'games:', ' '.join(r['slug'] for r in out))
