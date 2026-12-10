    // ---------- Hands that always fit on one row (Dec 9 2026, Inna: "make sure I don't have to scroll in games") ----------
    // Computers only: when your cards would wrap onto a second row (8+ cards in Kaboom Cats / Uno), they overlap a little
    // instead, like a hand of real cards. Hovering a card lifts it (existing CSS), so every card can still be read and tapped.
    (function () {
      const HANDS = ['#kk-hand', '#cc-hand', '#fb-hand > div:last-child'];
      function fit(h) {
        const cs = [...h.children].filter((c) => c.offsetWidth); if (!cs.length) return;
        for (const c of cs) c.style.marginLeft = '';
        // Bullshit on phones (Dec 10 2026): one overlapping row, at least 17 px of each card showing (the rest swipes)
        if (innerWidth <= 640 && h.parentElement && h.parentElement.id === 'fb-hand') {
          const w = cs[0].offsetWidth, avail = (h.parentElement.clientWidth || innerWidth) - 12, n = cs.length;
          const tot = cs.reduce((s, c) => s + c.offsetWidth, 0) + 5 * (n - 1);
          if (n > 1 && tot > avail) { const ov = Math.min(w - 17, (tot - avail) / (n - 1)); cs.forEach((c, i) => { if (i) c.style.marginLeft = -Math.ceil(ov) + 'px'; }); }
          return;
        }
        if (innerWidth < 1024) { h.style.flexWrap = ''; return; }
        const gap = parseFloat(getComputedStyle(h).columnGap) || 0, avail = h.clientWidth - 8;
        const tot = cs.reduce((s, c) => s + c.offsetWidth, 0) + gap * (cs.length - 1);
        if (tot <= avail) { h.style.flexWrap = ''; return; }
        h.style.flexWrap = 'nowrap';
        const ov = (tot - avail) / (cs.length - 1);
        cs.forEach((c, i) => { if (i) c.style.marginLeft = -Math.ceil(ov) + 'px'; c.style.position = c.style.position || 'relative'; });
      }
      let q = 0;
      const run = () => { q = 0; for (const s of HANDS) { const h = document.querySelector(s); if (h) fit(h); } };
      const later = () => { if (!q) q = requestAnimationFrame(run); };
      const WATCH = HANDS.join(',') + ', #fb-hand';
      new MutationObserver((ms) => { if (ms.some((m) => m.target.closest && m.target.closest(WATCH) || [...m.addedNodes].some((n) => n.querySelector && n.querySelector(WATCH)))) later(); })
        .observe(document.body, { childList: true, subtree: true });
      addEventListener('resize', later);
      window.fitHands = run;
    })();

    // ---------- Poker on phones (Dec 9 2026): the whole table (seats, shared cards, your cards) is scaled down to the
    // space between the top bar and the betting bar, so short phones never scroll and the bar never covers your cards ----------
    (function () {
      let q = 0;
      function fit() {
        q = 0;
        const t = document.getElementById('pk-table'), ring = t && t.querySelector('.ring4'); if (!ring) return;
        if (innerWidth > 640 || document.body.dataset.game !== 'poker') { ring.style.transform = ''; return; }
        const pad = parseFloat(getComputedStyle(t).paddingBottom) || 0;
        const avail = t.getBoundingClientRect().bottom - pad - (ring.getBoundingClientRect().top), need = ring.offsetHeight;
        const k = need > 0 ? Math.min(1, avail / need) : 1;
        ring.style.transformOrigin = 'top center';
        ring.style.transform = k < 0.995 ? `scale(${k.toFixed(3)})` : '';
      }
      const later = () => { if (!q) q = requestAnimationFrame(fit); };
      new MutationObserver((ms) => { if (document.body.dataset.game === 'poker' && innerWidth <= 640 && ms.some((m) => m.target.closest && m.target.closest('#pk-table, #game-root'))) later(); })
        .observe(document.body, { childList: true, subtree: true });
      addEventListener('resize', later);
      window.fitPokerPhone = fit;
    })();
