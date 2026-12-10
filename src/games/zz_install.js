    /* =========================================================================
       INSTALL AS AN APP (Dec 10 2026, Inna: "install as app")
       On the live site (https) the page links manifest.webmanifest and registers sw.js (network first, so updates
       still arrive at once). "Install app" in the side menu (and the phone ☰ menu, which copies the side menu):
       Chrome / Edge / Android = the browser's own install box (beforeinstallprompt); iPhone / iPad Safari = a small
       pop-up showing Share → Add to Home Screen. Hidden when already running as the installed app, or where the
       browser can't install. Window.INSTALL for tests.
       ========================================================================= */
    (function () {
      const live = location.protocol === 'https:' || window.__installTest;
      const T = (en, vi) => (window.LANG && LANG.code === 'vi' ? vi : en);
      const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const safari = /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|Chrome/.test(navigator.userAgent);
      let ask = null;   // the browser's install box, kept until the player presses the button
      if (live) {
        if (!document.querySelector('link[rel="manifest"]')) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = '/manifest.webmanifest'; document.head.appendChild(l); }
        if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
      }
      window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; paint(); });
      window.addEventListener('appinstalled', () => { ask = null; paint(); if (typeof showToast === 'function') showToast(T('GameHub is installed! Find it with your other apps.', 'Đã cài GameHub! Bạn tìm nó cùng các ứng dụng khác nhé.'), 'success'); });
      const can = () => live && !standalone() && (ask || (ios && safari));
      function paint() {
        let b = document.getElementById('nav-install');
        if (!can()) { if (b) b.remove(); return; }
        if (!b) {
          const after = document.getElementById('nav-discord'); if (!after) return;
          b = document.createElement('button'); b.id = 'nav-install'; b.className = 'side-link'; b.setAttribute('data-no-tr', '');
          b.setAttribute('onclick', 'INSTALL.install()');   // an attribute, so the phone ☰ menu's copy works too
          after.after(b);
        }
        b.innerHTML = `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4" y="1" width="8" height="14"/><rect x="5" y="2" width="6" height="10" fill="#050E18"/><rect x="7" y="13" width="2" height="1" fill="#050E18"/><rect x="7" y="4" width="2" height="5"/><rect x="6" y="8" width="4" height="1"/><rect x="7" y="9" width="2" height="1"/></svg> ${T('Install app', 'Cài ứng dụng')}`;
      }
      async function install() {
        if (typeof SFX !== 'undefined') SFX.play('click');
        if (ask) { const a = ask; ask = null; try { await a.prompt(); await a.userChoice; } catch (e) {} paint(); return; }
        // iPhone / iPad: Safari has no install box, so show where the button is
        const box = document.createElement('div');
        box.className = 'fixed inset-0 bg-black/70 z-[95] flex items-end sm:items-center justify-center p-4'; box.id = 'ins-pop';
        box.innerHTML = `<div class="win ins-win" data-no-tr><div class="winbar amber"><span>${T('INSTALL GAMEHUB', 'CÀI GAMEHUB')}</span><button class="ins-x" aria-label="Close">✕</button></div>
          <div class="p-5 space-y-3 text-sm">
            <p>${T('Put GameHub on your home screen and open it like an app: full screen, one tap away.', 'Đưa GameHub ra màn hình chính và mở như một ứng dụng: toàn màn hình, chỉ một chạm.')}</p>
            <ol class="ins-steps"><li><span class="ins-ic"><svg viewBox="0 0 16 16" fill="currentColor"><rect x="7" y="1" width="2" height="9"/><rect x="5" y="3" width="2" height="2"/><rect x="9" y="3" width="2" height="2"/><rect x="3" y="7" width="2" height="8"/><rect x="11" y="7" width="2" height="8"/><rect x="3" y="13" width="10" height="2"/></svg></span>${T('Tap the <b>Share</b> button at the bottom (or top) of Safari.', 'Chạm nút <b>Chia sẻ</b> ở dưới (hoặc trên) Safari.')}</li>
              <li><span class="ins-ic">＋</span>${T('Scroll down and tap <b>Add to Home Screen</b>.', 'Kéo xuống và chạm <b>Thêm vào MH chính</b>.')}</li>
              <li><span class="ins-ic">✓</span>${T('Tap <b>Add</b>. GameHub now sits with your apps.', 'Chạm <b>Thêm</b>. GameHub giờ nằm cùng các ứng dụng của bạn.')}</li></ol>
            <button class="btn-game btn-amber w-full py-2.5 ins-ok">${T('Got it', 'Đã hiểu')}</button></div></div>`;
        const close = () => box.remove();
        box.onclick = (e) => { if (e.target === box || e.target.closest('.ins-x, .ins-ok')) close(); };
        document.body.appendChild(box);
      }
      document.addEventListener('ps-lang', paint);
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
      setTimeout(paint, 1500);
      window.INSTALL = { can, install, paint, get ask() { return ask; }, set ask(v) { ask = v; } };
    })();
