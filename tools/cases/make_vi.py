"""Builds src/games/case_vi.js (Vietnamese text for the older Case Files cases) from tools/cases/vi_<case>.txt.
Each .txt is pairs of lines: the English text as a JSON string (times like "9:20 pm" written {T}, 4-digit numbers {N}),
then the Vietnamese line (same {T} / {N} in the same order). casefiles.js swaps them in when the site is in Vietnamese.
Run: python3 tools/cases/make_vi.py   (then python3 build.py)"""
import json, os, re, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(os.path.dirname(here))
out, bad = {}, 0
for f in sorted(os.listdir(here)):
    m = re.fullmatch(r'vi_(\w+)\.txt', f)
    if not m: continue
    lines = [l for l in open(os.path.join(here, f), encoding='utf-8').read().split('\n') if l.strip()]
    if len(lines) % 2: sys.exit(f + ': odd number of lines')
    d = {}
    for i in range(0, len(lines), 2):
        en, vi = json.loads(lines[i]), lines[i + 1]
        for ph in ('{T}', '{N}'):
            if en.count(ph) != vi.count(ph): print(f, 'placeholder count differs:', en[:60]); bad += 1
        d[en] = vi
    out[m.group(1)] = d
    print(m.group(1), len(d), 'lines')
if bad: sys.exit(1)
js = ('/* Case Files: Vietnamese text for the older cases (made by tools/cases/make_vi.py from tools/cases/vi_*.txt; edit those). */\n'
      'window.CASE_VI = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(root, 'src/games/case_vi.js'), 'w', encoding='utf-8').write(js)
