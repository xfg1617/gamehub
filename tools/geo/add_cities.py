#!/usr/bin/env python3
"""Find MORE street-view places for Where Am I? (Nov 30 2026, Inna: "add more locations that fit our criteria").

Takes the map's cities (tools/geo/cities_countries.json = GEO_CITIES + the country each one is in, worked out from the
Natural Earth country shapes) that are not used yet, and searches around each one, not just at its centre: the centre,
then 8 points ~3 km out, then 8 points ~7 km out. A spot is kept when it passes the same test as check_streets.py
(full 360 view, on a street with more pictures to walk to). Big cities get several spots in different parts of town
(tier 1: 3, tier 2: 2, tier 3: 1), each at least 1.5 km from every other spot.

The spot's position is the picture's real position, so the answer on the map is exact.
New spots are appended to tools/geo/streets.py (section "added by add_cities.py") and geo_streets.js is rewritten.
    python3 tools/geo/add_cities.py
"""
import json, math, os, re, sys, threading
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'check_streets.py')).read().replace('\nmain()\n', '\n')
cs = {'__file__': os.path.join(HERE, 'check_streets.py'), '__name__': 'cs'}; exec(compile(src, 'check_streets', 'exec'), cs)
sys.path.insert(0, HERE)
from streets import STREETS

SHOW = {'United States of America': 'USA', 'United Kingdom': 'UK', 'United Arab Emirates': 'UAE', 'Dem. Rep. Congo': 'DR Congo',
        'Dominican Rep.': 'Dominican Republic', 'Fr. Polynesia': 'French Polynesia', 'Macao': 'Macau', 'Åland': 'Finland',
        'St. Pierre and Miquelon': 'France', 'Hong Kong': 'China'}
CONT = {
 'europe': 'Austria Belarus Belgium Bulgaria Croatia Czechia Denmark Estonia Finland France Germany Greece Hungary Iceland Ireland Italy Latvia Lithuania Malta Montenegro Netherlands Norway Poland Portugal Romania Russia San_Marino Serbia Slovakia Slovenia Spain Sweden Switzerland Ukraine UK Åland',
 'asia': 'Afghanistan Bangladesh Cambodia China Hong_Kong India Indonesia Iran Iraq Japan Jordan Kazakhstan Kyrgyzstan Laos Lebanon Macau Malaysia Mongolia Myanmar Nepal Oman Pakistan Palestine Philippines Qatar Saudi_Arabia Singapore South_Korea Sri_Lanka Taiwan Thailand Timor-Leste UAE Uzbekistan Turkey Israel',
 'africa': 'Algeria Angola DR_Congo Egypt Ethiopia Ghana Kenya Madagascar Morocco Mozambique Namibia Nigeria Rwanda Senegal South_Africa Sudan Tanzania Tunisia Uganda Zambia Zimbabwe',
 'oceania': 'Australia Fiji French_Polynesia New_Caledonia New_Zealand Papua_New_Guinea',
 'americas': 'Argentina Bahamas Bermuda Bolivia Brazil Canada Chile Colombia Costa_Rica Cuba Dominican_Republic Ecuador Guatemala Jamaica Mexico Panama Paraguay Peru Puerto_Rico Uruguay Venezuela France_',
}
REGION = {c.replace('_', ' '): r for r, cs_ in CONT.items() for c in cs_.split()}


def km(a, b):
    r = math.pi / 180
    return 6371 * 2 * math.asin(math.sqrt(math.sin((b[0] - a[0]) * r / 2) ** 2 + math.cos(a[0] * r) * math.cos(b[0] * r) * math.sin((b[1] - a[1]) * r / 2) ** 2))


def spot_at(lat, lon):
    """best() but returning the picture's own position"""
    b = cs['best'](lat, lon)
    if not b:
        return None
    j = cs['get'](f"/{b['img']}?fields=id,computed_geometry,geometry,sequence")
    g = (j.get('computed_geometry') or j.get('geometry') or {}).get('coordinates')
    if not g:
        return None
    return {'img': b['img'], 'lat': round(g[1], 5), 'lon': round(g[0], 5), 'seq': j.get('sequence')}


def main():
    cities = json.load(open(os.path.join(HERE, 'cities_countries.json')))
    taken = [(s[4], s[5]) for s in STREETS]
    lock, found, seqs = threading.Lock(), [], set()
    todo = []
    for n, lat, lon, tier, cw in cities:
        if not cw:
            continue
        country = SHOW.get(cw, cw); region = 'usa' if country == 'USA' else 'vietnam' if country == 'Vietnam' else REGION.get(country)
        if not region or any(km((lat, lon), t) < 12 for t in taken):
            continue
        todo.append((n, lat, lon, tier, country, region))
    print(len(todo), 'cities to search', flush=True)

    def one(c):
        n, lat, lon, tier, country, region = c
        want = {1: 3, 2: 2}.get(tier, 1); got = []
        pts = [(lat, lon)]
        for rkm in (3, 7):
            for a in range(8):
                t = a * math.pi / 4
                pts.append((lat + rkm / 111 * math.cos(t), lon + rkm / (111 * max(0.2, math.cos(lat * math.pi / 180))) * math.sin(t)))
        for la, lo in pts:
            if len(got) >= want:
                break
            s = spot_at(la, lo)
            if not s:
                continue
            with lock:
                if s['seq'] in seqs or any(km((s['lat'], s['lon']), t) < 1.5 for t in taken):
                    continue
                seqs.add(s['seq']); taken.append((s['lat'], s['lon'])); got.append(s)
        with lock:
            slug = re.sub(r'[^a-z0-9]+', '', n.lower().encode('ascii', 'ignore').decode()) or 'x'
            for k, s in enumerate(got):
                found.append((f'c_{slug}{k + 1}', n, country, region, s['lat'], s['lon']))
            print(f'{n[:24]:24} {country[:16]:16} {len(got)}/{want}', flush=True)
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(one, todo))
    if not found:
        print('nothing found'); return
    p = os.path.join(HERE, 'streets.py'); s = open(p).read(); k = s.rindex(']')
    add = '\n # added by add_cities.py (Nov 30 2026): spots at the picture\'s own position\n' + ''.join(f' {x!r},\n' for x in sorted(found))
    open(p, 'w').write(s[:k] + add + s[k:])
    print('added', len(found), 'spots to streets.py; now run: python3 tools/geo/check_streets.py', ' '.join(x[0] for x in found))
    open('/tmp/added_ids.txt', 'w').write(' '.join(x[0] for x in found))


main()
