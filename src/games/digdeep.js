    /* =========================================================================
       DIG DEEP — Dec 2026, Inna ("can we do something like krillion"; our own game, prototype prototypes/round14).
       Each prompt ("Name a fruit that is red"): type ONE answer. The fewer players who think of it, the deeper your drill
       digs (meters = 120 x ln(100 / share %)). Solo: TODAY'S DIG (7 prompts, the same for everyone, once a day per
       language, streaks) or Practice. Tables (2-8, computer players): the same prompts for everyone, everyone answers at
       once (S.collect); an answer two players both gave digs half. Prompts: digdeep_prompts_en/vi.js (window.DIG_P).
       Real players' answers move the shares (NET.digCounts / digSubmit, backend/digdeep.sql); solo only, so a table's
       screens always agree.
       ========================================================================= */
    (function digDeepGame() {
      const ABORT = { a: 1 };
      const DAY0 = Date.UTC(2026, 11, 7);   // Dig #1 = Dec 7 2026 (the player's own calendar day)
      const BOTS = [['Luna', '🦉'], ['Bao', '🐻'], ['Minh', '🐸'], ['Kai', '🦈'], ['Mai', '🐼'], ['Leo', '🦁'], ['Ivy', '🐙']];
      const T = (en, v) => (typeof LANG !== 'undefined' && LANG.code === 'vi' ? v : en);
      const $ = (id) => document.getElementById(id);
      let G = null;

      /* ---------- prompts and answers ---------- */
      const CACHE = {};
      function prompts(lang) {
        if (CACHE[lang]) return CACHE[lang];
        // the first lists (DIG_P) + the later files (DIG_P2: extra answers for old prompts, then new prompts)
        const more = ((window.DIG_P2 || {})[lang]) || {}, add = more.add || {};
        const raw = (((window.DIG_P || {})[lang]) || []).concat(more.new || []);
        const parse = (list) => list.split(',').map((x) => {
          const i = x.lastIndexOf(':'), name = x.slice(0, i).trim(), rest = x.slice(i + 1).split('/');
          return { name, p: Math.max(0.01, parseFloat(rest[0]) || 0.01), alias: rest.slice(1).map((s) => s.trim()).filter(Boolean) };
        }).filter((e) => e.name);
        return (CACHE[lang] = raw.map(([id, q, list]) => {
          const a = parse(list);
          if (add[id]) {
            const have = new Set(); a.forEach((e) => [e.name].concat(e.alias).forEach((n) => have.add(norm(n))));
            parse(add[id]).forEach((e) => { if (!have.has(norm(e.name))) { a.push(e); have.add(norm(e.name)); } });
          }
          return { id, q, a };
        }));
      }
      const norm = (s) => String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
      function lev(a, b) {
        const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9;
        let p = Array.from({ length: n + 1 }, (_, j) => j);
        for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
        return p[n];
      }
      // the list entry a typed answer means (spelling slips, plurals and "a / the / con / trái..." are fine), or null
      function find(pr, txt) {
        const t0 = norm(txt); if (!t0) return null;
        const tries = [t0, t0.replace(/^(a|an|the|some|con|cai|trai|qua|mon|chiec|nhung|cac) /, '')].filter((x, i, a) => x && a.indexOf(x) === i);
        // exact spelling first (Vietnamese words can differ only by their accents: cỏ / cờ, dê / dế)
        const raw = (x) => String(x || '').toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim(), r0 = raw(txt);
        for (const e of pr.a) for (const nm of [e.name].concat(e.alias)) { const r = raw(nm); if (r === r0 || r + 's' === r0) return e; }
        let best = null, bd = 9;
        for (const t of tries) for (const e of pr.a) {
          for (const nm of [e.name].concat(e.alias).map(norm)) {
            if (nm === t || nm + 's' === t || nm + 'es' === t || nm === t + 's') return e;
            const d = lev(nm, t), ok = nm.length >= 8 ? 2 : nm.length >= 4 ? 1 : 0;
            if (d <= ok && d < bd) { bd = d; best = e; }
          }
        }
        return best;
      }
      const meters = (p) => Math.max(0, Math.round(120 * Math.log(100 / Math.max(0.02, p))));
      const RARE = [[10, 'COMMON', 'PHỔ BIẾN', '#9DB4CC', '⬜'], [3, 'UNCOMMON', 'ÍT GẶP', '#2DD4BF', '🟦'], [0.5, 'RARE', 'HIẾM', '#34D399', '🟩'], [0.1, 'VERY RARE', 'RẤT HIẾM', '#F5B041', '🟨'], [0, 'LEGENDARY', 'HUYỀN THOẠI', '#FB7185', '🟥']];
      const rare = (p) => RARE.find((r) => p >= r[0]);
      const pctTxt = (p) => (p >= 1 ? Math.round(p) : p >= 0.1 ? p.toFixed(1) : '<0.1') + '%';
      const cap = (s) => (G && G.lang === 'vi' ? s.charAt(0).toUpperCase() + s.slice(1) : s.replace(/(^|[\s-])\S/g, (c) => c.toUpperCase()));

      /* ---------- today's dig ---------- */
      function dayNo(d) { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DAY0) / 86400000) + 1; }
      function dailySet(lang, day) {
        const all = prompts(lang), per = 7, cyc = Math.max(1, Math.floor(all.length / per));
        const c = Math.floor((day - 1) / cyc), k = ((day - 1) % cyc + cyc) % cyc;
        const order = seeded(0x5eed + c * 7919 + (lang === 'vi' ? 104729 : 0)).shuffle(all);
        return order.slice(k * per, k * per + per);
      }
      // the share of players for each answer: the built-in guess, moved towards what real players answered
      function shares(pr) {
        const live = G && G.live && G.live[pr.id], K = 40;
        return pr.a.map((e) => {
          if (!live || !live.total) return e.p;
          return Math.max(0.01, ((live.a[e.name.toLowerCase()] || 0) + e.p / 100 * K) / (live.total + K) * 100);
        });
      }

      /* ---------- the earth ---------- */
      const LAYERS = [ // from depth (m), name EN, name VI, base, dark, light, speck
        [0, 'TOPSOIL', 'ĐẤT MẶT', '#7A4B26', '#5E3A1E', '#93603A', '#4A2E18'],
        [400, 'CLAY', 'ĐẤT SÉT', '#A0562F', '#7E4224', '#B86C42', '#C98A4B'],
        [1100, 'STONE', 'TẦNG ĐÁ', '#5E6E82', '#46536A', '#7A8BA0', '#3A4658'],
        [2200, 'CRYSTAL CAVES', 'HANG PHA LÊ', '#2A3550', '#1C2540', '#3A4868', '#2DD4BF'],
        [3500, 'MAGMA ROCK', 'ĐÁ MAGMA', '#3A1E1E', '#2A1414', '#5A2A22', '#F5B041'],
        [5000, 'GEM CORE', 'LÕI ĐÁ QUÝ', '#1A1030', '#120A24', '#2A1C44', '#FB7185'],
      ];
      const LAYER_END = 7000;
      // what you are called by how deep you got (one per layer)
      const TITLES = [['Backyard Digger', 'Thợ Đào Sân Sau'], ['Mud Explorer', 'Nhà Thám Hiểm Bùn'], ['Rock Breaker', 'Kẻ Phá Đá'], ['Cave Diver', 'Thợ Lặn Hang Động'], ['Lava Driller', 'Thợ Khoan Dung Nham'], ['Core Legend', 'Huyền Thoại Lõi Đất']];
      // treasures buried along the way: dig past one to collect it (album in gstat('digdeep').tre)
      const TRE = [
        ['coin', 'OLD COIN', 'ĐỒNG XU CỔ', 0, ['..aaa..', '.abbba.', 'abbcbba', 'abbcbba', '.abbba.', '..aaa..'], { a: '#8A5A12', b: '#F5B041', c: '#FFF1B8' }],
        ['bone', 'BIG BONE', 'KHÚC XƯƠNG', 0, ['a.....a', 'ab...ba', '.bbbbb.', 'ab...ba', 'a.....a'], { a: '#B5AFA3', b: '#F7F4EC' }],
        ['key', 'RUSTY KEY', 'CHÌA KHÓA GỈ', 0, ['.aa....', 'a..aaaa', 'a..a.a.', '.aa....'], { a: '#C97B3A' }],
        ['pot', 'CLAY POT', 'HŨ ĐẤT CỔ', 1, ['..aaa..', '.abbba.', 'abbbbba', 'accccca', 'abbbbba', '.aaaaa.'], { a: '#5E3A1E', b: '#C9763F', c: '#F5B041' }],
        ['arrow', 'STONE ARROWHEAD', 'MŨI TÊN ĐÁ', 1, ['...a...', '..aba..', '.abbba.', '.abbba.', '..aca..', '..aca..'], { a: '#2A2A30', b: '#7A8090', c: '#7A4B26' }],
        ['shell', 'FOSSIL SHELL', 'HÓA THẠCH ỐC', 2, ['.aaaa..', 'a.bbba.', 'a.b..ba', 'a.b.a.a', 'a..bb.a', '.aaaaa.'], { a: '#E3CFA0', b: '#8A7A5A' }],
        ['skull', 'DINO SKULL', 'SỌ KHỦNG LONG', 2, ['.aaaaa.', 'abbbbba', 'abcbcba', 'abbbbba', '.babab.'], { a: '#B5AFA3', b: '#F7F4EC', c: '#050E18' }],
        ['crystal', 'CAVE CRYSTAL', 'PHA LÊ HANG', 3, ['...a...', '..aba..', '.abcba.', '.abcba.', '.abbba.', '..aaa..'], { a: '#1F9D8A', b: '#2DD4BF', c: '#C9FFF5' }],
        ['geode', 'GEODE', 'HỐC THẠCH ANH', 3, ['.aaaaa.', 'abbbbba', 'abcdcba', 'abdcdba', 'abbbbba', '.aaaaa.'], { a: '#6E6E78', b: '#3A4868', c: '#FB7185', d: '#FFC2CC' }],
        ['obsid', 'OBSIDIAN', 'ĐÁ VỎ CHAI', 4, ['..aa...', '.abba..', 'abbcba.', '.abbbba', '..abba.', '...aa..'], { a: '#050E18', b: '#2A2A3A', c: '#9DB4CC' }],
        ['opal', 'FIRE OPAL', 'NGỌC LỬA', 4, ['..aaa..', '.abcba.', 'abcdcba', '.abcba.', '..aaa..'], { a: '#7E2A12', b: '#F5B041', c: '#FB7185', d: '#FFF1B8' }],
        ['ruby', 'RUBY', 'HỒNG NGỌC', 5, ['.aaaaa.', 'abbcbba', '.abbba.', '..aba..', '...a...'], { a: '#6E1020', b: '#FB7185', c: '#FFC2CC' }],
        ['diamond', 'DIAMOND', 'KIM CƯƠNG', 5, ['.aaaaa.', 'abcbcba', '.abbba.', '..aba..', '...a...'], { a: '#9DB4CC', b: '#F7F4EC', c: '#C9FFF5' }],
        ['star', 'STAR GEM', 'NGỌC SAO', 5, ['...a...', '..aba..', 'aabcbaa', '.abbba.', '.ab.ba.', 'a.....a'], { a: '#8A5A12', b: '#F5B041', c: '#FFF1B8' }],
      ];
      const treName = (t) => T(t[1], t[2]);
      function treSVG(t, off) {
        let r = '';
        t[4].forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = t[5][row[x]]; if (c) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${off ? '#24425F' : c}"/>`; } });
        return `<svg viewBox="-1 -1 9 8" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
      }
      // deep answers (uncommon or rarer) in a row multiply the depth; the last prompt digs double
      const DEEP = 10, hotMult = (h) => (h >= 4 ? 1.5 : h === 3 ? 1.25 : h === 2 ? 1.1 : 1);
      const layerAt = (m) => { let L = LAYERS[0]; for (const l of LAYERS) if (m >= l[0]) L = l; return L; };
      const layerName = (m) => { const L = layerAt(m); return T(L[1], L[2]); };
      const layerIdx = (m) => LAYERS.indexOf(layerAt(m));
      const titleOf = (m) => { const t = TITLES[layerIdx(m)]; return T(t[0], t[1]); };
      const u32 = (h) => { const n = parseInt(h.slice(1), 16); return (0xFF << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
      const PAL = LAYERS.map((l) => l.slice(3).map(u32));
      const C = { sky: u32('#3B6EA8'), sky2: u32('#6FA3D8'), grass: u32('#34D399'), grass2: u32('#1F9D55'), ink: u32('#050E18'), hole: u32('#0A0F18'), wall: u32('#1A2230'), mark: u32('#8D9BAA'),
        body: u32('#F5B041'), hi: u32('#FFD27A'), glass: u32('#2DD4BF'), white: u32('#F7F4EC'), steel: u32('#7A8BA0'), steel2: u32('#C9D6E3'), other: u32('#9DB4CC'), other2: u32('#C9D6E3'), fever: u32('#FB7185'), best: u32('#F5B041'), glint: u32('#FFFFFF') };
      const TRE32 = TRE.map((t) => { const o = {}; for (const k in t[5]) o[k] = u32(t[5][k]); return o; });
      const PX = 4, PPM = 0.06;   // screen pixels per canvas pixel; canvas pixels per metre
      const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      function fit() {
        const box = $('dd-earth'); if (!box || !G) return;
        const w = Math.max(40, Math.ceil(box.clientWidth / PX)), h = Math.max(40, Math.ceil(box.clientHeight / PX));
        if (box.width === w && box.height === h && G.img) return;
        box.width = w; box.height = h; G.ctx = box.getContext('2d'); G.img = G.ctx.createImageData(w, h); G.buf = new Uint32Array(G.img.data.buffer); G.dirty = true;
      }
      function draw(t) {
        const W = G.img.width, H = G.img.height, b = G.buf, me = G.dig[G.me];
        const dy = Math.round(H * 0.36), top = Math.round(me.shown * PPM) - dy;
        for (let y = 0; y < H; y++) {
          const wy = top + y, row = y * W;
          if (wy < 0) { const c = wy >= -2 ? C.grass2 : wy < -40 ? C.sky : C.sky2; b.fill(c, row, row + W); continue; }
          if (wy < 3) { b.fill(wy < 2 ? C.grass : C.grass2, row, row + W); continue; }
          const P = PAL[LAYERS.indexOf(layerAt(wy / PPM))];
          for (let x = 0; x < W; x++) {
            const r = hash(x >> 1, wy >> 1);
            b[row + x] = r < 0.10 ? P[1] : r > 0.94 ? P[2] : r > 0.935 && hash(x, wy) < 0.25 ? P[3] : P[0];
          }
        }
        const rect = (x, y, w, h, c) => { x |= 0; y |= 0; const x0 = Math.max(0, x), x1 = Math.min(W, x + w), y0 = Math.max(0, y), y1 = Math.min(H, y + h); for (let yy = y0; yy < y1; yy++) b.fill(c, yy * W + x0, yy * W + x1); };
        for (const l of LAYERS) { const y = Math.round(l[0] * PPM) - top; if (l[0] > 0 && y >= 0 && y < H - 1) for (let x = 0; x < W; x += 2) rect(x, y + (hash(x, l[0]) < 0.5 ? 0 : 1), 2, 1, C.ink); }
        for (let m = 500; m < 12000; m += 500) { const y = Math.round(m * PPM) - top; if (y > 0 && y < H) rect(W - 6, y, 6, 1, C.mark); }
        // your best depth ever: a dashed gold line
        if (G.best > 0) { const y = Math.round(G.best * PPM) - top; if (y > 0 && y < H) for (let x = 0; x < W; x += 6) rect(x, y, 3, 1, C.best); }
        // treasures still buried in your path (a glint now and then)
        const mx = G.colX(G.me, W);
        G.tre.forEach((tr, k) => {
          if (tr.got) return;
          const t0 = TRE[tr.k], P32 = TRE32[tr.k], y = Math.round(tr.m * PPM) - top - 3, x = mx - 3 + tr.dx;
          if (y < -8 || y > H) return;
          t0[4].forEach((row, yy) => { for (let xx = 0; xx < row.length; xx++) { const c = P32[row[xx]]; if (c) rect(x + xx, y + yy, 1, 1, c); } });
          if (((t / 120 + k * 7) | 0) % 9 === 0) { rect(x + 1, y + 1, 1, 1, C.glint); rect(x - 1, y - 1, 1, 1, C.glint); }
        });
        // one tunnel + drill per player (yours in the middle)
        G.dig.forEach((d, i) => {
          const cx = G.colX(i, W), mine = i === G.me, yb = Math.round(d.shown * PPM) - top, ty = Math.max(0, -top);
          if (yb > ty) { rect(cx - 5, ty, 10, yb - ty, C.hole); rect(cx - 5, ty, 1, yb - ty, C.wall); rect(cx + 4, ty, 1, yb - ty, C.wall); }
          const moving = d.goal - d.shown > 1 || (mine && t - (G.rev || 0) < 140), j = moving ? ((t / 50) | 0) % 2 : 0, y0 = yb - 14 + j;
          const D = (x, y, w, h, c) => rect(cx + x, y0 + y, w, h, c);
          D(-7, 0, 14, 9, C.ink); D(-6, 1, 12, 7, mine ? (d.hot >= 3 && ((t / 90) | 0) % 2 ? C.fever : C.body) : C.other); D(-6, 1, 12, 2, mine ? C.hi : C.other2); D(-3, 2, 6, 3, C.glass); D(-2, 2, 2, 1, C.white);
          D(-5, 9, 10, 2, C.ink); D(-4, 9, 8, 1, C.steel);
          const sp = moving ? ((t / 40) | 0) % 3 : 0;
          for (let k = 0; k < 5; k++) { const w = 9 - k * 2; D(-Math.ceil(w / 2), 11 + k, w, 1, (k + sp) % 2 ? C.steel2 : C.steel); }
          D(0, 16, 1, 1, C.steel2);
          if (moving && Math.random() < (d.goal - d.shown > 1 ? (layerIdx(d.shown) >= 2 ? 1 : 0.6) : 0.15)) G.dust.push({ x: cx + (Math.random() - 0.5) * 14, y: d.shown * PPM + 3, vx: (Math.random() - 0.5) * 0.8, vy: -Math.random() * 0.8, t: 30, c: PAL[LAYERS.indexOf(layerAt(d.shown))][3] });
        });
        if (G.sparks) { G.sparks.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.t--; rect(Math.round(p.x), Math.round(p.y - top), 1, 1, p.c); }); G.sparks = G.sparks.filter((p) => p.t > 0); }
        G.dust.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.t--; rect(Math.round(p.x), Math.round(p.y - top), 1, 1, p.c); });
        G.dust = G.dust.filter((p) => p.t > 0);
        G.ctx.putImageData(G.img, 0, 0);
      }
      function loop(tok) {
        let last = performance.now();
        const step = (t) => {
          if (!G || G.tok !== tok) return;
          const dt = Math.min(50, t - last); last = t;
          let moving = false;
          G.dig.forEach((d) => { if (d.shown < d.goal) { d.shown = Math.min(d.goal, d.shown + Math.max(1.2, (d.goal - d.shown) * 0.05) * dt / 16.7); moving = true; } });
          fit();
          if (G.img && (moving || G.dust.length || (G.sparks && G.sparks.length) || G.dirty || G.tre.some((x) => !x.got))) { G.dirty = false; draw(t); }
          const me = G.dig[G.me], dep = $('dd-dep'), lay = $('dd-layer');
          passEvents(me);
          if (dep) dep.textContent = Math.round(me.shown).toLocaleString('en-US') + ' m';
          if (lay) lay.textContent = me.shown < 2 ? T('GRASS', 'MẶT ĐẤT') : layerName(me.shown);
          if (moving && t - (G.lastRumble || 0) > 140) { G.lastRumble = t; SFX.play('ddDrill'); }
          gRaf(step);
        };
        gRaf(step);
      }
      /* ---------- moments while your drill goes down ---------- */
      const fx = () => !(typeof NP !== 'undefined' && NP.catchup);
      function wrapFx(cls) { const w = document.querySelector('.dd-wrap'); if (!w || !fx()) return; w.classList.remove(cls); void w.offsetWidth; w.classList.add(cls); }
      // big moments take turns (Inna's screenshot check: LEGENDARY + a layer banner + treasure labels used to pile up in one spot)
      function inTurn(hold, fn) {
        const now = Date.now(), wait = Math.max(0, (G.fxNext || 0) - now);
        G.fxNext = now + wait + hold; gTimeout(fn, wait); return wait;
      }
      function banner(txt, sub, kind) {
        if (!document.querySelector('.dd-wrap') || !fx()) return;
        inTurn(1900, () => {
          const w = document.querySelector('.dd-wrap'); if (!w) return;
          const old = w.querySelector('.dd-banner'); if (old) old.remove();
          const b = document.createElement('div'); b.className = 'dd-banner ' + (kind || ''); b.innerHTML = `<b class="pix">${txt}</b>${sub ? `<small>${sub}</small>` : ''}`;
          w.appendChild(b); gTimeout(() => b.remove(), 2300);
        });
      }
      function drillXY() {
        const cv = $('dd-earth'); if (!cv || !G.img) return null;
        const k = cv.clientWidth / cv.width; return { x: G.colX(G.me, cv.width) * k, y: Math.round(cv.height * 0.36) * k };
      }
      function passEvents(me) {
        if (!G.img) return;
        // treasures
        G.tre.forEach((tr) => {
          if (tr.got || me.shown < tr.m) return;
          tr.got = true; const t0 = TRE[tr.k], st = gstat('digdeep'); st.tre = st.tre || {};
          const isNew = !st.tre[t0[0]]; st.tre[t0[0]] = (st.tre[t0[0]] || 0) + 1; G.found.push(tr.k);
          const p = drillXY(), w = document.querySelector('.dd-wrap');
          if (p && w && fx()) {
            // treasure labels wait their turn with the banners, so they never sit on top of each other
            inTurn(1300, () => {
              const q = drillXY() || p;
              document.querySelectorAll('.dd-pop').forEach((o) => o.remove());
              const el = document.createElement('div'); el.className = 'dd-pop' + (isNew ? ' new' : '');
              el.style.left = q.x + 'px'; el.style.top = (q.y + 40) + 'px';
              el.innerHTML = `${treSVG(t0)}<span><b class="pix">${treName(t0)}</b>${isNew ? `<em class="pix">${T('NEW!', 'MỚI!')}</em>` : ''}</span>`;
              w.appendChild(el); gTimeout(() => el.remove(), 1900);
            });
          }
          for (let i = 0; i < 18; i++) G.sparks.push({ x: G.colX(G.me, G.img.width) + (Math.random() - 0.5) * 6, y: tr.m * PPM, vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 2.2, t: 34, c: TRE32[tr.k][Object.keys(TRE32[tr.k])[1] || 'a'] });
          if (fx()) SFX.play(isNew ? 'ddTreNew' : 'ddTre');
        });
        // breaking into a new layer
        const li = layerIdx(me.shown);
        if (li > G.li) {
          G.li = li;
          banner(T('BROKE INTO THE ', 'ĐÃ TỚI ') + layerName(me.shown) + '!', titleOf(me.shown).toUpperCase(), 'layer');
          wrapFx('dd-shake'); wrapFx('dd-flashy'); if (fx()) SFX.play('ddLayer');
        }
        // a new personal best
        if (!G.recordDone && G.best >= 300 && me.shown > G.best) { G.recordDone = true; banner(T('NEW RECORD!', 'KỶ LỤC MỚI!'), T('deeper than ever before', 'sâu hơn mọi lần trước'), 'rec'); if (fx()) SFX.play('ddRecord'); }
        // the "+N m" counter of this prompt
        if (G.gain) { const el = $('dd-gain'); if (el) el.textContent = '+' + Math.max(0, Math.min(G.gain.m, Math.round(me.shown - G.gain.from))).toLocaleString('en-US') + ' m'; }
        // how far to the next treasure
        const nx = G.tre.filter((x) => !x.got).sort((a, b) => a.m - b.m)[0], el = $('dd-nextfind');
        if (el) { const v = nx ? T('NEXT TREASURE ', 'KHO BÁU TIẾP ') + Math.max(0, Math.round(nx.m - me.shown)).toLocaleString('en-US') + ' m' : T('ALL TREASURES FOUND!', 'ĐÃ ĐÀO HẾT KHO BÁU!'); if (el.textContent !== v) el.textContent = v; }
      }
      function rareSnd(k) {   // 0 common ... 4 legendary
        const n = [[440], [523, 784], [523, 659, 988], [523, 659, 784, 1175], [523, 659, 784, 1046, 1318, 1568]][k];
        n.forEach((f, i) => SFX.tone({ type: 'square', f1: f, t: i * 0.07, d: 0.16, v: 0.1 }));
        if (k >= 3) SFX.tone({ type: 'triangle', f1: n[n.length - 1] * 2, t: n.length * 0.07, d: 0.5, v: 0.08, r: 0.3 });
        if (k >= 2) SFX.noise({ type: 'highpass', f1: 4000, t: 0.02, d: 0.25, v: 0.12 });
      }
      if (typeof SFX !== 'undefined' && SFX.def) {
        SFX.def('ddKey', () => { SFX.tone({ type: 'square', f1: 120 + Math.random() * 30, f2: 90, d: 0.04, v: 0.04 }); });
        SFX.def('ddRoll', () => { SFX.tone({ type: 'square', f1: 900, d: 0.025, v: 0.05 }); });
        SFX.def('ddTre', () => { [1318, 1760].forEach((f, i) => SFX.tone({ type: 'square', f1: f, t: i * 0.06, d: 0.1, v: 0.09 })); });
        SFX.def('ddTreNew', () => { [1046, 1318, 1568, 2093].forEach((f, i) => SFX.tone({ type: 'square', f1: f, t: i * 0.06, d: 0.12, v: 0.1 })); SFX.tone({ type: 'triangle', f1: 2637, t: 0.26, d: 0.4, v: 0.06, r: 0.3 }); });
        SFX.def('ddLayer', () => { SFX.noise({ type: 'lowpass', f1: 700, f2: 80, d: 0.5, v: 0.5 }); SFX.tone({ type: 'sine', f1: 90, f2: 40, d: 0.45, v: 0.3 }); [392, 523, 659].forEach((f, i) => SFX.tone({ type: 'square', f1: f, t: 0.15 + i * 0.08, d: 0.14, v: 0.08 })); });
        SFX.def('ddRecord', () => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => SFX.tone({ type: 'square', f1: f, t: i * 0.09, d: 0.16, v: 0.1 })); });
        SFX.def('ddBoom', () => { SFX.noise({ type: 'lowpass', f1: 400, f2: 60, d: 0.3, v: 0.5 }); SFX.tone({ type: 'sine', f1: 70, f2: 35, d: 0.3, v: 0.3 }); });
        SFX.def('ddDrill', () => { SFX.noise({ type: 'lowpass', f1: 500, f2: 200, d: 0.12, v: 0.12 }); SFX.tone({ type: 'sawtooth', f1: 95, f2: 70, d: 0.1, v: 0.05 }); });
        SFX.def('ddFind', () => { SFX.tone({ type: 'square', f1: 660, f2: 1320, d: 0.18, v: 0.12 }); SFX.tone({ type: 'square', f1: 990, f2: 1980, d: 0.16, v: 0.08, t: 0.08 }); });
        SFX.def('ddMiss', () => { SFX.tone({ type: 'square', f1: 300, f2: 100, d: 0.35, v: 0.12 }); });
        SFX.def('ddNope', () => { SFX.tone({ type: 'square', f1: 200, f2: 120, d: 0.14, v: 0.1 }); });
      }

      /* ---------- setup ---------- */
      function open(root) {
        const body = gameShell(root, mod, '', 'max-w-none');
        const def = typeof LANG !== 'undefined' && LANG.code === 'vi' ? 'vi' : 'en';
        setupScreen(body, mod, [
          { key: 'lang', label: 'PROMPTS IN', def, hero: true, hint: 'Everyone at the table gets the prompts in this language.', choices: [['en', '🇺🇸 English'], ['vi', '🇻🇳 Tiếng Việt']] },
          { key: 'mode', label: 'MODE', def: 'daily', local: true, when: (sel) => +sel.n === 1 || sel.net === 'here', hint: "Today's dig: the same 7 prompts for everyone, once a day. Practice: as many as you like.", choices: [['daily', "Today's dig"], ['practice', 'Practice']] },
          { key: 'pn', label: 'PROMPTS', def: 7, when: (sel) => !(sel.mode === 'daily' && (+sel.n === 1 || sel.net === 'here')), choices: [[5, '5'], [7, '7'], [10, '10']] },
          { key: 'secs', label: 'TIME TO ANSWER', def: 25, choices: [[20, '20 sec'], [25, '25 sec'], [30, '30 sec']] },
          { key: 'n', label: 'PLAYERS', def: 1, choices: [[1, 'Just me'], [2, '2'], [3, '3'], [4, '4'], [6, '6'], [8, '8']] },
          { key: 'lvl', label: 'COMPUTER LEVEL', def: 2, local: true, choices: [[1, 'Easy'], [2, 'Smart'], [3, 'Clever']] },
        ], (sel) => {
          const n = sel.net === 'here' ? 1 : Math.max(1, +sel.n || 1);
          start(body, sel, npLocal([{ name: profile.username, avatar: profile.avatar }].concat(BOTS.slice(0, n - 1).map(([name, avatar]) => ({ bot: true, name, avatar }))), sel));
        });
      }

      /* ---------- the game ---------- */
      function start(body, sel, S) {
        const lang = sel.lang === 'vi' ? 'vi' : 'en', solo = S.seats.length === 1 && !S.online;
        const daily = solo && sel.mode !== 'practice', day = dayNo();
        const st = gstat('digdeep'); st.daily = st.daily || {};
        G = { S, sel, lang, solo, daily, day: daily ? day : 0, me: S.online ? S.me : 0, secs: +sel.secs || 25, lvl: S.online ? (+sel.lvl || 2) : (+sel.lvl || 2), tok: ++GT.cur, dust: [], live: null, res: [], qi: -1 };
        G.list = daily ? dailySet(lang, day) : S.rng.shuffle(prompts(lang)).slice(0, Math.min(10, +sel.pn || 7));
        G.dig = S.seats.map((x, i) => ({ seat: i, name: x.name, av: x.avatar, total: 0, shown: 0, goal: 0, finds: [], hot: 0 }));
        G.best = st.deepest || 0; G.li = 0; G.found = []; G.sparks = [];
        // treasures for this game: 2-3 per layer at random depths (my path only; they don't change the score)
        const tr = seeded((S.seed || 7) ^ (day * 2654435761) ^ (lang === 'vi' ? 99 : 0) ^ (daily ? 0 : Date.now() & 0xffff));
        G.tre = [];
        LAYERS.forEach((L, li) => {
          const from = L[0] + 90, to = (LAYERS[li + 1] ? LAYERS[li + 1][0] : LAYER_END) - 90, pool = TRE.map((t, k) => k).filter((k) => TRE[k][3] === li);
          const n = li === 0 ? 3 : li >= 4 ? 2 : 2;
          for (let i = 0; i < n; i++) G.tre.push({ m: Math.round(from + (to - from) * (i + tr.random() * 0.8) / n), k: pool[tr.rnd(pool.length)], dx: tr.rnd(3) - 1 });
        });
        const n = G.dig.length;
        G.colX = (i, W) => { if (n === 1) return Math.round(W / 2); const order = G.dig.map((_, k) => k).filter((k) => k !== G.me); order.splice(Math.floor(order.length / 2), 0, G.me); const pos = order.indexOf(i); return Math.round(W * (pos + 1) / (n + 1)); };
        body.innerHTML = `<div class="dd-wrap" ${lang === 'vi' ? 'lang="vi"' : ''}>
          <canvas id="dd-earth" class="dd-earth"></canvas>
          <div class="dd-top">
            <div class="dd-chip logo"><small>${daily ? T('DAILY', 'HÔM NAY') : solo ? T('PRACTICE', 'LUYỆN TẬP') : T('TABLE', 'BÀN CHƠI')}</small><b class="pix">${daily ? T('DIG', 'LƯỢT') + ' #' + day : 'DIG DEEP'}</b></div>
            <div class="dd-chip depth"><small>${T('DEPTH', 'ĐỘ SÂU')}</small><b id="dd-dep" class="pix">0 m</b></div>
            <div class="dd-chip"><small>${T('PROMPTS', 'CÂU HỎI')}</small><div class="dd-dots" id="dd-dots"></div></div>
          </div>
          <div class="dd-layer pix" id="dd-layer"></div>
          <div class="dd-nextfind pix" id="dd-nextfind"></div>
          ${G.best > 0 ? `<div class="dd-best pix">${T('YOUR BEST', 'KỶ LỤC')} ${G.best.toLocaleString('en-US')} m</div>` : ''}
          <div class="dd-tags" id="dd-tags"></div>
          <div class="dd-panel" id="dd-panel"></div>
        </div>`;
        GT.started = true; GT.over = false;
        S.track();
        S.onLeft = (a) => { if (!G) return; const d = G.dig[a.s]; if (d) { d.name += ' (CPU)'; d.av = '🤖'; } tags(); };
        S.onCollect = (key, got) => { if (!G || key !== 'p' + G.qi) return; G.got = got; tags(); };
        npBar('');
        fit(); loop(G.tok);
        if (G.daily && st.daily[lang] && st.daily[lang].day === day) return doneToday(st.daily[lang]);
        run().catch((e) => { if (e !== ABORT) throw e; });
      }
      async function W(ms) { const t = G && G.tok; await gSleep(window.__fast ? Math.min(ms, 30) : ms); if (!G || G.tok !== t) throw ABORT; }
      function dots() {
        const el = $('dd-dots'); if (!el) return;
        const me = G.dig[G.me];
        el.innerHTML = G.list.map((_, i) => `<i class="${i < me.finds.length ? (me.finds[i] ? 'done' : 'miss') : i === G.qi ? 'now' : ''}"></i>`).join('');
      }
      function tags() {
        const el = $('dd-tags'); if (!el || !G) return;
        if (G.dig.length === 1) { el.innerHTML = `<div id="dd-seat-0" class="tg-seat dd-solo-tag"></div>`; return; }
        const rank = G.dig.slice().sort((a, b) => b.goal - a.goal);
        el.innerHTML = rank.map((d) => {
          const done = G.got && d.seat in G.got && !G.showing;
          return `<div id="dd-seat-${d.seat}" class="tg-seat">${nameTag({ av: d.av, name: d.seat === G.me ? T('You', 'Bạn') : d.name, sub: d.goal.toLocaleString('en-US') + ' m', me: d.seat === G.me, badge: done ? '✓' : undefined })}</div>`;
        }).join('');
      }
      async function run() {
        if (G.solo && typeof NET !== 'undefined' && NET.on && NET.digCounts) {
          $('dd-panel').innerHTML = `<p class="dd-wait">${T('Getting the latest answers...', 'Đang lấy câu trả lời mới nhất...')}</p>`;
          const tok = G.tok, rows = await Promise.race([NET.digCounts(G.lang, G.list.map((p) => p.id)), new Promise((r) => setTimeout(() => r(null), 3000))]);
          if (!G || G.tok !== tok) return;
          if (rows && rows.length) { G.live = {}; rows.forEach((r) => { const L = G.live[r.pid] = G.live[r.pid] || { total: +r.total || 0, a: {} }; const k = String(r.ans).toLowerCase(); L.a[k] = (L.a[k] || 0) + (+r.n || 0); }); }
        }
        if (G.solo) await intro();
        for (G.qi = 0; G.qi < G.list.length; G.qi++) { await ask(G.list[G.qi]); if (!G) return; }
        finish();
      }
      function intro() {
        return new Promise((res) => {
          const ex = (G.lang === 'vi' ? ['Phở', 35, 'Bánh canh ghẹ', 0.2] : ['Apple', 30, 'Rambutan', 0.3]);
          $('dd-panel').innerHTML = `<h2 class="dd-h pix">DIG DEEP</h2>
            <p class="dd-p">${G.daily ? T(`${G.list.length} prompts, ${G.secs} seconds each. Everyone gets the same ones today.`, `${G.list.length} câu, mỗi câu ${G.secs} giây. Hôm nay ai cũng nhận cùng các câu này.`) : T(`${G.list.length} prompts, ${G.secs} seconds each.`, `${G.list.length} câu, mỗi câu ${G.secs} giây.`)}</p>
            <div class="dd-how"><div><em>?</em>${T('Type ONE answer to each prompt. Spelling slips are fine.', 'Gõ MỘT câu trả lời cho mỗi câu. Sai chính tả chút không sao, không cần dấu.')}</div>
            <div><em>★</em>${T('The fewer people who think of your answer, the deeper you dig.', 'Càng ít người nghĩ ra câu trả lời của bạn, bạn càng đào sâu.')}</div>
            <div><em>🔥</em>${T('Deep answers in a row make your drill faster (up to x1.5). The last prompt digs DOUBLE.', 'Trả lời hiếm liên tiếp làm mũi khoan nhanh hơn (tới x1.5). Câu cuối đào GẤP ĐÔI.')}</div>
            <div><em>💎</em>${T(`${TRE.length} treasures are buried down there. Dig past them to collect them all.`, `Có ${TRE.length} loại kho báu chôn dưới lòng đất. Đào qua để sưu tầm đủ bộ.`)}</div>
            <div><em>m</em>${T(`"${ex[0]}" digs ${meters(ex[1])} m. "${ex[2]}" digs ${meters(ex[3])} m.`, `"${ex[0]}" đào ${meters(ex[1])} m. "${ex[2]}" đào ${meters(ex[3])} m.`)}</div></div>
            <button class="dd-btn wide pix" id="dd-go">${T('START DIGGING', 'BẮT ĐẦU ĐÀO')}</button>`;
          dots(); tags();
          $('dd-go').onclick = () => res();
          if (window.__fast) res();
        });
      }
      async function ask(pr) {
        const S = G.S, t = G.tok, key = 'p' + G.qi, me = G.dig[G.me];
        G.got = {}; G.showing = false; G.mineAns = undefined;
        dots(); tags();
        const fin = G.qi === G.list.length - 1 && G.list.length > 1, nextMult = hotMult(me.hot + 1);
        $('dd-panel').innerHTML = `<div class="dd-qn">${T('PROMPT', 'CÂU')} ${G.qi + 1} / ${G.list.length}</div>
          ${fin || me.hot ? `<div class="dd-tagrow">${fin ? `<span class="dd-x fin pix">${T('FINAL DRILL · DOUBLE DEPTH', 'MŨI KHOAN CUỐI · GẤP ĐÔI')}</span>` : ''}${me.hot ? `<span class="dd-x hot pix">🔥 ${T(`${me.hot} DEEP IN A ROW`, `${me.hot} CÂU HIẾM LIÊN TIẾP`)}${nextMult > 1 ? ` · ${T('NEXT', 'TIẾP')} x${nextMult}` : ''}</span>` : ''}</div>` : ''}
          <div class="dd-q">${esc(pr.q)}</div>
          <div class="dd-timer" id="dd-tm"><i id="dd-tmi" style="width:100%"></i></div>
          <form class="dd-row" id="dd-f"><input id="dd-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" placeholder="${T('Your answer...', 'Câu trả lời của bạn...')}"><button class="dd-btn pix" type="submit">${T('DIG', 'ĐÀO')}</button></form>
          <div class="dd-msg" id="dd-msg"></div>`;
        const inp = $('dd-in');
        inp.addEventListener('input', () => { if (!G) return; G.rev = performance.now(); G.dirty = true; if (performance.now() - (G.lastKey || 0) > 70) { G.lastKey = performance.now(); SFX.play('ddKey'); } });
        gTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 60);
        $('dd-f').onsubmit = (e) => {
          e.preventDefault();
          if (G.mineAns !== undefined || !S.mine(me.seat)) return;
          const v = inp.value; if (!v.trim()) return;
          const hit = find(pr, v);
          if (!hit) { inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad'); $('dd-msg').textContent = T(`"${v.trim()}" isn't on our list. Try another!`, `"${v.trim()}" không có trong danh sách. Thử câu khác!`); SFX.play('ddNope'); inp.select(); return; }
          G.mineAns = hit.name; inp.disabled = true;
          $('dd-msg').innerHTML = `<span class="ok">${T('Locked in', 'Đã chốt')}: <b>${esc(cap(hit.name))}</b>${G.dig.length > 1 ? ' · ' + T('waiting for the others...', 'đang chờ người khác...') : ''}</span>`;
          SFX.play('click');
          S.act({ t: 'ans', key, s: me.seat, a: hit.name });
        };
        const t0 = Date.now();
        const tick = gInterval(() => {
          if (!G || G.tok !== t) return;
          const left = G.secs - (Date.now() - t0) / 1000, i = $('dd-tmi');
          if (i) { i.style.width = Math.max(0, left / G.secs * 100) + '%'; $('dd-tm').classList.toggle('low', left < 6); }
          if (left <= 5 && left > 0 && G.mineAns === undefined && Math.ceil(left) !== G.lastBeep) { G.lastBeep = Math.ceil(left); SFX.play('tick'); }
        }, 100);
        const seats = G.dig.map((d) => d.seat), sh = shares(pr);
        const got = await S.collect(key, seats, () => ({ t: 'ans', a: botPick(pr) }), () => ({ t: 'ans', a: null }), G.secs + 0.3);
        gClearInt(tick);
        if (!G || G.tok !== t) throw ABORT;
        // score: meters by rarity; an answer two players both gave digs half
        const count = {};
        seats.forEach((s) => { const a = got[s] && got[s].a; if (a) count[a] = (count[a] || 0) + 1; });
        G.showing = true; G.gain = null;
        G.dig.forEach((d) => {
          const a = got[d.seat] && got[d.seat].a, e = a ? pr.a.find((x) => x.name === a) : null;
          if (!e) { d.hot = 0; d.finds.push(null); return; }
          const p = sh[pr.a.indexOf(e)], shared = count[a] > 1;
          d.hot = p < DEEP ? d.hot + 1 : 0;
          const mult = hotMult(d.hot) * (fin ? 2 : 1), m = Math.round(meters(p) / (shared ? 2 : 1) * mult);
          d.total += m; d.finds.push({ name: e.name, p, m, shared, hot: hotMult(d.hot), fin });
        });
        G.res.push({ id: pr.id, a: (me.finds[G.qi] || {}).name || '' });
        dots();
        const f = me.finds[G.qi];
        const r = f ? rare(f.p) : null, rk = f ? RARE.indexOf(r) : -1, others = G.dig.length > 1 ? G.dig.filter((d) => d.seat !== G.me) : [];
        const chips = f ? [f.shared ? `<span class="dd-rare pix shared">${T('SHARED · HALF', 'TRÙNG · CHIA ĐÔI')}</span>` : '', f.hot > 1 ? `<span class="dd-x hot pix">🔥 x${f.hot}</span>` : '', f.fin ? `<span class="dd-x fin pix">${T('FINAL x2', 'CÂU CUỐI x2')}</span>` : ''].join('') : '';
        $('dd-panel').innerHTML = `<div class="dd-qn">${T('PROMPT', 'CÂU')} ${G.qi + 1} / ${G.list.length} · ${esc(pr.q.toUpperCase())}</div>
          <div class="dd-res"><div>${f ? `<div class="dd-q" style="margin:6px 0 2px">${esc(cap(f.name))}</div>
              <div class="dd-sus" id="dd-sus"><small>${T('PLAYERS WHO SAID IT', 'SỐ NGƯỜI TRẢ LỜI GIỐNG')}</small><b class="pix" id="dd-pct">100%</b></div>
              <div class="dd-stamps"><span class="dd-rare pix dd-hide" id="dd-stamp" style="background:${r[3]}">${T(r[1], r[2])}</span>${chips ? `<span class="dd-hide" id="dd-chips">${chips}</span>` : ''}</div>`
            : `<div class="dd-q" style="margin:6px 0 2px;color:#FB7185">${T("Time's up!", 'Hết giờ!')}</div><p class="dd-p">${T('No answer, no digging.', 'Không trả lời thì không đào được.')}</p>`}</div>
            <div class="dd-gain pix" id="dd-gain">+0 m</div></div>
          <div class="dd-hide" id="dd-more">
          ${others.length ? `<div class="dd-others">${others.map((d) => { const x = d.finds[G.qi]; return `<span>${d.av} ${esc(d.name)}: <b>${x ? esc(cap(x.name)) : '—'}</b> +${x ? x.m : 0} m</span>`; }).join('')}</div>` : ''}
          ${G.solo ? `<button class="dd-btn wide pix" id="dd-nx">${G.qi + 1 < G.list.length ? T('NEXT PROMPT', 'CÂU TIẾP') : T('SEE MY DIG', 'XEM KẾT QUẢ')}</button>` : `<p class="dd-p dd-next" id="dd-nx-t"></p>`}
          </div>`;
        // the suspense: how many people said it? counts down from 100 %
        if (f) {
          const slow = !window.__fast && fx(), steps = slow ? 22 : 0, el = $('dd-pct');
          for (let i = 1; i <= steps; i++) {
            const k = 1 - Math.pow(1 - i / steps, 3), v = 100 - (100 - f.p) * k;
            if (el) el.textContent = pctTxt(v);
            if (i % 2) SFX.tone({ type: 'square', f1: 500 + i * 40, d: 0.025, v: 0.05 });
            await W(i > steps - 5 ? 110 : 50);
          }
          if (el) el.textContent = pctTxt(f.p);
          const sEl = $('dd-stamp'); if (sEl) { sEl.classList.remove('dd-hide'); sEl.classList.add('stamp'); }
          const cEl = $('dd-chips'); if (cEl) cEl.classList.remove('dd-hide');
          if (fx()) {
            rareSnd(rk); SFX.play('ddBoom');
            if (rk >= 2) wrapFx('dd-shake');
            if (rk >= 3) wrapFx('dd-flashy');
            if (rk >= 2 && window.JUICE && JUICE.good) try { JUICE.good(sEl, T(r[1], r[2])); } catch (e) {}
          }
        } else if (fx()) { SFX.play('ddMiss'); if (window.JUICE && JUICE.miss) try { JUICE.miss(); } catch (e) {} }
        // now the drills go down
        G.gain = f ? { from: me.total - f.m, m: f.m } : null;
        G.dig.forEach((d) => {
          d.goal = d.total; const x = d.finds[G.qi];
          if (x && x.p < 0.1 && d.seat === G.me) inTurn(2600, () => {});   // the LEGENDARY sign gets the middle to itself first
          if (x && x.p < 0.1) funMoment('dd-seat-' + d.seat, { key: 'legend', icon: '💎', label: T('LEGEND', 'HUYỀN THOẠI'), burst: T('LEGENDARY!', 'HUYỀN THOẠI!'), sub: `${d.name}: ${cap(x.name)}`, mine: d.seat === G.me });
        });
        tags();
        if (f && fx() && me.hot >= 3 && me.hot !== G.lastHot) { G.lastHot = me.hot; banner(me.hot >= 4 ? T('DRILL FEVER!', 'KHOAN CUỒNG NHIỆT!') : T('HOT DRILL!', 'MŨI KHOAN NÓNG!'), T(`${me.hot} deep answers in a row · x${hotMult(me.hot)}`, `${me.hot} câu hiếm liên tiếp · x${hotMult(me.hot)}`), 'hot'); }
        await W(f ? 350 : 0);
        const mo = $('dd-more'); if (mo) mo.classList.remove('dd-hide');
        if (G.solo) {
          await new Promise((res) => { $('dd-nx').onclick = res; if (window.__fast) res(); G.nextKey = res; });
          G.nextKey = null;
          if (!G || G.tok !== t) throw ABORT;
        } else {
          for (let s = 6; s > 0; s--) { const el = $('dd-nx-t'); if (el) el.textContent = (G.qi + 1 < G.list.length ? T('Next prompt in ', 'Câu tiếp sau ') : T('Results in ', 'Kết quả sau ')) + s + ' s'; await W(1000); }
        }
      }
      // computer players: common answers more often, cleverer levels go for rarer ones
      function botPick(pr) {
        const lv = G.S.online ? (+G.sel.lvl || 2) : G.lvl, ex = [0, 1.6, 0.9, 0.4][lv] || 0.9, miss = [0, 0.15, 0.07, 0.03][lv] || 0.07;
        if (Math.random() < miss) return null;
        const w = pr.a.map((e) => Math.pow(e.p, ex)), sum = w.reduce((a, b) => a + b, 0);
        let r = Math.random() * sum;
        for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return pr.a[i].name; }
        return pr.a[0].name;
      }
      function shareText() {
        const me = G.dig[G.me];
        return `Dig Deep${G.daily ? ' #' + G.day : ''} ${G.lang === 'vi' ? '🇻🇳' : '🇺🇸'}: ${me.total.toLocaleString('en-US')} m (${layerName(me.total)})\n` + me.finds.map((f) => (f ? rare(f.p)[4] : '⬛')).join('') + (G.found.length ? ` 💎${G.found.length}` : '') + `\n${titleOf(me.total)}\ngamehub.us.com`;
      }
      function summary(me, extra) {
        const best = me.finds.filter(Boolean).sort((a, b) => b.m - a.m)[0];
        return `<h2 class="dd-h pix"><span id="dd-cnt">${me.total.toLocaleString('en-US')}</span> M ${T('DEEP', 'SÂU')}</h2>
          <div class="dd-title pix">${titleOf(me.total).toUpperCase()}${G.best > 0 && me.total > G.best ? ` <i>${T('NEW RECORD', 'KỶ LỤC MỚI')}</i>` : ''}</div>
          <p class="dd-p">${T(`You reached the <b class="amb">${layerName(me.total)}</b>.`, `Bạn đã tới <b class="amb">${layerName(me.total)}</b>.`)}${best ? ' ' + T(`Your rarest find: <b>${esc(cap(best.name))}</b> (${pctTxt(best.p)}).`, `Câu hiếm nhất: <b>${esc(cap(best.name))}</b> (${pctTxt(best.p)}).`) : ''}</p>
          <div class="dd-sum">${G.list.map((pr, i) => { const f = me.finds[i]; return `<div><div><b>${f ? esc(cap(f.name)) : '—'}</b><span>${esc(pr.q)}</span></div><em class="pix">+${f ? f.m : 0} m</em></div>`; }).join('')}</div>${album(G.found)}${extra || ''}`;
      }
      // the treasure album: everything you have ever dug up (lit), this game's finds marked
      function album(now) {
        const st = gstat('digdeep'), have = st.tre || {}, n = TRE.filter((t) => have[t[0]]).length;
        return `<div class="dd-album"><div class="dd-alh pix">${T('TREASURE ALBUM', 'BỘ SƯU TẬP KHO BÁU')} <b>${n} / ${TRE.length}</b>${now && now.length ? ` · ${T('THIS DIG', 'LẦN NÀY')} +${now.length}` : ''}</div>
          <div class="dd-alg">${TRE.map((t, k) => `<span class="${have[t[0]] ? 'on' : ''}${now && now.includes(k) ? ' now' : ''}" title="${have[t[0]] ? esc(treName(t)) : '?'}">${treSVG(t, !have[t[0]])}</span>`).join('')}</div></div>`;
      }
      async function finish() {
        const S = G.S, me = G.dig[G.me], tok = G.tok;
        G.over = true; S.over = true; GT.over = true;
        dots();
        // send my answers so the shares follow real players (daily: once a day)
        if (typeof NET !== 'undefined' && NET.on && NET.digSubmit && !(S.online && !S.mine(G.me))) NET.digSubmit(G.day, G.lang, G.res.map((r) => [r.id, r.a]));
        const st = gstat('digdeep');
        st.digs = (st.digs || 0) + 1; st.deepest = Math.max(st.deepest || 0, me.total);
        st.legend = (st.legend || 0) + me.finds.filter((f) => f && f.p < 0.1).length;
        if (G.daily) {
          st.daily = st.daily || {}; st.daily[G.lang] = { day: G.day, total: me.total, text: shareText() };
          st.streak = st.lastDay === G.day - 1 ? (st.streak || 0) + 1 : st.lastDay === G.day ? (st.streak || 1) : 1;
          st.lastDay = G.day; st.bestStreak = Math.max(st.bestStreak || 0, st.streak);
        }
        const rank = G.dig.slice().sort((a, b) => b.total - a.total), place = rank.indexOf(me) + 1, solo = G.dig.length === 1;
        const res = solo ? (me.total >= 2000 ? 'win' : 'loss') : place === 1 ? 'win' : 'loss';
        reportGame('digdeep', res, { place: solo ? undefined : place, solo, xp: 10 + Math.round(me.total / 300), label: `${me.total.toLocaleString('en-US')} m` });
        const streak = G.daily ? `<p class="dd-p">🔥 ${T(`Daily streak: <b>${st.streak}</b> ${st.streak === 1 ? 'day' : 'days'}. A new dig comes at midnight.`, `Chuỗi ngày: <b>${st.streak}</b> ngày. Lượt mới lúc nửa đêm.`)}</p>` : '';
        $('dd-panel').innerHTML = summary(me, streak + `<div class="dd-row"><button class="dd-btn alt pix" id="dd-sh" style="flex:1">${T('COPY RESULT', 'SAO CHÉP KẾT QUẢ')}</button><button class="dd-btn pix" id="dd-ag" style="flex:1">${solo ? T('PRACTICE', 'LUYỆN TẬP') : T('RESULTS', 'KẾT QUẢ')}</button></div>`);
        $('dd-sh').onclick = () => copyResult(shareText());
        if (fx() && !window.__fast) { const c = $('dd-cnt'), t0 = performance.now(), tk = G.tok; const up = (t) => { if (!G || G.tok !== tk || !c) return; const k = Math.min(1, (t - t0) / 1200); c.textContent = Math.round(me.total * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US'); if (k < 1) gRaf(up); }; gRaf(up); }
        if (solo) {
          $('dd-ag').onclick = () => { setupSave && setupSave(mod.id, Object.assign({}, G.sel, { mode: 'practice' })); open($('game-root')); };
          if (me.total >= 2000) celebrate && celebrate();
          return;
        }
        const row = S.online ? await S.finish(res) : null;
        if (!G || G.tok !== tok) return;
        const show = () => gameResult({ title: place === 1 ? T('You dug deepest!', 'Bạn đào sâu nhất!') : T(`You finished ${place}${['', 'st', 'nd', 'rd'][place] || 'th'}`, `Bạn về thứ ${place}`),
          sub: rank.map((d, i) => `${i + 1}. ${d.seat === G.me ? T('You', 'Bạn') : d.name} ${d.total.toLocaleString('en-US')} m`).join(' · '),
          tone: res === 'win' ? 'amber' : 'coral', sprite: res === 'win' ? 'trophy' : 'anchor',
          rows: [[T('Depth', 'Độ sâu'), me.total.toLocaleString('en-US') + ' m', 'text-amber'], [T('Layer', 'Tầng'), layerName(me.total), 'text-bone'], [T('Answers found', 'Câu trả lời'), `${me.finds.filter(Boolean).length} / ${G.list.length}`, 'text-emerald']].concat(row ? [row] : []),
          againLabel: S.online ? T('Back to setup', 'Về màn hình chọn') : T('Play again', 'Chơi lại'), again: () => open($('game-root')) });
        $('dd-ag').onclick = show;
        await W(2200);
        if (G && G.tok === tok) show();
      }
      function copyResult(txt) {
        const b = $('dd-sh'), ok = () => { if (b) b.textContent = T('COPIED!', 'ĐÃ CHÉP!'); };
        try { navigator.clipboard.writeText(txt).then(ok, () => showToast(txt)); } catch (e) { showToast(txt); }
      }
      // already played today's dig in this language
      function doneToday(d) {
        const now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), mins = Math.max(1, Math.round((mid - now) / 60000));
        const left = `${Math.floor(mins / 60)}h ${mins % 60}m`, st = gstat('digdeep');
        G.dig[G.me].goal = G.dig[G.me].total = d.total || 0;
        $('dd-panel').innerHTML = `<h2 class="dd-h pix">${T('DUG TODAY', 'HÔM NAY ĐÃ ĐÀO')}</h2>
          <p class="dd-p">${T(`You dug <b class="amb">${(d.total || 0).toLocaleString('en-US')} m</b> in today's dig. A new one comes in <b>${left}</b>.`, `Hôm nay bạn đã đào <b class="amb">${(d.total || 0).toLocaleString('en-US')} m</b>. Lượt mới sau <b>${left}</b>.`)}${st.streak ? ' 🔥 ' + T(`Streak: ${st.streak}`, `Chuỗi: ${st.streak}`) : ''}</p>
          <div class="dd-row"><button class="dd-btn alt pix" id="dd-sh" style="flex:1">${T('COPY RESULT', 'SAO CHÉP KẾT QUẢ')}</button><button class="dd-btn pix" id="dd-ag" style="flex:1">${T('PRACTICE', 'LUYỆN TẬP')}</button></div>${album(null)}`;
        $('dd-sh').onclick = () => copyResult(d.text || '');
        $('dd-ag').onclick = () => { setupSave && setupSave(mod.id, Object.assign({}, G.sel, { mode: 'practice' })); open($('game-root')); };
        GT.started = false;
      }
      document.addEventListener('keydown', (e) => { if (G && G.nextKey && e.key === 'Enter' && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) G.nextKey(); });

      /* ---------- tile icon: a drill under the grass ---------- */
      const rr = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
      GICONS.digdeep = `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${rr(0, 0, 24, 5, '#6FA3D8')}${rr(0, 5, 24, 2, '#34D399')}${rr(0, 7, 24, 6, '#7A4B26')}${rr(0, 13, 24, 6, '#5E6E82')}${rr(0, 19, 24, 5, '#2A3550')}${rr(3, 9, 2, 1, '#5E3A1E')}${rr(18, 10, 2, 1, '#93603A')}${rr(4, 15, 2, 1, '#7A8BA0')}${rr(19, 16, 1, 1, '#3A4658')}${rr(4, 21, 1, 1, '#2DD4BF')}${rr(19, 22, 1, 1, '#2DD4BF')}${rr(10, 5, 4, 9, '#0A0F18')}${rr(7, 9, 10, 7, '#050E18')}${rr(8, 10, 8, 5, '#F5B041')}${rr(8, 10, 8, 1, '#FFD27A')}${rr(10, 11, 4, 2, '#2DD4BF')}${rr(8, 16, 8, 1, '#C9D6E3')}${rr(9, 17, 6, 1, '#7A8BA0')}${rr(10, 18, 4, 1, '#C9D6E3')}${rr(11, 19, 2, 1, '#7A8BA0')}${rr(11, 20, 2, 1, '#F7F4EC')}${rr(15, 20, 1, 1, '#FB7185')}${rr(16, 21, 1, 1, '#FB7185')}</svg>`;
      const mod = {
        id: 'digdeep', name: 'Dig Deep', icon: 'digdeep', cats: ['word', 'party'], sub: '1-8 PLAYERS · ~4 MIN', color: '#F5B041', tone: 'amber', btn: 'amber', flag: 'NEW',
        blurb: 'Type the answer nobody else thinks of. The rarer it is, the deeper your drill digs. A new dig every day.',
        rules: { tag: 'WORDS · 1-8 PLAYERS', steps: [
          '<strong class="text-bone">One answer:</strong> each prompt ("Name a fruit that is red") gets ONE typed answer. Spelling slips are fine.',
          '<strong class="text-bone">Go rare:</strong> the fewer players who give your answer, the deeper you dig. "Apple" digs 144 m; "Rambutan" digs about 700 m.',
          "<strong class=\"text-bone\">Today's dig:</strong> the same 7 prompts for everyone, once a day. Keep your streak going and compare with friends.",
          '<strong class="text-bone">Hot drill:</strong> deep answers (uncommon or rarer) in a row make you dig faster, up to x1.5. The last prompt digs double.',
          '<strong class="text-bone">Treasures:</strong> 14 treasures are buried on the way down. Dig past them to fill your album.',
          '<strong class="text-bone">With friends:</strong> everyone answers at once. If two of you give the same answer, you both dig half.',
        ], tip: "Skip the first thing that comes to mind: everybody thinks of that. Go for the second or third idea." },
        profileTiles: (s) => [['DIGS', s.digs || 0, 'text-bone'], ['DEEPEST', (s.deepest || 0).toLocaleString('en-US') + ' m', 'text-amber'], ['DAILY STREAK', s.streak || 0, 'text-coral'], ['LEGENDARY FINDS', s.legend || 0, 'text-emerald'], ['TREASURES', Object.keys(s.tre || {}).length + ' / 14', 'text-teal']],
        engine: { prompts, find, norm, meters, rare, dayNo, dailySet, hotMult, TRE, titleOf, botPick: (pr) => botPick(pr), get G() { return G; } }, open, close() { G = null; },
        online: { seats: (sel) => Math.max(2, +sel.n || 4), min: 2, ranked: false, start: (body, sel, S) => start(body, sel, S) },
      };
      registerGame(mod);
    })();
