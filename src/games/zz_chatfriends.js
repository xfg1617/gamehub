    /* =========================================================================
       FRIENDS IN THE GAME CHAT (Inna, Nov 2026): a "Friends" button in the chat window's header switches the window to
       your friends list; pick a friend to message them right there, without leaving the game. "← Room" goes back.
       Uses the same private messages as the Friends page (friends, or any conversation with a guest).
       ========================================================================= */
    (() => {
      const CF = { on: false, sel: null, timer: 0 };
      const body = () => document.getElementById('chat-room');
      function headerButton() {
        const bar = document.querySelector('#chat-panel .winbar');
        if (!bar || document.getElementById('chat-fr-btn')) return;
        const b = document.createElement('button'); b.id = 'chat-fr-btn'; b.className = 'chat-fr-btn'; b.textContent = '👥 Friends'; b.title = 'Message your friends';
        b.onclick = (e) => { e.stopPropagation(); CF.on ? back() : openList(); };
        (window.chatTabs ? chatTabs() : bar).appendChild(b);
      }
      function back() {
        CF.on = false; CF.sel = null; clearInterval(CF.timer);
        const b = document.getElementById('chat-fr-btn'); if (b) b.textContent = '👥 Friends';
        if (typeof CHAT !== 'undefined' && CHAT.room) chatMount(body(), CHAT.room);
      }
      async function openList() {
        CF.on = true; CF.sel = null; clearInterval(CF.timer);
        const b = document.getElementById('chat-fr-btn'); if (b) b.textContent = '← Room';
        const host = body(); if (!host) return;
        if (!NET.on) { host.innerHTML = '<div class="p-5 text-sm text-muted text-center">Friends need the online service.</div>'; return; }
        const guest = !!(NET.isGuest && NET.isGuest());
        host.innerHTML = '<div class="p-5 text-sm text-muted text-center">Loading your friends...</div>';
        let list = [], all = { friends: [], incoming: [], outgoing: [] };
        let others = [];
        try { all = await NET.friends(); list = all.friends || []; } catch (e) {}
        // conversations with people who aren't friends (guests can message, Dec 10 2026, Inna)
        try { const fid = new Set(list.map((f) => f.id)); others = (await NET.dmPeople()).filter((p) => !fid.has(p.id)); } catch (e) {}
        if (!CF.on || CF.sel) return;
        // the people at this online table: add them as friends (or accept their request) without leaving the game
        const S = typeof NP !== 'undefined' && NP.S, me = NET.me && NET.me.id, has = (l, id) => (l || []).some((x) => x.id === id);
        const mates = S && S.online ? S.seats.filter((x) => x && !x.bot && x.uid && x.uid !== me) : [];
        const mateRow = (x) => { const st = has(all.friends, x.uid) ? 'f' : has(all.incoming, x.uid) ? 'in' : has(all.outgoing, x.uid) ? 'out' : '';
          return `<div class="cf-row cf-mate"><span class="text-lg">${esc(x.avatar || '🙂')}</span><button class="flex-1 text-left truncate font-bold text-bone" data-card="${esc(x.uid)}">${esc(x.name)}</button>${
            guest ? `<button class="btn-game btn-teal py-1 px-3 text-xs" data-msg="${esc(x.uid)}">Message</button>`
            : st === 'f' ? '<span class="pix text-xs text-emerald">FRIENDS ✓</span>' : st === 'out' ? '<span class="pix text-xs text-muted">REQUEST SENT</span>'
            : `<button class="btn-game ${st === 'in' ? 'btn-emerald' : 'btn-amber'} py-1 px-3 text-xs" data-add="${esc(x.uid)}">${st === 'in' ? 'Accept' : '+ Add friend'}</button>`}${
            window.npCanKick && npCanKick(x.uid) ? `<button class="btn-game btn-coral py-1 px-2 text-xs" data-kick="${esc(x.uid)}" title="Remove from this game">Remove</button>` : ''}</div>`; };
        const tableHTML = mates.length ? `<div class="pix text-xs text-muted px-3 pt-3 pb-1">AT THIS TABLE</div>${mates.map(mateRow).join('')}` : '';
        const otherHTML = others.length ? `<div class="pix text-xs text-muted px-3 pt-3 pb-1">MESSAGES</div><div class="cf-list">${others.map((f) => `<button class="cf-row" data-oid="${esc(f.id)}"><span class="fr-dot ${NET.isOnline && NET.isOnline(f.id) ? 'on' : ''}"></span><span class="text-lg">${esc(f.avatar || '🙂')}</span><b>${esc(f.name || 'Player')}</b><span class="cf-go">Chat ▶</span></button>`).join('')}</div>` : '';
        if (guest) {
          host.innerHTML = tableHTML + otherHTML + (!mates.length && !others.length ? '<div class="p-5 text-sm text-muted text-center">No messages yet. Tap a player\'s name to send them a message.</div>' : '')
            + `<div class="p-4 text-sm text-center space-y-2"><div class="text-muted">🔒 Adding friends needs a free account.</div><button class="btn-game btn-amber px-4 py-2 text-sm" onclick="openAuthModal('signup')">Sign up free</button></div>`;
        } else host.innerHTML = tableHTML + (mates.length ? '<div class="pix text-xs text-muted px-3 pt-3 pb-1">YOUR FRIENDS</div>' : '') + `<div class="cf-list">${list.length ? list.map((f) => `<button class="cf-row" data-id="${esc(f.id)}"><span class="fr-dot ${NET.isOnline && NET.isOnline(f.id) ? 'on' : ''}"></span><span class="text-lg">${esc(f.avatar || '🙂')}</span><b>${esc(f.name || 'Player')}${typeof friendStatus === 'function' && friendStatus(f.id) && friendStatus(f.id) !== 'ONLINE' ? `<small class="cf-st">${esc(friendStatus(f.id))}</small>` : ''}</b>${window.friendJoinBtn ? friendJoinBtn(f.id, 'cf-join') : ''}<span class="cf-go">Chat ▶</span></button>`).join('')
          : '<div class="p-5 text-sm text-muted text-center">No friends yet. Add people from the Friends page or by tapping their name in a chat.</div>'}</div>` + otherHTML;
        host.querySelectorAll('[data-id]').forEach((r) => { r.onclick = () => openDm(list.find((f) => f.id === r.dataset.id)); });
        host.querySelectorAll('[data-oid]').forEach((r) => { r.onclick = () => openDm(others.find((f) => f.id === r.dataset.oid)); });
        host.querySelectorAll('[data-msg]').forEach((b) => { b.onclick = () => { const x = mates.find((m) => m.uid === b.dataset.msg); openDm({ id: x.uid, name: x.name, avatar: x.avatar }); }; });
        host.querySelectorAll('[data-card]').forEach((r) => { r.onclick = () => window.openPlayerCard && openPlayerCard(r.dataset.card); });
        host.querySelectorAll('[data-kick]').forEach((b) => { b.onclick = () => window.npKick(b.dataset.kick).then((ok) => { if (ok) b.remove(); }); });
        host.querySelectorAll('[data-add]').forEach((b) => { b.onclick = async () => {
          b.disabled = true; const x = mates.find((m) => m.uid === b.dataset.add), was = has(all.incoming, b.dataset.add);
          try { await NET.addFriend(b.dataset.add); SFX.play('pop'); showToast(was ? `You and ${x.name} are now friends!` : `Friend request sent to ${x.name}.`, 'success'); } catch (e) { showToast(e.message || 'Could not send', 'error'); }
          openList();
        }; });
      }
      async function openDm(f) {
        if (!f) return;
        CF.sel = f; const host = body(); if (!host) return;
        host.innerHTML = `<div class="cf-head"><button class="cf-back">← Back</button><span class="text-lg">${esc(f.avatar || '🙂')}</span><b>${esc(f.name)}</b></div>
          <div class="chatbox"><div class="chat-list dm-list cf-dm" id="cf-msgs"></div><form class="chat-form" id="cf-form" autocomplete="off"><input maxlength="300" placeholder="Message ${esc(f.name)}..." aria-label="Message"><button type="submit">Send</button></form></div>`;
        host.querySelector('.cf-back').onclick = () => openList();
        const paint = async () => {
          if (!CF.on || CF.sel !== f) return;
          let ms = []; try { ms = await NET.dmHistory(f.id); } catch (e) {}
          const el = document.getElementById('cf-msgs'); if (!el) return;
          const me = NET.me && NET.me.id;
          // the same tidy conversation as the Friends page (Inna, Nov 2026: "fix this in game chat"): bubbles with
          // yours on the right, a line for each day, the time in each bubble, room invites as a card with Join
          const day = (t) => { const d = new Date(t), now = new Date(), y = new Date(Date.now() - 864e5); return d.toDateString() === now.toDateString() ? 'TODAY' : d.toDateString() === y.toDateString() ? 'YESTERDAY' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase(); };
          const codeOf = (t) => (typeof frRoomCode === 'function' ? frRoomCode(t) : null);
          let lastDay = '';
          const near = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
          el.innerHTML = ms.length ? ms.map((m) => {
            const mine = (m.from || m.from_id) === me, at = m.at || m.created_at || Date.now(), d = day(at), code = codeOf(m.text);
            const tm = new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
            const sep = d !== lastDay ? `<div class="dm-day">${d}</div>` : ''; lastDay = d;
            if (code) return sep + `<div class="dm-inv ${mine ? 'me' : ''}">🎲 ${mine ? `You invited ${esc(f.name)} to room <b>${esc(code)}</b>` : `${esc(f.name)} invited you to room <b>${esc(code)}</b>`}${mine ? '' : ` <button class="btn-game btn-teal py-1 px-3 text-xs" data-join="${esc(code)}">Join</button>`}<time>${tm}</time></div>`;
            return sep + `<div class="dm-b ${mine ? 'me' : ''}">${esc(m.text)}<time>${tm}</time></div>`;
          }).join('') : '<div class="dm-day">SAY HI! ONLY THE TWO OF YOU CAN READ THIS.</div>';
          el.querySelectorAll('[data-join]').forEach((b) => { b.onclick = () => { if (typeof joinRoomCode === 'function') joinRoomCode(b.dataset.join); }; });
          if (near || !el.dataset.done) el.scrollTop = el.scrollHeight; el.dataset.done = 1;
        };
        paint(); clearInterval(CF.timer); CF.timer = setInterval(paint, 4000);
        document.getElementById('cf-form').onsubmit = async (e) => {
          e.preventDefault(); const inp = e.target.querySelector('input'), t = inp.value.trim(); if (!t) return;
          inp.value = '';
          try { await NET.dmSend(f.id, t); paint(); } catch (err) { showToast(err.message || 'Could not send', 'error'); }
        };
      }
      setInterval(headerButton, 1000);
      // open a private chat with one friend inside the chat window (used by the player card during a game)
      function openWith(id, c) {
        if (typeof chatToggle === 'function') chatToggle(true);
        headerButton(); CF.on = true; const b = document.getElementById('chat-fr-btn'); if (b) b.textContent = '← Room';
        openDm({ id, name: (c && c.name) || 'Friend', avatar: (c && c.avatar) || '🙂' });
      }
      window.chatFriends = { openList, back, openWith };
    })();
