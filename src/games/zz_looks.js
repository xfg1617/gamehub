    /* =========================================================================
       LOOKS: things to collect that other players see while you play (Dec 10 2026, Inna approved
       prototypes/round21/avatar-frames.html + cosmetics.html: "add this")
       * Pixel-art picture frames (many move), card backs, chess piece sets, pool cues + cue-ball trails, dice,
         Sea Battle ships and win effects. All free and only for looks.
       * Coins: every finished game gives a few (more for a win, chests add some). TODAY'S SHOP sells 4 items a day.
       * Sets: own every piece of a set and the set gives a bonus. Season items (Winter, Tết) only drop in their season.
       * Some items are earned by playing (goals: "Win 25 games of Chess"...), checked after every game.
       Saved in profile.rw (like the rest of the rewards), so they follow an account. Items join the Rewards page
       (zz_juice.js) through JUICE.ITEMS / JUICE.KINDS. At online tables every seat carries its owner's looks
       (`cos` in the room's presence, see netplay.js), so everyone sees each player's frame, card back, chess set,
       cue, ships and win effect. Dice skins show on your own screen.
       ========================================================================= */
    (() => {
      if (!window.JUICE) return;
      const vi = () => !!(window.LANG && LANG.code === 'vi');
      const L = (en, v) => (vi() ? v : en);
      const still = () => navigator.webdriver && !window.__looksFx;
      const INK = '#050E18';
      const R_ = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
      const P = (c, x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
      function hsh(x, y, s = 0) { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
      const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      function shine(c, w, h, p, wd, col) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; for (let x = 0; x < w; x++) for (let k = 0; k < wd; k++) { const y = Math.round(p - x) + k; if (y >= 0 && y < h) c.fillRect(x, y, 1, 1); } c.restore(); }
      function sparkle(c, x, y, s, col = '#FFFFFF') { if (s <= 0) return; P(c, x, y, col); if (s > 1) { P(c, x - 1, y, col); P(c, x + 1, y, col); P(c, x, y - 1, col); P(c, x, y + 1, col); } if (s > 2) { c.globalAlpha = .6; P(c, x - 2, y, col); P(c, x + 2, y, col); P(c, x, y - 2, col); P(c, x, y + 2, col); c.globalAlpha = 1; } }
      function spr(c, rows, x0, y0, pal) { rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.' && pal[ch]) P(c, x0 + x, y0 + y, pal[ch]); })); }
      function sprOut(c, rows, x0, y0, map, out = INK) { const H = rows.length, W = rows[0].length, on = (x, y) => y >= 0 && y < H && x >= 0 && x < W && rows[y][x] !== '.';
        if (out) for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) P(c, x0 + x, y0 + y, out);
        rows.forEach((r, y) => [...r].forEach((ch, x) => { if (map[ch]) P(c, x0 + x, y0 + y, map[ch]); })); }
      function disc(c, cx, cy, r, fn) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .8) { const col = fn(x, y); if (col) P(c, cx + x, cy + y, col); } }
      const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

      /* ================= PICTURE FRAMES (48x48, the picture is the middle 24x24) ================= */
      const S = 48;
      const inRing = (x, y, o, i) => x >= o && y >= o && x < S - o && y < S - o && !(x >= i && y >= i && x < S - i && y < S - i);
      function fillRing(c, o, i, fn) { for (let y = o; y < S - o; y++) for (let x = o; x < S - o; x++) if (inRing(x, y, o, i)) { const col = fn(x, y); if (col) P(c, x, y, col); } }
      function outline(c, o = 6, i = 12, col = INK) { fillRing(c, o - 1, o, () => col); fillRing(c, i, i + 1, () => col); }
      function bev(x, y, o = 6, i = 12) { if (y === o || x === o) return 1; if (y === S - 1 - o || x === S - 1 - o) return -1;
        if ((y === i - 1 && x >= i - 1 && x <= S - i) || (x === i - 1 && y >= i - 1 && y <= S - i)) return -1;
        if ((y === S - i && x >= i - 1 && x <= S - i) || (x === S - i && y >= i - 1 && y <= S - i)) return 1; return 0; }
      function perim(o) { const a = [], m = S - 1 - o; for (let x = o; x < m; x++) a.push([x, o, 0, -1]); for (let y = o; y < m; y++) a.push([m, y, 1, 0]); for (let x = m; x > o; x--) a.push([x, m, 0, 1]); for (let y = m; y > o; y--) a.push([o, y, -1, 0]); return a; }
      const P9 = perim(9), P5 = perim(5), P11 = perim(11), P7 = perim(7);
      const CROWN = ['..k......kk......k..', '.kYk....kYYk....kYk.', '.kGGk..kGGGGk..kGGk.', '.kGGGkkGGGGGGkkGGGk.', '.kGGGGGGGGGGGGGGGGk.', '.kGRGGGBGGGGBGGGRGk.', '.kkkkkkkkkkkkkkkkkk.'];
      const FRAMES = {
        oak: { base(c) { fillRing(c, 6, 12, (x, y) => { const b = bev(x, y), hz = y < 12 || y >= 36; if (b > 0) return '#C08A50'; if (b < 0) return '#5A3818'; if ((hz ? x : y) % 9 === 0) return '#4A2E14'; const g = hsh(x, y, 3); return g < .1 ? '#6E4521' : g < .28 ? '#A06A35' : '#8B5A2B'; }); outline(c);
          [[8, 8], [38, 8], [8, 38], [38, 38]].forEach(([x, y]) => { R_(c, x, y, 2, 2, '#D9DEE5'); P(c, x + 1, y + 1, '#7A808A'); }); } },
        vine: { base(c) { fillRing(c, 8, 11, (x, y) => ((x + y) % 3 === 0 ? '#2F9E55' : '#1B6B3A')); outline(c, 8, 11); },
          anim(c, t) { P5.forEach(([x, y, nx, ny], k) => { if (k % 6) return; const sw = Math.sin(t * 2 + k * .7) > 0 ? 1 : 0, tx = -ny, ty = nx, lx = x + nx * 2, ly = y + ny * 2; P(c, x + nx, y + ny, '#1B6B3A'); R_(c, lx, ly, 2, 2, '#34D399'); P(c, lx + tx * sw, ly + ty * sw, '#7EE8B5');
            if (k % 24 === 12) { const fx = x + nx * 3 + 1, fy = y + ny * 3 + 1; [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([a, b]) => P(c, fx + a, fy + b, '#F9A8D4')); P(c, fx, fy, '#FDE68A'); } }); } },
        castle: { base(c) { const brick = (x, y) => { const row = Math.floor(y / 3), off = (row % 2) * 3; if (y % 3 === 2 || (x + off) % 6 === 5) return '#4B5563'; const v = hsh(Math.floor((x + off) / 6), row, 7); return y % 3 === 0 ? '#EEE9DC' : v < .33 ? '#CFC8B8' : v < .66 ? '#BDB5A3' : '#DDD6C6'; };
            fillRing(c, 6, 12, brick); outline(c); for (let x = 6; x < 42; x += 8) { R_(c, x - 1, 1, 6, 5, INK); for (let yy = 2; yy < 6; yy++) for (let xx = x; xx < x + 4; xx++) P(c, xx, yy, brick(xx, yy + 3)); } },
          anim(c, t) { R_(c, 2, 0, 1, 9, '#5A3818'); const w = Math.floor(t * 6) % 2; R_(c, 3, w, 4, 3, '#FB7185'); P(c, 6, 1 + w, '#E11D48'); } },
        frost: { base(c) { fillRing(c, 6, 12, (x, y) => { const b = bev(x, y); if (b > 0) return '#FFFFFF'; if (b < 0) return '#5BA8D6'; return (x + y) % 6 === 0 ? '#F0FBFF' : (x - y + 48) % 5 === 0 ? '#7CC4F0' : '#BEE7F5'; }); outline(c);
            for (let x = 5; x < 43; x++) { const h = 1 + Math.round(hsh(x, 0, 9) * 2); for (let y = 5 - h; y < 5; y++) P(c, x, y, y === 5 - h ? INK : '#FFFFFF'); }
            [8, 13, 19, 26, 31, 36, 40].forEach((x, k) => { const n = 2 + (k * 7 % 4); for (let j = 0; j < n; j++) P(c, x, 43 + j, j === n - 1 ? '#7CC4F0' : '#E8F8FF'); P(c, x - 1, 43, INK); P(c, x + 1, 43, INK); }); },
          anim(c, t) { for (let k = 0; k < 3; k++) { const cyc = Math.floor(t * 1.2 + k / 3), ph = (t * 1.2 + k / 3) % 1, p = P9[Math.floor(hsh(cyc, k, 4) * P9.length)]; sparkle(c, p[0], p[1], Math.round(Math.sin(ph * Math.PI) * 3)); } } },
        reef: { base(c) { fillRing(c, 6, 12, (x, y) => { if (y >= 39 && hsh(x, y, 5) < .8) return hsh(x, y, 6) < .2 ? '#C9A86A' : '#E9C98A'; return (x + Math.floor(y / 2)) % 6 === 0 ? '#2A86B5' : '#16618A'; }); outline(c);
            spr(c, ['k.k.k', 'CkCkC', '.CCC.', 'k.C.k', '..C..', '..C..'], 0, 39, { C: '#FB7185', k: '#E11D48' }); spr(c, ['.OOOO.', 'OoOoOO', 'OOOOoO', '.OOOO.', '..OO..', '..OO..'], 42, 40, { O: '#FB923C', o: '#FDBA74' }); spr(c, ['..Y..', 'YYYYY', '.YYY.', 'Y...Y'], 42, 0, { Y: '#F5B041' }); },
          anim(c, t) { for (let y = 20; y < 38; y++) P(c, 2 + Math.round(Math.sin(t * 2 + y * .35)), y, '#34D399'); for (let k = 0; k < 6; k++) { const y = 46 - ((t * 7 + k * 8) % 46), x = (k % 2 ? 44 : 3) + Math.round(Math.sin(t * 3 + k) * .8); P(c, x, y, '#CFF3FF'); }
            spr(c, ['.YY.Y', 'YkYYY', '.YY.Y'], Math.floor((t * 9) % 70) - 10, 0, { Y: '#FDE047', k: INK }); } },
        circuit: { base(c) { fillRing(c, 6, 12, () => '#0B1A2B'); P9.forEach(([x, y]) => P(c, x, y, '#1F5F59')); P7.forEach(([x, y], k) => { if (k % 3 === 0) P(c, x, y, '#16413E'); }); P9.forEach(([x, y], k) => { if (k % 8 === 4) P(c, x, y, '#2DD4BF'); });
            [[6, 6], [38, 6], [6, 38], [38, 38]].forEach(([x, y]) => { R_(c, x, y, 4, 4, '#263445'); R_(c, x + 1, y + 1, 2, 2, '#3B4D66'); }); outline(c); fillRing(c, 4, 5, (x, y) => ((x + y) % 4 === 0 ? '#2DD4BF' : null)); },
          anim(c, t) { const n = P9.length; [1, -1].forEach((dir, d) => { const head = Math.floor(t * 28 * dir + d * n / 2); for (let j = 0; j < 8; j++) { const p = P9[((head - j * dir) % n + n) % n]; c.globalAlpha = 1 - j / 8; P(c, p[0], p[1], j ? '#2DD4BF' : '#E0FFFA'); } c.globalAlpha = 1; }); } },
        royal: { base(c) { fillRing(c, 6, 12, (x, y) => { const b = bev(x, y); return b > 0 ? '#FFE08A' : b < 0 ? '#B7791F' : (x + y) % 4 === 0 ? '#E59E2E' : '#F5B041'; }); outline(c);
            const gem = (x, y, a, b) => { R_(c, x - 1, y - 1, 4, 4, INK); R_(c, x, y, 2, 2, a); P(c, x, y, b); };
            gem(23, 8, '#E11D48', '#FDA4AF'); gem(23, 38, '#3B82F6', '#BFDBFE'); gem(8, 23, '#10B981', '#A7F3D0'); gem(38, 23, '#10B981', '#A7F3D0'); [[7, 7], [39, 7], [7, 39], [39, 39]].forEach(([x, y]) => gem(x, y, '#E11D48', '#FDA4AF'));
            spr(c, CROWN, 14, 0, { k: INK, Y: '#FDA4AF', G: '#F5B041', R: '#E11D48', B: '#3B82F6' }); },
          anim(c, t) { shine(c, S, S, (t * 45) % 160 - 30, 3, 'rgba(255,255,255,.55)'); sparkle(c, 24, 0, Math.round(Math.sin(((t * .9) % 1) * Math.PI) * 3)); } },
        inferno: { base(c) { fillRing(c, 6, 12, (x, y) => { const g = hsh(x, y, 11); return g < .08 ? '#FB923C' : g < .3 ? '#B83A1B' : '#7A1E12'; }); outline(c); fillRing(c, 11, 12, () => '#FDBA74'); },
          anim(c, t) { P5.forEach(([x, y, nx, ny], k) => { const h = (1.2 + 3 * (.5 + .5 * Math.sin(k * .9 + t * 7)) * (.55 + .45 * Math.sin(k * .37 - t * 3))) * (ny > 0 ? .6 : 1); for (let j = 0; j < h; j++) P(c, x + nx * j, y + ny * j, j < 1 ? '#FFF3B0' : j < 2 ? '#FBBF24' : j < 3 ? '#F97316' : '#DC2626'); }); } },
        lantern: { base(c) { fillRing(c, 6, 12, (x, y) => { const b = bev(x, y); return b > 0 ? '#E0584A' : b < 0 ? '#8E2318' : '#C0392B'; }); P9.forEach(([x, y], k) => { if (k % 4 !== 3) P(c, x, y, '#F5B041'); }); P7.forEach(([x, y], k) => { if (k % 4 === 1) P(c, x, y, '#FCD34D'); });
            outline(c); [[6, 6], [39, 6], [6, 39], [39, 39]].forEach(([x, y]) => { R_(c, x, y, 3, 3, '#F5B041'); P(c, x + 1, y + 1, '#B7791F'); });
            spr(c, ['bbb.......', '..bbb.F...', '...F.bbF..', '..FyF..b..', '...F.....'], 6, 0, { b: '#6B3A1E', F: '#F9A8D4', y: '#FDE68A' }); },
          anim(c, t) { const LT = ['..k..', '.kkk.', 'kRRRk', 'kRYRk', 'kRRRk', 'kRYRk', 'kRRRk', '.kkk.', '..T..', '..T..'], glow = Math.sin(t * 6) > 0 ? '#FDE68A' : '#F5B041';
            [[0, 0], [43, 1.3]].forEach(([x, ph]) => { const sw = Math.round(Math.sin(t * 2 + ph)); P(c, x + 2, 12, '#F5B041'); P(c, x + 2, 13, '#F5B041'); spr(c, LT, x + sw, 14, { k: INK, R: '#DC2626', Y: glow, T: '#F5B041' }); }); } },
        galaxy: { base(c) { fillRing(c, 6, 12, (x, y) => { const g = hsh(x, y, 21); return g < .02 ? '#FB7185' : g < .05 ? '#2DD4BF' : g < .16 ? '#1E3A6B' : '#0F1B3D'; }); outline(c);
            spr(c, ['..OOO..', 'kkOOOkk', '.OOOOO.', 'kkOOOkk', '..OOO..'], 0, 41, { O: '#F5B041', k: '#F7F4EC' }); spr(c, ['.BBB', 'BB..', 'B...', 'BB..', '.BBB'], 43, 0, { B: '#F7F4EC' }); },
          anim(c, t) { for (let k = 0; k < 14; k++) { const p = P9[Math.floor(hsh(k, 1, 31) * P9.length)], q = [p[0] + Math.round((hsh(k, 2, 31) - .5) * 4), p[1] + Math.round((hsh(k, 3, 31) - .5) * 4)]; if (!inRing(q[0], q[1], 6, 12)) continue; c.globalAlpha = .5 + .5 * Math.sin(t * 3 + k * 1.7); P(c, q[0], q[1], '#FFFFFF'); } c.globalAlpha = 1;
            const n = P9.length, h = Math.floor(t * 20); for (let j = 0; j < 7; j++) { const p = P9[((h - j) % n + n) % n]; c.globalAlpha = 1 - j / 7; P(c, p[0], p[1], j < 2 ? '#FFFFFF' : '#7CF3E3'); } c.globalAlpha = 1; } },
        dragon: { base(c) { fillRing(c, 6, 12, (x, y) => ((x + (Math.floor(y / 2) % 2) * 2) % 4 === 0 && y % 2 === 0 ? '#4ADE80' : (x * 3 + y) % 7 === 0 ? '#22A050' : '#15803D')); P11.forEach(([x, y], k) => P(c, x, y, k % 3 ? '#F5B041' : '#B7791F'));
            outline(c); P5.forEach(([x, y, nx, ny], k) => { if (k % 4 === 0) { P(c, x, y, '#F5B041'); P(c, x + nx, y + ny, '#F5B041'); } }); spr(c, ['..Y..', '.YkY.', 'YkGkY', 'kGGGk', 'kGk..', 'kGGk.'], 0, 41, { Y: '#F5B041', k: INK, G: '#15803D' }); },
          anim(c, t) { shine(c, S, S, (t * 38) % 150 - 30, 4, 'rgba(190,255,210,.45)'); const blink = (t % 3.2) < .14;
            spr(c, ['..Y.....Y.....', '.kYk...kYk....', 'kGGGkkkGGGk...', 'kGGLGGGGGGGkk.', 'kGGEEGGGGGGGGk', 'kGGEEGGGGGGGLk', 'kGGGGGGGGGGGGk', '.kGGGGGTTTTTTk', '..kGGGkkkkkkk.', '...kkk........'], 34, 0, { Y: '#F5B041', k: INK, G: '#22A050', L: '#86EFAC', E: blink ? '#22A050' : '#EF4444', T: '#F7F4EC' });
            for (let k = 0; k < 3; k++) { const a = (t * 1.4 + k / 3) % 1; c.globalAlpha = 1 - a; R_(c, 46 - Math.round(a * 3), 8 - Math.round(a * 8), a > .4 ? 2 : 1, a > .4 ? 2 : 1, '#CBD5E1'); } c.globalAlpha = 1; } },
        marquee: { base(c) { fillRing(c, 6, 12, (x, y) => { const b = bev(x, y); return b > 0 ? '#FFE08A' : b < 0 ? '#B7791F' : (x === 7 || y === 7 || x === 40 || y === 40) ? '#F5B041' : '#B91C1C'; }); outline(c);
            P9.forEach(([x, y], k) => { if (k % 3 === 0) R_(c, x - 1, y - 1, 3, 3, '#3A0A0A'); }); spr(c, ['kkkkkkkkkkkkkk', 'kAAAAAAAAAAAAk', 'kAkAAkAkAAkkAk', 'kAAAAAAAAAAAAk', 'kkkkkkkkkkkkkk'], 17, 1, { k: INK, A: '#F5B041' }); },
          anim(c, t) { const st = Math.floor(t * 8); P9.forEach(([x, y], k) => { if (k % 3) return; const n = k / 3, hue = (n * 25 - t * 240) % 360, lit = (n + st) % 3 !== 0; const col = `hsl(${(hue + 360) % 360},90%,${lit ? 66 : 28}%)`; R_(c, x - 1, y - 1, 3, 3, col); if (lit) P(c, x - 1, y - 1, '#FFFFFF'); }); } },
        storm: { base(c) { const blob = (cx, cy, r, col) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) P(c, cx + x, cy + y, col); };
            P7.forEach(([x, y, nx, ny], k) => { if (k % 5 === 0) blob(x + nx, y + ny, 4, INK); }); P7.forEach(([x, y, nx, ny], k) => { if (k % 5 === 0) blob(x + nx, y + ny, 3, '#4B5563'); }); P7.forEach(([x, y, nx, ny], k) => { if (k % 5 === 0) blob(x + nx - 1, y + ny - 1, 1, '#6B7280'); });
            fillRing(c, 8, 12, (x, y) => (hsh(x, y, 41) < .25 ? '#4B5563' : '#374151')); fillRing(c, 12, 13, () => INK); },
          anim(c, t) { const cyc = Math.floor(t / 2.4), ph = (t % 2.4) / 2.4; c.globalAlpha = .55 + .35 * Math.sin(t * 5); P11.forEach(([x, y]) => P(c, x, y, '#7CC4F0')); c.globalAlpha = 1;
            for (let k = 0; k < 7; k++) { const p = P11[Math.floor(hsh(k, Math.floor(t * 8), 51) * P11.length)]; P(c, p[0], p[1], '#FFFFFF'); }
            if (ph < .16) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(220,235,255,${.55 * (1 - ph / .16)})`; c.fillRect(0, 0, S, S); c.restore();
              const side = Math.floor(hsh(cyc, 0, 61) * 4), s = 10 + Math.floor(hsh(cyc, 1, 61) * 24); let x = side === 0 ? s : side === 1 ? 46 : side === 2 ? s : 1, y = side === 0 ? 1 : side === 1 ? s : 46;
              for (let j = 0; j < 9; j++) { P(c, x, y, '#FFFFFF'); if (j % 3 === 2) { side % 2 ? (y += 1) : (x += 1); } else { side === 0 ? (y += 1) : side === 2 ? (y -= 1) : side === 1 ? (x -= 1) : (x += 1); } if (x < 0 || y < 0 || x >= S || y >= S || inRing(x, y, 12, 48)) break; } } } },
      };
      Object.values(FRAMES).forEach((f) => { const c = cv(S, S); f.base(c.getContext('2d')); f.cache = c; });

      /* ================= CARD BACKS (30x42) ================= */
      const SPADE = ['....#....', '...###...', '..#####..', '.#######.', '#########', '#########', '.##.#.##.', '....#....', '...###...'];
      const CAT = ['#.......#', '##.....##', '#########', '##k###k##', '#########', '###kpk###', '#########', '.#######.'];
      const SKULL = ['.WWWWWWW.', 'WWWWWWWWW', 'WkkWWWkkW', 'WkkWWWkkW', 'WWWWkWWWW', '.WWWWWWW.', '..WkWkW..', '..WWWWW..'];
      const edge = (c) => { R_(c, 0, 0, 30, 42, INK); R_(c, 1, 1, 28, 40, '#F7F4EC'); };
      const area = (c, fn) => { for (let y = 0; y < 38; y++) for (let x = 0; x < 26; x++) { const col = fn(x, y); if (col) P(c, x + 2, y + 2, col); } };
      function diamond(c, cx, cy, r, col, hi) { for (let dy = -r; dy <= r; dy++) { const w = r - Math.abs(dy); for (let dx = -w; dx <= w; dx++) P(c, cx + dx, cy + dy, Math.abs(dx) === w ? INK : dx < 0 && dy < 0 ? hi : col); } }
      const box = (c, x, y, w, h, col) => { R_(c, x, y, w, 1, col); R_(c, x, y + h - 1, w, 1, col); R_(c, x, y, 1, h, col); R_(c, x + w - 1, y, 1, h, col); };
      const BACKS = {
        ruby(c) { edge(c); area(c, (x, y) => ((x + y) % 5 === 0 || (x - y + 60) % 5 === 0 ? '#F87171' : (x % 5 === 2 && y % 5 === 2) ? '#FDE68A' : '#B91C1C')); box(c, 4, 4, 22, 34, '#F7F4EC'); diamond(c, 15, 21, 5, '#F7F4EC', '#FFFFFF'); },
        cat(c) { edge(c); area(c, (x, y) => (x % 4 === 1 && y % 4 === 1 ? '#14B8A6' : '#0F766E')); sprOut(c, CAT, 11, 17, { '#': '#FB923C', k: INK, p: '#FB7185' }); },
        pirate(c) { edge(c); area(c, (x, y) => (y % 5 === 4 ? '#3A230E' : hsh(x, y, 3) < .18 ? '#6E4521' : '#5A3818')); box(c, 4, 4, 22, 34, '#F5B041'); for (let k = 0; k < 15; k++) { P(c, 8 + k, 12 + k, '#CBD5E1'); P(c, 22 - k, 12 + k, '#CBD5E1'); } sprOut(c, SKULL, 11, 15, { W: '#F7F4EC', k: INK }); },
        tet(c) { edge(c); area(c, (x, y) => ((x + y * 2) % 10 === 0 ? '#E0584A' : '#C0392B')); box(c, 3, 3, 24, 36, '#F5B041'); box(c, 5, 5, 20, 32, '#F5B041'); disc(c, 15, 21, 6, (x, y) => (x * x + y * y > 30 ? INK : x * x + y * y > 18 ? '#B7791F' : '#F5B041')); R_(c, 14, 20, 3, 3, '#8E2318');
          [[7, 7], [22, 7], [7, 34], [22, 34]].forEach(([x, y]) => { P(c, x, y, '#FDE68A'); P(c, x - 1, y, '#F9A8D4'); P(c, x + 1, y, '#F9A8D4'); P(c, x, y - 1, '#F9A8D4'); P(c, x, y + 1, '#F9A8D4'); }); },
        galaxy(c) { edge(c); area(c, (x, y) => { const g = hsh(x, y, 5); return g < .03 ? '#FFFFFF' : g < .05 ? '#2DD4BF' : g < .14 ? '#1E3A6B' : '#0F1B3D'; }); disc(c, 15, 21, 5, (x) => (x > 1 ? '#1F7A70' : '#2DD4BF')); for (let x = -9; x <= 9; x++) if (Math.abs(x) > 5 || x < -1) P(c, 15 + x, 21 + Math.round(x * .25), '#F5B041'); },
        ace(c) { edge(c); area(c, (x, y) => ((x + y) % 4 === 0 ? '#E59E2E' : '#F5B041')); box(c, 3, 3, 24, 36, INK); box(c, 4, 4, 22, 34, '#FFE08A'); SPADE.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') R_(c, 6 + x * 2, 12 + y * 2, 2, 2, INK); })); R_(c, 11, 18, 2, 2, '#5B6B80'); },
      };
      const backURL = {};
      function backImg(id) { if (backURL[id]) return backURL[id]; const c = cv(30, 42); BACKS[id](c.getContext('2d')); backURL[id] = c.toDataURL(); return backURL[id]; }

      /* ================= CHESS SETS ================= */
      const PC = {
        p: ['..........', '....##....', '...####...', '...####...', '....##....', '...####...', '....##....', '....##....', '...####...', '..######..', '..######..', '.########.'],
        r: ['..#.##.#..', '..######..', '..######..', '...####...', '...####...', '...####...', '...####...', '...####...', '..######..', '..######..', '.########.', '.########.'],
        n: ['...##.....', '..####....', '.######...', '#######...', '########..', '##..####..', '....####..', '...#####..', '..######..', '..######..', '.########.', '.########.'],
        b: ['....##....', '...####...', '..##.###..', '..######..', '..######..', '...####...', '....##....', '...####...', '...####...', '..######..', '.########.', '.########.'],
        q: ['.#..##..#.', '.##.##.##.', '.########.', '..######..', '..######..', '...####...', '...####...', '...####...', '..######..', '..######..', '.########.', '.########.'],
        k: ['....##....', '...####...', '....##....', '..######..', '.########.', '.########.', '..######..', '...####...', '...####...', '..######..', '.########.', '.########.'],
      };
      const SETS = {
        wood: { L: { f: '#E8C48A', hi: '#F7DDB0', sh: '#B8894F' }, D: { f: '#6E4521', hi: '#94612F', sh: '#3A230E' } },
        candy: { L: { f: '#F9A8D4', hi: '#FDE2F0', sh: '#DB6FA8' }, D: { f: '#5EC8A0', hi: '#A7F3D0', sh: '#2F8F6B' } },
        crystal: { L: { f: '#CFEFFF', hi: '#FFFFFF', sh: '#8CC8E8' }, D: { f: '#2B6E9E', hi: '#5FA3D6', sh: '#18466A' }, glint: '#FFFFFF' },
        jade: { L: { f: '#34D399', hi: '#A7F3D0', sh: '#15803D' }, D: { f: '#F5B041', hi: '#FFE08A', sh: '#B7791F' }, glint: '#FFF7D6' },
        robot: { L: { f: '#CBD5E1', hi: '#F1F5F9', sh: '#8090A6' }, D: { f: '#3B4A5E', hi: '#5B6B80', sh: '#1E293B' }, visor: 1 },
        icefire: { L: { f: '#BEE7F5', hi: '#FFFFFF', sh: '#7CC4F0' }, D: { f: '#9A2A14', hi: '#E0583A', sh: '#5A140A' }, fire: 1 },
      };
      const pieceURL = {};
      function pieceImg(set, t, white) {
        const key = set + t + (white ? 1 : 0); if (pieceURL[key]) return pieceURL[key];
        const m = PC[t], st = SETS[set], pal = white ? st.L : st.D, c = cv(14, 18), x = c.getContext('2d'), x0 = 2, y0 = 4, on = (a, b) => b >= 0 && b < 12 && a >= 0 && a < 10 && m[b][a] === '#';
        for (let b = -1; b <= 12; b++) for (let a = -1; a <= 10; a++) if (!on(a, b) && (on(a - 1, b) || on(a + 1, b) || on(a, b - 1) || on(a, b + 1))) P(x, x0 + a, y0 + b, INK);
        for (let b = 0; b < 12; b++) for (let a = 0; a < 10; a++) if (on(a, b)) P(x, x0 + a, y0 + b, !on(a - 1, b) ? pal.hi : (!on(a + 1, b) || !on(a, b + 1)) ? pal.sh : pal.f);
        if (t === 'n') P(x, x0 + 2, y0 + 2, INK);
        if (st.glint) { P(x, x0 + 3, y0 + 4, st.glint); P(x, x0 + 4, y0 + 5, st.glint); }
        if (st.visor) R_(x, x0 + 3, y0 + (t === 'p' ? 3 : 4), 4, 1, white ? '#2DD4BF' : '#FB7185');
        if (st.fire && !white) { P(x, x0 + 4, y0 - 2, '#FFF3B0'); P(x, x0 + 5, y0 - 3, '#FBBF24'); P(x, x0 + 4, y0 - 1, '#F97316'); P(x, x0 + 5, y0 - 1, '#FBBF24'); }
        if (st.fire && white) { P(x, x0 + 2, y0 + 3, '#FFFFFF'); P(x, x0 + 6, y0 + 7, '#FFFFFF'); }
        pieceURL[key] = c.toDataURL(); return pieceURL[key];
      }

      /* ================= POOL CUES: colours along the butt + the trail behind the cue ball ================= */
      const CUES = {
        maple: { shaft: '#E7C48F', seg: (k) => (k % 4 === 1 ? '#F7F4EC' : '#5A3818'), trail: 'none' },
        bamboo: { shaft: '#C9D77A', seg: (k) => (k % 3 === 0 ? '#5B6B20' : '#8FA83A'), trail: 'none' },
        candy: { shaft: '#F7F4EC', seg: (k) => (k % 2 ? '#DC2626' : '#F7F4EC'), trail: 'candy' },
        ocean: { shaft: '#E7C48F', seg: (k, t) => (Math.sin(k * 1.1 - t * 5) > .3 ? '#7CC4F0' : '#1E6FA8'), trail: 'water' },
        dragon: { shaft: '#E7C48F', seg: (k, t) => { const v = Math.sin(k * .9 - t * 8); return v > .7 ? '#FDE68A' : v > .2 ? '#F59E0B' : '#991B1B'; }, trail: 'fire' },
        comet: { shaft: '#E7C48F', seg: (k, t) => (Math.sin(t * 3 + k * 2.3) > .8 ? '#FFFFFF' : k === 12 ? '#2DD4BF' : '#0F1B3D'), trail: 'stars' },
        bolt: { shaft: '#E2E8F0', seg: (k, t) => ((t * 2) % 1 < .3 ? (k % 2 ? '#FFFFFF' : '#BFDBFE') : (k % 2 ? '#3B82F6' : '#94A3B8')), trail: 'bolt' },
      };

      /* ================= DICE (CSS skins on your own screen) ================= */
      const DICE = { ruby: 1, ocean: 1, tet: 1, gold: 1, galaxy: 1 };

      /* ================= SEA BATTLE SHIPS (drawn on your own fleet, 8px cells, scaled x2) ================= */
      function hull(c, x, y, len, deck, mid, dk) { const W = len * 8; for (let r = 0; r < 5; r++) { const xs = x + 1 + (r >= 3 ? r - 2 : 0), xe = x + W - 2 - r; P(c, xs - 1, y + 2 + r, INK); P(c, xe + 1, y + 2 + r, INK); R_(c, xs, y + 2 + r, xe - xs + 1, 1, r === 0 ? deck : r < 3 ? mid : dk); }
        R_(c, x + 1, y + 1, W - 2, 1, INK); R_(c, x + 3, y + 7, W - 8, 1, INK); }
      const SHIPS = {
        sub(c, x, y, len, t) { const W = len * 8; R_(c, x + 1, y + 2, W - 2, 5, INK); R_(c, x + 2, y + 3, W - 4, 3, '#155E75'); R_(c, x + 2, y + 3, W - 4, 1, '#22D3EE'); R_(c, x + 3, y + 6, W - 6, 1, INK);
          const m = x + Math.floor(W / 2) - 3; R_(c, m - 1, y - 1, 7, 4, INK); R_(c, m, y, 5, 3, '#0F4C5C'); R_(c, m + 3, y - 3, 1, 3, INK);
          for (let k = 0; k < 3; k++) { const a = (t * .8 + k / 3) % 1; c.globalAlpha = 1 - a; P(c, x + 1 - Math.round(a * 2), y + 5 - Math.round(a * 6), '#CFF3FF'); } c.globalAlpha = 1; },
        pirate(c, x, y, len, t) { hull(c, x, y, len, '#A06A35', '#6B3A1E', '#3A230E'); R_(c, x + 2, y + 4, len * 8 - 7, 1, '#F5B041');
          for (let k = 0; k < Math.max(1, len - 1); k++) { const mx = x + 6 + k * 8; R_(c, mx, y - 5, 1, 7, INK); R_(c, mx - 3, y - 4, 7, 5, INK); R_(c, mx - 2, y - 3, 5, 3, '#1F2937'); P(c, mx, y - 2, '#F7F4EC'); P(c, mx + 2, y - 5 + (Math.floor(t * 5 + k) % 2), INK); } },
        duck(c, x, y, len, t) { const b = Math.round(Math.sin(t * 3 + x * .3) * .7), W = len * 8, yy = y + b;
          R_(c, x + 1, yy + 2, W - 6, 6, INK); R_(c, x + 2, yy + 3, W - 8, 4, '#FDE047'); R_(c, x + 2, yy + 6, W - 8, 1, '#EAB308'); R_(c, x + 4, yy + 3, Math.max(2, W - 14), 1, '#FEF08A');
          const hx = x + W - 8; R_(c, hx - 1, yy - 3, 6, 7, INK); R_(c, hx, yy - 2, 4, 5, '#FDE047'); P(c, hx + 2, yy - 1, INK); R_(c, hx + 4, yy, 2, 2, '#F97316'); },
        armada(c, x, y, len, t) { hull(c, x, y, len, '#FFE08A', '#F5B041', '#B7791F'); for (let k = 0; k < len * 8 - 6; k += 3) P(c, x + 2 + k, y + 4, '#FFF3C4');
          for (let k = 0; k < Math.max(1, len - 1); k++) { const mx = x + 6 + k * 8; R_(c, mx, y - 6, 1, 8, INK); R_(c, mx - 3, y - 5, 7, 6, INK); R_(c, mx - 2, y - 4, 5, 4, '#F7F4EC'); R_(c, mx - 2, y - 2, 5, 1, '#E11D48'); R_(c, mx + 1, y - 6 + (Math.sin(t * 6 + k) > 0 ? 1 : 0), 3, 1, '#E11D48'); } },
      };

      /* ================= WIN EFFECTS (a full-screen layer for ~3.5 s) ================= */
      const COLS = ['#F5B041', '#2DD4BF', '#FB7185', '#34D399', '#F7F4EC', '#7CC4F0'];
      const LANT = ['.k.', 'kRk', 'RYR', 'RRR', 'kRk', '.T.'];
      const WINS = {
        coins(c, t) { for (let i = 0; i < 26; i++) { const sp = 30 + hsh(i, 1, 2) * 26, y = ((t * sp + hsh(i, 2, 2) * 90) % 90) - 8, x = Math.round(hsh(i, 3, 2) * 116), w = Math.max(1, Math.round(Math.abs(Math.cos(t * 6 + i)) * 4));
          R_(c, x - Math.floor(w / 2) - 1, Math.round(y) - 1, w + 2, 6, INK); R_(c, x - Math.floor(w / 2), Math.round(y), w, 4, '#F5B041'); if (w > 2) R_(c, x - Math.floor(w / 2), Math.round(y), 1, 3, '#FFE08A'); } },
        fireworks(c, t) { for (let r = 0; r < 4; r++) { const T = 2.4, tt = (t + r * .6) % T, cyc = Math.floor((t + r * .6) / T), x0 = 14 + hsh(r, cyc, 3) * 92, y0 = 10 + hsh(r, cyc, 4) * 22, col = COLS[(r + cyc) % 4];
          if (tt < .6) { const y = 72 - (72 - y0) * ease(tt / .6); P(c, Math.round(x0), Math.round(y), '#FDE68A'); P(c, Math.round(x0), Math.round(y) + 1, '#F97316'); continue; }
          const a = tt - .6; if (a > 1.4) continue; c.globalAlpha = Math.max(0, 1 - a / 1.4);
          for (let k = 0; k < 22; k++) { const ang = k / 22 * Math.PI * 2, sp = 22 + (k % 3) * 4; P(c, Math.round(x0 + Math.cos(ang) * sp * ease(a / .9)), Math.round(y0 + Math.sin(ang) * sp * ease(a / .9) + a * a * 8), a < .15 ? '#FFFFFF' : col); } c.globalAlpha = 1; } },
        lanterns(c, t) { for (let i = 0; i < 12; i++) { const sp = 12 + hsh(i, 1, 5) * 10, y = 80 - ((t * sp + hsh(i, 2, 5) * 100) % 100), x = Math.round(hsh(i, 3, 5) * 112 + Math.sin(t + i) * 3), gl = Math.sin(t * 6 + i) > 0 ? '#FDE68A' : '#F5B041';
          c.globalAlpha = .2; R_(c, x - 2, Math.round(y) - 2, 7, 10, '#F59E0B'); c.globalAlpha = 1; sprOut(c, LANT, x, Math.round(y), { k: INK, R: '#DC2626', Y: gl, T: '#F5B041' }, null); }
          for (let k = 0; k < 10; k++) P(c, (hsh(k, 7, 5) * 120 + Math.sin(t * 2 + k) * 4) | 0, Math.round((t * 10 + k * 9) % 80), '#F9A8D4'); },
        crown(c, t) { const cx = 60, cy = 28; c.save(); c.translate(cx, cy); c.rotate(t * .4); for (let k = 0; k < 12; k++) { c.rotate(Math.PI / 6); c.fillStyle = k % 2 ? 'rgba(245,176,65,.13)' : 'rgba(255,224,138,.06)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(90, -12); c.lineTo(90, 12); c.fill(); } c.restore();
          const ph = Math.min(1, t / 3.4), fall = Math.min(1, ph / .22), y = ph < .22 ? -10 + 27 * fall * fall : 17 - Math.abs(Math.sin((ph - .22) * 30)) * 4 * Math.max(0, 1 - (ph - .22) / .15);
          sprOut(c, CROWN, 50, Math.round(y), { k: INK, Y: '#FDA4AF', G: '#F5B041', R: '#E11D48', B: '#3B82F6' }, null);
          if (ph > .22 && ph < .7) { const a = (ph - .22) / .48; c.globalAlpha = 1 - a; for (let k = 0; k < 16; k++) { const ang = k / 16 * Math.PI * 2; sparkle(c, Math.round(60 + Math.cos(ang) * a * 40), Math.round(22 + Math.sin(ang) * a * 26), k % 2 ? 2 : 1, k % 3 ? '#FDE68A' : '#FFFFFF'); } c.globalAlpha = 1; } },
      };

      /* ================= THE ITEMS ================= */
      // k: frame / back / chess / cue / dice / ship / win · r: common / rare / epic / legendary
      // get: 'start' (everyone has it) · 'drop' (chests + shop) · goal: [en, vi, test] · season: 'winter' | 'tet' · bonus: a set's reward
      const st = () => profile.stats || {};
      const wins = (id) => ((st()[id] || {}).wins || 0), played = (id) => ((st()[id] || {}).played || 0);
      const totalWins = () => Object.values(st()).reduce((a, s) => a + ((s && s.wins) || 0), 0);
      const totalPlayed = () => Object.values(st()).reduce((a, s) => a + ((s && s.played) || 0), 0);
      const lvlNow = () => Math.floor((profile.xp || 0) / 100) + 1;
      const wk = () => { try { const w = profile.ptsWeek; return w && w.w === weekKey() ? w.p || 0 : 0; } catch (e) { return 0; } };
      const CARDG = ['poker', 'blackjack', 'colorclash', 'kittens', 'fibber', 'thirteen'], BOARDG = ['chess', 'checkers', 'c4', 'tictactoe', 'caro', 'hedge', 'tycoon', 'isles', 'manor', 'guild', 'tunnel', 'dominoes'];
      const allGames = () => Object.keys(GAME_MODS).filter((id) => !GAME_MODS[id].hidden && !['random', 'party'].includes(id));
      const G_ = (en, v, test) => [en, v, test];
      const ITEMS = [
        // frames (the older colour frames stay in zz_juice.js)
        { id: 'fp-oak', k: 'frame', fr: 'oak', en: 'Old Oak frame', vi: 'Khung gỗ sồi', r: 'common', goal: G_('Play 10 games', 'Chơi 10 ván', () => totalPlayed() >= 10) },
        { id: 'fp-vine', k: 'frame', fr: 'vine', en: 'Garden Vine frame', vi: 'Khung dây leo', r: 'common', goal: G_('Play 3 days in a row', 'Chơi 3 ngày liên tiếp', () => ((profile.rw && profile.rw.st && profile.rw.st.best) || 0) >= 3) },
        { id: 'fp-castle', k: 'frame', fr: 'castle', en: 'Castle Stone frame', vi: 'Khung tường thành', r: 'rare', goal: G_('Win 25 games of Castles & Kings', 'Thắng 25 ván Thành Và Vua', () => wins('guild') >= 25) },
        { id: 'fp-frost', k: 'frame', fr: 'frost', en: 'Frost frame', vi: 'Khung băng giá', r: 'rare', season: 'winter' },
        { id: 'fp-reef', k: 'frame', fr: 'reef', en: 'Coral Reef frame', vi: 'Khung rạn san hô', r: 'rare', goal: G_('Sink 100 ships in Sea Battle', 'Bắn chìm 100 tàu trong Hải Chiến', () => ((st().naval || {}).sunk || 0) >= 100) },
        { id: 'fp-circuit', k: 'frame', fr: 'circuit', en: 'Circuit frame', vi: 'Khung mạch điện', r: 'rare', goal: G_('Reach level 15', 'Đạt cấp 15', () => lvlNow() >= 15) },
        { id: 'fp-royal', k: 'frame', fr: 'royal', en: 'Royal Gold frame', vi: 'Khung vàng hoàng gia', r: 'epic', goal: G_('Reach Gold rank in a week', 'Đạt hạng Vàng trong một tuần', () => wk() >= 150) },
        { id: 'fp-inferno', k: 'frame', fr: 'inferno', en: 'Inferno frame', vi: 'Khung lửa địa ngục', r: 'epic', goal: G_('Win 5 games in a row', 'Thắng 5 ván liên tiếp', () => ((profile.rw && profile.rw.ws) || 0) >= 5) },
        { id: 'fp-lantern', k: 'frame', fr: 'lantern', en: 'Lucky Lantern frame', vi: 'Khung đèn lồng', r: 'epic', season: 'tet', set: 'tet' },
        { id: 'fp-galaxy', k: 'frame', fr: 'galaxy', en: 'Galaxy frame', vi: 'Khung thiên hà', r: 'epic', get: 'drop', set: 'space' },
        { id: 'fp-dragon', k: 'frame', fr: 'dragon', en: 'Jade Dragon frame', vi: 'Khung rồng ngọc', r: 'legendary', get: 'drop', bonus: 'tet' },
        { id: 'fp-marquee', k: 'frame', fr: 'marquee', en: 'Arcade Marquee frame', vi: 'Khung đèn arcade', r: 'legendary', goal: G_('Play every game on GameHub', 'Chơi mọi trò trên GameHub', () => allGames().every((id) => played(id) > 0 || (id === 'navalnet' && played('naval') > 0))) },
        { id: 'fp-storm', k: 'frame', fr: 'storm', en: 'Thunder Storm frame', vi: 'Khung giông bão', r: 'legendary', goal: G_('Win 500 games', 'Thắng 500 ván', () => totalWins() >= 500) },
        // card backs
        { id: 'b-classic', k: 'back', en: 'GameHub Classic', vi: 'GameHub cổ điển', r: 'common', get: 'start' },
        { id: 'b-ruby', k: 'back', b: 'ruby', en: 'Ruby Lattice', vi: 'Lưới hồng ngọc', r: 'common', goal: G_('Play 10 card games', 'Chơi 10 ván bài', () => CARDG.reduce((a, g) => a + played(g), 0) >= 10) },
        { id: 'b-cat', k: 'back', b: 'cat', en: 'Pixel Cat', vi: 'Mèo pixel', r: 'rare', goal: G_('Win 25 games of Kaboom Cats', 'Thắng 25 ván Mèo Nổ', () => wins('kittens') >= 25) },
        { id: 'b-pirate', k: 'back', b: 'pirate', en: "Pirate's Chest", vi: 'Rương hải tặc', r: 'rare', get: 'drop', set: 'pirate' },
        { id: 'b-tet', k: 'back', b: 'tet', en: 'Tết Fortune', vi: 'Lộc Tết', r: 'epic', season: 'tet', set: 'tet' },
        { id: 'b-galaxy', k: 'back', b: 'galaxy', en: 'Galaxy', vi: 'Thiên hà', r: 'epic', get: 'drop', set: 'space' },
        { id: 'b-ace', k: 'back', b: 'ace', en: 'Golden Ace', vi: 'Át vàng', r: 'legendary', goal: G_('Win 100 card games', 'Thắng 100 ván bài', () => CARDG.reduce((a, g) => a + wins(g), 0) >= 100) },
        // chess
        { id: 'c-std', k: 'chess', en: 'Standard pieces', vi: 'Quân cờ thường', r: 'common', get: 'start' },
        { id: 'c-wood', k: 'chess', set_: 'wood', en: 'Classic Wood', vi: 'Gỗ cổ điển', r: 'common', get: 'drop', set: 'pirate' },
        { id: 'c-candy', k: 'chess', set_: 'candy', en: 'Sweet Shop', vi: 'Tiệm kẹo', r: 'rare', goal: G_('Play 20 board games', 'Chơi 20 ván cờ', () => BOARDG.reduce((a, g) => a + played(g), 0) >= 20) },
        { id: 'c-crystal', k: 'chess', set_: 'crystal', en: 'Crystal', vi: 'Pha lê', r: 'rare', goal: G_('Win 25 games of Chess', 'Thắng 25 ván Cờ vua', () => wins('chess') >= 25) },
        { id: 'c-jade', k: 'chess', set_: 'jade', en: 'Jade & Gold', vi: 'Ngọc và Vàng', r: 'epic', season: 'tet', set: 'tet' },
        { id: 'c-robot', k: 'chess', set_: 'robot', en: 'Robots', vi: 'Người máy', r: 'epic', goal: G_('Play 100 games of Chess', 'Chơi 100 ván Cờ vua', () => played('chess') >= 100) },
        { id: 'c-icefire', k: 'chess', set_: 'icefire', en: 'Ice & Fire', vi: 'Băng và Lửa', r: 'legendary', goal: G_('Win 150 games of Chess', 'Thắng 150 ván Cờ vua', () => wins('chess') >= 150) },
        // pool cues
        { id: 'q-std', k: 'cue', en: 'Maple cue', vi: 'Gậy gỗ phong', r: 'common', get: 'start' },
        { id: 'q-bamboo', k: 'cue', q: 'bamboo', en: 'Bamboo cue', vi: 'Gậy tre', r: 'common', goal: G_('Play 10 games of Pool', 'Chơi 10 ván Bi-a', () => played('pool') >= 10) },
        { id: 'q-candy', k: 'cue', q: 'candy', en: 'Candy Cane cue', vi: 'Gậy kẹo gậy', r: 'rare', season: 'winter' },
        { id: 'q-ocean', k: 'cue', q: 'ocean', en: 'Ocean Wave cue', vi: 'Gậy sóng biển', r: 'rare', goal: G_('Win 25 games of Pool', 'Thắng 25 ván Bi-a', () => wins('pool') >= 25) },
        { id: 'q-dragon', k: 'cue', q: 'dragon', en: 'Dragon Fire cue', vi: 'Gậy rồng lửa', r: 'epic', season: 'tet', set: 'tet' },
        { id: 'q-comet', k: 'cue', q: 'comet', en: 'Comet cue', vi: 'Gậy sao chổi', r: 'epic', get: 'drop', set: 'space' },
        { id: 'q-bolt', k: 'cue', q: 'bolt', en: 'Lightning cue', vi: 'Gậy tia chớp', r: 'legendary', goal: G_('Win 100 games of Pool', 'Thắng 100 ván Bi-a', () => wins('pool') >= 100) },
        // dice
        { id: 'd-std', k: 'dice', en: 'Ivory dice', vi: 'Xúc xắc ngà', r: 'common', get: 'start' },
        { id: 'd-ruby', k: 'dice', d: 'ruby', en: 'Ruby Glass dice', vi: 'Xúc xắc hồng ngọc', r: 'rare', goal: G_('Play 25 games of Landlord', 'Chơi 25 ván Địa Chủ', () => played('tycoon') >= 25) },
        { id: 'd-ocean', k: 'dice', d: 'ocean', en: 'Deep Sea dice', vi: 'Xúc xắc biển sâu', r: 'rare', goal: G_('Win 25 games of Island Settlers', 'Thắng 25 ván Khai Hoang Đảo', () => wins('isles') >= 25) },
        { id: 'd-tet', k: 'dice', d: 'tet', en: 'Lucky Red dice', vi: 'Xúc xắc đỏ may mắn', r: 'epic', season: 'tet', set: 'tet' },
        { id: 'd-gold', k: 'dice', d: 'gold', en: 'Solid Gold dice', vi: 'Xúc xắc vàng ròng', r: 'epic', goal: G_('Win 50 games of Landlord', 'Thắng 50 ván Địa Chủ', () => wins('tycoon') >= 50) },
        { id: 'd-galaxy', k: 'dice', d: 'galaxy', en: 'Galaxy dice', vi: 'Xúc xắc thiên hà', r: 'legendary', get: 'drop', set: 'space' },
        // Sea Battle ships
        { id: 's-std', k: 'ship', en: 'Navy Grey ships', vi: 'Tàu xám hải quân', r: 'common', get: 'start' },
        { id: 's-sub', k: 'ship', s: 'sub', en: 'Submarines', vi: 'Tàu ngầm', r: 'rare', goal: G_('Sink 50 ships in Sea Battle', 'Bắn chìm 50 tàu trong Hải Chiến', () => ((st().naval || {}).sunk || 0) >= 50) },
        { id: 's-pirate', k: 'ship', s: 'pirate', en: 'Pirate Ships', vi: 'Tàu hải tặc', r: 'rare', get: 'drop', set: 'pirate' },
        { id: 's-duck', k: 'ship', s: 'duck', en: 'Rubber Ducks', vi: 'Vịt cao su', r: 'epic', get: 'drop' },
        { id: 's-armada', k: 'ship', s: 'armada', en: 'Golden Armada', vi: 'Hạm đội vàng', r: 'legendary', goal: G_('Win 100 games of Sea Battle', 'Thắng 100 ván Hải Chiến', () => wins('naval') + wins('navalnet') >= 100) },
        // win effects
        { id: 'w-std', k: 'win', en: 'Confetti', vi: 'Pháo giấy', r: 'common', get: 'start' },
        { id: 'w-coins', k: 'win', w: 'coins', en: 'Coin Shower', vi: 'Mưa xu', r: 'rare', goal: G_('Win 50 games', 'Thắng 50 ván', () => totalWins() >= 50) },
        { id: 'w-fireworks', k: 'win', w: 'fireworks', en: 'Fireworks', vi: 'Pháo hoa', r: 'epic', goal: G_('Reach level 10', 'Đạt cấp 10', () => lvlNow() >= 10) },
        { id: 'w-lanterns', k: 'win', w: 'lanterns', en: 'Lantern Rise', vi: 'Thả đèn lồng', r: 'epic', season: 'tet', set: 'tet' },
        { id: 'w-crown', k: 'win', w: 'crown', en: 'Crown Drop', vi: 'Vương miện rơi', r: 'legendary', goal: G_('Reach Diamond rank in a week', 'Đạt hạng Kim cương trong một tuần', () => wk() >= 300) },
        // set bonuses
        { id: 't-captain', k: 'title', en: 'CAPTAIN', vi: 'THUYỀN TRƯỞNG', r: 'epic', bonus: 'pirate' },
        { id: 't-star', k: 'title', en: 'STARGAZER', vi: 'NGẮM SAO', r: 'epic', bonus: 'space' },
      ];
      const SETS_ = {
        pirate: { en: 'Pirate set', vi: 'Bộ hải tặc', coins: 200 },
        space: { en: 'Space set', vi: 'Bộ vũ trụ', coins: 500 },
        tet: { en: 'Tết set', vi: 'Bộ Tết', coins: 500 },
      };
      const byId = (id) => ITEMS.find((x) => x.id === id) || (JUICE.ITEMS || []).find((x) => x.id === id);
      const md = () => { const d = new Date(); return (d.getMonth() + 1) * 100 + d.getDate(); };
      const inSeason = (s) => { const n = md(); return s === 'winter' ? (n >= 1201 || n <= 106) : s === 'tet' ? (n >= 115 && n <= 228) : false; };
      const seasonTxt = (s) => (s === 'winter' ? L('Winter chests, December only', 'Rương mùa đông, chỉ trong tháng 12') : L('Tết season only (mid-January to February)', 'Chỉ trong mùa Tết (giữa tháng 1 đến tháng 2)'));
      const setItems = (k) => ITEMS.filter((x) => x.set === k);
      const KN = { back: ['Card backs', 'Mặt sau bài'], chess: ['Chess pieces', 'Quân cờ'], cue: ['Pool cues', 'Gậy bi-a'], dice: ['Dice', 'Xúc xắc'], ship: ['Sea Battle ships', 'Tàu Hải Chiến'], win: ['Win effects', 'Hiệu ứng thắng'] };
      const KD = { back: ['The back of your cards', 'Mặt sau lá bài của bạn'], chess: ['Your chess pieces', 'Quân cờ của bạn'], cue: ['Your pool cue and its trail', 'Gậy bi-a và vệt bóng'], dice: ['Your dice (Landlord, Island Settlers)', 'Xúc xắc (Địa Chủ, Khai Hoang Đảo)'], ship: ['Your Sea Battle fleet', 'Hạm đội Hải Chiến của bạn'], win: ['Plays when you win', 'Hiện khi bạn thắng'] };

      /* ---------- saved state (in profile.rw, next to the other rewards) ---------- */
      const RW = () => JUICE.R();
      const coins = () => RW().coins || 0;
      const addCoins = (n) => { const r = RW(); r.coins = Math.max(0, (r.coins || 0) + n); };
      // small and safe to share: what this player wears
      function myCos() { const e = RW().eq, f = byId(e.frame); const o = {};
        if (f && f.fr) o.f = f.fr; const b = byId(e.back); if (b && b.b) o.b = b.b; const c = byId(e.chess); if (c && c.set_) o.c = c.set_;
        const q = byId(e.cue); if (q && q.q) o.q = q.q; const s = byId(e.ship); if (s && s.s) o.s = s.s; const w = byId(e.win); if (w && w.w) o.w = w.w; const d = byId(e.dice); if (d && d.d) o.d = d.d; return o; }
      // somebody else's looks: only names we know
      function safeCos(o) { o = o && typeof o === 'object' ? o : {}; const r = {};
        if (FRAMES[o.f]) r.f = o.f; if (BACKS[o.b]) r.b = o.b; if (SETS[o.c]) r.c = o.c; if (CUES[o.q]) r.q = o.q; if (SHIPS[o.s]) r.s = o.s; if (WINS[o.w]) r.w = o.w; if (DICE[o.d]) r.d = o.d; return r; }
      // the looks of seat i at the table on screen (you: your own; computer players: none)
      function seatCos(i) {
        const S_ = typeof NP !== 'undefined' && NP.S && NP.S.game === activeGame ? NP.S : null;
        if (!S_) return i === 0 || i === undefined ? myCos() : {};
        if (i === S_.me) return myCos();
        const s = S_.seats && S_.seats[i]; return s && !s.bot ? safeCos(s.cos) : {};
      }

      /* ---------- animated frames: any element whose style has --afr:<name> gets the frame drawn round it ---------- */
      const live = new Set();
      function hydrate(root) {
        (root || document).querySelectorAll('canvas.afr').forEach((c) => { const p = c.parentElement; if (!p || !(p.style.getPropertyValue('--afr') || '').trim()) c.remove(); });
        (root || document).querySelectorAll('[style*="--afr"]').forEach((el) => {
          const name = (el.style.getPropertyValue('--afr') || '').trim(); const F = FRAMES[name];
          let c = el.querySelector(':scope > canvas.afr');
          if (!F) { if (c) c.remove(); return; }
          if (c && c.dataset.f === name) return; if (c) c.remove();
          if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
          el.style.outline = 'none'; c = cv(S, S); c.className = 'afr'; c.dataset.f = name; c.setAttribute('aria-hidden', 'true'); el.appendChild(c);
          live.add(c); paintFrame(c, performance.now() / 1000);
        });
      }
      function paintFrame(c, t) { const F = FRAMES[c.dataset.f]; if (!F) return; const x = c.getContext('2d'); x.clearRect(0, 0, S, S); x.drawImage(F.cache, 0, 0); if (F.anim) F.anim(x, t); }
      let last = 0;
      function loop(ms) {
        requestAnimationFrame(loop);
        if (document.hidden || ms - last < 33) return; last = ms;
        live.forEach((c) => { if (!c.isConnected) { live.delete(c); return; } if (!still()) { const r = c.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) paintFrame(c, ms / 1000); } });
      }
      requestAnimationFrame(loop);
      // seats at a table: name tags show each player's frame; card backs follow each seat's choice
      function seatPaint() {
        const root = document.getElementById('game-root'); if (!root || !document.body.classList.contains('in-game')) return;
        root.querySelectorAll('[id*="-seat-"]').forEach((el) => {
          const m = /-seat-(\d+)$/.exec(el.id); if (!m) return; const cos = seatCos(+m[1]);
          const av = el.querySelector('.tg-av'); if (av) { const want = cos.f || ''; if ((av.style.getPropertyValue('--afr') || '').trim() !== want) { if (want) av.style.setProperty('--afr', want); else { av.style.removeProperty('--afr'); const c = av.querySelector('canvas.afr'); if (c) c.remove(); } } }
          if (cos.b) { el.classList.add('cb-seat'); el.classList.remove('cb-plain'); el.style.setProperty('--cb-img', `url(${backImg(cos.b)})`); }
          else { if (el.classList.contains('cb-seat')) { el.classList.remove('cb-seat'); el.style.removeProperty('--cb-img'); } el.classList.add('cb-plain'); }
        });
        hydrate(root);
      }
      // my own card back and dice everywhere on my screen
      function applyMine() {
        const c = myCos(), h = document.documentElement;
        if (c.b) { h.setAttribute('data-cb', c.b); h.style.setProperty('--cb-img', `url(${backImg(c.b)})`); } else { h.removeAttribute('data-cb'); h.style.removeProperty('--cb-img'); }
        Object.keys(DICE).forEach((d) => document.body.classList.toggle('dz-' + d, c.d === d));
      }
      let qd = 0; const mo = new MutationObserver(() => { if (qd) return; qd = requestAnimationFrame(() => { qd = 0; hydrate(); seatPaint(); }); });
      mo.observe(document.body, { childList: true, subtree: true });

      /* ---------- chess (chess.js asks for each piece) ---------- */
      function chessPiece(p, white, G) {
        let seat; if (G && G.whiteSeat !== undefined) seat = white ? G.whiteSeat : 1 - G.whiteSeat; else seat = 0;
        const set = G ? seatCos(seat).c : null; if (!set) return null;
        return `<img class="lk-pc" src="${pieceImg(set, p.toLowerCase(), white)}" alt="" draggable="false">`;
      }

      /* ---------- pool (pool.js asks for the shooter's cue and draws the trail) ---------- */
      function cue(seat) { const q = seatCos(seat).q; return q ? CUES[q] : null; }
      const hist = []; let histMoving = false;
      function poolTrail(ctx, b, moving, seat, now) {
        const cq = cue(seat); if (!b || !b.on) { hist.length = 0; return; }
        if (moving) { const lst = hist[0]; if (!lst || Math.hypot(lst[0] - b.x, lst[1] - b.y) > 4) hist.unshift([b.x, b.y]); if (hist.length > 22) hist.pop(); histMoving = true; }
        else if (histMoving) { histMoving = false; } else if (hist.length) hist.pop();
        if (!cq || cq.trail === 'none' || hist.length < 2) return;
        const t = now / 1000, n = hist.length;
        if (cq.trail === 'bolt') { const seed = Math.floor(t * 14); for (let pass = 0; pass < 2; pass++) { ctx.beginPath(); hist.forEach(([x, y], j) => { const o = (hsh(j, seed, pass) - .5) * 14; j ? ctx.lineTo(x, y + o) : ctx.moveTo(x, y); }); ctx.strokeStyle = pass ? '#FFFFFF' : '#7CC4F0'; ctx.lineWidth = pass ? 2 : 5; ctx.globalAlpha = .9; ctx.stroke(); } ctx.globalAlpha = 1; return; }
        hist.forEach(([x, y], j) => { const f = 1 - j / n; ctx.globalAlpha = f * .9;
          if (cq.trail === 'candy') { ctx.fillStyle = j % 2 ? '#F7F4EC' : '#DC2626'; ctx.fillRect(x - 4, y - 4, 8 * f + 2, 8 * f + 2); }
          else if (cq.trail === 'water') { ctx.fillStyle = j % 2 ? '#7CC4F0' : '#CFF3FF'; ctx.fillRect(x - 3 + Math.sin(t * 9 + j) * 3, y - 3 + Math.cos(t * 7 + j) * 3, 6, 6); }
          else if (cq.trail === 'fire') { ctx.fillStyle = j < 2 ? '#FFF3B0' : j < 5 ? '#FBBF24' : j < 9 ? '#F97316' : '#DC2626'; const s = 12 * f + 3; ctx.fillRect(x - s / 2 + (hsh(j, Math.floor(t * 20), 3) - .5) * 4, y - s / 2, s, s); }
          else if (cq.trail === 'stars') { ctx.fillStyle = j % 3 ? '#7CF3E3' : '#FFFFFF'; const dx = (hsh(j, 1, Math.floor(t * 8)) - .5) * 14, dy = (hsh(j, 2, Math.floor(t * 8)) - .5) * 14; ctx.fillRect(x + dx - 2, y + dy - 2, 4, 4); if (j % 4 === 0) { ctx.fillRect(x - 6, y - 1, 12, 2); ctx.fillRect(x - 1, y - 6, 2, 12); } } });
        ctx.globalAlpha = 1;
      }

      /* ---------- Sea Battle (zz_naval_fx.js asks while drawing your own ships) ---------- */
      function shipSkin() { const s = myCos().s; return s ? SHIPS[s] : null; }
      function drawShipSkin(ctx, len, t) { const f = shipSkin(); if (!f) return false; ctx.save(); ctx.scale(2, 2); f(ctx, 0, 0, len, t); ctx.restore(); return true; }

      /* ---------- win effects (core.js celebrate() asks; online the others see it too) ---------- */
      function playWin(w, who) {
        if (!WINS[w] || (navigator.webdriver && !window.__looksFx)) return false;
        if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
        const c = cv(120, 72); c.className = 'lk-win'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
        let lab = null; if (who) { lab = document.createElement('div'); lab.className = 'lk-win-who'; lab.textContent = who; document.body.appendChild(lab); }
        const x = c.getContext('2d'), t0 = performance.now();
        const step = (ms) => { const t = (ms - t0) / 1000; if (t > 3.8) { c.remove(); if (lab) lab.remove(); return; } x.clearRect(0, 0, 120, 72); c.style.opacity = t > 3.2 ? String(Math.max(0, (3.8 - t) / .6)) : '1'; WINS[w](x, t); requestAnimationFrame(step); };
        requestAnimationFrame(step); return true;
      }
      function myWin() { const w = myCos().w; if (!w) return false; const ok = playWin(w); try { if (NP.S && NP.S.online && NP.S.winfx) NP.S.winfx(); } catch (e) {} return ok; }
      function otherWin(i) { const s = typeof NP !== 'undefined' && NP.S; const cos = seatCos(i); if (!cos.w) return; playWin(cos.w, s && s.seats[i] ? L(`${s.seats[i].name} wins!`, `${s.seats[i].name} thắng!`) : ''); }

      /* ---------- item pictures (Rewards page, shop) ---------- */
      const thumbs = {};
      function thumb(it) {
        if (thumbs[it.id]) return thumbs[it.id];
        let c;
        if (it.k === 'back') { c = cv(30, 42); const x = c.getContext('2d'); if (it.b) BACKS[it.b](x); else { R_(x, 0, 0, 30, 42, INK); R_(x, 1, 1, 28, 40, '#F7F4EC'); for (let y = 2; y < 40; y++) for (let k = 2; k < 28; k++) P(x, k, y, (k + y) % 12 < 6 ? '#2B4F75' : '#1F4263'); } }
        else if (it.k === 'chess') { c = cv(30, 18); const x = c.getContext('2d'); const set = it.set_; R_(x, 0, 0, 30, 18, '#16304D'); if (!set) { x.fillStyle = '#F7F4EC'; x.font = '12px serif'; x.fillText('♞♛', 2, 14); } }
        else if (it.k === 'cue') { c = cv(48, 9); const x = c.getContext('2d'); R_(x, 0, 0, 48, 9, '#0E7A4F'); const q = CUES[it.q || 'maple']; R_(x, 0, 2, 48, 5, INK); for (let k = 0; k < 14; k++) R_(x, k * 2, 3, 2, 3, q.seg(k, 0)); R_(x, 28, 3, 18, 2, q.shaft); R_(x, 46, 3, 1, 2, '#5BA8D6'); }
        else if (it.k === 'dice') { c = cv(16, 16); const x = c.getContext('2d'); const pal = { ruby: ['#DC2626', '#F7F4EC'], ocean: ['#0E7490', '#F7F4EC'], tet: ['#C0392B', '#F5B041'], gold: ['#F5B041', '#5A3818'], galaxy: ['#0F1B3D', '#FFFFFF'] }[it.d] || ['#F7F4EC', INK];
          R_(x, 0, 0, 16, 16, INK); R_(x, 1, 1, 14, 14, pal[0]); [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]].forEach(([a, b]) => R_(x, a - 1, b - 1, 2, 2, pal[1])); }
        else if (it.k === 'ship') { c = cv(36, 16); const x = c.getContext('2d'); R_(x, 0, 0, 36, 16, '#154A73'); if (it.s) SHIPS[it.s](x, 2, 6, 4, 0); else hull(x, 2, 6, 4, '#94A3B8', '#64748B', '#475569'); }
        else if (it.k === 'win') { c = cv(60, 36); const x = c.getContext('2d'); R_(x, 0, 0, 60, 36, '#0A1726'); x.save(); x.scale(.5, .5); if (it.w) WINS[it.w](x, 1.6); else for (let i = 0; i < 40; i++) R_(x, hsh(i, 1) * 120, hsh(i, 2) * 72, 2, 1, COLS[i % 6]); x.restore(); }
        if (!c) return ''; thumbs[it.id] = c.toDataURL(); return thumbs[it.id];
      }
      function art(it) {
        if (it.k === 'frame') return `<span class="lk-afr" style="--afr:${it.fr}">${esc(profile.avatar || '🦊')}</span>`;
        if (it.k === 'chess') return it.set_ ? `<span class="lk-chess"><img src="${pieceImg(it.set_, 'k', true)}" alt=""><img src="${pieceImg(it.set_, 'n', true)}" alt=""><img src="${pieceImg(it.set_, 'q', false)}" alt=""></span>` : '<span class="lk-chess std">♔♞♛</span>';
        return `<img class="lk-th lk-th-${it.k}" src="${thumb(it)}" alt="">`;
      }
      const howTo = (it) => {
        if (it.get === 'start') return L('Everyone has this one', 'Ai cũng có');
        if (it.goal) return vi() ? it.goal[1] : it.goal[0];
        if (it.season) return seasonTxt(it.season);
        if (it.bonus) return L(`Bonus for collecting the whole ${SETS_[it.bonus].en}`, `Thưởng khi sưu tập đủ ${SETS_[it.bonus].vi}`) + (it.get === 'drop' ? L(' (or a rare chest find)', ' (hoặc hiếm khi có trong rương)') : '');
        return L('Chests and the daily shop', 'Rương và cửa hàng mỗi ngày');
      };

      /* ---------- join the Rewards collection (zz_juice.js) ---------- */
      ITEMS.forEach((it) => {
        it.art = art; it.how = () => howTo(it);
        it.x = !(it.get === 'drop' || (it.season && inSeason(it.season)));  // x = never from chests
        if (it.get === 'start') it.start = 1;
        JUICE.ITEMS.push(it);
      });
      (JUICE.KINDS || []).push(...Object.keys(KN).map((k) => [k, () => L(KN[k][0], KN[k][1])]));
      if (JUICE.KIND) Object.keys(KD).forEach((k) => { JUICE.KIND[k] = KD[k]; });

      /* ---------- goals and sets: checked after every game ---------- */
      function checkGoals() {
        const r = RW(), got = [];
        ITEMS.forEach((it) => { if (it.goal && !r.own.includes(it.id)) { let ok = false; try { ok = it.goal[2](); } catch (e) {} if (ok) { r.own.push(it.id); r.fresh.push(it.id); got.push(it); } } });
        Object.keys(SETS_).forEach((k) => { const need = setItems(k); if (!need.length || !need.every((x) => r.own.includes(x.id))) return;
          r.sets = r.sets || []; if (r.sets.includes(k)) return; r.sets.push(k); addCoins(SETS_[k].coins);
          ITEMS.filter((x) => x.bonus === k).forEach((b) => { if (!r.own.includes(b.id)) { r.own.push(b.id); r.fresh.push(b.id); got.push(b); } });
          setTimeout(() => showToast(L(`🎉 ${SETS_[k].en} complete! +${SETS_[k].coins} coins`, `🎉 Đủ ${SETS_[k].vi}! +${SETS_[k].coins} xu`), 'success'), 1200); });
        got.forEach((it, n) => setTimeout(() => showToast(L(`🎁 New: ${it.en}`, `🎁 Mới: ${it.vi}`) + ' · ' + L('see Rewards', 'xem Phần thưởng'), 'success'), 1800 + n * 1600));
        return got;
      }

      /* ---------- coins for every finished game ---------- */
      const origRecord = recordMatch;
      recordMatch = function (game, result, eloDelta, d) {
        const out = origRecord.apply(this, arguments);
        try {
          if (!(typeof NP !== 'undefined' && NP.catchup) && game !== 'random') {
            const J = JUICE.JR, chest = J && Date.now() - J.at < 2000 && J.chest && J.chest.it ? 25 : 0;
            const n = (result === 'win' ? 12 : 5) + chest; addCoins(n);
            if (J && Date.now() - J.at < 2000) J.lines.push(['coin', chest ? L('Coins (with the chest)', 'Xu (kèm rương)') : L('Coins', 'Xu'), n]);
            checkGoals(); try { saveProfileToStorage(); } catch (e) {}
          }
        } catch (e) { console.warn('looks', e); }
        return out;
      };
      window.recordMatch = recordMatch;

      /* ---------- today's shop: 4 items, the same for everyone on a day ---------- */
      const PRICE = { common: 120, rare: 300, epic: 700, legendary: 1500 };
      function shopToday() {
        const d = new Date(), n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
        const pool = JUICE.ITEMS.filter((it) => !it.x && !it.start && !it.goal);
        const pick = [], seen = new Set(); let k = 0;
        while (pick.length < 4 && k < 200 && pool.length) { const it = pool[Math.abs(Math.imul(n * 7919 + k * 104729, 2654435761)) % pool.length]; k++; if (!seen.has(it.id)) { seen.add(it.id); pick.push(it); } }
        return pick;
      }
      function shopHTML() {
        const r = RW(), list = shopToday();
        const left = 864e5 - (Date.now() - new Date().setHours(0, 0, 0, 0)), h = Math.floor(left / 36e5);
        return `<div class="lk-shop"><div class="lk-shop-h"><span>${L("TODAY'S SHOP", 'CỬA HÀNG HÔM NAY')}</span><small>${L(`New items in ${h} h`, `Đổi món sau ${h} giờ`)}</small><b class="lk-coins">🪙 ${coins()}</b></div>
          <div class="lk-shop-g">${list.map((it) => { const own = r.own.includes(it.id), p = PRICE[it.r] || 300, can = coins() >= p;
            return `<div class="lk-si ${it.r}"><span class="jr-pic">${art(it)}</span><b>${esc(vi() ? it.vi : it.en)}</b><span class="lk-rar ${it.r}">${esc(rarName(it.r))}</span>${own ? `<span class="lk-own">${L('OWNED', 'ĐÃ CÓ')}</span>` : `<button class="btn-game ${can ? 'btn-amber' : 'btn-graphite'} lk-buy" data-buy="${it.id}" ${can ? '' : 'aria-disabled="true"'}>🪙 ${p}</button>`}</div>`; }).join('')}</div>
          <div class="lk-sets">${Object.keys(SETS_).map((k) => { const need = setItems(k), have = need.filter((x) => r.own.includes(x.id)).length, done = (r.sets || []).includes(k), bon = ITEMS.filter((x) => x.bonus === k).map((x) => vi() ? x.vi : x.en).join(', ');
            return `<div class="lk-set ${done ? 'done' : ''}"><b>★ ${esc(vi() ? SETS_[k].vi : SETS_[k].en)}</b><span>${have} / ${need.length}</span><i><em style="width:${(have / need.length) * 100}%"></em></i><small>${L('Bonus', 'Thưởng')}: ${esc(bon)} + 🪙 ${SETS_[k].coins}${k === 'tet' && !inSeason('tet') ? ' · ' + L('Tết season only', 'Chỉ mùa Tết') : ''}</small></div>`; }).join('')}</div>
          <p class="lk-note">${L('Coins come from every game you finish (more for a win) and from chests. Everything is only for looks.', 'Xu có từ mỗi ván chơi xong (thắng được nhiều hơn) và từ rương. Mọi món chỉ để trang trí.')}</p></div>`;
      }
      const rarName = (r) => ({ common: L('COMMON', 'THƯỜNG'), rare: L('RARE', 'HIẾM'), epic: L('EPIC', 'SIÊU HIẾM'), legendary: L('LEGENDARY', 'HUYỀN THOẠI') })[r] || r;
      function bindShop(el, again) {
        el.querySelectorAll('[data-buy]').forEach((b) => { b.onclick = () => {
          const it = byId(b.dataset.buy), p = PRICE[it.r] || 300, r = RW(); if (!it || r.own.includes(it.id)) return;
          if (coins() < p) { showToast(L(`You need ${p - coins()} more coins. Play a few games!`, `Bạn cần thêm ${p - coins()} xu. Chơi thêm vài ván nhé!`), 'info'); return; }
          addCoins(-p); r.own.push(it.id); r.eq[it.k] = it.id; try { SFX.play('coin'); } catch (e) {} checkGoals(); try { saveProfileToStorage(); } catch (e) {}
          showToast(L(`Bought: ${it.en}. You're wearing it now.`, `Đã mua: ${it.vi}. Bạn đang dùng nó.`), 'success'); refresh(); again();
        }; });
      }

      function refresh() { applyMine(); hydrate(); seatPaint(); }
      document.addEventListener('ps-online', refresh);
      setTimeout(() => { checkGoals(); refresh(); }, 300);

      window.LOOKS = { myCos, safeCos, seatCos, chessPiece, cue, poolTrail, drawShipSkin, myWin, otherWin, playWin, shopHTML, bindShop, refresh, hydrate, coins, addCoins, checkGoals, FRAMES, ITEMS, inSeason, _backImg: backImg, frameOk: (n) => !!FRAMES[n], _shop: shopToday };
    })();
