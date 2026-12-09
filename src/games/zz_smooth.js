    /* =========================================================================
       SMOOTH SMALL DETAILS (Dec 2026, Inna): the helpers behind src/css/96-smooth.css.
       Tap ripple, pop-ups that grow in / fade out, lists that cascade when a page opens, the segmented-button highlight
       that slides, rolling numbers on the profile, smooth turn ring. Everything is one-shot (a class added and removed),
       so a game redrawing its HTML never replays an animation. Skipped for people who ask for less motion; tests
       (navigator.webdriver) get the instant version of the JS parts.
       ========================================================================= */
    (() => {
      const calm = () => navigator.webdriver || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      const once = (el, cls, ms) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };

      /* 3. tap ripple: a box laid over the tapped thing, so nothing is added inside buttons */
      const RIP = '.nh-create, .nh-code button, .btn-game, .gtile, .fr-row, .pb-row, .seg-btn, .side-link, .m-item, .hp-tabs button';
      document.addEventListener('pointerdown', (e) => {
        if (calm() || e.button > 0) return;
        const t = e.target.closest && e.target.closest(RIP); if (!t || t.disabled) return;
        const host = t.classList.contains('gtile') ? (t.querySelector('.gart') || t) : t;
        const r = host.getBoundingClientRect(); if (r.width < 8) return;
        const box = document.createElement('div'); box.className = 'sm-rip-box';
        Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
        const d = document.createElement('span'); d.className = 'sm-rip';
        d.style.left = (e.clientX - r.left) + 'px'; d.style.top = (e.clientY - r.top) + 'px';
        box.appendChild(d); document.body.appendChild(box); setTimeout(() => box.remove(), 600);
      }, { capture: true, passive: true });

      /* 5. pop-ups: every dark full-screen window grows in when it appears */
      const isPop = (el) => el && el.nodeType === 1 && el.classList.contains('fixed') && el.classList.contains('inset-0') && /\bbg-black\//.test(el.className);
      const popIn = (el) => { if (calm() || el.classList.contains('hidden')) return; once(el, 'sm-open', 520); };
      const seen = new WeakMap();   // last "hidden" state per pop-up, so only a real show animates
      new MutationObserver((list) => {
        for (const m of list) {
          if (m.type === 'childList') m.addedNodes.forEach((n) => { if (isPop(n)) { seen.set(n, n.classList.contains('hidden')); popIn(n); } });
          else if (isPop(m.target)) {
            const was = seen.has(m.target) ? seen.get(m.target) : true, now = m.target.classList.contains('hidden');
            seen.set(m.target, now);
            if (was && !now) popIn(m.target);
          }
        }
      }).observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'], subtree: true });
      // closing through closeModal fades out first
      if (typeof window.closeModal === 'function') {
        const close0 = window.closeModal;
        window.closeModal = function (id) {
          const el = document.getElementById(id);
          if (!el || calm() || el.classList.contains('hidden')) return close0.apply(this, arguments);
          el.classList.add('sm-close');
          setTimeout(() => { el.classList.remove('sm-close'); close0(id); }, 190);
        };
      }

      /* 6. lists appear one after another when their page opens */
      const LISTS = { play: '.hp-grid .gtile', friends: '.fr-row', leaderboard: '.pb-row', rules: '#view-rules button, #view-rules .hw-card', profile: '#view-profile .stat, #view-profile .badge-tile' };
      function cascade(sel, root) {
        if (calm()) return;
        [...(root || document).querySelectorAll(sel)].filter((x) => x.offsetParent).forEach((el, i) => {   // every item (it stopped at 28, so the last home tiles just sat there)
          const d = Math.min(i, 48); el.style.setProperty('--sm-i', d); once(el, 'sm-in', 450 + d * 40 + 60); });
      }
      window.smCascade = cascade;
      if (typeof window.navigateTo === 'function') {
        const nav0 = window.navigateTo;
        window.navigateTo = function (view) {
          const before = typeof activeView !== 'undefined' ? activeView : null;
          const r = nav0.apply(this, arguments);
          if (typeof activeView !== 'undefined' && activeView === view && view !== before && LISTS[view]) requestAnimationFrame(() => cascade(LISTS[view], document.getElementById('view-' + view)));
          if (view === 'profile' && view !== before) requestAnimationFrame(rollProfile);
          return r;
        };
      }
      if (typeof window.openProfileModal === 'function') {
        const prof0 = window.openProfileModal;
        window.openProfileModal = function () { const r = prof0.apply(this, arguments); requestAnimationFrame(rollProfile); return r; };
      }
      // home page category buttons: the new set of tiles cascades in
      document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.hp-tabs [data-cat]'); if (b) requestAnimationFrame(() => cascade('.hp-grid .gtile')); });

      /* 10. segmented buttons: the highlight slides from the old choice to the new one */
      const ON = ['on', 'on-emerald', 'on-coral', 'on-teal'];
      const activeIn = (p) => p && [...p.children].find((c) => c.classList && c.classList.contains('seg-btn') && ON.some((k) => c.classList.contains(k)));
      // remember the highlighted button when the press starts (some screens switch on pointerdown), check after the click
      let segAt = null;
      const segDown = (e) => {
        segAt = null; if (calm()) return;
        const b = e.target.closest && e.target.closest('.seg-btn'); if (!b || !b.parentElement) return;
        const old = activeIn(b.parentElement); if (!old || old === b) return;
        segAt = { p: b.parentElement, old, r0: old.getBoundingClientRect(), rb: b.getBoundingClientRect() };
      };
      document.addEventListener('pointerdown', segDown, true);
      document.addEventListener('click', (e) => {
        if (!segAt) segDown(e);
        const S = segAt; segAt = null; if (!S) return;
        setTimeout(() => {
          const { p, old, r0, rb } = S;
          // the screen may have been redrawn: find the new highlighted button where the tapped one was
          let nw = p.isConnected ? activeIn(p) : null;
          if (!nw) { const at = document.elementFromPoint(rb.left + rb.width / 2, rb.top + rb.height / 2); nw = at && at.closest && at.closest('.seg-btn'); if (nw && !ON.some((k) => nw.classList.contains(k))) nw = null; }
          if (!nw || nw === old) return;
          const r1 = nw.getBoundingClientRect();
          if (Math.abs(r1.top - r0.top) > 4 || !r1.width) return;   // only along one row
          const bg = getComputedStyle(nw).backgroundColor;
          nw.style.setProperty('--sm-bg', bg); nw.style.setProperty('--sm-dx', (r0.left - r1.left) + 'px'); nw.style.setProperty('--sm-sx', (r0.width / r1.width).toFixed(3));
          once(nw, 'sm-slide', 430);
        }, 0);
      }, true);

      /* 7. rolling numbers: the profile's numbers count up when it opens; numbers that change roll to the new value */
      const NUM = /^(\D*?)(-?\d[\d,]*)(\D*)$/;
      function roll(el, from, to, ms) {
        const m = NUM.exec(el.textContent.trim()); if (!m) return;
        const [, pre, , post] = m, t0 = performance.now(), comma = /,/.test(m[2]) || Math.abs(to) >= 10000;
        const fmt = (v) => pre + (comma ? v.toLocaleString('en-US') : String(v)) + post;
        el._smRoll = (el._smRoll || 0) + 1; const me = el._smRoll;
        const step = (t) => {
          if (el._smRoll !== me) return;
          const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3), v = Math.round(from + (to - from) * e);
          el._smLast = fmt(v); el.textContent = el._smLast;
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
      const ROLL = '#profile-modal .stat .val, #view-profile .stat .val, #view-profile .bigstat .val, #prof-stat-elo, .pb-me .val, [data-roll]';
      function rollProfile() {
        if (calm()) return;
        document.querySelectorAll('#profile-modal .stat .val, #view-profile .stat .val, #view-profile .bigstat .val').forEach((el) => {
          const m = NUM.exec(el.textContent.trim()); if (!m) return;
          const to = parseInt(m[2].replace(/,/g, ''), 10), from = /Lv/i.test(m[1]) ? 1 : 0; if (to <= from || Math.abs(to) > 1e7) return;
          el._smVal = to; roll(el, from, to, 750);
        });
      }
      new MutationObserver((list) => {
        if (calm()) return;
        const done = new Set();
        for (const m of list) {
          const el = m.target.nodeType === 3 ? m.target.parentElement : m.target;
          if (!el || done.has(el) || !el.matches || !el.matches(ROLL)) continue;
          done.add(el);
          const txt = el.textContent.trim(); if (txt === el._smLast) continue;
          const mm = NUM.exec(txt); if (!mm) continue;
          const to = parseInt(mm[2].replace(/,/g, ''), 10), from = el._smVal;
          el._smVal = to;
          if (from === undefined || from === to || Math.abs(to - from) > 1e6) continue;
          roll(el, from, to, 650);
          const r = el.getBoundingClientRect();
          if (r.width) { const d = document.createElement('div'); d.className = 'sm-delta'; d.textContent = (to > from ? '+' : '−') + Math.abs(to - from); d.style.color = to > from ? '#34D399' : '#FB7185'; d.style.left = (r.right + 6) + 'px'; d.style.top = (r.top - 2) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1150); }
        }
      }).observe(document.body, { childList: true, characterData: true, subtree: true });

      /* 9. the turn ring runs round the tag every frame (makeClock only updates 5 times a second) */
      let ringAt = null;
      window.smTurnRing = (end, total) => { ringAt = end ? { end, total } : null; if (ringAt && !calm()) requestAnimationFrame(ringLoop); if (!ringAt) document.querySelectorAll('.sm-ring').forEach((e) => { e.style.removeProperty('--turn-left'); e.classList.remove('sm-ring'); }); };
      function ringLoop() {
        if (!ringAt) return;
        const f = Math.max(0, (ringAt.end - Date.now()) / ringAt.total);
        document.querySelectorAll('.tg-tag.turn, .pl-tag.turn').forEach((e) => { e.classList.add('sm-ring'); e.style.setProperty('--turn-left', f.toFixed(4)); });
        if (f > 0) requestAnimationFrame(ringLoop);
      }

      /* 11. notices slide away instead of just fading */
      if (typeof window.showToast === 'function') {
        const toast0 = window.showToast;
        window.showToast = function () {
          const r = toast0.apply(this, arguments);
          const box = document.getElementById('toast-container'), el = box && box.lastElementChild;
          if (el && !calm()) setTimeout(() => el.classList.add('sm-toast-out'), 2250);
          return r;
        };
      }
    })();
