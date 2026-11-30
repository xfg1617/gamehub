    /* =========================================================================
       WHERE AM I? (Nov 2026, Inna: "add a guess-the-place game"; our own game, not any brand)
       A real street somewhere on Earth; drop a pin on the world map where you think it is. The closer, the more
       points (up to 5,000 a round). Solo, or 2-8 players on one table: everyone guesses the same street at the same time
       (S.collect with change: you can move your pin and press GUESS again until the round closes), then every pin and
       the real spot are shown on the map.
       Street views only (Inna, Nov 28 2026: no Wikimedia photos): Mapillary pictures fetched at run time through
       functions/api/mly.js (the key stays on the server); spots in geo_streets.js (tools/geo/check_streets.py).
       Map: Natural Earth (public domain): the small map is
       in geo_map.js; a sharper one (/geo/map50.json) loads on the live site.
       ========================================================================= */
    (function whereAmIGame() {
      const ABORT = { a: 1 };
      const BOTS = [['Luna', '🦉'], ['Bao', '🐻'], ['Minh', '🐸'], ['Kai', '🦈'], ['Mai', '🐼'], ['Leo', '🦁'], ['Nova', '🚀']];
      const COLS = ['#2DD4BF', '#FB7185', '#F5B041', '#A78BFA', '#34D399', '#7DD3FC', '#F472B6', '#FDE047'];
      // region: map view (x0, y0, w, h in map units: x = lon + 180, y = 90 - lat) and how forgiving the scoring is (km)
      const REG = {
        world: { v: [10, 8, 360, 150], km: 2000 }, usa: { v: [52, 20, 76, 46], km: 700 }, vietnam: { v: [276, 60, 38, 38], km: 220 },
        asia: { v: [212, 12, 150, 110], km: 1400 }, europe: { v: [158, 18, 70, 46], km: 550 },
      };
      const T = (en, vi) => (typeof LANG !== 'undefined' && LANG.code === 'vi' ? vi : en);
      const COUNTRY_VI = { USA: 'Mỹ', Vietnam: 'Việt Nam', Japan: 'Nhật Bản', 'South Korea': 'Hàn Quốc', Thailand: 'Thái Lan', Singapore: 'Singapore', Malaysia: 'Malaysia', Indonesia: 'Indonesia', Philippines: 'Philippines', China: 'Trung Quốc', Taiwan: 'Đài Loan', Cambodia: 'Campuchia', Laos: 'Lào', Nepal: 'Nepal', India: 'Ấn Độ', UAE: 'UAE', Turkey: 'Thổ Nhĩ Kỳ', Mongolia: 'Mông Cổ', Myanmar: 'Myanmar', France: 'Pháp', Italy: 'Ý', UK: 'Anh', Netherlands: 'Hà Lan', Spain: 'Tây Ban Nha', Portugal: 'Bồ Đào Nha', Greece: 'Hy Lạp', Czechia: 'Séc', Austria: 'Áo', Hungary: 'Hungary', Germany: 'Đức', Denmark: 'Đan Mạch', Sweden: 'Thụy Điển', Iceland: 'Iceland', Ireland: 'Ireland', Croatia: 'Croatia', Switzerland: 'Thụy Sĩ', Russia: 'Nga', Poland: 'Ba Lan', Belgium: 'Bỉ', Norway: 'Na Uy', Brazil: 'Brazil', Argentina: 'Argentina', Peru: 'Peru', Mexico: 'Mexico', Cuba: 'Cuba', Colombia: 'Colombia', Canada: 'Canada', Chile: 'Chile', Ecuador: 'Ecuador', Bolivia: 'Bolivia', Egypt: 'Ai Cập', Morocco: 'Ma-rốc', 'South Africa': 'Nam Phi', Kenya: 'Kenya', Tanzania: 'Tanzania', Zimbabwe: 'Zimbabwe', Jordan: 'Jordan', Israel: 'Israel', Ghana: 'Ghana', Senegal: 'Senegal', Ethiopia: 'Ethiopia', Rwanda: 'Rwanda', Finland: 'Phần Lan', Australia: 'Úc', 'New Zealand': 'New Zealand', Fiji: 'Fiji', 'French Polynesia': 'Polynesia thuộc Pháp' };
      const $ = (id) => document.getElementById(id);
      let G = null;

      // ---------- engine (pure; tests use it) ----------
      const toXY = (lat, lon) => [lon + 180, 90 - lat];
      const toLL = (x, y) => [90 - y, x - 180];
      function km(a, b) {
        const R = 6371, r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
        const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
        return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
      }
      const score = (d, region) => (d == null ? 0 : Math.max(0, Math.round(5000 * Math.exp(-d / (REG[region] || REG.world).km))));
      function spool(region) {   // street-view spots (geo_streets.js)
        const all = window.GEO_STREETS || [];
        const p = region === 'world' || !region ? all : all.filter((x) => x.region === region);
        return p.length >= 3 ? p : all;
      }
      // a street view for this spot: the server function (functions/api/mly.js) holds the Mapillary key and answers
      // { ok, pano, by, walk: [{ id, u, h }], at }. Only the table's host asks; the answer is shared with every screen.
      async function fetchSV(p, seed) {
        try {
          if (window.__mlyAPI) { const j = await window.__mlyAPI(p, seed); return j && j.ok && j.walk && j.walk.length ? j : null; }
          const warm = (j) => { try { const w = j.walk[j.at || 0]; if (w) { new Image().src = w.u; } } catch (e) {} return j; };   // start downloading the picture now
          if (!/^https?:$/.test(location.protocol)) return null;
          const ctl = new AbortController(), t = gTimeout(() => ctl.abort(), 45000);
          const r = await fetch(`/api/mly?lat=${p.lat}&lon=${p.lon}&seed=${seed}${p.img ? '&img=' + p.img : ''}`, { signal: ctl.signal });
          gClear(t); const j = await r.json();
          if (!j || !j.ok) { G && (G.svWhy = (j && j.why) || ('http ' + r.status)); try { console.warn('street view:', j); } catch (e) {} }
          return j && j.ok && j.walk && j.walk.length ? warm({ ok: 1, pano: !!j.pano, by: String(j.by || '').slice(0, 40), at: Math.max(0, Math.min(j.walk.length - 1, +j.at || 0)),
            walk: j.walk.slice(0, 11).map((w) => ({ id: String(w.id), u: String(w.u), h: +w.h || 0, r: +w.r || 0, o: /^https:/.test(w.o || '') ? String(w.o) : '' })) }) : null;
        } catch (e) { if (G) G.svWhy = e && e.name === 'AbortError' ? 'slow' : 'net'; return null; }
      }
      // a computer player's guess: the real spot plus an error that depends on its level
      function botGuess(place, lvl, region) {
        const spread = [0, 2600, 900, 260][lvl] * ((REG[region] || REG.world).km / 2000) ** 0.6;
        const d = spread * (0.15 + Math.random() * 1.1), a = Math.random() * Math.PI * 2;
        const lat = Math.max(-80, Math.min(80, place.lat + (d * Math.cos(a)) / 111));
        const lon = place.lon + (d * Math.sin(a)) / (111 * Math.max(0.2, Math.cos((place.lat * Math.PI) / 180)));
        return { lat: +lat.toFixed(3), lon: +(((lon + 540) % 360) - 180).toFixed(3) };
      }

      // ---------- setup ----------
      function open(root) {
        const body = gameShell(root, mod, '', 'max-w-[1500px] mx-auto');
        setupScreen(body, mod, [
          { key: 'region', label: 'WHERE IN THE WORLD', def: 'world', hero: true, hint: 'Which part of the world the streets are in. The whole world is hardest!', choices: [['world', '🌍 Whole world'], ['usa', '🇺🇸 USA'], ['vietnam', '🇻🇳 Vietnam'], ['asia', '🌏 Asia'], ['europe', '🏰 Europe']] },
          { key: 'rounds', label: 'ROUNDS', def: 5, choices: [[5, '5'], [8, '8'], [10, '10']] },
          { key: 'secs', label: 'TIME PER STREET', def: 60, choices: [[30, '30 sec'], [60, '60 sec'], [90, '90 sec']] },
          { key: 'n', label: 'PLAYERS', def: 1, choices: [[1, 'Just me'], [2, '2'], [3, '3'], [4, '4'], [6, '6'], [8, '8']] },
          { key: 'lvl', label: 'COMPUTER LEVEL', def: 2, local: true, choices: [[1, 'Tourist'], [2, 'Traveller'], [3, 'Explorer']] },
        ], (sel) => {
          const n = sel.net === 'here' ? 1 : Math.max(1, +sel.n || 1);
          start(body, sel, npLocal([{ name: profile.username, avatar: profile.avatar }].concat(BOTS.slice(0, n - 1).map(([name, avatar]) => ({ bot: true, name, avatar }))), sel));
        }, 'A real street somewhere on Earth. Look around, then drop a pin where you think it is. The closer you are, the more points!');
      }
      function start(body, sel, S) {
        const region = REG[sel.region] ? sel.region : 'world';
        const rounds = Math.min(+sel.rounds || 5, 15);
        const players = S.seats.map((x, i) => ({ seat: i, name: x.name, av: x.avatar, col: COLS[i % COLS.length], pts: 0, best: null }));
        const all = S.rng.shuffle(spool(region).slice()), places = all.slice(0, rounds);
        // spare streets stand in when one can't be loaded (the host picks; every screen gets its id)
        const spare = all.slice(rounds);
        const seeds = places.map(() => S.rng.rnd(4));
        G = { S, sel, region, spare, seeds, svp: {}, sv: null, me: S.online ? S.me : 0, players, places, ri: -1, secs: +sel.secs || 60, lvl: +sel.lvl || 2,
          view: REG[region].v.slice(), pin: null, sent: false, got: {}, reveal: null, over: false, tok: ++GT.cur };
        GT.started = true; GT.over = false;
        body.innerHTML = `<div class="geo-wrap">
          <div class="geo-photo" id="geo-photo"><div class="geo-top"><span class="geo-pill pix" id="geo-round"></span><span class="geo-pill pix" id="geo-clock"></span></div>
            <div class="geo-img" id="geo-img"><img id="geo-pic" alt="Where is this?" draggable="false" style="display:none"><div id="geo-sv" class="geo-sv" hidden></div>
              <div class="geo-walk" id="geo-walk" hidden><button id="geo-back" aria-label="Walk back">◀</button><span id="geo-step" class="pix"></span><button id="geo-fwd" aria-label="Walk forward">▶</button></div>
              <div class="geo-svz" id="geo-svz" hidden><button id="geo-svin" aria-label="Zoom in">+</button><button id="geo-svout" aria-label="Zoom out">−</button></div>
              <div class="geo-wait pix" id="geo-wait" hidden>${T('FINDING A STREET...', 'ĐANG TÌM ĐƯỜNG PHỐ...')}</div></div>
            <div class="geo-zoomhint" id="geo-zh"></div>
            <div class="geo-credit" id="geo-credit"></div></div>
          <div class="geo-side"><div class="geo-mapbox" id="geo-mapbox"><svg id="geo-map" class="geo-map" xmlns="http://www.w3.org/2000/svg"></svg>
              <div class="geo-zbtns"><button id="geo-zin" aria-label="Zoom in">+</button><button id="geo-zout" aria-label="Zoom out">−</button><button id="geo-zall" aria-label="Whole map">⤢</button></div></div>
            <div class="geo-act"><span id="geo-msg" class="geo-msg"></span><button id="geo-go" class="btn-game btn-amber py-2.5 px-6 text-sm" disabled>${T('GUESS', 'ĐOÁN')}</button></div>
            </div>
          <div class="geo-tags" id="geo-tags"></div>
          <div id="geo-log" class="logbox" style="height:120px"></div></div>`;
        S.track();
        S.onLeft = (a) => { if (!G) return; const p = G.players[a.s]; if (p) { p.name += ' (CPU)'; p.av = '🤖'; } tags(); };
        S.onCollect = (key, got) => { if (!G || key !== 'r' + G.ri) return; G.got = got; tags(); };
        npBar('');
        drawMap(); bindMap(); bindPhoto(); bindStreet(); hiRes();
        run().catch((e) => { if (e !== ABORT) throw e; });
      }
      async function W(ms) { const t = G && G.tok; await gSleep(window.__fast ? Math.min(ms, 40) : ms); if (!G || G.tok !== t) throw ABORT; }
      const log = (h) => { const el = $('geo-log'); if (el) { el.insertAdjacentHTML('beforeend', `<div>${h}</div>`); el.scrollTop = el.scrollHeight; } };
      const fmtKm = (d) => (d == null ? '—' : d < 1 ? Math.round(d * 1000) + ' m' : d < 100 ? d.toFixed(1) + ' km' : Math.round(d).toLocaleString('en-US') + ' km');

      // ---------- the map: our own SVG, zoom + pan + tap to pin ----------
      // countries in soft colours, coast + borders, US states, and names (countries, seas, states, cities) that appear as you zoom in
      let MAP = null;   // window.GEO_MAP (geo_map.js, in the page) or the sharper /geo/map50.json on the live site
      const PAL = ['#E9DDB4', '#D5E2AE', '#EFCFA6', '#CBDFC4', '#E6CFC2'];
      function hiRes() {
        if (!/^https?:$/.test(location.protocol) || hiRes.done) return; hiRes.done = 1;
        fetch('/geo/map50.json').then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.countries) { MAP = prep(j); if (G) drawMap(); } }).catch(() => {});
      }
      function prep(m) { m.byCol = PAL.map((_, c) => m.countries.filter((x) => x[1] === c).map((x) => x[0]).join('')); return m; }
      function mapData() { if (!MAP && window.GEO_MAP) MAP = prep(window.GEO_MAP); return MAP || { byCol: [], land: '', borders: '', states: '', labels: [], slabels: [] }; }
      const vi = () => typeof LANG !== 'undefined' && LANG.code === 'vi';
      function labelsSVG(v, ppd) {
        const M = mapData(), items = [], x0 = v[0], x1 = v[0] + v[2], y0 = v[1], y1 = v[1] + v[3];
        const cname = (n) => (vi() && window.GEO_VI && GEO_VI[n]) || (window.GEO_SHORT && GEO_SHORT[n]) || n;
        // countries: bigger ones first, a name only when the country is big enough on screen
        M.labels.forEach(([n, x, y, size]) => { if (size * ppd < 70) return; const px = Math.max(9, Math.min(15, 8 + (size * ppd) / 36));
          items.push({ t: cname(n).toUpperCase(), x, y, px, cls: 'c', pri: 1000 + size }); });
        (window.GEO_SEAS || []).forEach(([en, vn, lat, lon, tier]) => { if (ppd < [0, 7, 14][tier]) return; items.push({ t: vi() ? vn : en, x: lon + 180, y: 90 - lat, px: tier ? 11 : 13, cls: 's', pri: 900 - tier * 10 }); });
        if (ppd >= 9) M.slabels.forEach(([n, x, y, ab, size]) => { const full = size * ppd >= 46; if (!full && !(ab && ppd >= 12)) return; items.push({ t: full ? n : ab, x, y, px: 10, cls: 'st', pri: 500 + size }); });
        (window.GEO_CITIES || []).forEach(([n, lat, lon, tier]) => { if (ppd < [0, 6, 12, 24][tier]) return; items.push({ t: n, x: lon + 180, y: 90 - lat, px: tier === 1 ? 11 : 10, cls: 'ct', pri: 800 - tier * 100, dot: 1 }); });
        items.sort((a, b) => b.pri - a.pri);
        const placed = [], out = [];
        for (const it of items) {
          for (const sh of [0, 360, -360]) {
            const x = it.x + sh; if (x < x0 - 2 || x > x1 + 2 || it.y < y0 - 1 || it.y > y1 + 1) continue;
            const w = (it.t.length * it.px * (it.cls === 'c' ? 0.68 : 0.56) + (it.dot ? 6 : 0)) / ppd, h = (it.px + 2) / ppd;
            const bx = it.dot ? x - 3 / ppd : x - w / 2, by = it.y - h / 2;
            if (placed.some((p) => bx < p[0] + p[2] && bx + w > p[0] && by < p[1] + p[3] && by + h > p[1])) continue;
            placed.push([bx, by, w, h]);
            const fs = it.px / ppd, sw = 3 / ppd;
            if (it.dot) out.push(`<circle cx="${x}" cy="${it.y}" r="${2.4 / ppd}" fill="#050E18" stroke="#F7F4EC" stroke-width="${1 / ppd}"/><text class="gl ct" x="${x + 4.5 / ppd}" y="${it.y + fs * 0.35}" font-size="${fs}" stroke-width="${sw}">${esc(it.t)}</text>`);
            else out.push(`<text class="gl ${it.cls}" x="${x}" y="${it.y + fs * 0.35}" font-size="${fs}" stroke-width="${sw}" text-anchor="middle"${it.cls === 'c' ? ` letter-spacing="${0.8 / ppd}"` : ''}>${esc(it.t)}</text>`);
          }
        }
        return out.join('');
      }
      function drawMap() {
        const svg = $('geo-map'); if (!svg || !G) return;
        const M = mapData(), v = G.view, k = v[2] / 360, ppd = (svg.clientWidth || 600) / v[2];
        const pinG = (x, y, col, label, big) => `<g transform="translate(${x},${y}) scale(${k * (big ? 1.25 : 1)})"><path d="M0,0 L-3.2,-6 A3.6,3.6 0 1 1 3.2,-6 Z" fill="${col}" stroke="#050E18" stroke-width="1.1"/><circle cx="0" cy="-8.4" r="1.6" fill="#050E18"/>${label ? `<text x="0" y="-12.6" text-anchor="middle" font-size="5" font-family="Outfit" font-weight="800" fill="#F7F4EC" stroke="#050E18" stroke-width="1.2" paint-order="stroke">${esc(label)}</text>` : ''}</g>`;
        let marks = '';
        if (G.reveal) {
          const p = G.places[G.ri], [tx, ty] = toXY(p.lat, p.lon);
          G.players.forEach((q) => { const g = G.reveal.g[q.seat]; if (!g || g.lat == null) return; const [x, y] = toXY(g.lat, g.lon);
            marks += `<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty}" stroke="${q.col}" stroke-width="${0.9 * k}" stroke-dasharray="${2.4 * k} ${1.6 * k}"/>`; });
          G.players.forEach((q) => { const g = G.reveal.g[q.seat]; if (!g || g.lat == null) return; const [x, y] = toXY(g.lat, g.lon); marks += pinG(x, y, q.col, q.seat === G.me ? T('YOU', 'BẠN') : q.name.slice(0, 10)); });
          marks += `<g transform="translate(${tx},${ty}) scale(${k * 1.3})"><rect x="-1" y="-14" width="1.6" height="14" fill="#050E18"/><path d="M0.6,-14 L9,-11 L0.6,-8 Z" fill="#34D399" stroke="#050E18" stroke-width="0.9"/><circle r="2" fill="#34D399" stroke="#050E18" stroke-width="0.9"/></g>`;
        } else if (G.pin) { const [x, y] = toXY(G.pin.lat, G.pin.lon); marks = pinG(x, y, G.players[G.me].col, '', true); }
        svg.setAttribute('viewBox', v.join(' ')); svg.style.transform = ''; G.drawn = v.slice();
        // the coastlines, countries and borders are built ONCE per map (their lines stay the same width on screen at any
        // zoom: non-scaling strokes); only the names and pins are redrawn. Moving / zooming the map is then just a viewBox change.
        if (svg._map !== M || !svg.querySelector('#geo-dyn')) {
          const grid = [];
          for (let x = 0; x <= 360; x += 30) grid.push(`M${x},0V180`);
          for (let y = 0; y <= 180; y += 30) grid.push(`M0,${y}H360`);
          const ns = 'vector-effect="non-scaling-stroke"';
          svg.innerHTML = `<rect x="-360" y="-90" width="1080" height="360" fill="#1D5C8C"/><path d="${grid.join('')}" stroke="#2C6EA0" stroke-width="0.8" ${ns} fill="none"/>
            ${M.byCol.map((d, c) => `<path d="${d}" fill="${PAL[c]}"/>`).join('')}
            <path id="geo-states" d="${M.states}" fill="none" stroke="#B5A27A" stroke-width="0.9" ${ns}/>
            <path d="${M.borders}" fill="none" stroke="#7A6A48" stroke-width="1.1" ${ns} stroke-linejoin="round"/><path d="${M.land}" fill="none" stroke="#050E18" stroke-width="1.3" ${ns} stroke-linejoin="round"/>
            <g id="geo-dyn"></g>`;
          svg._map = M;
        }
        svg.querySelector('#geo-states').style.display = ppd >= 4 ? '' : 'none';
        svg.querySelector('#geo-dyn').innerHTML = `<g class="geo-labels">${labelsSVG(v, ppd)}</g>${marks}`;
      }
      // while the map is being dragged / zoomed: move the view at once, redraw the names a moment after it stops
      // while the map is being dragged / pinched / zoomed (Nov 30 2026, Inna: "smoother on touch screens"): the map that is
      // already drawn is only slid and scaled with a GPU transform (no redrawing of the whole world); the real redraw
      // happens once, 140 ms after the movement stops
      function quickView() {
        const svg = $('geo-map'); if (!svg || !G) return;
        const d = G.drawn || G.view, v = G.view, W = svg.clientWidth || 1, H = svg.clientHeight || 1;
        const s = d[2] / v[2], tx = ((d[0] - v[0]) * W) / v[2], ty = ((d[1] - v[1]) * H) / v[3];
        svg.style.transformOrigin = '0 0'; svg.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
        if (G.redrawT) gClear(G.redrawT); G.redrawT = gTimeout(() => { G.redrawT = 0; drawMap(); }, 140);
      }
      function settle() { if (G && G.redrawT) { gClear(G.redrawT); G.redrawT = 0; drawMap(); } }
      function fit(v) {   // the map always fills its box (no empty strips): never past the poles or the world's edges
        const Y0 = 4, Y1 = 172, maxW = Math.min(360, (Y1 - Y0) / (G.aspect || 0.62)), cx = v[0] + v[2] / 2, cy = v[1] + (v[3] || v[2] * G.aspect) / 2;
        v[2] = Math.max(3, Math.min(maxW, v[2])); v[3] = v[2] * G.aspect; v[0] = cx - v[2] / 2; v[1] = cy - v[3] / 2;   // keep the middle where it was
        v[0] = Math.max(0, Math.min(360 - v[2], v[0]));
        v[1] = Math.max(Y0, Math.min(Y1 - v[3], v[1]));
        return v;
      }
      function zoomAt(f, cx, cy) {
        const v = G.view, nx = v[2] * f;
        if (cx == null) { cx = v[0] + v[2] / 2; cy = v[1] + v[3] / 2; }
        G.view = fit([cx - (cx - v[0]) * f, cy - (cy - v[1]) * f, nx, v[3] * f]); quickView();
      }
      function bindMap() {
        const svg = $('geo-map'), box = $('geo-mapbox');
        const aspectNow = () => { const r = box.getBoundingClientRect(); G.aspect = r.width ? r.height / r.width : 0.62; G.view = fit(G.view); drawMap(); };
        // computers: the corner map is drawn at its big size and shrunk with a transform (see 39-geo.css)
        const sizeCorner = () => { const w = document.querySelector('.geo-wrap'); if (!w) return; const H = w.clientHeight || innerHeight;
          const big = Math.round(Math.max(420, Math.min(innerWidth * 0.58, 980, (H - 130) * 1.6))), small = Math.round(Math.max(280, Math.min(innerWidth * 0.24, 420)));
          w.style.setProperty('--mapw-big', big + 'px'); w.style.setProperty('--mapw-small', small + 'px'); w.style.setProperty('--mapk', (small / big).toFixed(4)); };
        sizeCorner(); gOn(window, 'resize', sizeCorner);
        aspectNow(); gOn(window, 'resize', aspectNow);
        // the map box changes size with the layout (and grows when you point at it on a computer): keep the map in step
        if (window.ResizeObserver) { let last = ''; const ro = new ResizeObserver(() => { const r = box.getBoundingClientRect(), k = Math.round(r.width) + 'x' + Math.round(r.height);
          if (k !== last && G) { last = k; aspectNow(); } }); ro.observe(box); G.ro = ro; }
        const pt = (e) => { const r = svg.getBoundingClientRect(), v = G.drawn || G.view; return [v[0] + ((e.clientX - r.left) / r.width) * v[2], v[1] + ((e.clientY - r.top) / r.height) * v[3]]; };
        const ptrs = new Map(); let down = null, pinch = null;
        const startPinch = () => { const [a, b] = [...ptrs.values()], m = { clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 };
          pinch = { d: Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])), v: G.view.slice(), r: svg.getBoundingClientRect(), w: pt(m) }; down = null; };
        gOn(svg, 'pointerdown', (e) => { if (!G) return; e.preventDefault(); settle(); try { svg.setPointerCapture(e.pointerId); } catch (x) {} ptrs.set(e.pointerId, [e.clientX, e.clientY]);
          if (ptrs.size === 1) down = { x: e.clientX, y: e.clientY, v: G.view.slice(), r: svg.getBoundingClientRect(), moved: false };
          else if (ptrs.size === 2) startPinch(); });
        gOn(svg, 'pointermove', (e) => { if (!G || !ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
          if (pinch && ptrs.size === 2) {
            const [a, b] = [...ptrs.values()], d = Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, P = pinch;
            const w = P.v[2] * (P.d / d), h = w * G.aspect;
            G.view = fit([P.w[0] - ((mx - P.r.left) / P.r.width) * w, P.w[1] - ((my - P.r.top) / P.r.height) * h, w, h]); quickView(); return; }
          if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
          if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
          if (down.moved) { G.view = fit([down.v[0] - (dx / down.r.width) * down.v[2], down.v[1] - (dy / down.r.height) * down.v[3], down.v[2], down.v[3]]); quickView(); } });
        const up = (e) => { ptrs.delete(e.pointerId);
          if (ptrs.size < 2 && pinch) { pinch = null; if (ptrs.size === 1) { const [q] = [...ptrs.values()]; down = { x: q[0], y: q[1], v: G.view.slice(), r: svg.getBoundingClientRect(), moved: true }; } return; }
          if (down && !down.moved && e.type === 'pointerup') place(pt(e)); down = null; };
        gOn(svg, 'pointerup', up); gOn(svg, 'pointercancel', up);
        gOn(svg, 'wheel', (e) => { e.preventDefault(); const c = pt(e); zoomAt(e.deltaY > 0 ? 1.25 : 0.8, c[0], c[1]); }, { passive: false });
        gOn($('geo-zin'), 'click', () => zoomAt(0.6)); gOn($('geo-zout'), 'click', () => zoomAt(1.6));
        gOn($('geo-zall'), 'click', () => { G.view = fit(REG[G.region].v.slice()); drawMap(); });
        gOn($('geo-go'), 'click', () => send());
        gOn(document, 'keydown', (e) => { if (!G || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if ((e.key === 'Enter' || e.key === ' ') && G.pin && G.open) { e.preventDefault(); send(); } });
      }
      function place([x, y]) {
        if (!G || !G.open || !G.S.mine(G.me)) return;
        const [lat, lon] = toLL(x, y); if (lat < -85 || lat > 85) return;
        G.pin = { lat: +lat.toFixed(3), lon: +(((lon + 540) % 360) - 180).toFixed(3) }; SFX.play('click');
        const b = $('geo-go'); b.disabled = false; b.textContent = G.sent ? T('UPDATE GUESS', 'ĐỔI ĐÁP ÁN') : T('GUESS', 'ĐOÁN');
        drawMap();
      }
      function send() {
        if (!G || !G.open || !G.pin) return;
        G.sent = true; G.sentPin = G.pin; SFX.play('reveal');
        G.S.act({ t: 'guess', key: 'r' + G.ri, s: G.me, lat: G.pin.lat, lon: G.pin.lon, ms: Date.now() - G.t0 });
        const b = $('geo-go'); b.disabled = true; b.textContent = T('GUESSED ✓', 'ĐÃ ĐOÁN ✓');
        $('geo-msg').textContent = T('Locked in! You can still move your pin and guess again before time is up.', 'Đã chốt! Vẫn có thể dời ghim và đoán lại trước khi hết giờ.');
        tags();
      }
      // ---------- the photo: tap to zoom in, drag to look around ----------
      function bindPhoto() {
        const box = $('geo-img'), img = $('geo-pic'); let z = null, drag = null;
        const apply = () => { img.style.transform = z ? `translate(${z.x}px, ${z.y}px) scale(${z.s})` : ''; box.classList.toggle('zoomed', !!z); };
        gOn(box, 'pointerdown', (e) => { if (G && G.sv && G.sv.pano) return; if (e.target.closest('button')) return; drag = { x: e.clientX, y: e.clientY, moved: false, z0: z && { ...z } }; box.setPointerCapture(e.pointerId); });
        gOn(box, 'pointermove', (e) => { if (!drag || !z) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
          const r = box.getBoundingClientRect(), lim = (s, w) => (w * (s - 1)) / 2;
          z.x = Math.max(-lim(z.s, r.width), Math.min(lim(z.s, r.width), drag.z0.x + dx)); z.y = Math.max(-lim(z.s, r.height), Math.min(lim(z.s, r.height), drag.z0.y + dy)); apply(); });
        gOn(box, 'pointerup', (e) => { const d = drag; drag = null; if (!d || d.moved) return;
          if (z) { z = null; apply(); return; }
          const r = box.getBoundingClientRect(), s = 2.4, cx = e.clientX - r.left - r.width / 2, cy = e.clientY - r.top - r.height / 2;
          z = { s, x: Math.max(-(r.width * (s - 1)) / 2, Math.min((r.width * (s - 1)) / 2, -cx * (s - 1))), y: Math.max(-(r.height * (s - 1)) / 2, Math.min((r.height * (s - 1)) / 2, -cy * (s - 1))) }; apply();
          const zh = $('geo-zh'); if (zh) zh.style.display = 'none'; });
        G.resetPhoto = () => { z = null; apply(); };
      }
      // ---------- the street view: drag to look all around (360°), ◀ ▶ walk along the street ----------
      // A 360° picture is one wide image (all the way round); it is shown as a band that wraps round, so dragging
      // turns you on the spot. Flat street pictures use the photo zoom above.
      function bindStreet() {
        const el = $('geo-sv'); let drag = null;
        const fingers = new Map(); let pz = null;
        gOn(el, 'pointerdown', (e) => { if (!G || !G.sv) return; try { el.setPointerCapture(e.pointerId); } catch (x) {} fingers.set(e.pointerId, [e.clientX, e.clientY]);
          if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pz = { d: Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])), z: G.look.z }; drag = null; return; }
          drag = { x: e.clientX, y: e.clientY, yaw: G.look.yaw, pitch: G.look.pitch }; el.classList.add('drag'); });
        gOn(el, 'pointermove', (e) => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]);
          if (pz && fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1]));
            G.look.z = Math.max(zMin(), Math.min(3.2, pz.z * (d / pz.d))); paintSV(); } });
        const lift = (e) => { fingers.delete(e.pointerId); if (fingers.size < 2) pz = null; };
        gOn(el, 'pointerup', lift); gOn(el, 'pointercancel', lift);
        gOn(el, 'pointermove', (e) => { if (!drag || !G || !G.sv) return; const r = el.getBoundingClientRect(), bh = bandH(r) * G.look.z, bw = bh * ((G.sv.walk[G.svAt] || {}).r || 2);
          G.look.yaw = drag.yaw - ((e.clientX - drag.x) / bw) * 360; G.look.pitch = drag.pitch - (e.clientY - drag.y) / bh; paintSV(); });
        const up = () => { drag = null; el.classList.remove('drag'); };
        gOn(el, 'pointerup', up); gOn(el, 'pointercancel', up);
        gOn(el, 'wheel', (e) => { e.preventDefault(); zoomSV(e.deltaY > 0 ? 1 / 1.2 : 1.2); }, { passive: false });
        gOn(el, 'dblclick', () => zoomSV(G.look.z > 1.4 ? 0.1 : 2));
        gOn($('geo-svin'), 'click', () => zoomSV(1.3)); gOn($('geo-svout'), 'click', () => zoomSV(1 / 1.3));
        gOn($('geo-back'), 'click', () => step(-1)); gOn($('geo-fwd'), 'click', () => step(1));
        gOn(window, 'resize', () => paintSV());
      }
      // how tall the 360 picture is drawn (Nov 30 2026, Inna: "some pics are way too zoomed in"): about 110° seen across;
      // on wide, short boxes (computers) it shows more, up to 140° across, so you always see at least ~60° top to bottom;
      // on tall boxes (phones) never more than ~110° top to bottom
      const bandH = (r) => { let bh = 1.636 * r.width; if (bh > 3 * r.height) bh = Math.max(3 * r.height, 1.286 * r.width); return Math.max(bh, 1.636 * r.height); };
      const zMin = () => { const r = $('geo-sv').getBoundingClientRect(); if (!r.height) return 1; const bh = bandH(r), bw = bh * 2;
        return Math.min(1, Math.max((r.height * 1.02) / bh, (r.width * 2) / bw)); };   // never past the top / bottom, at most 180° across
      function zoomSV(f) { if (!G || !G.sv) return; G.look.z = Math.max(zMin(), Math.min(3.2, G.look.z * f)); paintSV(); }   // − can zoom out further than the start
      function step(d) {
        if (!G || !G.sv) return; const n = G.svAt + d; if (n < 0 || n >= G.sv.walk.length) return;
        G.svAt = n; SFX.play('click'); showSV();
      }
      function showSV() {
        const sv = G.sv, w = sv.walk[G.svAt], img = $('geo-pic'), el = $('geo-sv');
        if (sv.pano && G.look.out) { el.hidden = false; G.look.z = zMin(); G.look.out = false; }   // each street starts zoomed all the way out
        if (sv.pano) { img.style.display = 'none'; el.hidden = false; el.style.backgroundImage = `url("${w.u.replace(/"/g, '%22')}")`; paintSV(); sharpen(w, G.svAt); }
        else { el.hidden = true; img.style.display = ''; img.classList.remove('bad'); img.classList.toggle('tall', (w.r || 1.5) < 1); img.src = w.u; }
        $('geo-walk').hidden = sv.walk.length < 2; $('geo-svz').hidden = !sv.pano;
        $('geo-back').disabled = G.svAt <= 0; $('geo-fwd').disabled = G.svAt >= sv.walk.length - 1;
        $('geo-step').textContent = `${G.svAt + 1} / ${sv.walk.length}`;
        [G.svAt - 1, G.svAt + 1].forEach((i) => { const x = sv.walk[i]; if (x) new Image().src = x.u; });   // the next steps load while you look
      }
      // sharper pictures: the 2048-wide copy shows at once; on screens where it would look soft, the full-size picture
      // loads in the background and replaces it (same spot, so nothing jumps)
      function sharpen(w, at) {
        if (!w.o || (window.matchMedia && matchMedia('(pointer: coarse)').matches)) return; const el = $('geo-sv'), r = el.getBoundingClientRect();
        if (bandH(r) * G.look.z * (window.devicePixelRatio || 1) < 1100 && !w.big) return;   // the 2048 copy is already sharp enough here
        const im = new Image(); im.onload = () => { w.big = 1; if (G && G.sv && G.sv.walk[G.svAt] === w && G.svAt === at) el.style.backgroundImage = `url("${w.o.replace(/"/g, '%22')}")`; }; im.src = w.o;
      }
      function paintSV() {
        const el = $('geo-sv'); if (!G || !G.sv || !G.sv.pano || !el || el.hidden) return;
        const r = el.getBoundingClientRect(); if (!r.height) return;
        const w = G.sv.walk[G.svAt], bh = bandH(r) * G.look.z, bw = bh * (w.r || 2);
        const lim = 0.5 - r.height / bh / 2; G.look.pitch = Math.max(-lim, Math.min(lim, G.look.pitch));   // never past the top / bottom of the picture
        const u = ((((G.look.yaw - w.h) / 360 + 0.5) % 1) + 1) % 1;   // the middle of the picture faces the way the camera faced
        el.style.backgroundSize = `${bw}px ${bh}px`;
        el.style.backgroundPosition = `${r.width / 2 - u * bw}px ${r.height / 2 - (0.5 + G.look.pitch) * bh}px`;
      }
      function creditHTML(p, after) {
        if (!G.sv) return '';
        // the link (and the photographer's name) would give the place away, so they only show once the round is over
        const w = G.sv.walk[G.svAt];
        return `🛣️ ${T('Street view', 'Ảnh đường phố')}${after && G.sv.by ? ' ' + T('by', 'của') + ' ' + esc(G.sv.by) : ''} · © Mapillary contributors, CC BY-SA 4.0${after ? ` · <a href="https://www.mapillary.com/app/?pKey=${encodeURIComponent(w.id)}" target="_blank" rel="noopener">Mapillary</a>` : ''}`;
      }
      function tags() {
        const el = $('geo-tags'); if (!el || !G) return;
        el.innerHTML = G.players.slice().sort((a, b) => b.pts - a.pts).map((p) => {
          const r = G.reveal && G.reveal.res[p.seat], done = !G.reveal && (p.seat in G.got || (p.seat === G.me && G.sent));
          const sub = r ? `${fmtKm(r.d)} · +${r.pts.toLocaleString('en-US')}` : done ? '✓ ' + T('guessed', 'đã đoán') : G.open ? T('looking...', 'đang xem...') : '';
          return `<div id="geo-seat-${p.seat}" class="tg-seat geo-tag" style="--pc:${p.col}">${nameTag({ av: p.av, name: p.seat === G.me ? T('You', 'Bạn') : p.name, sub: `<b class="geo-pts">${p.pts.toLocaleString('en-US')}</b> <span class="geo-st">${sub}</span>`, me: p.seat === G.me })}</div>`;
        }).join('');
      }

      // ---------- the match ----------
      async function run() {
        for (G.ri = 0; G.ri < G.places.length; G.ri++) { await round(G.places[G.ri]); if (!G || G.over) return; }
        finish();
      }
      async function round(p) {
        const S = G.S, t = G.tok, key = 'r' + G.ri;
        G.got = {}; G.reveal = null; G.pin = null; G.sent = false; G.open = false; $('geo-wait').textContent = T('FINDING A STREET...', 'ĐANG TÌM ĐƯỜNG PHỐ...'); G.view = fit(REG[G.region].v.slice()); G.sv = null; G.svWhy = null;
        const img = $('geo-pic'); if (G.resetPhoto) G.resetPhoto();
        $('geo-round').textContent = `${T('STREET', 'ĐƯỜNG')} ${G.ri + 1} / ${G.places.length}`;
        // the host finds the street view (asked ahead, so it is usually ready) and shares it with the table; a street
        // that can't be loaded is swapped for a spare one (its id goes with the answer, so every screen swaps the same way)
        $('geo-wait').hidden = false; $('geo-sv').hidden = true; img.style.display = 'none'; $('geo-walk').hidden = true; $('geo-svz').hidden = true;
        $('geo-msg').textContent = T('Finding a street...', 'Đang tìm đường phố...'); $('geo-credit').textContent = ''; $('geo-zh').textContent = '';
        const ask = (q, seed) => { if (q && !(q.id in G.svp)) G.svp[q.id] = fetchSV(q, seed); return q ? G.svp[q.id] : Promise.resolve(null); };
        let v = null, alt = null;
        if (S.isHost && !NP.catchup) {
          for (let k = 1; k <= 2; k++) ask(G.places[G.ri + k], G.seeds[G.ri + k]);   // the next two streets load while this one does
          v = await ask(p, G.seeds[G.ri]);
          if (!v && G.spare.length) {   // ask three spare streets at once and take the first that answers
            const qs = G.spare.splice(0, 3), got = await Promise.all(qs.map((q) => ask(q, 0)));
            const k = got.findIndex(Boolean); if (k >= 0) { v = got[k]; alt = qs[k].id; }
          }
          if (!G || G.tok !== t) throw ABORT;
        }
        const a = await S.ask(-1, () => ({ t: 'sv', key, v: v || null, alt }), 5, (x) => x.t === 'sv' && x.key === key);
        if (!G || G.tok !== t) throw ABORT;
        if (a.alt) { const q = (window.GEO_STREETS || []).find((x) => x.id === a.alt); if (q) { p = G.places[G.ri] = q; G.spare = G.spare.filter((x) => x.id !== q.id); } }
        $('geo-wait').hidden = true;
        if (a.v && a.v.walk && a.v.walk.length) { G.sv = a.v; G.svAt = a.v.at || 0; G.look = { yaw: a.v.walk[G.svAt].h || 0, pitch: 0, z: 1, out: true }; }
        G.open = true;
        img.classList.remove('bad'); img.onerror = () => img.classList.add('bad');
        if (G.sv) showSV(); else { $('geo-wait').hidden = false; $('geo-wait').innerHTML = esc(T("THIS STREET DIDN'T LOAD", 'KHÔNG TẢI ĐƯỢC ĐƯỜNG PHỐ')) + (G.svWhy ? `<small style="display:block;font-size:12px;opacity:.7;margin-top:6px">(${esc(G.svWhy)})</small>` : ''); }
        $('geo-zh').textContent = !G.sv ? T('Check your internet connection. You can still guess!', 'Kiểm tra kết nối mạng. Bạn vẫn có thể đoán!') : G.sv.pano ? T('Drag to look all around · ◀ ▶ walk along the street', 'Kéo để nhìn xung quanh · ◀ ▶ đi dọc con đường')
          : T('Tap to zoom in · ◀ ▶ walk along the street', 'Chạm để phóng to · ◀ ▶ đi dọc con đường');
        $('geo-zh').style.display = '';
        $('geo-credit').innerHTML = creditHTML(p, false);
        const go = $('geo-go'); go.disabled = true; go.textContent = T('GUESS', 'ĐOÁN');
        $('geo-msg').textContent = T('Tap the map to drop your pin. Zoom in for a closer guess!', 'Chạm vào bản đồ để cắm ghim. Phóng to để đoán chính xác hơn!');
        $('geo-mapbox').classList.remove('reveal'); document.querySelector('.geo-wrap').classList.remove('reveal'); drawMap(); tags();
        G.t0 = Date.now();
        const tick = gInterval(() => {
          if (!G || G.tok !== t) return;
          const left = Math.max(0, G.secs - (Date.now() - G.t0) / 1000), c = $('geo-clock'); if (c) { c.textContent = G.open ? Math.ceil(left) + 's' : ''; c.classList.toggle('low', left <= 10); }
          if (G.open && left < 0.8 && G.pin && (!G.sent || G.sentPin !== G.pin)) send();    // time's up: your pin counts
          if (G.open && left <= 5 && left > 0 && Math.ceil(left) !== G.lastTick) { G.lastTick = Math.ceil(left); SFX.play('tick'); }
        }, 100);
        const lvl = S.online ? (+(S.sel && S.sel.lvl) || 2) : G.lvl;
        const got = await S.collect(key, G.players.map((q) => q.seat), () => Object.assign({ t: 'guess', ms: 4000 + Math.floor(Math.random() * G.secs * 500) }, botGuess(p, lvl, G.region)),
          () => ({ t: 'guess', lat: null, lon: null, ms: G.secs * 1000 }), G.secs + 0.5, { change: window.__fast && !S.online ? 60 : 2500 });
        G.open = false; gClearInt(tick);
        if (!G || G.tok !== t) throw ABORT;
        // score everyone the same way on every screen
        const res = {}, g = {};
        G.players.forEach((q) => { const a = got[q.seat]; g[q.seat] = a && a.lat != null ? { lat: +a.lat, lon: +a.lon } : null;
          const d = g[q.seat] ? km([g[q.seat].lat, g[q.seat].lon], [p.lat, p.lon]) : null, pts = score(d, G.region);
          res[q.seat] = { d, pts }; q.pts += pts; if (d != null && (q.best == null || d < q.best)) q.best = d; });
        G.reveal = { g, res };
        // show it: the map grows (computers), then zooms to the real spot and the pins
        document.querySelector('.geo-wrap').classList.add('reveal'); { const r = $('geo-mapbox').getBoundingClientRect(); if (r.width) G.aspect = r.height / r.width; }
        const xs = [], ys = []; [[p.lat, p.lon]].concat(Object.values(g).filter(Boolean).map((x) => [x.lat, x.lon])).forEach(([la, lo]) => { const [x, y] = toXY(la, lo); xs.push(x); ys.push(y); });
        const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys), pad = Math.max(4, (maxx - minx) * 0.18, (maxy - miny) * 0.18);
        let w = Math.max(maxx - minx + pad * 2, (maxy - miny + pad * 2) / G.aspect, 10);
        G.view = fit([(minx + maxx) / 2 - w / 2, (miny + maxy) / 2 - (w * G.aspect) / 2, w, w * G.aspect]);
        $('geo-mapbox').classList.add('reveal'); drawMap(); $('geo-credit').innerHTML = creditHTML(p, true);
        const mine = res[G.me], name = `<b>${esc(p.name)}</b>, ${esc(T(p.country, COUNTRY_VI[p.country] || (window.GEO_VI && GEO_VI[p.country]) || p.country))}`;
        $('geo-msg').innerHTML = mine.d == null ? `${T("Time's up! It was", 'Hết giờ! Đây là')} ${name}.` : `${T('It was', 'Đây là')} ${name}. ${T('You were', 'Bạn cách')} <b>${fmtKm(mine.d)}</b> ${T('away', '')}: <b class="text-amber">+${mine.pts.toLocaleString('en-US')}</b>`;
        go.disabled = true; go.textContent = T('NEXT STREET...', 'ĐƯỜNG TIẾP...');
        SFX.play(mine.pts >= 4000 ? 'win' : mine.pts >= 1500 ? 'coin' : 'wrong');
        if (mine.d != null && mine.d < 25) funMoment('geo-seat-' + G.me, { key: 'spot' + G.ri, icon: '🎯', label: 'SPOT ON', burst: T('SPOT ON!', 'CHÍNH XÁC!'), sub: 'Within 25 km', mine: true });
        log(`📍 ${esc(p.name)}: ${G.players.map((q) => `${esc(q.name)} ${fmtKm(res[q.seat].d)} (+${res[q.seat].pts})`).join(' · ')}`);
        tags();
        await W(5200);
      }
      async function finish() {
        G.over = true; G.S.over = true;
        const S = G.S, me = G.players[G.me], tok = G.tok, solo = G.players.length === 1;
        const rank = G.players.slice().sort((a, b) => b.pts - a.pts), place = 1 + G.players.filter((q) => q.pts > me.pts).length;
        const max = G.places.length * 5000, res = solo ? (me.pts >= max * 0.5 ? 'win' : 'loss') : place === 1 ? 'win' : 'loss';
        const row = S.online ? await S.finish(res) : null;
        if (!G || G.tok !== tok) return;
        const s = gstat('geo'); s.bestScore = Math.max(s.bestScore || 0, me.pts); if (me.best != null) s.closest = Math.min(s.closest == null ? 1e9 : s.closest, Math.round(me.best));
        reportGame('geo', res, { place: solo ? undefined : place, solo, xp: 10 + Math.round(me.pts / 1000), label: `${me.pts.toLocaleString('en-US')} points` });
        gameResult({ title: solo ? `${me.pts.toLocaleString('en-US')} points!` : place === 1 ? 'You win!' : `You finished ${place}${['', 'st', 'nd', 'rd'][place] || 'th'}`,
          sub: solo ? `Out of ${max.toLocaleString('en-US')}` : rank.map((q, i) => `${i + 1}. ${q.seat === G.me ? 'You' : q.name} ${q.pts.toLocaleString('en-US')}`).join(' · '),
          tone: res === 'win' ? 'amber' : 'coral', sprite: res === 'win' ? 'trophy' : 'anchor',
          rows: [['Your score', me.pts.toLocaleString('en-US'), 'text-amber'], ['Closest guess', fmtKm(me.best), 'text-emerald']].concat(row ? [row] : []),
          againLabel: S.online ? 'Back to setup' : 'Play again', again: () => open($('game-root')) });
      }

      // ---------- tile icon: a globe with a red map pin ----------
      const K = '#050E18', rr = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
      const GLOBE = ['.....KKKKKK.....', '...KKbbggbbKK...', '..KbbbgggbbbbK..', '.KbbbggggbbgbbK.', '.KbbbbgggbggbbK.', 'KbbbbbbgbbggbbbK', 'KbggbbbbbbbbbbbK', 'KbgggbbbbbbbggbK', 'KbbggbbbbbbgggbK', 'KbbbgbbbbbbbgbbK', '.KbbbbbbbbbbbbK.', '.KbbbbbggbbbbbK.', '..KbbbbggbbbbK..', '...KKbbbbbbKK...', '.....KKKKKK.....'];
      const PIN = ['.KKKK.', 'KrrrrK', 'KrwwrK', 'KrrrrK', '.KrrK.', '..KK..'];
      GICONS.geo = `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${rr(0, 0, 24, 24, '#0F2338')}${GLOBE.map((row, y) => [...row].map((c, x) => (c === 'K' ? rr(2 + x, 5 + y, 1, 1, K) : c === 'b' ? rr(2 + x, 5 + y, 1, 1, '#2B6FA8') : c === 'g' ? rr(2 + x, 5 + y, 1, 1, '#34D399') : '')).join('')).join('')}${PIN.map((row, y) => [...row].map((c, x) => (c === 'K' ? rr(13 + x, 2 + y, 1, 1, K) : c === 'r' ? rr(13 + x, 2 + y, 1, 1, '#FB7185') : c === 'w' ? rr(13 + x, 2 + y, 1, 1, '#F7F4EC') : '')).join('')).join('')}</svg>`;
      const mod = {
        id: 'geo', name: 'Where Am I?', icon: 'geo', cats: ['word', 'party'], sub: '1-8 PLAYERS · ~5 MIN', color: '#34D399', tone: 'teal', btn: 'teal', flag: 'NEW',
        blurb: 'A real street somewhere on Earth. Look around, then drop a pin where you think it is: the closer, the more points!',
        rules: { tag: 'GEOGRAPHY · 1-8 PLAYERS', steps: [
          '<strong class="text-bone">Look:</strong> you stand on a real street somewhere in the world. Drag to look all around and press ◀ ▶ to walk along it. Look for clues: signs, cars, plants, buildings, which side people drive on.',
          '<strong class="text-bone">Pin:</strong> tap the map where you think it is (zoom in for a closer guess), then press GUESS. You can move your pin and guess again until time is up.',
          '<strong class="text-bone">Score:</strong> up to 5,000 points a street. The closer you are, the more you get.',
          '<strong class="text-bone">Win:</strong> the most points after all the streets wins.',
        ], tip: 'Look at the writing on signs, which side of the road cars drive on, and the plants and hills. They give away a lot!' },
        profileTiles: (s) => [['WINS', s.wins, 'text-amber'], ['BEST SCORE', (s.bestScore || 0).toLocaleString('en-US'), 'text-emerald'], ['CLOSEST', s.closest != null ? s.closest + ' km' : '—', 'text-teal']],
        engine: { km, score, botGuess, spool, fetchSV, step: (d) => step(d), paintSV: () => paintSV(), toXY, toLL, get G() { return G; }, send: () => send(), place: (lat, lon) => { const [x, y] = toXY(lat, lon); place([x, y]); } },
        open, close() { if (G && G.ro) G.ro.disconnect(); G = null; },
        online: { seats: (sel) => Math.max(2, +sel.n || 4), min: 2, ranked: false, start: (body, sel, S) => start(body, sel, S) },
      };
      registerGame(mod);
    })();
