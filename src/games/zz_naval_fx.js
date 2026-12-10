    /* =========================================================================
       SEA BATTLE AT DUSK (Dec 2026, Inna approved prototypes/round18/sea-battle.html)
       Draws over the base page's Sea Battle (offline and Sea Battle Online, which borrows the same views):
       - #ngx-bg: dusk sky, sun, moving sea, warships firing on the horizon, gulls (behind the page)
       - #ngx-rail: a ship's deck rail in front, computers only
       - a pixel canvas inside every board (.ngx-cv): moving water, real ships with wakes, fire, oil, fog on the enemy sea
       - #ngx-fx: shells flying across the screen, explosions, splashes, smoke rising off burning ships
       The game rules stay in the base page; it calls NGX.fire(side, r, c) when a shot leaves and waits the returned ms,
       so the result lands with the shell. Shots that arrive without that call (the other player online) get their own
       shell and are shown when it lands. Under webdriver it draws ~2 still frames a second and no shells
       (window.__scenesFx turns everything on).
       ========================================================================= */
    (() => {
      const N = 10, CS = 16, BP = 160, BGS = 4, FS = 3;
      const TEST = () => !!navigator.webdriver && !window.__scenesFx;
      const CALM = () => TEST() || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      const WIDE = () => innerWidth >= 1024;
      const rnd = (a, b) => a + Math.random() * (b - a);
      let now = performance.now(), on = false;

      /* ---------- sounds (through the site's sound effects switch) ---------- */
      const T = (o) => { try { SFX.tone(o); } catch (e) {} }, Nz = (o) => { try { SFX.noise(o); } catch (e) {} };
      try {
        SFX.def('ngxGun', () => { Nz({ type: 'lowpass', f1: 2200, f2: 200, d: .32, v: .5 }); T({ f1: 120, f2: 45, d: .3, v: .4 }); });
        SFX.def('ngxFar', () => { Nz({ type: 'lowpass', f1: 300, f2: 50, d: 1.4, v: .2 }); T({ f1: 55, f2: 30, d: 1.1, v: .16 }); });
        SFX.def('ngxGull', () => { [0, .2].forEach((w) => { T({ type: 'triangle', f1: 1650, f2: 1150, t: w, d: .15, v: .03 }); T({ type: 'triangle', f1: 1250, f2: 1600, t: w + .15, d: .09, v: .02 }); }); });
      } catch (e) {}
      const snd = (n) => { if (!TEST()) try { SFX.play(n); } catch (e) {} };

      /* ---------- canvases ---------- */
      function mk(id, cls) { let c = document.getElementById(id); if (!c) { c = document.createElement('canvas'); c.id = id; c.className = cls || ''; document.body.appendChild(c); } return c; }
      let bg, bgc, rail, rc, fx, fc;
      function ensure() {
        if (bg) return;
        bg = mk('ngx-bg'); bgc = bg.getContext('2d');
        rail = mk('ngx-rail'); rc = rail.getContext('2d');
        fx = mk('ngx-fx'); fc = fx.getContext('2d');
        resize();
      }

      /* ---------- the boards ---------- */
      const SID = { carrier: 0, battleship: 1, cruiser: 2, submarine: 3, destroyer: 4 };
      function hash(s) { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }
      function boardOf(host) {
        const b = host && host.querySelector('.ocean-board'); if (!b) return null;
        let cv = b.querySelector(':scope > .ngx-cv');
        if (!cv) {
          cv = document.createElement('canvas'); cv.className = 'ngx-cv'; cv.width = cv.height = BP; b.prepend(cv);
          const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
          b._ngx = { cv, ctx, img: ctx.createImageData(BP, BP), shown: null, fly: {}, landed: {}, el: b };
        }
        return b._ngx;
      }
      const SHOTS = (k) => { try { return k === 'me' ? ng.enemyShots : ng.playerShots; } catch (e) { return null; } };

      function drawWater(B, t, enemy) {
        const d = B.img.data;
        const deep = enemy ? [9, 34, 58] : [13, 58, 92], lite = enemy ? [26, 70, 98] : [40, 112, 150];
        for (let y = 0; y < BP; y++) {
          const sy = Math.sin(y * .21 + t * .6) * 1.6;
          for (let x = 0; x < BP; x++) {
            const v = Math.sin(x * .32 + t * 1.5 + sy) + Math.sin(y * .45 - t * 1.15 + x * .08) * .8;
            const k = (v > 1.3 ? 3 : v > .45 ? 2 : v > -.6 ? 1 : 0) * .2;
            let R = deep[0] + (lite[0] - deep[0]) * k, G = deep[1] + (lite[1] - deep[1]) * k, Bc = deep[2] + (lite[2] - deep[2]) * k;
            if (x % 16 === 0 || y % 16 === 0) { R += 16; G += 20; Bc += 24; }
            const i = (y * BP + x) * 4; d[i] = R; d[i + 1] = G; d[i + 2] = Bc; d[i + 3] = 255;
          }
        }
        B.ctx.putImageData(B.img, 0, 0);
      }

      // ship pixel art, drawn along x then turned for upright ships; s = a base-page ship {id, size, r, c, orient, sunk}
      function drawShip(ctx, s, t, dead, ghost, mine) {
        const L = s.size * CS, seed = hash(s.id) % 10, flip = hash(s.id + 'f') % 2 === 1, h = s.orient !== 'V';
        ctx.save();
        if (h) ctx.translate(s.c * CS, s.r * CS); else { ctx.translate((s.c + 1) * CS, s.r * CS); ctx.rotate(Math.PI / 2); }
        if (flip) { ctx.translate(L, 0); ctx.scale(-1, 1); }
        if (ghost) ctx.globalAlpha = .55;
        const P = (x, y, w, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, hh); };
        if (mine && !dead && !ghost && window.LOOKS && LOOKS.drawShipSkin(ctx, s.size, t)) { ctx.restore(); return; }   // your ships from Rewards
        const kind = s.id in SID ? s.id : (['destroyer', 'cruiser', 'cruiser', 'battleship', 'carrier'][s.size - 1] || 'cruiser');
        const sub = kind === 'submarine';
        const C = dead ? { o: '#0d0907', h: '#2a221d', d: '#3a2f27', k: '#1a1411', l: '#4a3a2e' }
          : sub ? { o: '#141c24', h: '#4a5866', d: '#5d6c7a', k: '#2b3640', l: '#7f8e9c' }
            : { o: '#1a232d', h: '#7d8a97', d: '#a3afbb', k: '#3b4754', l: '#c9d3dc' };
        const bob = dead || ghost ? 0 : Math.round(Math.sin(t * 1.6 + seed) * .55);
        const cy = 8 + bob, base = sub ? 3 : 5;
        if (!dead && !ghost) {
          for (let i = 0; i < 9; i++) {
            const sp = Math.floor(i / 2) + 1, f = Math.sin(t * 7 + i * 1.3 + seed);
            if (f > -.3) { P(-i, cy - sp, 1, 1, 'rgba(235,248,255,.8)'); P(-i, cy + sp - 1, 1, 1, 'rgba(235,248,255,.8)'); }
            if (f > .5 && i < 5) P(-i, cy - 1 + (i & 1), 1, 1, 'rgba(235,248,255,.55)');
          }
          const bw = Math.sin(t * 5 + seed) > 0 ? 1 : 0;
          P(L - 4, cy - 3 - bw, 2, 1, 'rgba(235,248,255,.75)'); P(L - 4, cy + 2 + bw, 2, 1, 'rgba(235,248,255,.75)');
        }
        for (let x = 1; x < L - 1; x++) {
          const fb = L - 2 - x, hh = fb < 7 ? Math.max(1, Math.round(base * fb / 7)) : x < 3 ? base - 1 : base;
          P(x, cy - hh - 1, 1, hh * 2 + 2, C.o); P(x, cy - hh, 1, hh * 2, C.h);
          if (hh > 2) P(x, cy - hh, 1, 1, C.l);
        }
        if (sub) {
          P(5, cy - 1, L - 14, 2, C.d);
          P(Math.round(L * .45), cy - 2, 6, 4, C.o); P(Math.round(L * .45) + 1, cy - 1, 4, 2, C.l);
        } else if (kind === 'carrier') {
          P(3, cy - 4, L - 11, 8, dead ? '#2a221d' : '#56616c');
          for (let x = 5; x < L - 10; x += 5) P(x, cy, 3, 1, dead ? '#3a2f27' : '#e8e2cf');
          const ix = Math.round(L * .55);
          P(ix, cy - 6, 9, 3, C.o); P(ix + 1, cy - 5, 7, 2, C.d); P(ix + 2, cy - 5, 1, 1, '#0b1624'); P(ix + 5, cy - 5, 1, 1, '#0b1624');
          if (!dead) [[10, cy - 3], [24, cy + 1], [44, cy - 3]].forEach(([x, y]) => { P(x, y, 4, 1, '#c9d3dc'); P(x + 1, y - 1, 1, 3, '#c9d3dc'); });
        } else {
          P(4, cy - 2, L - 12, 4, C.d);
          const tur = s.size >= 4 ? [.16, .7, .84] : s.size === 3 ? [.2, .75] : [.72];
          tur.forEach((f) => {
            const x = Math.round(L * f) - 2;
            P(x, cy - 2, 4, 4, C.o); P(x + 1, cy - 1, 2, 2, C.k);
            P(x + 4, cy - 1, s.size >= 4 ? 4 : 3, 1, C.o); if (s.size >= 4) P(x + 4, cy, 4, 1, C.o);
          });
          const bx = Math.round(L * .42);
          P(bx - 1, cy - 4, 8, 8, C.o); P(bx, cy - 3, 6, 6, C.l); P(bx + 1, cy - 2, 4, 1, '#0b1624'); P(bx + 2, cy + 1, 2, 2, C.k);
        }
        ctx.restore();
      }
      function flame(ctx, cx, cy, t, seed, small) {
        const n = small ? 4 : 7, max = small ? 3 : 6;
        for (let i = 0; i < n; i++) {
          const hh = Math.round((2 + (Math.sin(t * 10 + seed * 3 + i * 1.7) + 1) * (max / 2)) * (1 - Math.abs(i - (n - 1) / 2) / (n * .75)));
          for (let k = 0; k < hh; k++) { ctx.fillStyle = k < hh * .35 ? '#FFF3B0' : k < hh * .7 ? '#F5B041' : '#E8572A'; ctx.fillRect(cx - (n >> 1) + i, cy + 2 - k, 1, 1); }
        }
      }
      function corners(ctx, x, y, o, col) {
        ctx.fillStyle = col; const L = 4, a = x - o, b = y - o, e = x + 16 + o, f = y + 16 + o;
        ctx.fillRect(a, b, L, 1); ctx.fillRect(a, b, 1, L); ctx.fillRect(e - L, b, L, 1); ctx.fillRect(e - 1, b, 1, L);
        ctx.fillRect(a, f - 1, L, 1); ctx.fillRect(a, f - L, 1, L); ctx.fillRect(e - L, f - 1, L, 1); ctx.fillRect(e - 1, f - L, 1, L);
      }
      // fog texture for the enemy sea
      const fog = document.createElement('canvas'); fog.width = fog.height = 40;
      (() => {
        const c = fog.getContext('2d'), d = c.createImageData(40, 40), v = [];
        for (let i = 0; i < 1600; i++) v.push(Math.random());
        for (let p = 0; p < 3; p++) { const w = v.slice(); for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += w[((y + dy + 40) % 40) * 40 + (x + dx + 40) % 40]; v[y * 40 + x] = s / 9; } }
        for (let i = 0; i < 1600; i++) { const a = Math.max(0, (v[i] - .47) * 9); d.data[i * 4] = 170; d.data[i * 4 + 1] = 196; d.data[i * 4 + 2] = 214; d.data[i * 4 + 3] = Math.min(255, a * 255) & 0xC0; }
        c.putImageData(d, 0, 0);
      })();

      // what the board shows: the game's shots, but a shot only appears once its shell has landed
      function sync(B, shots, side) {
        if (!shots) return;
        const flat = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) flat.push(shots[r][c] || '');
        if (!B.shown || B.side !== side || (typeof NP !== 'undefined' && NP.catchup) || CALM()) { B.shown = flat.slice(); B.side = side; return; }
        const sunkNow = [];
        for (let i = 0; i < N * N; i++) {
          const want = flat[i], have = B.shown[i];
          if (want === have) continue;
          if (!want) { B.shown[i] = ''; continue; }                       // a new game
          if (want === 'pend') { B.shown[i] = 'pend'; continue; }
          if (have === 'hit' || have === 'pend' || B.landed[i] > now - 3000) {   // the shell is already down
            B.shown[i] = want; land(B, i, want, side, sunkNow); continue;
          }
          if (B.fly[i]) continue;                                         // still in the air
          // a shot nobody announced (the other player online): send a shell, show it when it lands
          const tgt = cellPt(B, i), from = side === 'me' ? gunPt('foe') : gunPt('me');
          if (!tgt || !from) { B.shown[i] = want; land(B, i, want, side, sunkNow); continue; }
          B.fly[i] = 1;
          const d = launch(from, tgt, () => { B.fly[i] = 0; B.landed[i] = performance.now(); });
          B.fly[i] = { t0: performance.now(), dur: d };
        }
        sunkNow.forEach((i, k) => setTimeout(() => { const p = cellPt(B, i); if (p) { explode(p, true); shake = Math.max(shake, 8); } }, 200 + k * 170));
      }
      function land(B, i, st, side, sunkNow) {
        const p = cellPt(B, i); if (!p) return;
        if (st === 'miss') splashFx(p);
        else if (st === 'hit' || st === 'sunk') {
          if (st === 'sunk') sunkNow.push(i); else explode(p, false);
          if (side === 'me') { shake = 12; redFlash(); } else shake = Math.max(shake, 6);
        }
      }

      function drawBoard(B, t, side) {
        const ctx = B.ctx, enemy = side === 'foe';
        drawWater(B, t, enemy);
        let ships = [];
        try { ships = enemy ? ng.enemyShips : ng.playerShips; } catch (e) {}
        const over = typeof ng !== 'undefined' && ng.phase === 'gameover';
        const sh = B.shown || [];
        // oil under sunk ships
        ships.forEach((s) => {
          if (!s.sunk || (enemy && !s.cells.every((c) => sh[c.r * N + c.c] === 'sunk'))) return;
          s.cells.forEach((cl, j) => {
            const x = cl.c * CS, y = cl.r * CS;
            ctx.fillStyle = 'rgba(4,8,12,.6)';
            for (let k = 0; k < 6; k++) ctx.fillRect(x + ((j * 5 + k * 7) % 9) - 3, y + ((j * 3 + k * 5) % 9) - 3, 14, 14);
            if (Math.sin(t * 2 + j + cl.r) > .6) { ctx.fillStyle = 'rgba(45,212,191,.35)'; ctx.fillRect(x + 2 + (j * 3) % 10, y + 13, 3, 1); }
            if (Math.sin(t * 1.7 + j * 2) > .7) { ctx.fillStyle = 'rgba(245,176,65,.3)'; ctx.fillRect(x + 9, y + 2 + (j * 5) % 10, 2, 1); }
          });
        });
        // misses: a ripple, then a buoy
        for (let i = 0; i < N * N; i++) {
          if (sh[i] !== 'miss') continue;
          const x = (i % N) * CS + 8, y = Math.floor(i / N) * CS + 8, a = B.landed[i] ? (now - B.landed[i]) / 1000 : 9;
          if (a < 1.6) {
            const rad = 2 + a * 7; ctx.fillStyle = `rgba(230,246,255,${(1 - a / 1.6) * .8})`;
            for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2; ctx.fillRect(Math.round(x + Math.cos(an) * rad), Math.round(y + Math.sin(an) * rad), 1, 1); }
          }
          const pu = Math.sin(t * 2.4 + i) > 0 ? 1 : 0;
          ctx.fillStyle = 'rgba(230,246,255,.35)'; ctx.fillRect(x - 3 - pu, y - 3 - pu, 6 + pu * 2, 6 + pu * 2);
          ctx.fillStyle = '#0d2236'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#F7F4EC'; ctx.fillRect(x - 1, y - 1, 2, 2);
        }
        // ships: yours always, theirs once sunk (and the ones you never found when the game is over)
        ships.forEach((s) => {
          if (!enemy) drawShip(ctx, s, t, s.sunk && s.cells.every((c) => sh[c.r * N + c.c] === 'sunk'), false, true);
          else if (s.sunk && s.cells.every((c) => sh[c.r * N + c.c] === 'sunk')) drawShip(ctx, s, t, true);
          else if (over && !s.sunk) drawShip(ctx, s, t, false, true);
        });
        // hits: scorch and fire
        for (let i = 0; i < N * N; i++) {
          if (sh[i] !== 'hit' && sh[i] !== 'sunk') continue;
          const x = (i % N) * CS, y = Math.floor(i / N) * CS;
          ctx.fillStyle = 'rgba(10,6,4,.75)'; ctx.fillRect(x + 4, y + 5, 8, 6); ctx.fillRect(x + 6, y + 3, 4, 10);
          if (sh[i] === 'hit') flame(ctx, x + 8, y + 8, t, i); else if (i % 3 === 0) flame(ctx, x + 8, y + 8, t, i, true);
        }
        if (enemy) {
          ctx.globalAlpha = .26;
          const ox = Math.floor((t * 3) % 160), oy = Math.floor((t * 1.2) % 160);
          for (let a = -1; a <= 0; a++) for (let b = -1; b <= 0; b++) ctx.drawImage(fog, 0, 0, 40, 40, ox + a * 160, oy + b * 160, 160, 160);
          ctx.globalAlpha = 1;
        }
        // shells on their way + online shots waiting for an answer: closing corners
        for (let i = 0; i < N * N; i++) {
          if (!(B.fly[i] || sh[i] === 'pend' || (B.lock && B.lock[i]))) continue;
          // a flying shell: the corners close in step with the flight and blink just before impact; waiting online: they pulse
          const f = B.fly[i];
          if (f && f.dur) { const a = Math.min(1, (performance.now() - f.t0) / f.dur); if (a > .8 && Math.sin(t * 40) < 0) continue; const o = Math.round(7 * (1 - a)); corners(ctx, (i % N) * CS, Math.floor(i / N) * CS, o - 1, enemy ? '#F5B041' : '#FB7185'); continue; }
          const o = Math.round(6 * (.5 + .5 * Math.sin(t * 9)));
          corners(ctx, (i % N) * CS, Math.floor(i / N) * CS, o - 1, enemy ? '#F5B041' : '#FB7185');
        }
      }

      /* ---------- sky + sea behind the page ---------- */
      let bw = 0, bh = 0, hz = 0, sky = null, seaImg = null, sunX = 0, sunR = 8, clouds = [], gulls = [], hships = [];
      const SKY = [[0, [6, 17, 34]], [.45, [18, 52, 86]], [.72, [56, 104, 128]], [.86, [196, 128, 76]], [.95, [233, 163, 84]], [1, [247, 206, 120]]];
      const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      function skyAt(f) { for (let i = 1; i < SKY.length; i++) if (f <= SKY[i][0]) { const [a, ca] = SKY[i - 1], [b, cb] = SKY[i], k = (f - a) / (b - a); return ca.map((v, j) => v + (cb[j] - v) * k); } return SKY[SKY.length - 1][1]; }
      function resize() {
        if (!bg) return;
        bw = Math.ceil(innerWidth / BGS); bh = Math.ceil(innerHeight / BGS);
        bg.width = bw; bg.height = bh; hz = Math.round(bh * (innerWidth < 760 ? .2 : .36));
        sunX = Math.round(bw * (innerWidth < 760 ? .78 : .87)); sunR = Math.max(6, Math.round(bh * .045));
        sky = document.createElement('canvas'); sky.width = bw; sky.height = Math.max(1, hz);
        const sc = sky.getContext('2d'), d = sc.createImageData(bw, Math.max(1, hz)), bands = 24, pal = [];
        for (let i = 0; i <= bands; i++) pal.push(skyAt(i / bands));
        for (let y = 0; y < hz; y++) for (let x = 0; x < bw; x++) {
          const th = BAYER[(y & 3) * 4 + (x & 3)] / 16; let col = pal[Math.min(bands, Math.floor(y / hz * bands + th))];
          const dx = x - sunX, dy = y - hz, dist = Math.sqrt(dx * dx + dy * dy * 1.3);
          if (dist < sunR) col = [255, 236, 170]; else if (dist < sunR + 2) col = [250, 200, 110];
          else if (dist < sunR * 3 && th < (1 - dist / (sunR * 3)) * .6) col = col.map((v, j) => v + ([250, 190, 100][j] - v) * .35);
          const i = (y * bw + x) * 4; d.data[i] = col[0]; d.data[i + 1] = col[1]; d.data[i + 2] = col[2]; d.data[i + 3] = 255;
        }
        sc.putImageData(d, 0, 0);
        seaImg = bgc.createImageData(bw, Math.max(1, bh - hz));
        clouds = []; for (let i = 0; i < Math.max(5, bw / 45); i++) clouds.push({ x: Math.random() * bw, y: rnd(hz * .25, hz * .8), w: Math.round(rnd(14, 40)), sp: rnd(.4, 1.2) });
        gulls = []; for (let i = 0; i < 3; i++) gulls.push({ x: Math.random() * bw, y: rnd(hz * .2, hz * .7), sp: rnd(3, 6), ph: Math.random() * 6 });
        hships = [{ x: bw * .12, sp: .25, len: 22, ft: -9 }, { x: bw * .38, sp: -.18, len: 16, ft: -9 }, { x: bw * .7, sp: .12, len: 19, ft: -9 }];
        fx.width = Math.ceil(innerWidth / FS); fx.height = Math.ceil(innerHeight / FS);
        rail.width = Math.ceil(innerWidth / 4); rail.height = 30;
      }
      let mx = .5;
      addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth; }, { passive: true });
      function drawBg(t, dt) {
        bgc.drawImage(sky, 0, 0);
        const par = Math.round((mx - .5) * 4);
        clouds.forEach((c) => {
          c.x += c.sp * dt; if (c.x > bw + 50) c.x = -50;
          const x = Math.round(c.x) + par, y = Math.round(c.y);
          bgc.fillStyle = '#1d3a55'; bgc.fillRect(x, y, c.w, 2); bgc.fillRect(x + 4, y - 1, c.w - 10, 1);
          bgc.fillStyle = '#d98f55'; bgc.fillRect(x + 2, y + 2, c.w - 4, 1);
          bgc.fillStyle = '#8a6a5a'; bgc.fillRect(x + 6, y - 2, Math.max(2, c.w - 18), 1);
        });
        const d = seaImg.data, sh = bh - hz;
        for (let y = 0; y < sh; y++) {
          const f = y / sh, fr = .9 - .62 * f, sp = .7 + f * 1.4, wob = Math.sin(y * 1.3 + t * .5) * 2;
          const br = 60 - 52 * f, bgr = 104 - 78 * f, bb = 128 - 86 * f, refW = 2 + f * bw * .07;
          for (let x = 0; x < bw; x++) {
            const v = Math.sin(x * fr * .5 + t * sp + wob);
            let R = br, G = bgr, B = bb;
            if (v > .78) { R += 22; G += 30; B += 34; } else if (v < -.86) { R -= 10; G -= 12; B -= 12; }
            const dx = Math.abs(x - sunX);
            if (dx < refW && v > -.2 + dx / refW * 1.1) { const k = 1 - f * .7; R += (247 - R) * k; G += (196 - G) * k; B += (110 - B) * k; }
            const i = (y * bw + x) * 4; d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255;
          }
        }
        bgc.putImageData(seaImg, 0, hz);
        hships.forEach((s) => {
          s.x += s.sp * dt; if (s.x > bw + 30) s.x = -30; if (s.x < -30) s.x = bw + 30;
          const x = Math.round(s.x), y = hz;
          bgc.fillStyle = '#0c1826';
          bgc.fillRect(x, y - 2, s.len, 2); bgc.fillRect(x + 2, y - 3, s.len - 5, 1);
          bgc.fillRect(x + Math.round(s.len * .4), y - 6, 4, 3); bgc.fillRect(x + Math.round(s.len * .45), y - 8, 1, 2); bgc.fillRect(x + Math.round(s.len * .72), y - 4, 3, 1);
          const a = t - s.ft;
          if (a >= 0 && a < .18) { bgc.fillStyle = '#FFF3B0'; bgc.fillRect(x + s.len - 2, y - 5, 3, 2); bgc.fillStyle = 'rgba(245,176,65,.5)'; bgc.fillRect(x + s.len - 4, y - 7, 7, 6); }
          if (a > .1 && a < 3) { bgc.fillStyle = `rgba(60,70,80,${.5 * (1 - a / 3)})`; const r = Math.round(1 + a * 2); bgc.fillRect(x + s.len - 1 - r + Math.round(a * 3), y - 6 - Math.round(a * 3) - r, r * 2, r * 2); }
        });
        gulls.forEach((g) => {
          g.x += g.sp * dt; if (g.x > bw + 10) { g.x = -10; g.y = rnd(hz * .2, hz * .7); }
          const x = Math.round(g.x), y = Math.round(g.y + Math.sin(t + g.ph) * 2), up = Math.sin(t * 7 + g.ph) > 0;
          bgc.fillStyle = '#0b1624'; bgc.fillRect(x + 2, y, 1, 1);
          bgc.fillRect(x, y + (up ? -1 : 1), 2, 1); bgc.fillRect(x + 3, y + (up ? -1 : 1), 2, 1);
        });
      }
      let nextFar = 0, nextGull = 0;
      function ambience(t) {
        if (!nextFar) { nextFar = t + 3; nextGull = t + 7; }
        if (t > nextFar) { const s = hships[Math.floor(Math.random() * hships.length)]; s.ft = t; setTimeout(() => on && snd('ngxFar'), 900); nextFar = t + rnd(5, 10); }
        if (t > nextGull) { snd('ngxGull'); nextGull = t + rnd(9, 18); }
      }
      function drawRail(t) {
        rc.clearRect(0, 0, rail.width, 30);
        const ox = Math.round(-20 + (mx - .5) * -14), bob = Math.round(Math.sin(t * .9));
        const P = (x, y, w, h, c) => { rc.fillStyle = c; rc.fillRect(x + ox, y + bob, w, h); }, W = rail.width + 60;
        for (let px = 0; px < W; px += 26) for (let x = 0; x < 26; x++) { const sag = Math.round(Math.sin(x / 26 * Math.PI) * 4); P(px + x, 13 + sag, 1, 1, '#c9a46a'); P(px + x, 14 + sag, 1, 1, '#6b4f2c'); }
        for (let px = 0; px < W; px += 26) { P(px - 2, 6, 5, 18, '#050E18'); P(px - 1, 7, 3, 16, '#6b4a2b'); P(px - 1, 7, 1, 16, '#8f6840'); }
        P(0, 4, W, 5, '#050E18'); P(0, 5, W, 3, '#7a5534'); P(0, 5, W, 1, '#b08250');
        P(0, 22, W, 8, '#050E18'); P(0, 23, W, 7, '#3b2a1c'); for (let x = 0; x < W; x += 13) P(x, 23, 1, 7, '#2a1d13'); P(0, 23, W, 1, '#5a3f27');
        const lx = 26 * 12 + 6, ly = 12;
        for (let a = 0; a < 40; a++) { const an = a / 40 * Math.PI * 2; for (let rr = 4; rr <= 6; rr++) P(lx + Math.round(Math.cos(an) * rr), ly + Math.round(Math.sin(an) * rr), 1, 1, (Math.floor(a / 5) % 2) ? '#F7F4EC' : '#FB7185'); }
        P(lx - 1, ly - 9, 2, 3, '#c9a46a');
        const nx = Math.round(rail.width * .78 / 26) * 26 + 6, fl = Math.sin(t * 9) > .4;
        P(nx - 3, 9, 7, 8, '#050E18'); P(nx - 2, 10, 5, 6, fl ? '#FFE7A0' : '#F5B041'); P(nx - 1, 7, 3, 2, '#050E18');
        rc.fillStyle = 'rgba(245,176,65,.15)'; rc.fillRect(nx - 8 + ox, 4 + bob, 17, 18);
        // the chat corner and the game bar stay clear
        rc.clearRect(0, 30 - 80 * 30 / 96, 260 / 4, 30);
      }

      /* ---------- shells, explosions, splashes, smoke ---------- */
      let parts = [], shells = [], shake = 0;
      function part(o) { if (parts.length < 900) parts.push(Object.assign({ age: 0, g: 0, sz: 1, grow: 0, drag: 0 }, o)); }
      function cellPt(B, i) {
        const b = B.el.getBoundingClientRect(); if (!b.width) return null;
        const w = b.width / N; return { x: b.left + ((i % N) + .5) * w, y: b.top + (Math.floor(i / N) + .5) * w, w };
      }
      const host = (k) => document.querySelector(k === 'me' ? '#ng-player-grid .ocean-board' : '#ng-enemy-grid .ocean-board');
      function gunPt(side) {
        const el = host(side); if (!el || !el._ngx) return null; const b = el.getBoundingClientRect(); if (!b.width) return null;
        if (side === 'foe') return { x: b.left + rnd(.15, .85) * b.width, y: b.top + rnd(.1, .5) * b.height };
        let live = []; try { live = ng.playerShips.filter((s) => !s.sunk); } catch (e) {}
        const s = live[Math.floor(Math.random() * live.length)];
        if (!s) return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
        const cl = s.cells[Math.floor(s.cells.length / 2)];
        return cellPt(el._ngx, cl.r * N + cl.c);
      }
      function launch(from, to, done) {
        const dist = Math.hypot(to.x - from.x, to.y - from.y), dur = Math.min(1.15, .6 + dist / 1500);
        shells.push({ from, to, t0: performance.now(), dur: dur * 1000, h: 60 + dist * .28, done });
        // gun at once; the whistle falls for exactly the flight and stops on impact (the hit / splash sound comes from the game)
        snd('ngxGun');
        if (!TEST()) T({ f1: 1500, f2: 380, t: .06, a: Math.max(.1, dur - .1), d: .04, v: .045 });
        shake = Math.max(shake, 2.5);
        for (let i = 0; i < 14; i++) part({ x: from.x, y: from.y, vx: rnd(-90, 90), vy: rnd(-160, -20), life: rnd(.15, .35), col: ['#FFF3B0', '#F5B041', '#E8572A'][i % 3], sz: 2 });
        for (let i = 0; i < 8; i++) part({ x: from.x, y: from.y, vx: rnd(-30, 30), vy: rnd(-50, -15), life: rnd(.8, 1.4), col: 'smoke', sz: 2, grow: 4, drag: 1 });
        return dur * 1000;
      }
      function explode(p, big) {
        part({ x: p.x, y: p.y, vx: 0, vy: 0, life: .12, col: '#FFFFFF', sz: big ? 26 : 18, flash: 1 });
        for (let i = 0; i < (big ? 60 : 36); i++) { const a = Math.random() * Math.PI * 2, s = rnd(60, big ? 300 : 220); part({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, g: 420, life: rnd(.35, .9), col: ['#FFF3B0', '#F5B041', '#FB7185', '#E8572A'][i % 4], sz: (rnd(1, 3) | 0) || 1, drag: .8 }); }
        for (let i = 0; i < (big ? 18 : 10); i++) part({ x: p.x + rnd(-8, 8), y: p.y + rnd(-8, 8), vx: rnd(-25, 25), vy: rnd(-60, -20), life: rnd(1.2, 2.2), col: 'smoke', sz: 3, grow: 6, drag: .6 });
        for (let i = 0; i < 6; i++) part({ x: p.x, y: p.y, vx: rnd(-120, 120), vy: rnd(-260, -120), g: 600, life: rnd(.6, 1), col: '#2b2522', sz: 2, drag: .2 });
      }
      function splashFx(p) {
        for (let i = 0; i < 34; i++) part({ x: p.x + rnd(-6, 6), y: p.y, vx: rnd(-55, 55), vy: rnd(-340, -120), g: 820, life: rnd(.5, .9), col: ['#F7F4EC', '#BFE8FF', '#7CC6E8'][i % 3], sz: (rnd(1, 3) | 0) || 1 });
        for (let i = 0; i < 10; i++) part({ x: p.x + rnd(-10, 10), y: p.y, vx: rnd(-20, 20), vy: rnd(-30, -10), life: rnd(.6, 1), col: 'mist', sz: 3, grow: 5, drag: 1 });
      }
      function redFlash() {
        let h = document.getElementById('ngx-red');
        if (!h) { h = document.createElement('div'); h.id = 'ngx-red'; document.body.appendChild(h); }
        h.style.transition = 'none'; h.style.opacity = '.2';
        requestAnimationFrame(() => requestAnimationFrame(() => { h.style.transition = 'opacity .6s'; h.style.opacity = '0'; }));
      }
      let lastSmoke = 0;
      function burnSmoke(t) {
        if (t - lastSmoke < .09) return; lastSmoke = t;
        document.querySelectorAll('#ng-player-grid .ocean-board, #ng-enemy-grid .ocean-board').forEach((el) => {
          const B = el._ngx; if (!B || !B.shown) return;
          for (let i = 0; i < N * N; i++) {
            const st = B.shown[i]; if (st !== 'hit' && st !== 'sunk') continue;
            if (Math.random() > (st === 'sunk' ? .1 : .3)) continue;
            const p = cellPt(B, i); if (!p) continue;
            part({ x: p.x + rnd(-3, 3), y: p.y - p.w * .15, vx: rnd(8, 22), vy: rnd(-46, -26), life: rnd(1.6, 2.8), col: st === 'sunk' ? 'dark' : 'smoke', sz: 2, grow: 7, drag: .2 });
            if (st === 'hit' && Math.random() < .2) part({ x: p.x + rnd(-4, 4), y: p.y, vx: rnd(-10, 20), vy: rnd(-70, -40), life: rnd(.3, .6), col: '#F5B041', sz: 1 });
          }
        });
      }
      function drawFx(dt) {
        fc.clearRect(0, 0, fx.width, fx.height);
        shells = shells.filter((s) => {
          const k = Math.min(1, (performance.now() - s.t0) / s.dur);
          const x = s.from.x + (s.to.x - s.from.x) * k, y = s.from.y + (s.to.y - s.from.y) * k - s.h * 4 * k * (1 - k);
          const gx = s.from.x + (s.to.x - s.from.x) * k, gy = s.from.y + (s.to.y - s.from.y) * k;
          fc.fillStyle = 'rgba(5,14,24,' + (.15 + .35 * k).toFixed(2) + ')'; fc.fillRect(Math.round(gx / FS) - 1, Math.round(gy / FS), 3, 1);
          part({ x, y, vx: rnd(-6, 6), vy: rnd(-10, 0), life: .5, col: 'trail', sz: 1, grow: 2 });
          fc.fillStyle = '#050E18'; fc.fillRect(Math.round(x / FS) - 1, Math.round(y / FS) - 1, 3, 3);
          fc.fillStyle = '#FFE7A0'; fc.fillRect(Math.round(x / FS), Math.round(y / FS) - 1, 1, 1);
          if (k >= 1) { try { s.done(); } catch (e) {} return false; }
          return true;
        });
        parts = parts.filter((p) => {
          p.age += dt; if (p.age >= p.life) return false;
          p.vy += p.g * dt; if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          const a = 1 - p.age / p.life, sz = Math.max(1, Math.round(p.sz + p.grow * (p.age / p.life)));
          let col = p.col;
          if (col === 'smoke') col = `rgba(${70 + 40 * a | 0},${74 + 40 * a | 0},${80 + 40 * a | 0},${.55 * a})`;
          else if (col === 'dark') col = `rgba(22,20,20,${.5 * a})`;
          else if (col === 'trail') col = `rgba(200,200,190,${.45 * a})`;
          else if (col === 'mist') col = `rgba(220,240,250,${.5 * a})`;
          else fc.globalAlpha = p.flash ? a : Math.min(1, a * 1.6);
          fc.fillStyle = col;
          const s = p.flash ? Math.round(p.sz * (1.2 - a * .4)) : sz;
          fc.fillRect(Math.round(p.x / FS - s / 2), Math.round(p.y / FS - s / 2), s, s);
          fc.globalAlpha = 1;
          return true;
        });
        shake *= Math.pow(.02, dt);
        const v = document.getElementById('ng-battle-view');
        if (v) v.style.transform = shake > .4 ? `translate(${rnd(-shake, shake).toFixed(1)}px,${rnd(-shake, shake).toFixed(1)}px)` : '';
      }

      /* ---------- called by the base page when a shot leaves ---------- */
      // side 'me' = I fire at the enemy sea; 'foe' = the computer fires at my fleet. Returns how long to wait (ms).
      function fire(side, r, c) {
        if (!on || CALM()) return 0;
        const el = host(side === 'me' ? 'foe' : 'me'); const B = el && el._ngx;
        const from = gunPt(side), i = r * N + c, to = B && cellPt(B, i);
        if (!B || !from || !to) return 0;
        const d = launch(from, to, () => { B.fly[i] = 0; B.landed[i] = performance.now(); });
        B.fly[i] = { t0: performance.now(), dur: d };
        return Math.round(d);
      }

      /* ---------- loop ---------- */
      function visible(id) { const v = document.getElementById(id); return !!(v && !v.classList.contains('hidden') && v.offsetParent); }
      function active() { return document.body.classList.contains('in-game') && (visible('ng-battle-view') || visible('ng-setup-view')); }
      let last = performance.now(), acc = 0, stillAt = 0;
      function loop(ts) {
        requestAnimationFrame(loop);
        const dt = Math.min(.05, (ts - last) / 1000); last = ts; now = ts;
        const want = active();
        if (want !== on) {
          on = want; document.body.classList.toggle('ngx-on', on);
          if (on) { ensure(); resize(); } else { parts = []; shells = []; }
        }
        if (!on || document.hidden) return;
        const t = ts / 1000;
        if (TEST()) { if (ts - stillAt < 500) return; stillAt = ts; }
        acc += dt;
        if (acc >= 1 / 30 || TEST()) {
          const step = Math.min(.2, acc); acc = 0;
          drawBg(t, step * 30 * .03); if (WIDE()) drawRail(t);
          [['#ng-player-grid', 'me'], ['#ng-enemy-grid', 'foe'], ['#ng-setup-grid', 'setup']].forEach(([sel, side]) => {
            const h = document.querySelector(sel); if (!h || !h.offsetParent) return;
            const B = boardOf(h); if (!B) return;
            if (side === 'setup') { drawWater(B, t, false); return; }
            sync(B, SHOTS(side), side); drawBoard(B, t, side);
          });
          if (!TEST()) { ambience(t); burnSmoke(t); }
        }
        drawFx(dt);
      }
      addEventListener('resize', () => { if (on) resize(); });
      window.NGX = { fire, get on() { return on; }, get anim() { return on && !CALM(); } };
      requestAnimationFrame(loop);
    })();
