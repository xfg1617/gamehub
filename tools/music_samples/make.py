"""Music style samples for GameHub (Dec 2026). All sounds are made here from scratch (no recordings).
python3 tools/music_samples/make.py  ->  prototypes/round19/*.mp3"""
import numpy as np, subprocess, os
from scipy.signal import butter, sosfilt, fftconvolve, sawtooth
from scipy.io import wavfile
SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'prototypes', 'round19')
rng = np.random.default_rng(7)
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def T(d): return np.arange(int(d * SR)) / SR
def filt(x, fc, kind='low', o=2):
    return sosfilt(butter(o, fc, kind, fs=SR, output='sos'), x)
def off(y, t, dur, k=10.0):  # note off
    m = t > dur
    y[m] *= np.exp(-(t[m] - dur) * k)
    return y
def att(t, a): return np.minimum(1, t / max(a, 1e-4))

# ---------- instruments ----------
def ks(f, dur, decay=.996, bright=.5, ring=None, seed=None):
    ring = dur + .4 if ring is None else ring
    n = int(ring * SR); P = max(2, int(round(SR / f)))
    r = np.random.default_rng(seed)
    b = r.uniform(-1, 1, P); b -= b.mean()
    for _ in range(int((1 - bright) * 6)): b = .5 * (b + np.roll(b, 1))
    out = np.zeros(n + P); out[:P] = b; i = P
    while i < n + P:
        seg = out[i - P:i]; prev = np.concatenate(([out[i - P - 1]], seg[:-1]))
        m = min(P, n + P - i); out[i:i + m] = (decay * .5 * (seg + prev))[:m]; i += P
    y = out[P:P + n]; t = T(len(y) / SR)[:len(y)]
    return off(y, t, dur, 7) / (np.abs(y).max() + 1e-9)

def epiano(f, dur, v=.7):
    t = T(dur + .9); I = (.8 + v) * np.exp(-t * 2.6)
    y = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * t))
    y += .07 * v * np.sin(2 * np.pi * f * 4.07 * t) * np.exp(-t * 10)
    y *= att(t, .004) * np.exp(-t * .9) * (1 + .12 * np.sin(2 * np.pi * 4.5 * t))
    return off(y, t, dur, 7) * .5

def piano(f, dur, v=.7):
    t = T(min(dur + 1.6, 5)); y = np.zeros_like(t); B = .0003
    for k in range(1, 13):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > 9000: break
        a = (1 / k ** 1.15) * (v ** (.25 * (k - 1)))
        d = .55 + f / 900 + .55 * k
        y += a * (np.sin(2 * np.pi * fk * t) + np.sin(2 * np.pi * fk * 1.0006 * t + k)) * .5 * np.exp(-t * d)
    y += filt(rng.normal(0, 1, len(t)), 2500) * np.exp(-t * 220) * .04
    y *= att(t, .003)
    return off(y, t, dur, 9) * .35 * v

def pad(f, dur, a=.5, r=.9, fc=2200, det=(-.07, 0, .07)):
    t = T(dur + r); y = np.zeros_like(t)
    for c in det: y += sawtooth(2 * np.pi * f * 2 ** (c / 12) * t + rng.uniform(0, 6))
    y = filt(y, fc) * att(t, a)
    return off(y, t, dur, 4 / r) * .12

def stac(f, dur, fc=1800):
    t = T(dur + .25); y = sawtooth(2 * np.pi * f * t) + sawtooth(2 * np.pi * f * 1.004 * t)
    y = filt(y, fc) * att(t, .015) * np.exp(-t * 6)
    return off(y, t, dur, 18) * .18

def brass(f, dur, v=.8):
    t = T(dur + .3); e = att(t, .09) * (.85 + .15 * np.exp(-t * 3)); e = off(e, t, dur, 14)
    vib = 1 + .004 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - .3) / .3, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR; y = np.zeros_like(t)
    for k in range(1, 18):
        if k * f > 9000: break
        y += (1 / k) * e ** (1 + k * .35 * (1.2 - v)) * np.sin(k * ph)
    return y * .25

def flute(f, dur, v=.7, bend=0, breath=.06, h2=.22, vib=.006):
    t = T(dur + .2); fr = f * (1 + vib * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - .25) / .3, 0, 1))
    if bend: fr *= 2 ** (-bend / 12 * np.clip(1 - t / .12, 0, 1))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    e = off(att(t, .06) * 1.0, t, dur, 12)
    y = (np.sin(ph) + h2 * np.sin(2 * ph) + .06 * np.sin(3 * ph)) * e
    y += filt(filt(rng.normal(0, 1, len(t)), f * 3, o=4), f * .8, 'high', 4) * e * breath * 3
    return y * .3 * v

def tranh(f, dur, v=.7, bend=0, rung=False):
    t = T(dur + 1.2); fr = np.full_like(t, f)
    if bend: fr *= 2 ** (bend / 12 * np.clip((t - .16) / .22, 0, 1) ** 2 * (3 - 2 * np.clip((t - .16) / .22, 0, 1)))
    if rung: fr *= 1 + .012 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - .3) / .3, 0, 1)
    ph = 2 * np.pi * np.cumsum(fr) / SR; y = np.zeros_like(t)
    for k in range(1, 11):
        if k * f > 10000: break
        y += (.8 ** k) / k ** .3 * np.sin(k * ph + k) * np.exp(-t * (1.1 + .9 * k))
    y += filt(rng.normal(0, 1, len(t)), 4000, 'high') * np.exp(-t * 300) * .15
    return off(y * att(t, .002), t, dur + .6, 5) * .3 * v

def bass(f, dur, v=.8, bright=.25):
    y = ks(f, dur, .994, bright, seed=int(f)); t = T(len(y) / SR)[:len(y)]
    y = filt(y, 1400) + .5 * np.sin(2 * np.pi * f * t) * np.exp(-t * 2) * att(t, .005)
    return off(y, t, dur, 12) * .5 * v

def kick(v=1, lofi=False):
    t = T(.5); ph = 2 * np.pi * np.cumsum(48 + 95 * np.exp(-t * 32)) / SR
    y = np.sin(ph) * np.exp(-t * (9 if lofi else 7)) + filt(rng.normal(0, 1, len(t)), 3000) * np.exp(-t * 160) * .2
    return y * .8 * v
def snare(v=1, lofi=False):
    t = T(.35); n = filt(filt(rng.normal(0, 1, len(t)), 900, 'high'), 4500 if lofi else 8000)
    y = n * np.exp(-t * (22 if lofi else 17)) * .55 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25) * .4
    return y * v * .7
def hat(v=1, open_=False, fc=7500):
    t = T(.5 if open_ else .12); y = filt(rng.normal(0, 1, len(t)), fc, 'high') * np.exp(-t * (9 if open_ else 55))
    return y * .22 * v
def shaker(v=1):
    t = T(.13); y = filt(filt(rng.normal(0, 1, len(t)), 5000, 'high'), 11000) * att(t, .02) * np.exp(-t * 35)
    return y * .2 * v
def rim(v=1):
    t = T(.08); return (np.sin(2 * np.pi * 1750 * t) * .5 + filt(rng.normal(0, 1, len(t)), 2000, 'high') * .3) * np.exp(-t * 70) * .5 * v
def woodblock(f=880, v=1):
    t = T(.15); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.7 * t)) * np.exp(-t * 40) * .35 * v
def tom(f=90, v=1):
    t = T(.7); ph = 2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t * 20))) / SR
    return (np.sin(ph) * np.exp(-t * 5) + filt(rng.normal(0, 1, len(t)), 600) * np.exp(-t * 30) * .3) * .7 * v
def timp(f, v=1):
    t = T(1.6); ph = 2 * np.pi * np.cumsum(f * (1 + .04 * np.exp(-t * 8))) / SR
    y = np.sin(ph) * np.exp(-t * 2.2) + .4 * np.sin(1.5 * ph) * np.exp(-t * 3) + filt(rng.normal(0, 1, len(t)), 500) * np.exp(-t * 25) * .5
    return y * .7 * v
def taiko(v=1):
    t = T(1.2); ph = 2 * np.pi * np.cumsum(60 + 40 * np.exp(-t * 15)) / SR
    return (np.sin(ph) * np.exp(-t * 4) + filt(rng.normal(0, 1, len(t)), 300) * np.exp(-t * 12) * .6) * v
def swell(d, v=1):
    t = T(d + .3); e = (t / d) ** 3; e[t > d] = np.exp(-(t[t > d] - d) * 20)
    return filt(rng.normal(0, 1, len(t)), 5000, 'high') * e * .25 * v
def tamb(v=1):
    t = T(.2); return filt(rng.normal(0, 1, len(t)), 6000, 'high') * np.exp(-t * 22) * .2 * v

# ---------- song ----------
class Song:
    def __init__(s, bpm, bars, beats=4, tail=3.0):
        s.beat = 60 / bpm; s.bar = s.beat * beats
        s.N = int((bars * s.bar + tail) * SR); s.dry = np.zeros((2, s.N)); s.wet = np.zeros(s.N)
    def at(s, bar, beat=0): return bar * s.bar + beat * s.beat
    def add(s, y, t, g=1., pan=0., rev=.2):
        i = int(t * SR)
        if i < 0: y = y[-i:]; i = 0
        n = min(len(y), s.N - i)
        if n <= 0: return
        a = (pan + 1) * np.pi / 4
        s.dry[0, i:i + n] += y[:n] * g * np.cos(a) * 1.414
        s.dry[1, i:i + n] += y[:n] * g * np.sin(a) * 1.414
        s.wet[i:i + n] += y[:n] * g * rev
    def render(s, name, room=2.2, lp=None, crackle=0, drive=1.4):
        out = s.dry.copy(); tt = T(room)
        for ch in range(2):
            ir = filt(np.random.default_rng(ch + 3).normal(0, 1, len(tt)), 5500) * np.exp(-tt * 6.5 / room)
            ir = np.concatenate((np.zeros(int(.018 * SR)), ir)) / 18
            out[ch] += fftconvolve(s.wet, ir)[:s.N]
        if lp:
            out = np.array([filt(c, lp) for c in out])
        if crackle:
            c = np.zeros(s.N); idx = rng.integers(0, s.N, int(s.N / SR * 18)); c[idx] = rng.uniform(-1, 1, len(idx))
            c = filt(c, 3000) * 3 + filt(rng.normal(0, 1, s.N), 2500) * .02
            out += c * crackle
        out /= np.abs(out).max(); out = np.tanh(out * drive) / np.tanh(drive)
        fo = int(2.5 * SR); out[:, -fo:] *= np.linspace(1, 0, fo) ** 2
        out *= .9 / np.abs(out).max()
        wav = os.path.join(OUT, name + '.wav')
        wavfile.write(wav, SR, (out.T * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', '-b:a', '160k', os.path.join(OUT, name + '.mp3')], check=True)
        os.remove(wav); print(name, round(s.N / SR, 1), 's')

def hum(): return float(rng.uniform(-.012, .012))  # human timing

# ---------- 1. Lo-fi ----------
def lofi():
    s = Song(76, 8)
    ch = [[53, 57, 60, 64], [53, 57, 59, 64], [52, 55, 59, 62], [55, 59, 60, 64]] * 2
    root = [38, 43, 36, 45] * 2
    sw = lambda b: b + (.08 if (b * 2) % 2 == 1 else 0)  # swing the off-beats
    for b in range(8):
        for k, n in enumerate(ch[b]):
            s.add(epiano(mtof(n), 2.3, .55), s.at(b, 0) + k * .012 + hum(), .55, -.25 + k * .15, .3)
            s.add(epiano(mtof(n), .35, .4), s.at(b, sw(2.5)) + k * .01, .3, -.25 + k * .15, .3)
        s.add(bass(mtof(root[b]), 1.6, .9, .15), s.at(b, 0), .9, 0, .05)
        s.add(bass(mtof(root[b] + 7), .5, .7, .15), s.at(b, sw(2.5)), .8, 0, .05)
        s.add(bass(mtof(root[b] + 12), .4, .6, .15), s.at(b, 3.5 + .08), .6, 0, .05)
        for bt in (0, 1.75 + .08, 2.5 + .08):
            s.add(kick(.9, True), s.at(b, bt), .9)
        for bt in (1, 3): s.add(snare(.8, True), s.at(b, bt) + .015, .7, .05, .15)
        for e in range(8):
            s.add(hat(.5 + .3 * (e % 2 == 0), fc=6000), s.at(b, sw(e / 2)) + hum(), .5, .3, .05)
    mel = {4: [(.5, 69, .5), (1, 72, .5), (1.5, 74, 1), (3, 72, .5), (3.5, 69, .5)], 5: [(0, 67, 1.5), (2, 71, .5), (2.5, 74, 1)],
           6: [(0, 76, 1), (1, 74, .5), (1.5, 71, .5), (2, 72, 1.5)], 7: [(0, 69, 2), (2.5, 67, .5), (3, 64, 1.5)]}
    for b, notes in mel.items():
        for bt, n, d in notes: s.add(piano(mtof(n + 12), d * s.beat, .6), s.at(b, sw(bt)) + hum(), .8, .1, .35)
    s.render('1-lofi-chill', room=1.6, lp=5200, crackle=.05, drive=1.8)

# ---------- 2. Bossa nova ----------
def bossa():
    s = Song(128, 12)
    prog = [('Am7', [57, 60, 64, 67], 45), ('D7', [54, 60, 62, 66], 38), ('Gmaj7', [55, 59, 62, 66], 43), ('Cmaj7', [55, 59, 60, 64], 36),
            ('F#m7b5', [54, 57, 60, 64], 42), ('B7', [54, 57, 59, 63], 35), ('Em7', [52, 55, 59, 62], 40), ('Em7', [52, 55, 59, 62], 40),
            ('Am7', [57, 60, 64, 67], 45), ('D7', [54, 60, 62, 66], 38), ('Gmaj7', [55, 59, 62, 66], 43), ('Gmaj7', [55, 59, 62, 66], 43)]
    clave = [0, 1.5, 3, 5, 6.5]  # beats across 2 bars
    for b, (_, ch, r) in enumerate(prog):
        g = lambda f, d: ks(f, d, .997, .35, seed=int(f * 10))
        for bt, n, d in [(0, r, 1.4), (1.5, r + 7, .5), (2, r + 7, 1.4), (3.5, r, .5)]:
            s.add(bass(mtof(n), d * s.beat, .8, .3), s.at(b, bt), .8, -.05, .08)
        for c in clave:
            if int(c // 4) == b % 2:
                bt = c % 4
                for k, n in enumerate(ch): s.add(g(mtof(n), .7 * s.beat), s.at(b, bt) + k * .009, .28, -.3 + k * .08, .25)
                s.add(rim(.8), s.at(b, bt), .5, .4, .1)
        for e in range(8): s.add(shaker(.6 + .4 * (e % 2 == 1)), s.at(b, e / 2) + hum(), .7, .45, .05)
    mel = {4: [(0, 72, 1), (1, 71, .5), (1.5, 69, 1.5), (3.5, 67, .5)], 5: [(0, 66, 2), (2.5, 63, .5), (3, 66, 1)],
           6: [(0, 67, 1.5), (1.5, 71, .5), (2, 74, 2)], 7: [(0, 72, 1), (1, 71, 1), (2, 69, 2)],
           8: [(0, 72, 1.5), (1.5, 76, .5), (2, 74, 1), (3, 72, 1)], 9: [(0, 69, 1), (1, 66, 1), (2, 72, 2)],
           10: [(0, 71, 3)], 11: [(0, 67, 3.5)]}
    for b, notes in mel.items():
        for bt, n, d in notes: s.add(flute(mtof(n + 12), d * s.beat, .7, breath=.05), s.at(b, bt), .75, .15, .35)
    s.render('2-bossa-nova-cafe', room=1.8)

# ---------- 3. Cozy piano ----------
def cozy():
    s = Song(70, 8)
    prog = [(36, 4), (35, 7), (33, 3), (29, 4), (28, 8), (29, 4), (31, 4), (36, 4)]  # bass note, interval to chord third (approx)
    chords = [[48, 55, 64], [47, 55, 62], [45, 52, 60], [41, 48, 57], [40, 48, 55], [41, 48, 57], [43, 50, 59], [48, 55, 64]]
    for b, c in enumerate(chords):
        lo, mid, hi = c
        for e, n in enumerate([lo, mid, hi, mid + 12, hi + 12 - 12 + 7 if False else hi, mid + 12, hi, mid]):
            s.add(piano(mtof(n), 1.2 * s.beat, .45 + .1 * (e == 0)), s.at(b, e / 2) + hum(), .8, -.2, .3)
        if b >= 4:
            for n in (c[1] + 12, c[2] + 12): s.add(pad(mtof(n), s.bar, 1.0, 1.4, 1600), s.at(b), .5, .3, .4)
    mel = [[(0, 76, 1.5), (1.5, 74, .5), (2, 72, 1), (3, 74, 1)], [(0, 76, 2), (2, 79, 2)], [(0, 81, 1.5), (1.5, 79, .5), (2, 76, 1), (3, 72, 1)],
           [(0, 74, 3), (3, 72, 1)], [(0, 76, 1), (1, 79, 1), (2, 84, 1.5), (3.5, 83, .5)], [(0, 81, 2), (2, 77, 1), (3, 81, 1)],
           [(0, 79, 1.5), (1.5, 77, .5), (2, 74, 1), (3, 71, 1)], [(0, 72, 4)]]
    for b, notes in enumerate(mel):
        for bt, n, d in notes: s.add(piano(mtof(n), d * s.beat, .7), s.at(b, bt) + hum(), 1.0, .15, .35)
    s.render('3-cozy-piano', room=2.6, drive=1.2)

# ---------- 4. Orchestral adventure ----------
def epic():
    s = Song(100, 10)
    prog = [(38, [62, 65, 69]), (34, [62, 65, 70]), (41, [60, 65, 69]), (36, [60, 64, 67]), (38, [62, 65, 69]),
            (34, [62, 65, 70]), (43, [62, 67, 70]), (45, [61, 64, 69]), (38, [62, 65, 69]), (38, [62, 65, 69])]
    for b, (r, ch) in enumerate(prog):
        last = b == 9
        if not last:
            for e in range(8):
                n = r + 12 if e % 2 == 0 else r + 19
                s.add(stac(mtof(n), .4 * s.beat), s.at(b, e / 2), .7 + .2 * (e % 4 == 0), -.35, .3)
            for n in ch: s.add(pad(mtof(n + 12), s.bar, .3, .5, 2600), s.at(b), .45, .35, .45)
            s.add(timp(mtof(r + 12 if r < 40 else r)), s.at(b, 0), .9, 0, .3)
            s.add(timp(mtof((r + 7) if r < 40 else r - 5)), s.at(b, 2), .6, 0, .3)
            if b in (0, 4, 8): s.add(taiko(1), s.at(b, 0), .9, 0, .4)
        else:
            s.add(taiko(1.2), s.at(b), 1, 0, .5); s.add(timp(mtof(50), 1.2), s.at(b), 1, 0, .5)
            for n in ch + [74, 50, 57]: s.add(brass(mtof(n), 1.6, 1), s.at(b), .5, 0, .5)
            for n in ch: s.add(pad(mtof(n + 12), 1.6, .02, .8, 3500), s.at(b), .6, .3, .5)
    for e in range(8): s.add(timp(mtof(45), .5 + e * .06), s.at(7, e / 2), .7, 0, .3)
    s.add(swell(s.bar), s.at(8) - s.bar + .05, .8, 0, .3)
    mel = {2: [(0, 69, 1), (1, 72, 1), (2, 77, 2)], 3: [(0, 76, 1.5), (1.5, 74, .5), (2, 72, 2)], 4: [(0, 74, 1), (1, 77, 1), (2, 81, 2)],
           5: [(0, 82, 1.5), (1.5, 81, .5), (2, 77, 2)], 6: [(0, 79, 1), (1, 77, 1), (2, 74, 1), (3, 79, 1)], 7: [(0, 76, 2), (2, 73, 1), (3, 76, 1)],
           8: [(0, 74, 4)]}
    for b, notes in mel.items():
        for bt, n, d in notes:
            s.add(brass(mtof(n - 12), d * s.beat, .85), s.at(b, bt), .8, .15, .4)
            s.add(brass(mtof(n - 24), d * s.beat, .7), s.at(b, bt), .35, -.15, .4)
    s.render('4-orchestral-adventure', room=3.0, drive=1.3)

# ---------- 5. Vietnamese (dan tranh + bamboo flute) ----------
def viet():
    s = Song(74, 8)
    arp = [[48, 55, 60, 62, 67, 62, 60, 55], [53, 60, 65, 67, 72, 67, 65, 60], [55, 62, 67, 69, 74, 69, 67, 62], [48, 55, 60, 62, 67, 69, 72, 67],
           [57, 62, 69, 72, 74, 72, 69, 62], [53, 60, 65, 69, 72, 69, 65, 60], [55, 62, 67, 72, 74, 72, 67, 62], [48, 55, 60, 67, 72]]
    for b, row in enumerate(arp):
        for e, n in enumerate(row):
            bend = 2 if (b in (1, 5) and e == 4) else 0
            last = b == 7 and e == len(row) - 1
            s.add(tranh(mtof(n + 12), (3 if last else .9) * s.beat, .7 + .2 * (e == 0), bend=bend, rung=last or bend > 0),
                  s.at(b, e / 2) + hum(), .75, -.3 + .08 * (e % 4), .35)
        s.add(pad(mtof(36), s.bar, 1.5, 1.5, 700, (-.04, .04)), s.at(b), .5, 0, .3)
        s.add(tom(85, .7), s.at(b, 0), .6, .1, .2)
        s.add(woodblock(900, .8), s.at(b, 2), .5, .4, .2)
        s.add(woodblock(900, .5), s.at(b, 3.5), .5, .4, .2)
    mel = {0: [(2, 72, 1, 1), (3, 74, 1, 0)], 1: [(0, 77, 1.5, 2), (1.5, 74, .5, 0), (2, 72, 2, 0)], 2: [(0, 74, 1, 0), (1, 79, 1, 2), (2, 77, 1, 0), (3, 74, 1, 0)],
           3: [(0, 72, 3, 1), (3, 69, 1, 0)], 4: [(0, 69, 1, 0), (1, 72, 1, 0), (2, 74, 1.5, 2), (3.5, 77, .5, 0)], 5: [(0, 79, 2, 1), (2, 77, 1, 0), (3, 74, 1, 0)],
           6: [(0, 77, 1, 0), (1, 74, .5, 0), (1.5, 72, .5, 0), (2, 74, 2, 2)], 7: [(0, 72, 4, 1)]}
    for b, notes in mel.items():
        for bt, n, d, bend in notes:
            s.add(flute(mtof(n + 12), d * s.beat, .8, bend=bend, breath=.13, h2=.3, vib=.011), s.at(b, bt), .7, .2, .45)
    s.render('5-vietnamese-traditional', room=3.0, drive=1.2)

# ---------- 6. Funk party ----------
def funk():
    s = Song(112, 10)
    st = lambda b, x: s.at(b, x / 4)
    for b in range(10):
        A = (b // 2) % 2 == 1 and b < 8
        r = 45 if A else 40
        ch = [64, 67, 69, 73] if A else [64, 67, 71, 74]
        if b < 9:
            for x, iv, pop in [(0, 0, 0), (3, 12, 1), (6, 0, 0), (8, 3, 0), (10, 5, 0), (11, 7, 0), (14, 10, 1), (15, 12, 1)]:
                y = ks(mtof(r + iv), .28 if pop else .35, .99, .8 if pop else .45, seed=x + b)
                s.add(filt(y, 2500) * (.6 if pop else .75), st(b, x), .9, 0, .03)
            for x in (2, 5, 7, 10, 13):
                for k, n in enumerate(ch): s.add(filt(ks(mtof(n), .09, .985, .95, seed=k + x), 350, 'high'), st(b, x), .13, .35, .1)
        for x in range(16):
            s.add(hat(.4 + .5 * (x % 4 == 2) + .2 * (x % 2 == 0), open_=x == 14), st(b, x) + hum() * .5, .5, -.3, .05)
        for x in (0, 7, 10): s.add(kick(1), st(b, x), 1)
        for x, v in ((4, 1), (12, 1), (6, .25), (15, .3)): s.add(snare(v), st(b, x), .8, .05, .15)
        for x in (4, 12): s.add(tamb(1), st(b, x), .6, .5, .1)
        if b in (3, 7):
            for n in [64, 67, 71, 74]: s.add(brass(mtof(n), .2, .9), st(b, 14), .35, 0, .25)
    riff = {8: [(0, 76, 1.5), (2, 79, 1.5), (4, 81, 1.5), (6, 79, 1.5), (8, 83, 1.5), (10, 81, 1.5), (12, 79, 1.5), (14, 76, 2)],
            9: [(0, 74, 1.5), (3, 76, 3), (8, 79, 2), (12, 76, 4)]}
    for b, notes in riff.items():
        for x, n, d in notes:
            for o, g in ((0, .45), (-12, .3)): s.add(brass(mtof(n + o), d / 4 * s.beat, .95), st(b, x), g, .1, .3)
    s.render('6-funk-party', room=1.4, drive=1.6)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in (lofi, bossa, cozy, epic, viet, funk): f()
