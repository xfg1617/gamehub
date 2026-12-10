    /* =========================================================================
       SCENES (Dec 8 2026, Inna: "do these immersive changes to all games", sample = prototypes/round17/immersive.html)
       A real place behind every game: a low-resolution pixel canvas (#sc-bg) drawn behind the page, lit by lamps
       (a light map multiplied over it), with small living details, a few things in front at the very edges
       (#sc-fg, computers only, they shift a little with the mouse), quiet background sound through the sound-effects
       volume, and reactions to big moments (fun moments, "what happened" notices, wins).
       The game itself is never touched: it sits on top, so rules, buttons, physics and online play are unchanged.
       The scenery is a little darker and softer than the game, so pieces stand out.
       Off under navigator.webdriver (one still frame, no sound) unless window.__scenesFx; reduce motion = still frame.
       ========================================================================= */
    (() => {
      const SCENE_OF = {
        poker: 'room', blackjack: 'room', kittens: 'room', colorclash: 'room', fibber: 'room', thirteen: 'room', dominoes: 'room',
        chess: 'park', checkers: 'park', caro: 'park', tictactoe: 'park', c4: 'park', hedge: 'park',
        pool: 'hall', isles: 'sea', navalnet: 'quiet', naval: 'quiet', tunnel: 'mine', werewolf: 'village', guild: 'castle',
        manor: 'mansion', tycoon: 'city', trivia: 'stage', funny: 'stage', impostor: 'stage', doodle: 'studio',
        wordconnect: 'library', wordduel: 'library',
        bowling: 'quiet', bumpoff: 'quiet',                    // their own worlds: background sound only
      };
      const TEST = () => !!navigator.webdriver && !window.__scenesFx;
      const STILL = () => TEST() || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      const PHONE = () => innerWidth < 1024;

      let bg = null, fg = null, g = null, f = null, lm = null, lg = null, cache = null, cg = null;
      let W = 320, H = 180, cur = null, curKey = '', curVar = '', raf = 0, last = 0, t0 = 0, flash = 0, flashC = '255,240,210';
      let PX = 0, PY = 0, TX = 0, TY = 0;
      const S = {};                                   // scene definitions
      const ST = {};                                  // per-scene moving things (rebuilt on resize)

      // ---------- drawing helpers (all in the low-resolution grid) ----------
      const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
      const disc = (cx, cy, r, c) => { g.fillStyle = c; r = Math.round(r); for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y) + .5); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } };
      const ell = (cx, cy, rx, ry, c) => { g.fillStyle = c; ry = Math.max(1, Math.round(ry)); for (let y = -ry; y <= ry; y++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))) + .5); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } };
      const tri = (x, y, w, h, c) => { for (let i = 0; i < h; i++) { const k = (i + 1) / h; R(x + w / 2 - w * k / 2, y + i, w * k, 1, c); } };   // a pointy tree / roof
      function seeded(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
      const lerp = (a, b, k) => a + (b - a) * k;
      const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
      const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
      const chance = (p) => Math.random() < p;
      function vgrad(y0, y1, c0, c1, x0 = 0, w = W) { for (let y = y0; y < y1; y++) R(x0, y, w, 1, mix(c0, c1, (y - y0) / Math.max(1, y1 - y0 - 1))); }
      function planks(y0, y1, c, dark, step) { R(0, y0, W, y1 - y0, c); for (let y = y0; y < y1; y += step) { R(0, y, W, 1, dark); for (let x = (y * 7) % 37; x < W; x += 53) R(x, y, 1, step, dark); } }
      function shelf(x, y, w, rnd) {                  // a shelf of books or bottles
        R(x, y, w, 3, '#5d3a22'); R(x, y + 3, w, 1, '#1a0f09');
        for (let bx = x + 2; bx < x + w - 4;) { const bw = 3 + (rnd() * 3 | 0), bh = 9 + (rnd() * 8 | 0); R(bx, y - bh, bw, bh, ['#7a2a2a', '#2a4a6a', '#3a6a3a', '#8a6a2a', '#5a3a6a', '#6a3a1a'][rnd() * 6 | 0]); R(bx, y - bh + 2, bw, 1, '#00000044'); bx += bw + (rnd() < .2 ? 2 : 0); }
      }
      function windowFrame(x, y, w, h, frame) { R(x - 2, y - 2, w + 4, h + 4, frame); R(x + w / 2 - 1, y, 2, h, frame); R(x, y + h / 2 - 1, w, 2, frame); }
      function addLight(x, y, r, c, a) {             // onto the light map
        const gr = lg.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
        lg.fillStyle = gr; lg.fillRect(x - r, y - r, r * 2, r * 2);
      }
      function cone(x, y, x2, y2, w, c, a) {         // a beam of light (spotlights, lighthouse)
        const gr = lg.createLinearGradient(x, y, x2, y2); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
        const ang = Math.atan2(y2 - y, x2 - x) + Math.PI / 2, dx = Math.cos(ang) * w, dy = Math.sin(ang) * w;
        lg.fillStyle = gr; lg.beginPath(); lg.moveTo(x, y); lg.lineTo(x2 + dx, y2 + dy); lg.lineTo(x2 - dx, y2 - dy); lg.closePath(); lg.fill();
      }
      function motes(key, n, box) {                  // dust / haze / snow helper
        if (!ST[key]) { const r = seeded(n * 7 + 3); ST[key] = Array.from({ length: n }, () => ({ x: r(), y: r(), s: .3 + r() * .7, p: r() * 9 })); }
        return ST[key].map((m) => [box[0] + m.x * box[2], box[1] + m.y * box[3], m]);
      }

      // =====================================================================
      // CARD ROOM: Poker, Blackjack, Uno, Kaboom Cats, Bullshit, Thirteen, Dominoes. The look follows the table design.
      // =====================================================================
      const ROOM = {
        classic: { wall: '#2a1a12', wall2: '#21140d', trim: '#4a2e1c', floor: '#3a1418', floor2: '#441a1d', shade: '#16452c', amb: '70,62,78', lamp: '255,226,170' },
        harbor: { wall: '#17283a', wall2: '#112030', trim: '#3a2a1a', floor: '#2a2018', floor2: '#221a12', shade: '#2a3a4a', amb: '54,66,96', lamp: '255,214,150' },
        royal: { wall: '#3a0e18', wall2: '#300b14', trim: '#8a6a2a', floor: '#22080e', floor2: '#2c0c14', shade: '#6a1a24', amb: '80,50,60', lamp: '255,220,160' },
        saloon: { wall: '#4a2e18', wall2: '#3e2614', trim: '#2a180c', floor: '#3a2412', floor2: '#2e1c0e', shade: '#3a2a1a', amb: '84,64,52', lamp: '255,206,140' },
        arcade: { wall: '#0d1828', wall2: '#0a1320', trim: '#1d3354', floor: '#101c2c', floor2: '#0b1522', shade: '#1d3354', amb: '50,60,92', lamp: '220,232,255' },
        lagoon: { wall: '#8a6a3a', wall2: '#7a5c30', trim: '#5a3e20', floor: '#c8a870', floor2: '#b89860', shade: '#2a6a5a', amb: '170,160,150', lamp: '255,236,200' },
      };
      // the card table itself is part of the room picture (like the sample): a round, lamp-lit table under the seats
      const TBL = { poker: ['#pk-table > .ring4', .19, .09, .21], kittens: ['#kk-opp', .14, .04, 0], colorclash: ['#cc-opp', .14, .04, 0],
        fibber: ['#fb-opp', .14, .04, 0], thirteen: ['#th-opp', .14, .04, 0], dominoes: ['#gs-body .felt', .02, .01, .02], blackjack: ['#gs-body .felt', .02, .01, .02] };
      function tableBox() {
        if (PHONE()) return null; const d = TBL[document.body.dataset.game]; if (!d) return null;
        const el = document.querySelector(d[0]); if (!el) return null; const r = el.getBoundingClientRect(); if (r.width < 50) return null;
        const k = W / innerWidth, x0 = r.left + r.width * d[2], x1 = r.right - r.width * d[2], y0 = r.top + r.height * d[1], y1 = r.bottom - r.height * d[3];
        return { cx: (x0 + x1) / 2 * k, cy: (y0 + y1) / 2 * k, rx: (x1 - x0) / 2 * k, ry: (y1 - y0) / 2 * k };
      }
      function focusBox(sel) {                         // where a game's board is, in scene pixels (computers + phones)
        const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); if (r.width < 50) return null;
        const k = W / innerWidth; return { cx: (r.left + r.right) / 2 * k, cy: (r.top + r.bottom) / 2 * k, rx: r.width / 2 * k, ry: r.height / 2 * k, top: r.top * k };
      }
      function poolOf(b, c, a, s = 1.05) { if (!b) return; lg.save(); lg.translate(b.cx, b.cy); lg.scale(1, b.ry / b.rx); addLight(0, 0, b.rx * s, c, a); lg.restore(); }
      function cssVar(n, d) { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : d; }
      function drawTable(t) {
        const b = tableBox(); ST.tb = b; if (!b) return;
        const felt = cssVar('--tb-feltc', '#1d7550'), rim = cssVar('--tb-rimc', '#6e4220');
        ell(b.cx, b.cy + b.ry * .12 + 3, b.rx + 4, b.ry + 4, '#0a0406');                          // shadow on the floor
        ell(b.cx, b.cy, b.rx, b.ry, mix(rim, '#000000', .35));                                     // rail underside
        ell(b.cx, b.cy - 1, b.rx - 1, b.ry - 1, rim);                                             // wooden rail
        ell(b.cx, b.cy - 2, b.rx - 2, b.ry - 2, mix(rim, '#ffffff', .12));                        // its top edge
        ell(b.cx, b.cy, b.rx - 6, b.ry - 6, mix(felt, '#000000', .3));                             // cloth edge
        ell(b.cx, b.cy + 1, b.rx - 7, b.ry - 7, felt);                                             // cloth
        for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; R(b.cx + Math.cos(a) * (b.rx - 3.5), b.cy + Math.sin(a) * (b.ry - 3.5), 1, 1, '#e8c56a'); }   // brass studs
      }
      S.room = {
        variant: () => (window.TABLES && TABLES.current) || 'classic',
        bg(v) {
          const P = ROOM[v] || ROOM.classic, rnd = seeded(11), fy = Math.round(H * .6);
          R(0, 0, W, fy, P.wall);
          if (v === 'royal') { for (let y = 4; y < fy - 20; y += 12) for (let x = (y / 12 & 1) * 8; x < W; x += 16) { R(x + 6, y, 4, 2, P.wall2); R(x + 7, y - 2, 2, 6, P.wall2); } }
          else if (v === 'arcade') { for (let y = 0; y < fy; y += 10) R(0, y, W, 1, P.wall2); for (let x = 0; x < W; x += 10) R(x, 0, 1, fy, P.wall2); }
          else if (v === 'lagoon') { for (let x = 0; x < W; x += 6) { R(x, 0, 5, fy, P.wall); R(x + 5, 0, 1, fy, P.wall2); for (let y = 10; y < fy; y += 24) R(x, y, 5, 1, P.trim); } }
          else { for (let x = 0; x < W; x += 16) { R(x, 0, 1, fy, P.wall2); R(x + 8, 0, 1, fy, mix(P.wall, '#000000', -.1)); } }
          R(0, fy - 26, W, 3, P.trim); R(0, fy - 2, W, 2, '#0a0604');
          // floor
          if (v === 'arcade') { for (let y = fy; y < H; y += 8) for (let x = ((y - fy) / 8 & 1) * 8; x < W; x += 16) { R(x, y, 8, 8, P.floor2); R(x + 8, y, 8, 8, P.floor); } }
          else if (v === 'saloon' || v === 'harbor' || v === 'lagoon') planks(fy, H, P.floor, P.floor2, 7);
          else { R(0, fy, W, H - fy, P.floor); for (let y = fy + 3; y < H; y += 6) for (let x = ((y / 6) & 1) * 6; x < W; x += 12) R(x, y, 2, 2, P.floor2); }
          // left side: shelves / window / cabinets; right side: picture + clock / curtains
          const L = W * .03, Rr = W * .97;
          if (v === 'harbor') {
            disc(W * .12, H * .26, 16, '#3a2a1a'); disc(W * .12, H * .26, 13, '#0a1830'); R(W * .12 - 13, H * .3, 26, 9, '#123a5a'); disc(W * .12, H * .26, 13, '#00000000');
            R(Rr - 60, 20, 2, fy - 40, '#6a5030'); for (let i = 0; i < 6; i++) R(Rr - 66 + i * 2, 24 + i * 9, 14, 2, '#a08050');
            for (let i = 0; i < 4; i++) R(Rr - 30, 30 + i * 14, 18, 10, i % 2 ? '#3a5a7a' : '#5a3a2a');
          } else if (v === 'royal') {
            for (const side of [0, 1]) { const x0 = side ? W - W * .1 : 0; for (let x = 0; x < W * .1; x += 4) R(x0 + x, 0, 3, fy + 8, (x / 4) % 2 ? '#6a0e1c' : '#7e1424'); R(x0, 0, W * .1, 6, '#8a6a2a'); R(x0 + (side ? 0 : W * .1 - 6), fy * .45, 6, 3, '#d8b04a'); }
            R(W * .2, 24, 34, 44, '#8a6a2a'); R(W * .2 + 3, 27, 28, 38, '#2a1a3a'); disc(W * .2 + 17, 42, 6, '#c8a880'); R(W * .2 + 11, 48, 12, 14, '#5a1a2a');
            R(W * .78, 24, 34, 44, '#8a6a2a'); R(W * .78 + 3, 27, 28, 38, '#1a3a2a'); disc(W * .78 + 17, 42, 6, '#c8a880'); R(W * .78 + 11, 48, 12, 14, '#2a3a5a');
          } else if (v === 'arcade') {
            for (const x of [W * .04, W * .13, W * .82, W * .91]) { R(x, fy - 64, 26, 64, '#1a2a44'); R(x + 2, fy - 62, 22, 8, '#2a3a5a'); R(x + 3, fy - 50, 20, 18, '#050a12'); R(x + 4, fy - 28, 18, 6, '#22324e'); R(x + 7, fy - 27, 3, 3, '#c8283c'); R(x + 14, fy - 27, 3, 3, '#F5B041'); }
          } else if (v === 'lagoon') {
            R(W * .06, 20, W * .2, H * .3, '#5a3e20'); vgrad(22, 18 + H * .3 | 0, '#f0a060', '#f8d890', W * .06 + 2, W * .2 - 4); R(W * .06 + 2, 22 + H * .18, W * .2 - 4, H * .1, '#2a8a9a');
            R(W * .74, 20, W * .2, H * .3, '#5a3e20'); R(W * .74 + 2, 22, W * .2 - 4, H * .3 - 4, '#f2b878'); R(W * .74 + 2, 22 + H * .18, W * .2 - 4, H * .12 - 4, '#2a8a9a');
          } else if (v === 'saloon') {
            for (const [x, w] of [[W * .08, 22], [W * .2, 20], [W * .8, 22]]) { R(x, 30, w, 28, '#e8d8a8'); R(x + 3, 33, w - 6, 4, '#5a3a1a'); R(x + 5, 40, w - 10, 10, '#a08a60'); R(x + 3, 52, w - 6, 2, '#5a3a1a'); }
            disc(W * .92, 30, 7, '#8a8a90'); disc(W * .92, 30, 5, P.wall);
          } else {
            for (const sy of [H * .26, H * .43]) {      // shelves of bottles (like the sample)
              R(L, sy, W * .18, 3, '#5d3a22'); R(L, sy + 3, W * .18, 1, '#1a0f09');
              for (let bx = L + 3; bx < L + W * .18 - 6; bx += 6 + (rnd() * 4 | 0)) { const bh = 8 + (rnd() * 7 | 0), c = ['#6a3a1a', '#2a5a3a', '#7a2a2a', '#3a4a6a', '#8a6a2a'][rnd() * 5 | 0];
                R(bx, sy - bh, 5, bh, c); R(bx + 1, sy - bh - 4, 3, 4, c); R(bx + 1, sy - bh + 2, 1, bh - 4, '#ffffff22'); }
            }
            for (const x of [W * .23, W * .62]) { R(x - 3, H * .2, 7, 9, '#7a5a2a'); R(x - 2, H * .2 - 6, 5, 6, '#f3d08a'); }   // wall lamps
            R(W * .76, 22, 50, 34, '#6b4a22'); R(W * .76 + 3, 25, 44, 28, '#1b3a4a'); R(W * .76 + 3, 42, 44, 11, '#24503a'); disc(W * .76 + 34, 33, 4, '#e8c56a');
          }
          // a plant / barrel in the corners
          if (v === 'saloon' || v === 'harbor') for (const x of [W * .02, W * .9]) { R(x, H - 30, 22, 28, '#5a3818'); R(x, H - 24, 22, 2, '#2a2a2a'); R(x, H - 10, 22, 2, '#2a2a2a'); }
        },
        frame(t, v) {
          const P = ROOM[v] || ROOM.classic;
          // the lamp over the table, swaying a little
          const sw = Math.sin(t * .6) * 3, lx = W / 2 + sw;
          if (v === 'royal') { R(W / 2, 0, 1, 8, '#8a6a2a'); R(lx - 18, 8, 36, 3, '#d8b04a'); for (let i = 0; i < 7; i++) { R(lx - 16 + i * 5, 5, 2, 4, '#f7f4ec'); R(lx - 16 + i * 5, 3 + Math.sin(t * 9 + i) * .5, 2, 2, '#ffd27a'); } }
          else { for (let y = 0; y < 2; y++) R(W / 2 + sw * y / 2, y, 1, 1, '#111'); for (let i = 0; i < 5; i++) R(lx - 4 - i * 2, 1 + i, 8 + i * 4, 1, i < 2 ? mix(P.shade, '#ffffff', .15) : P.shade); R(lx - 14, 6, 28, 1, '#c49a3a'); }
          ST.lx = lx;
          if (v === 'harbor') {                       // the lighthouse blinking in the porthole + sea moving
            const x = W * .12, y = H * .26; for (let i = 0; i < 26; i++) R(x - 13 + i, y + 5 + Math.sin(t * 2 + i * .5), 1, 1, '#2a5a7a');
            R(x + 6, y - 4, 2, 8, '#d8d8d8'); if ((t % 4) < 2) R(x + 6, y - 6, 2, 2, '#fff4c8');
          }
          if (v === 'arcade') for (const [i, x] of [W * .04, W * .13, W * .82, W * .91].entries()) { const k = Math.floor(t * 2 + i) % 4; R(x + 4 + (k * 4), H * .6 - 46, 4, 4, ['#2DD4BF', '#F5B041', '#FB7185', '#34D399'][k]); R(x + 5, H * .6 - 38 + (Math.floor(t * 3 + i) % 3) * 2, 12, 1, '#9DB4CC'); }
          if (v === 'lagoon') { const sx = Math.sin(t * .7) * 2; for (const x0 of [W * .06, W * .74]) { R(x0 + 10 + sx, 30, 2, 22, '#5a3a1a'); for (let i = 0; i < 4; i++) R(x0 + 4 + i * 4 + sx * 1.5, 28 - (i % 2) * 2, 6, 2, '#2a6a3a'); } }
          drawTable(t);
          if (v === 'classic') { const cx = W * .66, cy = H * .2; disc(cx, cy, 8, '#6b4a22'); disc(cx, cy, 6, '#efe6d0'); const a = t * .2; for (let i = 1; i < 6; i++) R(cx + Math.sin(a) * i, cy - Math.cos(a) * i, 1, 1, '#222'); }
          const dh = ST.tb ? Math.max(H * .12, ST.tb.cy - ST.tb.ry - H * .08) : H * .5;
          for (const [x, y, m] of motes('roomdust', PHONE() ? 10 : 24, [W * .3, H * .08, W * .4, H * .5])) { const yy = H * .08 + ((y - H * .08 - t * m.s * 4) % dh + dh) % dh; R(x + Math.sin(t * .5 + m.p) * 5, yy, 1, 1, '#c8bca8'); }
        },
        lights(t, v) {
          const P = ROOM[v] || ROOM.classic;
          addLight(ST.lx || W / 2, H * .5, W * .6, P.lamp, .95);
          if (ST.tb) { const b = ST.tb; lg.save(); lg.translate(b.cx, b.cy); lg.scale(1, b.ry / b.rx); addLight(0, 0, b.rx * 1.05, P.lamp, 1); lg.restore(); }   // the lamp's pool of light on the table
          addLight(ST.lx || W / 2, 7, 24, P.lamp, .8);
          if (v !== 'lagoon') { addLight(W * .1, H * .25, 40, P.lamp, .35 + Math.sin(t * 8) * .02); addLight(W * .9, H * .25, 40, P.lamp, .35 + Math.sin(t * 7 + 1) * .02); }
          if (v === 'classic') for (const [i, x] of [W * .23, W * .62].entries()) addLight(x, H * .18, 34, '255,190,115', .6 + Math.sin(t * (8 + i) + i) * .04);
          if (v === 'harbor' && (t % 4) < 2) addLight(W * .12 + 7, H * .26 - 5, 12, '255,244,200', .9);
          if (v === 'arcade') for (const x of [W * .04, W * .13, W * .82, W * .91]) addLight(x + 13, H * .6 - 40, 24, '120,200,255', .45);
        },
        amb: (v) => (ROOM[v] || ROOM.classic).amb,
        fg(t, v) {                                   // chair backs in the bottom corners
          const ox = PX * -6, oy = PY * -4, c1 = v === 'lagoon' ? '#4a3018' : '#140806', c2 = v === 'lagoon' ? '#6a4a28' : '#2a120c';
          for (const cx of [W * .04, W * .96]) { const x = cx + ox, y = H - 22 + oy; ellF(x, y + 30, 34, 30, c1); ellF(x, y + 30, 31, 27, c2);
            F(x - 26, y + 2, 52, 3, v === 'lagoon' ? '#7a5a30' : '#3a1a10'); for (let i = 0; i < 5; i++) F(x - 22 + i * 11, y + 7, 2, 24, c1); }
          if (v !== 'arcade' && document.body.dataset.game === 'poker') { const gx = W * .2 + ox * 1.4, gy = H - 20 + oy, sl = Math.sin(t * 1.3) * .6;   // a drink on the edge of the frame, gently sloshing
            F(gx, gy, 9, 20, '#c8d8e066'); F(gx + 1, gy + 7 + sl, 7, 13 - sl, v === 'lagoon' ? '#e8803a' : '#b0702a'); F(gx + 1, gy + 1, 1, 18, '#ffffff55'); }
        },
        sound(v) {
          const b = [bed('brown', 'lowpass', 280, .5, .35)];
          if (v === 'harbor' || v === 'lagoon') b.push(bed('brown', 'lowpass', 520, .5, .5, [.12, .8]));
          else b.push(bed('white', 'bandpass', 420, 1.2, .035, [.23, .6]));
          return b;
        },
        tick(v) {
          if (chance(.06)) { const n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) blip(2600 + Math.random() * 900, 2200, .04, .03, 'triangle', i * .07); }
          if (v === 'classic' && chance(.25)) burst(.02, 3000, .02, 'highpass', 1);
          if (v === 'lagoon' && chance(.03)) { const b = 1700; blip(b, b * 1.3, .12, .025, 'sawtooth'); }
          if (v === 'arcade' && chance(.05)) blip(660 + Math.random() * 660, 990, .08, .015, 'square');
        },
        react(kind) { flash = kind === 'win' ? 1 : .6; if (kind !== 'note') crowd(); },
      };

      // =====================================================================
      // PARK: Chess, Checkers, Caro, Tic-Tac-Toe, Four-in-a-Row, Wall Maze
      // =====================================================================
      const PARK_V = { chess: 'autumn', checkers: 'autumn', hedge: 'garden' };
      S.park = {
        variant: (id) => PARK_V[id] || 'spring',
        bg(v) {
          const hy = Math.round(H * .34), rnd = seeded(5);
          vgrad(0, hy, '#5c9ad8', '#b8dcf0');
          for (let x = 0; x < W; x++) { const h = hy - 10 + Math.sin(x * .03) * 4 + Math.sin(x * .07) * 2; R(x, h, 1, hy - h + 2, '#6a9a8a'); }
          const leaf = v === 'autumn' ? ['#c8642a', '#e0a040', '#a8482a'] : ['#3a7a3a', '#4a8a44', '#2e6a34'];
          for (let i = 0; i < W / 9; i++) { const x = i * 9 + rnd() * 6, s = 6 + rnd() * 6; disc(x, hy - 2, s, leaf[i % 3]); disc(x - 3, hy - s * .6, s * .7, mix(leaf[(i + 1) % 3], '#ffffff', .1)); }
          vgrad(hy, H, v === 'autumn' ? '#7a9a4a' : '#5a9a4a', v === 'autumn' ? '#5a7a34' : '#3e7a36');
          for (let y = hy + 2; y < H; y += 3) for (let x = (y * 5) % 9; x < W; x += 9) R(x, y, 1, 2, v === 'autumn' ? '#6a8a3e' : '#4a8a40');
          // a gravel path, benches, a lamp post
          for (let y = hy + 4; y < H; y++) { const k = (y - hy) / (H - hy), w = 8 + k * W * .16; R(W * .5 - w, y, w * 2, 1, '#c8b48a'); }
          for (let i = 0; i < 160; i++) { const y = hy + 4 + rnd() * (H - hy - 4), k = (y - hy) / (H - hy), w = 8 + k * W * .16; R(W * .5 + (rnd() * 2 - 1) * w, y, 1, 1, '#a8946a'); }
          for (const [x, y] of [[W * .1, H * .62], [W * .84, H * .58]]) { R(x, y, 30, 3, '#7a4a24'); R(x, y - 7, 30, 3, '#7a4a24'); R(x + 2, y + 3, 2, 6, '#2a2a2a'); R(x + 26, y + 3, 2, 6, '#2a2a2a'); }
          R(W * .3, H * .2, 2, H * .3, '#2a2a30'); R(W * .3 - 3, H * .2 - 4, 8, 5, '#2a2a30'); R(W * .3 - 2, H * .2 - 3, 6, 3, '#e8d8a0');
          if (v === 'garden') for (const x of [0, W * .82]) { R(x, H * .42, W * .18, H * .2, '#2e6a34'); for (let i = 0; i < 30; i++) R(x + rnd() * W * .18, H * .42 + rnd() * H * .2, 2, 2, '#3a7a3a'); for (let i = 0; i < 12; i++) R(x + rnd() * W * .18, H * .42 + rnd() * 4, 2, 2, ['#FB7185', '#F5B041', '#f7f4ec'][i % 3]); }
          // the big tree on the left
          R(W * .05, H * .1, 8, H * .55, '#4a2e1a'); R(W * .05 + 2, H * .1, 2, H * .55, '#5a3a22');
        },
        frame(t, v) {
          const leaf = v === 'autumn' ? ['#c8642a', '#e0a040', '#a8482a'] : ['#3a7a3a', '#4a8a44', '#5a9a50'];
          for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, sw = Math.sin(t * .9 + i) * 1.5; disc(W * .05 + 4 + Math.cos(a) * 16 + sw, H * .12 + Math.sin(a) * 10, 9, leaf[i % 3]); }
          // clouds
          for (let i = 0; i < 3; i++) { const x = ((t * (2 + i) + i * W * .4) % (W + 80)) - 40, y = 8 + i * 9; ell(x, y, 18, 3, '#f4f8fc'); ell(x + 7, y - 2, 10, 3, '#ffffff'); }
          // falling leaves / petals
          for (const [x, y, m] of motes('parkleaves', PHONE() ? 8 : 18, [0, 0, W, H])) { const yy = (y + t * 8 * m.s) % H, xx = (x + Math.sin(t * m.s + m.p) * 10 + t * 3) % W; R(xx, yy, 2, 1, v === 'autumn' ? leaf[(m.p * 3 | 0) % 3] : (m.p > 6 ? '#f8c8d8' : '#7ab05a')); }
          // birds crossing now and then
          const bt = (t % 26); if (bt < 9) for (let i = 0; i < 3; i++) { const x = bt / 9 * (W + 40) - 20 - i * 8, y = 14 + i * 4 + Math.sin(t * 2 + i) * 2, fl = Math.sin(t * 10 + i) > 0 ? -1 : 0; R(x - 2, y + fl, 2, 1, '#2a2a30'); R(x, y, 1, 1, '#2a2a30'); R(x + 1, y + fl, 2, 1, '#2a2a30'); }
          // a butterfly
          const bx = W * .85 + Math.sin(t * .5) * 20, by = H * .5 + Math.sin(t * 1.3) * 8, w = Math.sin(t * 14) > 0; R(bx, by, 1, 2, '#2a2a30'); R(bx - (w ? 2 : 1), by, w ? 2 : 1, 2, '#F5B041'); R(bx + 1, by, w ? 2 : 1, 2, '#F5B041');
        },
        lights(t) { addLight(W * .7, -20, W * .9, '255,246,220', .35); for (let i = 0; i < 2; i++) { const x = ((t * 5 + i * W * .6) % (W * 1.6)) - W * .3; addLight(x, H * .7, W * .22, '0,0,0', 0); } },
        amb: () => '205,205,200',
        shade(t) { for (let i = 0; i < 2; i++) { const x = ((t * 5 + i * W * .6) % (W * 1.6)) - W * .3; g.fillStyle = 'rgba(20,40,30,.12)'; ellF(x, H * .72, W * .16, H * .08, 'rgba(20,40,30,.14)'); } },
        fg(t, v) {                                   // branches in the top corners + grass along the bottom
          const ox = PX * -8, oy = PY * -5, c = v === 'autumn' ? '#5a2a14' : '#1d3a22', c2 = v === 'autumn' ? '#b8582a' : '#2a5a2e';
          for (const side of [-1, 1]) { const bx = side < 0 ? -4 + ox : W + 4 + ox, sw = Math.sin(t * .8 + side) * 1.5;
            for (let i = 0; i < W * .14; i++) { const x = bx - side * i, y = -3 + oy + i * .35 + sw * i / 50; F(x, y, 2, 3, c); if (i % 7 === 3) for (let j = 0; j < 6; j++) F(x - side * j * .5, y + 2 + j, 3, 2, c2); } }
          for (let x = -8; x < W + 8; x += 3) { if (x > W * .2 && x < W * .8) continue; const h = 3 + ((x * 37) % 4), sw = Math.sin(t * 1.4 + x * .05) * 1.5; for (let i = 0; i < h; i++) F(x + ox * 1.3 + sw * i / h, H - i + 1 + oy, 1, 1, i < 2 ? '#1a3a1e' : '#2a5a2a'); }
        },
        sound() { return [bed('white', 'highpass', 2400, .4, .006, [.15, .9]), bed('brown', 'lowpass', 400, .5, .12, [.08, .6])]; },
        tick() { if (chance(.08)) { const b = 2600 + Math.random() * 1400, n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) blip(b, b * (1.1 + Math.random() * .3), .07, .025, 'sine', i * .1); } },
        react(kind) { flash = kind === 'win' ? .7 : .35; if (kind === 'win') crowd(.5); },
      };

      // =====================================================================
      // POOL HALL
      // =====================================================================
      S.hall = {
        bg() {
          planks(0, H, '#3a2616', '#2a1a0e', 7);
          R(0, 0, W, H * .1, '#1a2430'); R(0, H * .1, W, 2, '#0d131a');
          for (let i = 0; i < 6; i++) { R(W * .06 + i * 5, 2, 2, H * .09, '#c8a26a'); R(W * .06 + i * 5, 2, 2, 2, '#e8e2d0'); }
          R(W * .08, H * .2, W * .84, H * .66, '#5a1c1c'); R(W * .08 + 3, H * .2 + 3, W * .84 - 6, H * .66 - 6, '#6e2424');
          for (let x = W * .1; x < W * .9; x += 8) { R(x, H * .2 + 5, 4, 2, '#b8873a'); R(x, H * .86 - 7, 4, 2, '#b8873a'); }
          for (const [x, y] of [[W * .04, H * .4], [W * .04, H * .66], [W * .95, H * .5]]) { R(x - 7, y - 7, 14, 14, '#2a1a10'); R(x - 5, y - 5, 10, 10, '#7a3a24'); }
          disc(W * .95, H * .78, 7, '#2a1a10'); disc(W * .95, H * .78, 6, '#6b4a2a'); disc(W * .95 + 2, H * .78 - 2, 2, '#d8b04a');
        },
        frame(t) {
          const fa = t * 1.2; g.fillStyle = 'rgba(0,0,0,.05)';
          for (let b = 0; b < 4; b++) { const a = fa + b * Math.PI / 2; for (let r = H * .15; r < H * .5; r += 3) g.fillRect(W / 2 + Math.cos(a) * r - 3 | 0, H / 2 + Math.sin(a) * r * .8 - 3 | 0, 6, 6); }
          for (const [x, y, m] of motes('halldust', PHONE() ? 10 : 26, [W * .15, H * .1, W * .7, H * .8])) R(x + Math.sin(t * .4 + m.p) * 6, y + Math.cos(t * m.s + m.p) * 6, 1, 1, '#b8b0a0');
          ST.fb = focusBox('#pl-cv');
        },
        lights(t) {
          const b = ST.fb; if (!b) { addLight(W * .36, H * .5, W * .32, '255,236,190', .95); addLight(W * .64, H * .5, W * .32, '255,236,190', .95); return; }
          for (const s of [-.45, .45]) { const x = b.cx + b.rx * s; lg.save(); lg.translate(x, b.cy); lg.scale(1, 1.3); addLight(0, 0, b.rx * .75, '255,236,190', 1); lg.restore(); }   // two lamps over the table
          addLight(W / 2, 4, 30, '150,180,255', .25);
        },
        amb: () => '30,30,42',
        fg(t) {                                     // the two lamp shades hanging over the table's top edge, swinging a hair
          const b = ST.fb; if (!b || PHONE()) return; const sw = Math.sin(t * .8) * .8;
          for (const s of [-.45, .45]) { const x = b.cx + b.rx * s + sw, y = b.cy - b.ry - 4; F(x, 0, 1, y, '#111'); F(x - 14, y, 28, 6, '#1d4a32'); F(x - 15, y + 5, 30, 2, '#2a6a48'); F(x - 12, y + 7, 24, 1, '#fff4c8'); }
        },
        sound() { return [bed('brown', 'lowpass', 140, .7, .4), bed('white', 'bandpass', 500, 1, .02, [.17, .7])]; },
        tick() { if (chance(.05)) { blip(2300, 1700, .04, .04, 'triangle'); burst(.03, 2600, .03, 'bandpass', 3); } },
        react(kind) { flash = kind === 'win' ? 1 : .6; if (kind !== 'note') crowd(.7); },
      };

      // =====================================================================
      // SEA: Island Settlers, Sea Battle
      // =====================================================================
      S.sea = {
        variant: (id) => (id === 'isles' ? 'day' : 'dusk'),
        bg() {},
        frame(t, v) {
          const im = g.createImageData(W, H), d = im.data, dusk = v === 'dusk';
          const base = dusk ? [18, 44, 82] : [22, 78, 130];
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const w = Math.sin(x * .09 + y * .04 + t * 1.2 + Math.sin(y * .23 + x * .02 + t * .5) * 1.4) * Math.sin(y * .19 - t * .5 + x * .01);
            let r = base[0], gg = base[1], b = base[2];
            if (w > .94) { r += 34; gg += 42; b += 44; } else if (w > .8) { r += 6; gg += 9; b += 10; }
            const p = (y * W + x) * 4; d[p] = r; d[p + 1] = gg; d[p + 2] = b; d[p + 3] = 255;
          }
          g.putImageData(im, 0, 0);
          // surf round the island (Island Settlers): shallow water, a foam line that breathes, a second ring further out
          const ib = v === 'day' && focusBox('#fi-board'); ST.ib = ib;
          if (ib) {
            const hexP = (k) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(ib.cx + Math.cos(a) * ib.rx * k, ib.cy + Math.sin(a) * ib.rx * k); } g.closePath(); };
            hexP(1.2); g.fillStyle = 'rgba(80,170,210,.35)'; g.fill();
            hexP(1.1); g.fillStyle = 'rgba(120,200,225,.45)'; g.fill();
            const br = Math.sin(t * 1.4);
            g.lineWidth = 2; hexP(1.03 + br * .012); g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke();
            g.lineWidth = 1; hexP(1.13 + br * .02); g.strokeStyle = `rgba(255,255,255,${.35 + br * .15})`; g.stroke();
            hexP(1.24 - br * .015); g.strokeStyle = 'rgba(255,255,255,.18)'; g.stroke();
          }
          // boats with a wake, sailing slowly round the edges
          const boats = ST.boats || (ST.boats = [{ a: 0, s: .05 }, { a: 2.4, s: -.04 }, { a: 4.2, s: .045 }]);
          for (const b of boats) {
            b.a += b.s * .033; const x = W / 2 + Math.cos(b.a) * W * .45, y = H / 2 + Math.sin(b.a) * H * .42;
            for (let k = 1; k < 8; k++) { const aa = b.a - Math.sign(b.s) * k * .025; R(W / 2 + Math.cos(aa) * W * .45, H / 2 + Math.sin(aa) * H * .42 + (k % 2), 2, 1, '#cfe8f0'); }
            if (dusk) { R(x - 6, y, 12, 3, '#3a3e48'); R(x - 2, y - 4, 4, 4, '#4a4e58'); R(x, y - 7, 1, 3, '#2a2a30'); }
            else { R(x - 5, y, 10, 3, '#6a3a1a'); R(x, y - 8, 1, 8, '#3a2a1a'); R(x + 1, y - 7, 5, 6, '#f4efe0'); }
          }
          // gulls
          for (let i = 0; i < 4; i++) { const a = t * (.2 + i * .05) + i * 1.6, x = W / 2 + Math.cos(a) * W * (.3 + i * .05), y = H * .4 + Math.sin(a) * H * .3, fl = Math.sin(t * 8 + i) > 0 ? -1 : 0; F2(x + 4, y + 8, 3, 1, 'rgba(0,0,0,.22)'); R(x - 3, y + fl, 3, 1, '#ffffff'); R(x, y, 1, 1, '#ffffff'); R(x + 1, y + fl, 3, 1, '#ffffff'); }
        },
        lights(t, v) { if (v === 'dusk') { addLight(W * .85, -10, W * .7, '255,170,110', .5); } },
        amb: (v) => (v === 'dusk' ? '150,140,170' : '235,235,235'),
        shade(t) { for (let i = 0; i < 3; i++) { const x = ((t * 6 + i * W * .5) % (W * 1.6)) - W * .3, y = H * (.2 + i * .3); ellF(x, y, W * .14, H * .08, 'rgba(10,30,50,.18)'); } },
        fg(t) { const ox = PX * -12, oy = PY * -7; for (let i = 0; i < 4; i++) { const side = i % 2, x = (side ? W - 20 : 20) + Math.sin(t * .05 + i * 2) * 16 + ox, y = (i < 2 ? 14 : H - 14) + Math.cos(t * .07 + i) * 4 + oy; for (let k = 0; k < 5; k++) ellF(x + (k - 2) * 10, y + Math.abs(k - 2) * 2, 12, 6, 'rgba(255,255,255,.16)'); } },
        sound() { return [bed('brown', 'lowpass', 500, .6, .35, [.12, .8]), bed('white', 'highpass', 3000, .5, .006, [.12, .9])]; },
        tick() { if (chance(.04)) { const b = 1600 + Math.random() * 400; blip(b, b * 1.3, .12, .025, 'sawtooth'); blip(b * 1.2, b * .9, .18, .025, 'sawtooth', .14); } },
        react(kind) { flash = kind === 'win' ? .8 : .4; if (kind === 'note') burst(1, 300, .08, 'lowpass', .7); else if (kind === 'win') crowd(.5); },
      };

      // =====================================================================
      // MINE: Mine Saboteurs
      // =====================================================================
      S.mine = {
        bg() {
          const rnd = seeded(5);
          for (let y = 0; y < H; y++) { const s = Math.sin(y * .09 + Math.sin(y * .02) * 2); R(0, y, W, 1, s > .6 ? '#4a3a2e' : s > 0 ? '#3e3128' : s > -.5 ? '#352a22' : '#2e241d'); }
          for (let i = 0; i < W; i++) R(rnd() * W, rnd() * H, 2, 1, i % 5 ? '#30251e' : '#463a2e');
          for (let i = 0; i < W / 12; i++) R(rnd() * W, rnd() * H, 2, 2, rnd() < .25 ? '#f5d03a' : '#6a7a8a');
          for (const x of [W * .02, W * .98 - 8]) { R(x, 0, 8, H, '#4a3018'); R(x + 2, 0, 2, H, '#5e3e20'); }
          R(0, 0, W, 6, '#4a3018'); R(0, 4, W, 2, '#2a1a0e');
          for (let x = W * .1; x < W * .9; x += W * .2) { R(x, 6, 3, 8, '#2a2a2a'); }
          R(W * .1, H - 6, W * .8, 1, '#6a6a72'); for (let x = W * .1; x < W * .9; x += 5) R(x, H - 5, 2, 2, '#4a3220');
        },
        frame(t) {
          for (let x = W * .1, i = 0; x < W * .9; x += W * .2, i++) { R(x - 2, 14, 7, 8, '#3a3a3a'); R(x - 1, 15, 5, 6, '#ffd27a'); }
          const drips = ST.drips || (ST.drips = Array.from({ length: 6 }, (_, i) => ({ x: W * (.15 + i * .14), y: 0, v: 0, w: 0 })));
          for (const d of drips) { if (d.y === 0 && chance(.01)) d.y = 7; if (d.y > 0) { d.v += .15; d.y += d.v; R(d.x, d.y, 1, 2, '#8ab4d8'); if (d.y > H - 8) { d.w = 5; d.y = 0; d.v = 0; if (SND.on) blip(1500 + Math.random() * 600, 600, .12, .03); } } if (d.w > 0) { R(d.x - d.w, H - 7, 1, 1, '#8ab4d8'); R(d.x + d.w, H - 7, 1, 1, '#8ab4d8'); d.w -= .4; } }
          const bats = ST.bats || (ST.bats = []);
          if (!bats.length && chance(.004)) bats.push({ x: -10, y: H * (.1 + Math.random() * .4), p: 0 });
          for (const b of bats) { b.x += 2.5; b.p += .4; const fl = Math.sin(b.p) > 0; R(b.x, b.y, 3, 2, '#111'); R(b.x - 3, b.y + (fl ? -1 : 1), 3, 1, '#111'); R(b.x + 3, b.y + (fl ? -1 : 1), 3, 1, '#111'); }
          for (let i = bats.length - 1; i >= 0; i--) if (bats[i].x > W + 10) bats.splice(i, 1);
          for (const [x, y, m] of motes('minedust', PHONE() ? 10 : 24, [0, 0, W, H])) R(x + Math.sin(t * .3 + m.p) * 6, (y + t * 2 * m.s) % H, 1, 1, '#8a7a64');
        },
        lights(t) { for (let x = W * .1, i = 0; x < W * .9; x += W * .2, i++) addLight(x + 1, 18, W * .2, '255,184,110', .95 + Math.sin(t * 11 + i * 2) * .05);
          const b = focusBox('#tt-board'); if (b) poolOf(b, '255,190,120', .9 + Math.sin(t * 7) * .03, 1.1); else addLight(W / 2, H / 2, W * .5, '255,210,160', .35); },
        amb: () => '44,38,42',
        post() { for (let x = W * .1; x < W * .9; x += W * .2) R(x, 16, 3, 4, '#fff0b8'); },
        fg(t) { const ox = PX * -8, oy = PY * -5; for (const x0 of [-4, W - 6]) { const x = x0 + ox; F(x, -6, 10, H + 12, '#2a1a0e'); F(x + 2, -6, 6, H + 12, '#4a3018'); for (let y = 10; y < H; y += 40) F(x + 1, y + oy, 8, 2, '#1a1008'); } },
        sound() { return [bed('brown', 'lowpass', 90, .8, .55, [.05, .4]), bed('white', 'bandpass', 700, 3, .008, [.11, .8])]; },
        tick() { if (chance(.05)) { const n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) blip(3200, 2600, .05, .018, 'triangle', i * .5); } if (chance(.02)) blip(140, 90, .6, .035, 'sawtooth'); },
        react(kind) { flash = .7; shake = kind === 'note' ? 1 : .6; if (kind === 'note') burst(1.2, 120, .25, 'lowpass', .7); else if (kind === 'win') crowd(.5); },
      };

      // =====================================================================
      // VILLAGE: Werewolf (night / day follows the game: body.ww-day)
      // =====================================================================
      S.village = {
        variant: () => 'v',
        bg() {},
        frame(t) {
          const day = document.body.classList.contains('ww-day');
          ST.k = lerp(ST.k == null ? (day ? 1 : 0) : ST.k, day ? 1 : 0, .02); const k = ST.k, hy = Math.round(H * .58);
          for (let y = 0; y < hy; y++) { const a = y / hy; R(0, y, W, 1, mix(mix('#060c1e', '#1a2a52', a), mix('#4f8fd8', mix('#9ccaf0', '#f0c890', Math.max(0, a - .55) / .45), a), k)); }
          const stars = ST.stars || (ST.stars = Array.from({ length: Math.round(W / 3) }, (_, i) => { const r = seeded(i + 1); return { x: r() * W, y: r() * hy * .8, p: r() * 9, b: r() }; }));
          if (k < .6) for (const s of stars) { const tw = .5 + .5 * Math.sin(t * 2 + s.p); if (tw > .3 + s.b * .4) R(s.x, s.y, 1, 1, tw > .9 ? '#ffffff' : '#9fb4d8'); }
          const my = H * .14 + k * H * .5; disc(W * .84, my, 10, mix('#f4efe0', '#ffffff', k)); disc(W * .84 - 4, my - 3, 2, '#d8d2c0');
          for (let i = 0; i < 3; i++) { const x = ((t * (3 + i) + i * W * .4) % (W + 80)) - 40, y = 12 + i * 12; ell(x, y, 26, 4, mix('#18233e', '#f4f4f4', k)); ell(x + 10, y - 2, 14, 3, mix('#1d2a48', '#ffffff', k)); }
          for (let x = 0; x < W; x++) { const h = hy - 20 + Math.sin(x * .02) * 6 + Math.sin(x * .05) * 3; R(x, h, 1, hy - h, mix('#0c1428', '#3a6a5a', k)); }
          for (let x = -4; x < W; x += 11) { const th = 20 + ((x * 13) % 16); tri(x, hy - th, 12, th, mix('#081020', '#2a5a3a', k)); }
          if (k < .4) { const eyes = [[.2, .3], [.55, .1], [.7, .6]]; for (const [ex, ep] of eyes) { const ph = (t + ep * 20) % 14; if (ph < 2.5 && !(ph > 1.1 && ph < 1.25)) { R(W * ex, hy - 8, 2, 1, '#f5d03a'); R(W * ex + 4, hy - 8, 2, 1, '#f5d03a'); } } }
          R(0, hy, W, H - hy, mix('#0e1a1a', '#4a7a3a', k)); for (let y = hy + 2; y < H; y += 4) for (let x = (y * 5) % 11; x < W; x += 11) R(x, y, 1, 2, mix('#142424', '#5a8a44', k));
          const houses = ST.houses || (ST.houses = Array.from({ length: Math.max(4, Math.round(W / 70)) }, (_, i) => ({ x: 8 + i * (W / Math.max(4, Math.round(W / 70))), w: 34 + (i * 7) % 10, off: 3 + (i * 37) % 20 })));
          for (const h of houses) { const by = hy + 2, wy = hy - 16; R(h.x, wy, h.w, by - wy, mix('#1a2238', '#8a6a4a', k)); for (let i = 0; i < 10; i++) R(h.x - 3 + i, wy - i, h.w + 6 - i * 2, 1, mix('#2a1a24', '#8a3a2a', k)); R(h.x + h.w / 2 - 3, by - 9, 6, 9, '#0e0a08'); h.on = k < .5 && (t % 40) < h.off + 14; R(h.x + 4, wy + 4, 5, 4, h.on ? '#f5b041' : '#0c1220'); R(h.x + h.w - 9, wy + 4, 5, 4, h.on ? '#f5b041' : '#0c1220'); }
          if (k < .8) for (let b = 0; b < 2; b++) { const y0 = hy - 4 + b * 10, sp = 5 + b * 3; for (let x = 0; x < W; x += 2) { const v = Math.sin((x + t * sp * 4) * .021 + b) + Math.sin((x - t * sp * 2) * .013 + b * 3); if (v < .3) continue; const hh = (v - .3) * 4 | 0; g.fillStyle = `rgba(170,190,220,${.05 * (1 - k)})`; g.fillRect(x, y0 - hh, 2, hh * 2 + 2); } }
          ST.housesLit = houses.filter((h) => h.on);
        },
        lights(t) { const k = ST.k || 0; addLight(W * .84, H * .14 + k * H * .5, W * .5, '150,180,255', .3 * (1 - k)); for (const h of ST.housesLit || []) { addLight(h.x + 6, H * .5, 14, '255,190,110', .6); addLight(h.x + h.w - 6, H * .5, 14, '255,190,110', .6); } addLight(W / 2, H * 1.05, W * .45, '255,150,80', .55 * (1 - k * .7)); },
        amb: () => { const k = ST.k || 0; return `${Math.round(lerp(96, 255, k))},${Math.round(lerp(106, 245, k))},${Math.round(lerp(160, 235, k))}`; },
        post(t) { if ((ST.k || 0) > .5) return; for (const [x, y, m] of motes('flies', PHONE() ? 8 : 18, [0, H * .6, W, H * .4])) if (Math.sin(t * 2 + m.p) > .55) R(x + Math.sin(t * .6 + m.p) * 10, y + Math.cos(t * .8 + m.p) * 6, 1, 1, '#d8ff7a'); },
        fg(t) { const k = ST.k || 0, ox = PX * -10, oy = PY * -6, c = mix('#03060c', '#1a3a22', k), c2 = mix('#060a10', '#2a5a2a', k);
          for (const side of [-1, 1]) { const bx = side < 0 ? -4 + ox : W + 4 + ox, sw = Math.sin(t * .8 + side) * 1.5; for (let i = 0; i < W * .14; i++) { const x = bx - side * i, y = -3 + oy + i * .4 + sw * i / 50; F(x, y, 2, 3, c); if (i % 8 === 4) for (let j = 0; j < 8; j++) F(x - side * j * .5, y + 2 + j, 3, 2, c2); } }
          for (let x = -8; x < W + 8; x += 3) { if (x > W * .2 && x < W * .8) continue; const h = 3 + ((x * 37) % 5), sw = Math.sin(t * 1.4 + x * .05) * 1.5; for (let i = 0; i < h; i++) F(x + ox * 1.3 + sw * i / h, H - i + 1 + oy, 1, 1, i < 2 ? c : c2); } },
        sound() { return [bed('brown', 'lowpass', 220, .7, .25, [.07, .5]), bed('white', 'bandpass', 4300, 9, .03, [9, .9])]; },
        tick() { const k = ST.k || 0; if (k < .5) { if (chance(.01)) howl(); if (chance(.025)) { blip(420, 360, .25, .04); blip(420, 340, .4, .04, 'sine', .35); } } else if (chance(.06)) { blip(2800, 3400, .08, .03, 'sine'); blip(3000, 3600, .08, .03, 'sine', .12); } if (chance(.2)) burst(.03, 2400, .03, 'bandpass', 2); },
        react(kind) { flash = .5; if (kind === 'note' && (ST.k || 0) < .5) howl(); if (kind === 'win') crowd(.5); },
      };

      // =====================================================================
      // CASTLE: Castles & Kings
      // =====================================================================
      S.castle = {
        bg() {
          vgrad(0, H * .55 | 0, '#2a3a6a', '#d88a5a');
          for (let x = 0; x < W; x++) { const h = H * .42 + Math.sin(x * .04) * 6; R(x, h, 1, H * .55 - h, '#4a4a6a'); }
          const wy = H * .45 | 0; R(0, wy, W, H - wy, '#6a6a78');
          for (let y = wy; y < H; y += 6) for (let x = ((y - wy) / 6 & 1) * 6; x < W; x += 12) { R(x, y, 11, 5, '#7a7a88'); R(x, y + 5, 12, 1, '#4a4a58'); }
          for (let x = 0; x < W; x += 14) R(x, wy - 6, 8, 6, '#7a7a88');
          for (const tx of [W * .02, W * .86]) { R(tx, H * .18, W * .12, H, '#5a5a68'); for (let y = H * .18; y < H; y += 6) R(tx, y, W * .12, 1, '#4a4a58'); for (let x = 0; x < W * .12; x += 8) R(tx + x, H * .18 - 6, 5, 6, '#5a5a68'); R(tx + W * .05, H * .3, 6, 10, '#1a1420'); }
          R(W * .45, H * .62, W * .1, H * .38, '#2a1a10'); for (let x = W * .45; x < W * .55; x += 4) R(x, H * .62, 1, H * .38, '#1a0e08');
        },
        frame(t) {
          for (const [i, bx] of [W * .2, W * .35, W * .65, W * .8].entries()) { const y = H * .45 - 30; R(bx, y, 1, 30, '#3a2a1a'); const col = ['#c8283c', '#2DD4BF', '#F5B041', '#2a5aa8'][i]; for (let k = 0; k < 14; k++) R(bx + 1 + k, y + 1 + Math.sin(t * 4 + k * .5 + i) * 1.5, 1, 7, k % 4 === 0 ? mix(col, '#000000', .2) : col); }
          for (const [x, y] of [[W * .2, H * .62], [W * .8, H * .62]]) { R(x - 1, y, 3, 8, '#3a2a1a'); for (let i = 0; i < 4; i++) R(x - 1 + Math.sin(t * 13 + i) , y - 2 - i * 2, 3, 2, i < 2 ? '#F5B041' : '#e2552a'); }
          for (const [x, y, m] of motes('embers', PHONE() ? 6 : 14, [W * .15, H * .4, W * .7, H * .3])) R(x + Math.sin(t + m.p) * 4, y - ((t * 6 * m.s) % (H * .3)), 1, 1, '#ffb060');
          const bt = t % 30; if (bt < 10) for (let i = 0; i < 3; i++) { const x = bt / 10 * (W + 40) - 20 - i * 7, y = 16 + i * 3, fl = Math.sin(t * 10 + i) > 0 ? -1 : 0; R(x - 2, y + fl, 2, 1, '#1a1420'); R(x + 1, y + fl, 2, 1, '#1a1420'); R(x, y, 1, 1, '#1a1420'); }
        },
        lights(t) { for (const x of [W * .2, W * .8]) addLight(x, H * .6, W * .2, '255,170,90', .8 + Math.sin(t * 13) * .06); addLight(W * .5, -20, W * .7, '255,200,150', .3); },
        amb: () => '120,110,140',
        sound() { return [bed('brown', 'lowpass', 300, .5, .2, [.06, .7]), bed('white', 'bandpass', 900, .7, .01, [.3, .9])]; },
        tick() { if (chance(.03)) for (let i = 0; i < 2; i++) blip(1800, 1600, .08, .02, 'triangle', i * .3); if (chance(.15)) burst(.05, 1800, .015, 'bandpass', 2); },
        react(kind) { flash = .6; if (kind === 'win') fanfare(); },
      };

      // =====================================================================
      // MANSION: Whodunit (rain on tall windows, lightning now and then)
      // =====================================================================
      S.mansion = {
        bg() {
          R(0, 0, W, H, '#1e1418');
          for (let y = 4; y < H * .7; y += 10) for (let x = (y / 10 & 1) * 6; x < W; x += 12) R(x + 4, y, 3, 3, '#26191e');
          R(0, H * .7, W, 3, '#4a2e1c'); R(0, H * .7 + 3, W, H, '#2a1a12'); for (let x = 0; x < W; x += 20) R(x, H * .7 + 6, 16, H, '#30201a');
          for (const x of [W * .06, W * .8]) { R(x - 2, H * .1 - 2, W * .14 + 4, H * .5 + 4, '#3a2a1a'); R(x, H * .1, W * .14, H * .5, '#0a1220'); R(x + W * .07 - 1, H * .1, 2, H * .5, '#3a2a1a'); R(x, H * .35, W * .14, 2, '#3a2a1a'); for (let i = 0; i < 8; i++) R(x - 6 + i, H * .08 - i, 3, H * .56, '#4a1a24'); }
          for (const x of [W * .3, W * .62]) { R(x, H * .18, 22, 28, '#8a6a2a'); R(x + 2, H * .18 + 2, 18, 24, '#2a1e1a'); disc(x + 11, H * .18 + 11, 4, '#8a7a6a'); R(x + 6, H * .18 + 15, 10, 10, '#3a2a3a'); }
        },
        frame(t) {
          const drops = ST.rain || (ST.rain = Array.from({ length: 50 }, (_, i) => { const r = seeded(i + 9); return { x: r(), y: r(), s: .6 + r() * .4 }; }));
          for (const x0 of [W * .06, W * .8]) for (const d of drops) { const x = x0 + d.x * W * .14, y = H * .1 + ((d.y * H * .5 + t * 60 * d.s) % (H * .5)); R(x, y, 1, 3, '#5a7a9a'); }
          ST.light = (t % 17) < .15 || ((t % 17) > .3 && (t % 17) < .38);
          if (ST.light) for (const x0 of [W * .06, W * .8]) { g.fillStyle = 'rgba(220,230,255,.6)'; g.fillRect(x0, H * .1, W * .14, H * .5); }
          if ((t % 17) < .05 && !ST.thunder) { ST.thunder = 1; if (SND.on) setTimeout(() => burst(2.2, 90, .25, 'lowpass', .7), 600); } else if ((t % 17) > 1) ST.thunder = 0;
          for (const x of [W * .23, W * .77]) { R(x, H * .42, 2, 6, '#c8a26a'); R(x - 2, H * .48, 6, 2, '#8a6a2a'); R(x, H * .4 + Math.sin(t * 9) * .4, 2, 2, '#ffd27a'); }
        },
        lights(t) { for (const x of [W * .23, W * .77]) addLight(x + 1, H * .42, W * .16, '255,190,120', .8 + Math.sin(t * 9) * .05); if (ST.light) addLight(W / 2, H * .3, W, '200,215,255', .8); addLight(W / 2, H * .5, W * .4, '255,220,180', .25); },
        amb: () => '70,60,80',
        sound() { return [bed('white', 'lowpass', 1400, .5, .05), bed('brown', 'lowpass', 160, .7, .2)]; },
        tick() { if (chance(.25)) burst(.02, 3200, .012, 'highpass', 1); },
        react(kind) { ST.light = true; flash = .8; burst(2, 90, .25, 'lowpass', .7, .3); },
      };

      // =====================================================================
      // CITY: Landlord (dusk skyline, windows lighting up, cars on the road)
      // =====================================================================
      S.city = {
        bg() {
          vgrad(0, H * .7 | 0, '#1a2050', '#e08a5a');
          const rnd = seeded(3); ST.win = [];
          for (let x = 0; x < W;) { const w = 14 + rnd() * 22 | 0, h = H * (.25 + rnd() * .4) | 0, y = H * .72 - h; R(x, y, w, h, rnd() < .5 ? '#1a1c2e' : '#22243a'); for (let wy = y + 4; wy < H * .7; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) { R(wx, wy, 2, 3, '#14162a'); if (rnd() < .5) ST.win.push([wx, wy, rnd() * 30]); } if (rnd() < .3) R(x + w / 2, y - 8, 1, 8, '#2a2a3a'); x += w + 2; }
          R(0, H * .72, W, H, '#202430'); R(0, H * .8, W, H * .1, '#2a2e3a'); for (let x = 0; x < W; x += 14) R(x, H * .85, 7, 1, '#d8c070');
          R(0, H * .9, W, H, '#1a1e28');
          for (let x = W * .08; x < W; x += W * .2) { R(x, H * .62, 1, H * .18, '#3a3a48'); R(x - 2, H * .62, 5, 2, '#3a3a48'); }
        },
        frame(t) {
          for (const [x, y, p] of ST.win || []) if (((t + p) % 30) < 22) R(x, y, 2, 3, '#f5d08a');
          const cars = ST.cars || (ST.cars = Array.from({ length: 6 }, (_, i) => ({ x: (i * 97) % 300, s: (i % 2 ? -1 : 1) * (14 + i * 3), c: ['#c8283c', '#2a5aa8', '#e8e2d0', '#F5B041', '#34D399', '#5a5a6a'][i] })));
          for (const c of cars) { c.x = (c.x + c.s * .033 + W + 40) % (W + 40); const x = c.x - 20, y = c.s > 0 ? H * .87 : H * .81; R(x, y, 12, 4, c.c); R(x + 3, y - 2, 6, 2, mix(c.c, '#000000', .3)); R(c.s > 0 ? x + 12 : x - 1, y + 1, 1, 2, '#fff4c8'); R(c.s > 0 ? x - 1 : x + 12, y + 1, 1, 2, '#c8283c'); ST['h' + c.c] = [c.s > 0 ? x + 14 : x - 3, y + 2]; }
          for (let i = 0; i < 2; i++) { const x = ((t * 4 + i * W * .6) % (W + 60)) - 30; ell(x, 10 + i * 10, 20, 3, '#c87a6a'); }
        },
        lights(t) { for (let x = W * .08; x < W; x += W * .2) addLight(x + 1, H * .63, W * .1, '255,210,140', .7); for (const k in ST) if (k[0] === 'h' && ST[k]) addLight(ST[k][0], ST[k][1], 14, '255,240,200', .5); },
        amb: () => '140,120,150',
        sound() { return [bed('brown', 'lowpass', 200, .5, .3), bed('white', 'bandpass', 800, .5, .012, [.2, .7])]; },
        tick() { if (chance(.006)) { blip(420, 420, .25, .02, 'square'); blip(530, 530, .25, .02, 'square', .05); } },
        react(kind) { flash = .6; if (kind === 'win') { fireworks(); fanfare(); } },
      };

      // =====================================================================
      // STAGE: Trivia Rush (game show), Say What!? (comedy club), Find the Impostor (cosy party room)
      // =====================================================================
      S.stage = {
        variant: (id) => id,
        bg(v) {
          if (v === 'funny') { R(0, 0, W, H, '#4a1e16'); for (let y = 0; y < H * .75; y += 5) for (let x = (y / 5 & 1) * 6; x < W; x += 12) { R(x, y, 11, 4, '#5a2418'); R(x, y + 4, 12, 1, '#2a0e0a'); } R(0, H * .75, W, H, '#1a0e0c'); }
          else if (v === 'impostor') { R(0, 0, W, H * .7, '#2a2438'); for (let x = 0; x < W; x += 24) R(x, 0, 12, H * .7, '#2e283e'); R(0, H * .7, W, H, '#3a2a22'); for (let y = H * .7; y < H; y += 6) R(0, y, W, 1, '#30221c'); R(W * .06, H * .5, W * .26, H * .2, '#5a2a3a'); R(W * .06, H * .45, W * .26, 6, '#6a3444'); R(W * .72, H * .14, W * .18, H * .3, '#3a2a1a'); R(W * .72 + 2, H * .14 + 2, W * .18 - 4, H * .3 - 4, '#0a1430'); disc(W * .84, H * .22, 4, '#f4efe0'); }
          else { vgrad(0, H, '#0a1430', '#1a1030'); R(0, H * .72, W, H, '#140c24'); for (let x = 0; x < W; x += 3) R(x, H * .72, 2, 1, '#2a2050'); for (let i = 0; i < 2; i++) { const x0 = i ? W * .76 : W * .04; R(x0, H * .1, W * .2, H * .5, '#1a2a50'); for (let y = H * .1 + 4; y < H * .6; y += 8) R(x0 + 3, y, W * .2 - 6, 4, '#243868'); } }
        },
        frame(t, v) {
          if (v === 'trivia') {
            for (let x = 4; x < W; x += 8) { const on = Math.floor(t * 4 + x / 8) % 3 === 0; R(x, 2, 3, 3, on ? '#ffe6a0' : '#5a4a2a'); R(x, H * .7, 3, 3, on ? '#ffe6a0' : '#5a4a2a'); }
            for (let x = 0; x < W; x += 9) { const b = Math.sin(t * 3 + x) * .8; disc(x + 4, H - 6 + b, 4, '#0a0614'); R(x + 1, H - 3 + b, 7, 4, '#0a0614'); }
          } else if (v === 'funny') {
            R(W * .86, H * .4, 1, H * .35, '#2a2a2a'); disc(W * .86, H * .39, 2, '#5a5a5a'); R(W * .86 - 5, H * .75, 11, 2, '#2a2a2a');
            for (const x of [W * .1, W * .3, W * .7]) { ell(x, H * .88, 16, 4, '#3a2418'); R(x - 1, H * .83, 3, 4, '#e8e2d0'); R(x, H * .82 + Math.sin(t * 9 + x) * .4, 1, 1, '#ffd27a'); }
            for (let x = 0; x < W; x += 11) { const b = Math.sin(t * 2 + x * 3) * .6; disc(x + 5, H - 3 + b, 4, '#0a0606'); }
          } else {
            for (let x = 0; x < W; x += 2) { const y = 6 + Math.sin(x / W * Math.PI) * 10; R(x, y, 1, 1, '#3a3020'); if (x % 12 === 0) R(x, y + 1, 2, 3, Math.sin(t * 2 + x) > -.2 ? '#ffd890' : '#8a6a3a'); }
            for (const x of [W * .4, W * .6]) { R(x, H * .62, 3, 8, '#e8e2d0'); R(x + 1, H * .61 + Math.sin(t * 8 + x) * .4, 1, 1, '#ffd27a'); }
          }
        },
        lights(t, v) {
          if (v === 'trivia') { const a = Math.sin(t * .7) * .4, b = Math.sin(t * .6 + 2) * .4; cone(W * .2, 0, W * .5 + Math.sin(a) * W * .4, H, W * .08, '255,240,200', .55); cone(W * .8, 0, W * .5 + Math.sin(b) * W * .4, H, W * .08, '200,230,255', .5); addLight(W / 2, H * .7, W * .5, '255,230,200', .4); for (let x = 4; x < W; x += 24) addLight(x, 3, 12, '255,220,150', .3); }
          else if (v === 'funny') { cone(W / 2, -10, W / 2, H * .9, W * .14, '255,235,200', .8); addLight(W / 2, H * .7, W * .3, '255,220,180', .6); for (const x of [W * .1, W * .3, W * .7]) addLight(x, H * .83, 16, '255,190,110', .6); }
          else { for (let x = 0; x < W; x += 24) addLight(x, 12, 26, '255,210,140', .5 + Math.sin(t * 2 + x) * .05); for (const x of [W * .4, W * .6]) addLight(x + 1, H * .6, W * .12, '255,190,110', .6); }
        },
        amb: (v) => (v === 'funny' ? '60,46,50' : v === 'impostor' ? '90,80,110' : '70,70,110'),
        sound(v) { return [bed('white', 'bandpass', 420, 1.2, v === 'trivia' ? .04 : .025, [.23, .6]), bed('brown', 'lowpass', 200, .5, .15)]; },
        tick(v) { if (v === 'funny' && chance(.01)) crowd(.25); if (v === 'impostor' && chance(.08)) blip(3000, 2800, .03, .01, 'triangle'); },
        react(kind) { flash = .8; crowd(kind === 'win' ? 1 : .6); },
      };

      // =====================================================================
      // STUDIO: Doodle Guess (sunny art room)
      // =====================================================================
      S.studio = {
        bg() {
          R(0, 0, W, H, '#e8dcc0'); for (let x = 0; x < W; x += 12) R(x, 0, 1, H * .7, '#dccfb0');
          R(0, H * .7, W, H, '#8a6a4a'); for (let y = H * .7; y < H; y += 6) R(0, y, W, 1, '#7a5c3e');
          R(W * .06, H * .1, W * .22, H * .42, '#7a5a3a'); vgrad(H * .1 + 2 | 0, H * .52 - 2 | 0, '#8ac8f0', '#d8f0f8', W * .06 + 2, W * .22 - 4);
          for (let i = 0; i < 5; i++) disc(W * .1 + i * 7, H * .44, 5, '#5a9a4a'); R(W * .17, H * .1, 2, H * .42, '#7a5a3a'); R(W * .06, H * .3, W * .22, 2, '#7a5a3a');
          const rnd = seeded(8);
          for (const [x, y, w, h] of [[W * .4, H * .1, 34, 26], [W * .55, H * .14, 26, 34], [W * .72, H * .08, 40, 28]]) { R(x - 2, y - 2, w + 4, h + 4, '#5a3a1a'); R(x, y, w, h, '#f7f4ec'); for (let i = 0; i < 6; i++) disc(x + 4 + rnd() * (w - 8), y + 4 + rnd() * (h - 8), 2 + rnd() * 4, ['#FB7185', '#2DD4BF', '#F5B041', '#34D399', '#2a5aa8'][i % 5]); }
          for (const x of [W * .84, W * .3]) { R(x + 9, H * .36, 2, H * .44, '#7a5a3a'); R(x, H * .5, 2, H * .3, '#7a5a3a'); R(x + 18, H * .5, 2, H * .3, '#7a5a3a'); R(x - 2, H * .56, 24, 2, '#7a5a3a'); R(x - 1, H * .38, 22, 18, '#f7f4ec'); R(x + 3, H * .43, 8, 6, '#FB7185'); R(x + 9, H * .41, 6, 8, '#2DD4BF'); }
          for (let i = 0; i < 5; i++) { const x = W * .4 + i * 10; R(x, H * .74, 7, 9, '#c8d8e0'); R(x + 1, H * .78, 5, 5, ['#FB7185', '#2DD4BF', '#F5B041', '#34D399', '#2a5aa8'][i]); }
        },
        frame(t) { for (const [x, y, m] of motes('sun', PHONE() ? 10 : 22, [W * .1, H * .15, W * .4, H * .6])) R(x + Math.sin(t * .3 + m.p) * 6, y + Math.cos(t * .25 * m.s + m.p) * 6, 1, 1, '#fff6d0'); const bt = t % 20; if (bt < 6) { const x = W * .06 + bt / 6 * W * .22, y = H * .2 + Math.sin(t * 3) * 3; R(x, y, 2, 1, '#2a2a30'); } },
        lights() { cone(W * .17, H * .3, W * .55, H * 1.1, W * .14, '255,240,200', .45); },
        amb: () => '220,215,205',
        sound() { return [bed('brown', 'lowpass', 300, .5, .08)]; },
        tick() { if (chance(.07)) { const b = 2800 + Math.random() * 1200; blip(b, b * 1.2, .07, .02, 'sine'); blip(b * 1.1, b, .07, .02, 'sine', .1); } },
        react(kind) { flash = .5; if (kind === 'win') crowd(.5); },
      };

      // =====================================================================
      // LIBRARY: Word Connect, Word Duel (books, fireplace, snow outside)
      // =====================================================================
      S.library = {
        bg() {
          R(0, 0, W, H, '#2a1a12'); const rnd = seeded(4);
          for (const x0 of [0, W * .72]) { R(x0, 0, W * .28, H * .86, '#3a2414'); for (let y = H * .16; y < H * .86; y += H * .14) shelf(x0 + 3, y, W * .28 - 6, rnd); }
          R(W * .38, H * .08, W * .24, H * .36, '#4a2e1a'); R(W * .38 + 3, H * .08 + 3, W * .24 - 6, H * .36 - 6, '#0e1a30'); R(W * .5 - 1, H * .08, 2, H * .36, '#4a2e1a'); R(W * .38, H * .26, W * .24, 2, '#4a2e1a');
          R(0, H * .86, W, H, '#3a1418'); for (let y = H * .86 + 2; y < H; y += 5) for (let x = ((y / 5) & 1) * 5; x < W; x += 10) R(x, y, 2, 2, '#441a1d');
          R(W * .4, H * .58, W * .2, H * .28, '#5a5a62'); R(W * .43, H * .64, W * .14, H * .22, '#120a08'); R(W * .38, H * .56, W * .24, 4, '#6a6a72');
        },
        frame(t) {
          const fx = W * .5, fy = H * .84;
          for (let i = 0; i < 14; i++) { const hh = 4 + ((i * 7) % 9) + Math.sin(t * 13 + i) * 1.5; R(fx - 10 + (i % 10) * 2, fy - hh, 2, hh, i % 3 === 0 ? '#fff2a0' : i % 3 === 1 ? '#f5b041' : '#e2552a'); }
          for (const [x, y, m] of motes('snow', 24, [W * .38, H * .08, W * .24, H * .36])) R(W * .38 + 3 + ((x - W * .38 + Math.sin(t + m.p) * 3 + W) % (W * .24 - 6)), H * .08 + 3 + ((y - H * .08 + t * 6 * m.s) % (H * .36 - 6)), 1, 1, '#e8f0ff');
          for (const x of [W * .3, W * .7]) { R(x, H * .52, 2, 5, '#e8e2d0'); R(x, H * .51 + Math.sin(t * 8 + x) * .4, 2, 1, '#ffd27a'); }
        },
        lights(t) { addLight(W * .5, H * .78, W * .42, '255,160,80', .9 + Math.sin(t * 15) * .05 + Math.sin(t * 6.3) * .04); for (const x of [W * .3, W * .7]) addLight(x + 1, H * .5, W * .14, '255,200,130', .55); addLight(W * .5, H * .26, W * .2, '160,180,230', .25); },
        amb: () => '64,52,56',
        sound() { return [bed('brown', 'lowpass', 180, .5, .15)]; },
        tick() { if (chance(.35)) burst(.025, 2400 + Math.random() * 1500, .025, 'bandpass', 2); if (chance(.012)) burst(.25, 3500, .015, 'highpass', .7); },
        react(kind) { flash = .5; if (kind === 'win') crowd(.4); },
      };

      // background sound only (games with their own worlds)
      S.quiet = { noDraw: true, variant: (id) => id, sound(v) { return v === 'bowling' ? [bed('white', 'bandpass', 420, 1.2, .025, [.2, .6]), bed('brown', 'lowpass', 160, .5, .15)] : [bed('brown', 'lowpass', 480, .6, .2, [.1, .8])]; }, tick(v) { if (v === 'bowling' && chance(.03)) burst(.3, 900, .02, 'bandpass', 1.5); if (v === 'bumpoff' && chance(.05)) { const b = 2800; blip(b, b * 1.2, .07, .02); } }, react(kind) { if (kind === 'win') crowd(.6); } };

      // ---------- foreground helpers (they draw on #sc-fg) ----------
      const F = (x, y, w, h, c) => { f.fillStyle = c; f.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
      function ellF(cx, cy, rx, ry, c) { const ctx = drawingFg ? f : g; ctx.fillStyle = c; ry = Math.max(1, Math.round(ry)); for (let y = -ry; y <= ry; y++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))) + .5); ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }
      const F2 = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
      let drawingFg = false, shake = 0;

      // ---------- sound: quiet beds through the sound-effects volume ----------
      const SND = { on: false, stops: [], timer: 0, gain: null };
      function actx() { try { return typeof SFX !== 'undefined' && SFX._master ? [SFX._ctx() || (SFX._master(), SFX._ctx()), SFX._master()] : [null, null]; } catch (e) { return [null, null]; } }
      let NB = {};
      function noiseBuf(ctx, kind) { if (NB[kind]) return NB[kind]; const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return (NB[kind] = b); }
      function bed(kind, type, fq, q, vol, lfo) {
        const [ctx] = actx(); if (!ctx || !SND.gain) return () => {};
        const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx, kind); s.loop = true;
        const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = fq; fl.Q.value = q;
        const gn = ctx.createGain(); gn.gain.value = vol; s.connect(fl); fl.connect(gn); gn.connect(SND.gain); s.start();
        let o = null; if (lfo) { o = ctx.createOscillator(); o.frequency.value = lfo[0]; const og = ctx.createGain(); og.gain.value = vol * lfo[1]; o.connect(og); og.connect(gn.gain); o.start(); }
        return () => { try { s.stop(); o && o.stop(); } catch (e) {} };
      }
      function blip(f1, f2, d, vol, type = 'sine', at = 0) {
        const [ctx] = actx(); if (!ctx || !SND.gain || !SND.on) return;
        const t = ctx.currentTime + at, o = ctx.createOscillator(), gn = ctx.createGain();
        o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
        gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + Math.min(.02, d / 4)); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(gn); gn.connect(SND.gain); o.start(t); o.stop(t + d + .05);
      }
      function burst(d, fq, vol, type = 'bandpass', q = 1, at = 0) {
        const [ctx] = actx(); if (!ctx || !SND.gain || !SND.on) return;
        const t = ctx.currentTime + at, s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx, 'white');
        const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = fq; fl.Q.value = q;
        const gn = ctx.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
        s.connect(fl); fl.connect(gn); gn.connect(SND.gain); s.start(t); s.stop(t + d + .05);
      }
      function crowd(k = 1) { burst(1.6, 520, .12 * k, 'bandpass', .6); burst(1.2, 900, .06 * k, 'bandpass', .8, .15); for (let i = 0; i < 5 * k; i++) burst(.05, 2000 + Math.random() * 1500, .03 * k, 'bandpass', 3, .2 + i * .12); }
      function howl() { blip(340, 520, 1.1, .05, 'sawtooth'); blip(520, 420, 1.6, .04, 'sawtooth', 1); }
      function fanfare() { [523, 659, 784, 1047].forEach((fq, i) => blip(fq, fq, .18, .04, 'triangle', i * .12)); }
      function fireworks() { ST.fw = (ST.fw || []).concat(Array.from({ length: 3 }, (_, i) => ({ x: W * (.25 + i * .25), y: H * .25 + (i % 2) * 10, t: performance.now() / 1000 + i * .3, c: ['#F5B041', '#2DD4BF', '#FB7185'][i] }))); for (let i = 0; i < 3; i++) burst(.4, 300, .08, 'lowpass', .7, .3 + i * .3); }
      function soundStart() {
        soundStop(); if (TEST() || !cur || !cur.sound) return;
        const [ctx, master] = actx(); if (!ctx || !master) return;
        try { SND.gain = ctx.createGain(); SND.gain.gain.value = 0; SND.gain.connect(master); SND.gain.gain.linearRampToValueAtTime(.55, ctx.currentTime + 2); SND.stops = cur.sound(curVar) || []; SND.on = true; } catch (e) { return; }
        SND.timer = setInterval(() => { if (!SND.on) return; const on = SFX.isOn() && !document.hidden; try { SND.gain.gain.value = on ? .55 : 0; } catch (e) {} if (on && cur && cur.tick) try { cur.tick(curVar); } catch (e) {} }, 250);
      }
      function soundStop() { SND.on = false; clearInterval(SND.timer); SND.stops.forEach((s) => s()); SND.stops = []; if (SND.gain) { try { SND.gain.disconnect(); } catch (e) {} SND.gain = null; } }

      // ---------- set-up, size, loop ----------
      function ensureCanvas() {
        if (bg) return;
        bg = document.createElement('canvas'); bg.id = 'sc-bg'; bg.setAttribute('aria-hidden', 'true');
        fg = document.createElement('canvas'); fg.id = 'sc-fg'; fg.setAttribute('aria-hidden', 'true');
        document.body.prepend(bg); document.body.appendChild(fg);
        g = bg.getContext('2d'); f = fg.getContext('2d');
        lm = document.createElement('canvas'); lg = lm.getContext('2d');
        cache = document.createElement('canvas'); cg = cache.getContext('2d');
        addEventListener('pointermove', (e) => { TX = (e.clientX / innerWidth - .5) * 2; TY = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
        addEventListener('resize', () => { if (cur) { size(); paintCache(); } });
      }
      function size() {
        const ar = innerWidth / Math.max(1, innerHeight); H = PHONE() ? 200 : 180; W = Math.max(110, Math.min(520, Math.round(H * ar)));
        for (const c of [bg, fg, lm, cache]) { c.width = W; c.height = H; }
        for (const k of Object.keys(ST)) delete ST[k];
      }
      function paintCache() {
        if (!cur || !cur.bg) return; const keep = g; g = cg; cg.clearRect(0, 0, W, H);
        try { cur.bg(curVar); } catch (e) { console.warn('scene', e); }
        g = keep;
      }
      function draw(now) {
        const t = (now - t0) / 1000;
        PX += (TX - PX) * .05; PY += (TY - PY) * .05;
        g.setTransform(1, 0, 0, 1, 0, 0);
        if (shake > .05) { g.translate((Math.random() - .5) * shake * 4 | 0, (Math.random() - .5) * shake * 4 | 0); shake *= .9; }
        g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.drawImage(cache, 0, 0);
        try { cur.frame && cur.frame(t, curVar); cur.shade && cur.shade(t, curVar); } catch (e) { console.warn('scene', e); }
        // fireworks (Landlord wins)
        if (ST.fw) { const n = now / 1000; ST.fw = ST.fw.filter((w) => n - w.t < 1.6); for (const w of ST.fw) { const a = n - w.t; if (a < 0) continue; for (let i = 0; i < 14; i++) { const ang = i / 14 * 6.28; R(w.x + Math.cos(ang) * a * 26, w.y + Math.sin(ang) * a * 26 + a * a * 8, 2, 2, w.c); } } }
        // light map: ambient colour, lamps added on top, then multiplied over the picture
        lg.globalCompositeOperation = 'source-over'; lg.fillStyle = `rgb(${typeof cur.amb === 'function' ? cur.amb(curVar) : cur.amb || '200,200,200'})`; lg.fillRect(0, 0, W, H);
        lg.globalCompositeOperation = 'lighter';
        try { cur.lights && cur.lights(t, curVar); } catch (e) {}
        if (flash > .02) { addLight(W / 2, H / 2, W, flashC, flash * .6); flash *= .94; }
        g.globalCompositeOperation = 'multiply'; g.drawImage(lm, 0, 0); g.globalCompositeOperation = 'source-over';
        try { cur.post && cur.post(t, curVar); } catch (e) {}
        // foreground (computers only)
        f.clearRect(0, 0, W, H);
        if (cur.fg && !PHONE()) { drawingFg = true; try { cur.fg(t, curVar); } catch (e) {} drawingFg = false; const k = H / innerHeight; f.clearRect(0, 0, 640 * k, 64 * k); f.clearRect(0, H - 80 * k, 260 * k, 80 * k); for (const r of fixedBoxes(now)) f.clearRect((r.left - 6) * k, (r.top - 6) * k, (r.width + 12) * k, (r.height + 14) * k); }
      }
      // panels that float over the game (players list, your cards...): the foreground (posts, branches) never covers them
      let fbT = -1e9, fbR = [];
      function fixedBoxes(now) {
        if (now - fbT < 500) return fbR; fbT = now; fbR = [];
        for (const el of document.querySelectorAll('#gs-body > .grid > div, #tt-hand, #gs-body .panel')) {
          if (getComputedStyle(el).position !== 'fixed') continue; const r = el.getBoundingClientRect(); if (r.width && r.height) fbR.push(r);
        }
        return fbR;
      }
      function loop(now) {
        raf = 0; if (!cur || cur.noDraw) return;
        if (document.hidden) { raf = requestAnimationFrame(loop); return; }
        const step = PHONE() ? 50 : 33;
        if (now - last >= step) { last = now; draw(now); }
        raf = requestAnimationFrame(loop);
      }

      // which scene belongs on screen now
      function want() {
        const b = document.body; if (!b.classList.contains('in-game')) return null;
        const id = b.dataset.game || (typeof activeView !== 'undefined' && activeView === 'naval' ? 'naval' : '');
        if (!id || !SCENE_OF[id]) return null;
        const key = SCENE_OF[id], sc = S[key]; return { id, key, v: sc.variant ? sc.variant(id) : '' };
      }
      function sync() {
        const w = want(), b = document.body;
        if (!w) { if (cur) stop(); return; }
        if (cur && curKey === w.key && curVar === w.v) return;
        stop(); cur = S[w.key]; curKey = w.key; curVar = w.v;
        if (cur.noDraw) { soundStart(); return; }
        ensureCanvas(); size(); paintCache(); t0 = performance.now();
        b.classList.add('sc-on'); b.dataset.scene = w.key;
        draw(performance.now());
        if (!STILL()) raf = requestAnimationFrame(loop);
        else if (!TEST()) { const id = setInterval(() => { if (cur && curKey === w.key) draw(performance.now()); else clearInterval(id); }, 1000); }
        soundStart();
      }
      function stop() {
        if (raf) cancelAnimationFrame(raf); raf = 0; soundStop();
        cur = null; curKey = ''; curVar = '';
        document.body.classList.remove('sc-on'); delete document.body.dataset.scene;
        for (const k of Object.keys(ST)) delete ST[k];
      }
      new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-game'] });
      document.addEventListener('ps-table', sync);
      if (window.TABLES && TABLES.set) { const o = TABLES.set; TABLES.set = function () { const r = o.apply(this, arguments); setTimeout(sync, 0); return r; }; }
      // sound needs a tap first (browsers block it before): start it on the first tap if a scene is on
      addEventListener('pointerdown', () => { if (cur && !SND.on) soundStart(); }, { passive: true });

      // ---------- big moments ----------
      function react(kind) { if (!cur) return; try { if (cur.react) { const keep = SND.on; cur.react(kind); } else flash = .5; } catch (e) {} if (STILL() && cur && !cur.noDraw) draw(performance.now()); }
      if (typeof funMoment === 'function') { const o = funMoment; funMoment = function (s, opt) { const r = o.apply(this, arguments); if (!(typeof NP !== 'undefined' && NP.catchup)) react('fun'); return r; }; window.funMoment = funMoment; }
      if (typeof gameNote === 'function') { const o = gameNote; gameNote = function () { const r = o.apply(this, arguments); if (!(typeof NP !== 'undefined' && NP.catchup)) react('note'); return r; }; window.gameNote = gameNote; }
      if (typeof gameResult === 'function') { const o = gameResult; gameResult = function (opt) { const r = o.apply(this, arguments); const win = opt && /win|won|victory|champion|first/i.test(opt.title || '') && !/lose|lost/i.test(opt.title || ''); react(win ? 'win' : 'end'); return r; }; window.gameResult = gameResult; }

      window.SCENES = { sync, react, get key() { return curKey; }, get variant() { return curVar; }, list: SCENE_OF, _draw: () => cur && !cur.noDraw && draw(performance.now()) };
      setTimeout(sync, 0);
    })();
