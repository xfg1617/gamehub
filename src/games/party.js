    /* =========================================================================
       PARTY (Dec 10 2026, Inna: "players in a voice lobby together before making a game"): a private room with no game
       yet. Friends join by code / link / the Friends list, talk in voice chat (private rooms have it, zz_voice.js) and
       text chat, and the host picks NEXT GAME in the room's settings (or "Surprise me"). On Start everyone moves
       together into a new room for that game (npGoNext, like Random Game), and after it the usual "next game" choice
       keeps the group together. Hidden game (no tile): opened from "START A PARTY" on the home page and the side menu.
       ========================================================================= */
    (function partyLobby() {
      const K = '#050E18';
      GICONS.party = `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true"><rect x="8" y="1" width="8" height="13" fill="${K}"/><rect x="9" y="2" width="6" height="11" fill="#2DD4BF"/><rect x="10" y="3" width="1" height="8" fill="#A7F3EB"/><rect x="5" y="9" width="2" height="5" fill="${K}"/><rect x="17" y="9" width="2" height="5" fill="${K}"/><rect x="6" y="14" width="12" height="2" fill="${K}"/><rect x="11" y="16" width="2" height="4" fill="${K}"/><rect x="7" y="20" width="10" height="2" fill="${K}"/><rect x="1" y="4" width="2" height="2" fill="#F5B041"/><rect x="21" y="6" width="2" height="2" fill="#FB7185"/><rect x="2" y="16" width="2" height="2" fill="#34D399"/></svg>`;
      const vi = () => { try { return LANG.code === 'vi'; } catch (e) { return false; } };   // LANG loads later (zz_lang.js)
      // every game a group can move into (shown name, A-Z)
      function gameChoices() {
        const list = Object.keys(GAME_MODS).filter((id) => id !== 'party' && npSizes(id)).sort((a, b) => npGameName(a).localeCompare(npGameName(b)));
        return [['random', '🎲 Surprise me']].concat(list.map((id) => [id, npGameName(id)]));
      }
      function open(root) {
        const body = gameShell(root, mod, '', 'max-w-[1100px] mx-auto');
        setupScreen(body, mod, [
          { key: 'game', label: 'NEXT GAME', def: 'random', hero: true, hint: 'The host picks. Everyone moves into it together when the host presses Start.', choices: gameChoices() },
        ], () => showToast(vi() ? 'Tiệc chơi cần kết nối mạng: hãy mở lại khi đã trực tuyến.' : 'A party needs an online connection. Try again when you are online.', 'info'),
          'Hang out with friends before you choose a game: talk in voice chat, then the host picks a game and everyone moves into it together.');
      }
      // does this game fit n people? (no computer players are added from a party)
      function fits(id, n) { const z = npSizes(id); return !!z && n <= z.hi && (z.bots || n >= z.lo); }
      function start(body, sel, S) {
        const humans = S.seats.filter((x) => !x.bot), n = humans.length;
        let game = sel.game, note = '';
        if (game !== 'random' && !fits(game, n)) { note = vi() ? `${npGameName(game)} không hợp với ${n} người, nên chọn ngẫu nhiên.` : `${npGameName(game)} doesn't fit ${n} players, so we picked one for you.`; game = 'random'; }
        if (game === 'random') game = npRandomNext(n, 0, null, S.rng);
        const C = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from({ length: 4 }, () => C[S.rng.rnd(C.length)]).join('');
        const lead = humans[0] && humans[0].uid === (NET.me && NET.me.id);
        body.innerHTML = `<div class="win max-w-md mx-auto my-8 overflow-hidden"><div class="winbar teal"><span>🎙 PARTY</span><span class="pix">${n} ${vi() ? 'NGƯỜI' : 'PLAYERS'}</span></div>
          <div class="p-6 text-center space-y-3"><div class="rg-spin">${GICONS[(GAME_MODS[game] || {}).icon] || ''}</div><div class="text-2xl font-extrabold text-bone">${esc(npGameName(game))}</div>
          <div class="text-sm text-muted">${esc(note || (vi() ? 'Cả nhóm cùng vào ván này...' : 'Everyone is heading into this game...'))}</div></div></div>`;
        SFX.play('reveal');
        gTimeout(() => {
          if (S.online) { try { localStorage.removeItem('ps_np_cur:' + (NET.me && NET.me.id)); } catch (e) {} }
          npGoNext({ code, n, game, sel: npNextSel(game, n, 0, {}) }, lead);
        }, 1600);
      }
      const mod = {
        id: 'party', name: 'Party', icon: 'party', hidden: true, cats: ['party'], sub: '2-8 PLAYERS', color: '#2DD4BF', tone: 'teal', btn: 'teal',
        blurb: 'Hang out and talk with friends, then pick a game together.',
        rules: { tag: '2-8 PLAYERS', steps: [
          '<strong class="text-bone">Start a party:</strong> you get a room code and a link. Send it to friends, or invite them from your Friends list.',
          '<strong class="text-bone">Talk:</strong> join voice chat with the 🎤 button (accounts only) or use the room chat.',
          '<strong class="text-bone">Pick a game:</strong> the host chooses NEXT GAME and presses Start. Everyone moves into it together, and after the game you can pick the next one.',
        ], tip: 'Pick "Surprise me" and we choose a game that fits everyone.' },
        profileTiles: () => [], engine: { fits }, open, close() {},
        online: { seats: () => 8, min: 2, bots: false, ranked: false, start: (body, sel, S) => start(body, sel, S) },
      };
      registerGame(mod);
      // the home page button and the side menu link open a fresh party room
      window.startParty = () => {
        if (typeof NET === 'undefined' || !NET.me) { showToast(vi() ? 'Tiệc chơi cần kết nối mạng.' : 'A party needs an online connection.', 'info'); return; }
        SETUP_PRESET = { id: 'party', sel: { net: 'room', mode: 'local' }, code: generateRoomCode(), host: true };
        openGame('party');
      };
      function addButtons() {
        const create = document.querySelector('#friends-banner .nh-create');
        if (create && !document.getElementById('nh-party')) {
          const b = document.createElement('button'); b.id = 'nh-party'; b.className = 'nh-party'; b.setAttribute('data-no-tr', ''); b.onclick = () => window.startParty();
          create.after(b);
        }
        const nb = document.getElementById('nh-party'); if (nb) nb.textContent = vi() ? '🎙 MỞ TIỆC CHƠI' : '🎙 START A PARTY';
        const fr = document.getElementById('nav-friends');
        if (fr && !document.getElementById('nav-party')) {
          const a = document.createElement('button'); a.id = 'nav-party'; a.className = 'side-link'; a.setAttribute('data-no-tr', ''); a.onclick = () => window.startParty();
          a.innerHTML = '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="5" y="1" width="6" height="9"/><rect x="3" y="6" width="1" height="4"/><rect x="12" y="6" width="1" height="4"/><rect x="4" y="10" width="8" height="1"/><rect x="7" y="11" width="2" height="3"/><rect x="4" y="14" width="8" height="1"/></svg> <span class="pt-l"></span>';
          fr.after(a);
        }
        const l = document.querySelector('#nav-party .pt-l'); if (l) l.textContent = vi() ? 'Tiệc chơi' : 'Party';
      }
      setTimeout(addButtons, 0); setTimeout(addButtons, 500);
      document.addEventListener('ps-lang', addButtons);
    })();
