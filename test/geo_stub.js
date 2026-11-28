// Stand-in for the street-view server (Mapillary's picture host can't be reached from the test machine): made-up 360°
// pictures drawn on a canvas. window.__mlyNone = 1 -> no street anywhere; window.__mlyFailIds = ['s_x'] -> none there.
(() => {
  const pic = (col, n, big) => { const c = document.createElement('canvas'); c.width = big ? 2048 : 256; c.height = c.width / 2; const x = c.getContext('2d'), k = c.width / 2048;
    const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#7EC8F5'); g.addColorStop(0.5, '#DDEFFA'); g.addColorStop(0.5, col); g.addColorStop(1, '#333');
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 12; i++) { x.fillStyle = ['#C0392B', '#F5B041', '#2E86C1', '#27AE60'][i % 4]; x.fillRect((i * 170 + 30) * k, (300 + (i % 3) * 30) * k, 110 * k, (212 - (i % 3) * 30) * k);
      x.fillStyle = '#fff'; x.font = `bold ${60 * k}px sans-serif`; x.fillText(String(i * 30), (i * 170 + 40) * k, 420 * k); }
    x.fillStyle = '#000'; x.font = `bold ${90 * k}px sans-serif`; x.fillText('STEP ' + n, 860 * k, 640 * k); return c.toDataURL('image/jpeg', 0.6); };
  window.__mlyCalls = 0; window.__mlyAsked = [];
  window.__mlyAPI = async (p) => { window.__mlyCalls++; window.__mlyAsked.push(p.id);
    if (window.__mlyNone || (window.__mlyFailIds || []).includes(p.id)) return { ok: 0 };
    const big = !window.__mlySmall;
    if (window.__mlyFlat) return { ok: 1, pano: false, by: 'tester', at: 1, walk: [0, 1, 2].map((i) => ({ id: p.id + '_' + i, u: flat(i + 1, window.__mlyFlat), h: 90, r: window.__mlyFlat })) };
    return { ok: 1, pano: true, by: 'tester', at: 1, walk: [0, 1, 2].map((i) => ({ id: p.id + '_' + i, u: pic(['#8E7B5B', '#6B8E5B', '#5B6B8E'][i], i + 1, big), h: 90, r: 2 })) }; };
  // a flat street photo (r = width / height: 1.5 wide, 0.75 upright)
  const flat = (n, r) => { const c = document.createElement('canvas'); c.height = 800; c.width = Math.round(800 * r); const x = c.getContext('2d');
    x.fillStyle = '#9CC9EE'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#556'; x.fillRect(0, c.height * 0.55, c.width, c.height);
    x.fillStyle = '#C0392B'; x.fillRect(c.width * 0.1, c.height * 0.25, c.width * 0.25, c.height * 0.35); x.strokeStyle = '#000'; x.lineWidth = 10; x.strokeRect(5, 5, c.width - 10, c.height - 10);
    x.fillStyle = '#000'; x.font = 'bold 70px sans-serif'; x.fillText((r < 1 ? 'UPRIGHT ' : 'WIDE ') + n, 40, c.height * 0.85); return c.toDataURL('image/jpeg', 0.6); };
})();
