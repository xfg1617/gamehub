// SAMPLE: phone tray. Panels you only check now and then slide up from a bottom bar.
(() => {
  const PIX = {
    note: ['#F5B041', '0111111111100|0100000000110|0101111110110|0100000000110|0101111100110|0100000000110|0101111110110|0100000000110|0111111111110'],
    ppl: ['#2DD4BF', '0011000001100|0111100011110|0111100011110|0011000001100|0000000000000|0111110111110|1111111111111|1111111111111'],
    res: ['#34D399', '0000011100000|0000111110000|0001111111000|0000011100000|0000011100000|0011111111100|0111111111110|0111111111110'],
  };
  const icon = (k) => { const [c, rows] = PIX[k]; let s = '<svg viewBox="0 0 13 10">'; rows.split('|').forEach((r, y) => [...r].forEach((b, x) => { if (b === '1') s += `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`; })); return s + '</svg>'; };
  const CFG = {
    manor: [['.win:has(#mm-note)', 'Notebook', 'note', ''], ['#mm-players', 'Players', 'ppl', 'PLAYERS']],
    tycoon: [['#ty-players', 'Players', 'ppl', 'PLAYERS & CASH']],
    isles: [['#fi-players', 'Players', 'ppl', 'PLAYERS'], ['.win:has(#fi-res)', 'Cards', 'res', ''], ['#fi-trade', 'Trade', 'note', 'TRADE']],
    tunnel: [['.win:has(#tt-players)', 'Players', 'ppl', '']],
  };
  window.phTray = (g) => {
    document.getElementById('ph-tray')?.remove(); document.getElementById('ph-dim')?.remove();
    const cfg = CFG[g]; if (!cfg || innerWidth > 640) return;
    document.body.classList.add('ph-trayed');
    const dim = document.createElement('div'); dim.id = 'ph-dim'; document.body.appendChild(dim);
    const tray = document.createElement('div'); tray.id = 'ph-tray'; document.body.appendChild(tray);
    const els = cfg.map(([sel, , , title]) => { const e = document.querySelector('#gs-body ' + sel); if (e) { e.classList.add('ph-sheet'); if (title) e.dataset.phTitle = title; } return e; });
    const close = () => { els.forEach((e) => e && e.classList.remove('open')); dim.classList.remove('on'); paint(); };
    function paint() { tray.innerHTML = cfg.map(([, lab, ic], i) => { const on = els[i] && els[i].classList.contains('open'); return `<button data-i="${i}" class="${on ? 'on' : ''}">${on ? '✕<span>Close</span>' : icon(ic) + '<span>' + lab + '</span>'}</button>`; }).join(''); }
    tray.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; const e = els[+b.dataset.i]; const was = e.classList.contains('open'); close(); if (!was) { e.classList.add('open'); dim.classList.add('on'); } paint(); };
    dim.onclick = close;
    paint();
    window.phTrayOpen = (i) => { els[i].classList.add('open'); dim.classList.add('on'); paint(); };
  };
})();
