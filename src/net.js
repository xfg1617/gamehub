    /* =========================================================================
       ONLINE: real accounts, rooms, live moves, chat and ranked Elo.
       - With src/online.json filled in (Supabase project address + public key) the hub goes online.
       - Without it, NET.on stays false and everything works offline against bots, exactly as before.
       - localStorage.ps_net_local = '1' switches on a stand-in service that links the browser tabs of
         one computer. It is only for testing; real players never see it.
       Every game talks to NET only, never to Supabase directly:
         NET.start() · NET.me · NET.setName(name, avatar)
         NET.chatHistory(room) · NET.chatSend(room, text) · NET.chatSub(room, fn) · NET.report(id, why)
         NET.onOnline(fn)  (live count of people online)
         NET.quickMatch(game, settings) · NET.enterRoom(code, game, settings) · NET.watchRoom(code, fn)
         NET.sendMove(code, move, index) · NET.ping(code) · NET.reportResult(code, result) · NET.leave(code)
         NET.openRooms() · NET.leaderboard(game) · NET.rating(game) · NET.profileOf(id)
       ========================================================================= */
    const NET = { on: false, mode: 'off', me: null, count: 0, _cbs: [] };
    const DM_NO = 'You can only message your friends, or players who are playing as a guest.';
    (function setupNet() {
      const cfg = window.PS_ONLINE || {};
      const local = (() => { try { return localStorage.getItem('ps_net_local') === '1'; } catch (e) { return false; } })();
      const K = 32;
      // Monday of this week (UTC), the day the weekly points leaderboard starts again
      const weekStart = () => { const t = new Date(); const d = (t.getUTCDay() + 6) % 7; return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - d)).toISOString().slice(0, 10); };
      const eloDelta = (ra, rb, score) => Math.round(K * (score - 1 / (1 + Math.pow(10, (rb - ra) / 400))));
      const scoreOf = (r) => (r === 'win' ? 1 : r === 'draw' ? 0.5 : 0);
      const flip = (r) => (r === 'win' ? 'loss' : r === 'loss' ? 'win' : 'draw');
      const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const newCode = () => Array.from({ length: 4 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');
      // the chat word filter (the service runs the same filter, this one just saves a round trip)
      const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fag', 'retard', 'whore', 'slut', 'dick', 'pussy', 'kys'];
      // swear filter + privacy: email addresses and phone numbers typed into chat are hidden from everyone
      NET.clean = (t) => BAD.reduce((s, w) => s.replace(new RegExp(w + '\\w*', 'gi'), (m) => '*'.repeat(m.length)), String(t))
        .replace(/[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}/gi, '[email hidden]')
        .replace(/\+?\d[\d\s().-]{8,}\d/g, (m) => (m.replace(/\D/g, '').length >= 9 ? '[number hidden]' : m));
      NET.onOnline = (fn) => { NET._cbs.push(fn); fn(NET.count); };
      const setCount = (n) => { NET.count = n; NET._cbs.forEach((f) => { try { f(n); } catch (e) {} }); };

      /* ================= the stand-in service (tests only): tabs of one computer ================= */
      function localBackend() {
        const KEY = 'psnet_db', bc = 'BroadcastChannel' in window ? new BroadcastChannel('psnet') : null;
        // tabs opened from this one (tests open them with window.open) share ONE copy of the data in memory, so
        // nothing is lost between tabs; other tabs fall back to localStorage
        const hub = (() => { try { if (window.opener && window.opener.__psnet) { window.opener.__psnet.used = true; return window.opener.__psnet; } } catch (e) {} return null; })() || (window.__psnet = { d: null, used: false });
        const load = () => { if (hub.used && hub.d) return JSON.parse(JSON.stringify(hub.d)); try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
        const db = () => { const d = load(); d.profiles = d.profiles || {}; d.ratings = d.ratings || {}; d.rooms = d.rooms || {}; d.messages = d.messages || []; d.seq = d.seq || 0; return d; };
        const save = (d, note) => { hub.d = JSON.parse(JSON.stringify(d)); localStorage.setItem(KEY, JSON.stringify(d)); if (bc) bc.postMessage(note || {}); fire(note || {}); };
        const subs = new Set(); const fire = (n) => subs.forEach((f) => { try { f(n); } catch (e) {} });
        if (bc) bc.onmessage = (e) => fire(e.data || {});
        window.addEventListener('storage', (e) => { if (e.key === KEY) fire({}); });
        let uid; try { uid = sessionStorage.getItem('psnet_uid'); if (!uid) { uid = 'u' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('psnet_uid', uid); } } catch (e) { uid = 'u' + Math.random().toString(36).slice(2, 10); }
        const now = () => Date.now();
        const room = (d, code) => { const r = d.rooms[code]; if (!r) throw new Error('No room with that code.'); return r; };
        const B = {
          async start() { const email = sessionStorage.getItem('psnet_email'); const d = db(); d.acct = d.acct || {}; if (d.acct[uid] !== !!email) { d.acct[uid] = !!email; save(d); } return { id: uid, guest: !email, email }; },
          // accounts on the stand-in: email -> { pw, uid } in the shared test data
          async upgrade(email, pw) { const d = db(); d.users = d.users || {}; if (d.users[email]) return { error: 'That email already has an account. Log in instead.' }; d.users[email] = { pw, uid }; save(d); sessionStorage.setItem('psnet_email', email); return {}; },
          async signIn(email, pw) { const d = db(); const u = (d.users || {})[email]; if (!u || u.pw !== pw) return { error: 'Wrong email or password.' }; sessionStorage.setItem('psnet_uid', u.uid); sessionStorage.setItem('psnet_email', email); return { reload: true }; },
          async google() { return { error: 'Google sign-in only works on the real site.' }; },
          async reset() { return {}; },
          async setPassword() { return {}; },
          async signOut() { sessionStorage.removeItem('psnet_uid'); sessionStorage.removeItem('psnet_email'); return { reload: true }; },
          async loadSave() { const d = db(); return (d.saves || {})[uid] || null; },
          async pushSave(data) { const d = db(); d.saves = d.saves || {}; d.saves[uid] = { data, updated: Date.now() }; save(d); },
          async setName(name, avatar) {
            const d = db(); const taken = Object.entries(d.profiles).some(([id, p]) => id !== uid && p.name.toLowerCase() === name.toLowerCase());
            if (taken) return { error: 'taken' };
            d.profiles[uid] = { name, avatar }; save(d, { k: 'p' }); return {};
          },
          async history(roomId) { const d = db(); return d.messages.filter((m) => m.room === roomId).slice(-50).map((m) => ({ ...m, name: (d.profiles[m.uid] || {}).name || '?', avatar: (d.profiles[m.uid] || {}).avatar || '🙂' })); },
          async send(roomId, text) {
            const d = db(); const recent = d.messages.filter((m) => m.uid === uid && now() - m.at < 10000).length;
            if (recent >= 5) throw new Error('Slow down a little!');
            const m = { id: ++d.seq, room: roomId, uid, text: NET.clean(text), at: now() }; d.messages.push(m); d.messages = d.messages.slice(-500); save(d, { k: 'msg', room: roomId });
          },
          sub(roomId, fn) {
            let last = (db().messages.slice(-1)[0] || { id: 0 }).id;
            const f = (n) => { if (n.k && n.k !== 'msg') return; const d = db(); d.messages.filter((m) => m.room === roomId && m.id > last).forEach((m) => { last = m.id; fn({ ...m, name: (d.profiles[m.uid] || {}).name || '?', avatar: (d.profiles[m.uid] || {}).avatar || '🙂' }); }); };
            subs.add(f); return () => subs.delete(f);
          },
          async report() {},
          presence() {
            const beat = () => { try { const p = JSON.parse(localStorage.getItem('psnet_pres') || '{}'); p[uid] = now(); Object.keys(p).forEach((k) => { if (now() - p[k] > 20000) delete p[k]; }); localStorage.setItem('psnet_pres', JSON.stringify(p)); NET.onlineIds = new Set(Object.keys(p));
              const a = JSON.parse(localStorage.getItem('psnet_act') || '{}'); a[uid] = NET.myActivity || ''; localStorage.setItem('psnet_act', JSON.stringify(a)); NET.activity = new Map(Object.keys(p).map((k) => [k, a[k] || ''])); setCount(Object.keys(p).length); } catch (e) {} };
            beat(); setInterval(beat, 5000); NET._retrack = beat;
          },
          async create(game, settings, pub, code) {
            const d = db(); let c = (code || '').toUpperCase();
            if (!/^[A-Z0-9]{4,6}$/.test(c) || (d.rooms[c] && d.rooms[c].status !== 'done')) c = newCode();
            d.rooms[c] = { code: c, game, settings: settings || {}, is_public: !!pub, host: uid, guest: null, first: null, status: 'waiting', moves: [], host_seen: now(), guest_seen: null, created_at: now() };
            save(d, { k: 'room', code: c }); return d.rooms[c];
          },
          async join(code) {
            const d = db(); const r = room(d, code.toUpperCase());
            if (r.host === uid || r.guest === uid) return r;
            if (r.guest) throw new Error('That room is already full.');
            if (r.status !== 'waiting') throw new Error('That game is already over.');
            r.guest = uid; r.status = 'playing'; r.guest_seen = now(); r.first = Math.random() < 0.5 ? r.host : uid;
            save(d, { k: 'room', code: r.code }); return r;
          },
          async quick(game, settings) {
            const d = db();
            const r = Object.values(d.rooms).filter((x) => x.game === game && x.is_public && x.status === 'waiting' && !x.guest && x.host !== uid && now() - x.host_seen < 30000).sort((a, b) => a.created_at - b.created_at)[0];
            if (r) return B.join(r.code);
            Object.values(d.rooms).forEach((x) => { if (x.host === uid && x.status === 'waiting') x.status = 'done'; }); save(d);
            return B.create(game, settings, true);
          },
          async get(code) { return db().rooms[code] || null; },
          // a live channel for one table: instant messages + who is here (BroadcastChannel between tabs)
          channel(name, meta, opt) {
            const quiet = !!(opt && opt.quiet);              // quiet = listen only: see who is there without being counted
            const bch = new BroadcastChannel('np:' + name), hs = {}, here = {}; let pres = () => {}, dead = false;
            const list = () => Object.entries(here).filter(([, x]) => x.id === uid || now() - x.last < 5000).map(([id, x]) => ({ uid: id, ...x.meta }));
            const upd = () => { const l = list(); pres(l); };
            if (!quiet) here[uid] = { id: uid, last: now(), meta };
            bch.onmessage = (ev) => { const m = ev.data || {}; if (dead) return;
              if (m.e === '_here') { const was = !!here[m.from]; here[m.from] = { last: now(), meta: m.d }; if (!was) { upd(); if (!quiet) bch.postMessage({ e: '_here', d: meta, from: uid }); } return; }
              if (m.e === '_bye') { delete here[m.from]; upd(); return; }
              if (m.e === '_who') { if (!quiet) bch.postMessage({ e: '_here', d: meta, from: uid }); return; }
              const h = hs[m.e]; if (h) h(m.d, m.from); };
            const beat = setInterval(() => { if (dead) return; if (!quiet) bch.postMessage({ e: '_here', d: meta, from: uid }); const before = Object.keys(here).length; Object.keys(here).forEach((k) => { if (k !== uid && now() - here[k].last > 5000) delete here[k]; }); if (Object.keys(here).length !== before) upd(); }, 1500);
            if (quiet) bch.postMessage({ e: '_who', from: uid }); else bch.postMessage({ e: '_here', d: meta, from: uid }); setTimeout(upd, 0);
            return { ready: Promise.resolve(), send: async (e, d) => { if (!dead) bch.postMessage({ e, d, from: uid }); }, on: (e, f) => { hs[e] = f; }, presence: (f) => { pres = f; upd(); }, members: () => list(),
              close: () => { if (dead) return; if (!quiet) bch.postMessage({ e: '_bye', from: uid }); dead = true; clearInterval(beat); bch.close(); } };
          },
          watch(code, fn) { let last = ''; const f = () => { const r = db().rooms[code]; if (!r) return; const s = JSON.stringify(r); if (s !== last) { last = s; fn(r); } }; subs.add(f); f(); return () => subs.delete(f); },
          async move(code, mv, idx) {
            const d = db(); const r = room(d, code);
            if (r.host !== uid && r.guest !== uid) throw new Error('Not your room.');
            if (r.status !== 'playing') throw new Error('The game is not running.');
            if (idx !== r.moves.length) throw new Error('out of sync');
            if ((mv.t || 'move') === 'move') {
              const n = r.moves.filter((x) => (x.t || 'move') === 'move').length;
              const expect = n % 2 === 0 ? r.first : r.first === r.host ? r.guest : r.host;
              if (uid !== expect) throw new Error('Not your turn.');
            }
            r.moves.push({ ...mv, by: uid, n: r.moves.length }); save(d, { k: 'room', code }); return r.moves.length;
          },
          async ping(code) { const d = db(); const r = d.rooms[code]; if (!r) return; if (r.host === uid) r.host_seen = now(); else if (r.guest === uid) r.guest_seen = now(); save(d, { k: 'room', code }); },
          async leave(code) { const d = db(); const r = d.rooms[code]; if (r && r.host === uid && r.status === 'waiting') { r.status = 'done'; save(d, { k: 'room', code }); } },
          async result(code, res) {
            const d = db(); const r = room(d, code);
            if (r.status === 'done') return { ...(r.result || {}), final: true };
            if (r.host === uid) r.host_report = res; else if (r.guest === uid) r.guest_report = res; else throw new Error('Not your game.');
            let hr = r.host_report, gr = r.guest_report;
            const away = (t) => !t || now() - t > 60000;
            if (hr && gr) { if (!(hr === flip(gr))) { r.status = 'done'; r.result = { disputed: true }; save(d, { k: 'room', code }); return { final: true, disputed: true }; } }
            else if (hr && (hr === 'loss' || away(r.guest_seen))) gr = flip(hr);
            else if (gr && (gr === 'loss' || away(r.host_seen))) hr = flip(gr);
            else { save(d, { k: 'room', code }); return { final: false }; }
            const key = (u) => u + ':' + r.game, rt = (u) => (d.ratings[key(u)] = d.ratings[key(u)] || { elo: 1200, games: 0, wins: 0, losses: 0, draws: 0 });
            const a = rt(r.host), b = rt(r.guest), ra = a.elo, rb = b.elo;
            const dl = r.is_public ? eloDelta(ra, rb, scoreOf(hr)) : 0;
            if (r.is_public) { a.elo += dl; b.elo -= dl; [[a, hr], [b, gr]].forEach(([x, rr]) => { x.games++; x[rr === 'win' ? 'wins' : rr === 'loss' ? 'losses' : 'draws']++; }); }
            r.status = 'done'; r.result = { host: hr, delta_host: dl, host_elo: a.elo, guest_elo: b.elo, ranked: r.is_public };
            save(d, { k: 'room', code }); return { ...r.result, final: true };
          },
          async openRooms() { const d = db(); return Object.values(d.rooms).filter((x) => x.is_public && x.status === 'waiting' && x.host !== uid && now() - x.host_seen < 30000).map((x) => ({ code: x.code, game: x.game, name: (d.profiles[x.host] || {}).name || '?', avatar: (d.profiles[x.host] || {}).avatar || '🙂', elo: (d.ratings[x.host + ':' + x.game] || {}).elo || 1200 })); },
          async leaderboard(game) { const d = db(); return Object.entries(d.ratings).filter(([k]) => k.endsWith(':' + game)).map(([k, v]) => ({ id: k.split(':')[0], ...v, name: (d.profiles[k.split(':')[0]] || {}).name || '?', avatar: (d.profiles[k.split(':')[0]] || {}).avatar || '🙂' })).sort((a, b) => b.elo - a.elo).slice(0, 50); },
          async rating(game) { return (db().ratings[uid + ':' + game] || { elo: 1200, games: 0 }); },
          /* points (stand-in for backend/points.sql) */
          async addPoints(n, won) {
            const d = db(); d.points = d.points || {}; const wk = weekStart(), r = d.points[uid] || { total: 0, week: 0, ws: wk, games: 0, wg: 0, wins: 0, ww: 0 };
            n = Math.max(0, Math.min(12, n | 0)); if (r.ws !== wk) { r.week = 0; r.wg = 0; r.ww = 0; r.ws = wk; }
            r.total += n; r.week += n; r.games++; r.wg++; if (won) { r.wins++; r.ww++; }
            d.points[uid] = r; save(d, { k: 'pts' }); return { total: r.total, week: r.week };
          },
          /* Dig Deep answers (stand-in for backend/digdeep.sql) */
          async digCounts(lang, ids) {
            const d = db(), g = (d.dig || {})[lang] || {}; const out = [];
            ids.forEach((pid) => { const r = g[pid]; if (r) Object.entries(r.a).forEach(([ans, n]) => out.push({ pid, ans, n, total: r.t })); });
            return out;
          },
          async digSubmit(day, lang, ans) {
            const d = db(); d.dig = d.dig || {}; d.digDone = d.digDone || {}; const k = uid + ':' + lang + ':' + day;
            if (day > 0 && d.digDone[k]) return false; if (day > 0) d.digDone[k] = 1;
            const g = d.dig[lang] = d.dig[lang] || {};
            (ans || []).slice(0, 10).forEach(([pid, a]) => { const r = g[pid] = g[pid] || { t: 0, a: {} }; r.t++; if (a) r.a[a] = (r.a[a] || 0) + 1; });
            save(d, { k: 'dig' }); return true;
          },
          async pointsBoard(scope) {
            const d = db(), wk = weekStart(), fr = d.friends || [];
            const isFr = (id) => id === uid || fr.some((f) => f.status === 'accepted' && ((f.from === uid && f.to === id) || (f.from === id && f.to === uid)));
            const rows = Object.entries(d.points || {}).filter(([id]) => scope !== 'friends' || isFr(id)).map(([id, r]) => { const all = scope === 'all', cur = r.ws === wk;
              return { user_id: id, name: (d.profiles[id] || {}).name || '?', avatar: (d.profiles[id] || {}).avatar || '🙂', points: all ? r.total : cur ? r.week : 0, games: all ? r.games : cur ? r.wg : 0, wins: all ? r.wins : cur ? r.ww : 0, me: id === uid }; })
              .filter((r) => r.points > 0).sort((a, b) => b.points - a.points || a.games - b.games);
            rows.forEach((r, i) => { r.rank = i + 1; });
            return rows.filter((r) => r.rank <= 50 || r.me);
          },
          async profileOf(id) { const p = db().profiles[id]; return p || { name: 'Player', avatar: '🙂' }; },
          /* friends (stand-in) */
          async searchPlayers(q) { q = String(q || '').trim().toLowerCase(); if (q.length < 2) return []; const d = db(); return Object.entries(d.profiles).filter(([, p]) => p.name.toLowerCase().includes(q)).slice(0, 20).map(([id, p]) => ({ id, name: p.name, avatar: p.avatar })); },
          async playerCard(id) {
            const d = db(), p = d.profiles[id]; if (!p) return null; const fr = d.friends || [];
            const rel = id === uid ? 'me' : fr.some((f) => f.status === 'accepted' && ((f.from === uid && f.to === id) || (f.from === id && f.to === uid))) ? 'friends' : fr.some((f) => f.from === uid && f.to === id) ? 'sent' : fr.some((f) => f.from === id && f.to === uid) ? 'asked' : 'none';
            const ratings = Object.entries(d.ratings).filter(([k, v]) => k.startsWith(id + ':') && v.games > 0).map(([k, v]) => ({ game: k.split(':')[1], elo: v.elo, games: v.games, wins: v.wins })).sort((a, b) => b.elo - a.elo);
            return { id, name: p.name, avatar: p.avatar, since: 'Nov 2026', ratings, friend: rel };
          },
          async publishStats(o) { const d = db(); d.pstats = d.pstats || {}; d.pstats[uid] = o; save(d, { k: 'ps' }); },
          // stand-in for tests: the owner is the tab with sessionStorage ps_owner_test set; numbers from the players' published stats
          async isOwner() { try { return sessionStorage.getItem('ps_owner_test') === '1'; } catch (e) { return false; } },
          async ownerStats() {
            if (!(await this.isOwner())) throw new Error('This page is private.');
            const ps = Object.values(db().pstats || {}), games = {}, today = new Date().toISOString().slice(0, 10);
            ps.forEach((o) => Object.entries(o.games || {}).forEach(([g, a]) => { games[g] = games[g] || { g, n: 0, p: 0 }; games[g].n += a[0]; games[g].p++; }));
            const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); days.push({ d, new: d === today ? ps.length : 0, played: d === today ? ps.filter((o) => o.played > 0).length : 0, accounts: 0, rooms: 0, chats: 0 }); }
            return { total: ps.length, accounts: ps.filter((o) => !o.guest).length, played: ps.filter((o) => o.played > 0).length, returned: 0, new_today: ps.length, active_today: ps.length,
              games_total: ps.reduce((t, o) => t + (o.played || 0), 0), days, games: Object.values(games).sort((x, y) => y.n - x.n) };
          },
          async playerStats(id) { return (db().pstats || {})[id] || null; },
          // stand-in for the Problems list (backend/error-log.sql)
          async reportErrors(list) { const d = db(); d.errs = d.errs || []; list.forEach((e) => { const o = d.errs.find((x) => x.uid === uid && x.m === e.m && x.g === e.g && x.d === e.d); if (o) { o.n += e.n; o.last = new Date().toISOString(); } else d.errs.push(Object.assign({ uid, last: new Date().toISOString() }, e)); }); save(d, { k: 'er' }); },
          async ownerErrors() {
            if (!(await this.isOwner())) throw new Error('This page is private.');
            const g = {}; (db().errs || []).forEach((e) => { const k = e.g + '|' + e.m, o = g[k] = g[k] || { m: e.m, g: e.g, p: new Set(), n: 0, d: new Set(), last: e.last }; o.p.add(e.uid); o.n += e.n; o.d.add(e.d); if (e.last > o.last) o.last = e.last; });
            const list = Object.values(g).map((o) => Object.assign(o, { p: o.p.size, d: [...o.d] })).sort((a, b) => b.p - a.p || b.n - a.n);
            return { total: list.reduce((t, o) => t + o.n, 0), players: new Set((db().errs || []).map((e) => e.uid)).size, list };
          },
          async friends() {
            const d = db(), fr = d.friends || [], pr = (id) => ({ id, name: (d.profiles[id] || {}).name || 'Player', avatar: (d.profiles[id] || {}).avatar || '🙂' });
            return { friends: fr.filter((f) => f.status === 'accepted' && (f.from === uid || f.to === uid)).map((f) => pr(f.from === uid ? f.to : f.from)),
              incoming: fr.filter((f) => f.status === 'pending' && f.to === uid).map((f) => pr(f.from)), outgoing: fr.filter((f) => f.status === 'pending' && f.from === uid).map((f) => pr(f.to)) };
          },
          async addFriend(id) { const d = db(); d.friends = d.friends || []; const back = d.friends.find((f) => f.from === id && f.to === uid); if (back) back.status = 'accepted'; else if (!d.friends.some((f) => f.from === uid && f.to === id)) d.friends.push({ from: uid, to: id, status: 'pending', at: now() }); save(d, { k: 'fr' }); },
          async acceptFriend(id) { const d = db(); (d.friends || []).forEach((f) => { if (f.from === id && f.to === uid) f.status = 'accepted'; }); save(d, { k: 'fr' }); },
          async removeFriend(id) { const d = db(); d.friends = (d.friends || []).filter((f) => !((f.from === uid && f.to === id) || (f.from === id && f.to === uid))); save(d, { k: 'fr' }); },
          async dmHistory(id) { const d = db(); return (d.dms || []).filter((m) => (m.from === uid && m.to === id) || (m.from === id && m.to === uid)).slice(-60); },
          async dmPeople() { const d = db(), seen = {}; (d.dms || []).slice().reverse().forEach((m) => { const o = m.from === uid ? m.to : m.to === uid ? m.from : null; if (o && !seen[o]) seen[o] = { id: o, name: (d.profiles[o] || {}).name || 'Player', avatar: (d.profiles[o] || {}).avatar || '🙂', last: m }; }); return Object.values(seen); },
          async dmSend(id, text) {
            const d = db(), ok2 = (d.friends || []).some((f) => f.status === 'accepted' && ((f.from === uid && f.to === id) || (f.from === id && f.to === uid)));
            const guest = (x) => (d.acct || {})[x] === false && !Object.values(d.users || {}).some((u) => u.uid === x);   // guests can message and be messaged (Dec 2026)
            if (!ok2 && !guest(uid) && !guest(id)) throw new Error(DM_NO);
            d.dms = d.dms || []; d.seq = (d.seq || 0) + 1; d.dms.push({ id: d.seq, from: uid, to: id, text: NET.clean(text).slice(0, 300), at: now() }); save(d, { k: 'dm' });
          },
          onSocial(fn) {
            let last = ((db().dms || []).slice(-1)[0] || { id: 0 }).id, frKey = JSON.stringify(db().friends || []);
            const f = (n) => { if (n.k && !['dm', 'fr'].includes(n.k)) return; const d = db();
              (d.dms || []).filter((m) => m.id > last).forEach((m) => { last = m.id; if (m.to === uid) fn({ type: 'dm', id: m.id, from: m.from, text: m.text, at: m.at }); });
              const k = JSON.stringify(d.friends || []); if (k !== frKey) { frKey = k; fn({ type: 'fr' }); } };
            subs.add(f); return () => subs.delete(f);
          },
        };
        return B;
      }

      /* ================= Supabase (the real service) ================= */
      function supaBackend() {
        let sb, uid;
        // Coming back from Google: the sign-in details are in the address (#access_token=... or #error=...). Keep a copy
        // straight away: the page tidies its address (router, invite links) before the online service has loaded,
        // and losing them left people still showing as a guest after signing in with Google (Nov 2026).
        const AUTH_BACK = (() => { const h = location.hash || '', q = location.search || '';
          return /access_token=|error_description=|error_code=|[?&]code=|[?&]token_hash=/.test(h + q) ? { h, q, path: location.pathname } : null; })();
        const err = (e) => { const m = (e && (e.message || e.error_description)) || String(e); return new Error(/full/.test(m) ? 'That room is already full.' : /no such room/.test(m) ? 'No room with that code.' : /over/.test(m) ? 'That game is already over.' : /slow/i.test(m) ? 'Slow down a little!'
          : NETERR.test(m) ? 'Connection problem. Check your internet and try again.' : AUTHERR.test(m) ? 'Your connection to GameHub timed out. Please try again.' : m); };
        const ok = ({ data, error }) => { if (error) throw err(error); return data; };
        // Phones and tablets that sleep or switch Wi-Fi can come back with an expired sign-in ("permission denied")
        // or a dropped request ("Load failed" on iPad/iPhone, "Failed to fetch" elsewhere). Every server call refreshes the
        // sign-in when it is about to expire, and retries once after refreshing / after a short wait (Inna, Nov 2026).
        const NETERR = /load failed|failed to fetch|networkerror|network request failed|fetch failed/i, AUTHERR = /permission denied|jwt|expired|invalid claim|not authenticated/i;
        // CAPTCHA (Cloudflare Turnstile, Nov 2026): Supabase can require a token for the guest sign-in, logging in and
        // password resets (Inna turns that on in Supabase AFTER this is live). The check is invisible unless Cloudflare
        // wants a tap. Only on our own web address (the site key is tied to it); anywhere else, and if the check fails or
        // takes too long, the call goes ahead without a token (fine while Supabase's CAPTCHA setting is off).
        const TS_KEY = cfg.turnstile || '';
        let tsLoad = null;
        function captcha() {
          if (!TS_KEY || location.protocol !== 'https:' || !/(^|\.)gamehub\.us\.com$|(^|\.)gamehub-8w2\.pages\.dev$/.test(location.hostname)) return Promise.resolve(undefined);
          tsLoad = tsLoad || new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async = true; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
          return tsLoad.then(() => new Promise((ok) => {
            const box = document.createElement('div'); box.className = 'ts-box'; box.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999'; document.body.appendChild(box);
            let done = false, id = null;
            const fin = (t) => { if (done) return; done = true; setTimeout(() => { try { window.turnstile.remove(id); } catch (e) {} box.remove(); }, 0); ok(t || undefined); };
            try { id = window.turnstile.render(box, { sitekey: TS_KEY, appearance: 'interaction-only', callback: fin, 'error-callback': () => fin(), 'timeout-callback': () => fin() }); } catch (e) { fin(); }
            setTimeout(() => fin(), 20000);
          })).catch(() => undefined);
        }
        const withCaptcha = async (o = {}) => { const t = await captcha(); return t ? Object.assign({}, o, { captchaToken: t }) : o; };
        async function fresh(force) {
          try {
            const { data } = await sb.auth.getSession();
            const s = data && data.session;
            if (!s) { const r = await sb.auth.signInAnonymously({ options: await withCaptcha() }); if (!r.error && r.data && r.data.user) uid = r.data.user.id; return; }
            if (force || !s.expires_at || s.expires_at * 1000 - Date.now() < 60000) await sb.auth.refreshSession();
          } catch (e) {}
        }
        async function rpc(name, args) {
          await fresh(false);
          let res;
          try { res = await sb.rpc(name, args); } catch (e) { res = { error: e }; }
          const m = (res.error && (res.error.message || String(res.error))) || '';
          if (res.error && (AUTHERR.test(m) || NETERR.test(m))) {
            await new Promise((r) => setTimeout(r, NETERR.test(m) ? 1500 : 200));
            await fresh(true);
            try { res = await sb.rpc(name, args); } catch (e) { res = { error: e }; }
          }
          return res;
        }
        // waking the tab up: get a fresh sign-in straight away
        document.addEventListener('visibilitychange', () => { if (!document.hidden && sb) fresh(false); });
        const withP = (rows) => rows.map((m) => ({ id: m.id, room: m.room, uid: m.user_id, text: m.text, at: Date.parse(m.created_at), name: (m.profiles || {}).name || '?', avatar: (m.profiles || {}).avatar || '🙂' }));
        const pcache = {};
        const B = {
          async start() {
            await new Promise((res, rej) => {
              if (window.supabase && window.supabase.createClient) return res();
              const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js';
              s.onload = res; s.onerror = () => rej(new Error('Could not load the online service.')); document.head.appendChild(s);
            });
            // put the Google answer back in the address for a moment so the service can read it
            if (AUTH_BACK && !/access_token=|error_description=|error_code=|[?&]code=/.test(location.hash + location.search)) { try { history.replaceState(history.state, '', location.pathname + AUTH_BACK.q + AUTH_BACK.h); } catch (e) {} }
            sb = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
            let { data } = await sb.auth.getSession();
            if (AUTH_BACK) {
              const keep = (history.state && history.state.p) || AUTH_BACK.path || '/';
              try { history.replaceState(history.state, '', keep); } catch (e) {}
              const prm = new URLSearchParams((AUTH_BACK.h || '').replace(/^#/, '') + '&' + (AUTH_BACK.q || '').replace(/^\?/, ''));
              const code = prm.get('error_code') || '', desc = prm.get('error_description') || '';
              if (/identity_already_exists/i.test(code + desc) && !sessionStorage.getItem('ps_g_retry')) {
                // "Sign up with Google" for a Google account that already has GameHub: just log in with it
                sessionStorage.setItem('ps_g_retry', '1');
                setTimeout(() => { try { showToast('That Google account already has a GameHub account. Logging you in...', 'info'); } catch (e) {} }, 500);
                await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
                await new Promise(() => {});                                     // the page is leaving for Google
              }
              // links in GameHub's own emails (reset password, confirm email) come straight to gamehub.us.com with
              // ?token_hash=...&type=... instead of going through the supabase.co address first (Dec 2026, Inna)
              const th = prm.get('token_hash'), tt = prm.get('type') || '';
              if (th) {
                const v = await sb.auth.verifyOtp({ token_hash: th, type: tt || 'recovery' });
                if (v.error) setTimeout(() => { try { showToast('That email link has expired or was already used. Please ask for a new one.', 'error'); } catch (e) {} }, 800);
                else {
                  data = { session: v.data.session };
                  if (tt === 'recovery') setTimeout(() => { if (NET.onRecovery) NET.onRecovery(); }, 600);
                  else setTimeout(() => { try { showToast('Email confirmed. Welcome to GameHub!', 'success'); } catch (e) {} }, 800);
                }
              } else
              if (code || desc) setTimeout(() => { try { showToast('Google sign-in did not finish: ' + (desc.replace(/\+/g, ' ') || code), 'error'); } catch (e) {} }, 800);
              else sessionStorage.removeItem('ps_g_retry');
            }
            // the saved sign-in may be older than the account (a guest who just linked Google): ask the server who this is
            if (data.session && data.session.user && (data.session.user.is_anonymous || !data.session.user.email)) {
              try {
                const u = await sb.auth.getUser();
                const su = u && u.data && u.data.user;
                if (su && !su.is_anonymous && su.email) { const r = await sb.auth.refreshSession(); if (r && r.data && r.data.session) data = r.data; }
              } catch (e) {}
            }
            if (!data.session) { const r = await sb.auth.signInAnonymously({ options: await withCaptcha() }); if (r.error) throw err(r.error); data = r.data; }
            const user = (data.session || data).user;
            uid = user.id;
            sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY' && NET.onRecovery) NET.onRecovery(); });
            return { id: uid, guest: !!user.is_anonymous || !user.email, email: user.email || null };
          },
          // a guest becomes a real account: same player, same progress and ratings
          async upgrade(email, pw) {
            const { data, error } = await sb.auth.updateUser({ email, password: pw });
            if (error) return { error: /already|registered|exists/i.test(error.message) ? 'That email already has an account. Log in instead.' : /password/i.test(error.message) ? 'Pick a longer password (at least 8 characters).' : error.message };
            return { pending: !!(data && data.user && data.user.new_email && !data.user.email) };
          },
          async signIn(email, pw) {
            const { error } = await sb.auth.signInWithPassword({ email, password: pw, options: await withCaptcha() });
            if (error) return { error: /invalid|credentials/i.test(error.message) ? 'Wrong email or password.' : /confirm/i.test(error.message) ? 'Please confirm your email first (check your inbox).' : error.message };
            return { reload: true };
          },
          async google(link) {
            if (location.protocol === 'file:') return { error: 'Google sign-in works once the site is on its web address.' };
            const opts = { provider: 'google', options: { redirectTo: location.origin + location.pathname } };
            const { error } = link ? await sb.auth.linkIdentity(opts) : await sb.auth.signInWithOAuth(opts);
            if (error) return { error: /already/i.test(error.message) ? 'That Google account already has a GameHub account. Use Log in.' : error.message };
            return { redirect: true };
          },
          async reset(email) { const { error } = await sb.auth.resetPasswordForEmail(email, await withCaptcha({ redirectTo: location.origin + location.pathname })); return error ? { error: error.message } : {}; },
          async setPassword(pw) { const { error } = await sb.auth.updateUser({ password: pw }); return error ? { error: error.message } : {}; },
          async signOut() { await sb.auth.signOut(); return { reload: true }; },
          async loadSave() { const r = ok(await sb.from('saves').select('data,updated_at').eq('user_id', uid).maybeSingle()); return r ? { data: r.data, updated: Date.parse(r.updated_at) } : null; },
          async pushSave(data) { ok(await sb.from('saves').upsert({ user_id: uid, data, updated_at: new Date().toISOString() })); },
          async setName(name, avatar) {
            const { error } = await sb.from('profiles').upsert({ id: uid, name, avatar });
            if (error) return { error: /duplicate|unique/i.test(error.message) ? 'taken' : error.message };
            pcache[uid] = { name, avatar }; return {};
          },
          async history(room) { return withP(ok(await sb.from('messages').select('id,room,user_id,text,created_at,profiles(name,avatar)').eq('room', room).order('id', { ascending: false }).limit(50)).reverse()); },
          async send(room, text) { ok(await sb.from('messages').insert({ room, user_id: uid, text })); },
          sub(room, fn) {
            const ch = sb.channel('chat:' + room).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room=eq.${room}` }, async (p) => {
              const m = p.new; const pr = await B.profileOf(m.user_id);
              fn({ id: m.id, room: m.room, uid: m.user_id, text: m.text, at: Date.parse(m.created_at), name: pr.name, avatar: pr.avatar });
            }).subscribe();
            return () => sb.removeChannel(ch);
          },
          async report(id, reason) { ok(await sb.from('reports').insert({ message_id: id, reason })); },
          presence() {
            const ch = sb.channel('lobby', { config: { presence: { key: uid } } });
            // each screen also says which game it has open (g), so friends can see "Playing Chess" (Inna, Nov 27 2026)
            ch.on('presence', { event: 'sync' }, () => { const st = ch.presenceState(), ids = Object.keys(st); NET.onlineIds = new Set(ids); NET.activity = new Map(ids.map((k) => [k, ((st[k] || [])[0] || {}).g || ''])); setCount(ids.length); }).subscribe((st) => { if (st === 'SUBSCRIBED') ch.track({ at: Date.now(), g: NET.myActivity || '' }); });
            NET._retrack = () => { try { ch.track({ at: Date.now(), g: NET.myActivity || '' }); } catch (e) {} };
          },
          async create(game, settings, pub, code) { return ok(await rpc('create_room', { p_game: game, p_settings: settings || {}, p_public: !!pub, p_code: code || null })); },
          async join(code) { return ok(await rpc('join_room', { p_code: code.toUpperCase() })); },
          async quick(game, settings) { return ok(await rpc('quick_match', { p_game: game, p_settings: settings || {} })); },
          async get(code) { const r = ok(await sb.from('rooms').select('*').eq('code', code).maybeSingle()); return r; },
          // a live channel for one table: instant messages (broadcast) + who is here (presence); no database rows
          channel(name, meta, opt) {
            const quiet = !!(opt && opt.quiet);              // listen only (not counted as present)
            const ch = sb.channel('np:' + name, { config: { broadcast: { self: false }, presence: { key: uid } } }), hs = {};
            let pres = () => {}, dead = false;
            const list = () => { const st = ch.presenceState(); return Object.keys(st).map((k) => ({ uid: k, ...(st[k][0] || {}) })); };
            ch.on('broadcast', { event: 'm' }, ({ payload }) => { if (dead || !payload) return; const h = hs[payload.e]; if (h) h(payload.d, payload.from); });
            ch.on('presence', { event: 'sync' }, () => { if (!dead) pres(list()); });
            const ready = new Promise((res) => ch.subscribe((st) => { if (st === 'SUBSCRIBED') { if (!quiet) ch.track(meta); res(); } }));
            return { ready, send: (e, d) => ready.then(() => ch.send({ type: 'broadcast', event: 'm', payload: { e, d, from: uid } })), on: (e, f) => { hs[e] = f; }, presence: (f) => { pres = f; }, members: () => { try { return list(); } catch (e) { return []; } },
              close: () => { if (dead) return; dead = true; try { if (!quiet) ch.untrack(); } catch (e) {} setTimeout(() => sb.removeChannel(ch), 300); } };
          },
          watch(code, fn) {
            const conv = (r) => ({ ...r, host_seen: Date.parse(r.host_seen) || 0, guest_seen: Date.parse(r.guest_seen) || 0 });
            const ch = sb.channel('room:' + code).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `code=eq.${code}` }, (p) => fn(conv(p.new))).subscribe();
            B.get(code).then((r) => { if (r) fn(conv(r)); });
            return () => sb.removeChannel(ch);
          },
          async move(code, mv, idx) { return ok(await rpc('add_move', { p_code: code, p_move: mv, p_index: idx })); },
          async ping(code) { await rpc('room_ping', { p_code: code }); },
          async leave(code) { await rpc('leave_room', { p_code: code }); },
          async result(code, res) { return ok(await rpc('report_result', { p_code: code, p_result: res })); },
          async openRooms() { return ok(await rpc('open_rooms')) || []; },
          async leaderboard(game) { return (ok(await sb.from('ratings').select('user_id,elo,games,wins,losses,draws,profiles(name,avatar)').eq('game', game).gt('games', 0).order('elo', { ascending: false }).limit(50)) || []).map((r) => ({ id: r.user_id, elo: r.elo, games: r.games, wins: r.wins, losses: r.losses, draws: r.draws, name: (r.profiles || {}).name || '?', avatar: (r.profiles || {}).avatar || '🙂' })); },
          async rating(game) { return ok(await sb.from('ratings').select('elo,games').eq('user_id', uid).eq('game', game).maybeSingle()) || { elo: 1200, games: 0 }; },
          async addPoints(n, won) { return ok(await rpc('add_points', { n, won: !!won })); },
          async pointsBoard(scope) { return ok(await rpc('points_board', { scope })) || []; },
          async digCounts(lang, ids) { return ok(await rpc('dig_counts', { p_lang: lang, p_ids: ids })) || []; },
          async digSubmit(day, lang, ans) { return ok(await rpc('dig_submit', { p_day: day, p_lang: lang, p_ans: ans })); },
          async profileOf(id) { if (pcache[id]) return pcache[id]; const p = ok(await sb.from('profiles').select('name,avatar').eq('id', id).maybeSingle()) || { name: 'Player', avatar: '🙂' }; pcache[id] = p; return p; },
          /* friends (backend/friends.sql) */
          async searchPlayers(q) { if (String(q || '').trim().length < 2) return []; return ok(await rpc('search_players', { q: String(q).trim() })) || []; },
          async playerCard(id) { return ok(await rpc('player_card', { p_id: id })); },
          async publishStats(o) { ok(await rpc('publish_stats', { p: o })); },   // throws on failure, so the page tries again
          /* the owner's private stats page (backend/owner-stats.sql): the server decides who may see it */
          async isOwner() { try { return !!ok(await rpc('is_site_owner')); } catch (e) { return false; } },
          // tz = this device's time zone, so days follow the owner's own clock; an older owner_stats() (before the
          // updated backend/owner-stats.sql is run) takes no time zone: then it answers in world time (UTC)
          async ownerStats(tz) {
            try { return ok(await rpc('owner_stats', { tz })); }
            catch (e) { if (!/function|schema cache|argument/i.test(String(e && e.message))) throw e; const r = ok(await rpc('owner_stats')); if (r) r.utc = true; return r; }
          },
          async playerStats(id) { try { return ok(await rpc('player_stats', { p_id: id })); } catch (e) { return null; } },
          /* page errors for the owner's Problems list (backend/error-log.sql) */
          async reportErrors(list) { ok(await rpc('report_errors', { p: list })); },
          async ownerErrors(days) { return ok(await rpc('owner_errors', { days: days || 7 })); },
          async friends() {
            const rows = ok(await sb.from('friend_requests').select('from_id,to_id,status')) || [];
            const pr = async (id) => Object.assign({ id }, await B.profileOf(id));
            const pick = async (list) => Promise.all(list.map(pr));
            return { friends: await pick(rows.filter((f) => f.status === 'accepted').map((f) => (f.from_id === uid ? f.to_id : f.from_id))),
              incoming: await pick(rows.filter((f) => f.status === 'pending' && f.to_id === uid).map((f) => f.from_id)),
              outgoing: await pick(rows.filter((f) => f.status === 'pending' && f.from_id === uid).map((f) => f.to_id)) };
          },
          async addFriend(id) {
            const back = ok(await sb.from('friend_requests').select('status').eq('from_id', id).eq('to_id', uid).maybeSingle());
            if (back) { ok(await sb.from('friend_requests').update({ status: 'accepted' }).eq('from_id', id).eq('to_id', uid)); return; }
            const r = await sb.from('friend_requests').insert({ from_id: uid, to_id: id }); if (r.error && !/duplicate/i.test(r.error.message)) throw err(r.error);
          },
          async acceptFriend(id) { ok(await sb.from('friend_requests').update({ status: 'accepted' }).eq('from_id', id).eq('to_id', uid)); },
          async removeFriend(id) { ok(await sb.from('friend_requests').delete().or(`and(from_id.eq.${uid},to_id.eq.${id}),and(from_id.eq.${id},to_id.eq.${uid})`)); },
          async dmHistory(id) {
            const rows = ok(await sb.from('dms').select('id,from_id,to_id,text,created_at').or(`and(from_id.eq.${uid},to_id.eq.${id}),and(from_id.eq.${id},to_id.eq.${uid})`).order('id', { ascending: false }).limit(60)) || [];
            return rows.reverse().map((m) => ({ id: m.id, from: m.from_id, to: m.to_id, text: m.text, at: Date.parse(m.created_at) }));
          },
          async dmPeople() {
            const rows = ok(await sb.from('dms').select('id,from_id,to_id,text,created_at').or(`from_id.eq.${uid},to_id.eq.${uid}`).order('id', { ascending: false }).limit(300)) || [];
            const seen = {}; rows.forEach((m) => { const o = m.from_id === uid ? m.to_id : m.from_id; if (!seen[o]) seen[o] = { id: o, last: { id: m.id, from: m.from_id, to: m.to_id, text: m.text, at: Date.parse(m.created_at) } }; });
            const ids = Object.keys(seen); if (!ids.length) return [];
            const ps = ok(await sb.from('profiles').select('id,name,avatar').in('id', ids)) || [];
            ps.forEach((p) => { if (seen[p.id]) Object.assign(seen[p.id], { name: p.name || 'Player', avatar: p.avatar || '🙂' }); });
            return ids.map((i) => Object.assign({ name: 'Player', avatar: '🙂' }, seen[i]));
          },
          async dmSend(id, text) { const r = await sb.from('dms').insert({ from_id: uid, to_id: id, text }); if (r.error) throw new Error(/row-level|policy/i.test(r.error.message) ? DM_NO : /slow/i.test(r.error.message) ? 'Slow down a little!' : r.error.message); },
          onSocial(fn) {
            const ch = sb.channel('social:' + uid)
              .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dms', filter: `to_id=eq.${uid}` }, (p) => fn({ type: 'dm', id: p.new.id, from: p.new.from_id, text: p.new.text, at: Date.parse(p.new.created_at) }))
              .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_requests', filter: `to_id=eq.${uid}` }, () => fn({ type: 'fr' }))
              .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_requests', filter: `from_id=eq.${uid}` }, () => fn({ type: 'fr' }))
              .subscribe();
            return () => sb.removeChannel(ch);
          },
        };
        return B;
      }

      // body.is-guest = online without an account: chat boxes show "Sign up to chat", friend buttons ask to sign up
      let account = null;
      const guestMark = () => { if (document.body) document.body.classList.toggle('is-guest', !!(NET.on && !account)); };
      Object.defineProperty(NET, 'account', { get: () => account, set: (v) => { account = v; guestMark(); }, configurable: true });
      document.addEventListener('ps-online', guestMark);
      const B = local ? localBackend() : cfg.url && cfg.key ? supaBackend() : null;
      NET.mode = local ? 'local' : B ? 'online' : 'off';
      NET.start = async () => {
        if (!B) return false;
        try {
          const me = await B.start();
          NET.account = me.guest ? null : { email: me.email };
          if (NET.account) await NET.syncDown().catch((e) => console.warn('Could not load your saved progress:', e && e.message));
          else if (profile.account) { profile.account = null; if (typeof saveProfileToStorage === 'function') saveProfileToStorage(); }
          NET.me = { id: me.id, name: profile.username, avatar: profile.avatar };
          // your GameHub name becomes your online name; if someone already has it, a number is added
          let name = profile.username, r = await B.setName(name, profile.avatar);
          for (let k = 0; r.error === 'taken' && k < 6; k++) { name = profile.username.slice(0, 16) + Math.floor(10 + Math.random() * 989); r = await B.setName(name, profile.avatar); }
          if (r.error) throw new Error(r.error);
          if (name !== profile.username) { profile.username = name; if (typeof saveProfileToStorage === 'function') saveProfileToStorage(); showToast(`That name was taken online, so you are ${name}.`, 'info'); }
          NET.me.name = name; NET.on = true;
          B.presence();
          document.dispatchEvent(new Event('ps-online'));
          return true;
        } catch (e) { NET.on = false; console.warn('Online features are unavailable:', e && e.message); NET.failed = true; document.dispatchEvent(new Event('ps-offline')); return false; }
      };
      /* ---------- accounts + progress saved online ---------- */
      // logged in: the newest copy wins. Your account's save replaces a different (or older) copy on this device;
      // otherwise this device's progress goes up.
      NET.syncDown = async () => {
        const sv = await B.loadSave();
        const mine = profile.account && profile.account.email === NET.account.email;
        if (sv && sv.data && (!mine || !profile.savedAt || sv.updated > profile.savedAt)) {
          profile = mergeProfile(sv.data);
          profile.account = { email: NET.account.email, since: (sv.data.account && sv.data.account.since) || getTodayISO() };
          profile.savedAt = sv.updated;
          lsSet(STORAGE_KEY, JSON.stringify(profile));
          if (typeof syncProfileUI === 'function') syncProfileUI();
        } else {
          // no save online yet = a brand-new account (e.g. just signed up with Google): it starts fresh, keeping the name
          if (!sv) profile = freshProfile({ username: profile.username, avatar: profile.avatar });
          profile.account = { email: NET.account.email, since: (profile.account && profile.account.since) || getTodayISO() };
          lsSet(STORAGE_KEY, JSON.stringify(profile));
          await NET.syncUp(true);
        }
      };
      let upT = null;
      NET.syncUp = async (now) => {
        if (!NET.account || !B) return;
        if (!now) { clearTimeout(upT); upT = setTimeout(() => NET.syncUp(true), 4000); return; }
        profile.savedAt = Date.now(); lsSet(STORAGE_KEY, JSON.stringify(profile));
        try { await B.pushSave(JSON.parse(JSON.stringify(profile))); } catch (e) { console.warn('Could not save progress online:', e && e.message); }
      };
      NET.upgrade = async (email, pw, name) => {
        const r = await B.upgrade(email, pw); if (r.error) return r;
        NET.account = { email };
        if (name && name !== profile.username) { const n = await NET.setName(name, profile.avatar); if (!n.error) profile.username = name; }
        profile = freshProfile({ username: profile.username, avatar: profile.avatar });   // a new account starts fresh
        profile.account = { email, since: getTodayISO() };
        await NET.syncUp(true);
        return r;
      };
      NET.signIn = (email, pw) => B.signIn(email, pw);
      NET.google = (link) => B.google(link);
      NET.resetPassword = (email) => B.reset(email);
      NET.setPassword = (pw) => B.setPassword(pw);
      NET.signOut = async () => { await NET.syncUp(true); const r = await B.signOut(); profile = freshProfile(); lsSet(STORAGE_KEY, JSON.stringify(profile)); return r; };
      NET.setName = async (name, avatar) => { if (!NET.on) return { error: 'offline' }; const r = await B.setName(name, avatar); if (!r.error) { NET.me.name = name; NET.me.avatar = avatar; } return r; };
      NET.searchPlayers = (q) => B.searchPlayers(q);
      NET.playerCard = (id) => B.playerCard(id);
      NET.publishStats = (o) => B.publishStats(o);
      NET.playerStats = (id) => B.playerStats(id);
      NET.isOwner = () => B.isOwner();
      NET.ownerStats = (tz) => B.ownerStats(tz);
      NET.reportErrors = (list) => B.reportErrors(list);
      NET.ownerErrors = (days) => B.ownerErrors(days);
      NET.friends = () => B.friends();
      // Only players with an account can add friends and chat (Inna, Nov 2026). Guests can still read chat. The server
      // checks the same thing (backend/accounts-only.sql), so this can't be skipped.
      NET.isGuest = () => !!(NET.on && !NET.account);
      const needAccount = (what) => { if (!NET.isGuest()) return null; if (typeof openAuthModal === 'function') setTimeout(() => openAuthModal('signup'), 50); return Promise.reject(new Error(`Sign up to ${what}. It's free!`)); };
      const serverNo = (what) => (e) => { throw (/row-level|policy|permission/i.test(String(e && e.message)) ? new Error(`Sign up (and confirm your email) to ${what}.`) : e); };
      NET.addFriend = (id) => needAccount('add friends') || B.addFriend(id).catch(serverNo('add friends'));
      NET.acceptFriend = (id) => needAccount('accept friend requests') || B.acceptFriend(id).catch(serverNo('accept friend requests'));
      NET.removeFriend = (id) => B.removeFriend(id);
      NET.dmHistory = (id) => B.dmHistory(id);
      // private messages: friends, or any conversation with a guest (Dec 10 2026, Inna: guests can message but not add friends)
      NET.dmSend = (id, text) => B.dmSend(id, NET.clean(text).slice(0, 300));
      NET.dmPeople = () => (B.dmPeople ? B.dmPeople() : Promise.resolve([]));
      NET.onSocial = (fn) => B.onSocial(fn);
      NET.isOnline = (id) => !!(NET.onlineIds && NET.onlineIds.has(id));
      // what a player is doing right now: '' (on the site), 'room:<game>' (waiting in a room) or a game id
      NET.activityOf = (id) => (NET.isOnline(id) && NET.activity && NET.activity.get(id)) || '';
      NET.setActivity = (g) => { g = g || ''; if (g === NET.myActivity) return; NET.myActivity = g; if (NET._retrack) NET._retrack(); };
      NET.chatHistory = (room) => B.history(room);
      NET.chatSend = (room, text) => B.send(room, NET.clean(text).slice(0, 200)).catch(serverNo('chat'));
      NET.chatSub = (room, fn) => B.sub(room, fn);
      NET.report = (id, why) => B.report(id, why);
      NET.quickMatch = (game, settings) => B.quick(game, settings);
      // a private room: join it if it exists, otherwise open it with this code
      NET.enterRoom = async (code, game, settings) => {
        const r = code ? await B.get(code.toUpperCase()).catch(() => null) : null;
        if (r && r.status !== 'done') { if (r.game !== game) throw new Error('That code is for a different game.');
          if (r.status === 'waiting' && NET.me && r.host === NET.me.id) throw new Error('That room is yours: this browser is already that player. To play yourself, open the second copy in another browser or a private window.');
          return B.join(code); }
        return B.create(game, settings, false, code);
      };
      NET.watchRoom = (code, fn) => B.watch(code, fn);
      NET.getRoom = (code) => B.get(String(code || '').toUpperCase());
      NET.createRoom = (game, settings, pub, code) => B.create(game, settings, pub, code);
      NET.joinRoom = (code) => B.join(code);
      NET.channel = (name, meta, opt) => B.channel(name, meta, opt);
      NET._B = B;   // for tests
      NET.sendMove = (code, mv, idx) => B.move(code, mv, idx);
      NET.ping = (code) => B.ping(code).catch(() => {});
      NET.leave = (code) => B.leave(code).catch(() => {});
      NET.reportResult = (code, res) => B.result(code, res);
      NET.openRooms = () => B.openRooms();
      NET.leaderboard = (game) => B.leaderboard(game);
      NET.rating = (game) => B.rating(game);
      // points (backend/points.sql). Until that file is run in Supabase these fail quietly and the board says so.
      NET.addPoints = (n, won) => (NET.on ? B.addPoints(n, won).catch(() => null) : Promise.resolve(null));
      NET.pointsBoard = (scope) => B.pointsBoard(scope || 'week');
      // Dig Deep: how often each answer was given by real players (empty until backend/digdeep.sql is run)
      NET.digCounts = (lang, ids) => (NET.on ? B.digCounts(lang, ids).catch(() => []) : Promise.resolve([]));
      NET.digSubmit = (day, lang, ans) => (NET.on ? B.digSubmit(day, lang, ans).catch(() => null) : Promise.resolve(null));
      NET.profileOf = (id) => B.profileOf(id);
    })();

