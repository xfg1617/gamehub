#!/usr/bin/env python3
"""Dig Deep prompts from plain text (Dec 8 2026, Inna: "1000 questions, no repeats").

tools/digdeep/en_*.txt / vi_*.txt: one prompt per line
    Name a citrus fruit | orange, lemon, lime/limes, grapefruit, tangerine, ...
answers from MOST to LEAST common (other spellings after /, optional share after :, e.g. apple:35).
Shares follow the order: a smooth curve from the top answer (~30 %) down to ~0.06 % for the last one, scaled so they
add up to at most ~95 %. Lines starting with # are notes. Writes src/games/digdeep_p3_<lang>.js (window.DIG_P3[lang]),
ids e121.. / v91.. in file order (keep the order: ids are what the no-repeat memory and the answer counts use).
"""
import glob, json, math, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
START = {'en': 121, 'vi': 91}


def norm(s):
    s = s.lower().replace('đ', 'd')
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r'[^a-z0-9 ]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def shares(n, top):
    lo = 0.06
    r = (lo / top) ** (1 / max(1, n - 1))
    p = [top * r ** i for i in range(n)]
    tot = sum(p)
    if tot > 95:
        p = [x * 95 / tot for x in p]
    return p


def build(lang):
    out, seen_q, bad = [], set(), []
    # prompts already in the older files (digdeep_prompts_<lang>.js / _<lang>2.js) must not come back
    for f in glob.glob(os.path.join(ROOT, 'src', 'games', f'digdeep_prompts_{lang}*.js')):
        for m in re.finditer(r"\['[ev]\d+', '((?:[^'\\]|\\.)*)'", open(f, encoding='utf-8').read()):
            seen_q.add(norm(m.group(1)))
    old = len(seen_q)
    for f in sorted(glob.glob(os.path.join(ROOT, 'tools', 'digdeep', f'{lang}_*.txt'))):
        for ln, line in enumerate(open(f, encoding='utf-8'), 1):
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            if '|' not in line:
                bad.append(f'{os.path.basename(f)}:{ln} no |'); continue
            q, ans = [x.strip() for x in line.split('|', 1)]
            if norm(q) in seen_q:
                bad.append(f'{os.path.basename(f)}:{ln} repeated prompt: {q}'); continue
            seen_q.add(norm(q))
            items, names = [], set()
            for a in ans.split(','):
                a = a.strip()
                if not a:
                    continue
                fixed = None
                m = re.match(r'^(.*?):\s*([0-9.]+)$', a)
                if m:
                    a, fixed = m.group(1).strip(), float(m.group(2))
                parts = [x.strip() for x in a.split('/') if x.strip()]
                keys = [norm(x) for x in parts]
                if not keys or keys[0] in names:
                    continue
                parts = [p for p, k in zip(parts, keys) if k not in names or p == parts[0]]
                for k in keys:
                    names.add(k)
                items.append([parts, fixed])
            if len(items) < 8:
                bad.append(f'{os.path.basename(f)}:{ln} only {len(items)} answers: {q}'); continue
            fx = [x[1] for x in items if x[1] is not None]
            top = items[0][1] or 30
            auto = shares(len(items), top)
            row = []
            for (parts, fixed), p in zip(items, auto):
                v = fixed if fixed is not None else p
                v = round(v, 2) if v >= 0.1 else round(v, 3)
                row.append(parts[0] + ':' + str(v) + ''.join('/' + x for x in parts[1:]))
            out.append([q, ','.join(row)])
    print(lang, 'older prompts:', old)
    start = START[lang]
    pre = 'e' if lang == 'en' else 'v'
    data = [[f'{pre}{start + i}', q, a] for i, (q, a) in enumerate(out)]
    path = os.path.join(ROOT, 'src', 'games', f'digdeep_p3_{lang}.js')
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write(f'    /* Dig Deep prompts, part 3 ({lang}). Made by tools/digdeep/make_prompts.py from tools/digdeep/{lang}_*.txt: edit those, then re-run. */\n')
        fh.write(f'    window.DIG_P3 = window.DIG_P3 || {{}};\n    window.DIG_P3.{lang} = [\n')
        for d in data:
            fh.write('      ' + json.dumps(d, ensure_ascii=False) + ',\n')
        fh.write('    ];\n')
    print(lang, len(data), 'prompts ->', os.path.relpath(path, ROOT), f'(ids {pre}{start}..{pre}{start + len(data) - 1})')
    for b in bad:
        print('  !', b)
    return len(data)


if __name__ == '__main__':
    for lang in (sys.argv[1:] or ['en', 'vi']):
        build(lang)
