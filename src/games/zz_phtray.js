/* PHONE TRAY (Dec 9 2026, Inna approved prototypes/round19/phone/sheets.*)
   On phones (<= 640 px) panels you only check now and then (players, notebook, cards, trade, characters)
   leave the page and slide up from a small bar at the bottom. Nothing is moved in the page: the panel just
   gets the class .ph-sheet (fixed, off screen) and .open slides it up, so games can redraw it as usual. */
(() => {
  const PIX = {
    note: ['#F5B041', '0111111111100|0100000000110|0101111110110|0100000000110|0101111100110|0100000000110|0101111110110|0100000000110|0111111111110'],
    ppl: ['#2DD4BF', '0011000001100|0111100011110|0111100011110|0011000001100|0000000000000|0111110111110|1111111111111|1111111111111'],
    res: ['#34D399', '0000011100000|0000111110000|0001111111000|0000011100000|0000011100000|0011111111100|0111111111110|0111111111110'],
    crown: ['#F5B041', '1000010000100|1100111001100|1111111111100|1111111111100|1111111111100|0111111111000|0111111111000|0111111111000'],
  };
  const icon = (k) => { const [c, rows] = PIX[k]; let s = '<svg viewBox="0 0 13 10" aria-hidden="true">'; rows.split('|').forEach((r, y) => [...r].forEach((b, x) => { if (b === '1') s += `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`; })); return s + '</svg>'; };
  const vi = () => window.LANG && LANG.code === 'vi';
  const W = { Notebook: 'Sổ tay', Players: 'Người chơi', Cards: 'Thẻ bài', Trade: 'Đổi bài', Characters: 'Nhân vật', Table: 'Bàn', Close: 'Đóng',
    PLAYERS: 'NGƯỜI CHƠI', 'PLAYERS & CASH': 'NGƯỜI CHƠI & TIỀN', TRADE: 'ĐỔI BÀI' };
  const T = (s) => (vi() && W[s]) || s;
  // game id -> [selector inside #gs-body, button label, icon, title shown on the panel ('' = the panel has its own)]
  const CFG = {
    manor: [['.win:has(#mm-note)', 'Notebook', 'note', ''], ['#mm-players', 'Players', 'ppl', 'PLAYERS']],
    tycoon: [['#ty-players', 'Players', 'ppl', 'PLAYERS & CASH']],
    isles: [['#fi-players', 'Players', 'ppl', 'PLAYERS'], ['.win:has(#fi-res)', 'Cards', 'res', ''], ['#fi-trade', 'Trade', 'note', 'TRADE']],
    tunnel: [['.win:has(#tt-players)', 'Players', 'ppl', '']],
    guild: [['.win:has(#gm-roles)', 'Characters', 'crown', ''], ['#gm-towns', 'Players', 'ppl', 'PLAYERS']],
    poker: [['.win:has(#pk-place)', 'Table', 'note', '']],
  };
  window.PH_TRAY_CFG = CFG;
  let g = null, els = [], openI = -1, tray = null, dim = null;
  function teardown() {
    els.forEach((e) => e && e.classList.remove('ph-sheet', 'open'));
    tray && tray.remove(); dim && dim.remove(); tray = dim = null; els = []; openI = -1; g = null;
    document.body.classList.remove('ph-trayed');
  }
  function paint() {
    if (!tray) return;
    tray.innerHTML = CFG[g].map(([, lab, ic], i) => { const on = i === openI; return `<button type="button" data-i="${i}" class="${on ? 'on' : ''}">${on ? '✕<span>' + T('Close') + '</span>' : icon(ic) + '<span>' + T(lab) + '</span>'}</button>`; }).join('');
  }
  function close() { openI = -1; sync(); paint(); }
  function sync() {
    const cfg = CFG[g];
    els = cfg.map(([sel, , , title], i) => {
      const e = document.querySelector('#gs-body ' + sel);
      if (e) {
        if (!e.classList.contains('ph-sheet')) e.classList.add('ph-sheet');
        if (title && e.dataset.phTitle !== T(title)) e.dataset.phTitle = T(title);
        e.classList.toggle('open', i === openI);
      }
      return e;
    });
    if (dim) dim.classList.toggle('on', openI >= 0);
    if (tray) tray.querySelectorAll('button').forEach((b, i) => { b.style.visibility = els[i] ? '' : 'hidden'; });
  }
  function check() {
    const b = document.body, want = innerWidth <= 640 && b.classList.contains('in-game') && CFG[b.dataset.game] ? b.dataset.game : null;
    if (want !== g) { teardown(); if (!want) return; g = want; }
    if (!g) return;
    if (!tray) {
      b.classList.add('ph-trayed');
      dim = document.createElement('div'); dim.id = 'ph-dim'; b.appendChild(dim); dim.onclick = close;
      tray = document.createElement('div'); tray.id = 'ph-tray'; tray.setAttribute('data-no-tr', ''); b.appendChild(tray);
      tray.onclick = (ev) => { const bt = ev.target.closest('button'); if (!bt) return; const i = +bt.dataset.i; openI = openI === i ? -1 : i; try { SFX.play('click'); } catch (e) {} sync(); paint(); };
      paint();
    }
    sync();
  }
  window.phTrayOpen = (i) => { check(); if (!g) return; openI = i; sync(); paint(); };
  window.phTrayCheck = check;
  let q = 0;
  const later = () => { if (q) return; q = requestAnimationFrame(() => { q = 0; check(); }); };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-game'] });
  addEventListener('resize', later);
  document.addEventListener('ps-lang', () => { if (g) { paint(); sync(); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && openI >= 0) close(); });
})();
