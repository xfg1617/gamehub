    /* =========================================================================
       9. MORE GAMES: shared framework (registry, lobby shelves, stats, timers, sounds)
       ========================================================================= */
    const GAME_MODS = {};
    let activeGame = null;
    const GT = { cur: 0, timers: new Set(), raf: new Set(), ints: new Set(), ons: [], started: false, over: false };
    // event listeners that are removed automatically when you leave a game
    function gOn(target, type, fn, opts) { target.addEventListener(type, fn, opts); GT.ons.push([target, type, fn, opts]); }

    // timers that are cleaned up automatically when you leave a game
    function gTimeout(fn, ms) {
      if (typeof NP !== 'undefined' && NP.catchup) ms = 0;   // rejoining a table: replay the missed moves at full speed
      const t = { id: null };
      t.id = setTimeout(() => { GT.timers.delete(t); fn(); }, ms);
      GT.timers.add(t);
      return t;
    }
    function gClear(t) { if (t) { clearTimeout(t.id); GT.timers.delete(t); } }
    function gInterval(fn, ms) { const t = { id: setInterval(fn, ms) }; GT.ints.add(t); return t; }
    function gClearInt(t) { if (t) { clearInterval(t.id); GT.ints.delete(t); } }
    function gRaf(fn) { const t = { id: 0 }; t.id = requestAnimationFrame((x) => { GT.raf.delete(t); fn(x); }); GT.raf.add(t); return t; }
    function gSleep(ms) { const tok = GT.cur; return new Promise((res) => gTimeout(() => res(tok === GT.cur), ms)); } // resolves false if you left the game

    /* ---------- CHAT ----------
       A global chat on the main menu and a chat room inside every game.
       PROTOTYPE: there is no server yet, so the other people in the rooms are simulated players.
       Your own messages are kept in this browser. To make it real, only chatSend() and the
       simulated-player timer need to talk to a chat server instead. */
    const CHAT_PEOPLE = [['SaltyKraken', '🐙'], ['SunnyBear', '🐻'], ['NightOwl', '🦉'], ['FinShark', '🦈'], ['PixelPanda', '🐼'], ['RoarRex', '🦖'], ['LuckyLlama', '🦙'], ['TacoTiger', '🐯'], ['DizzyDuck', '🦆'], ['BlueJay', '🐦'], ['MossyFrog', '🐸'], ['HoneyBadger', '🦡'], ['CosmoCat', '🐱'], ['RocketRaccoon', '🦝']];
    const CHAT_GENERIC = ['gg everyone', 'anyone up for a rematch?', 'this one is close!', 'lol', 'ok that was lucky', 'nice one!', 'brb snack run', 'i keep losing to the bot 😩', 'one more round then bed', 'who else is on the east coast?'];
    const CHAT_LINES = {
      global: ['anyone want to play naval grid?', 'daily word was tough today', 'pool physics on here are wild', 'just hit a 6 game streak 🔥', 'who wants to start a tycoon game', 'what is everyone playing tonight?', 'hi from texas 👋', 'poker table needs one more', 'the chess bot on hard is no joke', 'got 3 stars on word connect finally', 'hello hello', 'hot potato cats is chaos lol'],
      chess: ['castle early, trust me', 'that knight fork tho', 'hard bot found mate in 3 on me', 'italian or sicilian?', 'never trade your queen for 2 pawns lol'],
      checkers: ['forced captures get me every time', 'kings are so op', 'double jump!!', 'medium bot is perfect for practice'],
      pool: ['the bank shot preview is so good', 'scratched on the 8 again 😭', 'draw shots are finally clicking', 'break harder!'],
      poker: ['all in or nothing 😤', 'the river was brutal', 'who keeps raising lol', 'folded aces once, never again', 'blinds are getting big'],
      blackjack: ['always split aces', 'dealer had 21 AGAIN', 'doubled on 11 and won 💰', 'stand on 17 people'],
      bowling: ['first strike of the night!', 'that curve is nasty', 'spare city', 'gutter ball lol'],
      wordconnect: ['found a 7 letter word!', 'stuck on the last 4 letter one', 'hint button saved me', 'how is that a word lol'],
      impostor: ['sus', 'i think it is the one who said "round"', 'my hint was too obvious', 'impostor won again 😂'],
      kittens: ['who has the defuse 👀', 'nope nope nope', 'pounce on me again and see', 'KABOOM'],
      colorclash: ['wild +4 for you 😈', 'forgot to say CLASH lol', 'reverse reverse', 'one card left!!'],
      tycoon: ['buy the orange set, trust', 'rent on the blue ones hurts', 'jail again 😭', 'doubles!!', 'who owns all the railroads'],
      doodle: ['my drawing is a masterpiece', 'is that a horse or a dog', 'the chain went so off track lol', '10/10 doodle'],
      naval: ['B7 every time', 'my carrier is hiding 😏', 'sunk your sub!', 'corner ships are sneaky'],
      c4: ['center column first', 'blocked you!', 'four in a row, diagonal 😎', 'that was close'],
      daily: ['no spoilers please!', 'got it in 3 today', 'started with CRANE again', 'that word was evil'],
    };
    const CHAT_QUICK = { global: ['👋 Hi all', 'Anyone up for a game?', 'GG', '😂'], _game: ['Good luck!', 'Nice move!', 'GG', 'Rematch?', '😂', '🔥'] };
    const CHAT_REPLY = [
      [/^(hi|hey|hello|yo|sup|hiya)\b/i, ['hey {me}!', 'yo {me} 👋', 'hi hi', 'welcome {me}!', 'hey hey']],
      [/\bgg\b|good game/i, ['gg!', 'ggs 🤝', 'gg wp']],
      [/good luck|gl\b/i, ['you too!', 'thanks, gl!', 'may the dice be kind 🎲']],
      [/rematch|play|game\?|anyone up/i, ['i\'m in!', 'sure, after this round', 'maybe later, playing pool rn', 'yes! send a room code']],
      [/nice|wow|great/i, ['thanks 😄', 'right??', 'pure luck lol']],
      [/\?\s*$/, ['hmm good question', 'not sure tbh', 'i think so?', 'ask me after this round lol']],
      [/lol|haha|lmao|😂/i, ['😂', 'lol', 'haha']],
    ];
    const CHAT = { rooms: {}, room: null, open: false, unread: 0, next: {}, typing: {}, here: {} };
    const chatKeyFor = (view) => (view === 'game' ? (typeof NP !== 'undefined' && NP.table && CHAT.mode !== 'game' ? 't:' + NP.table : activeGame) : view === 'naval' ? 'naval' : view === 'connect4' ? 'c4' : view === 'daily' ? 'daily' : null);   // no chat on the home page (Inna, Nov 27 2026: cleaner look)
    const chatRoomName = (k) => (k === 'global' ? 'Global chat' : String(k).startsWith('t:') ? `Table ${k.slice(2)} chat` : ((GAME_MODS[k] && GAME_MODS[k].name) || { naval: 'Sea Battle', c4: 'Four-in-a-Row', daily: 'Daily Word' }[k] || 'Game') + ' room');
    function chatLoad() { try { const d = JSON.parse(localStorage.getItem('ps_chat_v1') || '{}'); if (d && typeof d === 'object') CHAT.rooms = d; } catch (e) {} }
    function chatSave() { try { localStorage.setItem('ps_chat_v1', JSON.stringify(CHAT.rooms)); } catch (e) {} }
    function chatHere(k) { if (!CHAT.here[k]) CHAT.here[k] = shuffle(CHAT_PEOPLE).slice(0, k === 'global' ? 9 : 3 + rnd(3)); return CHAT.here[k]; }
    function chatMsgs(k) {
      if (NET.on) return (CHAT.net[k] = CHAT.net[k] || []);
      // offline (no connection): no made-up people, just your own messages (Inna, Nov 2026)
      CHAT.rooms[k] = (CHAT.rooms[k] || []).filter((m) => m.me);
      return CHAT.rooms[k];
    }
    const chatTime = (at) => new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const chatMsgHTML = (m, isNew) => `<div class="chat-msg ${m.me ? 'me' : ''} ${isNew ? 'new' : ''}"><span class="av">${esc(m.a)}</span><div class="min-w-0 flex-1"><div>${m.uid && !m.me ? `<button class="who" data-uid="${esc(m.uid)}" title="See ${esc(m.n)}'s player card">${esc(m.n)}</button>` : `<span class="who">${esc(m.n)}</span>`}<span class="tm">${chatTime(m.at)}</span>${m.id && !m.me ? `<button class="chat-rep" data-rep="${m.id}" title="Report this message" aria-label="Report this message">⚑</button>` : ''}</div><div class="tx">${esc(m.t)}</div></div></div>`;
    // build a chat box (list + typing line + quick phrases + input) inside host, for room k
    function chatMount(host, k) {
      if (!host) return;
      const quick = k === 'global' ? CHAT_QUICK.global : CHAT_QUICK._game;
      host.innerHTML = `<div class="chatbox" data-room="${k}"><div class="chat-list"></div><div class="chat-typing"></div>
        <div class="chat-quick">${quick.map((q) => `<button type="button">${esc(q)}</button>`).join('')}</div>
        <form class="chat-form" autocomplete="off"><input maxlength="200" placeholder="Say something nice…" aria-label="Chat message"><button type="submit">Send</button></form>
        <div class="chat-guest"><span>🔒 Only players with an account can chat.</span><span class="flex gap-2"><button type="button" class="btn-game btn-amber" onclick="openAuthModal('signup')">Sign up free</button><button type="button" class="btn-game btn-graphite" onclick="openAuthModal('signin')">Log in</button></span></div></div>`;
      const box = host.firstElementChild, input = box.querySelector('input');
      box.querySelector('form').onsubmit = (e) => { e.preventDefault(); chatSend(box.dataset.room, input.value); input.value = ''; };
      box.querySelectorAll('.chat-quick button').forEach((b) => { b.onclick = () => chatSend(box.dataset.room, b.textContent); });
      ['keydown', 'keyup', 'keypress'].forEach((t) => input.addEventListener(t, (e) => e.stopPropagation())); // typing here never moves a game piece
      // report a message (online only): 3 reports hide it for everyone
      box.querySelector('.chat-list').onclick = (e) => {
        const who = e.target.closest('[data-uid]'); if (who && typeof openPlayerCard === 'function') return openPlayerCard(who.dataset.uid);
        const b = e.target.closest('[data-rep]'); if (!b || !NET.on) return;
        askConfirm({ title: 'REPORT MESSAGE?', sub: 'Report this message as rude or unsafe? Messages reported by several players are hidden.', yes: 'Report', no: 'Cancel' })
          .then((ok) => { if (ok) NET.report(+b.dataset.rep, 'reported').then(() => showToast('Thanks, the message was reported.', 'success')).catch(() => showToast('Already reported.', 'info')); });
      };
      chatPaint(box);
    }
    function chatPaint(box, newest) {
      if (!box) return;
      const k = box.dataset.room, list = box.querySelector('.chat-list'), ms = chatMsgs(k);
      const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
      if (newest && list.childElementCount) { const e0 = list.querySelector(':scope > .chat-sys:only-child'); if (e0 && /No messages/.test(e0.textContent)) e0.remove(); list.insertAdjacentHTML('beforeend', chatMsgHTML(newest, true)); }
      else list.innerHTML = ms.map((m) => chatMsgHTML(m)).join('') || '<div class="chat-sys">No messages yet. Say hi!</div>';
      while (list.childElementCount > 60) list.firstElementChild.remove();
      if (nearBottom || newest && newest.me || !newest) list.scrollTop = list.scrollHeight;
      const ty = box.querySelector('.chat-typing'); if (ty) ty.textContent = CHAT.typing[k] ? `${CHAT.typing[k]} is typing…` : '';
    }
    const chatBoxes = (k) => [...document.querySelectorAll(`.chatbox[data-room="${k}"]`)];
    function chatPost(k, m) {
      const ms = chatMsgs(k); ms.push(m); if (ms.length > 60) ms.splice(0, ms.length - 60);
      if (!NET.on) chatSave();
      chatBoxes(k).forEach((b) => chatPaint(b, m));
      const shown = chatBoxes(k).some((b) => !b.closest('#chat-panel') && b.offsetParent);   // e.g. the room's own chat is on screen
      // at an online table the message shows as a bubble above the sender's name tag (yours too); otherwise a pop-up
      const atSeat = k !== 'global' && k === CHAT.room && window.seatSay && window.seatSay(m);
      if (!atSeat && k !== 'global' && k === CHAT.room && !CHAT.open && !m.me && !shown) { CHAT.unread++; chatBadge(); chatPopup(m, () => chatToggle(true)); }
    }
    // a new message pops up for a few seconds (near the chat button), then fades; the button keeps the unread count
    function chatPopup(m, onOpen) {
      let box = document.getElementById('chat-pops');
      if (!box) { box = document.createElement('div'); box.id = 'chat-pops'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
      const el = document.createElement('button');
      el.className = 'chat-pop';
      el.innerHTML = `<span class="av">${esc(m.a || '🙂')}</span><span class="min-w-0"><span class="who">${esc(m.n || 'Player')}${m.tag ? ` <i>${esc(m.tag)}</i>` : ''}</span><span class="tx">${esc(String(m.t || '').slice(0, 140))}</span></span>`;
      el.onclick = () => { el.remove(); if (onOpen) onOpen(); };
      box.appendChild(el);
      while (box.childElementCount > 3) box.firstElementChild.remove();
      if (window.SFX) SFX.play('pop');
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 4500);
    }
    function chatSend(k, text) {
      text = String(text || '').trim().slice(0, 200); if (!text) return;
      if (NET.on) { NET.chatSend(k, text).then(() => SFX.play('click')).catch((e) => showToast(e.message || 'Message not sent.', 'error')); return; }
      chatPost(k, { n: profile.username, a: profile.avatar, t: text, at: Date.now(), me: true });
      SFX.play('click');
    }
    function chatTyping(k, who) { CHAT.typing[k] = who; chatBoxes(k).forEach((b) => { const ty = b.querySelector('.chat-typing'); if (ty) ty.textContent = who ? `${who} is typing…` : ''; }); }
    function chatBadge() { const b = document.getElementById('chat-badge'); if (b) { b.textContent = CHAT.unread > 9 ? '9+' : CHAT.unread; b.classList.toggle('on', CHAT.unread > 0); } }
    function chatToggle(force) {
      CHAT.open = force === undefined ? !CHAT.open : force;
      const p = document.getElementById('chat-panel'); if (!p) return;
      p.classList.toggle('show', CHAT.open && !!CHAT.room);
      if (CHAT.open) { CHAT.unread = 0; chatBadge(); chatPaint(p.querySelector('.chatbox')); const i = p.querySelector('input'); if (i && window.innerWidth >= 1024) i.focus(); }
    }
    // a tidy second row under the chat window's title: Table / All players, and 👥 Friends (Nov 2026)
    function chatTabs() {
      let t = document.getElementById('chat-tabs');
      if (!t) { const bar = document.querySelector('#chat-panel .winbar'); t = document.createElement('div'); t.id = 'chat-tabs'; t.className = 'chat-tabs'; if (bar) bar.insertAdjacentElement('afterend', t); }
      return t;
    }
    window.chatTabs = chatTabs;
    // the in-game chat button follows the game you are in
    function chatOnView(view) {
      const k = chatKeyFor(view), fab = document.getElementById('chat-fab');
      if (!fab) return;
      fab.classList.toggle('show', !!k);
      if (!k) { CHAT.room = null; chatToggle(false); return; }
      if (k !== CHAT.room) {
        CHAT.room = k; CHAT.unread = 0; chatBadge();
        document.getElementById('chat-room-name').textContent = chatRoomName(k).toUpperCase();
        // at an online table you can switch between the table's own chat and everyone playing this game
        const nameEl = document.getElementById('chat-room-name');
        let sw = document.getElementById('chat-switch');
        const atTable = view === 'game' && typeof NP !== 'undefined' && NP.table;
        if (atTable) {
          if (!sw) { sw = document.createElement('span'); sw.id = 'chat-switch'; sw.className = 'chat-switch'; chatTabs().prepend(sw); }
          const tbl = CHAT.mode !== 'game';
          sw.innerHTML = `<button data-cm="table" class="${tbl ? 'on' : ''}">Table</button><button data-cm="game" class="${tbl ? '' : 'on'}">All players</button>`;
          sw.querySelectorAll('[data-cm]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); CHAT.mode = b.dataset.cm; chatOnView('game'); }; });
        } else if (sw) sw.remove();
        document.getElementById('chat-room-count').textContent = '';   // the online count is only on the owner's stats page (Inna, Nov 27 2026)
        if (NET.on) netChatRoom(k);
        chatMount(document.getElementById('chat-room'), k);
        CHAT.next[k] = Date.now() + 6000 + rnd(8000);
      }
      if (CHAT.open) chatToggle(true);
    }
    function chatInit() {
      chatLoad();
      chatMount(document.getElementById('chat-global'), 'global');
      const gc = document.getElementById('gchat-count'); if (gc) gc.textContent = `● ${chatHere('global').length + 1} chatting`;
      CHAT.next.global = Date.now() + 4000;
      // simulated players chat in whichever rooms you can currently see
      setInterval(() => {
        if (true) return; // no made-up chatters any more (online: real people; offline: just you)
        const live = [];
        if (typeof activeView !== 'undefined' && activeView === 'play') live.push('global');
        if (CHAT.room) live.push(CHAT.room);
        const now = Date.now();
        live.forEach((k) => {
          if (CHAT.typing[k] || now < (CHAT.next[k] || 0)) return;
          CHAT.next[k] = now + (k === 'global' ? 8000 + rnd(9000) : 14000 + rnd(14000));
          const [n, a] = pick(chatHere(k)), line = pick(Math.random() < 0.75 ? (CHAT_LINES[k] || CHAT_GENERIC) : CHAT_GENERIC);
          chatTyping(k, n);
          setTimeout(() => { chatTyping(k, null); chatPost(k, { n, a, t: line, at: Date.now() }); }, 1300 + rnd(1200));
        });
      }, 1000);
    }

    /* ---------- going online: real chat, real "online now", real open rooms and leaderboard ---------- */
    CHAT.net = {}; CHAT.subs = {};
    // follow a chat room on the service: load its recent messages, then add new ones as they arrive
    function netChatRoom(k) {
      if (!NET.on || CHAT.subs[k]) return;
      const toMsg = (m) => ({ id: m.id, uid: m.uid, n: m.name, a: m.avatar, t: m.text, at: m.at, me: m.uid === NET.me.id });
      CHAT.net[k] = [];
      CHAT.subs[k] = NET.chatSub(k, (m) => { if (!CHAT.net[k].some((x) => x.id === m.id)) chatPost(k, toMsg(m)); });
      NET.chatHistory(k).then((ms) => { CHAT.net[k] = ms.map(toMsg); chatBoxes(k).forEach((b) => chatPaint(b)); }).catch(() => {});
    }
    function netOpenRooms() {
      const grid = document.getElementById('open-tables-grid'); if (!grid) return;
      NET.openRooms().then((rows) => {
        const names = {}; Object.values(GAME_MODS).forEach((m) => { names[m.id] = m.name; });
        grid.innerHTML = rows.length ? rows.map((r) => `<div class="room-row" style="--c:#2DD4BF"><span class="room-ico">${GICONS[r.game] || ''}</span>
          <div class="min-w-0 flex-1"><div class="font-display font-extrabold text-sm">${esc(names[r.game] || r.game)} · ${esc(r.avatar)} ${esc(r.name)}</div><div class="pix text-xs text-muted">${GAME_MODS[r.game] && GAME_MODS[r.game].online && GAME_MODS[r.game].online.seats({}) > 2 ? 'OPEN TABLE' : `ELO ${r.elo} · RANKED`} · CODE ${esc(r.code)}</div></div>
          <button class="btn-game btn-teal py-1.5 px-4 text-sm" data-join="${esc(r.code)}" data-game="${esc(r.game)}">Join</button></div>`).join('')
          : `<div class="p-6 text-center text-sm text-muted">No open tables right now.<br>Pick a game and choose <b class="text-bone">Online · quick match</b>: others can join you here.</div>`;
        grid.querySelectorAll('[data-join]').forEach((b) => { b.onclick = () => netJoin(b.dataset.join, b.dataset.game, 'online'); });
      }).catch(() => {});
    }
    // join a room by its code: look it up, then open the right game straight into it
    function joinRoomCode(code) {
      code = String(code || '').toUpperCase();
      if (!NET.on) return showToast('Joining rooms needs the online service.', 'error');
      NET.getRoom(code).then((r) => {
        if (!r || r.status === 'done') return showToast(`Room ${code} isn't open right now.`, 'error');
        const go = () => { navigateTo('play', true); netJoin(code, r.game, 'room'); };
        if (gameInProgress()) askConfirm({ title: 'JOIN THIS ROOM?', sub: 'Leaving will end the game you are playing.', yes: 'Join room', no: 'Stay here' }).then((ok) => ok && go()); else go();
      }).catch(() => showToast('Could not reach the online service.', 'error'));
    }
    window.joinRoomCode = joinRoomCode;
    // open a game straight into an online room
    function netJoin(code, game, kind) {
      if (!GAME_MODS[game]) return showToast('That game is not online yet.', 'error');
      SETUP_PRESET = { id: game, sel: { net: kind === 'online' || kind === 'friend' ? 'room' : (kind || 'room'), room: code }, code };
      openGame(game);
      gameOpened().then(() => { const go = document.querySelector('#game-root #su-go'); if (go) go.click(); });
    }
    // the online leaderboard: one tab per ranked game (2-player quick matches change Elo)
    let lbGame = 'chess';
    function rankedGames() {
      const ids = ['chess'].concat(Object.values(GAME_MODS).filter((m) => m.online && m.online.ranked !== false && m.id !== 'chess').map((m) => m.id));
      return ids.filter((id) => GAME_MODS[id]).map((id) => [id, id === 'navalnet' ? 'Sea Battle' : GAME_MODS[id].name]);
    }
    /* ---------- POINTS (Inna, Nov 2026: "add a points system in all games, remove Elo and ranking mode") ----------
       Every finished game gives points by place: 1st 10 · 2nd 6 · 3rd 3 · everyone else 1. Two-player games: win 10,
       draw 5, loss 1. Solo games: up to 5. Against computer players only: half (rounded up). Fun moments add +2 each
       (games call pointsBonus()). A game can pass {place, n, solo} to reportGame / recordMatch; otherwise a win is 1st.
       Saved on the profile (points, this week's points) and, online, added to the leaderboard (backend/points.sql). */
    const POINTS = { last: null, bonus: 0 };
    const weekKey = () => { const t = new Date(); const d = (t.getUTCDay() + 6) % 7; return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - d)).toISOString().slice(0, 10); };
    function pointsBonus(n = 1) { POINTS.bonus += 2 * n; }
    window.pointsBonus = pointsBonus;
    function pointsFor(game, result, d = {}) {
      const S = typeof NP !== 'undefined' ? NP.S : null;
      const n = d.n || (S && S.n) || 2;
      const solo = !!d.solo || game === 'daily' || n === 1;
      const humans = S ? S.seats.filter((x) => !x.bot).length : 1;
      const place = d.place || (result === 'win' ? 1 : null);
      let p;
      if (solo) p = result === 'win' ? 5 : result === 'draw' ? 3 : 1;
      else if (n === 2) p = result === 'win' ? 10 : result === 'draw' ? 5 : 1;
      else p = place === 1 ? 10 : place === 2 ? 6 : place === 3 ? 3 : result === 'draw' ? 5 : 1;
      if (!solo && humans <= 1) p = Math.ceil(p / 2);   // only computer players at the table
      p += POINTS.bonus; POINTS.bonus = 0;
      return { p, place, n, solo };
    }
    (function wrapRecord() {
      const orig = recordMatch;
      const wrapped = function (game, result, eloDelta, d) {
        d = d || {};
        const r = orig.apply(this, arguments);
        try {
          // the owner's X-ray tools were used in this game: it is not counted on the points board
          if (window.__ownerUsed) { window.__ownerUsed = false; POINTS.bonus = 0; return r; }
          const pf = pointsFor(game, result, d);
          profile.points = (profile.points || 0) + pf.p;
          const wk = weekKey(); if (!profile.ptsWeek || profile.ptsWeek.w !== wk) profile.ptsWeek = { w: wk, p: 0 }; profile.ptsWeek.p += pf.p;
          if (profile.history && profile.history[0] && profile.history[0].game === game) profile.history[0].pts = pf.p;
          POINTS.last = Object.assign({ at: Date.now(), game }, pf);
          if (typeof NET !== 'undefined' && NET.on && NET.addPoints) NET.addPoints(pf.p, result === 'win');
          saveProfileToStorage();
        } catch (e) {}
        return r;
      };
      try { recordMatch = wrapped; } catch (e) {}
      window.recordMatch = wrapped;
    })();
    // the points row for a result screen (the game that just ended)
    const pointsRow = () => (POINTS.last && Date.now() - POINTS.last.at < 15000 ? ['Points', '+' + POINTS.last.p, 'text-emerald'] : null);
    window.pointsRow = pointsRow;

    // the leaderboard page: points this week / all time / friends (online), or your own points (offline)
    let pbScope = 'week';
    function pointsBoard() {
      const view = document.getElementById('view-leaderboard'); if (!view) return;
      let box = document.getElementById('net-lb');
      if (!box) { box = document.createElement('div'); box.id = 'net-lb'; view.firstElementChild.insertAdjacentElement('afterend', box); }
      [...view.children].forEach((c) => { if (c !== view.firstElementChild && c !== box) c.style.display = 'none'; });   // the old Elo board
      view.querySelectorAll('.lb-btn').forEach((b) => { if (b.parentElement) b.parentElement.style.display = 'none'; });
      const sub = view.querySelector('p.text-sm'); if (sub) sub.textContent = 'Every game you finish earns points. The weekly board starts again every Monday.';
      const online = typeof NET !== 'undefined' && NET.on;
      const tabs = online ? [['week', 'This week'], ['all', 'All time'], ['friends', 'Friends']] : [];
      const how = `<div class="pix text-sm text-muted mt-5 mb-1">HOW POINTS WORK</div>
        <div class="pb-how"><div>10<small>1st place</small></div><div>6<small>2nd place</small></div><div>3<small>3rd place</small></div><div>1<small>everyone else</small></div></div>
        <div class="text-xs text-muted mt-2">Two-player games: win 10, draw 5, loss 1. Against computer players only you get half. Fun moments add +2. Solo games give up to 5.</div>`;
      const mine = `<div class="pb-me"><div class="stat"><div class="lab">THIS WEEK</div><div class="val text-amber">${(profile.ptsWeek && profile.ptsWeek.w === weekKey() ? profile.ptsWeek.p : 0)}</div></div><div class="stat"><div class="lab">ALL TIME</div><div class="val text-bone">${profile.points || 0}</div></div></div>`;
      const head = `<div class="winbar amber"><span>LEADERBOARD · POINTS</span><span class="pix text-xs">${online ? 'RESETS MONDAY' : 'OFFLINE'}</span></div>`;
      const tabsH = tabs.length ? `<div class="rp-tabs mb-3" style="flex-wrap:wrap;overflow:visible">${tabs.map(([k, t]) => `<button class="rp-tab ${k === pbScope ? 'on' : ''}" data-pb="${k}">${t}</button>`).join('')}</div>` : '';
      // scoreboard on the left, your points + how points work on a note to the right (Dec 2026 menu redesign)
      const paint = (list) => { box.innerHTML = `<div class="pb2"><div class="pb2-board">${tabsH}<div>${list}</div></div><div class="pb2-side">${mine}<div class="pb2-note">${how}</div></div></div>`;
        box.querySelectorAll('[data-pb]').forEach((b) => { b.onclick = () => { pbScope = b.dataset.pb; SFX.play('click'); pointsBoard(); }; }); };
      if (!online) return paint('<div class="text-sm text-muted">The leaderboard needs the online service. Your points are saved on this device.</div>');
      paint('<div class="text-sm text-muted">Loading...</div>');
      const want = pbScope;
      NET.pointsBoard(pbScope).then((rows) => {
        if (want !== pbScope) return;
        const row = (r) => `<div class="pb-row ${r.rank <= 3 ? 'g' + r.rank : ''} ${r.me ? 'me' : ''}" data-pid="${esc(r.user_id)}"><span class="rk">${r.rank}</span><span class="av">${esc(r.avatar)}</span><span class="nm">${esc(r.name)}${r.me ? ' <span class="pix text-xs text-teal">YOU</span>' : ''}</span><span class="gm">${r.games} games · ${r.wins} wins</span><span class="pt">${Number(r.points).toLocaleString()} pts</span></div>`;
        const top = rows.filter((r) => r.rank <= 50), me = rows.find((r) => r.me && r.rank > 50);
        paint(rows.length ? `<div class="pb-list">${top.map(row).join('')}${me ? '<div class="pb-gap">···</div>' + row(me) : ''}</div>`
          : `<div class="text-sm text-muted">${pbScope === 'friends' ? 'No points for you or your friends this week yet.' : 'No points this week yet. Finish a game to be first on the board!'}</div>`);
        box.querySelectorAll('[data-pid]').forEach((el) => { el.onclick = () => { if (typeof openPlayerCard === 'function') openPlayerCard(el.dataset.pid); }; });
      }).catch(() => paint('<div class="text-sm text-muted">The points leaderboard is not switched on yet. (Supabase: run backend/points.sql.)</div>'));
    }
    window.pointsBoard = pointsBoard;
    document.addEventListener('ps-online', () => {
      if (typeof syncProfileUI === 'function') syncProfileUI();   // shows "Sign up · Log in" now that accounts are reachable
      CHAT.net = {};
      netChatRoom('global'); if (CHAT.room) netChatRoom(CHAT.room);
      NET.onOnline((n) => {
        const oc = document.getElementById('online-count'); if (oc) oc.textContent = n;
        const gc = document.getElementById('gchat-count'); if (gc) gc.textContent = `● ${n} online`;
        const rc = document.getElementById('chat-room-count'); if (rc && CHAT.room) rc.textContent = `● ${n} online`;
      });
      if (typeof activeView !== 'undefined' && activeView === 'play') netOpenRooms();
      setInterval(() => { if (!document.hidden && typeof activeView !== 'undefined' && activeView === 'play') netOpenRooms(); }, 10000);
    });

    /* ---------- CHIPS: hand-drawn casino chips for Poker and Blackjack ----------
       chipSVG(value, size) is one chip seen from above; stackSVG(amount) draws the amount as
       little towers of chips seen from the side (biggest value on the left). */
    const CHIP_DEN = [
      { v: 1000, body: '#FB923C', dark: '#C2410C', edge: '#F7F4EC', txt: '#050E18', lab: '1K' },
      { v: 500, body: '#2DD4BF', dark: '#0F766E', edge: '#F7F4EC', txt: '#050E18', lab: '500' },
      { v: 100, body: '#1E293B', dark: '#0B1220', edge: '#F7F4EC', txt: '#F7F4EC', lab: '100' },
      { v: 25, body: '#16A34A', dark: '#0F6B31', edge: '#F7F4EC', txt: '#F7F4EC', lab: '25' },
      { v: 5, body: '#DC2626', dark: '#8F1717', edge: '#F7F4EC', txt: '#F7F4EC', lab: '5' },
      { v: 1, body: '#E8EEF5', dark: '#AEBBCB', edge: '#2563EB', txt: '#050E18', lab: '1' },
    ];
    const chipDen = (v) => CHIP_DEN.find((d) => d.v === v) || CHIP_DEN[CHIP_DEN.length - 1];
    function chipSVG(v, size = 40) {
      const d = chipDen(v);
      let edge = ''; for (let k = 0; k < 8; k++) edge += `<rect x="18" y="2.6" width="4" height="5.4" fill="${d.edge}" transform="rotate(${k * 45} 20 20)"/>`;
      return `<svg class="chip-svg" viewBox="0 0 40 42" width="${size}" height="${size * 1.05}" aria-hidden="true"><circle cx="20" cy="22" r="18.6" fill="#050E18"/><circle cx="20" cy="20" r="18.6" fill="#050E18"/><circle cx="20" cy="20" r="17" fill="${d.body}"/>${edge}<circle cx="20" cy="20" r="11.6" fill="none" stroke="${d.edge}" stroke-width="1.3" stroke-dasharray="2.3 2.1"/><circle cx="20" cy="20" r="9.6" fill="${d.dark}"/><text x="20" y="${d.lab.length > 2 ? 23.3 : 24}" text-anchor="middle" font-family="Arcade Pixel, Outfit, sans-serif" font-size="${d.lab.length > 2 ? 9.5 : 12}" fill="${d.txt}">${d.lab}</text></svg>`;
    }
    // break an amount into chips, biggest first
    function chipsFor(amount) { const out = []; let left = Math.max(0, Math.round(amount)); for (const d of CHIP_DEN) { const n = Math.floor(left / d.v); if (n) { out.push([d.v, n]); left -= n * d.v; } } return out; }
    function stackSVG(amount, o = {}) {
      const cols = chipsFor(amount).slice(0, o.cols || 5), per = o.per || 9;
      if (!cols.length) return '';
      const W = 28, H = 7 + Math.min(per, Math.max(...cols.map((c) => c[1]))) * 4 + 6;
      let g = '';
      cols.forEach(([v, n], ci) => {
        const d = chipDen(v), cx = 14 + ci * W, cnt = Math.min(n, per);
        for (let j = 0; j < cnt; j++) {
          const y = H - 10 - j * 4;
          g += `<ellipse cx="${cx}" cy="${y + 5}" rx="12.5" ry="4" fill="${d.dark}" stroke="#050E18" stroke-width="1.2"/><rect x="${cx - 12.5}" y="${y}" width="25" height="5" fill="${d.body}"/><rect x="${cx - 9}" y="${y}" width="3" height="5" fill="${d.edge}"/><rect x="${cx - 1.5}" y="${y}" width="3" height="5" fill="${d.edge}"/><rect x="${cx + 6}" y="${y}" width="3" height="5" fill="${d.edge}"/><line x1="${cx - 12.5}" y1="${y}" x2="${cx - 12.5}" y2="${y + 5}" stroke="#050E18" stroke-width="1.2"/><line x1="${cx + 12.5}" y1="${y}" x2="${cx + 12.5}" y2="${y + 5}" stroke="#050E18" stroke-width="1.2"/>`;
        }
        const ty = H - 10 - (cnt - 1) * 4;
        g += `<ellipse cx="${cx}" cy="${ty}" rx="12.5" ry="4" fill="${d.body}" stroke="#050E18" stroke-width="1.2"/><ellipse cx="${cx}" cy="${ty}" rx="7.5" ry="2.3" fill="none" stroke="${d.edge}" stroke-width="1" stroke-dasharray="1.6 1.4"/>`;
      });
      const w = cols.length * W;
      return `<svg class="chip-stack" viewBox="0 0 ${w} ${H}" width="${w * (o.scale || 1)}" height="${H * (o.scale || 1)}" aria-hidden="true">${g}</svg>`;
    }

    /* ---------- MOTION: one calm, shared pace for everything that moves ----------
       Games redraw their HTML whenever something changes. These helpers make the change
       readable instead of instant: pieces slide, dealt cards fly out of the deck, cards flip,
       removed pieces fade. Nothing here changes game state, it only animates what is drawn. */
    const MOTION = { slide: 480, hop: 260, deal: 440, flip: 340, fade: 320, stagger: 150, think: 900, ease: 'cubic-bezier(.3,.7,.25,1)' };
    const motionOff = () => !!((typeof NP !== 'undefined' && NP.catchup) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
    const _gkeys = new WeakMap(); let _gkeyN = 0;
    // a stable id for any object (a card, a token...) so it can be followed from one redraw to the next
    function gKey(o) { if (o === null || typeof o !== 'object') return String(o); let k = _gkeys.get(o); if (!k) { k = 'k' + (++_gkeyN); _gkeys.set(o, k); } return k; }
    const _ctr = (r) => [r.left + r.width / 2, r.top + r.height / 2];
    const _rect = (x) => (!x ? null : typeof x === 'string' ? (document.querySelector(x) || { getBoundingClientRect: () => null }).getBoundingClientRect() : x.getBoundingClientRect ? x.getBoundingClientRect() : x);
    // remember where every element marked data-fk="..." sits right now (call before a redraw)
    function gSnap(root) {
      const m = new Map(); if (!root) return m;
      root.querySelectorAll('[data-fk]').forEach((el) => { m.set(el.dataset.fk, { r: el.getBoundingClientRect(), face: el.dataset.face || '' }); });
      return m;
    }
    // after a redraw: things that moved slide from their old spot, new things come in from `from`
    // (an element, selector or rect, e.g. the deck), one after another; flipped cards turn over.
    function gFlip(root, before, opt = {}) {
      if (!root || !before || motionOff()) return 0;
      let n = 0, longest = 0;
      root.querySelectorAll('[data-fk]').forEach((el) => {
        const old = before.get(el.dataset.fk), now = el.getBoundingClientRect();
        if (!now.width) return;
        if (old) {
          const [ox, oy] = _ctr(old.r), [nx, ny] = _ctr(now), dx = ox - nx, dy = oy - ny, turned = old.face !== (el.dataset.face || '');
          const sw = old.r.width / now.width, sh = old.r.height / now.height;
          if (Math.abs(dx) + Math.abs(dy) > 2) {
            const ms = opt.ms || MOTION.slide;
            const k = [{ translate: `${dx}px ${dy}px`, scale: `${sw} ${sh}` }, { translate: '0 0', scale: '1 1' }];
            if (turned) k.splice(1, 0, { translate: `${dx / 2}px ${dy / 2}px`, scale: `0.02 ${(1 + sh) / 2}` });
            el.animate(k, { duration: ms, easing: MOTION.ease }); el.style.zIndex = 5; setTimeout(() => { el.style.zIndex = ''; }, ms);
            longest = Math.max(longest, ms);
          } else if (turned) { el.animate([{ scale: '1 1' }, { scale: '0.02 1.04', offset: 0.5 }, { scale: '1 1' }], { duration: MOTION.flip, easing: 'ease-in-out' }); longest = Math.max(longest, MOTION.flip); }
          return;
        }
        if (opt.enter === false) return;
        const delay = (opt.delay || 0) + n * (opt.stagger === undefined ? MOTION.stagger : opt.stagger); n++;
        const src = _rect(typeof opt.from === 'function' ? opt.from(el) : opt.from), ms = opt.enterMs || MOTION.deal;
        let k;
        if (src && src.width) {
          const [sx, sy] = _ctr(src), [ex, ey] = _ctr(now);
          k = [{ translate: `${sx - ex}px ${sy - ey}px`, scale: '0.85', opacity: 0 }, { translate: `${sx - ex}px ${sy - ey}px`, scale: '0.85', opacity: 1, offset: 0.06 }, { translate: '0 0', scale: '1', opacity: 1 }];
        } else k = [{ translate: '0 -18px', opacity: 0 }, { translate: '0 0', opacity: 1 }];
        el.animate(k, { duration: ms, delay, easing: MOTION.ease, fill: 'backwards' });
        longest = Math.max(longest, delay + ms);
      });
      return longest;
    }
    // redraw something and animate the difference in one go; returns how long the movement takes (ms)
    function gMove(root, redraw, opt) { const b = gSnap(root); redraw(); return gFlip(root, b, opt); }
    // slide one element to where it is now, starting from another element/rect and passing any waypoints
    function gSlide(el, from, opt = {}) {
      if (!el || motionOff()) return 0;
      const now = el.getBoundingClientRect(), [ex, ey] = _ctr(now);
      const pts = (Array.isArray(from) ? from : [from]).map(_rect).filter((r) => r && r.width);
      if (!pts.length) return 0;
      const per = opt.ms || MOTION.slide, ms = per * pts.length;
      const k = pts.map((r, i) => { const [x, y] = _ctr(r); return { translate: `${x - ex}px ${y - ey}px`, scale: i && opt.lift ? '1.12' : '1', offset: i / pts.length }; });
      if (opt.lift && pts.length === 1) k.push({ translate: `${(_ctr(pts[0])[0] - ex) / 2}px ${(_ctr(pts[0])[1] - ey) / 2}px`, scale: '1.12', offset: 0.5 });
      k.push({ translate: '0 0', scale: '1', offset: 1 });
      el.style.zIndex = 6; el.style.position = el.style.position || 'relative';
      el.animate(k, { duration: ms, easing: pts.length > 1 ? 'linear' : MOTION.ease, delay: opt.delay || 0, fill: 'backwards' });
      setTimeout(() => { el.style.zIndex = ''; }, ms + (opt.delay || 0));
      return ms + (opt.delay || 0);
    }
    // a piece that is about to be removed fades out where it stood (call BEFORE the redraw)
    function gGhost(el, opt = {}) {
      if (!el || motionOff()) return 0;
      const r = el.getBoundingClientRect(); if (!r.width) return 0;
      const g = el.cloneNode(true);
      g.classList.add('g-fx'); g.removeAttribute('id'); g.removeAttribute('data-fk');
      Object.assign(g.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 60, pointerEvents: 'none' });
      document.body.appendChild(g);
      const ms = opt.ms || MOTION.fade, delay = opt.delay || 0;
      g.animate([{ opacity: 1, scale: '1' }, { opacity: 0, scale: opt.scale || '0.6' }], { duration: ms, delay, easing: 'ease-in', fill: 'forwards' }).onfinish = () => g.remove();
      setTimeout(() => g.remove(), ms + delay + 400);
      return ms + delay;
    }
    // a card (any HTML) travels from one spot to another on top of everything, then disappears.
    // Resolves when it lands. Use it for moves that have no element at both ends (deck -> hand).
    function gFly(from, to, html, opt = {}) {
      const a = _rect(from), b = _rect(to);
      if (motionOff() || !a || !b || !a.width || !b.width) return Promise.resolve(true);
      const tok = GT.cur;
      const f = document.createElement('div');
      f.className = 'g-fx g-fly'; f.innerHTML = html;
      document.body.appendChild(f);
      const fr = f.getBoundingClientRect();
      const [ax, ay] = _ctr(a), [bx, by] = _ctr(b);
      Object.assign(f.style, { left: ax - fr.width / 2 + 'px', top: ay - fr.height / 2 + 'px' });
      const ms = opt.ms || MOTION.deal;
      const sc = opt.scale || 1;
      const anim = f.animate([{ translate: '0 0', scale: String(sc), rotate: '0deg' }, { translate: `${(bx - ax) / 2}px ${(by - ay) / 2 - (opt.arc || 0)}px`, scale: String(sc * 1.06), rotate: (opt.spin || 0) / 2 + 'deg', offset: 0.5 }, { translate: `${bx - ax}px ${by - ay}px`, scale: String(opt.endScale || sc), rotate: (opt.spin || 0) + 'deg' }],
        { duration: ms, delay: opt.delay || 0, easing: MOTION.ease, fill: 'both' });
      return new Promise((res) => { const done = () => { f.remove(); res(tok === GT.cur); }; anim.onfinish = done; setTimeout(done, ms + (opt.delay || 0) + 500); });
    }

    // chips move one by one (a little stream with a "clack" for each) instead of the whole stack jumping at once
    // (Inna, Nov 2026). Returns how long it takes. amount picks the chip colours; n = how many chips fly.
    function chipStream(from, to, amount, opt = {}) {
      const den = [500, 100, 25, 5].find((d) => amount >= d * 2) || 5;
      const n = Math.max(2, Math.min(opt.max || 7, Math.ceil(amount / den)));
      const gap = opt.gap || 70, ms = opt.ms || 460, delay = opt.delay || 0, tok = GT.cur;
      for (let k = 0; k < n; k++) {
        gFly(from, to, chipSVG(den, opt.size || 26), { ms, delay: delay + k * gap, arc: opt.arc === undefined ? 28 : opt.arc });
        if (opt.sound !== false) setTimeout(() => { if (tok === GT.cur) SFX.play('chip'); }, delay + k * gap + ms - 40);
      }
      return delay + (n - 1) * gap + ms;
    }
    window.chipStream = chipStream;

    function closeActiveGame() {
      const id = activeGame;
      if (typeof NP !== 'undefined' && NP.S) { try { NP.S.leave(); } catch (e) {} NP.S = null; }
      if (typeof NP !== 'undefined') { NP.table = null; NP.lobby = null; }
      activeGame = null; delete document.body.dataset.game; document.body.classList.remove('clk-on', 'clk-low');
      GT.cur++;
      GT.timers.forEach((t) => clearTimeout(t.id)); GT.timers.clear();
      GT.ints.forEach((t) => clearInterval(t.id)); GT.ints.clear();
      GT.raf.forEach((t) => cancelAnimationFrame(t.id)); GT.raf.clear();
      GT.ons.forEach(([tg, ty, fn, op]) => tg.removeEventListener(ty, fn, op)); GT.ons = [];
      document.querySelectorAll('.g-fx').forEach((el) => el.remove());
      document.body.classList.remove('show-moves'); logPlace(); turnClock(null); funReset();
      if (id && GAME_MODS[id] && GAME_MODS[id].close) { try { GAME_MODS[id].close(); } catch (e) {} }
      const gm = document.getElementById('g-modal'); if (gm) gm.classList.add('hidden');
    }

    /* BACKGROUND DATA (Dec 9 2026, Inna: "make the site open faster"). On the live site the big word / question / case lists
       and the recorded sounds are one extra file (build.py: LAZY, /d/<hash>.js) fetched right after the page shows, so the
       page itself is much smaller. A game that needs them (LAZY_GAMES) waits for them when opened: openGame shows a small
       LOADING box, then opens it. gameOpened() = a promise for "the game asked for last is open" (callers that press its
       Start button right away use it). In dist/gamehub.html everything is inside, so nothing waits. */
    const PS_LAZY_URL = '__PS_LAZY__';
    const LAZY_GAMES = { trivia: 1, digdeep: 1, casefiles: 1, doodle: 1, funny: 1, random: 0 };
    const PS_DATA = window.PS_DATA = { ready: PS_LAZY_URL.indexOf('__') === 0, wait: null };
    PS_DATA.wait = PS_DATA.ready ? Promise.resolve(true) : new Promise((res) => {
      let tries = 0;
      const go = () => {
        const sc = document.createElement('script'); sc.src = PS_LAZY_URL; sc.async = true;
        sc.onload = () => { if (!window.SFX_FILES && !window.TRIVIA_Q) return sc.onerror(); PS_DATA.ready = true; res(true); setTimeout(() => { try { realLoad(); } catch (e) {} }, 50); };
        sc.onerror = () => { sc.remove(); if (++tries < 5) setTimeout(go, 1200 * tries); else res(false); };
        document.head.appendChild(sc);
      };
      go();
    });
    let OPENING = null;
    window.gameOpened = () => OPENING || Promise.resolve();
    function openGame(id, opts) {
      const m = GAME_MODS[id];
      if (!m) { showToast('Coming soon!'); return; }
      if (!PS_DATA.ready && LAZY_GAMES[id]) {
        closeActiveGame(); navigateTo('game'); activeGame = id; document.body.dataset.game = id;
        const root = document.getElementById('game-root');
        root.innerHTML = '<div class="win max-w-sm mx-auto my-16 p-6 text-center"><div class="pix text-2xl text-amber">LOADING...</div><div class="text-sm text-muted mt-1">Getting ' + esc(m.name) + ' ready</div></div>';
        const p = OPENING = PS_DATA.wait.then((ok) => {
          if (OPENING === p) OPENING = null;
          if (activeGame !== id) return;
          if (!ok) { root.innerHTML = '<div class="win max-w-sm mx-auto my-16 p-6 text-center"><div class="pix text-xl text-coral">COULD NOT LOAD</div><div class="text-sm text-muted mt-1">Check your internet and refresh the page.</div></div>'; return; }
          openGame(id, opts);
        });
        return;
      }
      closeActiveGame();
      navigateTo('game');
      activeGame = id; document.body.dataset.game = id;
      chatOnView('game');
      const root = document.getElementById('game-root');
      root.innerHTML = '';
      m.open(root, opts || {});
      gameLoading(m);
    }
    // a short loading screen (about a second) when a game opens: its icon, name, a filling bar and a tip
    // (skipped in automated test browsers so tests don't wait for it)
    function gameLoading(m) {
      if (navigator.webdriver || !m) return;
      const old = document.getElementById('gl-load'); if (old) old.remove();
      const tip = (typeof HOWTO !== 'undefined' && HOWTO[m.id] && HOWTO[m.id].tip) || (m.rules && m.rules.tip) || '';
      const lines = ['Shuffling the deck...', 'Setting up the table...', 'Finding a good seat...', 'Warming up...'];
      const d = document.createElement('div'); d.id = 'gl-load'; d.className = 'gl-load';
      d.innerHTML = `<div class="gl-icon">${GICONS[m.icon] || ''}</div><h2>${esc(m.name.toUpperCase())}</h2><div class="gl-bar">${'<i></i>'.repeat(12)}</div><p>${lines[Math.floor(Math.random() * lines.length)]}</p>${tip ? `<small>Tip: ${tip}</small>` : ''}`;
      document.body.appendChild(d);
      setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 260); }, 950);
    }

    const rnd = (n) => Math.floor(Math.random() * n);
    const pick = (a) => a[rnd(a.length)];
    function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    const fmt = (n) => Number(n).toLocaleString('en-US');

    /* ---------- shell: back button + title + a body area ---------- */
    function gameShell(root, m, toolsHTML = '', maxCls = '') {
      root.innerHTML = `<div class="space-y-5 ${maxCls}" id="gs-wrap">
        <div class="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div class="flex items-center gap-3.5">
            <button onclick="navigateTo('play')" class="btn-game btn-graphite px-3.5 py-2 text-xs" aria-label="Back to the lobby">← <span class="gs-lbl">Lobby</span></button>
            <span class="spr w-8 h-8">${GICONS[m.icon]}</span>
            <h2 class="text-lg font-extrabold text-bone gs-name">${m.name}</h2>
          </div>
          <div class="flex items-center gap-2.5 flex-wrap" id="gs-tools">${toolsHTML}<button class="btn-game btn-graphite px-3 py-2 text-xs gs-sets" onclick="showGameSettings()" title="See this game's settings">⚙ <span class="gs-lbl">Settings</span></button><button class="btn-game btn-graphite px-3 py-2 text-xs gs-moves" onclick="toggleMoves()" title="Open or close the game log">📜 <span class="gs-lbl">Log</span></button><button class="btn-game btn-graphite px-3 py-2 text-xs gs-guide" onclick="openGuide('${m.id}')" title="How to play ${esc(m.name)}">? <span class="gs-lbl">Guide</span></button>${typeof TABLE_GAMES !== 'undefined' && TABLE_GAMES.includes(m.id) ? '<button class="btn-game btn-graphite px-3 py-2 text-xs gs-table" onclick="openTablePicker(this)" title="Change the table design">🎨 <span class="gs-lbl">Table</span></button>' : ''}<button class="btn-game btn-graphite px-3 py-2 text-xs gs-snd" onclick="openSoundPanel(this)" title="Sound and music" aria-label="Sound and music">♪</button></div>
        </div>
        <div id="gs-body"></div></div>`;
      return document.getElementById('gs-body');
    }

    // full-screen games keep the move log out of the way; the 📜 Moves button shows it as a pop-out panel
    function toggleMoves(force) {
      const on = force === undefined ? !document.body.classList.contains('show-moves') : !!force;
      document.body.classList.toggle('show-moves', on);
      if (on) { const lb = document.querySelector('#game-root .logbox'); if (lb) lb.scrollTop = lb.scrollHeight; }
      logPlace();
    }
    /* the game log is a little window you can drag anywhere by its title bar (Inna, Nov 2026); the spot is remembered */
    let LOGPOS = null; try { LOGPOS = JSON.parse(localStorage.getItem('ps_logpos') || 'null'); } catch (e) {}
    function logPlace() {
      let g = document.getElementById('lb-grip');
      const lb = document.body.classList.contains('show-moves') && [...document.querySelectorAll('#game-root .logbox')].find((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed');
      if (!lb) { if (g) g.style.display = 'none'; document.querySelectorAll('#game-root .logbox').forEach((e) => { e.style.left = e.style.top = e.style.right = e.style.width = e.style.margin = ''; }); return; }
      if (!g) {
        g = document.createElement('div'); g.id = 'lb-grip'; g.className = 'winbar';
        g.innerHTML = '<span>📜 GAME LOG</span><span class="lb-hint pix">✥ DRAG</span><button class="lb-x" aria-label="Close the log">✕</button>';
        document.body.appendChild(g);
        g.querySelector('.lb-x').onclick = () => toggleMoves(false);
        let d = null;
        g.onpointerdown = (e) => { if (e.target.closest('.lb-x')) return; const r = g.getBoundingClientRect(); d = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { g.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); };
        g.onpointermove = (e) => { if (!d) return; LOGPOS = { x: e.clientX - d.dx, y: e.clientY - d.dy }; logPlace(); };
        g.onpointerup = g.onpointercancel = () => { if (!d) return; d = null; try { localStorage.setItem('ps_logpos', JSON.stringify(LOGPOS)); } catch (_) {} };
        window.addEventListener('resize', () => logPlace());
      }
      const w = Math.min(340, innerWidth - 32);
      Object.assign(g.style, { display: 'flex', width: w + 'px' }); const gh = g.getBoundingClientRect().height || 34;
      let x = LOGPOS ? LOGPOS.x : innerWidth - 16 - w, y = LOGPOS ? LOGPOS.y : 64;
      x = Math.max(4, Math.min(innerWidth - w - 4, x)); y = Math.max(4, Math.min(innerHeight - gh - 60, y));
      Object.assign(g.style, { display: 'flex', left: x + 'px', top: y + 'px', width: w + 'px' });
      Object.assign(lb.style, { left: x + 'px', top: (y + gh) + 'px', right: 'auto', width: w + 'px', margin: '0' });
    }
    window.logPlace = logPlace;
    window.toggleMoves = toggleMoves;
    /* ---------- "what just happened" notices (Inna, Nov 2026) ----------
       The move logs are hidden behind 📜 Log, so the unusual moments (3 doubles = Jail, a skipped turn, a steal, a broken
       tool, a caught bluff...) pop up on the game screen for a few seconds. They come from the game's own log lines;
       ordinary moves are left out by the IMPORTANT filter. */
    const IMPORTANT = /!|\bjail\b|again|skip|revers|steal|stole|broken|fix|bandit|discard|longest|bankrupt|auction|mortgage|cave|peek|favor|shuffle|draw (two|four|2|4)|\+2|\+4|wild|lie\b|picks up|out of cards|place\b|disconnected|left\b|takes over|time is up|timed out|rent|tax|wins|winner|accus|shows|secret|exploded|burned|potato|attack|nope|no way|go to|goes to|sent|lost|loses|can.t|cannot|must|because|only/i;
    const NOTE = { last: '', q: [], busy: false };
    function gameNote(html) {
      let el = document.getElementById('gm-note');
      if (!el) { el = document.createElement('div'); el.id = 'gm-note'; el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
      el.innerHTML = html; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 4200);
    }
    window.gameNote = gameNote;
    setInterval(() => {
      if (!document.body.classList.contains('in-game')) { NOTE.last = ''; return; }
      const lb = document.querySelector('#game-root .logbox:not(#ch-moves)'); if (!lb || !lb.lastElementChild) return;
      const lines = [...lb.children].map((x) => x.innerHTML), last = lines[lines.length - 1];
      if (last === NOTE.last) return;
      const from = NOTE.last ? lines.lastIndexOf(NOTE.last) : lines.length - 1;
      const fresh = from >= 0 ? lines.slice(from + 1) : [last];
      NOTE.last = last;
      if (!fresh.length) return;
      const pick = fresh.filter((h) => IMPORTANT.test(h.replace(/<[^>]+>/g, ''))).slice(-2);
      if (pick.length) gameNote(pick.join('<br>'));
    }, 350);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleMoves(false); });

    /* ---------- word games: type with the phone's / iPad's own keyboard (Inna, Nov 2026) ---------- */
    // A hidden text box sits in the game; tapping the board (or the "Use my keyboard" button) focuses it, which opens
    // the device keyboard. Phone keyboards don't send normal key presses for letters, so we read what was typed:
    // the box always holds two spaces; more text = letters typed, less = Backspace. Enter comes as a real key.
    // onKey gets 'A'..'Z', '⌫' or 'ENTER'. Returns { focus, el }.
    const SENT = '  ';
    function deviceKeys(host, onKey, opts = {}) {
      if (!host) return null;
      const box = document.createElement('input');
      box.type = 'text'; box.className = 'devkb-input'; box.dataset.devkb = '1'; box.value = SENT;
      ['autocomplete', 'autocorrect', 'autocapitalize'].forEach((a) => box.setAttribute(a, 'off'));
      box.setAttribute('spellcheck', 'false'); box.setAttribute('enterkeyhint', opts.enter || 'go'); box.setAttribute('aria-label', 'Type letters');
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.appendChild(box);
      const reset = () => { box.value = SENT; try { box.setSelectionRange(SENT.length, SENT.length); } catch (e) {} };
      box.addEventListener('input', () => {
        const v = box.value;
        if (v.length < SENT.length) { for (let k = v.length; k < SENT.length; k++) onKey('⌫'); }
        else (v.startsWith(SENT) ? v.slice(SENT.length) : v.replace(/\s/g, '')).toUpperCase().replace(/[^A-Z]/g, '').split('').forEach((ch) => onKey(ch));
        reset();
      });
      box.addEventListener('keydown', (e) => {
        e.stopPropagation();   // the page's own keyboard shortcuts must not see these keys too
        if (e.key === 'Enter') { e.preventDefault(); onKey('ENTER'); }
        else if (e.key === 'Escape') box.blur();
      });
      box.addEventListener('focus', () => { reset(); document.body.classList.add('devkb-on'); });
      box.addEventListener('blur', () => document.body.classList.remove('devkb-on'));
      const focus = () => { box.focus({ preventScroll: true }); reset(); };
      // on touch screens: tapping the board opens the keyboard, plus a clear button for it
      if (opts.tapTarget) opts.tapTarget.addEventListener('click', () => { if (matchMedia('(pointer: coarse)').matches) focus(); });
      if (opts.button) { opts.button.classList.add('devkb-btn'); opts.button.onclick = (e) => { e.preventDefault(); focus(); }; }
      return { focus, el: box };
    }
    window.deviceKeys = deviceKeys;
    const devkbButton = () => '<button type="button" class="devkb-show btn-game btn-graphite py-1.5 px-4 text-xs">⌨ Use my keyboard</button>';
    window.devkbButton = devkbButton;

    /* ---------- a menu screen: title, a few option rows, and a start button ---------- */
    // opts: [{key,label,choices:[[value,label]], def}]
    // settings you picked last time are remembered per game
    function setupLoad(id) { try { return (JSON.parse(localStorage.getItem('ps_setup_v1') || '{}') || {})[id] || {}; } catch (e) { return {}; } }
    function setupSave(id, sel) { try { const all = JSON.parse(localStorage.getItem('ps_setup_v1') || '{}') || {}; all[id] = sel; localStorage.setItem('ps_setup_v1', JSON.stringify(all)); } catch (e) {} }
    let SETUP_PRESET = null; // filled in when you open somebody's invite link
    // short invite links on the real site: gamehub.us.com/r/CODE (the room says which game; the link preview shows the
    // game's banner and "Play <game> with <host>"). Opened as a file there is no server, so the long form stays.
    const inviteLink = (id, code, sel) => (/^https?:$/.test(location.protocol)
      ? `${location.origin}/r/${code}`
      : `${location.href.split('#')[0]}#join=${code}&g=${id}&s=${encodeURIComponent(JSON.stringify(sel))}`);
    function copyText(text, btn) {
      const done = () => { if (btn) { const old = btn.textContent; btn.textContent = 'Copied!'; btn.classList.add('copied'); setTimeout(() => { btn.textContent = old; btn.classList.remove('copied'); }, 1400); } SFX.play('click'); };
      const fallback = () => { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); done(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    }
    // Solo play stays for games you can play alone (Inna): which options a Solo game keeps narrowed to
    const SOLO_MODE = { digdeep: {}, casefiles: {}, geo: {}, trivia: {}, wordconnect: {}, blackjack: {}, bowling: { mode: ['solo'] } };
    const PASS_PLAY = /pass\s*&\s*play/i;
    // which setup option is the computer players' level, and which one is the table size, per game
    const BOT_LEVEL = { erasiege: 'lvl', digdeep: 'lvl', geo: 'lvl', bumpoff: 'lvl', trivia: 'lvl', caro: 'lvl', thirteen: 'lvl', hedge: 'lvl', checkers: 'lvl', c4: 'lvl', pool: 'lvl', tictactoe: 'lvl', wordduel: 'lvl', dominoes: 'lvl', isles: 'lvl', manor: 'lvl', poker: 'style', bowling: 'mode', chess: 'lvl', navalnet: 'ai' };
    const botLevelKey = (id) => BOT_LEVEL[id] || null;
    const tableSizeKey = (id) => (id === 'bowling' ? 'seats' : ['dominoes', 'colorclash', 'kittens', 'tycoon', 'isles', 'manor', 'impostor', 'hedge', 'fibber', 'thirteen', 'trivia', 'digdeep', 'geo', 'funny', 'werewolf', 'tunnel', 'guild', 'doodle', 'bumpoff'].includes(id) ? 'n' : null);
    // the screen before a game starts: its settings, plus a room code and invite link to share
    // an option is { key, label, def, choices: [[value, 'Text'], ...], toggle?: true, hint?: '...' }
    function setupScreen(body, m, opts, onStart, blurb) {
      if (typeof NP !== 'undefined' && NP.S) { try { NP.S.leave(); } catch (e) {} NP.S = null; }
      if (typeof NP !== 'undefined' && NP.table) { NP.table = null; chatOnView('game'); }
      if (typeof NP !== 'undefined') { NP.last = null; if (NP.rm) { try { NP.rm.close(); } catch (e) {} NP.rm = null; } }
      // PLAY (Inna, Nov 2026): Online (quick match) or Private room. Games you can play alone also get Solo.
      // Pass & Play is gone. In a private room the host adds computer players and picks their level, so the
      // computer-level and player-count options live in the room, not here. Options marked  local: true  only
      // show for Solo. With no online connection the old on-this-device options stay (minus Pass & Play).
      m._opts = opts; m._onStart = onStart;
      const netOn = !!(m.online && typeof NET !== 'undefined' && NET.on);
      const solo = !!(SOLO_MODE[m.id] && !(m.online && m.online.noLocal));
      const lvKey = botLevelKey(m.id), sizeKey = tableSizeKey(m.id);
      const noPass = (o) => { const keep = o.choices.filter((c) => !PASS_PLAY.test(String(c[1]))); return keep.length === o.choices.length ? o : Object.assign({}, o, { choices: keep, def: keep.some((c) => String(c[0]) === String(o.def)) ? o.def : keep[0][0] }); };
      opts = opts.filter((o) => !/PASS & PLAY/.test(o.label)).map(noPass).filter((o) => o.choices.length);
      if (netOn) {
        const soloKeep = SOLO_MODE[m.id] || {};
        const narrow = (o) => (soloKeep[o.key] ? Object.assign({}, o, { choices: o.choices.filter((c) => soloKeep[o.key].includes(c[0])), def: soloKeep[o.key][0] }) : o);
        opts = [{ key: 'net', label: 'PLAY', def: 'room', choices: (solo ? [['here', 'Solo']] : []).concat([['quick', 'Online'], ['room', 'Private room']]),
          hint: '' }]
          .concat(opts.map((o) => {
            if (o.local || o.key === lvKey) return Object.assign({}, narrow(o), { when: (sel) => sel.net === 'here' && o.key !== lvKey && (!o.when || o.when(sel)) });
            if (o.key === sizeKey) return Object.assign({}, o, { when: (sel) => sel.net === 'quick' && (!o.when || o.when(sel)) });
            return o;
          }));
      } else opts = opts.filter((o) => o.key !== 'net');
      const netHint = (sel) => sel.net === 'here' ? 'Just you. Your best scores count on your profile.'
        : sel.net === 'quick' ? (m.online.seats({}) === 2 ? 'We find you a real player.' : 'We find you a table with real players. Empty seats get computer players.')
        : `Your own room: you get a link to invite friends${m.online && m.online.bots === false ? '' : ', and you can add computer players'}.`;
      const saved = setupLoad(m.id);
      const preset = SETUP_PRESET && SETUP_PRESET.id === m.id ? SETUP_PRESET : null; SETUP_PRESET = null;
      const sel = {};
      opts.forEach((o) => {
        const has = (v) => v !== undefined && o.choices.some((c) => String(c[0]) === String(v));
        const v = preset && has(preset.sel[o.key]) ? preset.sel[o.key] : has(saved[o.key]) ? saved[o.key] : o.def;
        sel[o.key] = (o.choices.find((c) => String(c[0]) === String(v)) || o.choices[0])[0];
      });
      if (preset) ['rematch', 'rmRanked', 'rmBots', 'session'].forEach((k) => { if (preset.sel[k] !== undefined) sel[k] = preset.sel[k]; });   // a rematch's extra details ride along
      // Random Game / "Random game": random settings (the room size and computer level are set by the room).
      // "Quick versions" take the first (shortest) choice of options about length, rounds or targets.
      if (preset && preset.sel.rnd) opts.forEach((o) => {
        if (o.key === 'net' || o.key === lvKey || o.key === sizeKey || o.local || preset.sel[o.key] !== undefined) return;
        const len = /LENGTH|ROUND|MATCH|PLAY TO|FIRST TO|TARGET|HANDS|BUILDING|GAME|GOAL|POINTS|WIN AT|RACK/i.test(o.label);
        sel[o.key] = preset.sel.quick && len ? o.choices[0][0] : o.choices[Math.floor(Math.random() * o.choices.length)][0];
      });
      if (preset && preset.sel.rnd) sel.rnd = 1;
      const code = preset ? preset.code : generateRoomCode();
      if (m.id === activeGame) { GT.started = false; GT.over = false; }
      const segHTML = (o) => `<div class="seg ${o.toggle ? '' : 'w-full'}">${o.choices.map((c) => `<button data-k="${o.key}" data-v="${c[0]}" class="seg-btn ${o.toggle ? '' : 'flex-1'} ${String(sel[o.key]) === String(c[0]) ? 'on' : ''}">${c[1]}</button>`).join('')}</div>`;
      const draw = () => {
        const vis = opts.filter((o) => !o.when || o.when(sel));
        const main = vis.filter((o) => !o.toggle && !(netOn && o.key === 'net')), toggles = vis.filter((o) => o.toggle);
        const link = inviteLink(m.id, code, netOn ? Object.assign({}, sel, { net: 'room' }) : sel);
        body.innerHTML = `<div class="win max-w-xl mx-auto overflow-hidden">
          <div class="winbar ${m.tone || 'amber'}"><span>${m.name.toUpperCase()}</span><span class="spr w-5 h-5">${GICONS[m.icon]}</span></div>
          <div class="p-6 space-y-5">
            ${netOn ? '<button id="su-back" class="pix text-xs text-amber hover:text-bone">← CHOOSE HOW TO PLAY</button>' : ''}
            <div class="flex items-center gap-4"><span class="gart" style="--c:${m.color}"><span style="display:contents">${GICONS[m.icon]}</span></span>
              <p class="text-sm text-muted leading-relaxed">${blurb || m.blurb || ''}</p></div>
            ${preset ? (preset.host ? `<div class="tip text-sm"><span class="tip-tag bg-amber">ROOM</span>Pick the settings, then press Create room. You get the invite link in the room.</div>` : `<div class="tip text-sm"><span class="tip-tag bg-emerald">JOINED</span>You joined room <b class="text-amber">${esc(code)}</b>. The host's settings are already picked.</div>`) : ''}
            ${main.map((o) => `<div><div class="pix text-xs tracking-wider text-muted mb-1.5">${o.label}</div>${segHTML(o)}${o.key === 'net' ? `<div class="set-hint">${netHint(sel)}</div>` : o.hint ? `<div class="set-hint">${o.hint}</div>` : ''}</div>`).join('')}
            ${toggles.length ? `<div><div class="pix text-xs tracking-wider text-muted mb-1">EXTRAS</div><div>${toggles.map((o) => `<div class="set-row"><div class="min-w-0"><div class="text-sm font-bold text-bone">${o.label}</div>${o.hint ? `<div class="set-hint">${o.hint}</div>` : ''}</div>${segHTML(o)}</div>`).join('')}</div></div>` : ''}
            ${!netOn ? `            <div class="room-box space-y-2.5">
              <div class="flex items-center justify-between"><span class="pix text-xs tracking-wider text-muted">ROOM CODE</span><span class="pix text-xs text-emerald">● OPEN</span></div>
              <div class="flex gap-2"><div class="room-code" id="su-code">${esc(code)}</div><button data-copy="code" class="btn-game btn-graphite px-4 text-sm">Copy code</button></div>
              <div class="pix text-xs tracking-wider text-muted pt-1">INVITE LINK</div>
              <div class="flex"><input class="room-link" id="su-link" readonly value="${esc(link)}" aria-label="Invite link"><button data-copy="link" class="btn-game btn-amber px-4 text-sm">Copy link</button></div>
              ${navigator.share ? '<button data-share="1" class="btn-game btn-teal w-full py-2 text-sm">Share invite…</button>' : ''}
              <div class="set-hint">Online play is not connected, so the link opens this game with your settings on your friend's device.</div>
            </div>` : ''}
            <button id="su-go" class="btn-game btn-${m.btn || 'amber'} w-full py-3 text-base">${!netOn || sel.net === 'here' ? 'Start game' : sel.net === 'quick' ? 'Find a game' : preset && !preset.host ? 'Join room' : 'Create room'}</button>
          </div></div>`;
        body.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { const k = b.dataset.k; const o = opts.find((x) => x.key === k); const raw = o.choices.find((c) => String(c[0]) === b.dataset.v)[0]; sel[k] = raw; SFX.play('click'); draw(); }; });
        const cc = body.querySelector('[data-copy="code"]'); if (cc) cc.onclick = (e) => copyText(code, e.currentTarget);
        const cl = body.querySelector('[data-copy="link"]'); if (cl) cl.onclick = (e) => copyText(link, e.currentTarget);
        const sh = body.querySelector('[data-share]'); if (sh) sh.onclick = () => navigator.share({ title: `GameHub · ${m.name}`, text: `Play ${m.name} with me on GameHub! Room ${code}`, url: link }).catch(() => {});
        const li = body.querySelector('#su-link'); if (li) li.onfocus = () => li.select();
        const bk = body.querySelector('#su-back'); if (bk) bk.onclick = () => { SFX.play('click'); pickMode(); };
        body.querySelector('#su-go').onclick = () => { setupSave(m.id, sel); if (m.id === activeGame) { GT.started = true; GT.over = false; } const go = Object.assign({}, sel, { room: code }); if (netOn && sel.net && sel.net !== 'here') return npLobby(body, m, go); const rl = window.RANDOM_LOCAL && RANDOM_LOCAL(), ss = go.session || (rl && go.rnd ? rl.s : null);
          settingsPop(m, go, () => { if (m.id === activeGame) onStart(go); }, ss ? { head: `GAME ${ss.k} OF ${ss.n} · UP NEXT`, tag: '🎲 RANDOM', sub: 'Picked at random. Here is how this game is set up:' } : go.rnd ? { tag: '🎲 RANDOM' } : {}); };
      };
      // the room settings: everything a private room can change while people wait (not the computer level or
      // table size: the room has its own controls for those)
      m._roomOpts = opts.filter((o) => o.key !== 'net' && !o.local && o.key !== lvKey && o.key !== sizeKey);
      const goRoom = (net) => { sel.net = net; setupSave(m.id, sel); if (m.id === activeGame) { GT.started = true; GT.over = false; } npLobby(body, m, Object.assign({}, sel, { net, room: code })); };
      // step 1 (Inna, Nov 2026): choose Solo / Online match / Private room. Online goes straight to matchmaking and
      // Private room straight into your new room, where the settings, chat and invite link are.
      function pickMode() {
        sel.net = undefined;
        const modes = (solo ? [['here', 'Solo', 'Just you. Pick your settings and play.', 'emerald']] : [])
          .concat([['quick', 'Online match', m.online.seats({}) === 2 ? 'Get paired with a real player.' : 'Join a table with real players.', 'teal'],
            ['room', 'Private room', `Your own room: invite friends with a link${m.online.bots === false ? '' : ', add computer players'}, choose the settings together and chat.`, 'amber']]);
        body.innerHTML = `<div class="win max-w-xl mx-auto overflow-hidden">
          <div class="winbar ${m.tone || 'amber'}"><span>${m.name.toUpperCase()}</span><span class="spr w-5 h-5">${GICONS[m.icon]}</span></div>
          <div class="p-6 space-y-5">
            <div class="flex items-center gap-4"><span class="gart" style="--c:${m.color}"><span style="display:contents">${GICONS[m.icon]}</span></span>
              <p class="text-sm text-muted leading-relaxed">${blurb || m.blurb || ''}</p></div>
            <div class="pix text-xs tracking-wider text-muted">HOW DO YOU WANT TO PLAY?</div>
            <div class="su-modes">${modes.map(([v, t, d, c]) => `<button class="su-mode" data-mode="${v}" style="--c:${({ emerald: '#34D399', teal: '#2DD4BF', amber: '#F5B041' })[c]}"><span class="su-mode-t">${t}</span><span class="su-mode-d">${d}</span><span class="su-mode-go">▶</span></button>`).join('')}</div>
            <button class="btn-game btn-graphite w-full py-2.5 text-sm" onclick="openGuide('${m.id}')">? How to play ${esc(m.name)}</button>
          </div></div>`;
        body.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { SFX.play('click'); const v = b.dataset.mode; if (v === 'here') { sel.net = 'here'; draw(); } else goRoom(v); }; });
      }
      if (!netOn) return draw();
      if (preset && (preset.sel.net === 'room' || preset.sel.net === 'quick')) return goRoom(preset.sel.net);
      if (preset && preset.sel.net === 'here') { sel.net = 'here'; return draw(); }   // e.g. a Random Game session against computer players
      pickMode();
    }

    // the older games (Sea Battle, Four-in-a-Row, Daily Word) get the same setup screen, in a pop-up
    const BASE_SETUP = {
      naval: {
        m: { id: 'naval', name: 'Sea Battle', icon: 'naval', color: '#2DD4BF', tone: 'teal', btn: 'teal', blurb: 'Hide your fleet, then take turns firing at the enemy grid. Sink all five ships to win.' },
        opts: [
          { key: 'where', label: 'PLAY', def: 'here', when: () => typeof NET !== 'undefined' && NET.on, choices: [['here', 'vs the Computer'], ['online', 'Online · vs a person']], hint: 'Online opens Sea Battle Online: quick match (ranked) or a private room.' },
          { key: 'ai', label: 'ENEMY ADMIRAL', def: 'smart', when: (s) => s.where !== 'online', choices: [['easy', 'Rookie'], ['smart', 'Smart']] },
          { key: 'clock', label: 'SHOT TIMER', def: 20, choices: [[15, '15 s'], [20, '20 s'], [30, '30 s']] },
          { key: 'touch', label: 'Ships may touch', toggle: true, def: 1, hint: 'Off: every ship needs open water all around it, corners too.', choices: [[1, 'Yes'], [0, 'No']] },
        ],
        go: (s) => { if (s.where === 'online' && typeof NET !== 'undefined' && NET.on) return openGame('navalnet'); NG_TOUCH = s.touch === undefined ? true : !!+s.touch; NG_TURN_SECS = +s.clock; launchNavalGrid(s.ai === 'easy' ? 'Rookie_AI' : 'Admiral_AI', s.ai === 'easy' ? 1050 : 1250, 'RANKED'); ng.aiLevel = s.ai; },
      },
      daily: {
        m: { id: 'daily', name: 'Daily Word', icon: 'daily', color: '#34D399', tone: 'emerald', btn: 'emerald', blurb: 'Guess the five-letter word in six tries. Green is the right spot, yellow is in the word.' },
        opts: [
          { key: 'puzzle', label: 'PUZZLE', def: 'today', choices: [['today', "Today's word"], ['practice', 'Practice word'], ['duel', 'Word Duel']], hint: 'Word Duel: race a friend (or the computer) to the same secret word. It can be played online.' },
          { key: 'hard', label: 'Hard mode', toggle: true, def: 0, hint: 'Letters you have found must be used in every next guess.', choices: [[0, 'Off'], [1, 'On']] },
        ],
        go: (s) => { if (s.puzzle === 'duel') return openGame('wordduel'); openDailyWord(s.puzzle === 'practice'); dw.hard = !!+s.hard; },
      },
    };
    function openSetup(key) {
      // Sea Battle online = one setup screen (Online / Private room, the computer is added in the room)
      if (key === 'naval' && typeof NET !== 'undefined' && NET.on && GAME_MODS.navalnet) return openGame('navalnet');
      if (GAME_MODS[key]) return openGame(key);
      const b = BASE_SETUP[key]; if (!b) return;
      let el = document.getElementById('bs-modal');
      if (!el) { el = document.createElement('div'); el.id = 'bs-modal'; el.className = 'hidden fixed inset-0 z-50 bg-black/80 overflow-y-auto p-4'; document.body.appendChild(el); el.onclick = (e) => { if (e.target === el) el.classList.add('hidden'); }; }
      el.innerHTML = `<div class="max-w-xl mx-auto my-4 sm:my-10"><div class="flex justify-end mb-2"><button class="btn-game btn-graphite py-1 px-3 text-sm" id="bs-close">✕ Close</button></div><div id="bs-body"></div></div>`;
      el.classList.remove('hidden');
      el.querySelector('#bs-close').onclick = () => el.classList.add('hidden');
      setupScreen(el.querySelector('#bs-body'), b.m, b.opts, (sel) => { el.classList.add('hidden'); b.go(sel); });
    }
    // Opening an invite link puts you straight into the host's room. Online, the page may still be connecting when
    // the link is read, so it waits for the connection first, then looks the room up (the room says which game it is).
    // With no online service, it opens that game's setup screen with the host's settings (each person plays their own copy).
    function handleJoinLink() {
      const h = location.hash || '', pm = /^\/r\/([A-Za-z0-9]{3,8})\/?$/.exec(location.pathname || '');
      if (!h.startsWith('#join=') && !pm) return;
      const q = new URLSearchParams(pm ? '' : h.slice(1)); const code = (pm ? pm[1] : q.get('join') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), g = q.get('g');
      let sel = {}; try { sel = JSON.parse(q.get('s') || '{}') || {}; } catch (e) {}
      try { history.replaceState(null, '', pm ? '/' : location.href.split('#')[0]); } catch (e) {}
      if (!code) return;
      const go = (fn) => {
        if (gameInProgress()) { askConfirm({ title: 'JOIN ANOTHER ROOM?', sub: `You were invited to room ${code}. Leaving will end the game you are playing.`, yes: 'Join room', no: 'Stay here' }).then((ok) => { if (ok) { navigateTo('play', true); fn(); } }); return; }
        fn();
      };
      // no online play (none set up, or it could not connect): same game + the host's settings on this device
      const local = (why) => {
        if (!g || !(GAME_MODS[g] || BASE_SETUP[g])) { if (why) showToast(why, 'error'); return; }
        const id = g === 'navalnet' ? 'naval' : g;
        go(() => { SETUP_PRESET = { id, sel, code }; openSetup(id); showToast(why || `Room ${code}: same game and settings as your friend.`, why ? 'error' : 'success'); });
      };
      const viaNet = typeof NET !== 'undefined' && NET.mode && NET.mode !== 'off';
      if (!viaNet) return local();
      if (typeof NP !== 'undefined') NP.joining = code;
      const join = () => {
        // the link of a table you were playing at (e.g. after a lost connection): straight back to your seat
        const sv = typeof npSaved === 'function' ? npSaved() : null;
        if (sv && sv.code === code) { const el = document.getElementById('np-rj'); if (el) el.remove(); return go(() => npRejoin(sv)); }
        return joinRoomByLink();
      };
      const joinRoomByLink = () => NET.getRoom(code).then((r) => {
        if (!r || r.status === 'done') return showToast(`Room ${code} isn't open right now. Your friend may not have pressed Start yet, or the game has ended. Ask them to check and send the link again.`, 'error');
        if (!GAME_MODS[r.game]) return showToast('That game is not online yet.', 'error');
        go(() => { netJoin(code, r.game, 'room'); showToast(`Joining room ${code}...`, 'success'); });
      }).catch(() => showToast('Could not reach the online service. Check your connection and open the link again.', 'error'));
      if (NET.on) return join();
      if (NET.failed) return local("Couldn't connect to play online, so you can play the same game on this device. Check your connection and open the link again to join your friend.");
      showToast(`Connecting to room ${code}...`);
      let done = false;
      const fin = (ok) => { if (done) return; done = true; document.removeEventListener('ps-online', onUp); document.removeEventListener('ps-offline', onDown);
        if (ok || NET.on) join(); else local("Couldn't connect to play online, so you can play the same game on this device. Check your connection and open the link again to join your friend."); };
      const onUp = () => fin(true), onDown = () => fin(false);
      document.addEventListener('ps-online', onUp); document.addEventListener('ps-offline', onDown);
      setTimeout(() => fin(false), 20000);
    }

    // ---------- "Leave this game?" — stops a misclick from throwing a game away ----------
    function askConfirm(o) {
      return new Promise((res) => {
        let el = document.getElementById('cf-modal');
        if (!el) { el = document.createElement('div'); el.id = 'cf-modal'; el.className = 'hidden fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4'; document.body.appendChild(el); }
        el.innerHTML = `<div class="win w-full max-w-sm overflow-hidden" role="alertdialog" aria-modal="true" aria-labelledby="cf-t"><div class="winbar coral"><span id="cf-t">${esc(o.title || 'ARE YOU SURE?')}</span></div>
          <div class="p-5 space-y-4"><p class="text-sm text-bone leading-relaxed">${esc(o.sub || '')}</p>
          <div class="grid grid-cols-2 gap-3"><button id="cf-no" class="btn-game btn-graphite py-2.5 text-sm">${esc(o.no || 'Stay')}</button><button id="cf-yes" class="btn-game btn-coral py-2.5 text-sm">${esc(o.yes || 'Leave')}</button></div></div></div>`;
        el.classList.remove('hidden');
        const fin = (v) => { el.classList.add('hidden'); document.removeEventListener('keydown', key, true); res(v); };
        const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(false); } };
        document.addEventListener('keydown', key, true);
        el.querySelector('#cf-no').onclick = () => fin(false);
        el.querySelector('#cf-yes').onclick = () => fin(true);
        el.onclick = (e) => { if (e.target === el) fin(false); };
        el.querySelector('#cf-no').focus();
      });
    }
    // is a game in progress on the current screen?
    function gameInProgress() {
      try {
        if (activeView === 'game') return !!(activeGame && GT.started && !GT.over && !document.querySelector('#game-root #su-go'));
        if (activeView === 'naval') return !!(ng && ng.phase === 'battle');
        if (activeView === 'connect4') return !!(c4 && !c4.over && c4.board && c4.board.some((r) => r.some((v) => v)));
        if (activeView === 'daily') return !!(dw && dw.status === 'playing' && (dw.guesses.length || dw.current));
      } catch (e) {}
      return false;
    }
    window.addEventListener('hashchange', () => handleJoinLink()); // an invite link opened in a tab that already has the hub
    window.addEventListener('beforeunload', (e) => { if (gameInProgress()) { e.preventDefault(); e.returnValue = ''; } });

    /* ---------- a turn clock: number + bar ---------- */
    /* ---------- turn timer for games that had none (Inna, Nov 2026: "turn timer for all games") ----------
       turnClock(key, secs, onOut): starts a countdown for YOUR turn (a small clock chip at the top of the game, and the
       outline of your name tag where the game has one). The same key does not restart it (redraws are fine); a new key
       (the next turn) does; key null or secs 0 stops it. When it runs out, onOut makes a sensible move for you. */
    const TT = { clock: null, key: null };
    function turnClock(key, secs, onOut) {
      if (!key || !secs) { if (TT.clock) TT.clock.stop(); TT.key = null; const h = document.getElementById('tt-host'); if (h) h.classList.remove('on'); return; }
      if (key === TT.key) return;
      let h = document.getElementById('tt-host');
      if (!h || !TT.clock) { if (!h) { h = document.createElement('div'); h.id = 'tt-host'; document.body.appendChild(h); } TT.clock = makeClock(h); }
      TT.key = key; h.classList.add('on');
      TT.clock.start(secs, 'Your turn', () => { TT.key = null; h.classList.remove('on'); showToast("Time's up! A move was made for you.", 'error'); try { onOut && onOut(); } catch (e) {} }, 5);
    }
    window.turnClock = turnClock;
    // the turn timer choice those games add to their settings
    const turnOpt = (def, choices) => ({ key: 'turnT', label: 'TURN TIMER', def, choices: (choices || [15, 30, 60]).map((v) => [v, v + ' sec']).concat([[0, 'Off']]), hint: 'Time for each move. When it runs out, a move is made for you.' });
    window.turnOpt = turnOpt;
    function makeClock(host, mod) {
      host.innerHTML = `<div class="flex items-center gap-3"><div class="timer-box shrink-0 clk-box"><div class="lab clk-lab">Your time</div><div class="val clk-val">0:00</div></div><div class="timer-bar flex-1 clk-wrap"><span class="clk-bar"></span></div></div>`;
      const q = (s) => host.querySelector(s);
      let t = null;
      const look = (txt, pc, low) => { q('.clk-val').textContent = txt; q('.clk-bar').style.width = pc + '%'; q('.clk-box').classList.toggle('low', low); q('.clk-wrap').classList.toggle('low', low); };
      // the turn clock also runs round the outline of the player's name tag whose turn it is (Inna, Nov 2026): the
      // time left goes into --turn-left on the page, so a tag that is redrawn mid-turn picks it up straight away
      const ring = (frac, low) => { const r = document.documentElement; r.style.setProperty('--turn-left', frac.toFixed(3)); document.body.classList.add('clk-on'); document.body.classList.toggle('clk-low', !!low); };
      const ringOff = () => { document.body.classList.remove('clk-on', 'clk-low'); };
      const api = {
        stop() { if (t) gClearInt(t.id); t = null; ringOff(); if (window.smTurnRing) smTurnRing(null); },
        idle(label, txt) { api.stop(); q('.clk-lab').textContent = label; look(txt || '...', 0, false); },
        start(sec, label, onOut, lowAt = 5) {
          api.stop();
          q('.clk-lab').textContent = label || 'Your time';
          const total = sec * 1000, end = Date.now() + total;
          t = { id: null, last: 99 };
          const tick = () => {
            const left = Math.max(0, end - Date.now()), s = Math.ceil(left / 1000), low = s <= lowAt;
            if (low && s > 0 && s !== t.last) SFX.play('tick');
            t.last = s;
            look(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, (left / total) * 100, low);
            ring(left / total, low);
            if (left <= 0) { api.stop(); onOut && onOut(); }
          };
          t.id = gInterval(tick, 200);
          tick();
          if (window.smTurnRing) smTurnRing(end, total);   // smooth ring between the ticks (zz_smooth.js)
        },
      };
      return api;
    }

    /* ---------- stats + result reporting ---------- */
    function gstat(id) {
      if (!profile.stats[id]) profile.stats[id] = { played: 0, wins: 0, losses: 0, draws: 0 };
      return profile.stats[id];
    }
    // result: 'win' | 'loss' | 'draw' | 'done'. Updates counters, Elo, XP and the match log, then saves.
    function reportGame(id, result, o = {}) {
      const g = gstat(id);
      g.played++;
      if (result === 'win') { g.wins++; profile.wins++; } else if (result === 'loss') { g.losses++; profile.losses++; } else if (result === 'draw') g.draws++;
      const elo = o.elo || 0;
      profile.elo = Math.max(800, profile.elo + elo);
      recordMatch(id, result, elo, { label: o.label || '', place: o.place, n: o.n, solo: o.solo });
      if (o.xp) awardXP(o.xp); else saveProfileToStorage();
    }

    // a short burst of square pixel confetti when you win (Inna, Nov 2026)
    function celebrate() {
      if (window.LOOKS && LOOKS.myWin()) return;   // a win effect from the shop / rewards replaces the confetti
      if (navigator.webdriver || motionOff()) return;
      const cols = ['#F5B041', '#2DD4BF', '#FB7185', '#34D399', '#F7F4EC', '#7CC4F0'];
      const box = document.createElement('div'); box.className = 'g-confetti'; document.body.appendChild(box);
      for (let k = 0; k < 70; k++) {
        const c = document.createElement('i'), x = Math.random() * 100, d = 1.4 + Math.random() * 1.1, sz = 6 + Math.floor(Math.random() * 3) * 3;
        c.style.cssText = `left:${x}vw;width:${sz}px;height:${sz}px;background:${cols[k % cols.length]};animation-duration:${d}s;animation-delay:${Math.random() * 0.35}s;--dx:${(Math.random() - 0.5) * 160}px;--r:${(Math.random() - 0.5) * 720}deg`;
        box.appendChild(c);
      }
      setTimeout(() => box.remove(), 3000);
    }
    window.celebrate = celebrate;
    /* ---------- fun moments (Inna, Nov 2026): a burst on screen + a badge that stays on the player's name tag for the
       rest of the game (+2 points when it is you). funMoment(seatId, {icon, label, burst, sub, key, fire, mine}).
       Each screen sees the same game, so each screen spots the same moments itself: nothing is sent online. ---------- */
    const FUN = { badges: {}, obs: null, t: null };
    function funPaint() {
      Object.entries(FUN.badges).forEach(([sid, list]) => {
        const el = document.getElementById(sid); if (!el) return;
        const tag = el.querySelector('.tg-tag, .pl-tag') || el;
        // only a badge that was just earned pops in; one put back after a redraw appears as it was (Dec 2026, Inna:
        // "these flash constantly when a move is made"), and the bobbing keeps its rhythm instead of restarting
        const html = list.map((b) => `<span class="fx-mini${b.shown ? '' : ' fx-new'}">${b.icon} ${esc(b.label)}</span>`).join('');
        list.forEach((b) => { b.shown = true; });
        let box = tag.querySelector(':scope > .fx-minis');
        if (!box) { box = document.createElement('span'); box.className = 'fx-minis'; box.style.animationDelay = -(performance.now() % 1600) + 'ms'; tag.appendChild(box); if (getComputedStyle(tag).position === 'static') tag.style.position = 'relative'; }
        if (box.innerHTML.replace(/ fx-new/g, '') !== html.replace(/ fx-new/g, '')) box.innerHTML = html;
        tag.classList.toggle('fx-fire', list.some((b) => b.fire));
        if (list.some((b) => b.fire) && !tag.querySelector(':scope > .fx-flames')) tag.insertAdjacentHTML('beforeend', `<span class="fx-flames">${FX_FLAME}${FX_FLAME}${FX_FLAME}</span>`);
      });
    }
    const FX_FLAME = '<svg viewBox="0 0 8 11" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="0" width="2" height="2" fill="#FDE68A"/><rect x="2" y="2" width="4" height="3" fill="#FB923C"/><rect x="1" y="4" width="6" height="5" fill="#F97316"/><rect x="3" y="5" width="2" height="4" fill="#FDE68A"/><rect x="0" y="7" width="8" height="4" fill="#EA580C"/><rect x="2" y="8" width="4" height="3" fill="#FB923C"/></svg>';
    function funMoment(seatId, o) {
      if (typeof NP !== 'undefined' && NP.catchup) return;   // replaying after a rejoin: no fireworks
      const list = FUN.badges[seatId] || (FUN.badges[seatId] = []);
      const k = o.key || o.label, old = list.findIndex((b) => b.key === k);
      const b = { key: k, icon: o.icon, label: o.label, fire: !!o.fire };
      if (old >= 0) list[old] = b; else list.push(b);
      if (list.length > 2) list.shift();
      if (o.burst) {
        document.querySelectorAll('.fx-burst').forEach((e) => e.remove());
        const d = document.createElement('div'); d.className = 'fx-burst';
        d.innerHTML = `<b>${esc(o.burst)}</b>${o.sub ? `<span>${esc(o.sub)}</span>` : ''}`;
        document.body.appendChild(d); setTimeout(() => d.remove(), 2600);
        SFX.play(o.mine ? 'win' : 'coin');
      }
      if (o.mine && typeof pointsBonus === 'function') pointsBonus();
      funPaint();
      if (!FUN.obs) { const root = document.getElementById('game-root'); if (root) { FUN.obs = new MutationObserver(() => { clearTimeout(FUN.t); FUN.t = setTimeout(funPaint, 30); }); FUN.obs.observe(root, { childList: true, subtree: true }); } }
    }
    function funReset() { FUN.badges = {}; document.querySelectorAll('.fx-burst').forEach((e) => e.remove()); }
    window.funMoment = funMoment; window.funReset = funReset;

    /* ---------- "how this game is set up" pop-up before every game starts (Inna, Nov 2026: so nobody is confused,
       especially in Random Game). Lists the game's settings with the chosen value. On this device it can be skipped
       ("Start now"); at an online table every screen counts down the same few seconds, then the game begins. ---------- */
    function settingsList(m, sel, extra) {
      const opts = (m._opts || []).filter((o) => o.key !== 'net' && sel[o.key] !== undefined && (!o.when || o.when(sel)));
      const ico = (l) => (/time|timer|clock/i.test(l) ? '⏱' : /round|length|match|game|target|play to|first to/i.test(l) ? '🏁' : /player|seat|table/i.test(l) ? '👥' : /computer|level|admiral|bot/i.test(l) ? '🤖' : /chip|cash|money|bank|blind/i.test(l) ? '💰' : /word|lang/i.test(l) ? '🔤' : '⚙');
      const rows = opts.map((o) => { const c = (o.choices || []).find((x) => String(x[0]) === String(sel[o.key])); const lab = o.toggle ? o.label : String(o.label).toLowerCase().replace(/^./, (x) => x.toUpperCase());
        return [ico(o.label), lab, c ? c[1] : String(sel[o.key])]; });
      return rows.concat(extra || []);
    }
    function settingsPop(m, sel, done, o = {}) {
      GT.setView = { id: m.id, m, sel, extra: o.extra };                         // kept, so ⚙ Settings can show it during the game
      if (navigator.webdriver && !window.__showSettingsPop) { done(); return; }    // automated tests skip it
      const rows = settingsList(m, sel, o.extra);
      if (!rows.length && !o.head) { done(); return; }
      document.querySelectorAll('.set-pop').forEach((e) => e.remove());
      const el = document.createElement('div'); el.className = 'set-pop';
      const secs = o.secs || 6; let left = secs, fired = false;
      el.innerHTML = `<div class="win set-pop-win"><div class="winbar amber"><span>${esc(o.head || 'GAME SETTINGS')}</span><span class="pix">${esc(o.tag || '')}</span></div>
        <div class="p-4 sm:p-5"><div class="flex items-center gap-4"><span class="gart" style="--c:${m.color || '#F5B041'}">${GICONS[m.icon] || ''}</span>
          <div class="min-w-0"><div class="text-2xl font-extrabold text-bone">${esc(m.name)}</div><div class="text-sm text-muted">${esc(o.sub || 'Here is how this game is set up:')}</div></div></div>
          <div class="set-rows">${rows.map(([i, l, v]) => `<div class="set-row"><span class="i">${i}</span><span class="l">${esc(l)}</span><span class="v">${esc(v)}</span></div>`).join('')}</div>
          <div class="flex justify-between text-sm text-muted"><span>Starting in <b class="text-bone" data-left>${left}</b></span><span>${o.online ? 'Everyone sees this' : ''}</span></div><div class="set-bar"><i style="animation-duration:${secs}s"></i></div>
          <div class="grid grid-cols-2 gap-3 mt-4"><button class="btn-game btn-graphite py-3 text-sm" data-guide>? How to play</button><button class="btn-game btn-amber py-3 text-sm" data-ok>${o.online ? 'Got it ✓' : 'Start now ▶'}</button></div></div></div>`;
      document.body.appendChild(el);
      const fin = () => { if (fired) return; fired = true; clearInterval(t); el.remove(); done(); };
      const t = setInterval(() => { left--; const b = el.querySelector('[data-left]'); if (b) b.textContent = Math.max(0, left); if (left <= 0) fin(); }, 1000);
      el.querySelector('[data-guide]').onclick = () => { if (typeof openGuide === 'function') openGuide(m.id === 'navalnet' ? 'naval' : m.id); };
      // online the game starts for everyone at the same moment, so "Got it" only closes the box
      el.querySelector('[data-ok]').onclick = () => { SFX.play('click'); if (o.online) el.classList.add('closed'); else fin(); };
    }
    window.settingsPop = settingsPop; window.settingsList = settingsList;
    // ⚙ Settings in the game's top bar (Inna, Nov 2026: "see the game settings while playing, in case you forgot"):
    // the same list as the box before the game, with no countdown
    function showGameSettings() {
      const v = GT.setView, m = v && (v.id === activeGame || (v.m && v.m.id === activeGame)) ? v.m : null;
      const rows = m ? settingsList(m, v.sel, v.extra) : [];
      if (!m || !rows.length) { showToast('This game has no settings to show.', 'info'); return; }
      document.querySelectorAll('.set-pop').forEach((e) => e.remove());
      const el = document.createElement('div'); el.className = 'set-pop set-pop-view';
      el.innerHTML = `<div class="win set-pop-win"><div class="winbar amber"><span>GAME SETTINGS</span><button class="pix text-sm" data-x aria-label="Close">✕</button></div>
        <div class="p-4 sm:p-5"><div class="flex items-center gap-4"><span class="gart" style="--c:${m.color || '#F5B041'}">${GICONS[m.icon] || ''}</span>
          <div class="min-w-0"><div class="text-2xl font-extrabold text-bone">${esc(m.name)}</div><div class="text-sm text-muted">This game is being played with these settings:</div></div></div>
          <div class="set-rows">${rows.map(([i, l, val]) => `<div class="set-row"><span class="i">${i}</span><span class="l">${esc(l)}</span><span class="v">${esc(val)}</span></div>`).join('')}</div>
          <div class="grid grid-cols-2 gap-3 mt-4"><button class="btn-game btn-graphite py-3 text-sm" data-guide>? How to play</button><button class="btn-game btn-amber py-3 text-sm" data-x>Back to the game</button></div></div></div>`;
      document.body.appendChild(el);
      const close = () => el.remove();
      el.querySelectorAll('[data-x]').forEach((b) => { b.onclick = close; });
      el.addEventListener('click', (e) => { if (e.target === el) close(); });
      el.querySelector('[data-guide]').onclick = () => { close(); if (typeof openGuide === 'function') openGuide(m.id === 'navalnet' ? 'naval' : m.id); };
    }
    window.showGameSettings = showGameSettings;

    function gameResult(o) {
      GT.over = true;
      try { if (typeof NP !== 'undefined' && NP.S && NP.S.online) localStorage.removeItem('ps_np_cur:' + (NET.me && NET.me.id)); } catch (e) {}   // nothing to rejoin
      if (o && (o.tone || 'amber') === 'amber' && /win|won|victory|tycoon|champion|first|last cat|best/i.test(o.title || '') && !/lose|lost|gave up/i.test(o.title || '')) setTimeout(celebrate, 250);
      let el = document.getElementById('g-modal');
      if (!el) { el = document.createElement('div'); el.id = 'g-modal'; el.className = 'hidden fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4'; document.body.appendChild(el); }
      const tone = o.tone || 'amber';
      const toneCls = { amber: 'bg-amber', teal: 'bg-teal', coral: 'bg-coral', emerald: 'bg-emerald' }[tone] || 'bg-amber';
      const btnCls = { amber: 'btn-amber', teal: 'btn-teal', coral: 'btn-coral', emerald: 'btn-emerald' }[tone] || 'btn-amber';
      // Elo is gone (Inna, Nov 2026): rating rows are dropped and the points this game earned are shown instead
      o.rows = (o.rows || []).filter((r) => r && !/elo|rating/i.test(String(r[0])));
      // (never cut rows off: some results are a ranking of every player; there the points go at the end)
      { const pr = pointsRow(); if (pr && !o.rows.some((r) => /points/i.test(r[0]))) { if (o.rows.length >= 3) o.rows.push(pr); else o.rows.splice(Math.min(1, o.rows.length), 0, pr); } }
      const rows = (o.rows || []).map((r) => `<div class="stat"><div class="lab">${r[0]}</div><div class="val ${r[2] || 'text-bone'}">${r[1]}</div></div>`).join('');
      el.innerHTML = `<div class="panel w-full max-w-sm p-6 pt-9 text-center space-y-5 relative">
        <div class="icon-tile absolute -top-9 left-1/2 -translate-x-1/2 w-[72px] h-[72px] ${toneCls}"><span class="spr w-11 h-11">${SPRITES[o.sprite || 'trophy']}</span></div>
        <div class="space-y-1 pt-3"><h3 class="text-3xl font-extrabold text-bone">${o.title}</h3><p class="text-sm text-muted">${o.sub || ''}</p></div>
        ${rows ? `<div class="grid gap-2.5" style="grid-template-columns:repeat(${Math.min(3, o.rows.length)},minmax(0,1fr))">${rows}</div>` : ''}
        <div class="grid grid-cols-2 gap-3 pt-1"><button id="g-modal-lobby" class="btn-game btn-graphite py-3 text-sm">Back to Lobby</button><button id="g-modal-again" class="btn-game ${btnCls} py-3 text-sm">${o.againLabel || 'Play Again'}</button></div><div id="g-modal-rm"></div></div>`;
      el.classList.remove('hidden');
      const again0 = el.querySelector('#g-modal-again'); if (again0) again0.style.display = '';
      if (!(window.randomLocalSlot && !(typeof NP !== 'undefined' && NP.S && NP.S.online) && randomLocalSlot(el.querySelector('#g-modal-rm'))) && typeof npRematchSlot === 'function') npRematchSlot(el.querySelector('#g-modal-rm'));
      el.querySelector('#g-modal-lobby').onclick = () => { el.classList.add('hidden'); navigateTo('play'); };
      el.querySelector('#g-modal-again').onclick = () => { el.classList.add('hidden'); o.again && o.again(); };
    }

    /* ---------- extra sounds (all made with the same synth, no files) ---------- */
    (function addSounds() {
      const t = SFX.tone, n = SFX.noise;
      SFX.def('move', () => { t({ type: 'triangle', f1: 210, f2: 120, d: 0.07, v: 0.5 }); n({ type: 'bandpass', f1: 900, q: 2, d: 0.03, v: 0.35 }); });
      SFX.def('capture', () => { t({ type: 'triangle', f1: 180, f2: 80, d: 0.12, v: 0.7 }); n({ type: 'bandpass', f1: 1400, q: 1.5, d: 0.06, v: 0.6 }); });
      SFX.def('check', () => { t({ f1: 880, d: 0.09, v: 0.22 }); t({ f1: 1175, t: 0.1, d: 0.14, v: 0.22 }); });
      SFX.def('card', () => { n({ type: 'bandpass', f1: 2400, f2: 900, q: 1.2, d: 0.07, v: 0.5 }); });
      SFX.def('deal', () => { n({ type: 'bandpass', f1: 3000, f2: 1200, q: 1, d: 0.05, v: 0.4 }); t({ f1: 420, f2: 300, d: 0.04, v: 0.1 }); });
      SFX.def('chip', () => { for (let i = 0; i < 2; i++) t({ type: 'triangle', f1: 1500 + i * 300, f2: 900, t: i * 0.055, d: 0.04, v: 0.28 }); n({ type: 'highpass', f1: 4000, d: 0.03, v: 0.15 }); });
      SFX.def('dice', () => { for (let i = 0; i < 6; i++) t({ type: 'triangle', f1: 260 + rnd(200), f2: 140, t: i * 0.07 + Math.random() * 0.03, d: 0.05, v: 0.3 }); });
      SFX.def('ball', () => { t({ f1: 1100, f2: 520, d: 0.05, v: 0.45 }); n({ type: 'highpass', f1: 3500, d: 0.02, v: 0.3 }); });
      SFX.def('rail', () => { t({ type: 'triangle', f1: 220, f2: 140, d: 0.06, v: 0.35 }); });
      SFX.def('pocket', () => { t({ f1: 160, f2: 60, d: 0.2, v: 0.7 }); n({ type: 'lowpass', f1: 800, f2: 200, d: 0.18, v: 0.4 }); });
      SFX.def('roll', () => { n({ type: 'lowpass', f1: 420, f2: 300, a: 0.05, d: 0.9, v: 0.55 }); });
      SFX.def('crash', () => { n({ type: 'highpass', f1: 2500, a: 0.002, d: 0.12, v: 0.7 }); n({ type: 'bandpass', f1: 1800, q: 1.4, d: 0.5, v: 0.5, r: 0.2 }); for (let i = 0; i < 9; i++) t({ type: 'triangle', f1: 600 + rnd(900), f2: 300, t: Math.random() * 0.5, d: 0.05, v: 0.2 }); t({ f1: 110, f2: 45, d: 0.4, v: 0.6 }); });
      SFX.def('pins', () => { for (let i = 0; i < 4; i++) t({ type: 'triangle', f1: 700 + rnd(900), f2: 350, t: Math.random() * 0.3, d: 0.05, v: 0.22 }); n({ type: 'bandpass', f1: 1500, q: 1.5, d: 0.25, v: 0.3 }); });
      SFX.def('strike', () => { SFX.play('crash'); [523, 659, 784, 1047, 1319].forEach((f, i) => t({ type: 'square', f1: f, t: 0.35 + i * 0.07, d: 0.1, v: 0.1 })); });
      SFX.def('meow', () => { t({ type: 'sawtooth', f1: 480, f2: 900, a: 0.03, d: 0.14, v: 0.12 }); t({ type: 'sawtooth', f1: 900, f2: 520, t: 0.17, a: 0.02, d: 0.2, v: 0.12 }); });
      SFX.def('nope', () => { t({ type: 'square', f1: 240, f2: 120, d: 0.2, v: 0.2 }); });
      SFX.def('draw', () => { n({ type: 'bandpass', f1: 2000, q: 2, d: 0.04, v: 0.25 }); });
      SFX.def('reveal', () => { [392, 523, 659].forEach((f, i) => t({ type: 'triangle', f1: f, t: i * 0.09, d: 0.12, v: 0.22 })); });
      SFX.def('vote', () => { t({ type: 'triangle', f1: 300, f2: 450, d: 0.08, v: 0.35 }); });
      SFX.def('coin', () => { t({ type: 'square', f1: 988, d: 0.07, v: 0.12 }); t({ type: 'square', f1: 1319, t: 0.08, d: 0.2, v: 0.12 }); });
      SFX.def('word', () => { [660, 880].forEach((f, i) => t({ type: 'triangle', f1: f, t: i * 0.07, d: 0.11, v: 0.25 })); });
      SFX.def('wrong', () => { t({ type: 'square', f1: 200, f2: 130, d: 0.14, v: 0.14 }); });
    })();
    /* ---------- REAL recorded sounds (Nov 2026, Inna: "real pool, bowling and card sounds") ----------
       Kenney's free CC0 Casino Audio + Impact Sounds (src/sfx, built into the page as window.SFX_FILES). Each sound has a
       few recordings; one is picked at random and its pitch nudged a little, so a hundred cards never sound the same.
       They are decoded the first time sound is unlocked (first tap); until then, or if decoding fails, the old synth
       sound plays. realSnd(name, volume, pitch) returns true when a recording played. */
    const REALSND = { bufs: {}, busy: false, failed: false };
    function realLoad() {
      const ctx = SFX._ctx && SFX._ctx(); if (!ctx || REALSND.busy || REALSND.failed || !window.SFX_FILES) return;
      REALSND.busy = true;
      Object.entries(window.SFX_FILES).forEach(([name, list]) => {
        list.forEach((b64) => {
          try {
            const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
            const done = (buf) => { (REALSND.bufs[name] = REALSND.bufs[name] || []).push(buf); };
            const p = ctx.decodeAudioData(u8.buffer, done, () => {});
            if (p && p.then) p.then(() => {}, () => {});
          } catch (e) {}
        });
      });
    }
    function realSnd(name, vol = 1, rate = 1, lowpass = 0) {
      if (!SFX.isOn()) return true;
      const ctx = SFX._ctx && SFX._ctx(), list = REALSND.bufs[name];
      if (!ctx || !list || !list.length) { realLoad(); return false; }
      try {
        const src = ctx.createBufferSource(); src.buffer = list[Math.floor(Math.random() * list.length)];
        src.playbackRate.value = rate * (0.95 + Math.random() * 0.1);
        const g = ctx.createGain(); g.gain.value = Math.max(0, Math.min(1.6, vol));
        // lowpass: a gentle hit sounds duller as well as quieter (pool), like on a real table
        if (lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass; f.Q.value = 0.5; src.connect(f); f.connect(g); } else src.connect(g);
        g.connect(SFX._master()); src.start();
        return true;
      } catch (e) { return false; }
    }
    window.realSnd = realSnd;
    document.addEventListener('pointerdown', () => setTimeout(realLoad, 60), { once: true, capture: true });
    // the card, chip and dice sounds every game already uses now play the recordings (the synth stays as a backup)
    (function useRealSounds() {
      const REAL = { card: ['card', 0.9], deal: ['deal', 0.9], draw: ['draw', 0.75], chip: ['chip', 0.9], dice: ['dice', 1], shuffle: ['shuffle', 0.9], fan: ['fan', 0.8], move: ['piece', 0.9], capture: ['piece', 1.1] };
      Object.entries(REAL).forEach(([n, [file, vol]]) => {
        const synth = SFX._get && SFX._get(n);
        SFX.def(n, () => { if (!realSnd(file, vol) && synth) synth(); });
      });
      // bowling: pins are layered wooden knocks; a strike is a big crash of them
      const pins0 = SFX._get && SFX._get('pins'), crash0 = SFX._get && SFX._get('crash'), strike0 = SFX._get && SFX._get('strike');
      const clatter = (n, spread, vol) => { let ok = false; for (let i = 0; i < n; i++) setTimeout(() => { ok = realSnd(i % 3 ? 'pin' : 'plank', vol * (0.6 + Math.random() * 0.5), 0.9 + Math.random() * 0.3) || ok; }, Math.random() * spread); return realSnd('pin', vol, 1); };
      SFX.def('pins', () => { if (!clatter(4, 260, 0.8) && pins0) pins0(); });
      SFX.def('crash', () => { if (!clatter(9, 520, 1) && crash0) crash0(); });
      SFX.def('strike', () => { if (clatter(12, 600, 1.1)) { [523, 659, 784, 1047, 1319].forEach((f, i) => SFX.tone({ type: 'square', f1: f, t: 0.45 + i * 0.07, d: 0.1, v: 0.08 })); } else if (strike0) strike0(); });
    })();


    /* ---------- the lobby catalogue (feeds the home shelves, My Profile and the rules page) ---------- */
    const CATALOG = [
      { id: 'naval', name: 'Sea Battle', icon: 'naval', sub: '1v1 · ~5 MIN', open: "openSetup('naval')", live: true, flag: 'HOT' },
      { id: 'daily', name: 'Daily Word', icon: 'daily', sub: 'SOLO · ~3 MIN', open: "openSetup('daily')", live: true, flag: 'NEW', badgeId: 'card-daily-badge' },
      { id: 'dominoes', name: 'Dominoes', icon: 'dominoes', sub: '2–4 PLAYERS', open: "showToast('Dominoes is coming soon!')", live: false },
    ];
    const SHELVES = [
      { title: 'NEW & HOT', color: '#F5B041', ids: ['digdeep', 'casefiles', 'geo', 'bumpoff', 'werewolf', 'caro', 'thirteen', 'trivia', 'funny', 'guild', 'tunnel', 'fibber', 'hedge', 'isles', 'manor', 'dominoes', 'bowling', 'chess', 'poker', 'naval', 'daily'] },
      { title: 'BOARD GAMES', color: '#2DD4BF', ids: ['chess', 'checkers', 'caro', 'tycoon', 'isles', 'manor', 'naval', 'c4', 'dominoes', 'tictactoe', 'hedge', 'guild'] },
      { title: 'CARD GAMES', color: '#FB7185', ids: ['thirteen', 'fibber', 'tunnel', 'guild', 'poker', 'blackjack', 'kittens', 'colorclash'] },
      { title: 'WORD & PUZZLE', color: '#34D399', ids: ['daily', 'digdeep', 'wordduel', 'wordconnect', 'impostor', 'trivia', 'geo', 'casefiles'] },
      { title: 'PARTY GAMES', color: '#F5B041', ids: ['digdeep', 'casefiles', 'geo', 'bumpoff', 'werewolf', 'funny', 'trivia', 'tunnel', 'fibber', 'impostor', 'manor', 'doodle', 'kittens', 'colorclash'] },
      { title: 'SPORTS & ARCADE', color: '#2DD4BF', ids: ['pool', 'bowling', 'bumpoff'] },
    ];

    function registerGame(m) {
      GAME_MODS[m.id] = m;
      if (m.hidden) return;   // reachable from another game's menu only (e.g. Sea Battle Online)
      CATALOG.push({ id: m.id, name: m.name, icon: m.icon, sub: m.sub, open: `openGame('${m.id}')`, live: true, flag: m.flag || 'NEW', mod: m });
      const old = GAMES.findIndex((g) => g.id === m.id);
      if (old >= 0) GAMES.splice(old, 1);
      GAMES.push({
        id: m.id, name: m.name, icon: m.icon, color: m.color, tone: m.tone || 'amber', live: true,
        unit: m.unit || 'MATCHES', play: `openGame('${m.id}')`,
        played: (p) => (p.stats[m.id] && p.stats[m.id].played) || 0,
        details: (p) => {
          const s = p.stats[m.id] || { played: 0, wins: 0, losses: 0, draws: 0 };
          const tiles = m.profileTiles ? m.profileTiles(s) : [['MATCHES', s.played, 'text-bone'], ['WIN RATE', `${pct(s.wins, s.played)}%`, 'text-emerald'], ['WON', s.wins, 'text-teal'], ['LOST', s.losses, 'text-coral']];
          const rows = (m.noScore ? '' : srow('Won – Lost – Draws', `${s.wins} – ${s.losses} – ${s.draws}`)) + (m.extraRows ? m.extraRows(s) : '');
          return { tiles, rows, extra: m.extraHTML ? m.extraHTML(s) : '' };
        },
      });
    }

    /* ---------- "For you" order of the games grid (Dec 7 2026, Inna: "each player has different games positioned") ----------
       Every player gets their own order, worked out on their own device from what they play (nothing is sent anywhere):
         + favourites: games played most in the last 2 weeks (and a little for all-time plays)
         + just played: a game played in the last 3 days sits near the top, to jump back in
         + new on the site: games released in the last 3 weeks, for players who haven't tried them yet (fades over time)
         + your taste: games from the categories you play most (board / card / word / party / sports)
         + a pinch of luck: a shuffle that is different for every player and changes once a week (not on every visit,
           so tiles don't jump around), which also gives a new player a mix nobody else has.
       Random Game stays first. Test hook: window.__gameOrder() returns the scores. */
    const RELEASED = { erasiege: '2026-12-07', digdeep: '2026-12-07', casefiles: '2026-11-28', geo: '2026-11-28', bumpoff: '2026-11-28',
      werewolf: '2026-11-27', caro: '2026-11-27', thirteen: '2026-11-27', trivia: '2026-11-27', funny: '2026-11-27' };
    // well-liked everywhere: a small head start for players with no history yet
    const POPULAR = ['poker', 'colorclash', 'kittens', 'pool', 'chess', 'tycoon', 'werewolf', 'fibber', 'bowling', 'trivia', 'naval', 'doodle'];
    function orderSeed() {
      let v = null;
      try { v = localStorage.getItem('ps_order_seed'); if (!v) { v = String(Math.floor(Math.random() * 1e9)); localStorage.setItem('ps_order_seed', v); } } catch (e) {}
      return v || String((profile && profile.username) || 'guest');
    }
    function hash01(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }
    function gameScores(ids) {
      const now = Date.now(), DAY = 864e5, week = Math.floor(now / (7 * DAY));
      const hist = (profile && profile.history) || [], stats = (profile && profile.stats) || {};
      const gid = (g) => (g === 'navalnet' ? 'naval' : g);
      const recent = {}, last = {};
      hist.forEach((h) => { const g = gid(h.game); if (now - h.at < 14 * DAY) recent[g] = (recent[g] || 0) + 1; last[g] = Math.max(last[g] || 0, h.at); });
      // which categories this player likes (share of their recent plays)
      const catOf = {}; SHELVES.slice(1).forEach((sh) => sh.ids.forEach((id) => { (catOf[id] = catOf[id] || []).push(sh.title); }));
      const catPlays = {}; let tot = 0;
      Object.entries(recent).forEach(([g, n]) => { (catOf[g] || []).forEach((c) => { catPlays[c] = (catPlays[c] || 0) + n; }); tot += n; });
      const seed = orderSeed(), out = {};
      ids.forEach((id) => {
        const all = (stats[id] && stats[id].played) || 0, r = recent[id] || 0;
        let sc = 3 * Math.log1p(r) + 0.8 * Math.log1p(all);                                     // favourites
        if (last[id] && now - last[id] < 3 * DAY) sc += 1.5 * (1 - (now - last[id]) / (3 * DAY)); // just played
        const rel = RELEASED[id] && Date.parse(RELEASED[id] + 'T12:00:00Z');
        if (rel && !all) { const age = (now - rel) / DAY; if (age >= 0 && age < 21) sc += 3.2 * (1 - age / 21); }   // new on the site
        if (tot) sc += 2.5 * Math.max(0, ...(catOf[id] || []).map((c) => (catPlays[c] || 0) / tot));            // your taste
        const pi = POPULAR.indexOf(id); if (pi >= 0) sc += 0.9 * (1 - pi / POPULAR.length);                      // well-liked
        sc += 2.2 * hash01(seed + ':' + id + ':' + week);                                                         // a pinch of luck
        out[id] = Math.round(sc * 100) / 100;
      });
      return out;
    }
    function personalOrder(ids) {
      const sc = gameScores(ids), keep = ids.slice();
      return ids.slice().sort((a, b) => (a === 'random' ? -1 : b === 'random' ? 1 : (sc[b] - sc[a]) || (keep.indexOf(a) - keep.indexOf(b))));
    }
    window.__gameOrder = () => { const ids = CATALOG.map((c) => c.id).filter((id) => id !== 'daily'); const sc = gameScores(ids); return personalOrder(ids).map((id) => [id, sc[id]]); };

    // the home page shows every game once, in one grid, with category buttons above it (Inna, Nov 2026)
    let shelfCat = 'ALL';
    function renderShelves() {
      const host = document.getElementById('shelves');
      if (!host) return;
      const byId = {};
      CATALOG.forEach((c) => { byId[c.id] = c; });
      const hot = new Set(SHELVES[0].ids);
      const cats = [['ALL', null]].concat(SHELVES.slice(1).map((sh) => [sh.title.split(' ')[0].replace('&', '').trim(), sh]));
      const order = []; SHELVES.forEach((sh) => sh.ids.forEach((id) => { if (byId[id] && !order.includes(id)) order.push(id); }));
      CATALOG.forEach((c) => { if (!order.includes(c.id)) order.push(c.id); });
      if (order.includes('random')) { order.splice(order.indexOf('random'), 1); order.unshift('random'); }   // Random Game comes first (Inna)
      const sel = cats.find((c) => c[0] === shelfCat) || cats[0];
      // Daily Word lives in the side menu, not in the games grid (Inna, Nov 2026)
      const noTile = (id) => id !== 'daily';
      const ids = personalOrder((sel[1] ? sel[1].ids.filter((id) => byId[id]) : order).filter(noTile));
      let seenBadge = false;
      host.innerHTML = `<div class="hp-tabs"><span class="hp-all pix">ALL GAMES <span class="text-muted">${order.filter(noTile).length}</span></span>${cats.map(([k]) => `<button data-cat="${k}" class="${k === sel[0] ? 'on' : ''}">${k}</button>`).join('')}</div>
        <div class="hp-grid">${ids.map((id) => {
          const c = byId[id]; let flag = '';
          // calmer grid (Nov 2026): no NEW / SOON labels; only HOT (and Daily Word's own badge) stay
          if (!c.live) flag = '';
          else if (hot.has(id) && (c.flag !== 'NEW' || c.badgeId)) {
            const idAttr = c.badgeId && !seenBadge ? ` id="${c.badgeId}"` : '';
            if (c.badgeId) seenBadge = true;
            if (c.flag) flag = `<span${idAttr} class="flag ${c.flag === 'HOT' ? 'flag-hot' : ''}">${c.flag}</span>`;
          }
          // arcade machine tile (Dec 2026 menu redesign, prototypes/round20/gamehub-simple.html): name on the top sign, icon on the screen
          return `<button class="gtile cab ${c.live ? '' : 'soon'}" onclick="${c.open}">
            <span class="gbx">${flag}<span class="gname block">${c.name}</span><span class="gart">${GICONS[c.icon]}</span><span class="gdeck"></span></span>
            <span class="gsub block">${c.sub}</span></button>`;
        }).join('')}</div>`;
      host.querySelectorAll('[data-cat]').forEach((b) => { b.onclick = () => { shelfCat = b.dataset.cat; renderShelves(); }; });
    }

    function renderExtraRules() {
      const host = document.getElementById('rules-extra');
      if (!host) return;
      const tones = { amber: ['bg-amber', 'text-amber', 'btn-amber'], teal: ['bg-teal', 'text-teal', 'btn-teal'], coral: ['bg-coral', 'text-coral', 'btn-coral'], emerald: ['bg-emerald', 'text-emerald', 'btn-emerald'] };
      host.innerHTML = CATALOG.filter((c) => c.mod && c.mod.rules).map((c) => {
        const m = c.mod, t = tones[m.tone || 'amber'];
        return `<div class="win rule-row">
          <div class="rule-side p-6 flex flex-col justify-between gap-6">
            <div class="space-y-4"><span class="icon-tile w-16 h-16 ${t[0]}"><span class="spr w-10 h-10">${GICONS[m.icon]}</span></span>
              <div><h2 class="text-2xl font-extrabold text-bone leading-tight">${m.name}</h2><p class="pix text-xs ${t[1]} mt-1">${m.rules.tag}</p></div></div>
            <button onclick="openGame('${m.id}')" class="btn-game ${t[2]} w-full py-2.5 text-sm">Play ${m.name}</button>
          </div>
          <div class="p-6 grid grid-cols-1 xl:grid-cols-[1fr_280px] gap-6 items-start">
            <ul class="space-y-4 text-sm text-muted leading-relaxed">${m.rules.steps.map((s, i) => `<li class="step"><span class="step-n">${i + 1}</span><span>${s}</span></li>`).join('')}</ul>
            <div class="tip text-xs text-muted"><span class="tip-tag ${t[0]}">TIP</span>${m.rules.tip}</div>
          </div></div>`;
      }).join('');
    }

    /* ---------- playing-card art (shared by Poker, Blackjack) ---------- */
    const SUITS = ['s', 'h', 'd', 'c'];
    const SUIT_COL = { s: '#16212E', c: '#16212E', h: '#D13B55', d: '#D13B55' };
    function suitSVG(s, size = 18) {
      const f = SUIT_COL[s];
      const p = {
        h: `<path d="M12 21 L3 12 C0 8 3 3 7.5 4.5 C9.5 5.2 11 6.5 12 8 C13 6.5 14.5 5.2 16.5 4.5 C21 3 24 8 21 12 Z" fill="${f}"/>`,
        d: `<path d="M12 2 L21 12 L12 22 L3 12 Z" fill="${f}"/>`,
        s: `<path d="M12 2 C12 2 3 9 3 14 C3 17.5 7.5 18.5 10 16 C9.5 19 8.5 20.5 7 22 H17 C15.5 20.5 14.5 19 14 16 C16.5 18.5 21 17.5 21 14 C21 9 12 2 12 2 Z" fill="${f}"/>`,
        c: `<g fill="${f}"><circle cx="12" cy="7" r="4.5"/><circle cx="6.5" cy="13.5" r="4.5"/><circle cx="17.5" cy="13.5" r="4.5"/><path d="M12 12 L9 22 H15 Z"/></g>`,
      }[s];
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${p}</svg>`;
    }
    const RANK_LAB = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
    const rankLab = (r) => RANK_LAB[r] || String(r);
    // card = { r: 2..14, s: 's'|'h'|'d'|'c' }
    /* ---------- phone menu (Inna, Nov 2026): ☰ in the top-left opens a side drawer with everything from the computer
       side menu, so the phone header stays tidy (sound/music moved in here) ---------- */
    function openDrawer() {
      let d = document.getElementById('m-drawer');
      if (d) { d.remove(); return; }
      d = document.createElement('div'); d.id = 'm-drawer'; d.className = 'm-drawer';
      const items = [...document.querySelectorAll('aside.side nav button[id^="nav-"]')].map((b) => `<button class="m-item" data-on="${esc(b.getAttribute('onclick') || '')}">${b.innerHTML}</button>`).join('');
      const signed = document.getElementById('btn-signin'), showSign = signed && getComputedStyle(signed).display !== 'none';
      d.innerHTML = `<div class="m-panel"><div class="m-head"><span class="font-display text-xl font-extrabold text-bone">Game<span class="text-amber">Hub</span></span><button class="pix text-lg text-bone" data-close aria-label="Close">✕</button></div>
        <nav class="m-nav">${items}<button class="m-item" data-snd>♪ <span>Sound & Music</span></button></nav>
        ${showSign ? '<button class="btn-game btn-amber w-full py-2.5 text-sm" data-on="openAuthModal(\'signup\')">Sign up · Log in</button>' : ''}
        <div class="m-foot"><a href="#" data-on="openLegal('terms')">Terms</a> · <a href="#" data-on="openLegal('privacy')">Privacy</a> · © 2026 GameHub</div></div>`;
      document.body.appendChild(d);
      requestAnimationFrame(() => d.classList.add('open'));
      d.addEventListener('click', (e) => {
        const b = e.target.closest('[data-on],[data-close],[data-snd]');
        if (e.target === d || (b && b.hasAttribute('data-close'))) return closeDrawer();
        if (!b) return;
        e.preventDefault();
        if (b.hasAttribute('data-snd')) { closeDrawer(); const h = document.getElementById('m-burger'); return setTimeout(() => window.openSoundPanel && openSoundPanel(h), 50); }
        closeDrawer(); try { new Function(b.dataset.on)(); } catch (err) { console.error(err); }
      });
    }
    function closeDrawer() { const d = document.getElementById('m-drawer'); if (!d) return; d.classList.remove('open'); setTimeout(() => d.remove(), 400); }
    window.openDrawer = openDrawer; window.closeDrawer = closeDrawer;

    /* ---------- name tags (Inna, Nov 2026, from her reference picture): instead of a big box per player, the cards lie on
       the table and a small tag sits under them: picture, name, chips / cards, a yellow count bubble, D for the dealer.
       The tag gets a gold outline on that player's turn. */
    function nameTag(o) {
      return `<div class="tg-tag ${o.turn ? 'turn' : ''} ${o.me ? 'me' : ''}">${o.dealer ? '<span class="tg-d" title="Dealer">D</span>' : ''}<span class="tg-av">${o.av || '🙂'}</span><span class="tg-txt"><b>${esc(o.name)}</b>${o.sub !== undefined ? `<small>${o.sub}</small>` : ''}</span>${o.badge !== undefined && o.badge !== null ? `<span class="tg-badge">${o.badge}</span>` : ''}</div>`;
    }
    window.nameTag = nameTag;

    /* ---------- seats around a card table (Inna, Nov 2026: "players at 4 sides of the table") ----------
       ringSlots(id) = the three seat places (left, across, right) for a .ring4 grid; ringFill(id, seats) puts the other
       players' seat HTML there in playing order: the next player sits on your left, then across, then right. */
    const ringSlots = (id) => `<div class="r-left" id="${id}-rl"></div><div class="r-top" id="${id}-rt"></div><div class="r-right" id="${id}-rr"></div>`;
    function ringFill(id, seats) {
      const n = seats.length, L = [], T = [], R = [];
      if (n === 1) T.push(seats[0]); else if (n === 2) { L.push(seats[0]); R.push(seats[1]); } else if (n > 2) { L.push(seats[0]); R.push(seats[n - 1]); T.push(...seats.slice(1, n - 1)); }
      [['rl', L], ['rt', T], ['rr', R]].forEach(([k, a]) => { const el = document.getElementById(id + '-' + k); if (el) el.innerHTML = a.join(''); });
    }
    window.ringSlots = ringSlots; window.ringFill = ringFill;
    function playingCardHTML(c, o = {}) {
      const fk = o.fk ? ` data-fk="${o.fk}" data-face="${!c || o.down ? 'down' : 'up'}"` : '';
      if (!c || o.down) return `<div class="pcard back ${o.cls || ''}"${fk}><div class="pc-back"></div></div>`;
      const col = SUIT_COL[c.s];
      // the middle shows the real number of suit symbols (3 of hearts = three hearts), like a real card (Inna, Nov 2026);
      // Aces show one big suit, J / Q / K a big letter. Pip sizes follow the card's width (container units).
      const P = PC_PIPS[c.r];
      const mid = P ? `<span class="pc-pips">${P.map(([x, y]) => `<i style="left:${x}%;top:${y}%${y > 50 ? ';transform:translate(-50%,-50%) rotate(180deg)' : ''}">${suitSVG(c.s, 14)}</i>`).join('')}</span>`
        : c.r === 14 ? `<span class="pc-mid">${suitSVG(c.s, 34)}</span>` : `<span class="pc-face pc-court">${courtSVG(c.r, c.s)}</span>`;
      return `<div class="pcard pc-real ${o.cls || ''}"${fk} style="color:${col}"><span class="pc-corner">${rankLab(c.r)}<i>${suitSVG(c.s, 14)}</i></span>${mid}${P || c.r !== 14 ? `<span class="pc-one">${suitSVG(c.s, 34)}</span>` : ''}<span class="pc-corner br">${rankLab(c.r)}<i>${suitSVG(c.s, 14)}</i></span></div>`;
    }
    // court cards in the classic double-headed layout (pixel art drawn for GameHub, Nov 2026): the top half is drawn
    // once and turned upside down for the bottom half, inside a frame in the suit's colour
    function courtSVG(r, su) {
      const red = su === 'h' || su === 'd', ink = '#16212E', gold = '#F5B041', skin = '#F4CFA8', lace = '#F7F4EC';
      const robe = red ? '#D13B55' : '#2B5C8A', trim = red ? '#2B5C8A' : '#D13B55', edge = red ? '#D13B55' : ink;
      const R = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
      let top = '';
      if (r === 13) {   // King: crown, white beard, ermine collar, sword
        top = R(8, 2, 1, 1, gold) + R(11, 2, 2, 1, gold) + R(15, 2, 1, 1, gold) + R(8, 3, 8, 2, gold) + R(11, 3, 2, 1, '#FB7185')
          + R(9, 5, 6, 4, skin) + R(10, 6, 1, 1, ink) + R(13, 6, 1, 1, ink) + R(8, 8, 8, 3, '#E8E4DA') + R(11, 9, 2, 1, ink)
          + R(4, 12, 16, 6, robe) + R(6, 11, 12, 1, lace) + R(7, 11, 1, 1, ink) + R(10, 11, 1, 1, ink) + R(13, 11, 1, 1, ink) + R(16, 11, 1, 1, ink)
          + R(11, 12, 2, 6, gold) + R(4, 12, 1, 6, trim) + R(19, 12, 1, 6, trim) + R(19, 3, 1, 9, '#9DB4CC') + R(18, 11, 3, 1, gold);
      } else if (r === 12) {   // Queen: small crown, long golden hair, lace collar, a flower
        top = R(9, 2, 1, 1, gold) + R(12, 2, 1, 1, gold) + R(14, 2, 1, 1, gold) + R(9, 3, 6, 1, gold) + R(12, 3, 1, 1, '#2DD4BF')
          + R(7, 4, 10, 8, '#E0A030') + R(9, 5, 6, 5, skin) + R(10, 6, 1, 1, ink) + R(13, 6, 1, 1, ink) + R(11, 8, 2, 1, '#FB7185')
          + R(10, 10, 4, 1, gold) + R(5, 12, 14, 6, robe) + R(7, 11, 10, 1, lace) + R(11, 12, 2, 6, gold) + R(5, 12, 1, 6, trim) + R(18, 12, 1, 6, trim)
          + R(18, 8, 1, 6, '#34D399') + R(17, 6, 3, 2, '#FB7185') + R(18, 6, 1, 1, gold);
      } else {   // Jack: feathered cap, brown hair, buttoned tunic, halberd
        top = R(7, 2, 10, 3, trim) + R(6, 4, 12, 1, ink) + R(16, 1, 2, 3, '#34D399') + R(8, 5, 1, 4, '#8B5A2B') + R(15, 5, 1, 4, '#8B5A2B')
          + R(9, 5, 6, 5, skin) + R(10, 6, 1, 1, ink) + R(13, 6, 1, 1, ink) + R(11, 8, 2, 1, '#C0392B')
          + R(5, 11, 14, 7, robe) + R(7, 10, 10, 1, lace) + R(11, 12, 2, 1, gold) + R(11, 14, 2, 1, gold) + R(11, 16, 2, 1, gold)
          + R(4, 3, 1, 12, '#9DB4CC') + R(3, 3, 3, 2, '#9DB4CC');
      }
      return `<svg viewBox="0 0 24 36" shape-rendering="crispEdges" aria-hidden="true">${R(1, 1, 22, 34, edge)}${R(2, 2, 20, 32, '#FFF8E8')}`
        + `<svg x="2" y="2" width="20" height="16" viewBox="2 2 20 16" overflow="hidden">${top}</svg>`
        + `<g transform="rotate(180 12 18)"><svg x="2" y="2" width="20" height="16" viewBox="2 2 20 16" overflow="hidden">${top}</svg></g>${R(2, 17.5, 20, 1, edge)}</svg>`;
    }
    window.courtSVG = courtSVG;
    const PC_PIPS = (() => {   // pip spots inside a frame that keeps clear of the corner numbers
      const L = 37, R = 63, M = 50, T = 25, B = 75, Y = (f) => T + (B - T) * f;
      return { 2: [[M, T], [M, B]], 3: [[M, T], [M, 50], [M, B]], 4: [[L, T], [R, T], [L, B], [R, B]],
        5: [[L, T], [R, T], [M, 50], [L, B], [R, B]], 6: [[L, T], [R, T], [L, 50], [R, 50], [L, B], [R, B]],
        7: [[L, T], [R, T], [M, Y(0.25)], [L, 50], [R, 50], [L, B], [R, B]], 8: [[L, T], [R, T], [M, Y(0.25)], [L, 50], [R, 50], [M, Y(0.75)], [L, B], [R, B]],
        9: [[L, T], [R, T], [L, Y(1 / 3)], [R, Y(1 / 3)], [M, 50], [L, Y(2 / 3)], [R, Y(2 / 3)], [L, B], [R, B]],
        10: [[L, T], [R, T], [M, Y(1 / 6)], [L, Y(1 / 3)], [R, Y(1 / 3)], [L, Y(2 / 3)], [R, Y(2 / 3)], [M, Y(5 / 6)], [L, B], [R, B]] };
    })();
    function newDeck(n = 1) {
      const d = [];
      for (let k = 0; k < n; k++) for (const s of SUITS) for (let r = 2; r <= 14; r++) d.push({ r, s });
      return shuffle(d);
    }

    /* ---------- extra badges for the new games ---------- */
    (function addBadges() {
      const st = (p, id) => (p.stats && p.stats[id]) || {};
      BADGES.push(
        { name: 'Explorer', desc: 'Play 5 different games', sprite: 'disc', ok: (p) => GAMES.filter((g) => g.live && g.played && g.played(p)).length >= 5 },
        { name: 'Chess Mind', desc: 'Win 3 Chess games', sprite: 'crown', ok: (p) => (st(p, 'chess').wins || 0) >= 3 },
        { name: 'High Roller', desc: 'Grow your Blackjack bank to 2500 chips', sprite: 'trophy', ok: (p) => (st(p, 'blackjack').bestChips || 0) >= 2500 },
        { name: 'Pin Pal', desc: 'Score 150+ in Bowling', sprite: 'anchor', ok: (p) => (st(p, 'bowling').high || 0) >= 150 },
        { name: 'Word Master', desc: 'Earn 3 stars in Word Connect', sprite: 'tile', ok: (p) => (st(p, 'wordconnect').bestStars || 0) >= 3 },
        { name: 'Sleuth', desc: 'Spot the impostor 3 times', sprite: 'flame', ok: (p) => (st(p, 'impostor').spotted || 0) >= 3 },
      );
    })();

