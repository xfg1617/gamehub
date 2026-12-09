    // ---------- Hands that always fit on one row (Dec 9 2026, Inna: "make sure I don't have to scroll in games") ----------
    // Computers only: when your cards would wrap onto a second row (8+ cards in Kaboom Cats / Uno), they overlap a little
    // instead, like a hand of real cards. Hovering a card lifts it (existing CSS), so every card can still be read and tapped.
    (function () {
      const HANDS = ['#kk-hand', '#cc-hand'];
      function fit(h) {
        const cs = [...h.children].filter((c) => c.offsetWidth); if (!cs.length) return;
        for (const c of cs) c.style.marginLeft = '';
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
      new MutationObserver((ms) => { if (ms.some((m) => m.target.closest && m.target.closest(HANDS.join(',')) || [...m.addedNodes].some((n) => n.querySelector && n.querySelector(HANDS.join(','))))) later(); })
        .observe(document.body, { childList: true, subtree: true });
      addEventListener('resize', later);
      window.fitHands = run;
    })();
