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
    return { ok: 1, pano: true, by: 'tester', at: 1, walk: [0, 1, 2].map((i) => ({ id: p.id + '_' + i, u: pic(['#8E7B5B', '#6B8E5B', '#5B6B8E'][i], i + 1, big), h: 90 })) }; };
})();
