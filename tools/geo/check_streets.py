#!/usr/bin/env python3
"""Check the street-view spots (tools/geo/streets.py) with Mapillary and write src/games/geo_streets.js.

For every spot it looks for a picture that
  * sits on a street you can walk along: its drive / walk has at least 2 more pictures (>= 10 m apart, within 400 m),
    so the game's arrows always work;
  * is a full 360 picture (spherical, 2:1), taken in daylight (sun >= 8 degrees up), at least 4000 px wide, with
    Mapillary's quality score >= 0.7 (night shots and cheap cameras looked blurry and grainy).
Spots with no walkable street are left out.

  python3 tools/geo/check_streets.py            check every spot again
  python3 tools/geo/check_streets.py s_hoian    check only these spots (the others keep what they had)

Needs graph.mapillary.com reachable with the network secret (header  Authorization: OAuth MLY|... ).
"""
import json, math, os, sys, time, urllib.request, threading
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__))
from streets import STREETS

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
OUT = os.path.join(ROOT, 'src', 'games', 'geo_streets.js')
F = 'id,is_pano,camera_type,width,height,computed_geometry,geometry,sequence,quality_score,captured_at'
API = 'https://graph.mapillary.com'


def get(path, tries=3):
    for k in range(tries):
        try:
            req = urllib.request.Request(API + path, headers={'User-Agent': 'gamehub-geo-tool'})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            try:
                return json.loads(e.read())
            except Exception:
                pass
        except Exception:
            pass
        time.sleep(2 + 3 * k)
    return {'error': 'failed'}


def metres(a, b):
    r = math.pi / 180
    x = (b[0] - a[0]) * r * math.cos((a[1] + b[1]) / 2 * r); y = (b[1] - a[1]) * r
    return math.hypot(x, y) * 6371000


g = lambda x: (x.get('computed_geometry') or x.get('geometry') or {}).get('coordinates')


def shape(x):
    """0 = full 360, 1 = wide photo, 2 = square-ish, 3 = upright photo"""
    w, h = x.get('width') or 0, x.get('height') or 1
    if x.get('is_pano') and x.get('camera_type') in ('spherical', 'equirectangular') and 1.9 <= w / h <= 2.1:
        return 0
    if x.get('is_pano'):
        return 9   # partial / odd panoramas: they don't wrap round properly
    return 1 if w >= h * 1.25 else 2 if w >= h * 0.95 else 3


SEQ = {}
def walk_len(x):
    """how many pictures you can step to along this picture's street (>= 10 m apart, within 400 m)"""
    s = x.get('sequence')
    if not s:
        return 0
    if s not in SEQ:
        j = get(f'/images?sequence_ids={s}&fields=id,captured_at,computed_geometry,geometry')
        SEQ[s] = sorted([y for y in j.get('data', []) if g(y)], key=lambda y: (y.get('captured_at') or 0, y['id']))
    seq = SEQ[s]
    at = next((i for i, y in enumerate(seq) if y['id'] == x['id']), -1)
    if at < 0:
        return 0
    n = 0
    for d in (-1, 1):
        last = g(seq[at]); k = 0
        i = at + d
        while 0 <= i < len(seq) and k < 5:
            p = g(seq[i])
            if metres(g(seq[at]), p) > 400:
                break
            if metres(last, p) >= 10:
                k += 1; last = p
            i += d
        n += k
    return n


ONLY360 = True   # Inna, Nov 30 2026: only full 360 views in the game


def sun(lat, lon, ms):
    """how high the sun was (degrees) where and when the picture was taken; below ~8 = dusk / night"""
    import datetime
    t = datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc)
    n = t.timetuple().tm_yday; r = math.pi / 180
    dec = 23.44 * math.sin(2 * math.pi * (284 + n) / 365)
    b = 2 * math.pi * (n - 81) / 364
    eot = 9.87 * math.sin(2 * b) - 7.53 * math.cos(b) - 1.5 * math.sin(b)
    ha = ((t.hour * 60 + t.minute + lon * 4 + eot) / 4 - 180) * r
    return math.asin(math.sin(lat * r) * math.sin(dec * r) + math.cos(lat * r) * math.cos(dec * r) * math.cos(ha)) / r


def good(x):
    """Inna, Dec 1 2026 ("some images are still very low quality"): daylight, sharp enough, Mapillary's quality score"""
    c = g(x)
    return (shape(x) == 0 and (x.get('quality_score') or 0) >= 0.7 and (x.get('width') or 0) >= 4000
            and x.get('captured_at') and c and sun(c[1], c[0], x['captured_at']) >= 8)


def area(x0, y0, x1, y1, depth=0):
    """panoramas in a box; busy cities refuse big boxes ("reduce the amount of data"), so a refused box is searched as
    four smaller ones (twice at most)"""
    bb = f'{x0:.5f},{y0:.5f},{x1:.5f},{y1:.5f}'
    for lim in (500, 100):   # only panoramas (busy cities have thousands of flat photos that hid the 360s)
        j = get(f'/images?fields={F}&is_pano=true&limit={lim}&bbox={bb}', tries=2)
        if 'error' not in j:
            return j.get('data', [])
    if depth >= 2:
        return None
    mx, my, out, any_ok = (x0 + x1) / 2, (y0 + y1) / 2, [], False
    for a in ((x0, y0, mx, my), (mx, y0, x1, my), (x0, my, mx, y1), (mx, my, x1, y1)):
        r = area(*a, depth=depth + 1)
        if r is not None:
            out += r; any_ok = True
    return out if any_ok else None


def best(lat, lon):
    seen = {}
    for d in (0.0004, 0.0008, 0.0015, 0.003, 0.006, 0.012, 0.02):
        data = area(lon - d, lat - d, lon + d, lat + d)
        if data is None:
            break                      # too busy to search wider; use what we have
        for x in data:
            if g(x) and x['id'] not in seen:
                seen[x['id']] = x
        ok = [x for x in seen.values() if good(x)]
        if len(ok) >= 3 or (seen and d >= 0.003 and ok):
            break
    cands = sorted(seen.values(), key=lambda x: (shape(x), metres([lon, lat], g(x))))
    tried = set()
    for x in cands:
        if not good(x):
            continue
        if x.get('sequence') in tried and len(tried) < 8:
            continue
        if len(tried) >= 10:
            break
        tried.add(x.get('sequence'))
        n = walk_len(x)
        if n >= 2:
            return {'img': x['id'], 'shape': shape(x), 'walk': n, 'm': round(metres([lon, lat], g(x)))}
    return None


def main():
    only = [a for a in sys.argv[1:] if not a.startswith('-')]
    old = {}
    if os.path.exists(OUT):
        txt = open(OUT, encoding='utf-8').read()
        old = {x['id']: x for x in json.loads(txt[txt.index('['):txt.rindex(']') + 1])}
    res, lock = {}, threading.Lock()

    def one(s):
        i, name, country, region, lat, lon = s
        if only and i not in only:
            if i in old:
                res[i] = old[i]
            return
        b = best(lat, lon)
        with lock:
            print(f'{i:12} {name[:28]:28}', b or 'NO WALKABLE STREET', flush=True)
        if b:
            row = {'id': i, 'name': name, 'country': country, 'region': region, 'lat': lat, 'lon': lon, 'img': b['img']}
            if b['shape']:
                row['flat'] = b['shape']   # 1 wide, 2 square, 3 upright
            res[i] = row
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, STREETS))
    out = [res[s[0]] for s in STREETS if s[0] in res]
    if not out:
        print('Nothing found: is Mapillary accepting the key (Authorization: OAuth MLY|...)? Nothing written.'); sys.exit(1)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('/* Street-view spots for Where Am I? (made by tools/geo/check_streets.py from tools/geo/streets.py).\n'
                '   img = the checked picture (on a street you can walk along); flat: 1 wide / 2 square / 3 upright photo. */\n')
        f.write('window.GEO_STREETS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    n360 = sum(1 for x in out if not x.get('flat'))
    print(f'wrote {len(out)} spots: {n360} in 360, {sum(1 for x in out if x.get("flat") == 1)} wide, '
          f'{sum(1 for x in out if x.get("flat") == 2)} square, {sum(1 for x in out if x.get("flat") == 3)} upright')


main()
