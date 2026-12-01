/* Case Files · BIG CASE "Gold on New Year's Eve" / "Vàng Đêm Giao Thừa" (Dec 2026, Inna: a long case, Vietnamese style).
   Our own story, set at Tết in an old family villa in Đà Lạt. Three chapters (the night · the morning of mùng 1 · the
   afternoon), progress is saved, the lab is slow (results come back next chapter), and some things are locked with codes
   the other detective has to find. REPLAYABLE: make({v, off, code}) builds one version: v picks who did it (each has their
   own way and reason), off nudges the times. Every text is written in English and Vietnamese (L(en, vi)).
   Please don't write the solutions anywhere else (Inna plays these cases). */
window.CASE_DEFS = window.CASE_DEFS || [];
window.CASE_DEFS.push((face, L, kit) => {
  const VI = L('en', 'vi') === 'vi';
  const { R, INK } = kit || {};
  const PEOPLE = {
    khoa: { name: 'Trần Văn Khoa', short: 'Khoa', role: L('Eldest son, 52 · navy jacket', 'Con trai cả, 52 tuổi · áo khoác xanh than'), col: ['#2A2A2A', '#D9A07A', '#24365C'], art: face('#2A2A2A', '#D9A07A', '#24365C', 'short') },
    hanh: { name: 'Lê Thị Hạnh', short: 'Hạnh', role: L('Khoa\'s wife, runs the homestay, 49 · maroon áo dài', 'Vợ anh Khoa, quản lý homestay, 49 tuổi · áo dài đỏ đô'), col: ['#1B1B1B', '#E8B48C', '#7A2E3A'], art: face('#1B1B1B', '#E8B48C', '#7A2E3A', 'bun') },
    duc: { name: 'Trần Minh Đức', short: 'Đức', role: L('Grandson, back from Saigon, 24 · yellow hoodie', 'Cháu nội, từ Sài Gòn về, 24 tuổi · áo hoodie vàng'), col: ['#1B1B1B', '#E3A988', '#E9C46A'], art: face('#1B1B1B', '#E3A988', '#E9C46A', 'short') },
    bao: { name: 'Phạm Quốc Bảo', short: 'Bảo', role: L('Lan\'s fiancé, 30 · white shirt', 'Chồng sắp cưới của Lan, 30 tuổi · áo sơ mi trắng'), col: ['#3E2614', '#D9A07A', '#F1EEE6'], art: face('#3E2614', '#D9A07A', '#F1EEE6', 'short') },
    tu: { name: L('Uncle Tư', 'Ông Tư'), short: L('Tư', 'Ô. Tư'), role: L('Caretaker of the villa for 30 years, 66 · brown jacket', 'Trông coi biệt thự 30 năm, 66 tuổi · áo khoác nâu'), col: ['#C9CED6', '#C68A62', '#7A5232'], art: face('#C9CED6', '#C68A62', '#7A5232', 'bald') },
    ba: { name: L('Grandma Mai', 'Bà Mai'), short: L('Grandma', 'Bà'), role: L('The family\'s grandmother, 78 (it is her gold)', 'Bà nội, 78 tuổi (chủ số vàng)'), col: ['#EDEDED', '#E3A988', '#2B6FA8'], art: face('#EDEDED', '#E3A988', '#2B6FA8', 'bun') },
    lan: { name: 'Trần Ngọc Lan', short: 'Lan', role: L('Granddaughter, the bride-to-be, 26 · red áo dài', 'Cháu gái, cô dâu tương lai, 26 tuổi · áo dài đỏ'), col: ['#1B1B1B', '#F1C6A0', '#D2382C'], art: face('#1B1B1B', '#F1C6A0', '#D2382C', 'long') },
    sau: { name: L('Uncle Sáu (neighbour)', 'Chú Sáu (hàng xóm)'), short: L('Sáu', 'Chú Sáu'), role: L('The neighbour across the lane, 60', 'Hàng xóm bên kia hẻm, 60 tuổi'), col: ['#5A5A5A', '#C68A62', '#3A7D44'], art: face('#5A5A5A', '#C68A62', '#3A7D44', 'short') },
    thao: { name: L('Út Thảo', 'Út Thảo'), short: 'Thảo', role: L('The homestay\'s young helper, 20', 'Người giúp việc của homestay, 20 tuổi'), col: ['#1B1B1B', '#C68A62', '#2DD4BF'], art: face('#1B1B1B', '#C68A62', '#2DD4BF', 'long'), ch: 2 },
  };
  const SUSPECTS = ['khoa', 'hanh', 'duc', 'bao', 'tu'];
  const VARIANTS = ['khoa', 'hanh', 'duc', 'bao', 'tu'];
  const HOW = [['chest', L('Locked it in the old chest in the attic', 'Khóa trong cái rương cũ trên gác xép')], ['greenhouse', L('Buried it under a strawberry bed in the greenhouse', 'Chôn dưới luống dâu trong nhà kính')],
    ['banhchung', L('Wrapped it in dong leaves like a bánh chưng and left it in the pile by the wood fire', 'Gói bằng lá dong như cái bánh chưng, để lẫn vào đống bánh cạnh bếp củi')],
    ['quat', L('Buried it in the pot of the Tết kumquat tree on the rooftop', 'Chôn trong chậu cây quất ngày Tết trên sân thượng')], ['tank', L('Sank it in a sealed bag in the rooftop water tank', 'Bỏ túi kín, thả chìm trong bồn nước trên sân thượng')],
    ['altar', L('Never moved it: it is still hidden somewhere in the altar room', 'Không mang đi đâu: vẫn giấu đâu đó trong phòng thờ')]];
  const WHY = [['farm', L('To pay the bank loan on a failed coffee farm', 'Để trả nợ ngân hàng vì vườn cà phê thất bát')], ['books', L('To cover money secretly taken from the homestay accounts', 'Để lấp số tiền đã lén lấy từ sổ sách homestay')],
    ['loan', L('To pay a loan shark who set a deadline right after Tết', 'Để trả nợ tín dụng đen bị đòi ngay sau Tết')], ['sinhle', L('Ashamed his family could not afford the wedding gold', 'Xấu hổ vì nhà mình không lo nổi vàng cưới')],
    ['home', L('Afraid of losing his home when the villa is sold', 'Sợ mất chỗ ở khi biệt thự bị bán')], ['luck', L('Believed giving gold away at Tết brings bad luck', 'Tin rằng cho vàng đi ngày Tết sẽ mất lộc')]];

  // ---------- pictures for the things in this house (our own art) ----------
  const ART = R ? {
    altar: (x, y, w, h) => R(x, y + h * 0.45, w, h * 0.55, '#7A2E1E') + R(x + 6, y + h * 0.55, w - 12, h * 0.16, '#5A1E12', 2) + R(x + w * 0.42, y + h * 0.6, w * 0.16, 6, '#C9A227', 1) + R(x - 6, y + h * 0.4, w + 12, 10, '#9A3A22')
      + R(x + w * 0.38, y + h * 0.05, w * 0.24, h * 0.3, '#C9A227') + R(x + w * 0.41, y + h * 0.08, w * 0.18, h * 0.24, '#F1E7CF', 2) + R(x + w * 0.1, y + h * 0.15, 8, h * 0.25, '#D2382C', 1) + R(x + w * 0.86, y + h * 0.15, 8, h * 0.25, '#D2382C', 1)
      + R(x + w * 0.1 + 2, y + h * 0.1, 4, 8, '#F5B041', 0) + R(x + w * 0.86 + 2, y + h * 0.1, 4, 8, '#F5B041', 0) + R(x + w * 0.24, y + h * 0.25, 20, h * 0.15, '#B0362A', 1) + R(x + w * 0.68, y + h * 0.27, 24, h * 0.13, '#E9C46A', 1),
    keybox: (x, y, w, h) => R(x, y, w, h, '#6B4423') + R(x + 5, y + 5, w - 10, h - 10, '#3E2614', 2) + Array.from({ length: 6 }, (_, i) => R(x + 10 + (i % 3) * (w - 20) / 3, y + 12 + Math.floor(i / 3) * (h - 20) / 2, 6, 14, i === 1 ? '#C9A227' : '#C0C7D0', 1)).join(''),
    tv: (x, y, w, h) => R(x, y, w, h * 0.8, '#1B1B1B') + R(x + 6, y + 6, w - 12, h * 0.8 - 12, '#2B4C7A', 0) + R(x + w * 0.4, y + h * 0.8, w * 0.2, h * 0.2, '#2A2A2A'),
    sofa: (x, y, w, h) => R(x, y + h * 0.3, w, h * 0.5, '#8A5A2B') + R(x, y, w, h * 0.35, '#A0703A') + R(x - 6, y + h * 0.2, 12, h * 0.6, '#6B4423') + R(x + w - 6, y + h * 0.2, 12, h * 0.6, '#6B4423'),
    quat: (x, y, w, h) => R(x + w * 0.25, y + h * 0.7, w * 0.5, h * 0.3, '#B0503A') + R(x + w * 0.1, y, w * 0.8, h * 0.72, '#3A7D44') + Array.from({ length: 9 }, (_, i) => R(x + w * (0.18 + (i * 0.083) % 0.62), y + h * (0.1 + ((i * 37) % 50) / 100), 7, 7, '#F5A623', 1)).join('') + R(x + w * 0.35, y + h * 0.3, 10, 14, '#D2382C', 1),
    dao: (x, y, w, h) => R(x + w * 0.3, y + h * 0.75, w * 0.4, h * 0.25, '#B0503A') + `<path d="M${x + w / 2},${y + h * 0.75} L${x + w / 2},${y + h * 0.3} M${x + w / 2},${y + h * 0.45} L${x + w * 0.2},${y + h * 0.15} M${x + w / 2},${y + h * 0.4} L${x + w * 0.82},${y + h * 0.1}" stroke="#4B2E1E" stroke-width="5"/>` + Array.from({ length: 12 }, (_, i) => R(x + w * (0.12 + (i * 0.071) % 0.76), y + h * (0.05 + ((i * 29) % 45) / 100), 7, 7, '#F7A1C4', 1)).join(''),
    fire: (x, y, w, h) => R(x, y + h * 0.75, w, h * 0.25, '#5A5A5A') + R(x + w * 0.15, y + h * 0.2, w * 0.7, h * 0.55, '#6B7A8C') + R(x + w * 0.1, y + h * 0.15, w * 0.8, 10, '#4A5562') + R(x + w * 0.2, y + h * 0.78, w * 0.6, h * 0.1, '#F5A623', 0) + R(x + w * 0.3, y + h * 0.82, w * 0.4, h * 0.08, '#D2382C', 0),
    banhpile: (x, y, w, h) => Array.from({ length: 7 }, (_, i) => R(x + (i % 4) * (w / 4.2) + (Math.floor(i / 4) ? w / 8 : 0), y + h - (Math.floor(i / 4) + 1) * (h / 2.2), w / 4.4, h / 2.4, '#3A7D44', 2) + R(x + (i % 4) * (w / 4.2) + (Math.floor(i / 4) ? w / 8 : 0) + w / 9, y + h - (Math.floor(i / 4) + 1) * (h / 2.2), 3, h / 2.4, '#C9A27A', 0)).join(''),
    gen: (x, y, w, h) => R(x, y + h * 0.15, w, h * 0.7, '#B0362A') + R(x + 8, y + h * 0.25, w * 0.45, h * 0.4, '#2A2A2A', 2) + R(x + w * 0.62, y + h * 0.25, w * 0.28, h * 0.12, '#C0C7D0', 1) + R(x + w * 0.62, y + h * 0.45, 12, 12, '#F5B041', 1) + R(x + 6, y + h * 0.85, 14, h * 0.15, '#2A2A2A') + R(x + w - 20, y + h * 0.85, 14, h * 0.15, '#2A2A2A'),
    jar: (x, y, w, h) => `<ellipse cx="${x + w / 2}" cy="${y + h * 0.55}" rx="${w / 2}" ry="${h * 0.45}" fill="#8A5A2B" stroke="${INK}" stroke-width="3"/>` + R(x + w * 0.2, y, w * 0.6, h * 0.14, '#6B4423'),
    beds: (x, y, w, h) => [0, 1, 2].map((r) => R(x, y + r * h / 3, w, h / 3 - 8, '#5A3A22') + Array.from({ length: 7 }, (_, i) => R(x + 10 + i * (w - 20) / 7, y + r * h / 3 + 4, 14, 10, '#3A7D44', 1) + R(x + 16 + i * (w - 20) / 7, y + r * h / 3 + 12, 5, 5, '#D2382C', 0)).join('')).join(''),
    chest: (x, y, w, h) => R(x, y + h * 0.3, w, h * 0.7, '#7A4A22') + R(x, y, w, h * 0.32, '#8A5A2B') + R(x + w * 0.44, y + h * 0.25, w * 0.12, h * 0.2, '#C9A227', 1) + [0.2, 0.8].map((f) => R(x + w * f - 4, y, 8, h, '#3E2614', 0)).join(''),
    tank: (x, y, w, h) => R(x, y + h * 0.15, w, h * 0.75, '#C0C7D0') + R(x - 4, y + h * 0.08, w + 8, 12, '#9AA6A0') + Array.from({ length: 4 }, (_, i) => `<path d="M${x},${y + h * (0.3 + i * 0.15)} L${x + w},${y + h * (0.3 + i * 0.15)}" stroke="#9AA6A0" stroke-width="2"/>`).join('') + R(x + 10, y + h * 0.9, 10, h * 0.1, '#5A5A5A') + R(x + w - 20, y + h * 0.9, 10, h * 0.1, '#5A5A5A'),
    calendar: (x, y, w, h) => R(x, y, w, h, '#F7F4EC') + R(x, y, w, h * 0.25, '#D2382C') + Array.from({ length: 12 }, (_, i) => R(x + 6 + (i % 4) * (w - 12) / 4, y + h * 0.35 + Math.floor(i / 4) * (h * 0.6 / 3), 6, 5, '#9DB4CC', 0)).join(''),
    tracks: (x, y, w, h) => Array.from({ length: 8 }, (_, i) => R(x + i * w / 8, y + h * (i % 2 ? 0.55 : 0.2), 14, 22, '#8A3A1E', 0)).join(''),
    bundle: (x, y, w, h) => R(x, y, w, h, '#B0362A') + `<path d="M${x},${y} L${x + w},${y + h} M${x + w},${y} L${x},${y + h}" stroke="#7A1E12" stroke-width="2"/>`,
  } : {};

  function make(cfg) {
    const V = VARIANTS[cfg.v % VARIANTS.length], off = cfg.off || 0;
    const B = 213 + off * 2, W = B + 5;            // minutes after 8:00 pm: the power goes out at B, the drawer is opened at W
    const on = (k, a, b) => (V === k ? a : b);
    const fmt = (m) => { const t = 20 * 60 + m, h = Math.floor(t / 60) % 24, mm = String(t % 60).padStart(2, '0');
      return VI ? `${String(h).padStart(2, '0')}:${mm}` : `${h % 12 === 0 ? 12 : h % 12}:${mm} ${h >= 12 ? 'pm' : 'am'}`; };
    const HIDE = { khoa: 'quat', hanh: 'chest', duc: 'tank', bao: 'banhchung', tu: 'greenhouse' }[V];
    const KEY = { who: V, how: HIDE, why: { khoa: 'farm', hanh: 'books', duc: 'loan', bao: 'sinhle', tu: 'home' }[V] };
    const DARK = ['khoa', 'hanh', 'tu'].includes(V);

    // ---------- where everyone was (0 = 8:00 pm, 300 = 1:00 am). [minute, place, x 0-1, carrying: L = light, G = red bundle] ----------
    // camera places: san = front courtyard (door .05, bánh chưng fire .4, kumquat .65, gate .92); hl = ground-floor hallway (living room .02,
    // altar room door .3, office door .55, stairs .75, back door .97); sau = back garden (back door .03, generator shed .3, storeroom .55, greenhouse .78)
    const S = {
      ba: [[0, 'khach', 0.5], [150, 'hl', 0.05], [151, 'hl', 0.3], [152, 'tho', 0.5], [158, 'hl', 0.3], [159, 'hl', 0.05], [160, 'khach', 0.5], [238, 'san', 0.05], [239, 'san', 0.55], [262, 'san', 0.05], [263, 'khach', 0.5], [285, 'phong', 0.5]],
      lan: [[0, 'khach', 0.5], [110, 'san', 0.05], [111, 'san', 0.45], [140, 'san', 0.05], [141, 'khach', 0.5], [238, 'san', 0.05], [239, 'san', 0.62], [262, 'khach', 0.5], [290, 'phong', 0.5]],
      thao: [[0, 'bep', 0.5], [70, 'khach', 0.5], [100, 'bep', 0.5], [200, 'hl', 0.02], [201, 'hl', 0.55], [202, 'vp', 0.5], [204, 'hl', 0.55], [205, 'hl', 0.02], [206, 'bep', 0.5],
        [B + 6, 'hl', 0.02, 'L'], [B + 8, 'hl', 0.45, 'L'], [B + 9, 'vp', 0.5], [B + 12, 'hl', 0.55, 'L'], [B + 13, 'hl', 0.02], [B + 14, 'khach', 0.5], [238, 'san', 0.05], [239, 'san', 0.75], [262, 'bep', 0.5], [290, 'phong', 0.5]],
      khoa: [[0, 'khach', 0.5], [120, 'san', 0.05], [121, 'san', 0.35], [150, 'san', 0.05], [151, 'khach', 0.5], [B - 3, 'hl', 0.02], [B - 2, 'hl', 0.97], [B - 1, 'sau', 0.03], [B, 'sau', 0.3], [B + 1, 'mayphat', 0.5],
        [B + 17, 'sau', 0.3], [B + 18, 'sau', 0.03], [B + 19, 'hl', 0.97], [B + 20, 'hl', 0.02], [B + 21, 'khach', 0.5], [238, 'san', 0.05], [239, 'san', 0.5], [262, 'khach', 0.5], [290, 'phong', 0.5]],
      hanh: [[0, 'bep', 0.5], [60, 'khach', 0.5], [128, 'hl', 0.02], [129, 'hl', 0.55], [130, 'vp', 0.5], [140, 'hl', 0.55], [141, 'hl', 0.02], [142, 'bep', 0.5], [B + 20, 'khach', 0.5], [238, 'san', 0.05], [239, 'san', 0.3], [262, 'khach', 0.5], [290, 'phong', 0.5]],
      duc: [[0, 'khach', 0.5], [100, 'hl', 0.02], [101, 'hl', 0.75], [102, 'phong', 0.5], [190, 'hl', 0.75], [191, 'hl', 0.55], [192, 'vp', 0.5], [196, 'hl', 0.55], [197, 'hl', 0.75], [198, 'phong', 0.5], [236, 'hl', 0.75], [237, 'hl', 0.02], [238, 'san', 0.05], [239, 'san', 0.2], [262, 'khach', 0.5], [280, 'phong', 0.5]],
      bao: [[0, 'khach', 0.5], [90, 'san', 0.05], [91, 'san', 0.4], [150, 'san', 0.05], [151, 'khach', 0.5], [170, 'san', 0.05], [171, 'san', 0.4], [238, 'san', 0.42], [262, 'khach', 0.5], [290, 'phong', 0.5]],
      tu: [[0, 'san', 0.4], [60, 'bep', 0.5], [90, 'san', 0.4], [180, 'san', 0.05], [181, 'hl', 0.02], [182, 'hl', 0.55], [183, 'vp', 0.5], [186, 'hl', 0.55], [187, 'hl', 0.02], [188, 'san', 0.05], [189, 'san', 0.4],
        [B - 6, 'san', 0.05], [B - 5, 'hl', 0.02], [B - 4, 'hl', 0.97], [B - 3, 'sau', 0.03], [B - 2, 'sau', 0.3], [B - 1, 'mayphat', 0.5], [B + 17, 'sau', 0.3], [B + 18, 'sau', 0.03], [B + 19, 'hl', 0.97], [B + 20, 'hl', 0.02], [B + 21, 'san', 0.05], [B + 22, 'san', 0.4], [238, 'san', 0.45], [262, 'san', 0.4], [290, 'phong', 0.5]],
      sau: [[0, 'out', 0], [160, 'san', 0.92], [230, 'out', 0]],
    };
    const route = (who, from, to, path) => {   // replace [from, to] with a new path, then carry on where they were
      const old = S[who], last = old.filter((e) => e[0] <= to).slice(-1)[0];
      S[who] = old.filter((e) => e[0] < from).concat(path, [[to + 1, last[1], last[2]]], old.filter((e) => e[0] > to + 1));
    };
    // the culprit fetches the spare altar key from the office key box first (Hạnh, Đức and Tư had been to the office anyway)
    if (V === 'khoa') route('khoa', B - 16, B - 10, [[B - 16, 'hl', 0.02], [B - 15, 'hl', 0.55], [B - 14, 'vp', 0.5], [B - 12, 'hl', 0.55], [B - 11, 'hl', 0.02], [B - 10, 'khach', 0.5]]);
    if (V === 'bao') route('bao', B - 16, B - 8, [[B - 16, 'san', 0.05], [B - 15, 'hl', 0.02], [B - 14, 'hl', 0.55], [B - 13, 'vp', 0.5], [B - 11, 'hl', 0.55], [B - 10, 'hl', 0.02], [B - 9, 'san', 0.05], [B - 8, 'san', 0.4]]);
    // in the dark: to the altar room with a phone torch, the drawer at W, out again with a red bundle at W + 3
    const RAID = (from) => [[B + 3, 'hl', 0.3, 'L'], [B + 4, 'tho', 0.5, 'L'], [B + 8, 'hl', 0.32, 'LG'], [B + 9, 'hl', from, 'LG']];
    if (V === 'khoa') route('khoa', B + 1, B + 16, [[B + 1, 'hl', 0.97, 'L'], ...RAID(0.97), [B + 10, 'sau', 0.03, 'L'], [B + 11, 'sau', 0.3, 'L'], [B + 12, 'mayphat', 0.5]]);
    if (V === 'tu') route('tu', B + 2, B + 16, [[B + 2, 'sau', 0.03, 'L'], ...RAID(0.97), [B + 10, 'sau', 0.03, 'L'], [B + 11, 'sau', 0.3, 'L'], [B + 12, 'mayphat', 0.5]]);
    if (V === 'hanh') route('hanh', B + 1, B + 19, [[B + 1, 'hl', 0.02, 'L'], ...RAID(0.02), [B + 10, 'bep', 0.5]]);
    if (V === 'duc') route('duc', B + 1, B + 30, [[B + 1, 'hl', 0.75, 'L'], ...RAID(0.75), [B + 10, 'phong', 0.5]]);
    if (V === 'bao') route('bao', B + 1, B + 16, [[B + 1, 'san', 0.05, 'L'], [B + 2, 'hl', 0.02, 'L'], ...RAID(0.02), [B + 10, 'san', 0.05, 'L'], [B + 11, 'san', 0.4]]);
    Object.keys(S).forEach((k) => S[k].sort((a, b) => a[0] - b[0]));
    const EXTRA = { sau: { name: PEOPLE.sau.name, col: PEOPLE.sau.col } };
    const CAMS = [{ id: 'c1', name: L('Camera 1 · Front courtyard & gate', 'Camera 1 · Sân trước & cổng'), place: 'san', off: [[B, B + 16]] },
      { id: 'c2', name: L('Camera 2 · Ground-floor hallway', 'Camera 2 · Hành lang tầng trệt'), place: 'hl', off: [[B, B + 16]] },
      { id: 'c3', name: L('Camera 3 · Back garden path', 'Camera 3 · Lối vườn sau'), place: 'sau', off: [[B, B + 16]] }];
    const BG = {
      san: ({ R0, PX }) => R0(0, 0, 320, 100, '#1A2A3E') + R0(0, 100, 320, 80, '#8A7A6A') + R0(0, 30, 30, 90, '#E8D6C2', 1) + R0(4, 60, 22, 60, '#6B4423', 1)
        + R0(PX(0.4) - 18, 112, 36, 30, '#6B7A8C', 1) + R0(PX(0.4) - 14, 140, 28, 8, '#F5A623') + R0(PX(0.65) - 14, 96, 28, 30, '#3A7D44', 1) + R0(PX(0.65) - 6, 126, 12, 12, '#B0503A', 1)
        + R0(PX(0.92) - 12, 50, 6, 100, '#2A2A2A') + R0(PX(0.92) + 12, 50, 6, 100, '#2A2A2A') + Array.from({ length: 6 }, (_, i) => R0(PX(0.92) - 6 + i * 3, 60, 1, 86, '#4A4A4A')).join('')
        + Array.from({ length: 18 }, (_, i) => `<path d="M${(i * 41) % 320},${(i * 23) % 90} l-3,9" stroke="#7DB8E0" stroke-width="1.5"/>`).join(''),
      hl: ({ R0, PX }) => R0(0, 0, 320, 110, '#C9B79A') + R0(0, 110, 320, 70, '#9A6A44') + [[0.3, L('ALTAR', 'PHÒNG THỜ'), '#7A2E1E'], [0.55, L('OFFICE', 'VĂN PHÒNG'), '#6B4423']].map(([x, l, c]) => R0(PX(x) - 15, 44, 30, 68, c, 1) + `<text x="${PX(x)}" y="40" font-size="7" fill="#3E2614" text-anchor="middle">${l}</text>`).join('')
        + Array.from({ length: 6 }, (_, i) => R0(PX(0.75) - 14 + i * 5, 106 - i * 10, 30 - i * 5, 6, '#7A4A22', 1)).join('') + R0(PX(0.97) - 12, 46, 24, 66, '#4A3A2A', 1)
        + `<text x="6" y="100" font-size="7" fill="#3E2614">◀ ${L('LIVING ROOM', 'PHÒNG KHÁCH')}</text><text x="314" y="40" font-size="7" fill="#3E2614" text-anchor="end">${L('BACK DOOR', 'CỬA SAU')}</text>` + R0(PX(0.3) - 6, 20, 12, 8, '#D2382C'),
      sau: ({ R0, PX }) => R0(0, 0, 320, 110, '#13202E') + R0(0, 110, 320, 70, '#2F5E34') + R0(0, 40, 14, 80, '#4A3A2A', 1) + R0(PX(0.3) - 20, 60, 40, 50, '#5A5A5A', 1) + `<text x="${PX(0.3)}" y="56" font-size="7" fill="#C0C7D0" text-anchor="middle">${L('GENERATOR', 'MÁY PHÁT')}</text>`
        + R0(PX(0.55) - 18, 56, 36, 54, '#6B4423', 1) + `<text x="${PX(0.55)}" y="52" font-size="7" fill="#C0C7D0" text-anchor="middle">${L('STORE', 'NHÀ KHO')}</text>` + R0(PX(0.78) - 26, 50, 52, 60, 'rgba(190,230,255,.25)', 1) + `<text x="${PX(0.78)}" y="46" font-size="7" fill="#C0C7D0" text-anchor="middle">${L('GREENHOUSE', 'NHÀ KÍNH')}</text>`
        + Array.from({ length: 22 }, (_, i) => `<path d="M${(i * 47) % 320},${(i * 19) % 100} l-3,9" stroke="#7DB8E0" stroke-width="1.5"/>`).join('') + R0(0, 0, 320, 180, 'rgba(60,255,120,.12)'),
    };
    const PLACES = { khach: L('Living room', 'Phòng khách'), tho: L('Altar room', 'Phòng thờ'), vp: L('Office', 'Văn phòng'), bep: L('Kitchen', 'Bếp'), hl: L('Hallway', 'Hành lang'), san: L('Front courtyard', 'Sân trước'),
      sau: L('Back garden', 'Vườn sau'), mayphat: L('Generator shed', 'Nhà máy phát'), phong: L('Upstairs bedroom', 'Phòng ngủ trên lầu'), kho: L('Storeroom', 'Nhà kho') };

    // ---------- the scene (Detective A) ----------
    const SHOE = { khoa: L('a man\'s leather shoe, size 42, smeared with wet red mud', 'giày da nam cỡ 42, dính bùn đất đỏ còn ướt'), hanh: L('a small house slipper, damp, with a kitchen smell of fish sauce', 'dép đi trong nhà cỡ nhỏ, ẩm, còn mùi nước mắm của bếp'),
      duc: L('a big sneaker with a zigzag sole, dry and dusty', 'giày thể thao cỡ lớn đế răng cưa, khô và bụi'), bao: L('a black dress shoe with grey ash on it, like from a wood fire', 'giày tây đen dính tro xám, như tro bếp củi'),
      tu: L('a rubber boot (ủng) with thick wet red mud', 'ủng cao su dính dày bùn đất đỏ ướt') }[V];
    const FIBRE = { khoa: L('Two fibres of navy wool, like a jacket.', 'Hai sợi len màu xanh than, như từ áo khoác.'), hanh: L('A shiny maroon silk thread, like from an áo dài.', 'Một sợi tơ màu đỏ đô óng ánh, như từ áo dài.'),
      duc: L('Fluffy yellow cotton fleece, like the inside of a hoodie.', 'Sợi bông nỉ màu vàng, như lớp trong của áo hoodie.'), bao: L('Plain white cotton threads, like a shirt cuff.', 'Sợi cotton trắng trơn, như cổ tay áo sơ mi.'),
      tu: L('Brown corduroy fibres, like an old work jacket.', 'Sợi nhung kẻ màu nâu, như áo khoác làm vườn cũ.') }[V];
    const TRACKS = { chest: L('The damp prints go from the storeroom back to the house and in through the back door, towards the back stairs.', 'Dấu chân ẩm đi từ nhà kho trở lại nhà, vào cửa sau, về phía cầu thang sau.'),
      greenhouse: L('The damp prints cross the wet grass straight to the greenhouse door.', 'Dấu chân ẩm băng qua bãi cỏ ướt, đi thẳng đến cửa nhà kính.'),
      banhchung: L('The damp prints follow the wall round to the wood-fire shed.', 'Dấu chân ẩm men theo tường vòng ra chái bếp củi.'),
      quat: L('The damp prints go to the iron stairs up to the rooftop.', 'Dấu chân ẩm đi đến cầu thang sắt lên sân thượng.'), tank: L('The damp prints go to the iron stairs up to the rooftop.', 'Dấu chân ẩm đi đến cầu thang sắt lên sân thượng.') }[HIDE];
    const NONE = L('Nothing unusual here.', 'Không có gì bất thường.');
    const ROOMS = {
      khach: { name: L('Living room', 'Phòng khách'), wall: '#E8D6C2', floor: '#9A6A44', fl: 'wood', scene: L('The big room where the family ate the New Year\'s Eve dinner and watched the countdown on TV. Grandma sat here all night.', 'Căn phòng lớn nơi cả nhà ăn cơm tất niên và xem đếm ngược trên TV. Bà ngồi ở đây suốt đêm.'),
        items: [
          { k: 'tv', x: 30, y: 40, w: 150, h: 100, n: L('TV', 'Tivi'), t: L('The New Year\'s Eve comedy show was on when the power went.', 'Đang chiếu chương trình hài Tết thì mất điện.') },
          { k: 'sofa', x: 220, y: 160, w: 180, h: 80, n: L('Sofa', 'Bộ ghế sa lông'), t: L('Grandma\'s cushion, a bag of lì xì envelopes and a plate of mứt (candied fruit).', 'Gối của bà, một túi bao lì xì và đĩa mứt Tết.') },
          { k: 'table', x: 420, y: 190, w: 150, h: 80, n: L('Dinner table', 'Mâm cơm'), t: L('Leftovers: thịt kho trứng, dưa hành, half a bánh chưng.', 'Đồ ăn còn lại: thịt kho trứng, dưa hành, nửa cái bánh chưng.') },
          { k: 'dao', x: 470, y: 20, w: 110, h: 140, n: L('Peach blossom', 'Cành đào'), t: L('A big branch of pink peach blossom from the market in Đà Lạt.', 'Một cành đào hồng thật to mua ở chợ Đà Lạt.') },
          { k: 'shelfbox', x: 230, y: 40, w: 120, h: 90, n: L('Shoe rack by the door', 'Kệ giày cạnh cửa'), c: 'a_shoes', t: L('Everyone\'s shoes in a row: Khoa\'s leather shoes, Uncle Tư\'s rubber boots (ủng), Bảo\'s black dress shoes, Đức\'s big white sneakers with zigzag soles, and the women\'s house slippers.', 'Giày dép cả nhà xếp hàng: giày da của anh Khoa, đôi ủng của ông Tư, giày tây đen của Bảo, đôi giày thể thao trắng đế răng cưa của Đức, và dép đi trong nhà của các bà các chị.') },
          { k: 'lamp', x: 380, y: 60, w: 30, h: 100, n: L('Candles', 'Nến'), t: L('Two white candles, burnt down. Grandma and Lan lit them when the power went out.', 'Hai cây nến trắng đã cháy gần hết. Bà và Lan thắp lúc mất điện.') },
          { k: 'bin', x: 560, y: 270, w: 34, h: 50, n: L('Bin', 'Thùng rác'), t: L('Sunflower seed shells and a torn lì xì envelope.', 'Vỏ hạt dưa và một bao lì xì rách.'), lab: {} },
        ] },
      tho: { name: L('Altar room', 'Phòng thờ'), wall: '#5A1E12', floor: '#B89A6A', fl: 'tile', dark: true, scene: L('A small room for the ancestors. The gold was in the locked drawer under the altar. There is no light here at night except the altar candles: bring a flashlight.', 'Căn phòng nhỏ thờ ông bà tổ tiên. Số vàng để trong ngăn kéo có khóa dưới bàn thờ. Ban đêm ở đây không có đèn ngoài nến trên bàn thờ: hãy mang đèn pin.'),
        items: [
          { k: 'altar', x: 160, y: 20, w: 280, h: 200, n: L('Altar', 'Bàn thờ'), t: L('Incense, a tray of five fruits (mâm ngũ quả), two red candles and a framed photo of Grandpa.', 'Nhang, mâm ngũ quả, hai cây nến đỏ và di ảnh của ông.') },
          { k: 'case', x: 250, y: 150, w: 100, h: 60, n: L('Altar drawer', 'Ngăn kéo bàn thờ'), c: 'a_drawer', t: L('The drawer under the altar is unlocked and empty except for the red cloth Grandma kept the gold in... no, the cloth is gone too. The lock is not broken: it was opened with a key.', 'Ngăn kéo dưới bàn thờ không khóa và trống trơn. Tấm vải đỏ bà gói vàng cũng mất. Ổ khóa không bị phá: đã được mở bằng chìa.'),
            uv: L('A smear of red candle wax on the drawer handle glows, and a wiped streak where a hand cleaned it.', 'Một vệt sáp nến đỏ trên tay nắm ngăn kéo phát sáng, và một vệt lau như có người chùi tay lên đó.'), cu: 'a_drawer_uv',
            lab: { prints: L('Wiped clean with a cloth. No prints at all, not even Grandma\'s.', 'Bị lau sạch bằng khăn. Không còn dấu tay nào, kể cả của bà.'), uv: L('Red candle wax, the same as the altar candles.', 'Sáp nến đỏ, giống nến trên bàn thờ.') } },
          { k: 'painting', x: 40, y: 30, w: 90, h: 110, n: L('Old photo of Grandpa', 'Ảnh cũ của ông'), c: 'a_portrait', t: L('Grandpa Trần Văn Lộc in uniform. Written underneath: "1921 – 1979".', 'Ông Trần Văn Lộc mặc quân phục. Dòng chữ bên dưới: "1921 – 1979".') },
          { k: 'floormarks', x: 220, y: 240, w: 180, h: 80, n: L('Floor by the altar', 'Sàn trước bàn thờ'), t: L('Swept clean for Tết, but something is on the tiles.', 'Được quét sạch để đón Tết, nhưng trên gạch có gì đó.'),
            mag: L(`Up close: one clear footprint by the altar, from ${SHOE}.`, `Nhìn gần: một dấu chân rõ trước bàn thờ, của ${SHOE}.`), cm: 'a_floor' },
          { k: 'pot', x: 470, y: 160, w: 70, h: 90, n: L('Incense urn', 'Bát hương'), t: L('Ash and incense sticks. Grandma lit three sticks at 10:30 pm.', 'Tro và chân nhang. Bà thắp ba nén lúc 22:30.') },
          { k: 'window', x: 470, y: 30, w: 90, h: 80, n: L('Window', 'Cửa sổ'), t: L('Locked from the inside, with a wooden bar. Nobody came in this way.', 'Khóa trong, cài then gỗ. Không ai vào đường này.') },
        ] },
      vp: { name: L('Homestay office', 'Văn phòng homestay'), wall: '#E8EEF2', floor: '#9DB4CC', fl: 'tile', scene: L('A small office off the hallway: the guest book, the Wi-Fi router, the camera recorder and the key box.', 'Văn phòng nhỏ cạnh hành lang: sổ khách, cục Wi-Fi, đầu ghi camera và hộp chìa khóa.'),
        items: [
          { k: 'keybox', x: 40, y: 30, w: 110, h: 110, n: L('Key box', 'Hộp chìa khóa'), c: 'a_keybox', t: L('A wooden box of keys, each hook labelled: ALTAR DRAWER (spare), STOREROOM, GENERATOR, ATTIC, GATE. All keys are on their hooks.', 'Hộp gỗ đựng chìa, mỗi móc có nhãn: NGĂN KÉO BÀN THỜ (dự phòng), NHÀ KHO, MÁY PHÁT, GÁC XÉP, CỔNG. Chìa nào cũng đang ở đúng móc.'),
            lab: { threads: FIBRE + ' ' + L('Caught on the splinter of the box door.', 'Mắc vào dằm gỗ ở cửa hộp.'), prints: L('Lots of prints: Hạnh, Uncle Tư, Thảo, Đức. The whole family uses this box.', 'Rất nhiều dấu tay: chị Hạnh, ông Tư, Thảo, Đức. Cả nhà đều dùng hộp này.') } },
          { k: 'case', x: 60, y: 160, w: 70, h: 40, n: L('Spare altar key', 'Chìa dự phòng ngăn kéo thờ'), c: 'a_key', t: L('The spare key for the altar drawer, back on its hook... but hung the wrong way round.', 'Chìa dự phòng của ngăn kéo thờ, đã treo lại... nhưng treo ngược.'),
            mag: L('A tiny drop of red candle wax on the head of the key. Red candles burn only on the altar.', 'Một giọt sáp nến đỏ nhỏ xíu trên đầu chìa. Nến đỏ chỉ thắp trên bàn thờ.'), cm: 'a_key_mag',
            lab: { prints: L('Smudged, as if held through a cloth.', 'Bị nhòe, như cầm qua một lớp vải.'), uv: L('Red candle wax.', 'Sáp nến đỏ.') } },
          { k: 'desk', x: 220, y: 170, w: 200, h: 100, n: L('Desk', 'Bàn làm việc'), t: L('The homestay\'s computer, a stack of booking forms and a box of candles. The candle box is half empty.', 'Máy tính của homestay, xấp phiếu đặt phòng và một hộp nến. Hộp nến đã vơi một nửa.') },
          { k: 'monitors', x: 250, y: 30, w: 160, h: 90, n: L('Camera recorder', 'Đầu ghi camera'), t: L('Three cameras: the front courtyard, the hallway and the back garden. It has no battery: during the power cut it recorded nothing.', 'Ba camera: sân trước, hành lang và vườn sau. Không có pin dự phòng: lúc cúp điện không ghi được gì.') },
          { k: 'charger', x: 470, y: 60, w: 60, h: 50, n: L('Wi-Fi router', 'Cục Wi-Fi'), t: L('The lights are off now. It needs power: no Wi-Fi in the blackout, only 4G.', 'Đèn đang tắt. Phải có điện mới chạy: lúc cúp điện không có Wi-Fi, chỉ còn 4G.') },
        ] },
      bep: { name: L('Kitchen', 'Bếp'), wall: '#E8EEF2', floor: '#9DB4CC', fl: 'tile', scene: L('Where Hạnh and Thảo cooked the New Year\'s Eve meal. A door leads to the hallway.', 'Nơi chị Hạnh và Thảo nấu cơm tất niên. Một cửa ra hành lang.'),
        items: [
          { k: 'stove', x: 30, y: 100, w: 120, h: 120, n: L('Gas stove', 'Bếp ga'), t: L('A pot of canh khổ qua (bitter melon soup) for the first morning of the year.', 'Nồi canh khổ qua cho sáng mùng một.') },
          { k: 'fridge', x: 160, y: 50, w: 70, h: 170, n: L('Fridge', 'Tủ lạnh'), t: L('Giò lụa, dưa món, a tray of jelly.', 'Giò lụa, dưa món, khay thạch.') },
          { k: 'sink', x: 260, y: 120, w: 130, h: 60, n: L('Sink', 'Bồn rửa'), t: L('Bowls soaking. A wet floor cloth.', 'Chén bát đang ngâm. Một chiếc giẻ lau ướt.') },
          { k: 'chair', x: 430, y: 160, w: 60, h: 100, n: L('Hạnh\'s chair', 'Ghế của chị Hạnh'), t: L('Her phone charger hangs over the back. Hạnh says she sat here on the phone to her sister in Huế all through the blackout.', 'Dây sạc điện thoại vắt trên lưng ghế. Chị Hạnh nói đã ngồi đây gọi cho em gái ở Huế suốt lúc cúp điện.') },
          { k: 'menuboard', x: 420, y: 40, w: 140, h: 80, n: L('Shopping list', 'Danh sách đi chợ'), t: L('"Mùng 1: canh khổ qua · mùng 2: về quê ngoại · mùng 3: Bà kiểm sổ homestay"', '"Mùng 1: canh khổ qua · mùng 2: về quê ngoại · mùng 3: Bà kiểm sổ homestay"'), c: 'a_list' },
          { k: 'bin', x: 560, y: 270, w: 34, h: 50, n: L('Bin', 'Thùng rác'), t: L('Fish bones, onion skins.', 'Xương cá, vỏ hành.'), lab: {} },
        ] },
      san: { name: L('Front courtyard', 'Sân trước'), wall: '#1A2A3E', floor: '#8A7A6A', fl: 'stone', col: '#7DB8E0', scene: L('The bánh chưng pot boiled here on a wood fire all evening. The gate opens onto the lane. It rained all night.', 'Nồi bánh chưng nấu bằng bếp củi ở đây cả buổi tối. Cổng mở ra hẻm. Mưa suốt đêm.'),
        items: [
          { k: 'fire', x: 200, y: 140, w: 140, h: 120, n: L('Bánh chưng fire', 'Bếp nấu bánh chưng'), t: L('The big pot over a wood fire, now cold. Bảo and Uncle Tư took turns watching it.', 'Nồi lớn trên bếp củi, giờ đã nguội. Bảo và ông Tư thay nhau canh.') },
          { k: 'quat', x: 400, y: 120, w: 100, h: 140, n: L('Kumquat tree', 'Cây quất'), t: L('A small Tết kumquat tree by the steps. This one has nothing odd about it.', 'Một cây quất nhỏ ngày Tết cạnh bậc thềm. Cây này không có gì lạ.') },
          { k: 'door', x: 530, y: 40, w: 60, h: 130, label: L('GATE', 'CỔNG'), n: L('Gate', 'Cổng'), t: L('An iron gate to the lane. Uncle Sáu from across the lane stood here chatting until about 11:50.', 'Cổng sắt ra hẻm. Chú Sáu nhà bên kia hẻm đứng nói chuyện ở đây đến khoảng 23:50.') },
          { k: 'cctv', x: 6, y: 4, w: 46, h: 30, n: L('Camera 1', 'Camera 1'), t: L('Points at the courtyard and the gate.', 'Quay sân và cổng.') },
          { k: 'bench', x: 40, y: 220, w: 130, h: 50, n: L('Bench', 'Ghế đá'), t: L('A wet stone bench. Someone left a lighter on it.', 'Ghế đá ướt. Ai đó bỏ quên cái bật lửa.') },
        ] },
      // ---------- chapter 2: the morning of mùng 1 ----------
      vuon: { ch: 2, name: L('Back garden', 'Vườn sau'), wall: '#2A4A3A', floor: '#3A7D44', fl: 'grass', col: '#34D399', scene: L('Wet grass and red Đà Lạt soil. The storeroom where Thảo was locked in is here, next to the generator shed.', 'Cỏ ướt và đất đỏ bazan Đà Lạt. Nhà kho nơi Thảo bị nhốt ở đây, cạnh nhà máy phát.'),
        items: [
          { k: 'tracks', x: 60, y: 240, w: 300, h: 60, n: L('Footprints in the wet soil', 'Dấu chân trên đất ướt'), c: 'd_tracks', t: L(`Fresh prints from this morning lead from the back door to the storeroom. Then: ${TRACKS}`, `Dấu chân mới sáng nay đi từ cửa sau đến nhà kho. Sau đó: ${TRACKS}`) },
          { k: 'jar', x: 420, y: 160, w: 90, h: 110, n: L('Rain-water jar (lu)', 'Lu nước mưa'), t: L('A big clay jar full of rain water. Only rain water and a few leaves.', 'Lu sành to đầy nước mưa. Chỉ có nước mưa và vài chiếc lá.') },
          { k: 'pot', x: 520, y: 200, w: 60, h: 80, n: L('Bougainvillea', 'Chậu hoa giấy'), t: L('Lan found Thảo\'s phone under this pot at 8:40.', 'Lan tìm thấy điện thoại của Thảo dưới chậu này lúc 8:40.') },
          { k: 'path', x: 0, y: 290, w: 600, h: 40, n: L('Path', 'Lối đi'), t: L('Brick path, slippery with moss.', 'Lối gạch, trơn rêu.') },
        ] },
      kho: { ch: 2, name: L('Storeroom', 'Nhà kho'), wall: '#3A3026', floor: '#5A4A3A', fl: 'stone', dark: true, scene: L('Rice sacks, Tết boxes, old furniture. Thảo was found locked in here at 8:40 am. The door bolts from the outside.', 'Bao gạo, thùng đồ Tết, đồ đạc cũ. Thảo bị nhốt trong này, được tìm thấy lúc 8:40 sáng. Cửa cài then từ bên ngoài.'),
        items: [
          { k: 'door', x: 40, y: 40, w: 70, h: 140, n: L('Door bolt', 'Then cửa'), c: 'd_bolt', t: L('An iron bolt on the OUTSIDE of the door. Someone slid it shut after Thảo was inside.', 'Then sắt ở PHÍA NGOÀI cửa. Ai đó đã gài lại khi Thảo ở bên trong.'),
            lab: { prints: L('Wiped, like the altar drawer.', 'Bị lau sạch, giống ngăn kéo thờ.'), threads: FIBRE + ' ' + L('Caught on the rough iron.', 'Mắc vào chỗ sắt nhám.') } },
          { k: 'pallet', x: 180, y: 240, w: 140, h: 50, n: L('Rice sacks', 'Bao gạo'), t: L('Where Thảo sat and waited, cold, for three hours.', 'Chỗ Thảo ngồi chờ, lạnh run, suốt ba tiếng.') },
          { k: 'shelfbox', x: 360, y: 60, w: 200, h: 120, n: L('Shelves', 'Kệ'), t: L('Boxes of mứt, spare bowls for Tết, an old radio.', 'Thùng mứt, chén bát dự phòng cho Tết, cái radio cũ.') },
          { k: 'bundle', x: 250, y: 200, w: 40, h: 30, n: L('Scarf', 'Khăn quàng'), t: L('Thảo\'s green scarf, dropped when she was pushed in.', 'Khăn quàng xanh của Thảo, rơi khi cô bị đẩy vào.') },
        ] },
      thao: { ch: 2, name: L('Thảo\'s room', 'Phòng của Thảo'), wall: '#F1E7CF', floor: '#9A6A44', fl: 'wood', scene: L('A tiny room behind the kitchen.', 'Căn phòng nhỏ xíu sau bếp.'),
        items: [
          { k: 'calendar', x: 60, y: 30, w: 100, h: 110, n: L('Calendar', 'Lịch treo tường'), c: 'd_cal', t: L('A calendar from the market. One date is circled in red with a heart: "26/11 ♥ SN Mẹ" (Mum\'s birthday).', 'Lịch chợ phát. Một ngày được khoanh đỏ, vẽ trái tim: "26/11 ♥ SN Mẹ".') },
          { k: 'bed', x: 220, y: 160, w: 220, h: 100, n: L('Bed', 'Giường'), t: L('Neatly made. She got up before dawn to cook for the first morning.', 'Gấp gọn gàng. Cô dậy từ trước khi trời sáng để nấu cơm sáng mùng một.') },
          { k: 'painting', x: 470, y: 40, w: 80, h: 90, n: L('Photo', 'Ảnh'), t: L('Thảo with her mum in front of their house in Bảo Lộc.', 'Thảo chụp với mẹ trước nhà ở Bảo Lộc.') },
        ] },
      mayphat: { ch: 2, name: L('Generator shed', 'Nhà máy phát'), wall: '#3A4553', floor: '#5A5A5A', fl: 'stone', scene: L('The diesel generator that should start by itself when the power goes. Last night it didn\'t.', 'Máy phát điện chạy dầu, lẽ ra tự chạy khi cúp điện. Đêm qua nó không chạy.'),
        items: [
          { k: 'gen', x: 180, y: 120, w: 220, h: 140, n: L('Generator', 'Máy phát'), c: 'd_gen', t: on('tu', L('The fuel tap is at OFF. Someone turned it by hand: the storm can\'t do that. It had to be turned back on before the generator would start.', 'Van dầu đang ở vị trí TẮT. Có người vặn bằng tay: bão không làm được vậy. Phải vặn lại thì máy mới nổ.'), L('The automatic switch is burnt black from the storm. It had to be started by hand.', 'Công tắc tự động bị cháy đen vì bão. Phải nổ máy bằng tay.')),
            mag: on('tu', L('Fresh oily thumb marks on the fuel tap.', 'Dấu ngón cái dính dầu mới trên van.'), L('Soot from the burnt switch. Nothing else.', 'Muội than từ công tắc cháy. Không gì khác.')), cm: 'd_gen_mag' },
          { k: 'bin', x: 460, y: 240, w: 40, h: 50, n: L('Ashtray tin', 'Lon gạt tàn'), t: on('khoa', L('One cigarette end, smoked down quickly.', 'Một mẩu thuốc lá, hút vội.'), L('Four cigarette ends: Khoa\'s brand. He smoked here a while.', 'Bốn mẩu thuốc lá: hiệu anh Khoa hay hút. Anh ấy đã đứng đây khá lâu.')), c: 'd_ash' },
          { k: 'shelfbox', x: 40, y: 60, w: 110, h: 100, n: L('Shelf', 'Kệ'), t: L('Oil cans, a torch with a flat battery, rags.', 'Can dầu, đèn pin hết pin, giẻ lau.') },
        ] },
      // ---------- chapter 3: the afternoon of mùng 1 ----------
      gac: { ch: 3, name: L('Attic', 'Gác xép'), wall: '#6B4A2E', floor: '#8A6A44', fl: 'wood', dark: true, scene: L('Up the back stairs. Old furniture, Tết decorations, Grandpa\'s things.', 'Lên cầu thang sau. Đồ đạc cũ, đồ trang trí Tết, đồ của ông.'),
        items: [
          { k: 'chest', x: 200, y: 170, w: 180, h: 100, n: L('Grandpa\'s chest', 'Rương của ông'), lock: '1979', lt: L('A heavy wooden chest with a 4-number lock. Grandma\'s things say what the code is.', 'Rương gỗ nặng có khóa số 4 chữ số. Đồ của bà có ghi mã.'),
            c: on('hanh', 'e_found', 'e_chest'), t: on('hanh', L('Under Grandpa\'s uniform: the red cloth bundle. Ten taels of gold, all there. On top lies a homestay receipt pad.', 'Dưới bộ quân phục của ông: gói vải đỏ. Đủ mười cây vàng. Bên trên là một xấp hóa đơn homestay.'), L('Grandpa\'s uniform, his medals, old letters. Nothing has been moved in years.', 'Bộ quân phục của ông, huân chương, thư cũ. Không có gì bị xê dịch nhiều năm rồi.')),
            lab: { threads: on('hanh', FIBRE, L('Old dust.', 'Bụi cũ.')) } },
          { k: 'shelfbox', x: 40, y: 60, w: 140, h: 100, n: L('Boxes', 'Thùng đồ'), t: L('Lanterns and paper decorations.', 'Đèn lồng và đồ trang trí bằng giấy.') },
          { k: 'window', x: 440, y: 40, w: 90, h: 80, n: L('Round window', 'Cửa sổ tròn'), t: L('Looks down on the back garden.', 'Nhìn xuống vườn sau.') },
        ] },
      nhakinh: { ch: 3, name: L('Strawberry greenhouse', 'Nhà kính dâu'), wall: '#BFE3D0', floor: '#5A3A22', fl: 'grass', col: '#34D399', scene: L('Uncle Tư grows strawberries here to sell at the market.', 'Ông Tư trồng dâu ở đây để bán ngoài chợ.'),
        items: [
          { k: 'beds', x: 60, y: 160, w: 480, h: 150, n: L('Strawberry beds', 'Luống dâu'), c: on('tu', 'e_found', 'e_beds'), t: on('tu', L('The soil at the end of bed 3 is freshly dug. Under it: the red cloth bundle with all ten taels of gold.', 'Đất ở cuối luống số 3 mới bị xới. Bên dưới: gói vải đỏ với đủ mười cây vàng.'), L('Neat rows. The soil hasn\'t been dug for weeks.', 'Luống ngay ngắn. Đất mấy tuần nay không ai xới.')),
            lab: { threads: on('tu', FIBRE, L('Only plant fibres.', 'Chỉ có xơ cây.')) } },
          { k: 'shelfbox', x: 40, y: 40, w: 160, h: 90, n: L('Tool rack', 'Giá dụng cụ'), t: L('Trowels, a watering can, plant labels.', 'Bay xúc, bình tưới, thẻ tên cây.') },
        ] },
      cui: { ch: 3, name: L('Wood-fire shed', 'Chái bếp củi'), wall: '#4A3A2A', floor: '#5A4A3A', fl: 'stone', scene: L('Firewood and the pile of bánh chưng from last night, waiting to be given to the neighbours.', 'Củi và đống bánh chưng từ tối qua, chờ đem biếu hàng xóm.'),
        items: [
          { k: 'banhpile', x: 160, y: 150, w: 260, h: 120, n: L('Pile of bánh chưng', 'Đống bánh chưng'), c: on('bao', 'e_found', 'e_banh'), t: on('bao', L('Twenty-four bánh chưng... one is tied with red nylon string, not bamboo strips, and it is far too heavy. Inside the dong leaves: the red cloth bundle with all ten taels.', 'Hai mươi bốn cái bánh... có một cái buộc dây nilon đỏ chứ không phải lạt tre, và nặng bất thường. Bên trong lớp lá dong: gói vải đỏ với đủ mười cây vàng.'), L('Twenty-four bánh chưng, all tied with bamboo strips, all the same weight.', 'Hai mươi bốn cái bánh chưng, đều buộc lạt tre, nặng như nhau.')),
            lab: { threads: on('bao', FIBRE, L('Bamboo strip fibres.', 'Sợi lạt tre.')) } },
          { k: 'pallet', x: 40, y: 240, w: 110, h: 50, n: L('Firewood', 'Củi'), t: L('Dry pine wood.', 'Củi thông khô.') },
        ] },
      thuong: { ch: 3, name: L('Rooftop terrace', 'Sân thượng'), wall: '#1A2A3E', floor: '#9AA6A0', fl: 'stone', col: '#7DB8E0', scene: L('Up the outside iron stairs. A big kumquat tree in a pot and the house water tank. A view over Đà Lạt in the fog.', 'Lên cầu thang sắt bên ngoài. Một chậu quất lớn và bồn nước của nhà. Nhìn ra Đà Lạt trong sương.'),
        items: [
          { k: 'quat', x: 80, y: 90, w: 150, h: 190, n: L('Big kumquat pot', 'Chậu quất lớn'), c: on('khoa', 'e_found', 'e_quat'), t: on('khoa', L('The soil on one side of the pot is loose and fresh. Under it: the red cloth bundle with all ten taels of gold.', 'Đất một bên chậu tơi và mới. Bên dưới: gói vải đỏ với đủ mười cây vàng.'), L('Packed soil and moss. Nobody has dug here.', 'Đất nén chặt, có rêu. Không ai đào ở đây.')),
            lab: { threads: on('khoa', FIBRE, L('Only roots.', 'Chỉ có rễ cây.')) } },
          { k: 'tank', x: 360, y: 60, w: 150, h: 200, n: L('Water tank', 'Bồn nước'), c: on('duc', 'e_found', 'e_tank'), t: on('duc', L('The lid has been moved. Tied to the inside with a shoelace: a sealed plastic bag with the red cloth bundle and all ten taels.', 'Nắp bồn bị xê dịch. Buộc vào thành bồn bằng một sợi dây giày: túi nilon kín đựng gói vải đỏ với đủ mười cây vàng.'), L('Clean water. The lid is screwed tight and rusty.', 'Nước sạch. Nắp vặn chặt và rỉ sét.')),
            lab: { threads: on('duc', L('A white shoelace, like from big sneakers.', 'Dây giày trắng, như của giày thể thao cỡ lớn.'), L('Rust.', 'Rỉ sét.')) } },
        ] },
    };

    // ---------- the records (Detective B): cameras + a cabinet of papers ----------
    const ALIBI_GEN = { khoa: [[fmt(B), L('Power cut (storm). Generator did NOT start.', 'Mất điện (bão). Máy phát KHÔNG tự chạy.')], [fmt(B + 12), L('Khoa arrived at the shed', 'Anh Khoa ra tới nhà máy phát')], [fmt(B + 16), L('Started by hand: Tư (Khoa came late, see above)', 'Nổ máy bằng tay: Tư (Khoa ra trễ, xem trên)')]],
      tu: [[fmt(B), L('Power cut (storm). Generator did NOT start.', 'Mất điện (bão). Máy phát KHÔNG tự chạy.')], [fmt(B + 12), L('Tư arrived at the shed (Khoa was waiting alone)', 'Ông Tư ra tới nơi (anh Khoa đứng chờ một mình)')], [fmt(B + 16), L('Fuel tap found OFF, turned on, started by hand: Khoa + Tư', 'Van dầu đang TẮT, mở lại, nổ máy bằng tay: Khoa + Tư')]] };
    const genRows = ALIBI_GEN[V] || [[fmt(B), L('Power cut (storm). Generator did NOT start: auto switch burnt.', 'Mất điện (bão). Máy phát KHÔNG tự chạy: công tắc tự động bị cháy.')], [fmt(B + 1), L('Khoa and Tư at the shed with a torch', 'Anh Khoa và ông Tư ra nhà máy phát với đèn pin')], [fmt(B + 16), L('Started by hand: Khoa + Tư (together the whole time)', 'Nổ máy bằng tay: Khoa + Tư (ở cùng nhau suốt)')]];
    const CLUES = {
      b_plan: { who: 'B', look: 'menu', icon: 'pen', title: L('New Year\'s Eve plan', 'Kế hoạch đêm Giao thừa'), rows: [L('6:00 pm · cúng tất niên (year-end offering)', '18:00 · Cúng tất niên'), L('7:30 pm · dinner, all together', '19:30 · Ăn cơm tất niên, cả nhà'),
        L('10:30 pm · Grandma puts the gold in the altar drawer: 5 taels for Lan\'s wedding, 5 for the grandchildren', '22:30 · Bà cất vàng vào ngăn kéo bàn thờ: 5 cây cho Lan cưới, 5 cây chia các cháu'), L('11:59 pm · countdown, sparklers in the courtyard', '23:59 · Đếm ngược, bắn pháo bông que ngoài sân'), L('12:15 am · Bảo is the first guest of the year (xông đất)', '00:15 · Bảo xông đất'), L('5:00 am · Grandma lights incense, gives lì xì', '05:00 · Bà thắp hương đầu năm, mừng tuổi')] },
      b_book: { who: 'B', look: 'log', icon: 'log', title: L('Homestay guest book', 'Sổ khách homestay'), table: true, intro: L('No paying guests over Tết: family only.', 'Tết không nhận khách: chỉ có người nhà.'),
        rows: [[L('Room 1', 'Phòng 1'), 'Bà Mai'], [L('Room 2', 'Phòng 2'), L('Khoa & Hạnh', 'Khoa & Hạnh')], [L('Room 3', 'Phòng 3'), 'Đức'], [L('Room 4', 'Phòng 4'), L('Lan', 'Lan')], [L('Room 5', 'Phòng 5'), L('Bảo (fiancé)', 'Bảo (chồng sắp cưới)')], [L('Garden house', 'Nhà nhỏ trong vườn'), L('Uncle Tư', 'Ông Tư')], [L('Behind the kitchen', 'Sau bếp'), 'Út Thảo']] },
      b_keys: { who: 'B', look: 'form', icon: 'key', title: L('Key box list', 'Danh sách chìa khóa'), table: true, rows: [[L('ALTAR DRAWER', 'NGĂN KÉO THỜ'), L('Grandma (on her red string) + 1 spare in the box', 'Bà (đeo dây đỏ) + 1 chìa dự phòng trong hộp')], [L('STOREROOM', 'NHÀ KHO'), L('bolt outside, no key', 'then ngoài, không chìa')], [L('GENERATOR', 'MÁY PHÁT'), L('Tư + 1 in the box', 'Ông Tư + 1 trong hộp')], [L('ATTIC', 'GÁC XÉP'), L('never locked', 'không bao giờ khóa')], [L('Everyone in the family knows where the box is.', 'Người trong nhà ai cũng biết hộp ở đâu.'), '']] },
      b_gold: { who: 'B', look: 'notebook', icon: 'pen', title: L('Grandma\'s gold notebook', 'Sổ vàng của bà'), intro: L('Grandma\'s own handwriting.', 'Chữ của bà.'),
        rows: [L('10 taels (cây) of gold, wrapped in my red cloth', '10 cây vàng, gói trong tấm vải đỏ của tôi'), L('5 for Lan when she marries Bảo (của hồi môn)', '5 cây cho Lan làm của hồi môn khi cưới Bảo'), L('5 shared between the grandchildren on mùng 1', '5 cây chia các cháu sáng mùng 1'),
          L('Grandpa\'s chest in the attic: the code is the year he died', 'Rương của ông trên gác: mã số là năm ông mất'), L('Mùng 3: check the homestay books with Hạnh', 'Mùng 3: kiểm sổ homestay với Hạnh')] },
      b_gen: { who: 'B', look: 'log', icon: 'bolt', title: L('Generator log', 'Sổ máy phát'), intro: L('Written by Uncle Tư on the shed wall board, copied out this morning.', 'Ông Tư ghi trên bảng trong nhà máy phát, chép lại sáng nay.'), table: true, rows: genRows },
      b_call: { who: 'B', look: 'phone', icon: 'phone', title: L('Hạnh\'s call record', 'Lịch sử cuộc gọi của chị Hạnh'), intro: L('Shown by Hạnh from her phone.', 'Chị Hạnh mở điện thoại cho xem.'),
        rows: on('hanh', [L(`${fmt(200)} · to Huế (sister) · 15 min`, `${fmt(200)} · gọi Huế (em gái) · 15 phút`), L(`${fmt(B - 3)} · to Huế (sister) · 4 min`, `${fmt(B - 3)} · gọi Huế (em gái) · 4 phút`), L(`${fmt(B + 12)} · to Huế (sister) · 20 min`, `${fmt(B + 12)} · gọi Huế (em gái) · 20 phút`)],
          [L(`${fmt(200)} · to Huế (sister) · 15 min`, `${fmt(200)} · gọi Huế (em gái) · 15 phút`), L(`${fmt(B - 3)} · to Huế (sister) · 26 min`, `${fmt(B - 3)} · gọi Huế (em gái) · 26 phút`)]) },
      b_live: { who: 'B', look: 'phone', icon: 'phone', title: L('Đức\'s livestream history', 'Lịch sử livestream của Đức'), intro: L('From his social media page: he was streaming the countdown to his followers on 4G.', 'Từ trang mạng xã hội của Đức: livestream đón giao thừa bằng 4G.'),
        rows: on('duc', [L(`LIVE ${fmt(180)} – ${fmt(B + 1)} · "Countdown from Đà Lạt!" · ended: connection lost`, `LIVE ${fmt(180)} – ${fmt(B + 1)} · "Đón giao thừa ở Đà Lạt!" · kết thúc: mất kết nối`), L(`LIVE ${fmt(B + 11)} – ${fmt(250)} · "Sorry guys, I\'m back!"`, `LIVE ${fmt(B + 11)} – ${fmt(250)} · "Xin lỗi mọi người, mình quay lại rồi!"`)],
          [L(`LIVE ${fmt(180)} – ${fmt(250)} · "Countdown from Đà Lạt!" · one stream, filmed from his room by candlelight during the power cut`, `LIVE ${fmt(180)} – ${fmt(250)} · "Đón giao thừa ở Đà Lạt!" · một buổi liền, quay trong phòng bằng ánh nến lúc cúp điện`)]) },
      b_st_sau: { who: 'B', look: 'statement', icon: 'pen', title: L('Statement: Uncle Sáu (neighbour)', 'Lời khai: Chú Sáu (hàng xóm)'),
        rows: on('bao', [L('"I chatted with Bảo over the gate while he watched the bánh chưng fire."', '"Tôi đứng ở cổng nói chuyện với Bảo trong lúc cậu ấy canh nồi bánh chưng."'), L('"When the power went, he said he\'d fetch more firewood and went into the house through the front door."', '"Lúc cúp điện, cậu ấy nói đi lấy thêm củi rồi đi vào nhà bằng cửa trước."'), L('"He was gone about ten minutes. Firewood is kept at the back, isn\'t it? He came back with none."', '"Đi chừng mười phút. Củi để ở phía sau mà nhỉ? Quay lại tay không."')],
          [L('"I chatted with Bảo over the gate while he watched the bánh chưng fire."', '"Tôi đứng ở cổng nói chuyện với Bảo trong lúc cậu ấy canh nồi bánh chưng."'), L('"When the power went, we stood by the fire and talked about the wedding. He never left the fire."', '"Lúc cúp điện, hai chú cháu đứng cạnh bếp lửa nói chuyện đám cưới. Cậu ấy không rời bếp lần nào."'), L(`"I went home just before midnight, about ${fmt(230)}."`, `"Tôi về nhà ngay trước giao thừa, khoảng ${fmt(230)}."`)]) },
      b_st_tu: { who: 'B', look: 'statement', icon: 'pen', title: L('Statement: Uncle Tư', 'Lời khai: Ông Tư'),
        rows: on('tu', [L('"When the power went I was already at the generator. I worked on it the whole time."', '"Lúc cúp điện tôi đã ở chỗ máy phát rồi. Tôi sửa nó suốt."'), L('"Khoa? He came out to help, yes."', '"Khoa à? Có, nó ra phụ."')],
          on('khoa', [L('"I was at the generator from the start. Khoa only turned up about ten minutes later, from the house side, with his phone torch."', '"Tôi ra máy phát ngay từ đầu. Khoa phải mười phút sau mới ra, từ phía nhà, cầm đèn điện thoại."')],
            [L('"Khoa and I were at the generator together the whole time. He held the torch while I fixed it."', '"Tôi với Khoa ở chỗ máy phát với nhau suốt. Nó cầm đèn cho tôi sửa."')])) },
      b_st_khoa: { who: 'B', look: 'statement', icon: 'pen', title: L('Statement: Khoa', 'Lời khai: Anh Khoa'),
        rows: on('khoa', [L('"I went straight out to the generator with Uncle Tư and stayed there till the lights came back."', '"Tôi ra máy phát với ông Tư ngay và ở đó đến khi có điện lại."')],
          on('tu', [L('"I went out to the generator but Uncle Tư wasn\'t there. I waited in the rain like a fool. He turned up about ten minutes later, from the back door."', '"Tôi ra máy phát mà không thấy ông Tư đâu. Đứng chờ dưới mưa như thằng ngốc. Mười phút sau ông mới ra, từ cửa sau."')],
            [L('"I was at the generator with Uncle Tư the whole time."', '"Tôi ở chỗ máy phát với ông Tư suốt."')])) },
      b_evn: { who: 'B', look: 'notice', icon: 'bolt', title: L('Power company notice', 'Thông báo của điện lực'), rows: [L(`Storm: power cut in Ward 8 from ${fmt(B)} until morning.`, `Do mưa bão: mất điện khu vực Phường 8 từ ${fmt(B)} đến sáng.`), L('Houses with a generator kept their lights.', 'Nhà có máy phát vẫn có điện.')] },
      // chapter 2
      b_phone: { who: 'B', look: 'phone', icon: 'phone', title: L('Thảo\'s phone', 'Điện thoại của Thảo'), lock: '2611', lt: L('Found by Lan under the bougainvillea in the back garden. The lock screen says: "Hint: Mum\'s birthday (ddmm)".', 'Lan tìm thấy dưới chậu hoa giấy ở vườn sau. Màn hình khóa ghi: "Gợi ý: sinh nhật Mẹ (ngày tháng)".'),
        intro: L('Opened with Thảo\'s permission.', 'Mở với sự đồng ý của Thảo.'),
        rows: [L(`Photo, ${fmt(B + 8)}: very dark. The hallway by the altar room door. A figure holding a phone torch, turned away. You can see a ${DARK ? 'DARK' : 'PALE'} sleeve and a red cloth bundle under one arm.`, `Ảnh, ${fmt(B + 8)}: rất tối. Hành lang cạnh cửa phòng thờ. Một người cầm đèn điện thoại, quay lưng. Thấy được ống tay áo màu ${DARK ? 'TỐI' : 'SÁNG'} và gói vải đỏ kẹp dưới nách.`),
          L(`Note, ${fmt(B + 9)}: "ai vào phòng thờ lúc cúp điện?? sáng mai nói bà" (who went into the altar room in the blackout?? tell grandma in the morning)`, `Ghi chú, ${fmt(B + 9)}: "ai vào phòng thờ lúc cúp điện?? sáng mai nói bà"`),
          L('Alarm 5:15 am: "Nấu cơm sáng mùng 1"', 'Báo thức 05:15: "Nấu cơm sáng mùng 1"'), L('Last photo, 5:47 am: blurry, the storeroom door, then nothing.', 'Ảnh cuối, 05:47: mờ, cửa nhà kho, rồi không còn gì.')] },
      b_morning: { who: 'B', look: 'notebook', icon: 'pen', title: L('Lan\'s notes about the morning', 'Lan ghi lại buổi sáng'), rows: [L('5:00 · Grandma up, lights incense, opens the drawer: THE GOLD IS GONE', '05:00 · Bà dậy thắp hương, mở ngăn kéo: MẤT VÀNG'), L('5:40 · Thảo goes out the back door "to get herbs"', '05:40 · Thảo ra cửa sau "hái rau thơm"'), L('6:00 – 8:30 · everyone searching the house, nobody notices Thảo is missing', '06:00 – 08:30 · cả nhà lục tìm, không ai để ý Thảo vắng mặt'), L('8:40 · I find her phone in the garden and hear her knocking in the storeroom', '08:40 · Tôi thấy điện thoại của Thảo ngoài vườn và nghe tiếng gõ trong nhà kho')] },
      b_light: { who: 'B', look: 'log', icon: 'bolt', title: L('Back garden motion light', 'Đèn cảm biến vườn sau'), table: true, intro: L('The cameras only record at night until 1 am, but the light keeps its own list.', 'Camera chỉ ghi ban đêm đến 1 giờ, nhưng đèn cảm biến tự lưu danh sách.'), rows: [['5:41', L('on 1 min', 'sáng 1 phút')], ['5:46', L('on 3 min', 'sáng 3 phút')], ['5:52', L('on 1 min', 'sáng 1 phút')]] },
      // chapter 3: letters and money
      m_khoa: { who: 'B', look: 'notice', icon: 'bolt', title: L('Bank letter to Trần Văn Khoa', 'Thư ngân hàng gửi Trần Văn Khoa'), rows: on('khoa', [L('FINAL NOTICE: your loan of 900 million đồng for the Bảo Lộc coffee farm is overdue.', 'THÔNG BÁO CUỐI: khoản vay 900 triệu đồng cho vườn cà phê Bảo Lộc đã quá hạn.'), L('If not paid by mùng 10, the land will be seized.', 'Nếu không thanh toán trước mùng 10, đất sẽ bị phát mãi.')],
        [L('Your loan of 900 million đồng for the coffee farm: your request is APPROVED.', 'Khoản vay 900 triệu đồng cho vườn cà phê: yêu cầu của anh ĐÃ ĐƯỢC DUYỆT.'), L('New date: two more years to pay.', 'Gia hạn thêm hai năm.')]) },
      m_hanh: { who: 'B', look: 'log', icon: 'log', title: L('Homestay account book', 'Sổ sách homestay'), table: true, rows: on('hanh', [[L('Dec', 'Tháng 12'), L('80 million taken out, "advance", signed Hạnh', 'rút 80 triệu, "tạm ứng", Hạnh ký')], [L('Not returned', 'Chưa hoàn lại'), L('Grandma checks the books on mùng 3', 'Mùng 3 bà kiểm sổ')]],
        [[L('Dec', 'Tháng 12'), L('80 million taken out, "advance", signed Hạnh', 'rút 80 triệu, "tạm ứng", Hạnh ký')], [L('28 Dec', '28/12'), L('80 million RETURNED, checked and signed by Grandma', 'đã HOÀN LẠI 80 triệu, bà kiểm và ký')]]) },
      m_duc: { who: 'B', look: 'phone', icon: 'phone', title: L('Messages on Đức\'s phone', 'Tin nhắn trong điện thoại của Đức'), intro: L('Đức showed them, unwillingly.', 'Đức miễn cưỡng đưa ra.'), rows: on('duc', [L('"Online loan: 150 million. Deadline: MÙNG 2."', '"Vay online: 150 triệu. Hạn chót: MÙNG 2."'), L('"We know where your grandma lives. Don\'t make us come to Đà Lạt."', '"Tụi tao biết nhà bà mày ở đâu. Đừng để tụi tao lên tận Đà Lạt."')],
        [L('"Online loan: 150 million."', '"Vay online: 150 triệu."'), L('"Received in full. Account closed. Happy New Year."', '"Đã nhận đủ. Tất toán. Chúc mừng năm mới."')]) },
      m_bao: { who: 'B', look: 'phone', icon: 'phone', title: L('Message from Bảo\'s mother', 'Tin nhắn mẹ Bảo gửi'), rows: on('bao', [L('"Con ơi, mẹ xin lỗi, nhà mình chỉ lo được 1 cây vàng sính lễ."', '"Con ơi, mẹ xin lỗi, nhà mình chỉ lo được 1 cây vàng sính lễ."'), L('(My son, I\'m sorry: our family can only find 1 tael for the wedding gifts. They will look down on us.)', '"Bên nhà gái sẽ coi thường mình mất."')],
        [L('"Con yên tâm, mẹ lo đủ 3 cây vàng sính lễ rồi."', '"Con yên tâm, mẹ lo đủ 3 cây vàng sính lễ rồi."'), L('(Don\'t worry, son: I have the 3 taels of wedding gold ready.)', '"Ăn Tết vui bên nhà gái nha con."')]) },
      m_tu: { who: 'B', look: 'letter', icon: 'pen', title: L('Letter about selling the villa', 'Thư về việc bán biệt thự'), rows: on('tu', [L('From the buyer\'s lawyer: "The caretaker (Mr. Tư) must move out of the garden house by 30 June."', 'Luật sư bên mua: "Người trông nhà (ông Tư) phải dọn khỏi nhà nhỏ trong vườn trước 30/6."'), L('Grandma\'s note in the margin: "Chưa nói với Tư." (Haven\'t told Tư yet.)', 'Bà ghi bên lề: "Chưa nói với Tư."')],
        [L('From the buyer\'s lawyer: the sale is off. Grandma refused to sell.', 'Luật sư bên mua: hủy mua bán. Bà không chịu bán.'), L('Grandma\'s note: "Tư ở đây trọn đời." (Tư stays here for life.)', 'Bà ghi: "Tư ở đây trọn đời."')]) },
      b_car: { who: 'B', look: 'receipt', icon: 'phone', title: L('Seats booked down the pass', 'Danh sách đặt xe xuống đèo'), intro: L('Anh Ba\'s minibus, the first one down when the pass reopens at 4 pm.', 'Xe trung chuyển của anh Ba, chuyến đầu tiên khi đèo thông lúc 16:00.'), table: true,
        rows: [[L('16:00', '16:00'), PEOPLE[V].short + L(' · 1 seat · "a heavy bag"', ' · 1 ghế · "có túi nặng"')], [L('18:00', '18:00'), L('Lan & Bảo · 2 seats', 'Lan & Bảo · 2 ghế')].map((x, i) => i === 1 && V === 'bao' ? L('Lan · 1 seat', 'Lan · 1 ghế') : x), [L('mùng 3', 'mùng 3'), L('the rest of the family', 'những người còn lại')]] },
      b_pass: { who: 'B', look: 'notice', icon: 'bolt', title: L('Road notice', 'Thông báo giao thông'), rows: [L('Landslide on the mountain pass. Closed overnight.', 'Sạt lở trên đèo. Đóng cửa qua đêm.'), L('Reopens mùng 1, 4:00 pm.', 'Thông xe mùng 1, lúc 16:00.')] },
    };
    const DRAWERS = [
      { name: L('Front desk', 'Lễ tân'), docs: ['b_plan', 'b_book', 'b_keys'] },
      { name: L('Grandma\'s papers', 'Giấy tờ của bà'), docs: ['b_gold', 'b_evn'] },
      { name: L('Statements', 'Lời khai'), docs: ['b_gen', 'b_st_tu', 'b_st_khoa', 'b_st_sau', 'b_call', 'b_live'] },
      { name: L('Found this morning', 'Tìm thấy sáng nay'), docs: ['b_phone', 'b_morning', 'b_light'], ch: 2 },
      { name: L('Letters & money', 'Thư từ & tiền bạc'), docs: ['m_khoa', 'm_hanh', 'm_duc', 'm_bao', 'm_tu', 'b_car', 'b_pass'], ch: 3 },
    ];

    // ---------- interviews (q: [question, answer, chapter]) ----------
    const CAUGHT = {
      khoa: L('"I... went back for my cigarettes before going out to the shed. That\'s all."', '"Tôi... quay vào lấy thuốc lá rồi mới ra máy phát. Có vậy thôi."'),
      hanh: L('"I went to look for candles. In my own house. Is that a crime?"', '"Tôi đi tìm nến. Trong nhà tôi. Có tội à?"'),
      duc: L('"I came down for a sec, my phone died... I mean, the Wi-Fi died."', '"Em xuống một chút, điện thoại hết... à không, Wi-Fi mất."'),
      bao: L('"I needed the toilet. Do I have to say that out loud?"', '"Em đi vệ sinh. Phải nói to ra vậy sao?"'),
      tu: L('"The key to the shed... I went to get the key." He won\'t look at you.', '"Chìa khóa nhà máy... tôi đi lấy chìa." Ông không nhìn bạn.'),
    };
    const TALK = {
      khoa: { q: [[L('Where were you during the power cut?', 'Lúc cúp điện anh ở đâu?'), on('khoa', L('"At the generator with Uncle Tư, from the first minute."', '"Ở chỗ máy phát với ông Tư, ngay từ phút đầu."'), L('"At the generator, with Uncle Tư. Ask him."', '"Ở chỗ máy phát, với ông Tư. Hỏi ông ấy đi."'))],
          [L('Did you go into the office tonight?', 'Tối qua anh có vào văn phòng không?'), on('khoa', L('"I looked for a lighter there before the power went. Didn\'t find one."', '"Tôi vào tìm bật lửa trước lúc cúp điện. Không thấy."'), L('"No. That\'s Hạnh\'s place."', '"Không. Chỗ đó của Hạnh."'))],
          [L('How is the coffee farm?', 'Vườn cà phê thế nào rồi anh?'), on('khoa', L('"Fine. Fine!" He goes red.', '"Ổn. Ổn mà!" Anh đỏ mặt.'), L('"Bad year, but the bank gave me two more years. I\'ll pull through."', '"Năm nay mất mùa, nhưng ngân hàng cho gia hạn hai năm. Sẽ qua thôi."')), 3]],
        show: { m_khoa: on('khoa', L('"Who gave you that? That\'s private!"', '"Ai đưa cái đó? Chuyện riêng của tôi!"'), L('"See? Two more years. I don\'t need anybody\'s gold."', '"Thấy chưa? Gia hạn hai năm. Tôi không cần vàng của ai."')), b_gen: on('khoa', L('He reads it twice. "Uncle Tư\'s memory is going."', 'Anh đọc hai lần. "Ông Tư lẩm cẩm rồi."'), L('"There. Together the whole time."', '"Đó. Ở cùng nhau suốt."')), d_ash: on('khoa', L('"One cigarette. I was busy."', '"Một điếu. Tôi bận."'), L('"Yes, those are mine. Four, while Tư swore at the generator."', '"Ừ, của tôi. Bốn điếu, trong lúc ông Tư chửi cái máy."')) },
        shrug: L('"That\'s nothing to do with me."', '"Chuyện đó không liên quan đến tôi."') },
      hanh: { q: [[L('Where were you during the power cut?', 'Lúc cúp điện chị ở đâu?'), L('"In the kitchen, on the phone to my sister in Huế, the whole time."', '"Trong bếp, gọi cho em gái ở Huế, suốt lúc đó."')],
          [L('Who uses the key box?', 'Ai dùng hộp chìa khóa?'), L('"Everyone. I run the homestay, so me most of all. I was in the office around 10:10 for the bookings."', '"Ai cũng dùng. Tôi quản lý homestay nên tôi dùng nhiều nhất. Khoảng 22:10 tôi vào văn phòng làm sổ đặt phòng."')],
          [L('Grandma checks the books on mùng 3?', 'Mùng 3 bà kiểm sổ phải không?'), on('hanh', L('"Every year. Nothing to worry about." Her voice is too bright.', '"Năm nào cũng vậy. Có gì đâu mà lo." Giọng chị tươi quá mức.'), L('"Yes. I borrowed some in December and paid it all back. Mẹ signed it."', '"Ừ. Tháng 12 tôi có tạm ứng, đã trả đủ rồi. Mẹ đã ký."')), 3]],
        show: { b_call: on('hanh', L('"The line kept dropping. Storms." She folds her arms.', '"Sóng chập chờn. Mưa bão mà." Chị khoanh tay.'), L('"Twenty-six minutes. My sister talks a lot."', '"Hai mươi sáu phút. Em tôi nói nhiều lắm."')), m_hanh: on('hanh', L('She goes pale. "I was going to put it back. After Tết."', 'Chị tái mặt. "Tôi định trả lại. Sau Tết."'), L('"Returned. Signed by Mẹ. Satisfied?"', '"Trả rồi. Mẹ ký đây. Vừa lòng chưa?"')), a_list: L('"Mùng 3, the books, yes. It\'s on every list I write."', '"Mùng 3 kiểm sổ, ừ. Danh sách nào tôi cũng ghi."') },
        shrug: L('"I don\'t know what you want me to say."', '"Tôi không biết bạn muốn tôi nói gì."') },
      duc: { q: [[L('Where were you during the power cut?', 'Lúc cúp điện em ở đâu?'), L('"Upstairs, livestreaming the countdown. Thousands of people saw me."', '"Trên lầu, livestream đón giao thừa. Hàng nghìn người thấy em."')],
          [L('Why did you go to the office tonight?', 'Sao tối qua em vào văn phòng?'), L('"To restart the Wi-Fi. It was slow."', '"Để khởi động lại Wi-Fi. Mạng chậm quá."')],
          [L('Do you owe anyone money?', 'Em có nợ ai không?'), on('duc', L('"No! Why would you... no."', '"Không! Sao lại... không."'), L('"I did. Online loan. I paid it off last month, with my bonus."', '"Có, vay online. Tháng trước em trả hết rồi, bằng tiền thưởng."')), 3]],
        show: { b_live: on('duc', L('"The 4G dropped! It happens!"', '"Mất sóng 4G! Chuyện thường mà!"'), L('"See? One stream, the whole time."', '"Thấy chưa? Một buổi liền, suốt luôn."')), m_duc: on('duc', L('He stares at the floor. "They said they\'d come here. To Grandma\'s."', 'Đức nhìn xuống đất. "Tụi nó nói sẽ lên tận đây. Nhà bà."'), L('"Closed. Paid. Done."', '"Tất toán. Trả rồi. Xong."')), a_shoes: L('"Yeah, the big white ones are mine."', '"Ừ, đôi trắng to là của em."') },
        shrug: L('"Bro, no idea."', '"Em chịu, không biết."') },
      bao: { q: [[L('Where were you during the power cut?', 'Lúc cúp điện anh ở đâu?'), on('bao', L('"At the bánh chưng fire. I never left it."', '"Ở chỗ nồi bánh chưng. Không rời lần nào."'), L('"At the fire, talking to Uncle Sáu over the gate."', '"Ở chỗ bếp lửa, nói chuyện với chú Sáu qua cổng."'))],
          [L('Did you go into the office?', 'Anh có vào văn phòng không?'), on('bao', L('"Once, to charge my phone, before the power went."', '"Một lần, sạc điện thoại, trước lúc cúp điện."'), L('"No."', '"Không."'))],
          [L('Is your family ready for the wedding?', 'Nhà anh chuẩn bị đám cưới tới đâu rồi?'), on('bao', L('"Of course." He smiles too much.', '"Tất nhiên rồi." Anh cười gượng.'), L('"Mum has it all ready. Three taels for the gifts. She\'s very proud."', '"Mẹ lo xong hết. Ba cây vàng sính lễ. Mẹ tự hào lắm."')), 3]],
        show: { b_st_sau: on('bao', L('"Firewood. I said firewood."', '"Củi. Tôi nói là đi lấy củi."'), L('"Uncle Sáu is a good man."', '"Chú Sáu tốt bụng lắm."')), m_bao: on('bao', L('His eyes fill. "Do you know what it\'s like? Everyone watching how much gold your family brings?"', 'Mắt anh đỏ hoe. "Bạn có biết cảm giác đó không? Cả họ nhìn xem nhà trai mang bao nhiêu vàng?"'), L('"See? Mum has it ready."', '"Thấy chưa? Mẹ lo đủ rồi."')), b_car: on('bao', L('"I... have to get back to Saigon early. Work."', '"Em... phải về Sài Gòn sớm. Công việc."'), L('"Lan and I go down together at six."', '"Em với Lan xuống lúc sáu giờ."')) },
        shrug: L('"Sorry, I don\'t know."', '"Xin lỗi, em không biết."') },
      tu: { q: [[L('Where were you during the power cut?', 'Lúc cúp điện ông ở đâu?'), on('tu', L('"At the generator. I was there before it even went off."', '"Ở chỗ máy phát. Tôi ra đó trước cả lúc cúp điện."'), L('"At the generator, with Khoa holding the torch."', '"Ở chỗ máy phát, có Khoa cầm đèn."'))],
          [L('Why did the generator not start by itself?', 'Sao máy phát không tự chạy?'), on('tu', L('"The storm. Storms break things."', '"Do bão. Bão làm hư đủ thứ."'), L('"The auto switch burnt out in the storm. I\'ve told Mrs. Mai a hundred times to buy a new one."', '"Công tắc tự động cháy vì bão. Tôi nói với bà cả trăm lần mua cái mới rồi."'))],
          [L('Is Grandma selling the villa?', 'Bà có bán biệt thự không?'), on('tu', L('A long silence. "Thirty years I\'ve lived in the garden house."', 'Im lặng hồi lâu. "Ba mươi năm tôi sống trong căn nhà nhỏ này."'), L('"Never. She told me herself: I stay here for life."', '"Không bao giờ. Chính bà nói: tôi ở đây trọn đời."')), 3]],
        show: { d_gen: on('tu', L('"The tap... gets knocked sometimes."', '"Cái van... thỉnh thoảng bị va trúng."'), L('"Burnt, see? I told her."', '"Cháy rồi, thấy chưa? Tôi đã nói mà."')), m_tu: on('tu', L('His hands shake. "She didn\'t even tell me."', 'Tay ông run. "Bà còn chưa nói với tôi."'), L('"For life. That\'s my Mrs. Mai."', '"Trọn đời. Bà Mai là vậy."')), b_st_khoa: on('tu', L('"Khoa got the times wrong."', '"Khoa nhớ nhầm giờ."'), L('"Yes, the boy held the torch."', '"Ừ, thằng Khoa cầm đèn."')) },
        shrug: L('"I just look after the garden."', '"Tôi chỉ lo cái vườn thôi."') },
      ba: { q: [[L('When did you put the gold away?', 'Bà cất vàng lúc nào ạ?'), L('"At half past ten, after I lit incense. I locked the drawer and kept the key on my red string. It never left my neck."', '"Mười giờ rưỡi, sau khi thắp nhang. Bà khóa ngăn kéo, đeo chìa vào sợi dây đỏ. Không lúc nào rời cổ."')],
          [L('Where were you in the blackout?', 'Lúc cúp điện bà ở đâu ạ?'), L('"In the living room, with Lan and the candles. Thảo brought more candles from the office."', '"Ở phòng khách, với Lan và mấy cây nến. Thảo đi lấy thêm nến trong văn phòng."')],
          [L('Who knew about the spare key?', 'Ai biết về chìa dự phòng ạ?'), L('"Everybody in this family knows where the key box is. That\'s what hurts."', '"Người trong nhà ai cũng biết hộp chìa ở đâu. Đó mới là điều làm bà đau lòng."')]],
        show: { b_gold: L('"My notebook. Grandpa\'s chest... yes, the year he died."', '"Sổ của bà. Rương của ông... ừ, năm ông mất."'), a_portrait: L('"My husband. 1979. A long time ago."', '"Ông nhà bà. Năm 1979. Lâu lắm rồi."') }, shrug: L('"I am old, child. I don\'t know."', '"Bà già rồi, con ạ. Bà không biết."') },
      lan: { q: [[L('What did you see in the blackout?', 'Lúc cúp điện em thấy gì?'), L('"Nothing, it was pitch dark! I sat with Grandma. Thảo went past with her phone torch to get candles from the office."', '"Chẳng thấy gì, tối om! Em ngồi với bà. Thảo cầm đèn điện thoại đi ngang lấy nến trong văn phòng."')],
          [L('How did you find Thảo?', 'Em tìm thấy Thảo thế nào?'), L('"At 8:40. Her phone was in the grass, and then I heard knocking from the storeroom. The bolt was shut from outside."', '"Lúc 8:40. Điện thoại của Thảo nằm trên cỏ, rồi em nghe tiếng gõ trong nhà kho. Then cửa cài từ ngoài."'), 2]],
        show: {}, shrug: L('"I don\'t know, sorry."', '"Em không biết, xin lỗi."') },
      sau: { q: [[L('Did anyone come or go by the gate?', 'Có ai ra vào cổng không chú?'), L('"Nobody went out the gate all night, I\'d have seen. I stood there until just before midnight."', '"Cả đêm không ai ra cổng, có là tôi thấy. Tôi đứng đó tới sát giao thừa."')]],
        show: {}, shrug: L('"Me? I only came to chat."', '"Tôi á? Tôi chỉ sang chơi."') },
      thao: { q: [[L('What happened this morning?', 'Sáng nay chuyện gì xảy ra?'), L('"I went out for herbs at 5:40. Someone was in the garden with a torch. I followed, I took a photo... someone pushed me into the storeroom and bolted the door."', '"Năm giờ bốn mươi em ra hái rau thơm. Có ai đó cầm đèn ngoài vườn. Em đi theo, chụp một tấm... thì bị ai đó đẩy vào nhà kho rồi cài then."'), 2],
          [L('What did you see in the blackout?', 'Lúc cúp điện em thấy gì?'), L(`"When I went for candles, someone came out of the altar room. I took a photo with my torch but they turned away. A ${DARK ? 'dark' : 'pale'} sleeve, I think, and something red."`, `"Lúc em đi lấy nến, có người từ phòng thờ đi ra. Em bật đèn chụp một tấm nhưng họ quay đi. Hình như ống tay áo màu ${DARK ? 'tối' : 'sáng'}, và cái gì đó màu đỏ."`), 2],
          [L('Why didn\'t you say anything last night?', 'Sao tối qua em không nói?'), L('"It was New Year\'s Eve. I didn\'t want to ruin it. I thought I\'d tell Grandma in the morning."', '"Đêm giao thừa mà. Em không muốn làm hỏng. Em định sáng ra nói với bà."'), 2]],
        show: {}, shrug: L('"I... I don\'t know."', '"Em... em không biết."') },
    };
    Object.values(TALK).forEach((t) => Object.keys(t.show).forEach((k) => { if (t.show[k] == null) delete t.show[k]; }));

    // ---------- chapters ----------
    const CHAPTERS = [
      { title: L('New Year\'s Eve', 'Đêm Giao thừa'), text: L(`<p>Start with the night. Find out <b>when</b> the gold was taken and <b>how</b> the altar drawer was opened. The cameras run from 8 pm to 1 am, but they went dark when the power did.</p>`, `<p>Bắt đầu từ đêm qua. Tìm xem vàng bị lấy <b>lúc nào</b> và ngăn kéo thờ được mở <b>bằng cách nào</b>. Camera ghi từ 20:00 đến 1:00, nhưng tắt khi mất điện.</p>`),
        check: [{ q: L('When was the gold taken?', 'Vàng bị lấy lúc nào?'), right: 'dark', choices: [['early', L('Before 11 pm, while the family ate', 'Trước 23:00, lúc cả nhà ăn cơm')], ['dark', L('In the power cut, before midnight', 'Trong lúc cúp điện, trước giao thừa')], ['late', L('After the countdown, after midnight', 'Sau giao thừa')], ['dawn', L('At dawn, before Grandma woke', 'Lúc rạng sáng, trước khi bà dậy')]] },
          { q: L('How was the altar drawer opened?', 'Ngăn kéo thờ được mở bằng cách nào?'), right: 'spare', choices: [['forced', L('Forced open', 'Bị cạy')], ['grandma', L('With Grandma\'s own key', 'Bằng chìa của bà')], ['spare', L('With the spare key from the office key box', 'Bằng chìa dự phòng trong hộp chìa ở văn phòng')], ['open', L('It was never locked', 'Không hề khóa')]] }],
        lead: L('Thảo didn\'t come to breakfast. Lan has gone looking for her...', 'Thảo không ra ăn sáng. Lan đã đi tìm...') },
      { title: L('The morning of mùng 1', 'Sáng mùng Một'), text: L(`<p>8:40 am: Lan finds <b>Thảo locked in the storeroom</b>, frozen and frightened. Someone pushed her in at dawn and bolted the door. Her phone was lying in the garden.</p><p>The back garden, the storeroom, the generator shed and Thảo's room are open now, and Thảo can talk. Lab tests you sent last night have come back.</p>`, `<p>8:40 sáng: Lan tìm thấy <b>Thảo bị nhốt trong nhà kho</b>, lạnh cóng và hoảng sợ. Có người đẩy cô vào lúc rạng sáng rồi cài then. Điện thoại của cô nằm ngoài vườn.</p><p>Giờ đã vào được vườn sau, nhà kho, nhà máy phát và phòng của Thảo, và Thảo có thể kể lại. Kết quả xét nghiệm gửi đi tối qua đã có.</p>`),
        check: [{ q: L('The person in Thảo\'s night photo was wearing...', 'Người trong ảnh đêm của Thảo mặc áo...'), right: DARK ? 'dark' : 'pale', choices: [['dark', L('Dark clothes', 'Màu tối')], ['pale', L('Pale clothes', 'Màu sáng')], ['red', L('A red áo dài', 'Áo dài đỏ')]] },
          { q: L('Where did the dawn footprints go after the storeroom?', 'Sau nhà kho, dấu chân lúc rạng sáng đi đâu?'), right: { chest: 'house', greenhouse: 'green', banhchung: 'shed', quat: 'roof', tank: 'roof' }[HIDE], choices: [['house', L('Back into the house', 'Trở vào nhà')], ['green', L('To the greenhouse', 'Đến nhà kính')], ['shed', L('To the wood-fire shed', 'Đến chái bếp củi')], ['roof', L('Up to the rooftop', 'Lên sân thượng')]] }],
        lead: L('Someone has booked the first minibus down the pass at 4 pm. The answer is in the letters.', 'Có người đã đặt chuyến xe đầu tiên xuống đèo lúc 16:00. Câu trả lời nằm trong thư từ.') },
      { title: L('The afternoon: the pass reopens', 'Buổi chiều: đèo thông xe'), text: L(`<p>The landslide is cleared: the pass reopens at <b>4 pm</b>, and whoever took the gold will try to leave with it. The attic, the greenhouse, the wood-fire shed and the rooftop are open, and the family's letters are on the desk.</p><p>Find the gold, then say who took it, how they hid it and why.</p>`, `<p>Đã dọn xong chỗ sạt lở: <b>16:00</b> đèo thông xe, và người lấy vàng sẽ tìm cách mang nó đi. Đã vào được gác xép, nhà kính, chái bếp củi và sân thượng, và thư từ của gia đình đang ở trên bàn.</p><p>Hãy tìm ra số vàng, rồi nói ai lấy, giấu bằng cách nào và vì sao.</p>`) },
    ];

    // ---------- the answer ----------
    const NAME = PEOPLE[V].name;
    const ALIBI = { khoa: 'b_gen', tu: 'b_gen', hanh: 'b_call', duc: 'b_live', bao: 'b_st_sau' };
    const breaker = { khoa: ['b_gen', 'b_st_tu', 'd_ash'], tu: ['b_gen', 'b_st_khoa', 'd_gen', 'd_gen_mag'], hanh: ['b_call'], duc: ['b_live'], bao: ['b_st_sau'] }[V];
    const motive = { khoa: 'm_khoa', hanh: 'm_hanh', duc: 'm_duc', bao: 'm_bao', tu: 'm_tu' }[V];
    const strongSet = ['a_key_mag', 'a_floor', 'lab:a_keybox:threads', 'lab:d_bolt:threads', 'd_tracks', 'b_phone', 'e_found', 'b_car', motive, ...breaker, 'a_shoes', 'a_drawer_uv'];
    const story = L(`${NAME} took Grandma's gold. Earlier in the evening they fetched the spare altar key from the office key box. When the storm cut the power at ${fmt(B)} and the cameras went dark, they crept into the altar room with a phone torch, opened the drawer and carried the gold out in Grandma's red cloth, a drop of red candle wax landing on the key. Thảo, fetching candles, saw a figure and took a dark photo. At dawn, ${NAME.split(' ').pop()} went to move the gold to a better hiding place; Thảo followed with her phone, so ${PEOPLE[V].short} pushed her into the storeroom and bolted the door, then hid the gold for good. They booked the first minibus down the pass.`,
      `${NAME} đã lấy vàng của bà. Từ đầu buổi tối, người này lấy chìa dự phòng ngăn kéo thờ trong hộp chìa ở văn phòng. Khi bão làm cúp điện lúc ${fmt(B)} và camera tắt, họ cầm đèn điện thoại lẻn vào phòng thờ, mở ngăn kéo, mang vàng đi trong tấm vải đỏ của bà, làm rơi một giọt sáp nến đỏ lên chìa khóa. Thảo đi lấy nến, thấy một bóng người và chụp được một tấm ảnh tối. Rạng sáng, ${PEOPLE[V].short} đi dời vàng đến chỗ giấu kỹ hơn; Thảo cầm điện thoại đi theo, nên bị ${PEOPLE[V].short} đẩy vào nhà kho cài then, rồi giấu vàng hẳn. Người này đã đặt chuyến xe đầu tiên xuống đèo.`);
    const timeline = [[fmt(150), L('Grandma puts 10 taels of gold in the altar drawer and keeps the key on her red string.', 'Bà cất 10 cây vàng vào ngăn kéo thờ, đeo chìa vào sợi dây đỏ.')],
      [{ khoa: fmt(B - 14), bao: fmt(B - 13), hanh: fmt(130), duc: fmt(192), tu: fmt(183) }[V], L(`${PEOPLE[V].short} is in the office and takes the spare altar key.`, `${PEOPLE[V].short} vào văn phòng và lấy chìa dự phòng.`)],
      [fmt(B), L('The storm cuts the power. The cameras go dark.', 'Bão làm cúp điện. Camera tắt.')], [fmt(W), L(`${PEOPLE[V].short} opens the altar drawer with the spare key.`, `${PEOPLE[V].short} mở ngăn kéo thờ bằng chìa dự phòng.`)],
      [fmt(B + 8), L('Thảo photographs a figure leaving the altar room with a red bundle.', 'Thảo chụp được bóng người rời phòng thờ với gói vải đỏ.')], [fmt(B + 16), L('The generator is started by hand. The lights come back.', 'Máy phát được nổ bằng tay. Có điện lại.')],
      ['5:00', L('Grandma finds the drawer empty.', 'Bà phát hiện ngăn kéo trống.')], ['5:47', L(`Thảo follows someone in the garden and is locked in the storeroom by ${PEOPLE[V].short}.`, `Thảo đi theo một người ngoài vườn và bị ${PEOPLE[V].short} nhốt vào nhà kho.`)],
      ['5:52', L(`The gold goes to its last hiding place: ${(HOW.find((h) => h[0] === HIDE) || ['', ''])[1].toLowerCase()}.`, `Vàng được đem giấu lần cuối: ${(HOW.find((h) => h[0] === HIDE) || ['', ''])[1].toLowerCase()}.`)]];
    const herring = (k) => ({ khoa: [PEOPLE.khoa.name, L('had a big bank loan, but the bank gave him two more years, and Uncle Tư was with him at the generator.', 'có khoản vay ngân hàng lớn, nhưng đã được gia hạn hai năm, và ông Tư ở cùng anh chỗ máy phát.')],
      hanh: [PEOPLE.hanh.name, L('took money from the homestay, but she paid it back and Grandma signed for it; her phone call covers the blackout.', 'đã tạm ứng tiền homestay, nhưng đã trả lại và bà đã ký; cuộc gọi của chị phủ hết lúc cúp điện.')],
      duc: [PEOPLE.duc.name, L('had an online loan, but it was paid off, and his livestream ran the whole time.', 'có khoản vay online, nhưng đã trả xong, và buổi livestream chạy liền suốt.')],
      bao: [PEOPLE.bao.name, L('never left the bánh chưng fire, as Uncle Sáu says, and his mother had the wedding gold ready.', 'không rời bếp lửa, như chú Sáu kể, và mẹ anh đã lo đủ vàng cưới.')],
      tu: [PEOPLE.tu.name, L('was afraid of losing his home, but Grandma had refused to sell and promised he stays for life; Khoa was with him the whole time.', 'sợ mất chỗ ở, nhưng bà không bán và hứa cho ông ở trọn đời; anh Khoa ở cùng ông suốt.')] })[k];

    // fairness check (test/t_case3_fair.py): the case must be solvable from the clues, whatever version it is
    function check(api) {
      const { whereAt, visibleIn, frameOf, card, camOff, bad } = api;
      if (whereAt(S[V], W).place !== 'tho') bad.push('culprit not in the altar room at W');
      SUSPECTS.filter((s) => s !== V).forEach((s) => { for (let m = B; m <= B + 16; m++) if (whereAt(S[s], m).place === 'tho') { bad.push(s + ' in the altar room in the blackout'); break; } if (!CLUES[ALIBI[s]]) bad.push(s + ' has no alibi record'); });
      for (let m = B; m < B + 16; m++) CAMS.forEach((c) => { if (!camOff(c, m)) bad.push('camera on in the blackout'); });
      let office = false; for (let m = 0; m < B; m++) if (visibleIn(frameOf(`cam:c2:${m}`)).includes(V) && Math.abs(whereAt(S[V], m).x - 0.55) < 0.02) office = true;
      if (!office) bad.push('culprit never seen at the office door before the blackout');
      if (!HOW.some((h) => h[0] === KEY.how) || !WHY.some((h) => h[0] === KEY.why)) bad.push('answer not among the choices');
      strongSet.forEach((id) => { if (!card(id)) bad.push('strong clue missing: ' + id); });
      Object.values(ROOMS).forEach((r) => r.items.forEach((it) => { if (it.c === 'e_found' && !it.t) bad.push('found spot has no text'); }));
      if (Object.values(ROOMS).reduce((n, r) => n + r.items.filter((it) => it.c === 'e_found').length, 0) !== 1) bad.push('gold must be in exactly one place');
    }

    return {
      id: 'tet', num: '003', cat: 'big', save: true, slowLab: true, title: L('Gold on New Year\'s Eve', 'Vàng Đêm Giao Thừa'), mins: '90-150', variant: V, W, B, code: cfg.code,
      org: L('Hoa Mai Villa Homestay · Đà Lạt', 'Homestay Biệt Thự Hoa Mai · Đà Lạt'), desk: 'control', TOOLS: ['hand', 'light', 'uv', 'mag', 'bag'], BAG: 8,
      SPAN: 300, camText: L('8:00 pm to 1:00 am · tap a screen to make it big', '20:00 đến 1:00 · chạm màn hình để phóng to'), PHOTOS: false, PLACES, BG, ART, LEGEND: [],
      brief: L(`<p><b>Hoa Mai Villa, an old French villa in Đà Lạt. Tết: New Year's Eve and the morning of mùng 1.</b></p>
        <p>The Trần family came home for Tết. On New Year's Eve, Grandma Mai put <b>ten taels of gold</b> in the locked drawer under the ancestor altar: five for her granddaughter Lan's wedding, five for the grandchildren's lì xì.</p>
        <p>A storm, a power cut, a landslide on the pass. At 5 am, when Grandma opened the drawer to give lì xì, <b>the gold was gone</b>. Nobody can leave the mountain until the pass reopens at 4 pm, and the police can't get up the road either. You two are old friends of the family. It is up to you.</p>
        <p>This is a <b>big case</b> in three chapters. Your progress is saved: you can stop and carry on another day.</p>`,
      `<p><b>Biệt thự Hoa Mai, một căn biệt thự Pháp cổ ở Đà Lạt. Tết: đêm Giao thừa và sáng mùng Một.</b></p>
        <p>Gia đình họ Trần về quê ăn Tết. Đêm Giao thừa, bà Mai cất <b>mười cây vàng</b> vào ngăn kéo có khóa dưới bàn thờ ông bà: năm cây cho cháu gái Lan làm của hồi môn, năm cây chia các cháu mừng tuổi.</p>
        <p>Mưa bão, cúp điện, sạt lở trên đèo. 5 giờ sáng, bà mở ngăn kéo để lì xì thì <b>vàng đã biến mất</b>. Không ai xuống núi được cho đến khi đèo thông xe lúc 16:00, và công an cũng chưa lên được. Hai bạn là người quen thân của gia đình. Mọi chuyện trông cậy vào các bạn.</p>
        <p>Đây là <b>vụ án lớn</b> gồm ba chương. Tiến độ được lưu lại: có thể dừng và chơi tiếp hôm khác.</p>`),
      questions: [L('When was the gold taken, and how was the drawer opened?', 'Vàng bị lấy lúc nào, và ngăn kéo được mở bằng cách nào?'), L('Who locked Thảo in the storeroom?', 'Ai nhốt Thảo trong nhà kho?'), L('Where is the gold now, and why was it taken?', 'Giờ vàng ở đâu, và vì sao bị lấy?')],
      PEOPLE, EXTRA, SUSPECTS, CLUES, ROOMS, DRAWERS, TALK, HOW, WHY, KEY, S, CAMS, CAUGHT, CHAPTERS,
      HINTS: [L('The cameras died at the same moment as the power. Something else still worked in the dark: who was where, according to the papers?', 'Camera tắt cùng lúc mất điện. Trong bóng tối vẫn còn thứ khác ghi lại: theo giấy tờ, ai ở đâu?'),
        L('Everyone says where they were in the blackout. Which story does a record or another person NOT back up?', 'Ai cũng nói lúc cúp điện mình ở đâu. Câu chuyện của ai KHÔNG được hồ sơ hay người khác xác nhận?'),
        L('The thief left a trace on the key box and on the storeroom bolt. Send them to the lab and compare with the clothes on the cameras.', 'Kẻ trộm để lại dấu vết trên hộp chìa và then cửa nhà kho. Gửi lab rồi so với quần áo trên camera.'),
        L('Follow the dawn footprints to find the gold.', 'Lần theo dấu chân lúc rạng sáng để tìm vàng.')],
      STRONG: strongSet, KEYLIST: strongSet.filter((k) => !['a_shoes'].includes(k)),
      culprit: V, solved: L(`${NAME} took the gold.`, `${NAME} đã lấy vàng.`), story, timeline,
      herrings: SUSPECTS.filter((k) => k !== V).map(herring),
      wrong: { who: (n) => L(`${n}? Check what the papers say about where they were in the blackout.`, `${n}? Xem giấy tờ nói gì về chỗ người này ở lúc cúp điện.`), how: L('Right person, but the gold isn\'t where you say. Follow the dawn footprints.', 'Đúng người, nhưng vàng không ở đó. Lần theo dấu chân lúc rạng sáng.'), why: L('Right person and right hiding place, but think again about why. Read the letters.', 'Đúng người, đúng chỗ giấu, nhưng hãy nghĩ lại vì sao. Đọc thư từ đi.') },
      fmt, ALIBI, check,
      strongFrame: (f, vis) => f.off || (vis.includes(V) && f.place === 'hl' && f.m < B && f.m > B - 60),
    };
  }
  return { id: 'tet', num: '003', cat: 'big', save: true, title: L('Gold on New Year\'s Eve', 'Vàng Đêm Giao Thừa'), mins: '90-150', make, variants: VARIANTS.length };
});
