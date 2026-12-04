    /* =========================================================================
       OWNER TOOLS (Dec 2026, Inna: "an admin tool for my account to win any game when I want", also against online
       players). Only on the owner's account: the server says who the owner is (is_site_owner, backend/owner-stats.sql),
       so nobody else ever gets the button. An 👁 chip in the game's top bar opens "X-ray": every player's hidden cards,
       roles and words, the next cards in the deck and the answers, read from what this screen already holds (online
       tables deal from a shared seed, so every screen has the cards). Games where it was opened don't add points to the
       leaderboard (window.__ownerUsed, checked in core.js's points). Nothing is sent to other players.
       ========================================================================= */
    (() => {
      const OW = { on: false, open: false, t: null };
      window.OWNER = OW;
      const ST = { s: '♠', h: '♥', d: '♦', c: '♣' }, RK = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
      const UNO = { r: 'Red', g: 'Green', b: 'Blue', y: 'Yellow', w: 'Wild' };
      const nice = (x) => String(x).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
      function card(c) {
        if (c == null) return '?';
        if (typeof c === 'string' || typeof c === 'number') return nice(c);
        if (Array.isArray(c)) return c.length === 2 && typeof c[0] === 'number' ? `${c[0]}|${c[1]}` : c.map(card).join(' ');
        if (c.s && c.r) return `<b class="${c.s === 'h' || c.s === 'd' ? 'red' : ''}">${RK[c.r] || c.r}${ST[c.s] || c.s}</b>`;
        if (c.c !== undefined && c.v !== undefined) return `${UNO[c.c] || c.c} ${nice(c.v)}`;
        if (c.a !== undefined && c.b !== undefined) return `${c.a}|${c.b}`;
        return esc(c.name || c.nm || c.n || c.k || JSON.stringify(c));
      }
      const cc = (l) => (l || []).map((c) => c && c.s ? `<b class="ow-c${c.s === 'h' || c.s === 'd' ? ' red' : ''}">${RK[c.r] || c.r}${ST[c.s] || c.s}</b>` : '').join('');
      const cards = (l) => (l && l.length ? (l.every((c) => c && c.s && c.r) ? `<span class="ow-cs">${cc(l)}</span>` : l.map(card).join(' · ')) : '<i>none</i>');
      const eng = (id) => (typeof GAME_MODS !== 'undefined' && GAME_MODS[id] && GAME_MODS[id].engine) || null;
      const gOf = (id) => { const e = eng(id); try { return e && (e.G || (e.state && e.state())); } catch (x) { return null; } };
      const row = (k, v) => `<div class="ow-row"><span>${k}</span><b>${v}</b></div>`;
      const who = (p, i, G) => `${esc((p && p.name) || 'Player ' + (i + 1))}${G && G.me === i ? ' (you)' : ''}`;
      const hands = (G, f = 'hand') => (G.players || []).map((p, i) => row(who(p, i, G), cards(p[f]))).join('');
      const next = (deck, n) => (deck && deck.length ? deck.slice(-n).reverse() : []);

      // what each game hides, and where to read it
      const X = {
        poker: (G) => {
          if (!G.players || !G.deck) return '';
          const e = eng('poker'), board = G.board || [], st = G.street || 0, d = G.deck.slice();
          // the dealer burns one card before the flop, the turn and the river, so skip those
          const come = [];
          for (let s = st + 1; s <= 3; s++) { d.pop(); const n = s === 1 ? 3 : 1, cs = []; for (let i = 0; i < n; i++) cs.push(d.pop()); come.push([['', 'Flop', 'Turn', 'River'][s], cs]); }
          const full = board.concat(...come.map((c) => c[1]));
          const live = G.players.map((p, i) => ({ p, i })).filter((x) => !x.p.folded && x.p.hole && x.p.hole.length === 2);
          let top = -1; const sc = {};
          if (e && full.length === 5) live.forEach((x) => { sc[x.i] = e.eval7(x.p.hole.concat(full)); if (sc[x.i] > top) top = sc[x.i]; });
          const winners = live.filter((x) => sc[x.i] === top);
          let h = '';
          if (winners.length && !G.showdown) h += `<div class="ow-win">If nobody else folds: <b>${winners.map((x) => who(x.p, x.i, G)).join(' & ')}</b> ${winners.length > 1 ? 'split the pot' : 'wins'} with <b>${esc(e.handName(top).toLowerCase())}</b></div>`;
          h += '<div class="ow-sec">PLAYERS\' CARDS</div>';
          h += G.players.map((p, i) => {
            const tag = p.folded ? '<i class="ow-dim">folded</i>' : (sc[i] !== undefined ? `<span class="ow-hn${sc[i] === top ? ' w' : ''}">${esc(e.handName(sc[i]))}${sc[i] === top ? ' ★' : ''}</span>` : '');
            return `<div class="ow-pl${p.folded ? ' f' : ''}"><span>${who(p, i, G)}</span><span class="ow-cs">${cc(p.hole)}</span>${tag}</div>`;
          }).join('');
          h += '<div class="ow-sec">STILL TO COME</div>';
          h += come.length && !G.showdown ? come.map((c) => `<div class="ow-pl"><span>${c[0]}</span><span class="ow-cs">${cc(c[1])}</span></div>`).join('') : '<div class="ow-none">All five shared cards are on the table.</div>';
          return h;
        },
        colorclash: (G) => hands(G) + row('Next draws', cards(next(G.deck, 4))),
        kittens: (G) => { const top = (G.deck || []).length; const b = []; (G.deck || []).forEach((c, i) => { if (c === 'bomb') b.push(top - i); });
          return hands(G) + row('Next draws', cards(next(G.deck, 4))) + row('Hot Potato', b.length ? b.sort((x, y) => x - y).map((n) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th') + ' from the top').join(', ') : 'none left'); },
        fibber: (G) => hands(G) + row('Last cards put down', G.last && G.last.cards ? cards(G.last.cards) : (G.pile && G.pile.length ? cards(G.pile.slice(-4)) : '<i>none</i>')),
        thirteen: (G) => hands(G),
        dominoes: (G) => hands(G) + (G.bone && G.bone.length ? row('Boneyard', cards(G.bone)) : ''),
        blackjack: () => { const e = eng('blackjack'), G = e && e.G, O = e && e.O;
          if (O) return row('Dealer', cards(O.dealer)) + row('Next cards', cards(next(O.shoe, 4)));
          if (G) return row('Dealer', cards(G.dealer)) + row('Next cards', cards(next(G.shoe, 4)));
          return ''; },
        trivia: (G) => { const q = G.qs && G.qs[G.qi]; return q ? row('Answer', esc(q.answers[q.right])) : ''; },
        doodle: () => { const e = eng('doodle'), w = e && e.word && e.word(); return w ? row('The word', esc(w)) : row('The word', '<i>not picked yet</i>'); },
        impostor: (G) => (G.players || []).map((p, i) => row(who(p, i, G), `${p.imp ? '<b class="red">IMPOSTOR</b> · ' : ''}${esc(p.word || '')}`)).join(''),
        werewolf: (G) => (G.players || []).map((p, i) => row(who(p, i, G), `${nice(p.role)}${p.alive ? '' : ' (out)'}`)).join('') + (G.lovers ? row('Lovers', G.lovers.map((i) => esc(G.players[i].name)).join(' & ')) : ''),
        tunnel: (G) => { let gold = '?'; try { G.board.forEach((c) => { if (c && c.gold) gold = ['left', 'middle', 'right'][c.goal] || c.goal; }); } catch (e) {}
          return (G.players || []).map((p, i) => row(who(p, i, G), `${p.role === 'rascal' || /ras/i.test(p.role) ? '<b class="red">RASCAL</b>' : 'Digger'} · ${cards(p.hand)}`)).join('') + row('Gold', `the ${gold} stone`); },
        guild: (G) => (G.players || []).map((p, i) => row(who(p, i, G), `${p.role ? 'character #' + p.role + ' · ' : ''}${cards(p.hand)}`)).join(''),
        manor: (G) => { const C = eng('manor').CARDS || []; return row('Solution', (G.sol || []).map((i) => esc((C[i] && C[i].n) || i)).join(' · ')) + hands(G); },
        geo: (G) => { const p = G.places && G.places[G.ri]; if (!p) return '';
          return row('The place', `<b class="ow-big">${esc(p.name)}</b>`) + row('Country', esc(p.country || '')) +
            (G.open ? '<div class="ow-acts"><button class="btn-game ow-go" data-ow="geo-pin">📍 Pin it</button><button class="btn-game btn-teal ow-go" data-ow="geo-send">🎯 Pin + guess</button></div>' : '<div class="ow-none">Waiting for the next street...</div>'); },
        casefiles: (G) => { const C = G && G.C; if (!C || !C.KEY) return ''; const lab = (l, k) => esc(((l || []).find((h) => h[0] === k) || ['', k])[1]);
          return row('Who', esc((C.PEOPLE[C.KEY.who] || {}).name || C.KEY.who)) + row('How', lab(C.HOW, C.KEY.how)) + row('Why', lab(C.WHY, C.KEY.why)); },
      };
      const game = () => (typeof activeGame !== 'undefined' ? activeGame : null);

      function paint() {
        const el = document.getElementById('ow-pop'); if (!el || !OW.open) return;
        const g = game(), f = X[g]; let body = '';
        try { const G = gOf(g); body = f ? f(G || {}) : ''; } catch (e) { body = ''; }
        if (body) window.__ownerUsed = true;
        el.querySelector('.ow-b').innerHTML = body || `<div class="ow-none">${f ? 'Nothing hidden right now (the game hasn\'t started or this round is over).' : 'This game has nothing hidden to show.'}</div>`;
      }
      function toggle() {
        let el = document.getElementById('ow-pop');
        if (OW.open && el) { OW.open = false; el.remove(); clearInterval(OW.t); return; }
        el = document.createElement('div'); el.id = 'ow-pop'; el.className = 'ow-pop'; el.setAttribute('data-no-tr', '');
        el.innerHTML = '<div class="ow-h"><b class="pix">👁 X-RAY · ONLY YOU SEE THIS</b><button class="ow-x" aria-label="Close">✕</button></div><div class="ow-b"></div>';
        document.body.appendChild(el); OW.open = true;
        el.querySelector('.ow-x').onclick = toggle;
        // quick actions (Where Am I?: put the pin exactly on the spot, or pin and send the guess in one tap)
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-ow]'); if (!b) return;
          const en = eng('geo'), G = en && en.G, p = G && G.places && G.places[G.ri]; if (!p || !G.open) return;
          // a tiny random nudge (a few hundred metres) so a perfect 0 km every round doesn't look odd to others
          const j = () => (Math.random() - 0.5) * 0.004;
          en.place(p.lat + j(), p.lon + j()); if (b.dataset.ow === 'geo-send') en.send(); });
        // drag it anywhere by its title
        const h = el.querySelector('.ow-h'); let d = null;
        h.onpointerdown = (e) => { if (e.target.closest('.ow-x')) return; const r = el.getBoundingClientRect(); d = { x: e.clientX - r.left, y: e.clientY - r.top }; h.setPointerCapture(e.pointerId); };
        h.onpointermove = (e) => { if (!d) return; el.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - d.x)) + 'px'; el.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - d.y)) + 'px'; el.style.right = 'auto'; };
        h.onpointerup = () => { d = null; };
        paint(); OW.t = setInterval(paint, 600);
      }
      OW.toggle = toggle;
      // the 👁 chip in every game's top bar (owner only)
      function addChip() {
        if (!OW.on) return;
        document.querySelectorAll('.gs-name').forEach((n) => {
          if (n.parentElement.querySelector('.ow-chip')) return;
          const b = document.createElement('button'); b.className = (n.nextElementSibling && n.nextElementSibling.className) || 'btn-game'; b.classList.add('ow-chip');
          b.title = 'Owner X-ray'; b.textContent = '👁'; b.setAttribute('data-no-tr', ''); b.onclick = toggle; n.after(b);
        });
      }
      function turnOn() { if (OW.on) return; OW.on = true; addChip(); new MutationObserver(addChip).observe(document.body, { childList: true, subtree: true }); }
      OW.turnOn = turnOn;
      // a new game starts clean (the points rule only covers the game where X-ray was opened); the panel follows you
      if (typeof window.openGame === 'function') { const og = window.openGame; window.openGame = function () { window.__ownerUsed = false; return og.apply(this, arguments); }; }
      // the site says "online" on document (not window); also re-check every 5 s (logging in later, a slow start)
      let asked = '';
      async function check() {
        if (OW.on) return;
        try {
          if (window.__ownerTools) return turnOn();
          if (typeof NET === 'undefined' || !NET.on || !NET.isOwner || !NET.me) return;
          const id = String(NET.me.id || NET.me) + (NET.account ? ':acc' : '');
          if (asked === id) return; asked = id;
          if (await NET.isOwner()) turnOn();
        } catch (e) { asked = ''; }
      }
      document.addEventListener('ps-online', () => { asked = ''; setTimeout(check, 300); });
      setTimeout(check, 1500);
      setInterval(check, 5000);
    })();
