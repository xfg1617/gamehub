    /* =========================================================================
       PROBLEM NOTES (Dec 9 2026, Inna: "see when something breaks for players")
       When a page error happens on a player's screen, remember it (which game, what kind of device, the error text, how
       many times) and send a short note to the server every 30 s / when the page closes (NET.reportErrors,
       backend/error-log.sql). Only the owner sees them: the "Problems" list on the Site stats page. Nothing the player
       typed, no names. Noise from browser add-ons and lost connections is skipped.
       ========================================================================= */
    (function errLog() {
      const NOISE = /ResizeObserver loop|^Script error\.?$|Load failed|Failed to fetch|NetworkError|network error|AbortError|The play\(\) request|play\(\) failed|NotAllowedError|user didn't interact|Connection problem|timed out|webkit-masked-url|chrome-extension:|moz-extension:|safari-extension:/i;
      const pend = {}; let count = 0, sent = 0;
      function device() {
        const u = navigator.userAgent || '';
        const os = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iOS' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS X/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : /Linux/.test(u) ? 'Linux' : 'Other';
        const br = /SamsungBrowser/.test(u) ? 'Samsung' : /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /CriOS|Chrome/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Other';
        const w = Math.min(screen.width || innerWidth, screen.height || innerHeight);
        const kind = /iPad/.test(u) || (/Android/.test(u) && !/Mobile/.test(u)) || (os === 'iOS' && w >= 700) ? 'Tablet' : (os === 'iOS' || os === 'Android') ? 'Phone' : 'Computer';
        return kind + ' · ' + os + ' ' + br;
      }
      const where = () => {
        try { return document.body.classList.contains('in-game') && typeof activeGame !== 'undefined' && activeGame ? activeGame : 'menu:' + (typeof activeView !== 'undefined' ? activeView : '?'); } catch (e) { return '?'; }
      };
      function note(msg, at) {
        msg = String(msg || '').replace(/\s+/g, ' ').trim(); if (!msg || NOISE.test(msg) || NOISE.test(at || '')) return;
        if (at) msg += ' @' + at;
        msg = msg.slice(0, 300);
        if (++count > 200) return;   // a broken loop: enough notes for this visit
        const g = where(), k = g + '|' + msg;
        (pend[k] = pend[k] || { g, d: device(), m: msg, n: 0 }).n++;
      }
      // the place in the code (file name + line:column), short: it tells the next session where to look
      const spot = (file, line, col) => { const f = String(file || '').split('/').pop().split('?')[0]; return f || line ? (f || 'page') + ':' + (line || 0) + ':' + (col || 0) : ''; };
      window.addEventListener('error', (e) => {
        if (!e || e.target && e.target !== window && !e.error && !e.message) return;   // a picture or sound that didn't load
        note((e.error && (e.error.name && e.error.name !== 'Error' ? e.error.name + ': ' : '') + e.error.message) || e.message, spot(e.filename, e.lineno, e.colno));
      });
      window.addEventListener('unhandledrejection', (e) => {
        const r = e && e.reason; if (!r) return;
        const m = r.message || (typeof r === 'string' ? r : ''); if (!m) return;
        const st = String(r.stack || '').split('\n').find((x) => /:\d+:\d+/.test(x)) || '', mm = st.match(/([^/\s(]*):(\d+):(\d+)\)?\s*$/);
        note('(promise) ' + m, mm ? spot(mm[1], mm[2], mm[3]) : '');
      });
      function flush() {
        const list = Object.values(pend); if (!list.length) return;
        if (typeof NET === 'undefined' || !NET.on || !NET.reportErrors || sent >= 30) return;
        Object.keys(pend).forEach((k) => delete pend[k]);
        sent += list.length;
        NET.reportErrors(list.slice(0, 10)).catch(() => {});
      }
      setInterval(flush, 30000);
      document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
      window.addEventListener('pagehide', flush);
      window.ERRLOG = { flush, pending: () => Object.values(pend), device };
    })();
