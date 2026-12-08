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
        const raw = (((window.DIG_P || {})[lang]) || []).concat(more.new || [], ((window.DIG_P3 || {})[lang]) || []);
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
      // prompts you have never had (Inna: "i dont want repeat"): every prompt you see is remembered per language in
      // gstat('digdeep').seen (saved with the profile, so it follows an account). Practice and tables pick only unseen
      // prompts that today's dig won't use in the next 3 weeks; once you have seen them all, the older half comes back.
      function freshPick(lang, n) {
        const all = prompts(lang), st = gstat('digdeep'); st.seen = st.seen || {};
        const seenL = st.seen[lang] || [], seen = new Set(seenL), soon = new Set(), d0 = dayNo();
        for (let d = d0; d < d0 + 21; d++) dailySet(lang, d).forEach((p) => soon.add(p.id));
        let pool = all.filter((p) => !seen.has(p.id) && !soon.has(p.id));
        if (pool.length < n) {
          const keep = seenL.slice(-Math.floor(all.length / 2)), recent = new Set(keep);
          st.seen[lang] = keep; pool = all.filter((p) => !recent.has(p.id) && !soon.has(p.id));
          if (pool.length < n) pool = all.filter((p) => !recent.has(p.id));
        }
        return shuffle(pool.slice()).slice(0, n).map((p) => p.id);
      }
      function markSeen(lang, id) {
        const st = gstat('digdeep'); st.seen = st.seen || {}; const L = st.seen[lang] = st.seen[lang] || [];
        if (!L.includes(id)) L.push(id);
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
      /* ---------- the underground world (Dec 8 2026, Inna: "more immersive like krillion") ----------
         Every world pixel row is made once (rock texture, roots, pebbles, strata, cracks, gold ore, water, caves,
         crystals, lava, gems + how much each pixel glows) and kept in G.rows. Each frame: the rows on screen, the tunnels,
         creatures and floating dust are lit by daylight that fades with depth, every drill's headlamp and the glow of
         lava / crystals / gems. Glowing things are drawn unlit on top. */
      const vn = (x, y) => {
        const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, s = (t) => t * t * (3 - 2 * t);
        const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1), su = s(u), sv = s(v);
        return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
      };
      const fbm = (x, y) => vn(x, y) * 0.65 + vn(x * 2.7 + 9, y * 2.7 + 3) * 0.35;
      const rgb = (h) => parseInt(h.slice(1), 16);
      const RGB = LAYERS.map((l) => l.slice(3).map(rgb));
      // light colour per layer (r, g, b multipliers) and the colour of things glowing in it
      const TINT = [[1, 1, 1], [1.02, 0.97, 0.93], [0.92, 0.97, 1.06], [0.82, 0.96, 1.16], [1.25, 0.82, 0.66], [1.06, 0.84, 1.16]];
      const GLOWC = [[0, 0, 0], [0, 0, 0], [70, 150, 230], [45, 212, 191], [255, 110, 30], [251, 113, 133]];
      // creatures (pixel maps, two frames): a = body, b = detail; glowing eyes are drawn unlit
      const CRIT = {
        worm: { f: [['.aa.a', 'a..a.'], ['a.aa.', '.a..a']], c: { a: rgb('#E58A8A') }, v: 0.06 },
        mole: { f: [['.aaaa.', 'aaaaab', 'a.a.a.'], ['.aaaa.', 'aaaaab', '.a.a.a']], c: { a: rgb('#4A4048'), b: rgb('#FB9AAE') }, v: 0.12 },
        beetle: { f: [['.ab.', 'aaaa', 'a..a'], ['.ab.', 'aaaa', '.aa.']], c: { a: rgb('#1C2A2A'), b: rgb('#2DD4BF') }, v: 0.16 },
        bat: { f: [['a.....a', 'aa.e.aa', '..aaa..'], ['.......', '.aaeaa.', 'a.aaa.a']], c: { a: rgb('#3A3050') }, e: rgb('#FB7185'), v: 0.38, fly: 1 },
        lizard: { f: [['..aae', 'aaaa.', 'a.a..'], ['..aae', 'aaaa.', '.a.a.']], c: { a: rgb('#E2552A') }, e: rgb('#FFD25A'), v: 0.18 },
        fly: { f: [['e'], ['e']], c: {}, e: rgb('#C9FFF5'), v: 0.1, fly: 1 },
      };
      const CRIT_AT = [['worm', 'mole'], ['worm', 'beetle'], ['beetle'], ['bat', 'bat', 'beetle'], ['lizard'], ['fly', 'bat']];
      const spk = (li) => { const v = RGB[li][3]; return pack(v >> 16 & 255, v >> 8 & 255, v & 255); };
      function genRow(wy, W) {
        const c = new Int32Array(W), m = new Uint8Array(W), g = new Uint8Array(W), half = W >> 1;
        for (let x = 0; x < W; x++) {
          const wx = x - half;
          // layer edges are a little ragged
          let li = 0; for (let k = 1; k < LAYERS.length; k++) if (wy >= LAYERS[k][0] * PPM + (vn(wx / 9, k * 7) - 0.5) * 5) li = k;
          const P = RGB[li], r = hash(wx >> 1, wy >> 1);
          let col = r < 0.10 ? P[1] : r > 0.94 ? P[2] : r > 0.935 && hash(wx, wy) < 0.25 ? P[3] : P[0], mat = 0, gl = 0;
          if (li <= 1) {   // strata bands
            const band = Math.sin(wy * 0.55 + vn(wx / 14, wy / 30) * 4);
            if (band > 0.8) col = P[2]; else if (band < -0.85) col = P[1];
          }
          if (li === 0) {
            if (wy < 20 && hash(wx, 99) < 0.05 && wy < 4 + hash(wx, 98) * 16) col = rgb('#3A2412');   // roots
            if (wy < 6 && hash(wx, 97) < 0.14 && wy < 4 + hash(wx, 96) * 3) col = rgb('#4A2E14');
          }
          if (li <= 2 && hash(wx >> 2, wy >> 2) < 0.035 && hash(wx, wy) < 0.7) col = (wx & 3) === 0 && (wy & 3) === 0 ? rgb('#C9C2B4') : rgb('#8D8578');   // pebbles
          if (li === 2) {
            const n = vn(wx / 8, wy / 8);
            if (Math.abs(n - 0.5) < 0.018) col = rgb('#262E3C');   // cracks
            if (vn(wx / 5 + 40, wy / 5) > 0.86 && hash(wx, wy) < 0.3) { col = rgb('#F5B041'); g[x] = 60; }   // gold ore
            const w = fbm(wx / 16 + 3, wy / 7 + 50);
            if (w > 0.83) { mat = 5; col = rgb('#1E5A8A'); gl = 70; } else if (w > 0.75) gl = (w - 0.75) / 0.08 * 50;
          }
          if (li >= 3) {
            const cave = fbm(wx / 15, wy / 7);
            if (cave > 0.6) { mat = 1; col = (hash(wx, wy) < 0.2 ? P[2] : P[1]); col = ((col >> 16 & 255) * 0.45) << 16 | ((col >> 8 & 255) * 0.45) << 8 | (col & 255) * 0.45; }
            if (li === 3) {
              if (cave > 0.56 && cave <= 0.6 && hash(wx, wy * 3) < 0.3) { mat = 3; col = hash(wx + 5, wy) < 0.4 ? rgb('#C9FFF5') : rgb('#2DD4BF'); }
              gl = Math.max(gl, Math.max(0, cave - 0.5) / 0.1 * 45);
            }
            if (li === 4) {
              const lava = fbm(wx / 13 + 70, wy / 6);
              if (lava > 0.75) { mat = 2; } else if (lava > 0.72) { mat = 0; col = rgb('#7E2A12'); }
              gl = Math.max(0, Math.min(1, (lava - 0.55) / 0.2)) * 150;
            }
            if (li === 5 && mat !== 1 && hash(wx >> 1, wy >> 1) < 0.006) { mat = 4; col = [rgb('#FB7185'), rgb('#2DD4BF'), rgb('#F5B041'), rgb('#F7F4EC')][(hash(wx, 3) * 4) | 0]; }
            if (li === 5) gl = Math.max(gl, vn(wx / 10, wy / 10) * 80);
          }
          c[x] = col; m[x] = mat; g[x] = Math.max(g[x], Math.min(255, gl | 0));
        }
        return { c, m, g, li: layerIdx(wy / PPM) };
      }
      function fit() {
        const box = $('dd-earth'); if (!box || !G) return;
        const w = Math.max(40, Math.ceil(box.clientWidth / PX)), h = Math.max(40, Math.ceil(box.clientHeight / PX));
        if (box.width === w && box.height === h && G.img) return;
        box.width = w; box.height = h; G.ctx = box.getContext('2d'); G.img = G.ctx.createImageData(w, h); G.buf = new Uint32Array(G.img.data.buffer); G.dirty = true;
        G.rows = new Map(); G.base = new Int32Array(w * h); G.mat = new Uint8Array(w * h); G.glw = new Uint8Array(w * h); G.lit = new Float32Array(w * h);
      }
      function rowAt(wy, W) { let r = G.rows.get(wy); if (!r) { r = genRow(wy, W); G.rows.set(wy, r); } return r; }
      const pack = (r, g, b) => (0xFF000000 | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r)) >>> 0;
      function skyPix(x, wy, W, t) {
        const wx = x - (W >> 1);
        if (wy >= -1 && wy < 0 && hash(wx, 5) < 0.35) return hash(wx, 6) < 0.08 ? (hash(wx, 7) < 0.5 ? rgb('#FB7185') : rgb('#F5B041')) : rgb('#34D399');   // grass tufts, flowers
        // a tree at the left and a fence
        const tx = -Math.round(W * 0.28);
        if (wx >= tx - 1 && wx <= tx && wy > -9) return rgb('#5E3A1E');
        const dx = wx - tx, dy = wy + 13;
        if (dx * dx * 0.7 + dy * dy < 30 && hash(wx, wy) > 0.06) return hash(wx >> 1, wy >> 1) < 0.3 ? rgb('#1F9D55') : rgb('#2E7D5B');
        if (wx > Math.round(W * 0.18) && wx < Math.round(W * 0.34) && ((wy === -3) || (wy > -5 && wx % 5 === 0))) return rgb('#C9A27A');
        // rolling hills
        const h1 = 5 + vn(wx / 22, 3) * 9, h2 = 9 + vn(wx / 40 + 9, 5) * 14;
        if (-wy < h1) return rgb('#2E7D5B');
        if (-wy < h2) return rgb('#3F8F7A');
        // sun, clouds, sky
        const sx = Math.round(W * 0.3), sy = -48, sd = (wx - sx) * (wx - sx) + (wy - sy) * (wy - sy);
        if (sd < 20) return rgb('#FFE08A'); if (sd < 36) return rgb('#F9D77A');
        if (wy < -18 && wy > -64 && fbm((wx + t * 0.002) / 12, wy / 3.5) > 0.66) return hash(wx >> 1, wy) < 0.25 ? rgb('#D6E4F2') : rgb('#F7F4EC');
        const k = Math.max(0, Math.min(1, (-wy) / 90));
        const r0 = 156 + (46 - 156) * k, g0 = 201 + (94 - 201) * k, b0 = 238 + (152 - 238) * k;
        return (r0 << 16) | (g0 << 8) | b0;
      }
      function draw(t) {
        const W = G.img.width, H = G.img.height, b = G.buf, me = G.dig[G.me], N = W * H;
        const sh = G.shake > 0.2 ? Math.round((Math.random() - 0.5) * G.shake) : 0;
        const dy = Math.round(H * 0.36), top = Math.round(me.shown * PPM) - dy + sh;
        const base = G.base, mat = G.mat, glw = G.glw, lit = G.lit;
        // 1) world pixels (sky above the grass)
        for (let y = 0; y < H; y++) {
          const wy = top + y, row = y * W;
          if (wy < 0) { for (let x = 0; x < W; x++) { base[row + x] = skyPix(x, wy, W, t); mat[row + x] = 9; glw[row + x] = 0; } continue; }
          if (wy < 3) { for (let x = 0; x < W; x++) { base[row + x] = wy < 2 ? (hash(x, wy) < 0.2 ? rgb('#5BE0A8') : rgb('#34D399')) : rgb('#1F9D55'); mat[row + x] = 9; glw[row + x] = 0; } continue; }
          const R = rowAt(wy, W); base.set(R.c, row); mat.set(R.m, row); glw.set(R.g, row);
        }
        // 2) tunnels (dark, with walls) and treasures, creatures and dust: these get lit
        const put = (x, y, c, m) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; base[i] = c; mat[i] = m || 0; };
        G.dig.forEach((d, i) => {
          const cx = G.colX(i, W), yb = Math.round(d.shown * PPM) - top, ty = Math.max(0, 3 - top);
          for (let y = Math.max(ty, 0); y < Math.min(H, yb); y++) for (let x = cx - 5; x <= cx + 4; x++) { if (x < 0 || x >= W) continue; const k = y * W + x; base[k] = x === cx - 5 || x === cx + 4 ? rgb('#2A3240') : (hash(x, y + top) < 0.06 ? rgb('#141A26') : rgb('#0A0F18')); mat[k] = 0; glw[k] = 0; }
        });
        const mx = G.colX(G.me, W);
        G.tre.forEach((tr) => {
          if (tr.got) return;
          const t0 = TRE[tr.k], y = Math.round(tr.m * PPM) - top - 3, x = mx - 3 + tr.dx;
          if (y < -8 || y > H) return;
          t0[4].forEach((rw, yy) => { for (let xx = 0; xx < rw.length; xx++) { const c = t0[5][rw[xx]]; if (c) put(x + xx, y + yy, rgb(c)); } });
        });
        // floating dust in the lamp light
        G.motes.forEach((p) => { if (!p.e) put(p.x, p.y - top, p.c); });
        // creatures
        G.crit.forEach((k) => {
          const S = CRIT[k.k], fr = S.f[((t / (k.k === 'bat' ? 120 : 260) + k.ph) | 0) % 2], fl = k.vx > 0;
          fr.forEach((rw, yy) => { for (let xx = 0; xx < rw.length; xx++) { const ch = rw[fl ? rw.length - 1 - xx : xx]; if (S.c[ch] !== undefined) put(k.x + xx, k.y - top + yy, S.c[ch]); } });
        });
        // 3) light: daylight fading with depth + each drill's headlamp (longer downwards)
        for (let y = 0; y < H; y++) {
          const wy = top + y, a = wy < 12 ? 1 : Math.max(0.13, 1 - (wy - 12) / 230 * 0.87);
          lit.fill(a, y * W, y * W + W);
        }
        G.dig.forEach((d, i) => {
          const cx = G.colX(i, W), cy = Math.round(d.shown * PPM) - top + 2, mine = i === G.me;
          const Rr = (mine ? 62 : 32) + Math.sin(t / 170 + i) * 1.5, In = mine ? 1.15 : 0.75;
          const x0 = Math.max(0, cx - Rr | 0), x1 = Math.min(W - 1, cx + Rr | 0), y0 = Math.max(0, cy - Rr * 0.7 | 0), y1 = Math.min(H - 1, cy + Rr * 1.2 | 0);
          for (let y = y0; y <= y1; y++) {
            const ddy = y - cy, ey = ddy < 0 ? ddy * 1.5 : ddy * 0.82;
            for (let x = x0; x <= x1; x++) { const ddx = x - cx, dd = Math.sqrt(ddx * ddx + ey * ey); if (dd < Rr) { const q = 1 - dd / Rr; lit[y * W + x] += In * q * q * 1.3; } }
          }
        });
        // 4) colour = rock x light x layer tint + glow; lava / crystals / gems / sky glow by themselves
        let li = 0, T0 = TINT[0], GC = GLOWC[0];
        for (let y = 0; y < H; y++) {
          const wy = top + y;
          if (wy >= 3) { li = layerIdx(wy / PPM); T0 = TINT[li]; GC = GLOWC[li]; }
          const row = y * W;
          for (let x = 0; x < W; x++) {
            const k = row + x, m = mat[k], c = base[k];
            if (m === 9) { b[k] = pack(c >> 16 & 255, c >> 8 & 255, c & 255); continue; }
            if (m === 2) {   // lava: bright and slowly moving
              const n = vn((x - (W >> 1)) / 4, (wy + t / 700) / 3), f = 0.85 + 0.15 * Math.sin(t / 300 + x * 0.3);
              b[k] = pack((255 * f) | 0, ((110 + n * 120) * f) | 0, ((30 + n * 40) * f) | 0); continue;
            }
            if (m === 3 || m === 4) { const tw = (hash(x, wy + ((t / 400) | 0)) < 0.04 ? 1.35 : 1) * (m === 4 ? Math.min(1, 0.3 + lit[k]) : 1); b[k] = pack(((c >> 16 & 255) * tw) | 0, ((c >> 8 & 255) * tw) | 0, ((c & 255) * tw) | 0); continue; }
            let L = lit[k]; if (L > 1.5) L = 1.5;
            const gv = glw[k] / 255;
            let r = (c >> 16 & 255) * L * T0[0] + GC[0] * gv * 0.6, g = (c >> 8 & 255) * L * T0[1] + GC[1] * gv * 0.6, bl = (c & 255) * L * T0[2] + GC[2] * gv * 0.6;
            if (m === 5) { const s = Math.sin(x * 0.7 + t / 260 + wy) > 0.93 ? 70 : 0; r += s; g += s; bl += s; }
            b[k] = pack(r | 0, g | 0, bl | 0);
          }
        }
        // 5) unlit things on top
        const rect = (x, y, w, h, c) => { x |= 0; y |= 0; const x0 = Math.max(0, x), x1 = Math.min(W, x + w), y0 = Math.max(0, y), y1 = Math.min(H, y + h); for (let yy = y0; yy < y1; yy++) b.fill(c, yy * W + x0, yy * W + x1); };
        if (G.best > 0) { const y = Math.round(G.best * PPM) - top; if (y > 0 && y < H) for (let x = 0; x < W; x += 6) rect(x, y, 3, 1, C.best); }
        G.tre.forEach((tr, k) => {   // treasures glint in the dark
          if (tr.got) return;
          const y = Math.round(tr.m * PPM) - top - 3, x = mx - 3 + tr.dx;
          if (y < -8 || y > H) return;
          const ph = ((t / 110 + k * 7) | 0) % 14;
          if (ph < 2) { rect(x + 1 + ph, y + 1, 1, 1, C.glint); rect(x + 3, y - 1 + ph, 1, 1, C.glint); }
        });
        G.crit.forEach((k) => {   // glowing eyes / fireflies
          const S = CRIT[k.k]; if (!S.e) return;
          const fr = S.f[((t / (k.k === 'bat' ? 120 : 260) + k.ph) | 0) % 2], fl = k.vx > 0;
          fr.forEach((rw, yy) => { for (let xx = 0; xx < rw.length; xx++) if (rw[fl ? rw.length - 1 - xx : xx] === 'e') rect(k.x + xx, k.y - top + yy, 1, 1, pack(S.e >> 16 & 255, S.e >> 8 & 255, S.e & 255)); });
          if (k.k === 'fly' && ((t / 200 + k.ph) | 0) % 3) rect(k.x - (k.vx > 0 ? 1 : -1), k.y - top, 1, 1, pack(45, 140, 130));
        });
        G.motes.forEach((p) => { if (p.e) rect(p.x, p.y - top, 1, 1, p.c); });
        // one drill per player (yours in the middle)
        G.dig.forEach((d, i) => {
          const cx = G.colX(i, W), mine = i === G.me, yb = Math.round(d.shown * PPM) - top;
          const moving = d.goal - d.shown > 1 || (mine && t - (G.rev || 0) < 140), j = moving ? ((t / 50) | 0) % 2 : 0, y0 = yb - 14 + j;
          const D = (x, y, w, h, c) => rect(cx + x, y0 + y, w, h, c);
          D(-7, 0, 14, 9, C.ink); D(-6, 1, 12, 7, mine ? (d.hot >= 3 && ((t / 90) | 0) % 2 ? C.fever : C.body) : C.other); D(-6, 1, 12, 2, mine ? C.hi : C.other2); D(-3, 2, 6, 3, C.glass); D(-2, 2, 2, 1, C.white);
          D(-5, 9, 10, 2, C.ink); D(-4, 9, 8, 1, C.steel);
          D(4, 6, 2, 2, ((t / 400) | 0) % 2 ? C.fever : C.ink);   // blinking light
          const sp = moving ? ((t / 40) | 0) % 3 : 0;
          for (let k = 0; k < 5; k++) { const w = 9 - k * 2; D(-Math.ceil(w / 2), 11 + k, w, 1, (k + sp) % 2 ? C.steel2 : C.steel); }
          D(0, 16, 1, 1, C.steel2);
          if (moving && Math.random() < (d.goal - d.shown > 1 ? (layerIdx(d.shown) >= 2 ? 1 : 0.6) : 0.15)) G.dust.push({ x: cx + (Math.random() - 0.5) * 14, y: d.shown * PPM + 3, vx: (Math.random() - 0.5) * 0.8, vy: -Math.random() * 0.8, t: 30, c: spk(layerIdx(d.shown)) });
          if (mine && d.goal - d.shown > 60 && Math.random() < 0.6) G.streak.push({ x: cx + (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * W * 0.3), y: d.shown * PPM - top + 10 + Math.random() * H * 0.5, l: 3 + (Math.random() * 6 | 0), t: 18 });
        });
        if (G.sparks) { G.sparks.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.t--; rect(Math.round(p.x), Math.round(p.y - top), 1, 1, p.c); }); G.sparks = G.sparks.filter((p) => p.t > 0); }
        G.dust.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.t--; rect(Math.round(p.x), Math.round(p.y - top), 1, 1, p.c); });
        G.dust = G.dust.filter((p) => p.t > 0);
        // speed streaks rushing up past you while you dig fast
        G.streak.forEach((s) => { s.y -= 5; s.t--; rect(s.x, s.y, 1, s.l, pack(157, 180, 204)); });
        G.streak = G.streak.filter((s) => s.t > 0 && s.y > -10);
        G.ctx.putImageData(G.img, 0, 0);
      }
      // creatures and floating dust come and go around the part of the world you can see
      function lifeTick(W, H, top) {
        const L = (wy) => layerIdx(wy / PPM), mx = G.colX(G.me, W), my = G.dig[G.me].shown * PPM;
        if (G.crit.length < 5 && Math.random() < 0.03) {
          const wy = top + 4 + Math.random() * (H - 8) | 0;
          if (wy > 6) {
            const list = CRIT_AT[L(wy)], k = list[Math.random() * list.length | 0], S = CRIT[k], left = Math.random() < 0.5;
            G.crit.push({ k, x: S.fly && k === 'fly' ? Math.random() * W : left ? -8 : W + 2, y: wy, vx: (left ? 1 : -1) * S.v * (0.7 + Math.random() * 0.6), ph: Math.random() * 4 | 0, y0: wy });
          }
        }
        G.crit.forEach((k) => {
          const S = CRIT[k.k], dx = k.x - mx, dyy = k.y - my;
          if (dx * dx + dyy * dyy < 26 * 26) { k.vx = (dx < 0 ? -1 : 1) * S.v * 4; k.run = 1; }   // scurry away from the drill
          k.x += k.vx; if (S.fly) k.y = k.y0 + Math.sin(k.x / 6 + k.ph) * (k.k === 'fly' ? 4 : 2);
        });
        G.crit = G.crit.filter((k) => k.x > -14 && k.x < W + 14 && k.y > top - 30 && k.y < top + H + 30);
        if (G.motes.length < 26) {
          const wy = top + Math.random() * H, li = L(wy);
          if (wy > 4) {
            const e = li >= 3 && Math.random() < (li === 4 ? 0.5 : 0.25);
            G.motes.push({ x: Math.random() * W, y: wy, vx: (Math.random() - 0.5) * 0.08, vy: li === 4 ? -0.12 - Math.random() * 0.1 : 0.03 + Math.random() * 0.04, t: 200 + Math.random() * 300 | 0, e,
              c: e ? (li === 4 ? pack(255, 170, 60) : li === 3 ? pack(160, 255, 235) : pack(255, 170, 190)) : rgb('#C9B79A') });
          }
        }
        G.motes.forEach((p) => { p.x += p.vx; p.y += p.vy; p.t--; });
        G.motes = G.motes.filter((p) => p.t > 0 && p.y > top - 4 && p.y < top + H + 4);
        if (G.rows.size > 900) { for (const k of G.rows.keys()) if (k < top - 60 || k > top + H + 60) G.rows.delete(k); }
      }
      /* ---------- sound of the underground: drill motor, rumble, drips, lava, chimes, birds ---------- */
      const AMB = { on: false };
      function ambStart() {
        ambStop();
        if (navigator.webdriver || typeof SFX === 'undefined' || !SFX._master) return;
        try {
          const master = SFX._master(), ctx = SFX._ctx(); if (!ctx || !master) return;
          const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0);
          let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }   // brown noise
          const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true;
          const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
          const g = ctx.createGain(); g.gain.value = 0;
          src.connect(lp); lp.connect(g); g.connect(master); src.start();
          // drill motor: two buzzing saws through a filter, loud only while digging
          const m1 = ctx.createOscillator(), m2 = ctx.createOscillator(); m1.type = 'sawtooth'; m2.type = 'square'; m1.frequency.value = 62; m2.frequency.value = 93;
          const mf = ctx.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 420; const mg = ctx.createGain(); mg.gain.value = 0;
          m1.connect(mf); m2.connect(mf); mf.connect(mg); mg.connect(master); m1.start(); m2.start();
          const grind = ctx.createBufferSource(); grind.buffer = nb; grind.loop = true; const gf = ctx.createBiquadFilter(); gf.type = 'bandpass'; gf.frequency.value = 900; gf.Q.value = 0.8;
          const gg = ctx.createGain(); gg.gain.value = 0; grind.connect(gf); gf.connect(gg); gg.connect(master); grind.start();
          Object.assign(AMB, { on: true, ctx, nodes: [src, m1, m2, grind], g, lp, mg, m1, m2, gg, gf, next: 0 });
        } catch (e) { AMB.on = false; }
      }
      function ambStop() {
        if (!AMB.on) return;
        try { const now = AMB.ctx.currentTime; [AMB.g, AMB.mg, AMB.gg].forEach((x) => x.gain.setTargetAtTime(0, now, 0.05)); const nodes = AMB.nodes; setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch (e) {} }), 300); } catch (e) {}
        AMB.on = false;
      }
      function ambTick(t, spd, depth) {
        if (!AMB.on) return;
        const now = AMB.ctx.currentTime, li = depth < 2 ? -1 : layerIdx(depth), on = SFX.isOn && SFX.isOn();
        const amp = !on ? 0 : li < 0 ? 0.015 : [0.05, 0.06, 0.07, 0.07, 0.09, 0.08][li];
        AMB.g.gain.setTargetAtTime(amp, now, 0.4);
        AMB.lp.frequency.setTargetAtTime(li < 0 ? 600 : [260, 220, 180, 160, 140, 170][li], now, 0.4);
        const dig = on ? Math.min(1, spd / 40) : 0, rev = on && t - (G.rev || 0) < 160 ? 0.35 : 0, mv = Math.max(dig, rev);
        AMB.mg.gain.setTargetAtTime(mv * 0.07, now, 0.08);
        AMB.gg.gain.setTargetAtTime(dig * (li >= 2 ? 0.22 : 0.14), now, 0.08);
        AMB.m1.frequency.setTargetAtTime(55 + mv * 30, now, 0.1); AMB.m2.frequency.setTargetAtTime(82 + mv * 45, now, 0.1);
        AMB.gf.frequency.setTargetAtTime(li >= 2 ? 1400 : 700, now, 0.2);
        if (!on || t < AMB.next) return;
        AMB.next = t + 1400 + Math.random() * 3200;
        const r = Math.random();
        if (li < 0 || (li === 0 && depth < 60)) {   // birds at the surface
          const f = 2200 + Math.random() * 900; for (let i = 0; i < 3; i++) SFX.tone({ type: 'sine', f1: f, f2: f * 1.3, t: i * 0.09, d: 0.05, v: 0.025 });
        } else if (li >= 2 && li !== 4 && r < 0.7) {   // water dripping in the dark
          const f = 1300 + Math.random() * 1200; SFX.tone({ type: 'sine', f1: f, f2: f * 0.55, d: 0.07, v: 0.05, r: 0.9 });
          if (Math.random() < 0.4) SFX.tone({ type: 'sine', f1: f * 1.1, f2: f * 0.6, t: 0.35, d: 0.06, v: 0.03, r: 0.9 });
        } else if (li === 4) {   // lava bubbling
          for (let i = 0; i < 3; i++) { const f = 90 + Math.random() * 80; SFX.tone({ type: 'sine', f1: f, f2: f * 2.4, t: i * 0.13 + Math.random() * 0.05, d: 0.09, v: 0.09 }); }
          SFX.noise({ type: 'lowpass', f1: 500, f2: 150, d: 0.4, v: 0.06 });
        }
        if ((li === 3 || li === 5) && r > 0.55) { const f = [1568, 1760, 2093, 2349, 2637][Math.random() * 5 | 0]; SFX.tone({ type: 'triangle', f1: f, d: 0.6, v: 0.025, r: 0.8 }); SFX.tone({ type: 'triangle', f1: f * 1.5, t: 0.15, d: 0.5, v: 0.015, r: 0.8 }); }
        if (li >= 1 && r < 0.08) SFX.noise({ type: 'lowpass', f1: 300, f2: 60, d: 0.9, v: 0.12 });   // a far rumble
      }
      function loop(tok) {
        let last = performance.now(), lastDraw = 0;
        const step = (t) => {
          if (!G || G.tok !== tok) { if (!G) ambStop(); return; }
          const dt = Math.min(50, t - last); last = t;
          let moving = false;
          G.dig.forEach((d) => { if (d.shown < d.goal) { d.shown = Math.min(d.goal, d.shown + Math.max(1.2, (d.goal - d.shown) * 0.05) * dt / 16.7); moving = true; } });
          fit();
          const me = G.dig[G.me], spd = Math.max(0, me.goal - me.shown);
          G.shake = moving ? Math.min(3, spd / 120) : G.shake * 0.9;
          if (G.img && (moving || t - lastDraw > 33 || G.dirty)) {
            G.dirty = false; lastDraw = t;
            const H = G.img.height, top = Math.round(me.shown * PPM) - Math.round(H * 0.36);
            lifeTick(G.img.width, H, top);
            draw(t);
          }
          const dep = $('dd-dep'), lay = $('dd-layer');
          passEvents(me);
          if (dep) dep.textContent = Math.round(me.shown).toLocaleString('en-US') + ' m';
          if (lay) { const v = me.shown < 2 ? T('GRASS', 'MẶT ĐẤT') : layerName(me.shown); if (lay.textContent !== v) lay.textContent = v; }
          gauge();
          if (AMB.on) ambTick(t, spd, me.shown);
          else if (moving && t - (G.lastRumble || 0) > 140) { G.lastRumble = t; SFX.play('ddDrill'); }
          gRaf(step);
        };
        gRaf(step);
      }
      // the depth gauge down the right side: layers, you, the others and your best
      const GMAX = LAYER_END;
      function gaugeHTML() {
        return `<div class="dd-gauge" id="dd-gauge" aria-hidden="true">${LAYERS.map((l, i) => { const a = l[0] / GMAX * 100, z = ((LAYERS[i + 1] ? LAYERS[i + 1][0] : GMAX) - l[0]) / GMAX * 100; return `<i class="dd-gs" style="top:${a}%;height:${z}%;background:${l[3]}"><em>${(l[0] / 1000).toFixed(l[0] % 1000 ? 1 : 0)}k</em></i>`; }).join('')}
          ${G.best > 0 ? `<b class="dd-gbest" style="top:${Math.min(100, G.best / GMAX * 100)}%"></b>` : ''}
          ${G.dig.map((d) => `<span class="dd-gm${d.seat === G.me ? ' me' : ''}" id="dd-gm-${d.seat}">${d.seat === G.me ? '' : d.av}</span>`).join('')}</div>`;
      }
      function gauge() {
        G.dig.forEach((d) => { const el = $('dd-gm-' + d.seat); if (!el) return; const v = Math.min(100, d.shown / GMAX * 100).toFixed(2) + '%'; if (el.style.top !== v) el.style.top = v; });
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
        ambStop();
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
        G = { S, sel, lang, solo, daily, day: daily ? day : 0, me: S.online ? S.me : 0, secs: +sel.secs || 25, lvl: S.online ? (+sel.lvl || 2) : (+sel.lvl || 2), tok: ++GT.cur, dust: [], crit: [], motes: [], streak: [], shake: 0, live: null, res: [], qi: -1 };
        G.list = daily ? dailySet(lang, day) : Array(Math.min(10, +sel.pn || 7)).fill(null);   // practice / tables: picked in run()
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
          ${gaugeHTML()}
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
        fit(); loop(G.tok); ambStart();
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
        if (!G.daily) {
          // the host picks prompts nobody at this screen has had, and every screen gets the same list
          const n = G.list.length, tok = G.tok;
          const a = await G.S.ask(-1, () => ({ t: 'list', ids: freshPick(G.lang, n) }), 5, (x) => x.t === 'list');
          if (!G || G.tok !== tok) return;
          const byId = {}; prompts(G.lang).forEach((p) => { byId[p.id] = p; });
          G.list = ((a && a.ids) || []).map((id) => byId[id]).filter(Boolean);
          if (G.list.length < n) G.list = G.list.concat(G.S.rng.shuffle(prompts(G.lang)).filter((p) => !G.list.includes(p)).slice(0, n - G.list.length));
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
        G.got = {}; G.showing = false; G.mineAns = undefined; markSeen(G.lang, pr.id);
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
        engine: { prompts, freshPick, markSeen, find, norm, meters, rare, dayNo, dailySet, hotMult, TRE, titleOf, botPick: (pr) => botPick(pr), get G() { return G; } }, open, close() { ambStop(); G = null; },
        online: { seats: (sel) => Math.max(2, +sel.n || 4), min: 2, ranked: false, start: (body, sel, S) => start(body, sel, S) },
      };
      registerGame(mod);
    })();
