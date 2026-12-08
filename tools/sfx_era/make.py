"""Real recorded battle sounds for Era Siege (Dec 7 2026, Inna: "i want real sounds").

Downloads free CC0 (public domain) recordings from freesound.org (their 128k previews), checks each one really is CC0,
cuts clean single hits out of them and writes src/sfx/es<name>_<n>.mp3 (built into the page by build.py as
window.SFX_FILES, played with realSnd('es<name>', ...)). Credits: src/sfx/LICENSE-freesound-erasiege.txt.
Find more with: python3 tools/sfx_era/search.py "sword clash" "cannon fire"
Needs numpy, scipy, ffmpeg and network access to freesound.org + cdn.freesound.org.
    python3 tools/sfx_era/make.py        (then python3 build.py)
"""
import os, sys, glob, re, subprocess, json
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from make_pool_sfx import SR, OUT, CACHE, env_db, hits, clean
import tempfile, wave


def to_mp3(x, path):
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f: tmp = f.name
    w = wave.open(tmp, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-ac', '1', '-ar', '44100', '-b:a', '64k', path], check=True)
    os.remove(tmp)

# name: list of (freesound id, how) ; how = ('hits', count, seconds) = the strongest separate hits,
#                                           ('at', start s, seconds)   = a piece from a fixed time
PICK = {
    'clang':   [('326868', ('hits', 2, 0.42)), ('364530', ('hits', 2, 0.42)), ('442769', ('hits', 1, 0.42)), ('426322', ('hits', 1, 0.42))],
    'thud':    [('406464', ('hits', 1, 0.3)), ('162369', ('hits', 1, 0.3)), ('490769', ('hits', 1, 0.25)), ('266823', ('hits', 1, 0.3))],
    'bow':     [('384918', ('hits', 1, 0.45)), ('536068', ('hits', 1, 0.23)), ('394180', ('at', 0.0, 0.6))],
    'arrowhit':[('802473', ('hits', 1, 0.3)), ('179996', ('hits', 1, 0.35))],
    'sling':   [('394186', ('at', 0.0, 0.2)), ('420668', ('at', 0.0, 0.18))],
    'musket':  [('234869', ('hits', 1, 1.1)), ('538795', ('hits', 1, 1.1)), ('347647', ('hits', 1, 1.1)), ('675622', ('hits', 2, 1.0))],
    'cannon':  [('184651', ('hits', 1, 1.35)), ('404166', ('hits', 1, 1.8)), ('565794', ('hits', 1, 1.8))],
    'boom':    [('446625', ('hits', 1, 1.6)), ('336011', ('hits', 1, 1.0)), ('482993', ('hits', 1, 1.8))],
    'rock':    [('385938', ('hits', 1, 0.5)), ('843547', ('hits', 1, 0.45)), ('489924', ('hits', 1, 0.5))],
    'gallop':  [('684446', ('at', 0.2, 1.3)), ('468031', ('at', 0.3, 1.3))],
    'trumpet': [('854137', ('at', 0.0, 1.0)), ('527845', ('at', 0.0, 1.6))],
    'drum':    [('332468', ('hits', 2, 0.6)), ('274223', ('hits', 3, 0.45))],
    'coin':    [('350875', ('at', 0.0, 0.3)), ('336936', ('at', 0.0, 0.26)), ('847341', ('at', 0.0, 0.23))],
    'hammer':  [('707864', ('hits', 2, 0.3)), ('342542', ('hits', 1, 0.3))],
    'crumble': [('712918', ('at', 0.0, 3.0))],
    'horn':    [('392180', ('at', 0.0, 2.6))],
    'grunt':   [('547209', ('at', 0.0, 0.32)), ('413186', ('at', 0.0, 0.38)), ('464486', ('at', 0.0, 0.57))],
    'fall':    [('504626', ('hits', 1, 0.7)), ('417994', ('hits', 1, 0.7))],
    # Cave era (era 0): wood clubs, stones, cavemen, mammoth steps, tribal drums, rockslides
    'cclub':   [('319213', ('hits', 3, 0.32)), ('319217', ('hits', 2, 0.32)), ('162886', ('hits', 1, 0.35))],
    'cstone':  [('319226', ('hits', 1, 0.35)), ('319227', ('hits', 1, 0.45)), ('504507', ('hits', 1, 0.45)), ('319222', ('hits', 1, 0.5))],
    'cgrunt':  [('697500', ('at', 0.0, 0.7)), ('867185', ('hits', 1, 0.8)), ('884375', ('hits', 2, 0.8))],
    'ccry':    [('521832', ('at', 0.0, 1.05)), ('521830', ('at', 0.0, 1.5))],
    'cdrum':   [('672602', ('hits', 3, 0.5)), ('575447', ('hits', 3, 0.5))],
    'cstomp':  [('588655', ('hits', 3, 0.9)), ('813053', ('hits', 1, 0.8))],
    'cslide':  [('489646', ('hits', 1, 2.6)), ('488660', ('hits', 1, 2.6)), ('608957', ('hits', 1, 2.6))],
}


def info(sid):
    """preview link, author and title from the sound's own page; stops if it isn't CC0"""
    f = os.path.join(CACHE, sid + '.json')
    if os.path.exists(f): return json.load(open(f))
    import time
    for k in range(5):
        h = subprocess.run(['curl', '-sL', '-m', '60', f'https://freesound.org/s/{sid}/'], capture_output=True, text=True).stdout
        if '<title>' in h: break
        time.sleep(3 + 3 * k)
    if 'publicdomain/zero' not in h: raise SystemExit(f'{sid} is not CC0 (or the page did not load)')
    url = re.search(r'https://cdn\.freesound\.org/previews/[^"]*-hq\.mp3', h).group(0)
    m = re.search(r'<title>Freesound - (.*) by ([^<]*)</title>', h)
    d = {'url': url, 'user': m.group(2).strip(), 'title': m.group(1).strip()}
    json.dump(d, open(f, 'w')); return d


def fetch(sid):
    d = info(sid); f = os.path.join(CACHE, sid + '.mp3')
    if not os.path.exists(f): subprocess.run(['curl', '-s', '-m', '300', '--retry', '3', '-o', f, d['url']], check=True)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def piece(x, t, ln):
    """a fixed piece, starting where the sound actually starts (skips silence at the beginning)"""
    x = x[int(t * SR):]; db, h = env_db(x, 2); top = db.max(); on = np.where(db > top - 30)[0]
    s = max(0, (on[0] if len(on) else 0) * h - int(0.003 * SR)); return x[s:s + int(ln * SR)].copy()


if __name__ == '__main__':
    only = set(sys.argv[1:]); made = {}; used = {}
    for name, lst in PICK.items():
        if only and name not in only: continue
        out = []
        for sid, how in lst:
            x = fetch(sid); used[sid] = info(sid)
            segs = hits(x, how[1], how[2]) if how[0] == 'hits' else []
            if not segs: segs = [piece(x, how[1] if how[0] == 'at' else 0.0, how[2])]   # the sound starts right away: take it from the start
            for s in segs:
                if len(s) > SR * 0.05: out.append(clean(s, 40 if name in ('cannon', 'boom', 'crumble', 'drum', 'fall', 'cdrum', 'cstomp', 'cslide') else 80, 0.06, -50))
        made[name] = out
        for f in glob.glob(os.path.join(OUT, f'es{name}_*.mp3')): os.remove(f)
        for i, s in enumerate(out): to_mp3(s, os.path.join(OUT, f'es{name}_{i + 1}.mp3'))
    if not only:
        with open(os.path.join(OUT, 'LICENSE-freesound-erasiege.txt'), 'w') as f:
            f.write('Era Siege sounds (es*.mp3): cut from these CC0 (public domain) recordings on freesound.org.\n'
                    'CC0 1.0 Universal: https://creativecommons.org/publicdomain/zero/1.0/  (no credit required; listed with thanks)\n\n')
            for sid, d in used.items(): f.write(f"  {d['title']} by {d['user']}: https://freesound.org/s/{sid}/\n")
    print({k: [round(len(s) / SR, 2) for s in v] for k, v in made.items()})
