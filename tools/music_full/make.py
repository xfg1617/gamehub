"""Full-length GameHub songs, one per music style (Dec 2026, Inna liked all six style samples).
All sounds are made here from scratch (no recordings), with the instruments from tools/music_samples/make.py.
python3 tools/music_full/make.py [lofi bossa cozy epic viet funk]  ->  assets/site/music/<style>.mp3 (+ a copy for the sample page)"""
import os, sys, shutil
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'music_samples'))
import make as M
from make import *
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'site', 'music')
PROTO = os.path.join(os.path.dirname(__file__), '..', '..', 'prototypes', 'round19', 'full')
M.OUT = OUT

def mel(s, notes, b0, inst, g=.8, pan=.1, rev=.35, oct=0, swing=None):
    for b, row in notes.items():
        for x in row:
            bt, n, d = x[0], x[1], x[2]
            t = s.at(b0 + b, swing(bt) if swing else bt) + hum()
            s.add(inst(mtof(n + oct), d * s.beat, *x[3:]), t, g, pan, rev)

# ---------------- 1. Lo-fi ----------------
def lofi():
    s = Song(76, 44)
    A = [[53, 57, 60, 64], [53, 57, 59, 64], [52, 55, 59, 62], [55, 59, 60, 64]]; rA = [38, 43, 36, 45]
    B = [[50, 53, 57, 60], [55, 59, 62, 65], [52, 55, 59, 64], [57, 60, 64, 67]]; rB = [41, 43, 40, 45]
    sw = lambda b: b + (.08 if (b * 2) % 2 == 1 else 0)
    # sections: (start bar, bars, progression, roots, drums, melody)
    m1 = {0: [(.5, 69, .5), (1, 72, .5), (1.5, 74, 1), (3, 72, .5), (3.5, 69, .5)], 1: [(0, 67, 1.5), (2, 71, .5), (2.5, 74, 1)],
          2: [(0, 76, 1), (1, 74, .5), (1.5, 71, .5), (2, 72, 1.5)], 3: [(0, 69, 2), (2.5, 67, .5), (3, 64, 1.5)]}
    m1b = {0: [(.5, 69, .5), (1, 72, .5), (1.5, 74, 1), (3, 76, .5), (3.5, 79, .5)], 1: [(0, 76, 1.5), (2, 74, .5), (2.5, 71, 1)],
           2: [(0, 72, 1), (1, 74, .5), (1.5, 76, .5), (2, 74, 1.5)], 3: [(0, 72, 3)]}
    m2 = {0: [(0, 72, 1), (1.5, 69, .5), (2, 72, 1), (3, 74, 1)], 1: [(0, 74, 2), (2.5, 71, .5), (3, 67, 1)],
          2: [(0, 71, 1.5), (1.5, 72, .5), (2, 74, .5), (2.5, 76, 1.5)], 3: [(0, 76, 2), (2, 74, 1), (3, 72, 1)]}
    plan = [(0, 4, 'A', 0, None), (4, 8, 'A', 1, None), (12, 8, 'A', 1, 'm1'), (20, 8, 'B', 1, 'm2'), (28, 4, 'A', 2, None),
            (32, 8, 'A', 1, 'm1'), (40, 4, 'A', 0, None)]
    for st, n, P, dr, ml in plan:
        for i in range(n):
            b = st + i; ch, r = (A, rA) if P == 'A' else (B, rB); c = ch[i % 4]; root = r[i % 4]
            for k, nn in enumerate(c):
                s.add(epiano(mtof(nn), 2.3, .55), s.at(b, 0) + k * .012 + hum(), .55, -.25 + k * .15, .3)
                s.add(epiano(mtof(nn), .35, .4), s.at(b, sw(2.5)) + k * .01, .3, -.25 + k * .15, .3)
            if dr:
                s.add(bass(mtof(root), 1.6, .9, .15), s.at(b, 0), .9, 0, .05)
                s.add(bass(mtof(root + 7), .5, .7, .15), s.at(b, sw(2.5)), .8, 0, .05)
                s.add(bass(mtof(root + 12), .4, .6, .15), s.at(b, 3.5 + .08), .6, 0, .05)
                for bt in (0, 1.75 + .08, 2.5 + .08): s.add(kick(.9, True), s.at(b, bt), .9 if dr == 1 else .6)
                if dr == 1:
                    for bt in (1, 3): s.add(snare(.8, True), s.at(b, bt) + .015, .7, .05, .15)
                for e in range(8): s.add(hat(.5 + .3 * (e % 2 == 0), fc=6000), s.at(b, sw(e / 2)) + hum(), .5 if dr == 1 else .3, .3, .05)
        if ml:
            src = {'m1': m1, 'm2': m2}[ml]
            for h in range(n // 4):
                use = src if (ml != 'm1' or h % 2 == 0) else m1b
                mel(s, use, st + h * 4, lambda f, d, v=.6: piano(f, d, v), .8, .1, .35, 12, sw)
    s.render('lofi', room=1.6, lp=5200, crackle=.05, drive=1.8)

# ---------------- 2. Bossa nova café ----------------
def bossa():
    s = Song(128, 52)
    prog = [([57, 60, 64, 67], 45), ([54, 60, 62, 66], 38), ([55, 59, 62, 66], 43), ([55, 59, 60, 64], 36),
            ([54, 57, 60, 64], 42), ([54, 57, 59, 63], 35), ([52, 55, 59, 62], 40), ([52, 55, 59, 62], 40)]
    clave = [0, 1.5, 3, 5, 6.5]
    mA = {0: [(0, 72, 1), (1, 71, .5), (1.5, 69, 1.5), (3.5, 67, .5)], 1: [(0, 66, 2), (2.5, 63, .5), (3, 66, 1)],
          2: [(0, 67, 1.5), (1.5, 71, .5), (2, 74, 2)], 3: [(0, 72, 1), (1, 71, 1), (2, 69, 2)],
          4: [(0, 72, 1.5), (1.5, 76, .5), (2, 74, 1), (3, 72, 1)], 5: [(0, 69, 1), (1, 66, 1), (2, 72, 2)],
          6: [(0, 71, 3)], 7: [(0, 67, 3.5)]}
    mB = {0: [(0, 76, 1), (1, 74, .5), (1.5, 72, .5), (2, 76, 2)], 1: [(0, 74, 1.5), (1.5, 72, .5), (2, 69, 2)],
          2: [(0, 71, 1), (1, 74, 1), (2, 79, 2)], 3: [(0, 78, 1.5), (1.5, 76, .5), (2, 74, 2)],
          4: [(0, 72, 1), (1, 76, 1), (2, 79, 1), (3, 76, 1)], 5: [(0, 75, 2), (2, 71, 2)],
          6: [(0, 76, 1.5), (1.5, 74, .5), (2, 71, 2)], 7: [(0, 67, 4)]}
    plan = [(0, 4, 0, None), (4, 8, 1, 'A'), (12, 8, 1, 'B'), (20, 8, 2, None), (28, 8, 1, 'A'), (36, 8, 1, 'B'), (44, 8, 1, 'A')]
    for st, n, lay, ml in plan:
        for i in range(n):
            b = st + i; ch, r = prog[i % 8]
            g = lambda f, d: ks(f, d, .997, .35, seed=int(f * 10))
            if lay:
                for bt, nn, d in [(0, r, 1.4), (1.5, r + 7, .5), (2, r + 7, 1.4), (3.5, r, .5)]:
                    s.add(bass(mtof(nn), d * s.beat, .8, .3), s.at(b, bt), .8, -.05, .08)
            for c in clave:
                if int(c // 4) == b % 2:
                    for k, nn in enumerate(ch): s.add(g(mtof(nn), .7 * s.beat), s.at(b, c % 4) + k * .009, .28, -.3 + k * .08, .25)
                    if lay: s.add(rim(.8), s.at(b, c % 4), .5, .4, .1)
            for e in range(8): s.add(shaker(.6 + .4 * (e % 2 == 1)), s.at(b, e / 2) + hum(), .7 if lay == 1 else .4, .45, .05)
            if lay == 2:  # piano solo over the chords
                for k, nn in enumerate(ch): s.add(piano(mtof(nn + 12), 1.2 * s.beat, .45), s.at(b, 2 if b % 2 else 0) + k * .01, .5, .2, .35)
        if ml:
            mel(s, mA if ml == 'A' else mB, st, lambda f, d: flute(f, d, .7, breath=.05), .75, .15, .35, 12)
    s.render('bossa', room=1.8)

# ---------------- 3. Cozy piano ----------------
def cozy():
    s = Song(70, 36)
    chords = [[48, 55, 64], [47, 55, 62], [45, 52, 60], [41, 48, 57], [40, 48, 55], [41, 48, 57], [43, 50, 59], [48, 55, 64]]
    chB = [[41, 48, 57], [43, 50, 59], [40, 47, 55], [45, 52, 60], [38, 45, 53], [43, 50, 59], [41, 48, 57], [43, 50, 59]]
    mA = [[(0, 76, 1.5), (1.5, 74, .5), (2, 72, 1), (3, 74, 1)], [(0, 76, 2), (2, 79, 2)], [(0, 81, 1.5), (1.5, 79, .5), (2, 76, 1), (3, 72, 1)],
          [(0, 74, 3), (3, 72, 1)], [(0, 76, 1), (1, 79, 1), (2, 84, 1.5), (3.5, 83, .5)], [(0, 81, 2), (2, 77, 1), (3, 81, 1)],
          [(0, 79, 1.5), (1.5, 77, .5), (2, 74, 1), (3, 71, 1)], [(0, 72, 4)]]
    mB = [[(0, 72, 1), (1, 77, 1), (2, 81, 2)], [(0, 79, 1.5), (1.5, 77, .5), (2, 74, 2)], [(0, 76, 1), (1, 79, 1), (2, 83, 2)],
          [(0, 81, 3), (3, 79, 1)], [(0, 77, 1), (1, 74, 1), (2, 77, 1), (3, 81, 1)], [(0, 79, 2), (2, 74, 2)],
          [(0, 77, 1), (1, 76, 1), (2, 74, 1), (3, 72, 1)], [(0, 74, 2), (2, 79, 2)]]
    plan = [(0, 4, chords[:4], None, False), (4, 8, chords, mA, False), (12, 8, chB, mB, True), (20, 8, chords, mA, True), (28, 8, chords, mA[:7] + [[(0, 72, 4)]], False)]
    for st, n, prog, mm, padon in plan:
        for i in range(n):
            b = st + i; c = prog[i % len(prog)]; lo, mid, hi = c
            for e, nn in enumerate([lo, mid, hi, mid + 12, hi, mid + 12, hi, mid]):
                s.add(piano(mtof(nn), 1.2 * s.beat, .45 + .1 * (e == 0)), s.at(b, e / 2) + hum(), .8, -.2, .3)
            if padon:
                for nn in (c[1] + 12, c[2] + 12): s.add(pad(mtof(nn), s.bar, 1.0, 1.4, 1600), s.at(b), .5, .3, .4)
            if mm: 
                for bt, nn, d in mm[i % len(mm)]: s.add(piano(mtof(nn), d * s.beat, .7), s.at(b, bt) + hum(), 1.0, .15, .35)
    s.render('cozy', room=2.6, drive=1.2)

# ---------------- 4. Orchestral adventure ----------------
def epic():
    s = Song(100, 42)
    P = [(38, [62, 65, 69]), (34, [62, 65, 70]), (41, [60, 65, 69]), (36, [60, 64, 67]), (38, [62, 65, 69]),
         (34, [62, 65, 70]), (43, [62, 67, 70]), (45, [61, 64, 69])]
    mA = {2: [(0, 69, 1), (1, 72, 1), (2, 77, 2)], 3: [(0, 76, 1.5), (1.5, 74, .5), (2, 72, 2)], 4: [(0, 74, 1), (1, 77, 1), (2, 81, 2)],
          5: [(0, 82, 1.5), (1.5, 81, .5), (2, 77, 2)], 6: [(0, 79, 1), (1, 77, 1), (2, 74, 1), (3, 79, 1)], 7: [(0, 76, 2), (2, 73, 1), (3, 76, 1)]}
    mB = {0: [(0, 74, 2), (2, 77, 2)], 1: [(0, 82, 2), (2, 81, 1), (3, 79, 1)], 2: [(0, 77, 1.5), (1.5, 76, .5), (2, 72, 2)],
          3: [(0, 76, 3), (3, 79, 1)], 4: [(0, 81, 1), (1, 77, 1), (2, 74, 2)], 5: [(0, 77, 1), (1, 82, 1), (2, 86, 2)],
          6: [(0, 86, 1.5), (1.5, 82, .5), (2, 79, 2)], 7: [(0, 81, 4)]}
    plan = [(0, 8, 1, None), (8, 8, 2, 'A'), (16, 8, 1, None), (24, 8, 2, 'B'), (32, 8, 2, 'A')]
    for st, n, lv, ml in plan:
        for i in range(n):
            b = st + i; r, ch = P[i % 8]
            for e in range(8):
                nn = r + 12 if e % 2 == 0 else r + 19
                s.add(stac(mtof(nn), .4 * s.beat), s.at(b, e / 2), .7 + .2 * (e % 4 == 0), -.35, .3)
            for nn in ch: s.add(pad(mtof(nn + 12), s.bar, .3, .5, 2600), s.at(b), .45 if lv == 2 else .3, .35, .45)
            if lv == 2:
                s.add(timp(mtof(r + 12 if r < 40 else r)), s.at(b, 0), .9, 0, .3)
                s.add(timp(mtof((r + 7) if r < 40 else r - 5)), s.at(b, 2), .6, 0, .3)
                if i % 4 == 0: s.add(taiko(1), s.at(b, 0), .9, 0, .4)
        if lv == 2:
            for e in range(8): s.add(timp(mtof(45), .5 + e * .06), s.at(st + n - 1, e / 2), .7, 0, .3)
            s.add(swell(s.bar), s.at(st + n) - s.bar + .05, .8, 0, .3)
        if ml:
            mm = mA if ml == 'A' else mB
            mel(s, mm, st, lambda f, d: brass(f, d, .85), .8, .15, .4, -12)
            mel(s, mm, st, lambda f, d: brass(f, d, .7), .35, -.15, .4, -24)
    b = 40; s.add(taiko(1.2), s.at(b), 1, 0, .5); s.add(timp(mtof(50), 1.2), s.at(b), 1, 0, .5)
    for nn in [62, 65, 69, 74, 50, 57]: s.add(brass(mtof(nn), 2.4, 1), s.at(b), .5, 0, .5)
    s.render('epic', room=3.0, drive=1.3)

# ---------------- 5. Vietnamese (đàn tranh + sáo trúc) ----------------
def viet():
    s = Song(74, 40)
    arp = [[48, 55, 60, 62, 67, 62, 60, 55], [53, 60, 65, 67, 72, 67, 65, 60], [55, 62, 67, 69, 74, 69, 67, 62], [48, 55, 60, 62, 67, 69, 72, 67],
           [57, 62, 69, 72, 74, 72, 69, 62], [53, 60, 65, 69, 72, 69, 65, 60], [55, 62, 67, 72, 74, 72, 67, 62], [48, 55, 60, 67, 72, 67, 60, 55]]
    mA = {0: [(2, 72, 1, 1), (3, 74, 1, 0)], 1: [(0, 77, 1.5, 2), (1.5, 74, .5, 0), (2, 72, 2, 0)], 2: [(0, 74, 1, 0), (1, 79, 1, 2), (2, 77, 1, 0), (3, 74, 1, 0)],
          3: [(0, 72, 3, 1), (3, 69, 1, 0)], 4: [(0, 69, 1, 0), (1, 72, 1, 0), (2, 74, 1.5, 2), (3.5, 77, .5, 0)], 5: [(0, 79, 2, 1), (2, 77, 1, 0), (3, 74, 1, 0)],
          6: [(0, 77, 1, 0), (1, 74, .5, 0), (1.5, 72, .5, 0), (2, 74, 2, 2)], 7: [(0, 72, 4, 1)]}
    mB = {0: [(0, 79, 2, 2), (2, 81, 1, 0), (3, 79, 1, 0)], 1: [(0, 77, 1.5, 0), (1.5, 74, .5, 0), (2, 77, 2, 2)], 2: [(0, 79, 1, 0), (1, 74, 1, 0), (2, 72, 2, 1)],
          3: [(0, 74, 4, 2)], 4: [(0, 81, 1.5, 2), (1.5, 79, .5, 0), (2, 77, 1, 0), (3, 74, 1, 0)], 5: [(0, 72, 2, 1), (2, 74, 2, 0)],
          6: [(0, 77, 1, 2), (1, 74, 1, 0), (2, 72, 1, 0), (3, 69, 1, 0)], 7: [(0, 72, 4, 1)]}
    plan = [(0, 8, False, None), (8, 8, True, 'A'), (16, 8, True, 'B'), (24, 8, False, None), (32, 8, True, 'A')]
    for st, n, perc, ml in plan:
        for i in range(n):
            b = st + i; row = arp[i % 8]
            for e, nn in enumerate(row):
                bend = 2 if (i % 8 in (1, 5) and e == 4) else 0
                last = b == 39 and e == len(row) - 1
                s.add(tranh(mtof(nn + 12), (3 if last else .9) * s.beat, .7 + .2 * (e == 0), bend=bend, rung=last or bend > 0), s.at(b, e / 2) + hum(), .75, -.3 + .08 * (e % 4), .35)
            s.add(pad(mtof(36), s.bar, 1.5, 1.5, 700, (-.04, .04)), s.at(b), .5, 0, .3)
            if perc:
                s.add(tom(85, .7), s.at(b, 0), .6, .1, .2); s.add(woodblock(900, .8), s.at(b, 2), .5, .4, .2); s.add(woodblock(900, .5), s.at(b, 3.5), .5, .4, .2)
        if ml:
            mel(s, mA if ml == 'A' else mB, st, lambda f, d, bend: flute(f, d, .8, bend=bend, breath=.13, h2=.3, vib=.011), .7, .2, .45, 12)
    s.render('viet', room=3.0, drive=1.2)

# ---------------- 6. Funk party ----------------
def funk():
    s = Song(112, 50)
    st = lambda b, x: s.at(b, x / 4)
    riffA = {0: [(0, 76, 1.5), (2, 79, 1.5), (4, 81, 1.5), (6, 79, 1.5), (8, 83, 1.5), (10, 81, 1.5), (12, 79, 1.5), (14, 76, 2)],
             1: [(0, 74, 1.5), (3, 76, 3), (8, 79, 2), (12, 76, 4)]}
    riffB = {0: [(0, 81, 2), (3, 81, 1), (4, 79, 2), (8, 76, 2), (11, 74, 1), (12, 76, 4)],
             1: [(0, 73, 2), (4, 76, 2), (8, 81, 3), (12, 79, 4)]}
    plan = [(0, 4, 'drums'), (4, 8, 'groove'), (12, 8, 'A'), (20, 8, 'B'), (28, 4, 'break'), (32, 8, 'A'), (40, 8, 'B'), (48, 2, 'end')]
    for s0, n, kind in plan:
        for i in range(n):
            b = s0 + i; Achord = (i // 2) % 2 == 1
            r = 45 if Achord else 40; ch = [64, 67, 69, 73] if Achord else [64, 67, 71, 74]
            if kind not in ('drums', 'end'):
                if kind != 'break':
                    for x, iv, pop in [(0, 0, 0), (3, 12, 1), (6, 0, 0), (8, 3, 0), (10, 5, 0), (11, 7, 0), (14, 10, 1), (15, 12, 1)]:
                        y = ks(mtof(r + iv), .28 if pop else .35, .99, .8 if pop else .45, seed=x + b)
                        s.add(filt(y, 2500) * (.6 if pop else .75), st(b, x), .9, 0, .03)
                for x in (2, 5, 7, 10, 13):
                    for k, nn in enumerate(ch): s.add(filt(ks(mtof(nn), .09, .985, .95, seed=k + x), 350, 'high'), st(b, x), .13, .35, .1)
            if kind == 'end':
                if i == 1:
                    for nn in [64, 67, 71, 74, 52]: s.add(brass(mtof(nn), 1.2, 1), st(b, 0), .4, 0, .4)
                    s.add(kick(1), st(b, 0), 1); s.add(snare(1), st(b, 0), .8)
                    continue
            for x in range(16):
                s.add(hat(.4 + .5 * (x % 4 == 2) + .2 * (x % 2 == 0), open_=x == 14), st(b, x) + hum() * .5, .5, -.3, .05)
            if kind != 'break':
                for x in (0, 7, 10): s.add(kick(1), st(b, x), 1)
                for x, v in ((4, 1), (12, 1), (6, .25), (15, .3)): s.add(snare(v), st(b, x), .8, .05, .15)
                for x in (4, 12): s.add(tamb(1), st(b, x), .6, .5, .1)
            if i % 4 == 3 and kind in ('groove', 'A', 'B'):
                for nn in [64, 67, 71, 74]: s.add(brass(mtof(nn), .2, .9), st(b, 14), .35, 0, .25)
        if kind in ('A', 'B'):
            rf = riffA if kind == 'A' else riffB
            for h in range(n // 2):
                for bb, notes in rf.items():
                    for x, nn, d in notes:
                        for o, g in ((0, .45), (-12, .3)): s.add(brass(mtof(nn + o), d / 4 * s.beat, .95), st(s0 + h * 2 + bb, x), g, .1, .3)
    s.render('funk', room=1.4, drive=1.6)

ALL = {'lofi': lofi, 'bossa': bossa, 'cozy': cozy, 'epic': epic, 'viet': viet, 'funk': funk}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); os.makedirs(PROTO, exist_ok=True)
    for k in (sys.argv[1:] or list(ALL)):
        ALL[k]()
        shutil.copy(os.path.join(OUT, k + '.mp3'), os.path.join(PROTO, k + '.mp3'))
