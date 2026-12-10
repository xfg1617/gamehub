/* =========================================================================
   CHRISTMAS TOUCH (Dec 9 2026, Inna approved prototypes/round20/gamehub-christmas.html)
   On from Dec 1 to Jan 6 (switches itself off after that). Menu pages only: body.xmas + CSS 9n-xmas.css.
   #xm-bg = a low-resolution night scene behind the page: twinkling stars, moon, Santa's sleigh now and then,
   shooting stars, swaying ornaments, snowy hills with lit trees, a cabin with smoke, light snowfall.
   Test overrides: window.__xmas = true/false, localStorage ps_xmas = 'on' / 'off'. Motion off under webdriver
   (one still frame) unless window.__xmasFx; off for "reduce motion".
   ========================================================================= */
(function () {
  function season() {
    if (window.__xmas != null) return !!window.__xmas;
    try { const o = localStorage.getItem('ps_xmas'); if (o === 'on') return true; if (o === 'off') return false; } catch (e) {}
    const d = new Date(), m = d.getMonth(), day = d.getDate();
    return m === 11 || (m === 0 && day <= 6);
  }
  if (!season()) return;
  const calm = () => (navigator.webdriver && !window.__xmasFx) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const P = 'shape-rendering="crispEdges"';
  const vi = () => window.LANG && LANG.code === 'vi';

  function decorate() {
    document.body.classList.add('xmas');
    if (!calm()) document.body.classList.add('xm-tw');
    const cap = (el) => { if (el && !el.querySelector(':scope > .xm-cap')) el.insertAdjacentHTML('afterbegin', '<i class="xm-cap xm-only" aria-hidden="true"></i>'); };
    cap(document.querySelector('#friends-banner .nh-l'));
    cap(document.querySelector('#friends-banner .nh-r'));
    cap(document.getElementById('jr-home'));
    cap(document.querySelector('.pb2-board'));
    const l = document.querySelector('#friends-banner .nh-l');
    if (l && !l.querySelector('.xm-holly')) {
      l.insertAdjacentHTML('beforeend', `<svg class="xm-holly xm-only" viewBox="0 0 18 12" ${P} aria-hidden="true"><path d="M1 4h2V2h2v2h2V3h2v3H8v2H6v1H4V7H2V6H1z" fill="#2FA866" stroke="#050E18" stroke-width=".7"/><path d="M17 4h-2V2h-2v2h-2V3H9v3h1v2h2v1h2V7h2V6h1z" fill="#2FA866" stroke="#050E18" stroke-width=".7"/><rect x="7" y="7" width="2" height="2" fill="#E0404F" stroke="#050E18" stroke-width=".5"/><rect x="9" y="8" width="2" height="2" fill="#E0404F" stroke="#050E18" stroke-width=".5"/><rect x="8" y="9.5" width="2" height="2" fill="#E0404F" stroke="#050E18" stroke-width=".5"/></svg>`);
      const h1 = l.querySelector('h1');
      if (h1) h1.insertAdjacentHTML('beforebegin', '<span class="xm-hi xm-only" data-no-tr></span>');
    }
    const hi = document.querySelector('.xm-hi'); if (hi) hi.textContent = vi() ? 'GIÁNG SINH VUI VẺ' : 'HAPPY HOLIDAYS';
    const logo = document.querySelector('.side-logo');
    if (logo && !logo.querySelector('.xm-hat')) logo.insertAdjacentHTML('afterbegin', `<svg class="xm-hat xm-only" viewBox="0 0 16 11" ${P} aria-hidden="true"><path d="M2 8V6h1V4h1V3h2V2h3V1h3v1h1v2h-1V3H9v1H8v1h2v1h2v2z" fill="#E0404F" stroke="#050E18" stroke-width=".7" stroke-linejoin="miter"/><path d="M9 3h1v1H9z" fill="#FF8A95"/><rect x="1" y="8" width="13" height="2.6" fill="#EEF5FB" stroke="#050E18" stroke-width=".7"/><rect x="12.6" y="3.4" width="2.6" height="2.6" fill="#EEF5FB" stroke="#050E18" stroke-width=".7"/></svg>`);
    const strip = document.getElementById('jr-home') || document.getElementById('friends-banner');
    if (strip && !document.querySelector('.xm-garland')) strip.insertAdjacentHTML('afterend', '<div class="xm-garland xm-only" aria-hidden="true"></div>');
    else if (strip && strip.nextElementSibling && !strip.nextElementSibling.classList.contains('xm-garland')) {
      const g = document.querySelector('.xm-garland'); if (g) strip.after(g);
    }
  }

  /* ---------- the moving night scene ---------- */
  const S = 3; let cv, c, W, H, stars = [], trees = [], baubles = [], flakes = [], shoot = null;
  let sl = { x: -80, y: 30, next: 4000, fly: false, t0: 0 };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function build() {
    W = cv.width = Math.ceil(innerWidth / S); H = cv.height = Math.ceil(innerHeight / S);
    const phone = innerWidth < 760;
    stars = Array.from({ length: phone ? 40 : 110 }, () => ({ x: rnd(0, W), y: rnd(0, H * .6), p: rnd(0, 6.28), v: rnd(.6, 1.8), b: Math.random() < .15 }));
    trees = []; for (let x = rnd(-6, 4); x < W + 10; x += rnd(14, 30)) trees.push({ x, h: rnd(8, 15) | 0 });
    const cols = ['#E0404F', '#FFD873', '#5BE38F', '#6FB6FF'], left = innerWidth >= 1024 ? 230 / S : 0;
    baubles = []; for (let x = left + 10; x < W - 56; x += rnd(26, 52)) baubles.push({ x, l: rnd(6, 22) | 0, c: cols[(Math.random() * 4) | 0], p: rnd(0, 6.28) });
    flakes = Array.from({ length: phone ? 22 : 45 }, () => ({ x: rnd(0, W), y: rnd(0, H), v: rnd(.06, .16), w: rnd(0, 6.28), s: Math.random() < .25 ? 2 : 1 }));
  }
  const hill = (x) => H - 9 - Math.sin(x * .021) * 3 - Math.sin(x * .053 + 1) * 2;
  function deer(x, y, f) {
    c.fillStyle = '#8A5A34'; c.fillRect(x, y, 6, 3); c.fillRect(x + 5, y - 2, 2, 2);
    c.fillStyle = '#D9B98A'; c.fillRect(x + 5, y - 4, 1, 2); c.fillRect(x + 7, y - 4, 1, 2);
    c.fillStyle = '#5A3A20'; const k = f ? 1 : 0; c.fillRect(x + k, y + 3, 1, 2); c.fillRect(x + 4 - k, y + 3, 1, 2);
  }
  function sleigh(x, y, t) {
    const f = ((t / 140) | 0) % 2;
    c.fillStyle = 'rgba(255,216,115,.6)';
    for (let i = 0; i < 14; i++) if ((i * 7 + ((t / 90) | 0)) % 3 === 0) c.fillRect(x - 4 - i * 3, y + 3 + Math.sin(i + t / 300) * 1.5, 1, 1);
    c.fillStyle = '#C9A24A'; c.fillRect(x + 6, y + 2, 32, 1);
    c.fillStyle = '#E0404F'; c.fillRect(x, y, 9, 4); c.fillRect(x - 1, y - 2, 2, 2);
    c.fillStyle = '#FFD873'; c.fillRect(x - 1, y + 4, 11, 1); c.fillRect(x + 9, y + 3, 1, 1);
    c.fillStyle = '#E0404F'; c.fillRect(x + 3, y - 4, 4, 4); c.fillStyle = '#F7F4EC'; c.fillRect(x + 4, y - 2, 2, 2); c.fillRect(x + 3, y - 5, 4, 1);
    c.fillStyle = '#6B4428'; c.fillRect(x + 1, y - 3, 2, 3);
    for (let i = 0; i < 3; i++) deer(x + 13 + i * 10, y + ((i + f) % 2), (f + i) % 2);
    c.fillStyle = ((t / 250) | 0) % 2 ? '#FF3B4F' : '#B3202E'; c.fillRect(x + 40, y - 2, 1, 1);
  }
  function frame(t, move) {
    c.clearRect(0, 0, W, H);
    const mx = W - 34, my = 18;
    c.fillStyle = 'rgba(255,240,200,.08)'; c.beginPath(); c.arc(mx, my, 13, 0, 7); c.fill();
    c.fillStyle = '#F4E9C8'; c.beginPath(); c.arc(mx, my, 7, 0, 7); c.fill(); c.fillStyle = '#0B1A2C'; c.beginPath(); c.arc(mx + 3, my - 2, 6, 0, 7); c.fill();
    stars.forEach((s) => { const a = .25 + .75 * Math.max(0, Math.sin(s.p + t / 1000 * s.v)); c.fillStyle = `rgba(238,245,251,${a.toFixed(2)})`; c.fillRect(s.x | 0, s.y | 0, 1, 1);
      if (s.b && a > .85) { c.fillStyle = 'rgba(238,245,251,.35)'; c.fillRect((s.x | 0) - 1, s.y | 0, 3, 1); c.fillRect(s.x | 0, (s.y | 0) - 1, 1, 3); } });
    if (move) {
      if (!shoot && Math.random() < .002) shoot = { x: rnd(W * .3, W), y: rnd(4, H * .3), t: 0 };
      if (shoot) { shoot.t++; for (let i = 0; i < 10; i++) { c.fillStyle = `rgba(255,255,255,${((1 - i / 10) * .8).toFixed(2)})`; c.fillRect((shoot.x - shoot.t * 2.4 + i * 2) | 0, (shoot.y + shoot.t * 1.2 - i) | 0, 1, 1); } if (shoot.t > 40) shoot = null; }
      if (!sl.fly && t > sl.next) { sl.fly = true; sl.x = -60; sl.y = rnd(14, H * .35); sl.t0 = t; }
      if (sl.fly) { sl.x += .55; sleigh(sl.x | 0, (sl.y + Math.sin((t - sl.t0) / 700) * 4) | 0, t); if (sl.x > W + 10) { sl.fly = false; sl.next = t + rnd(9000, 16000); } }
    }
    baubles.forEach((b) => { const sw = Math.sin(t / 900 + b.p) * 2.2, bx = (b.x + sw) | 0, by = b.l;
      c.fillStyle = 'rgba(201,214,226,.35)'; for (let y = 0; y < by; y++) c.fillRect((b.x + sw * y / by) | 0, y, 1, 1);
      c.fillStyle = '#9DB4CC'; c.fillRect(bx - 1, by, 3, 1);
      c.fillStyle = b.c; c.fillRect(bx - 2, by + 1, 5, 4); c.fillRect(bx - 1, by + 5, 3, 1);
      c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(bx - 1, by + 2, 1, 1); });
    c.fillStyle = '#122840'; for (let x = 0; x < W; x++) { const y = (hill(x * .7 + 40) - 6) | 0; c.fillRect(x, y, 1, H - y); }
    trees.forEach((tr, i) => { const y0 = hill(tr.x) | 0, x = tr.x | 0, h = tr.h;
      c.fillStyle = '#4A2E1A'; c.fillRect(x - 1, y0 - 3, 2, 3);
      for (let r = 0; r < h; r++) { const w = Math.round(r * .42) + 1; c.fillStyle = r % 4 === 0 ? '#2F7D50' : '#1F5E3A'; c.fillRect(x - w, y0 - 3 - h + r, w * 2, 1);
        if (r % 4 === 0 && r > 1) { c.fillStyle = '#B9CCDD'; c.fillRect(x - w, y0 - 3 - h + r, 2, 1); c.fillRect(x + w - 2, y0 - 3 - h + r, 2, 1); } }
      for (let k = 1; k < 5; k++) { const r = (h * k / 5) | 0, w = Math.round(r * .42), lx = x + ((k % 2) ? -w + 1 : w - 2), lit = (((t / 600) | 0) + k + i) % 3 !== 0;
        c.fillStyle = lit ? ['#FF6B78', '#FFD873', '#5BE38F', '#6FB6FF'][(k + i) % 4] : '#24486E'; c.fillRect(lx, y0 - 3 - h + r, 1, 1); }
      c.fillStyle = (((t / 700) | 0) + i) % 2 ? '#FFD873' : '#F5B041'; c.fillRect(x - 1, y0 - 4 - h, 2, 2); c.fillRect(x, y0 - 5 - h, 1, 4); });
    c.fillStyle = '#2E4C6C'; for (let x = 0; x < W; x++) { const y = hill(x) | 0; c.fillRect(x, y, 1, H - y); }
    c.fillStyle = '#6F8EAD'; for (let x = 0; x < W; x++) c.fillRect(x, hill(x) | 0, 1, 1);
    c.fillStyle = '#4A6A8A'; for (let x = 0; x < W; x += 2) c.fillRect(x, (hill(x) | 0) + 3, 1, 1);
    const cx0 = (W * .82) | 0, cy = hill(cx0) | 0;
    c.fillStyle = '#5A3A22'; c.fillRect(cx0, cy - 9, 16, 9); c.fillStyle = '#9DB4CC'; for (let i = 0; i < 6; i++) c.fillRect(cx0 - 2 + i, cy - 10 - i, 20 - i * 2, 1);
    c.fillStyle = '#4A2E1A'; c.fillRect(cx0 + 12, cy - 17, 3, 5);
    c.fillStyle = ((t / 1300) | 0) % 5 ? '#FFD873' : '#F5B041'; c.fillRect(cx0 + 3, cy - 6, 4, 3); c.fillStyle = '#2A1A0E'; c.fillRect(cx0 + 10, cy - 6, 3, 6);
    for (let i = 0; i < 5; i++) { const k = ((t / 60 + i * 22) % 110) / 110; c.fillStyle = `rgba(201,214,226,${(.5 * (1 - k)).toFixed(2)})`; c.fillRect((cx0 + 13 + Math.sin(k * 6 + i) * 2 + k * 6) | 0, (cy - 18 - k * 22) | 0, 2, 2); }
    c.fillStyle = 'rgba(238,245,251,.75)';
    flakes.forEach((f) => { if (move) { f.y += f.v; f.w += .02; if (f.y > H) { f.y = -2; f.x = rnd(0, W); } } c.fillRect(Math.round(f.x + Math.sin(f.w) * 1.5), Math.round(f.y), f.s, f.s); });
  }
  function start() {
    decorate();
    cv = document.createElement('canvas'); cv.id = 'xm-bg'; cv.setAttribute('aria-hidden', 'true');
    document.body.prepend(cv); c = cv.getContext('2d');
    build(); frame(3000, false);
    addEventListener('resize', () => { build(); frame(performance.now(), false); });
    document.addEventListener('ps-lang', decorate);
    setInterval(() => { if (!document.body.classList.contains('in-game')) decorate(); }, 1000);
    // inside a game, before it starts (how do you want to play / settings / the room): Christmas too
    const PRE = '#gs-body .su-modes, #gs-body .np-room, #gs-body #su-go';
    const pre = () => {
      const b = document.body, on = b.classList.contains('in-game') && !!document.querySelector(PRE);
      if (on !== b.classList.contains('xm-pre')) { b.classList.toggle('xm-pre', on); if (on) frame(performance.now(), false); }
      if (on) for (const el of document.querySelectorAll('#gs-body .su-modes, #gs-body #su-go, #gs-body .np-room-main, #gs-body .np-room-chat')) {
        const w = el.closest('.win'); if (w && !w.querySelector(':scope > .xm-cap')) w.insertAdjacentHTML('afterbegin', '<i class="xm-cap xm-pre-only" aria-hidden="true"></i>');
        const bar = w && w.querySelector(':scope > .winbar, :scope > .xm-cap + .winbar');
        if (bar && !bar.nextElementSibling?.classList.contains('xm-lights')) bar.insertAdjacentHTML('afterend', '<i class="xm-lights xm-pre-only" aria-hidden="true"></i>');
      }
    };
    setInterval(pre, 400); pre();
    if (calm()) return;
    let last = 0;
    const loop = (t) => {
      requestAnimationFrame(loop);
      if (t - last < (innerWidth < 760 ? 50 : 33)) return;
      if (document.hidden || (document.body.classList.contains('in-game') && !document.body.classList.contains('xm-pre'))) return;
      last = t; frame(t, true);
    };
    requestAnimationFrame(loop);
  }
  window.XMAS = { on: true, frame: (t, x) => { if (x != null) { sl.fly = true; sl.x = x; sl.y = 24; sl.t0 = 0; sl.next = 1e12; } frame(t, true); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
