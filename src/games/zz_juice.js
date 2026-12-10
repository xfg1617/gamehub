    /* =========================================================================
       REWARDS EVERYWHERE (Dec 2026, Inna approved prototypes/round16/rewards-showcase.html)
       One module, every game gets it without changes:
       * After every finished game (the result screen): points + XP lines stack up, the level bar fills, LEVEL UP pop-up
         with something unlocked, this week's rank (Bronze / Silver / Gold / Diamond), missions done, play streak, chests.
         Games without the shared result screen (Sea Battle, Daily Word...) get a small reward card instead.
       * Daily missions (3 a day, picked from the date), a play streak (days in a row, shields save a missed day),
         weekly ranks from this week's points, free chests (cosmetic only, never paid), a collection: picture frames,
         name colours and titles. Others see them on the player card (sent with the public stats, no SQL change).
       * In games: JUICE.good(el, label) = sparks + a number that pops + a combo counter with rising sound, ON FIRE at 5;
         JUICE.miss() = COMBO LOST after a good run. Used by Trivia, Word Connect, Pool, Bowling, Chess, Checkers.
       Saved on the profile (profile.rw), so it follows an account. Rewards page: side menu "Rewards" / openRewards().
       Under automated tests (navigator.webdriver) everything is drawn at once with no pop-ups unless window.__juiceFx.
       ========================================================================= */
    (() => {
      const vi = () => !!(window.LANG && LANG.code === 'vi');
      const L = (en, v) => (vi() ? v : en);
      const lvl = (xp) => Math.floor((xp == null ? profile.xp || 0 : xp) / 100) + 1;
      const fx = () => !navigator.webdriver || !!window.__juiceFx;            // full show (not in automated tests)
      const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      const replay = () => typeof NP !== 'undefined' && NP.catchup;
      const today = () => (typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10));
      const dayNo = (iso) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5);
      const wait = (ms) => new Promise((r) => setTimeout(r, fx() ? ms : 0));
      const tone = (o) => { try { SFX.tone(o); } catch (e) {} };

      /* ---------------- things to collect ---------------- */
      // k: frame / color / title · r: common / rare / epic · x: only from streaks (never from chests)
      const ITEMS = [
        { id: 'f-teal', k: 'frame', en: 'Pixel frame', vi: 'Khung pixel', r: 'common', c: '#2DD4BF' },
        { id: 'f-emerald', k: 'frame', en: 'Leaf frame', vi: 'Khung lá', r: 'common', c: '#34D399' },
        { id: 'f-bone', k: 'frame', en: 'Ivory frame', vi: 'Khung ngà', r: 'rare', c: '#F7F4EC' },
        { id: 'f-coral', k: 'frame', en: 'Coral frame', vi: 'Khung san hô', r: 'rare', c: '#FB7185' },
        { id: 'f-gold', k: 'frame', en: 'Gold frame', vi: 'Khung vàng', r: 'epic', c: '#F5B041' },
        { id: 'f-fire', k: 'frame', en: 'Fire frame', vi: 'Khung lửa', r: 'epic', c: '#FB923C', x: 1 },
        { id: 'c-teal', k: 'color', en: 'Teal name', vi: 'Tên xanh ngọc', r: 'common', c: '#2DD4BF' },
        { id: 'c-emerald', k: 'color', en: 'Green name', vi: 'Tên xanh lá', r: 'common', c: '#34D399' },
        { id: 'c-sky', k: 'color', en: 'Sky name', vi: 'Tên xanh trời', r: 'common', c: '#7CC4F0' },
        { id: 'c-coral', k: 'color', en: 'Coral name', vi: 'Tên hồng san hô', r: 'rare', c: '#FB7185' },
        { id: 'c-amber', k: 'color', en: 'Amber name', vi: 'Tên vàng hổ phách', r: 'rare', c: '#F5B041' },
        { id: 'c-gold', k: 'color', en: 'Shining gold name', vi: 'Tên vàng lấp lánh', r: 'epic', c: '#FFD166', x: 1 },
        { id: 't-rookie', k: 'title', en: 'ROOKIE', vi: 'TÂN BINH', r: 'common' },
        { id: 't-night', k: 'title', en: 'NIGHT OWL', vi: 'CÚ ĐÊM', r: 'common' },
        { id: 't-lucky', k: 'title', en: 'LUCKY STAR', vi: 'NGÔI SAO MAY MẮN', r: 'common' },
        { id: 't-combo', k: 'title', en: 'COMBO KING', vi: 'VUA COMBO', r: 'rare' },
        { id: 't-shark', k: 'title', en: 'CARD SHARK', vi: 'CAO THỦ BÀI', r: 'rare' },
        { id: 't-brain', k: 'title', en: 'BIG BRAIN', vi: 'BỘ NÃO VÀNG', r: 'rare' },
        { id: 't-streak', k: 'title', en: 'ON A STREAK', vi: 'ĐANG CHÁY', r: 'rare', x: 1 },
        { id: 't-boss', k: 'title', en: 'THE BOSS', vi: 'TRÙM CUỐI', r: 'epic' },
        { id: 't-legend', k: 'title', en: 'LEGEND', vi: 'HUYỀN THOẠI', r: 'epic', x: 1 },
        { id: 't-champ', k: 'title', en: 'CHAMPION', vi: 'NHÀ VÔ ĐỊCH', r: 'epic', x: 1 },
      ];
      const byId = (id) => ITEMS.find((x) => x.id === id);
      const nm = (it) => (vi() ? it.vi : it.en);
      const KIND = { frame: ['Frame round your picture', 'Khung quanh ảnh đại diện'], color: ['Colour of your name', 'Màu tên của bạn'], title: ['Shown under your name', 'Hiện dưới tên bạn'] };
      const RAR = { common: ['COMMON', 'THƯỜNG'], rare: ['RARE', 'HIẾM'], epic: ['EPIC', 'SIÊU HIẾM'], legendary: ['LEGENDARY', 'HUYỀN THOẠI'] };
      const KINDS = [];   // more kinds of items (zz_looks.js adds card backs, chess sets...)
      // every level gives something: an item, one of the extra avatars (zz_rewards.js), or a free chest
      const LEVEL_ITEM = { 2: 'c-teal', 3: 't-rookie', 4: 'f-teal', 6: 'c-emerald', 7: 't-lucky', 8: 'f-emerald', 9: 'c-sky', 11: 't-brain', 12: 'f-bone', 13: 'c-coral', 14: 't-shark', 16: 'f-coral', 17: 'c-amber', 18: 't-boss', 19: 'f-gold', 25: 't-legend' };
      const LEVEL_AV = { 5: '🐯', 10: '🐧', 15: '🦄', 20: '🐲' };
      const STREAK_ITEM = { 3: 't-streak', 7: 'f-fire', 14: 'c-gold', 30: 't-champ' };
      const howToGet = (it) => {
        if (it.how) return it.how();
        const lv = Object.keys(LEVEL_ITEM).find((l) => LEVEL_ITEM[l] === it.id); if (lv) return L('Reach level ', 'Đạt cấp ') + lv;
        const st = Object.keys(STREAK_ITEM).find((d) => STREAK_ITEM[d] === it.id); if (st) return L(`Play ${st} days in a row`, `Chơi ${st} ngày liên tiếp`);
        return L('Found in chests', 'Có trong rương');
      };

      /* ---------------- weekly ranks (from this week's points) ---------------- */
      const TIERS = [['Bronze', 'Đồng', 0, '#C9824A'], ['Silver', 'Bạc', 60, '#C9D6E3'], ['Gold', 'Vàng', 150, '#F5B041'], ['Diamond', 'Kim cương', 300, '#2DD4BF']];
      const weekPts = () => { try { const w = profile.ptsWeek; return w && w.w === weekKey() ? w.p || 0 : 0; } catch (e) { return 0; } };
      const tierOf = (p) => { let t = TIERS[0]; TIERS.forEach((x) => { if (p >= x[2]) t = x; }); return t; };
      const nextTier = (p) => TIERS.find((x) => x[2] > p) || null;
      const tierName = (t) => (vi() ? t[1] : t[0]);
      const shield = (c, s = 30) => `<svg width="${s}" height="${s}" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" y="0" width="10" height="1" fill="#050E18"/><rect x="0" y="1" width="12" height="6" fill="#050E18"/><rect x="1" y="7" width="10" height="2" fill="#050E18"/><rect x="3" y="9" width="6" height="2" fill="#050E18"/><rect x="5" y="11" width="2" height="1" fill="#050E18"/><rect x="1" y="1" width="10" height="6" fill="${c}"/><rect x="2" y="7" width="8" height="2" fill="${c}"/><rect x="4" y="9" width="4" height="1" fill="${c}"/><rect x="6" y="1" width="5" height="6" fill="rgba(5,14,24,.25)"/><rect x="4" y="3" width="4" height="3" fill="#F7F4EC"/></svg>`;
      const FLAME = (on, s = 18) => `<svg width="${s * 0.8}" height="${s}" viewBox="0 0 8 10" shape-rendering="crispEdges" aria-hidden="true">${on
        ? '<rect x="3" y="0" width="2" height="1" fill="#F5B041"/><rect x="2" y="1" width="4" height="2" fill="#F5B041"/><rect x="1" y="3" width="6" height="4" fill="#F5B041"/><rect x="2" y="7" width="4" height="2" fill="#F5B041"/><rect x="3" y="4" width="2" height="4" fill="#FB7185"/><rect x="4" y="6" width="1" height="2" fill="#F7F4EC"/>'
        : '<rect x="3" y="0" width="2" height="1" fill="#24425F"/><rect x="2" y="1" width="4" height="2" fill="#24425F"/><rect x="1" y="3" width="6" height="4" fill="#24425F"/><rect x="2" y="7" width="4" height="2" fill="#24425F"/>'}</svg>`;
      const CHEST = (open) => `<svg viewBox="0 0 32 28" shape-rendering="crispEdges" aria-hidden="true">${(open
        ? [[6, 0, 20, 2, '#F5B041'], [4, 2, 24, 4, '#8B5A2B'], [4, 2, 24, 1, '#A8743A'], [15, 2, 2, 4, '#F5B041'], [9, 8, 2, 2, '#F7F4EC'], [21, 7, 2, 2, '#F7F4EC'], [15, 6, 2, 3, '#FFE3A6'], [3, 12, 26, 3, '#FFE3A6'], [3, 15, 26, 12, '#8B5A2B'], [3, 15, 26, 2, '#A8743A'], [3, 20, 26, 2, '#5E3A1E'], [14, 17, 4, 5, '#F5B041'], [15, 19, 2, 2, '#050E18']]
        : [[4, 4, 24, 9, '#8B5A2B'], [4, 4, 24, 2, '#A8743A'], [4, 12, 24, 2, '#5E3A1E'], [3, 14, 26, 13, '#8B5A2B'], [3, 14, 26, 2, '#A8743A'], [3, 20, 26, 2, '#5E3A1E'], [8, 4, 2, 23, '#F5B041'], [22, 4, 2, 23, '#F5B041'], [13, 11, 6, 7, '#F5B041'], [15, 14, 2, 2, '#050E18']]
      ).map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`).join('')}</svg>`;
      // a small picture of an item
      function art(it) {
        if (it.art) return it.art(it);
        if (it.k === 'frame') return `<span class="jr-art-fr" style="--fc:${it.c}">${esc(profile.avatar || '🦊')}</span>`;
        if (it.k === 'color') return `<span class="jr-art-c${it.x ? ' shine' : ''}" style="color:${it.c}">Aa</span>`;
        return `<span class="jr-ttl ${it.r}">${esc(nm(it))}</span>`;
      }

      /* ---------------- saved state (profile.rw) ---------------- */
      function R() {
        if (!profile.rw || typeof profile.rw !== 'object') profile.rw = {};
        const r = profile.rw;
        if (!Array.isArray(r.own)) r.own = [];
        if (!Array.isArray(r.fresh)) r.fresh = [];
        if (!r.eq || typeof r.eq !== 'object') r.eq = {};
        if (!r.st || typeof r.st !== 'object') r.st = { day: '', n: 0, best: 0, sh: 0, got: [] };
        if (!Array.isArray(r.st.got)) r.st.got = [];
        if (!r.mis || typeof r.mis !== 'object') r.mis = {};
        r.ws = r.ws || 0;
        return r;
      }
      const owned = (id) => R().own.includes(id) || !!(byId(id) || {}).start;
      function give(it) { const r = R(); if (!it || r.own.includes(it.id)) return false; r.own.push(it.id); r.fresh.push(it.id); return true; }

      /* ---------------- daily missions ---------------- */
      const CARD = new Set(['poker', 'blackjack', 'colorclash', 'kittens', 'fibber', 'thirteen']);
      const BOARD = new Set(['chess', 'checkers', 'c4', 'tictactoe', 'caro', 'hedge', 'tycoon', 'isles', 'manor', 'guild', 'tunnel', 'dominoes', 'naval', 'navalnet']);
      const PARTY = new Set(['trivia', 'funny', 'werewolf', 'doodle', 'impostor', 'digdeep', 'geo', 'wordconnect', 'wordduel', 'daily', 'casefiles']);
      const MIS = {
        play3: { en: 'Play 3 games', vi: 'Chơi 3 ván', goal: 3, xp: 30, ev: () => 1 },
        diff2: { en: 'Play 2 different games', vi: 'Chơi 2 trò khác nhau', goal: 2, xp: 30, ev: (e, s) => { s.g = s.g || []; if (s.g.includes(e.game)) return 0; s.g.push(e.game); return 1; } },
        win2: { en: 'Win 2 games', vi: 'Thắng 2 ván', goal: 2, xp: 40, ev: (e) => (e.win ? 1 : 0) },
        pts25: { en: 'Earn 25 points', vi: 'Kiếm 25 điểm', goal: 25, xp: 35, ev: (e) => e.pts || 0 },
        fun1: { en: 'Get a fun moment (like ON FIRE)', vi: 'Có một khoảnh khắc đỉnh (như ON FIRE)', goal: 1, xp: 40, ev: () => 0 },
        friends1: { en: 'Play a game online with real people', vi: 'Chơi 1 ván online với người thật', goal: 1, xp: 40, ev: (e) => (e.humans >= 2 ? 1 : 0) },
        card2: { en: 'Play 2 card games', vi: 'Chơi 2 ván bài', goal: 2, xp: 30, ev: (e) => (CARD.has(e.game) ? 1 : 0) },
        board2: { en: 'Play 2 board games', vi: 'Chơi 2 ván cờ / board game', goal: 2, xp: 30, ev: (e) => (BOARD.has(e.game) ? 1 : 0) },
        party1: { en: 'Play a quiz, word or party game', vi: 'Chơi 1 trò đố vui, chữ hoặc party', goal: 1, xp: 30, ev: (e) => (PARTY.has(e.game) ? 1 : 0) },
        new1: { en: "Play a game you've never played", vi: 'Chơi 1 trò bạn chưa chơi bao giờ', goal: 1, xp: 40, ev: (e) => (e.first ? 1 : 0) },
      };
      const SLOTS = [['play3', 'diff2'], ['win2', 'pts25', 'fun1'], ['friends1', 'card2', 'board2', 'party1', 'new1']];
      const ALL_XP = 50;
      function missions() {
        const r = R(), d = today();
        if (r.mis.day !== d) {
          const n = dayNo(d), h = (k) => Math.abs(Math.imul(n * 2654435761 + k * 40503, 2246822519) >>> 7);
          r.mis = { day: d, ids: SLOTS.map((s, k) => s[h(k + 1) % s.length]), p: {}, st: {}, done: [], all: 0, fw: 0 };
        }
        return r.mis;
      }
      // move missions on; returns the ones just finished
      function missionStep(ev, onlyId) {
        const m = missions(), fin = [];
        m.ids.forEach((id) => {
          if (onlyId && id !== onlyId) return;
          const M = MIS[id]; if (!M || m.done.includes(id)) return;
          const add = onlyId ? 1 : M.ev(ev, m.st); if (!add) return;
          m.p[id] = Math.min(M.goal, (m.p[id] || 0) + add);
          if (m.p[id] >= M.goal) { m.done.push(id); fin.push(id); profile.xp = (profile.xp || 0) + M.xp; }
        });
        return fin;
      }
      const misName = (id) => (vi() ? MIS[id].vi : MIS[id].en);

      /* ---------------- play streak (days in a row with at least one game) ---------------- */
      function streakDay() {
        const s = R().st, d = today(); if (s.day === d) return null;
        const gap = s.day ? dayNo(d) - dayNo(s.day) : 0; let saved = 0;
        if (!s.day || gap > 1) {
          const missed = gap - 1;
          if (s.day && s.n > 0 && missed <= (s.sh || 0)) { s.sh -= missed; saved = missed; s.n++; } else s.n = 1;
        } else s.n++;
        s.day = d; s.best = Math.max(s.best || 0, s.n);
        if (s.n % 7 === 0 && (s.sh || 0) < 2) s.sh = (s.sh || 0) + 1;   // a shield every 7 days (keep up to 2)
        let item = null;
        if (STREAK_ITEM[s.n] && !s.got.includes(s.n)) { s.got.push(s.n); item = byId(STREAK_ITEM[s.n]); give(item); }
        return { n: s.n, saved, item, shield: s.n % 7 === 0 };
      }

      /* ---------------- chests ---------------- */
      function rollChest() {
        const roll = Math.random(), want = roll < 0.03 ? 'legendary' : roll < 0.15 ? 'epic' : roll < 0.42 ? 'rare' : 'common';
        let pool = ITEMS.filter((x) => !x.x && !owned(x.id) && x.r === want);
        if (!pool.length) pool = ITEMS.filter((x) => !x.x && !owned(x.id));
        if (!pool.length) { profile.xp = (profile.xp || 0) + 50; return { xp: 50 }; }
        const it = pool[Math.floor(Math.random() * pool.length)]; give(it); return { it };
      }

      /* ---------------- what happened in the game that just ended ---------------- */
      let JR = null;     // { at, game, win, lines, xp0, xp1, wk0, wk1, fin, streak, chest, shown }
      const fresh = () => JR && !JR.shown && Date.now() - JR.at < 40000;
      function onMatch(game, result, d, xp0, wk0) {
        if (replay() || game === 'random') return;
        const r = R(), st = profile.stats && profile.stats[game];
        const S = typeof NP !== 'undefined' ? NP.S : null;
        const humans = S && S.online ? S.seats.filter((x) => !x.bot).length : 1;
        const pts = typeof POINTS !== 'undefined' && POINTS.last && Date.now() - POINTS.last.at < 3000 ? POINTS.last.p : 0;
        const win = result === 'win';
        const ev = { game, win, pts, humans, first: !!(st && st.played === 1) };
        const lines = [];
        if (pts) lines.push(['pts', L('Points', 'Điểm'), pts]);
        const streak = streakDay();
        if (streak) { profile.xp = (profile.xp || 0) + 10; lines.push(['xp', L('First game today', 'Ván đầu tiên hôm nay'), 10, 'streak']); }
        r.ws = win ? (r.ws || 0) + 1 : 0;
        if (win && r.ws >= 2) { const b = 5 * Math.min(r.ws, 5); profile.xp = (profile.xp || 0) + b; lines.push(['xp', L(`${r.ws} wins in a row`, `${r.ws} trận thắng liên tiếp`), b, 'streak']); }
        if (result === 'loss' && d && d.place === 2 && (d.n || 0) >= 3) lines.push(['xp', L('So close! 2nd place', 'Suýt nữa! Hạng 2'), 0]);
        const fin = missionStep(ev);
        const m = missions();
        let chest = null;
        if (fin.length && m.done.length === m.ids.length && !m.all) { m.all = 1; profile.xp += ALL_XP; chest = rollChest(); chest.why = 'all'; }
        else if (win && (!m.fw || Math.random() < 0.25)) { chest = rollChest(); chest.why = m.fw ? 'luck' : 'first'; }
        if (win) m.fw = 1;
        JR = { at: Date.now(), game, win, lines, xp0, gameXp: 0, wk0, fin, streak, chest, shown: false };
        try { saveProfileToStorage(); } catch (e) {}
        clearTimeout(onMatch.t); onMatch.t = setTimeout(() => { if (fresh()) mini(); }, 9000);
        // a result screen already on show (some games open it before saving the result)
        setTimeout(() => { const el = document.getElementById('g-modal'); if (fresh() && el && !el.classList.contains('hidden')) inject(el); }, 60);
      }

      /* ---------------- the reward block on the result screen ---------------- */
      function inject(el) {
        if (!fresh()) return;
        const panel = el.querySelector('.panel'); const btns = el.querySelector('#g-modal-lobby'); if (!panel || !btns) return;
        JR.shown = true; clearTimeout(onMatch.t);
        // the old single "Points" box: the reward block shows points now
        el.querySelectorAll('.stat').forEach((s) => { const l = s.querySelector('.lab'); if (l && /^(points|điểm)$/i.test(l.textContent.trim())) s.remove(); });
        const grid = panel.querySelector('.grid.gap-2\\.5'); if (grid) { const n = grid.children.length; if (!n) grid.remove(); else grid.style.gridTemplateColumns = `repeat(${Math.min(3, n)},minmax(0,1fr))`; }
        panel.classList.add('jr-panel');
        const box = document.createElement('div'); box.className = 'jr'; box.setAttribute('data-no-tr', '');
        btns.parentElement.before(box);
        play(box);
      }
      async function play(box) {
        const J = JR, wk1 = weekPts(), xp1 = profile.xp || 0, lv0 = lvl(J.xp0), now = fx() && !calm();
        const allLines = J.lines.concat(J.gameXp ? [['xp', L('XP from this game', 'XP từ ván này'), J.gameXp]] : []).concat(J.fin.map((id) => ['xp', L('Mission: ', 'Nhiệm vụ: ') + misName(id), MIS[id].xp, 'mission']));
        if (J.chest && J.chest.why === 'all') allLines.push(['xp', L('All 3 missions done!', 'Xong cả 3 nhiệm vụ!'), ALL_XP, 'mission']);
        box.innerHTML = `<div class="jr-lines"></div>
          <div class="jr-lab"><span class="jr-lv">${L('LEVEL', 'CẤP')} ${lv0}</span><span class="jr-xpn">${(J.xp0 || 0) % 100} / 100 XP</span></div><div class="jr-bar"><i style="width:${(J.xp0 || 0) % 100}%"></i></div>
          <div class="jr-tier"></div><div class="jr-extra"></div>`;
        const linesEl = box.querySelector('.jr-lines');
        for (const [kind, txt, n, cls] of allLines) {
          const d = document.createElement('div'); d.className = 'jr-ln' + (cls ? ' ' + cls : '');
          d.innerHTML = `<span>${esc(txt)}</span><b class="${kind === 'pts' ? 'pts' : ''}">${n ? '+' + n + (kind === 'pts' ? L(' pts', ' điểm') : kind === 'coin' ? L(' coins', ' xu') : ' XP') : ''}</b>`;
          linesEl.appendChild(d); if (now) { tone({ type: 'square', f1: 700 + linesEl.children.length * 60, f2: 900 + linesEl.children.length * 60, d: 0.05, v: 0.08 }); await wait(230); }
        }
        // the level bar fills (a LEVEL UP pop-up for each new level)
        const bar = box.querySelector('.jr-bar i'), lab = box.querySelector('.jr-xpn'), lvEl = box.querySelector('.jr-lv');
        let x = J.xp0 || 0;
        while (x < xp1) {
          const lvNow = lvl(x), top = lvNow * 100, to = Math.min(top, xp1);
          if (now) await anim(x, to, 650, (v) => { bar.style.width = (v - (lvNow - 1) * 100) + '%'; lab.textContent = `${Math.round(v) - (lvNow - 1) * 100} / 100 XP`; });
          x = to;
          if (x >= top) { await levelUp(lvNow + 1); bar.style.width = '0%'; lvEl.textContent = `${L('LEVEL', 'CẤP')} ${lvNow + 1}`; }
        }
        bar.style.width = (xp1 % 100) + '%'; lab.textContent = `${xp1 % 100} / 100 XP`; lvEl.textContent = `${L('LEVEL', 'CẤP')} ${lvl(xp1)}`;
        // this week's rank
        const t0 = tierOf(J.wk0 || 0), t1 = tierOf(wk1), nx = nextTier(wk1), tierEl = box.querySelector('.jr-tier');
        tierEl.innerHTML = `${shield(t1[3], 22)}<span><b>${esc(tierName(t1).toUpperCase())}</b> · ${wk1} ${L('points this week', 'điểm tuần này')}${nx ? ` · <em>${nx[2] - wk1} ${L('to', 'nữa lên')} ${esc(tierName(nx))}</em>` : ''}</span>`;
        tierEl.onclick = () => openRewards();
        const extra = box.querySelector('.jr-extra');
        if (t1[2] > t0[2]) { if (now) tone({ type: 'sawtooth', f1: 392, f2: 784, d: 0.4, v: 0.08 }); extra.insertAdjacentHTML('beforeend', `<div class="jr-promo">${shield(t1[3], 30)}<div><b>${L('PROMOTED TO', 'LÊN HẠNG')} ${esc(tierName(t1).toUpperCase())}!</b><span>${L('Stay there till Monday to keep it.', 'Giữ hạng tới thứ Hai nhé.')}</span></div></div>`); if (now && typeof celebrate === 'function') celebrate(); }
        if (J.streak) {
          const s = J.streak;
          extra.insertAdjacentHTML('beforeend', `<div class="jr-streak">${FLAME(true, 26)}<div><b>${s.n} ${L(s.n === 1 ? 'DAY' : 'DAYS IN A ROW', 'NGÀY LIÊN TIẾP')}</b><span>${s.saved ? L('Your shield saved your streak!', 'Khiên đã giữ chuỗi ngày của bạn!') : s.shield ? L('You earned a streak shield.', 'Bạn được thêm 1 khiên giữ chuỗi.') : L('Come back tomorrow to keep it going.', 'Mai quay lại để giữ chuỗi nhé.')}</span></div></div>`);
          if (s.item) extra.insertAdjacentHTML('beforeend', revealHTML(s.item, L(`${s.n}-DAY GIFT`, `QUÀ ${s.n} NGÀY`)));
        }
        if (J.chest) await chestBox(extra, J.chest);
        paint();
      }
      const anim = (a, b, ms, each) => new Promise((res) => { const t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / ms), v = a + (b - a) * (1 - Math.pow(1 - k, 3)); each(v); if (k < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      function revealHTML(it, tag) {
        return `<div class="jr-reveal ${it.r}"><div class="jr-pic">${art(it)}</div><div><span class="jr-rar ${it.r}">${esc(tag || (vi() ? RAR[it.r][1] : RAR[it.r][0]))}</span><b>${esc(nm(it))}</b><small>${esc(vi() ? KIND[it.k][1] : KIND[it.k][0])}</small><button class="jr-wear" data-wear="${it.id}">${L('WEAR IT', 'DÙNG NGAY')}</button></div></div>`;
      }
      function chestBox(host, c) {
        return new Promise((res) => {
          const why = { all: L('All missions done: a free chest!', 'Xong hết nhiệm vụ: tặng 1 rương!'), first: L('First win today: a free chest!', 'Thắng ván đầu hôm nay: tặng 1 rương!'), luck: L('A chest dropped!', 'Rơi ra 1 rương!') }[c.why] || '';
          const d = document.createElement('div'); d.className = 'jr-chest';
          d.innerHTML = `<button class="jr-chest-btn wob" aria-label="Open">${CHEST(false)}</button><p>${esc(why)} <b>${L('Tap to open', 'Chạm để mở')}</b></p>`;
          host.appendChild(d); if (fx()) tone({ type: 'square', f1: 300, f2: 500, d: 0.12, v: 0.08 });
          const open = async () => {
            const b = d.querySelector('.jr-chest-btn'); if (!b || b.disabled) return; b.disabled = true; b.classList.remove('wob'); b.classList.add('shaking');
            if (fx()) for (let i = 0; i < 6; i++) tone({ type: 'square', f1: 220 + i * 40, f2: 180 + i * 40, t: i * 0.1, d: 0.05, v: 0.07 });
            await wait(850);
            if (c.it) { d.outerHTML = revealHTML(c.it); if (fx()) [659, 880, 1175, c.it.r === 'epic' ? 1568 : 0].filter(Boolean).forEach((f, i) => tone({ type: 'square', f1: f, t: i * 0.08, d: 0.18, v: 0.09 })); if (c.it.r === 'epic' && fx() && typeof celebrate === 'function') celebrate(); }
            else d.innerHTML = `<p><b>+${c.xp} XP</b> · ${L('You already own everything!', 'Bạn đã có hết mọi thứ!')}</p>`;
            paint(); res();
          };
          d.querySelector('.jr-chest-btn').onclick = open;
          if (!fx()) d.querySelector('.jr-chest-btn').dataset.auto = '1';
          res();   // the rest of the screen does not wait for the tap
        });
      }
      document.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('[data-wear]'); if (!b) return;
        const it = byId(b.dataset.wear); if (!it || !owned(it.id)) return;
        wear(it.id); b.textContent = L('WEARING ✓', 'ĐANG DÙNG ✓'); b.disabled = true;
      });

      /* ---------------- LEVEL UP ---------------- */
      function levelUp(n) {
        return new Promise((res) => {
          const it = LEVEL_ITEM[n] ? byId(LEVEL_ITEM[n]) : null; const av = LEVEL_AV[n];
          let chest = null; if (it) give(it); else if (!av) chest = rollChest();
          try { saveProfileToStorage(); } catch (e) {}
          if (!fx()) return res();
          const prize = it ? `<div class="jr-lv-prize"><div class="jr-pic">${art(it)}</div><div><span class="jr-rar epic">${L('UNLOCKED', 'MỞ KHÓA')}</span><b>${esc(nm(it))}</b><small>${esc(vi() ? KIND[it.k][1] : KIND[it.k][0])}</small></div></div>`
            : av ? `<div class="jr-lv-prize"><div class="jr-pic jr-av">${av}</div><div><span class="jr-rar epic">${L('NEW AVATAR', 'ẢNH MỚI')}</span><b>${L('A new profile picture', 'Một ảnh đại diện mới')}</b><small>${L('Pick it on your profile page', 'Chọn trong trang hồ sơ')}${typeof NET !== 'undefined' && NET.on && !NET.account ? L(' (needs a free account)', ' (cần tài khoản miễn phí)') : ''}</small></div></div>`
            : chest && chest.it ? `<div class="jr-lv-prize"><div class="jr-pic">${art(chest.it)}</div><div><span class="jr-rar ${chest.it.r}">${L('BONUS CHEST', 'RƯƠNG THƯỞNG')}</span><b>${esc(nm(chest.it))}</b><small>${esc(vi() ? KIND[chest.it.k][1] : KIND[chest.it.k][0])}</small></div></div>` : '';
          const el = document.createElement('div'); el.className = 'jr-lvup'; el.setAttribute('data-no-tr', '');
          el.innerHTML = `<div class="jr-rays">${Array.from({ length: 12 }, (_, i) => `<i style="transform:rotate(${i * 30}deg)"></i>`).join('')}</div>
            <div class="jr-lv-in"><small>${L('LEVEL UP', 'LÊN CẤP')}</small><div class="jr-lv-n">${n}</div>${prize}
            <div class="jr-lv-btns">${it ? `<button class="btn-game btn-amber py-3 px-5 text-sm" data-w="1">${L('Wear it now', 'Dùng ngay')}</button>` : ''}<button class="btn-game ${it ? 'btn-graphite' : 'btn-amber'} py-3 px-5 text-sm" data-w="0">${it ? L('Later', 'Để sau') : L('Nice!', 'Tuyệt!')}</button></div></div>`;
          document.body.appendChild(el);
          [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone({ type: 'square', f1: f, t: i * 0.09, d: 0.15, v: 0.09 }));
          if (typeof celebrate === 'function') celebrate();
          const close = (w) => { if (w && it) wear(it.id); el.remove(); paint(); res(); };
          el.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => close(b.dataset.w === '1'); });
        });
      }

      /* ---------------- a small card when there is no result screen (Sea Battle, Daily Word...) ---------------- */
      function mini() {
        if (!fresh() || !fx()) { if (JR) JR.shown = true; return; }
        JR.shown = true;
        const J = JR, xp1 = profile.xp || 0, gain = xp1 - (J.xp0 || 0);
        const el = document.createElement('div'); el.className = 'jr-mini'; el.setAttribute('data-no-tr', '');
        el.innerHTML = `<div class="jr-mini-top"><b>${J.lines.find((l) => l[0] === 'pts') ? '+' + J.lines.find((l) => l[0] === 'pts')[2] + L(' pts', ' điểm') + ' · ' : ''}+${gain} XP</b><span>${L('LEVEL', 'CẤP')} ${lvl(xp1)}</span></div>
          <div class="jr-bar"><i style="width:${xp1 % 100}%"></i></div>${J.fin.map((id) => `<div class="jr-mini-m">✓ ${esc(misName(id))}</div>`).join('')}
          ${J.streak ? `<div class="jr-mini-m">${FLAME(true, 12)} ${J.streak.n} ${L('days in a row', 'ngày liên tiếp')}</div>` : ''}${J.chest && J.chest.it ? `<div class="jr-mini-m">🎁 ${esc(nm(J.chest.it))}</div>` : ''}`;
        el.onclick = () => { el.remove(); openRewards(); };
        document.body.appendChild(el);
        setTimeout(() => el.classList.add('out'), 6500); setTimeout(() => el.remove(), 7000);
        (async () => { for (let n = lvl(J.xp0) + 1; n <= lvl(xp1); n++) await levelUp(n); })();
        paint();
      }

      /* ---------------- hooks into the site's own functions ---------------- */
      // every finished game goes through recordMatch (points are added there too)
      const origRecord = recordMatch;
      recordMatch = function (game, result, eloDelta, d) {
        const xp0 = profile.xp || 0, wk0 = weekPts();
        const r = origRecord.apply(this, arguments);
        try { onMatch(game, result, d || {}, xp0, wk0); } catch (e) { console.warn('rewards', e); }
        return r;
      };
      window.recordMatch = recordMatch;
      // XP from the game: counted in the reward block; the old "Level Up!" toast is replaced by the big pop-up
      awardXP = function (amount) {
        const before = lvl();
        profile.xp = (profile.xp || 0) + amount;
        if (JR && Date.now() - JR.at < 5000) JR.gameXp += amount;
        try { saveProfileToStorage(); } catch (e) {}
        if (lvl() > before && !(JR && Date.now() - JR.at < 5000)) {   // XP outside a game (rare): show it straight away
          (async () => { for (let n = before + 1; n <= lvl(); n++) await levelUp(n); })();
        }
      };
      window.awardXP = awardXP;
      // the result screen
      const origResult = gameResult;
      gameResult = function (o) {
        const r = origResult.apply(this, arguments);
        try { const el = document.getElementById('g-modal'); if (el && fresh()) inject(el); } catch (e) { console.warn('rewards', e); }
        return r;
      };
      window.gameResult = gameResult;
      // fun moments count for the "fun moment" mission
      const origFun = funMoment;
      funMoment = function (seatId, o) {
        const r = origFun.apply(this, arguments);
        try { if (o && o.mine && !replay()) { const fin = missionStep({}, 'fun1'); if (fin.length) { missionToast(fin[0]); saveProfileToStorage(); } } } catch (e) {}
        return r;
      };
      window.funMoment = funMoment;
      function missionToast(id) {
        if (typeof showToast === 'function') showToast(L(`✓ Mission done: ${misName(id)} (+${MIS[id].xp} XP)`, `✓ Xong nhiệm vụ: ${misName(id)} (+${MIS[id].xp} XP)`), 'success');
        if (fx()) tone({ type: 'square', f1: 880, d: 0.07, v: 0.1 }), tone({ type: 'square', f1: 1175, t: 0.08, d: 0.14, v: 0.1 });
      }

      /* ---------------- in-game: good moves, combos ---------------- */
      const CB = { n: 0, game: null };
      function comboEl() {
        let c = document.getElementById('jr-combo');
        if (!c) { c = document.createElement('div'); c.id = 'jr-combo'; c.setAttribute('data-no-tr', ''); document.body.appendChild(c); }
        return c;
      }
      function sparks(x, y, n, spread) {
        if (!fx() || calm()) return;
        const cols = ['#F5B041', '#2DD4BF', '#FB7185', '#34D399', '#F7F4EC'];
        for (let i = 0; i < n; i++) {
          const d = document.createElement('i'); d.className = 'jr-px'; d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.background = cols[i % cols.length]; document.body.appendChild(d);
          const a = Math.random() * Math.PI * 2, r = spread * (0.4 + Math.random() * 0.6);
          const an = d.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r + 30}px)`, opacity: 0 }], { duration: 500 + Math.random() * 250, easing: 'cubic-bezier(.2,.7,.4,1)' });
          an.onfinish = () => d.remove(); setTimeout(() => d.remove(), 1000);
        }
      }
      function good(el, label, o = {}) {
        if (replay()) return;
        const g = typeof activeGame !== 'undefined' ? activeGame : null; if (CB.game !== g) { CB.game = g; CB.n = 0; }
        CB.n++;
        const n = CB.n;
        const f = 520 * Math.pow(2, Math.min(n - 1, 20) / 12); tone({ type: 'square', f1: f, f2: f * 1.5, d: 0.08, v: 0.07 }); tone({ type: 'triangle', f1: f * 2, t: 0.03, d: 0.05, v: 0.04 });
        const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        const x = r && r.width ? r.left + r.width / 2 : innerWidth / 2, y = r && r.height ? r.top + Math.min(r.height / 2, 120) : innerHeight / 2;
        sparks(x, y, 8 + Math.min(n, 12), 60 + n * 4);
        if (label && fx() && !calm()) {
          const p = document.createElement('div'); p.className = 'jr-pop'; p.textContent = label; p.style.left = x + 'px'; p.style.top = y + 'px'; if (n >= 3) p.style.color = '#FB7185';
          document.body.appendChild(p); setTimeout(() => p.remove(), 1000);
        }
        const c = comboEl();
        if (n >= 2) { c.textContent = n >= 5 ? `x${n} ON FIRE!` : `x${n} COMBO`; c.className = n >= 5 ? 'on fire' : 'on'; void c.offsetWidth; c.classList.add('pulse'); clearTimeout(c._t); c._t = setTimeout(() => { c.className = ''; }, 2600); }
        if (n % 5 === 0) {
          [0, 4, 7, 12].forEach((s, i) => tone({ type: 'square', f1: 523 * Math.pow(2, s / 12), t: i * 0.05, d: 0.1, v: 0.08 }));
          if (fx() && !calm()) {
            const b = document.createElement('div'); b.className = 'jr-fire'; b.textContent = n === 5 ? 'ON FIRE!' : n >= 15 ? 'UNSTOPPABLE!' : `x${n}!`; document.body.appendChild(b); setTimeout(() => b.remove(), 1100);
            const body = document.getElementById('gs-body'); if (body) { body.classList.remove('jr-shake'); void body.offsetWidth; body.classList.add('jr-shake'); setTimeout(() => body.classList.remove('jr-shake'), 400); }
          }
        }
      }
      function miss() {
        if (replay()) return;
        if (CB.n >= 3) { const c = comboEl(); c.textContent = 'COMBO LOST'; c.className = 'on lost'; clearTimeout(c._t); c._t = setTimeout(() => { c.className = ''; }, 1400); tone({ type: 'sawtooth', f1: 220, f2: 110, d: 0.18, v: 0.06 }); }
        CB.n = 0;
      }

      /* ---------------- what you wear ---------------- */
      function wear(id) {
        const it = byId(id); if (!it || !owned(id)) return;
        const r = R(); if (it.start) delete r.eq[it.k]; else r.eq[it.k] = id; r.fresh = r.fresh.filter((x) => x !== id);
        if (fx()) tone({ type: 'triangle', f1: 880, f2: 1320, d: 0.08, v: 0.08 });
        try { saveProfileToStorage(); } catch (e) {} paint();
      }
      function unwear(k) { const r = R(); delete r.eq[k]; try { saveProfileToStorage(); } catch (e) {} paint(); }
      // for other players' cards: what I wear, small and safe to share
      function look() { const e = R().eq, f = byId(e.frame), c = byId(e.color), t = byId(e.title); return { f: f ? f.c || null : null, fx: f && f.fr ? f.fr : null, c: c ? c.c : null, cs: c && c.x ? 1 : 0, t: t ? t.id : null }; }
      // turn a look into styles (frame on the picture, colour on the name, title chip)
      function deco(lk) {
        lk = lk || {}; const safe = (c) => (/^#[0-9A-Fa-f]{6}$/.test(c || '') ? c : null);
        const f = safe(lk.f), c = safe(lk.c), t = byId(lk.t);
        const fx = lk.fx && window.LOOKS && LOOKS.frameOk(lk.fx) ? lk.fx : null;
        return { av: fx ? `--afr:${fx};` : f ? `outline:3px solid ${f};outline-offset:2px;` : '', name: c ? `color:${c};${lk.cs ? 'text-shadow:1px 1px 0 #8A5A12;' : ''}` : '', title: t && t.k === 'title' ? `<span class="jr-ttl ${t.r}">${esc(nm(t))}</span>` : '' };
      }

      /* ---------------- painting: side menu, home strip, my look ---------------- */
      function paint() {
        try {
          const r = R(), m = missions(), d = deco(look());
          const av = document.getElementById('nav-avatar'); if (av) av.style.cssText = d.av;
          const un = document.getElementById('nav-username'); if (un) un.style.cssText = d.name;
          let tt = document.getElementById('jr-nav-title');
          const host = un && un.parentElement;
          if (host && !tt) { tt = document.createElement('span'); tt.id = 'jr-nav-title'; tt.setAttribute('data-no-tr', ''); host.after(tt); }
          if (tt) tt.innerHTML = d.title;
          const pav = document.getElementById('prof-avatar'); if (pav) pav.style.cssText = d.av;
          if (window.LOOKS) LOOKS.refresh();
          // side menu button
          let nb = document.getElementById('nav-rewards');
          if (!nb) {
            const after = document.getElementById('nav-friends');
            if (after) { nb = document.createElement('button'); nb.id = 'nav-rewards'; nb.className = 'side-link'; nb.setAttribute('onclick', 'openRewards()');
              nb.innerHTML = `<svg viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="6" width="12" height="8"/><rect x="1" y="4" width="14" height="3"/><rect x="7" y="4" width="2" height="10" fill="#050E18"/><rect x="4" y="1" width="3" height="3"/><rect x="9" y="1" width="3" height="3"/></svg> <span class="jr-nav-l">Rewards</span> <span id="jr-nav-badge" class="fr-navbadge hidden">0</span>`; after.after(nb); }
          }
          if (nb) { nb.setAttribute('data-no-tr', ''); const lb = nb.querySelector('.jr-nav-l'); if (lb) lb.textContent = L('Rewards', 'Phần thưởng'); }
          const left = m.ids.length - m.done.length, badge = document.getElementById('jr-nav-badge');
          if (badge) { const n = left + (r.fresh.length ? 1 : 0); badge.textContent = r.fresh.length ? '!' : left; badge.classList.toggle('hidden', !n); }
          // home strip
          const home = document.getElementById('friends-banner');
          let strip = document.getElementById('jr-home');
          if (home && !strip) { strip = document.createElement('button'); strip.id = 'jr-home'; strip.setAttribute('data-no-tr', ''); strip.onclick = () => openRewards(); home.after(strip); }
          if (strip) {
            const wk = weekPts(), t = tierOf(wk), s = r.st, playedToday = s.day === today();
            const n = s.day && dayNo(today()) - dayNo(s.day) <= 1 ? s.n : 0;
            strip.innerHTML = `<span class="jr-h-st">${FLAME(playedToday, 22)}<b>${n}</b><small>${L(n === 1 ? 'DAY' : 'DAYS', 'NGÀY')}${playedToday ? '' : L(' · PLAY TODAY', ' · CHƠI HÔM NAY')}</small></span>
              <span class="jr-h-m"><small>${L("TODAY'S MISSIONS", 'NHIỆM VỤ HÔM NAY')} ${m.done.length}/${m.ids.length}</small>${m.ids.map((id) => `<i class="${m.done.includes(id) ? 'ok' : ''}"><em style="width:${Math.min(100, ((m.p[id] || 0) / MIS[id].goal) * 100)}%"></em></i>`).join('')}<span class="jr-h-next">${esc(left ? misName(m.ids.find((id) => !m.done.includes(id))) : L('All done! Come back tomorrow', 'Xong hết! Mai quay lại nhé'))}</span></span>
              <span class="jr-h-t">${shield(t[3], 24)}<b>${esc(tierName(t).toUpperCase())}</b><small>${wk} ${L('PTS', 'ĐIỂM')}</small></span>${r.fresh.length ? `<span class="jr-h-new">${L('NEW', 'MỚI')}</span>` : ''}`;
          }
        } catch (e) {}
      }

      /* ---------------- the Rewards page ---------------- */
      let tab = 'frame';
      function openRewards() {
        let el = document.getElementById('jr-page');
        if (!el) { el = document.createElement('div'); el.id = 'jr-page'; el.className = 'fixed inset-0 z-[64] bg-black/80 overflow-y-auto p-3 sm:p-6'; el.setAttribute('data-no-tr', ''); document.body.appendChild(el); el.addEventListener('click', (e) => { if (e.target === el) el.remove(); }); }
        const r = R(), m = missions(), s = r.st, d = deco(look()), xp = profile.xp || 0, wk = weekPts(), t = tierOf(wk), nx = nextTier(wk);
        const n = s.day && dayNo(today()) - dayNo(s.day) <= 1 ? s.n : 0, playedToday = s.day === today();
        // the last 7 days: filled where the streak covers them
        const days = Array.from({ length: 7 }, (_, i) => { const back = 6 - i; const on = playedToday ? back < n : back >= 1 && back - 1 < n; return { on, today: back === 0 }; });
        const nextGift = Object.keys(STREAK_ITEM).map(Number).find((k) => k > n);
        const kinds = [['frame', L('Frames', 'Khung')], ['color', L('Name colours', 'Màu tên')], ['title', L('Titles', 'Danh hiệu')], ...KINDS.map(([k, f]) => [k, f()])];
        const list = ITEMS.filter((it) => it.k === tab);
        // calmer layout (Dec 8 2026, Inna: "less cluttered and easier on the eyes"): one big number per card, explanations folded away
        const toLv = 100 - (xp % 100), mDone = m.done.length;
        el.innerHTML = `<div class="win max-w-3xl mx-auto overflow-hidden"><div class="winbar amber"><span>${L('REWARDS', 'PHẦN THƯỞNG')}</span><button class="pix text-sm" data-x aria-label="Close">✕</button></div>
          <div class="jr-pg jr2">
            <div class="jr2-me"><span class="avatar-tile w-14 h-14 text-3xl" style="${d.av}">${esc(profile.avatar || '🦊')}</span>
              <div class="min-w-0 flex-1"><div class="jr2-name truncate" style="${d.name}">${esc(profile.username || '')}</div>${d.title}
                <div class="jr2-lv"><b>${L('Level', 'Cấp')} ${lvl()}</b><span>${toLv} XP ${L('to the next level', 'nữa lên cấp')}</span></div><div class="jr2-bar"><i style="width:${xp % 100}%"></i></div></div></div>
            <div class="jr2-cards">
              <div class="jr2-card"><div class="jr2-k">${L('Streak', 'Chuỗi ngày')}</div>
                <div class="jr2-big">${FLAME(n > 0, 22)}<b>${n}</b><span>${L(n === 1 ? 'day' : 'days', 'ngày')}</span></div>
                <div class="jr2-dots">${days.map((x) => `<i class="${x.on ? 'on' : ''} ${x.today ? 'today' : ''}"></i>`).join('')}</div>
                <div class="jr2-sub">${nextGift ? L(`Gift on day ${nextGift}`, `Quà ở ngày ${nextGift}`) : L('Keep it going!', 'Giữ chuỗi nhé!')}${s.sh ? ` · ${s.sh} ${L(s.sh === 1 ? 'shield' : 'shields', 'khiên')}` : ''}</div></div>
              <div class="jr2-card"><div class="jr2-k">${L("Today's missions", 'Nhiệm vụ hôm nay')}</div>
                <div class="jr2-big"><b>${mDone}</b><span>/ ${m.ids.length} ${L('done', 'xong')}</span></div>
                <div class="jr2-mis">${m.ids.map((id) => { const M = MIS[id], p = Math.min(M.goal, m.p[id] || 0), ok = m.done.includes(id); return `<div class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : ''}</i><span>${esc(misName(id))}</span><small>${ok ? '+' + M.xp : p + '/' + M.goal}</small></div>`; }).join('')}</div></div>
              <div class="jr2-card"><div class="jr2-k">${L('This week', 'Tuần này')}</div>
                <div class="jr2-big">${shield(t[3], 26)}<b class="jr2-tier">${esc(tierName(t))}</b></div>
                <div class="jr2-bar amb"><i style="width:${nx ? Math.min(100, ((wk - t[2]) / (nx[2] - t[2])) * 100) : 100}%"></i></div>
                <div class="jr2-sub">${wk} ${L('pts', 'điểm')}${nx ? ` · ${nx[2] - wk} ${L('to', 'nữa lên')} ${esc(tierName(nx))}` : ''}</div></div>
            </div>
            ${window.LOOKS ? LOOKS.shopHTML() : ''}
            <div class="jr2-col">
              <div class="jr2-colh"><span>${L('My collection', 'Bộ sưu tập')}</span><small>${ITEMS.filter((x) => owned(x.id)).length} / ${ITEMS.length}</small></div>
              <div class="jr2-tabs">${kinds.map(([k, lb]) => `<button class="${k === tab ? 'on' : ''}" data-tab="${k}">${esc(lb)}</button>`).join('')}</div>
              <div class="jr2-grid">${list.map((it) => { const own = owned(it.id), on = r.eq[it.k] === it.id; return `<button class="jr2-it ${own ? '' : 'locked'} ${on ? 'on' : ''}" data-it="${it.id}"><span class="jr-pic">${art(it)}</span><b>${esc(nm(it))}</b><small>${own ? (on ? L('Wearing', 'Đang dùng') : r.fresh.includes(it.id) ? L('New!', 'Mới!') : L('Tap to wear', 'Chạm để dùng')) : '🔒 ' + esc(howToGet(it))}</small></button>`; }).join('')}</div>
              ${r.eq[tab] ? `<button class="jr-off" data-off="${tab}">${L('Take it off', 'Bỏ ra')}</button>` : ''}
            </div>
            <details class="jr2-how"><summary>${L('How rewards work', 'Phần thưởng hoạt động thế nào')}</summary>
              <p><b>${L('Streak', 'Chuỗi ngày')}:</b> ${L('play one game a day. Every 7 days you get a shield, which saves your streak if you miss a day.', 'mỗi ngày chơi 1 ván. Cứ 7 ngày được 1 khiên, giúp giữ chuỗi nếu bạn lỡ 1 ngày.')}</p>
              <p><b>${L('Missions', 'Nhiệm vụ')}:</b> ${L(`3 new ones every day. Finish all 3 for +${ALL_XP} XP and a free chest.`, `Mỗi ngày 3 nhiệm vụ mới. Xong cả 3 được +${ALL_XP} XP và 1 rương miễn phí.`)}</p>
              <p><b>${L('Weekly rank', 'Hạng tuần')}:</b> ${TIERS.map((x) => `${esc(tierName(x))} ${x[2]}`).join(' · ')} ${L('points. Starts again every Monday.', 'điểm. Tính lại mỗi thứ Hai.')}</p>
              <p><b>${L('Collection', 'Bộ sưu tập')}:</b> ${L('other players see your frame, name colour and title. Everything is free: earned by playing, never bought.', 'người khác thấy khung, màu tên và danh hiệu của bạn. Tất cả miễn phí: chơi để nhận, không bao giờ phải mua.')}</p>
            </details>
          </div></div>`;
        el.querySelector('[data-x]').onclick = () => el.remove();
        el.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; openRewards(); }; });
        el.querySelectorAll('[data-it]').forEach((b) => { b.onclick = () => { const it = byId(b.dataset.it); if (!owned(it.id)) { if (typeof showToast === 'function') showToast('🔒 ' + howToGet(it), 'info'); return; } wear(it.id); openRewards(); }; });
        if (window.LOOKS) LOOKS.bindShop(el, openRewards);
        el.querySelectorAll('[data-off]').forEach((b) => { b.onclick = () => { unwear(b.dataset.off); openRewards(); }; });
        // seen: the NEW marks of this tab go away
        const before = r.fresh.length; r.fresh = r.fresh.filter((id) => byId(id) && byId(id).k !== tab); if (r.fresh.length !== before) { try { saveProfileToStorage(); } catch (e) {} paint(); }
      }

      window.JUICE = { good, miss, look, deco, paint, open: openRewards, ITEMS, KINDS, KIND, RAR, MIS, TIERS, missions, levelUp, get JR() { return JR; }, R, _reset: () => { CB.n = 0; } };
      window.openRewards = openRewards;
      document.addEventListener('ps-lang', () => { paint(); if (document.getElementById('jr-page')) openRewards(); });
      document.addEventListener('ps-online', () => setTimeout(paint, 300));
      setInterval(() => { if (!document.hidden) paint(); }, 4000);   // a new day, a profile loaded from the account...
      setTimeout(paint, 0);
    })();
