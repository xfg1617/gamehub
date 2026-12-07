    /* =========================================================================
       ERA SIEGE (Dec 7 2026, Inna: "add age of war"; our own game in that genre, from prototypes/round15/era-siege.html)
       Two forts at the ends of one field. Buy soldiers (fighter / ranged / heavy: fighters beat ranged, ranged beat heavies,
       heavies beat fighters), they march and fight whatever they meet. Defeated enemies give gold + experience; a full
       experience bar lets you ADVANCE from the Cave era to the Kingdom era (stronger soldiers, a stronger fort). Turrets on the
       fort, one special power per era (Boulder Fall / Arrow Storm). After 7 minutes SIEGE TIME: both forts crumble a little more every second and take extra damage, so every battle ends.
       vs the computer (Easy / Normal / Hard) or online 1 vs 1.
       Online: the host's screen runs the battle (fixed 30 steps a second) and sends a picture of it ~10 times a second
       (S.peek); the other screen draws it and sends its buttons as table actions ('cmd'). Each screen sees itself on the
       left in teal. No rejoin (mod.noRejoin): the battle only lives on the host's screen.
       ========================================================================= */
    (function eraSiegeGame() {
      const T = (en, vi) => (typeof LANG !== 'undefined' && LANG.code === 'vi' ? vi : en);
      const $ = (id) => document.getElementById(id);
      // ---------------- the world (all in low-res pixels) ----------------
      const H = 170, GROUND = 142, L = 560, FORT = 48;
      const TEAM = ['#2DD4BF', '#FB7185'], TEAM_D = ['#16907F', '#B8475A'];
      const ERAS = [
        { name: ['CAVE', 'ĐỒ ĐÁ'], base: 600, need: 1300, sky: ['#F2A65A', '#F7C97E', '#FBE3A8'], hill: '#9A5A3A', hill2: '#7A4530', ground: '#6E4A2A', grass: '#7FA34A',
          units: [
            { id: 'club', name: ['Club Fighter', 'Chiến Binh Chùy'], role: 'm', cost: 15, hp: 55, dmg: 9, rng: 5, spd: 15, cd: 0.9, tt: 1.0, w: 6 },
            { id: 'sling', name: ['Rock Slinger', 'Thợ Ném Đá'], role: 'r', cost: 25, hp: 40, dmg: 7, rng: 56, spd: 14, cd: 1.2, tt: 1.3, w: 6 },
            { id: 'mammoth', name: ['Mammoth Rider', 'Kỵ Sĩ Voi Ma Mút'], role: 'h', cost: 110, hp: 300, dmg: 24, rng: 7, spd: 10, cd: 1.5, tt: 3.0, w: 22 },
          ],
          turret: { name: ['Rock Thrower', 'Máy Ném Đá'], cost: 120, dmg: 12, rng: 75, cd: 1.8, kind: 'rock' },
          special: { name: ['Boulder Fall', 'Mưa Đá Tảng'], cd: 45, n: 9, dmg: 70, kind: 'boulder' } },
        { name: ['KINGDOM', 'VƯƠNG QUỐC'], base: 1200, need: 99999, sky: ['#3B6EA8', '#6FA3D8', '#A9CDEB'], hill: '#4E7A52', hill2: '#3C6442', ground: '#5A4632', grass: '#5FA055',
          units: [
            { id: 'sword', name: ['Swordsman', 'Kiếm Sĩ'], role: 'm', cost: 45, hp: 150, dmg: 20, rng: 5, spd: 15, cd: 0.9, tt: 1.2, w: 7 },
            { id: 'archer', name: ['Archer', 'Cung Thủ'], role: 'r', cost: 65, hp: 100, dmg: 15, rng: 70, spd: 14, cd: 1.1, tt: 1.5, w: 6 },
            { id: 'knight', name: ['Knight', 'Hiệp Sĩ'], role: 'h', cost: 260, hp: 700, dmg: 50, rng: 8, spd: 13, cd: 1.4, tt: 3.4, w: 20 },
          ],
          turret: { name: ['Crossbow', 'Nỏ Lớn'], cost: 320, dmg: 22, rng: 90, cd: 1.1, kind: 'bolt' },
          special: { name: ['Arrow Storm', 'Mưa Tên'], cd: 55, n: 30, dmg: 34, kind: 'arrow' } },
      ];
      const nm = (a) => T(a[0], a[1]);
      // fighters beat ranged, ranged beat heavies, heavies beat fighters
      const BEATS = { m: 'r', r: 'h', h: 'm' };
      const mult = (a, b) => (BEATS[a] === b ? 1.5 : BEATS[b] === a ? 0.75 : 1);
      const DT = 1 / 30, SIEGE = 420;      // after 7 minutes forts take much more damage, so every game ends
      const KINDS = ['stone', 'arrow', 'rock', 'bolt', 'boulder'];

      let G = null;   // { S, me, host, sim (host/offline only), view (what is drawn), lvl, ... }

      // ---------------- the battle (runs on the host's screen, or on this device vs the computer) ----------------
      function side(team) { return { team, gold: 175, xp: 0, era: 0, hp: ERAS[0].base, max: ERAS[0].base, q: [], tq: 0, turrets: [null, null], spCd: 0, sent: 0, kills: 0, aiT: 0, plan: 0 }; }
      function newSim(lv) { return { t: 0, sides: [side(0), side(1)], units: [], shots: [], falls: [], fx: [], over: false, winner: -1, id: 1, shake: 0, lv, ev: [] }; }
      const dir = (t) => (t === 0 ? 1 : -1);
      const fortFront = (t) => (t === 0 ? FORT : L - FORT);
      const spawnX = (t) => (t === 0 ? FORT + 4 : L - FORT - 4);
      const rand = Math.random;

      function buy(W, t, k) {
        const sd = W.sides[t], u = ERAS[sd.era].units[k];
        if (!u || W.over || sd.gold < u.cost || sd.q.length >= 5) return false;
        sd.gold -= u.cost; sd.q.push({ era: sd.era, k }); if (sd.q.length === 1) sd.tq = 0;
        W.ev.push(['buy', t]); return true;
      }
      function buildTurret(W, t) {
        const sd = W.sides[t], tr = ERAS[sd.era].turret, i = sd.turrets.indexOf(null);
        if (W.over || i < 0 || sd.gold < tr.cost) return false;
        sd.gold -= tr.cost; sd.turrets[i] = { era: sd.era, cd: 0, cost: tr.cost }; W.ev.push(['turret', t, sd.era]);
        return true;
      }
      function sellTurret(W, t) {
        const sd = W.sides[t]; for (let i = 1; i >= 0; i--) if (sd.turrets[i]) { sd.gold += Math.floor(sd.turrets[i].cost / 2); sd.turrets[i] = null; W.ev.push(['sell', t]); return true; }
        return false;
      }
      function advance(W, t) {
        const sd = W.sides[t]; if (W.over || sd.era >= ERAS.length - 1 || sd.xp < ERAS[sd.era].need) return false;
        sd.xp -= ERAS[sd.era].need; sd.era++; const add = ERAS[sd.era].base - sd.max; sd.max += add; sd.hp += add; sd.spCd = Math.min(sd.spCd, 10);
        W.ev.push(['era', t, sd.era]);
        for (let i = 0; i < 30; i++) W.fx.push({ x: (t ? L - 24 : 24) + (rand() - 0.5) * 40, y: GROUND - 20 - rand() * 40, vx: (rand() - 0.5) * 30, vy: -20 - rand() * 30, t: 1, c: i % 2 ? '#F5B041' : '#F7F4EC' });
        return true;
      }
      function special(W, t) {
        const sd = W.sides[t], sp = ERAS[sd.era].special; if (W.over || sd.spCd > 0) return false;
        sd.spCd = sp.cd; const foes = W.units.filter((u) => u.team !== t && !u.dead);
        for (let i = 0; i < sp.n; i++) {
          const target = foes.length ? foes[(rand() * foes.length) | 0].x : (t === 0 ? L * 0.55 + rand() * L * 0.35 : L * 0.1 + rand() * L * 0.35);
          W.falls.push({ x: target + (rand() - 0.5) * 24, y: -10 - rand() * 70 - i * (sp.kind === 'arrow' ? 3 : 12), vy: sp.kind === 'arrow' ? 160 : 90, team: t, dmg: sp.dmg, kind: sp.kind });
        }
        W.ev.push(['special', t, sd.era]);
        return true;
      }
      function command(W, t, c, k) {
        if (c === 'buy') return buy(W, t, k);
        if (c === 'tur') return buildTurret(W, t);
        if (c === 'sell') return sellTurret(W, t);
        if (c === 'age') return advance(W, t);
        if (c === 'sp') return special(W, t);
        return false;
      }
      const lvOf = (W, t) => (W.ai && W.ai[t]) || null;
      function step(W) {
        if (W.over) return;
        W.t += DT;
        if (W.t > SIEGE && W.t - DT <= SIEGE) W.ev.push(['siege']);
        // siege time: both forts crumble a little faster every second, so even an even battle ends (~1 minute)
        if (W.t > SIEGE) {
          for (const sd of W.sides) sd.hp = Math.max(0, sd.hp - sd.max * 0.01 * DT * (1 + (W.t - SIEGE) / 60));
          if (W.sides.some((sd) => sd.hp <= 0)) {
            const [a, b] = W.sides, ka = a.hp / a.max, kb = b.hp / b.max;
            W.over = true; W.winner = ka !== kb ? (ka > kb ? 0 : 1) : a.kills !== b.kills ? (a.kills > b.kills ? 0 : 1) : (rand() < 0.5 ? 0 : 1);
            W.ev.push(['over', W.winner]); return;
          }
        }
        for (const sd of W.sides) {
          // a little steady income; the side that is behind earns more
          const o = W.sides[1 - sd.team], me = sd.hp / sd.max, them = o.hp / o.max, lv = lvOf(W, sd.team);
          sd.gold += DT * (3 + (them - me > 0.3 ? 2 : 0)) * ({ easy: 0.7, normal: 1, hard: 1.3 }[lv] || 1);
          sd.spCd = Math.max(0, sd.spCd - DT);
          // training: one soldier at a time, it walks out when the gate is clear
          if (sd.q.length) {
            const it = sd.q[0], u = ERAS[it.era].units[it.k];
            sd.tq += DT;
            const busy = W.units.some((q) => q.team === sd.team && !q.dead && Math.abs(q.x - spawnX(sd.team)) < 3);
            if (sd.tq >= u.tt && !busy) {
              sd.q.shift(); sd.tq = 0; sd.sent++;
              W.units.push({ id: W.id++, team: sd.team, def: u, era: it.era, k: it.k, x: spawnX(sd.team), hp: u.hp, cd: 0.3, t: rand(), atk: 0, w: u.w, dead: 0 });
            }
          }
          // turrets shoot the nearest enemy in range
          sd.turrets.forEach((tu, i) => {
            if (!tu) return; tu.cd -= DT; if (tu.cd > 0) return;
            const tr = ERAS[tu.era].turret, tx = sd.team === 0 ? 30 + i * 6 : L - 30 - i * 6, ty = GROUND - 44 - i * 8;
            let best = null, bd = 1e9;
            for (const u of W.units) if (u.team !== sd.team && !u.dead) { const d = Math.abs(u.x - tx); if (d < tr.rng + FORT && d < bd) { bd = d; best = u; } }
            if (!best) return;
            tu.cd = tr.cd; shoot(W, sd.team, tx, ty, best, tr.dmg, tr.kind);
          });
        }
        // soldiers, front ones first so the line moves smoothly
        const order = W.units.filter((u) => !u.dead).sort((a, b) => (a.team === b.team ? dir(a.team) * (b.x - a.x) : 0));
        for (const u of order) {
          if (u.dead) continue;
          const d = dir(u.team); u.t += DT; u.cd -= DT; u.atk = Math.max(0, u.atk - DT);
          let foe = null, fd = 1e9;
          for (const o of W.units) if (o.team !== u.team && !o.dead) { const dd = (o.x - u.x) * d; if (dd > -4 && dd < fd) { fd = dd; foe = o; } }
          const baseD = (fortFront(1 - u.team) - u.x) * d, reach = u.def.rng + u.w / 2;
          let target = null;
          if (foe && fd - foe.w / 2 <= reach) target = foe;
          else if (baseD <= reach) target = 'base';
          if (target) {
            if (u.cd <= 0) {
              u.cd = u.def.cd; u.atk = 0.25;
              const dmg = u.def.dmg * (target === 'base' ? 1.6 : mult(u.def.role, target.def.role)) * (0.9 + rand() * 0.2);
              if (u.def.role === 'r') shoot(W, u.team, u.x + d * 3, GROUND - 12, target, dmg, u.era === 0 ? 'stone' : 'arrow');
              else if (u.def.role === 'h' && target !== 'base') { for (const o of W.units) if (o.team !== u.team && !o.dead && (o.x - u.x) * d > -4 && (o.x - u.x) * d - o.w / 2 <= reach + 8) hit(W, u.team, o, o === target ? dmg : dmg * 0.6 * mult('h', o.def.role)); }
              else hit(W, u.team, target, dmg);
            }
            continue;
          }
          // walk unless a friend is right in front (ranged soldiers never block the ones behind them)
          let blocked = false;
          for (const o of W.units) if (o !== u && o.team === u.team && !o.dead && (u.def.role === 'r' || o.def.role !== 'r')) { const dd = (o.x - u.x) * d; if (dd > 0 && dd < (o.w + u.w) / 2 + 2) { blocked = true; break; } }
          if (!blocked) u.x += d * u.def.spd * DT;
        }
        for (const p of W.shots) {
          p.t += DT; const k = Math.min(1, p.t / p.T);
          p.x = p.x0 + (p.tx - p.x0) * k; p.y = p.y0 + (p.ty - p.y0) * k - Math.sin(k * Math.PI) * p.arc;
          if (k >= 1) { p.done = true; if (p.target === 'base' || !p.target.dead) hit(W, p.team, p.target, p.dmg); }
        }
        W.shots = W.shots.filter((p) => !p.done);
        for (const f of W.falls) {
          f.y += f.vy * DT; f.vy += 140 * DT;
          if (f.y >= GROUND - 2) {
            f.done = true;
            for (const u of W.units) if (u.team !== f.team && !u.dead && Math.abs(u.x - f.x) < (f.kind === 'arrow' ? 6 : 12)) hit(W, f.team, u, f.dmg);
            dust(W, f.x, f.kind === 'arrow' ? 2 : 8, f.kind === 'arrow' ? '#C9D6E3' : '#8A7A6A');
            if (f.kind !== 'arrow') { W.shake = 0.25; W.ev.push(['boom']); }
          }
        }
        W.falls = W.falls.filter((f) => !f.done);
        stepFx(W);
        for (const u of W.units) if (u.dead) u.dead += DT;
        W.units = W.units.filter((u) => !u.dead || u.dead < 0.9);
        W.shake = Math.max(0, W.shake - DT);
        if (W.ai) [0, 1].forEach((t) => { if (W.ai[t]) ai(W, t); });
      }
      function dust(W, x, n, c) { for (let i = 0; i < n; i++) W.fx.push({ x, y: GROUND - 2, vx: (rand() - 0.5) * 50, vy: -rand() * 50, t: 0.6, c }); }
      function stepFx(W) { for (const f of W.fx) { f.x += f.vx * DT; f.y += f.vy * DT; f.vy += 120 * DT; f.t -= DT; } W.fx = W.fx.filter((f) => f.t > 0); if (W.fx.length > 400) W.fx.splice(0, W.fx.length - 400); }
      function shoot(W, team, x, y, target, dmg, kind) {
        const tx = target === 'base' ? fortFront(1 - team) + dir(team) * 10 : target.x, ty = target === 'base' ? GROUND - 20 : GROUND - 8;
        const dist = Math.abs(tx - x), Tt = Math.max(0.25, dist / (kind === 'arrow' || kind === 'bolt' ? 160 : 110));
        W.shots.push({ team, x0: x, y0: y, x, y, tx, ty, T: Tt, t: 0, arc: kind === 'rock' ? 30 : kind === 'stone' ? 14 : 8, dmg, target, kind });
        W.ev.push(['shot', team, kind]);
      }
      function hit(W, team, target, dmg) {
        const sd = W.sides[team];
        if (target === 'base') {
          const e = W.sides[1 - team]; e.hp = Math.max(0, e.hp - dmg * (W.t > SIEGE ? 2.5 + (W.t - SIEGE) / 20 : 1));   // siege time keeps getting stronger, so every battle ends
          sd.xp += dmg * 0.15;
          if (rand() < 0.4) W.fx.push({ x: fortFront(1 - team) + dir(team) * (2 + rand() * 10), y: GROUND - 10 - rand() * 30, vx: -dir(team) * 20, vy: -20, t: 0.5, c: '#8A8A8A' });
          if (e.hp <= 0 && !W.over) { W.over = true; W.winner = team; W.ev.push(['over', team]); }
          return;
        }
        target.hp -= dmg; W.ev.push(['hit']);
        for (let i = 0; i < 3; i++) W.fx.push({ x: target.x, y: GROUND - 8 - rand() * 6, vx: (rand() - 0.5) * 40, vy: -rand() * 40, t: 0.35, c: '#F7F4EC' });
        if (target.hp <= 0 && !target.dead) {
          target.dead = 0.0001; const c = target.def.cost;
          sd.gold += Math.round(c * 0.7); sd.xp += c * 2.2; sd.kills++;
          W.ev.push(['kill', team]);
        }
      }

      // ---------------- the computer player ----------------
      function ai(W, t) {
        const sd = W.sides[t], lv = W.ai[t];
        sd.aiT -= DT; if (sd.aiT > 0) return;
        sd.aiT = { easy: 3, normal: 1.3, hard: 0.8 }[lv] * (0.8 + rand() * 0.4);
        const era = ERAS[sd.era];
        // easy dawdles before moving up an era
        if (sd.era < ERAS.length - 1 && sd.xp >= era.need) { sd.readyAt = sd.readyAt || W.t; if (lv !== 'easy' || W.t - sd.readyAt > 45) { if (advance(W, t)) return; } }
        const foes = W.units.filter((u) => u.team !== t && !u.dead);
        const near = foes.filter((u) => Math.abs(u.x - (t ? L : 0)) < L * 0.45);
        if (sd.spCd <= 0 && (near.length >= (lv === 'easy' ? 8 : 4) || (sd.hp < sd.max * 0.35 && near.length >= 2))) { special(W, t); return; }
        if (lv === 'easy') { const r = rand(); buy(W, t, r < 0.6 ? 0 : r < 0.92 ? 1 : 2); return; }   // random soldiers, mostly cheap ones, no turrets
        const saving = sd.era < ERAS.length - 1 && sd.xp > era.need * 0.8 && near.length < 3;
        if (sd.turrets.includes(null) && sd.gold > era.turret.cost + 80 && W.t > 40 && (lv === 'hard' || sd.turrets[0] === null)) { buildTurret(W, t); return; }
        if (sd.turrets.some((x) => x && x.era < sd.era) && sd.gold > era.turret.cost * 1.4) { sellTurret(W, t); return; }
        if (saving && sd.gold < 200) return;
        if (sd.gold > era.units[2].cost * 1.3 && buy(W, t, 2)) return;
        let k;
        if (near.length >= 2) {   // counter what is coming
          const cnt = { m: 0, r: 0, h: 0 }; near.forEach((u) => (cnt[u.def.role] += u.def.cost));
          const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
          k = era.units.findIndex((u) => BEATS[u.role] === top);
        } else { const plan = [0, 1, 0, 1, 2, 0, 1]; k = plan[sd.plan % plan.length]; sd.plan++; }
        if (k === 2 && sd.gold < era.units[2].cost && lv === 'hard' && sd.gold > 40) return;   // hard saves up for heavies
        if (!buy(W, t, k) && k === 2 && rand() < 0.5) buy(W, t, 0);
      }

      // ---------------- online: a picture of the battle, sent by the host ----------------
      const r1 = (v) => Math.round(v * 10) / 10;
      function snap(W) {
        return {
          t: r1(W.t), o: W.over ? W.winner : -1, sh: W.shake > 0 ? 1 : 0,
          s: W.sides.map((sd) => [Math.floor(sd.gold), Math.floor(sd.xp), sd.era, Math.ceil(sd.hp), sd.max, sd.q.map((q) => q.era * 10 + q.k), r1(sd.tq), sd.turrets.map((x) => (x ? x.era : -1)), r1(sd.spCd), sd.sent, sd.kills]),
          u: W.units.map((u) => [u.id, u.team, u.era, u.k, r1(u.x), Math.ceil(u.hp), u.atk > 0 ? 1 : 0, u.dead ? r1(u.dead) : 0]),
          p: W.shots.map((p) => [r1(p.x), r1(p.y), KINDS.indexOf(p.kind), p.team, p.tx > p.x0 ? 1 : 0]),
          f: W.falls.map((f) => [r1(f.x), r1(f.y), KINDS.indexOf(f.kind), f.team]),
        };
      }
      // the guest builds what to draw from the last two pictures (soldiers glide between them)
      function fromSnap(d, prev, k) {
        const W = G.view || newSim(null);
        const P = new Map(); if (prev) prev.u.forEach((u) => P.set(u[0], u));
        const old = new Map(W.units.map((u) => [u.id, u]));
        W.t = d.t; W.shake = d.sh ? Math.max(W.shake, 0.15) : W.shake;
        W.sides = d.s.map((a, t) => ({ team: t, gold: a[0], xp: a[1], era: a[2], hp: a[3], max: a[4], q: a[5].map((v) => ({ era: Math.floor(v / 10), k: v % 10 })), tq: a[6], turrets: a[7].map((e) => (e < 0 ? null : { era: e })), spCd: a[8], sent: a[9], kills: a[10] }));
        W.units = d.u.map((a) => {
          const was = old.get(a[0]), p = P.get(a[0]), def = ERAS[a[2]].units[a[3]];
          const x = p ? p[4] + (a[4] - p[4]) * k : a[4];
          if (was && a[5] < was.hp && !a[7]) { W.ev.push(['hit']); for (let i = 0; i < 2; i++) W.fx.push({ x, y: GROUND - 8 - rand() * 6, vx: (rand() - 0.5) * 40, vy: -rand() * 40, t: 0.35, c: '#F7F4EC' }); }
          return { id: a[0], team: a[1], era: a[2], k: a[3], def, x, hp: a[5], atk: a[6], dead: a[7], t: was ? was.t : rand(), w: def.w, _x: a[4] };
        });
        W.shots = d.p.map((a) => ({ x: a[0], y: a[1], kind: KINDS[a[2]], team: a[3], tx: a[4] ? 1 : 0, x0: 0 }));
        W.falls = d.f.map((a) => ({ x: a[0], y: a[1], kind: KINDS[a[2]], team: a[3] }));
        return W;
      }

      // ---------------- drawing ----------------
      let C = null, Wd = 0, cam = 0, follow = true, bgs = null, followT = 0;
      const vT = (t) => (t === G.me ? 0 : 1);                         // each screen sees itself on the left, in teal
      const vX = (x) => (G.me === 1 ? L - x : x);
      function fit() {
        const st = $('es-stage'), cv = $('es-cv'); if (!st || !cv) return;
        const K = st.clientHeight / H; if (!K) return;
        Wd = Math.min(L, Math.ceil(st.clientWidth / K)); cv.width = Wd; cv.height = H;
        cv.style.width = (Wd * K) + 'px'; cv.style.left = ((st.clientWidth - Wd * K) / 2) + 'px';
        C = cv.getContext('2d'); C.imageSmoothingEnabled = false; clampCam();
      }
      const clampCam = () => { cam = Math.max(0, Math.min(L - Wd, cam)); };
      const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      function makeBg(e) {
        const c = document.createElement('canvas'); c.width = L; c.height = H; const g = c.getContext('2d'), E = ERAS[e];
        for (let y = 0; y < GROUND; y++) { const k = y / GROUND; g.fillStyle = k < 0.35 ? E.sky[0] : k < 0.7 ? E.sky[1] : E.sky[2]; g.fillRect(0, y, L, 1); }
        g.fillStyle = e ? '#FFF1B8' : '#FFE08A'; for (let y = -7; y <= 7; y++) { const w = Math.round(Math.sqrt(49 - y * y)); g.fillRect(L * 0.62 - w, 30 + y, w * 2, 1); }
        for (let x = 0; x < L; x++) {
          const h1 = 34 + Math.sin(x / 37) * 10 + Math.sin(x / 13) * 4, h2 = 18 + Math.sin(x / 23 + 2) * 7 + Math.sin(x / 7) * 2;
          g.fillStyle = E.hill; g.fillRect(x, GROUND - h1 - 6, 1, h1 + 6);
          g.fillStyle = E.hill2; g.fillRect(x, GROUND - h2, 1, h2);
          if (e === 1 && hash(x, 3) < 0.06) { g.fillStyle = '#2F5236'; const th = 6 + ((hash(x, 9) * 6) | 0); g.fillRect(x - 1, GROUND - h2 - th, 3, th); g.fillRect(x - 2, GROUND - h2 - th + 2, 5, th - 3); g.fillStyle = '#5A3A22'; g.fillRect(x, GROUND - h2, 1, 2); }
          if (e === 0 && hash(x, 4) < 0.03) { g.fillStyle = '#5E3A26'; g.fillRect(x - 2, GROUND - h2 - 3, 5, 3); }
        }
        for (let y = GROUND; y < H; y++) for (let x = 0; x < L; x++) {
          const r = hash(x >> 1, y >> 1);
          g.fillStyle = y < GROUND + 3 ? (r < 0.3 ? '#4F7A35' : E.grass) : r < 0.12 ? '#4A3220' : r > 0.93 ? '#8A6A4A' : E.ground;
          g.fillRect(x, y, 1, 1);
        }
        return c;
      }
      let R = null;
      function spr(x, f, ctx) { const X0 = Math.round(x); R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(f > 0 ? X0 + dx : X0 - dx - w + 1, GROUND + dy, w, h); }; }
      const SKIN = '#D9A066', SKIN2 = '#B5793F', INK = '#050E18';
      function legs(fr, c, x1 = -2, x2 = 1) { if (fr) { R(x1, -4, 1, 4, c); R(x2, -4, 1, 3, c); R(x2 + 1, -1, 1, 1, c); } else { R(x1 + 1, -4, 1, 4, c); R(x2 - 1, -4, 1, 4, c); } }
      // vt = which side it is drawn on (0 = left, faces right)
      function drawUnit(u, x, vt, fr, atk, ctx, id) {
        const f = vt === 0 ? 1 : -1, tc = TEAM[vt];
        spr(x, f, ctx);
        ctx.globalAlpha = u && u.dead ? Math.max(0, 1 - u.dead / 0.9) : 1;
        R(-4, 0, 9, 1, 'rgba(0,0,0,.3)');
        if (id === 'club') {
          legs(fr, SKIN2); R(-2, -9, 5, 5, '#7A4B26'); R(-2, -5, 5, 1, '#5E3A1E'); R(-1, -13, 4, 4, SKIN); R(-1, -14, 4, 2, '#3A2414'); R(-1, -12, 4, 1, tc); R(2, -12, 1, 1, INK);
          if (atk) { R(3, -9, 2, 1, SKIN); R(5, -10, 5, 3, '#8B5A2B'); } else { R(2, -8, 1, 3, SKIN); R(3, -14, 2, 6, '#8B5A2B'); R(3, -15, 3, 2, '#8B5A2B'); }
        } else if (id === 'sling') {
          legs(fr, SKIN2); R(-2, -9, 5, 5, '#A87A44'); R(-1, -13, 4, 4, SKIN); R(-1, -14, 4, 2, '#6B4423'); R(-1, -12, 4, 1, tc); R(2, -12, 1, 1, INK);
          if (atk) { R(2, -13, 1, 4, SKIN); R(2, -17, 1, 4, '#C9B48A'); R(1, -18, 3, 2, '#7A7A7A'); } else { R(2, -8, 1, 3, SKIN); R(3, -6, 1, 3, '#C9B48A'); R(3, -3, 2, 2, '#7A7A7A'); }
        } else if (id === 'mammoth') {
          const b = '#7A4B26', b2 = '#5E3A1E', lg = (dx, up) => R(dx, up ? -6 : -5, 3, 5, b2);
          lg(-9, fr); lg(-5, !fr); lg(4, fr); lg(8, !fr);
          R(-11, -15, 21, 10, b); R(-11, -15, 21, 2, '#93603A'); R(-12, -13, 1, 6, b2);
          R(9, -17, 6, 8, b); R(13, -11, 2, 6 + (atk ? -3 : 0), b2); R(13, -9 + (atk ? -3 : 0), 1, 2, b2); R(11, -10, 5, 1, '#F2E6C8'); R(15, -11, 1, 1, '#F2E6C8'); R(12, -15, 1, 1, INK);
          R(-6, -17, 9, 2, tc); R(-3, -21, 3, 4, '#A87A44'); R(-3, -25, 3, 3, SKIN); R(-3, -26, 3, 1, '#3A2414'); R(-3, -24, 3, 1, tc);
          if (atk) R(0, -22, 9, 1, '#8B5A2B'); else R(1, -29, 1, 9, '#8B5A2B');
        } else if (id === 'sword') {
          legs(fr, '#5A6A7E'); R(-2, -10, 5, 6, '#8D9BAA'); R(-2, -5, 5, 1, '#5A6A7E'); R(-1, -14, 4, 4, SKIN); R(-2, -15, 6, 3, '#A9B6C3'); R(2, -13, 1, 1, INK); R(-1, -16, 4, 1, tc);
          R(-3, -10, 2, 6, tc); R(-3, -10, 2, 1, '#F7F4EC');
          if (atk) { R(3, -9, 2, 1, SKIN); R(5, -9, 7, 1, '#E2E8EE'); R(4, -10, 1, 3, '#8B5A2B'); } else { R(3, -8, 1, 2, SKIN); R(4, -16, 1, 8, '#E2E8EE'); R(3, -8, 3, 1, '#8B5A2B'); }
        } else if (id === 'archer') {
          legs(fr, '#3C5A32'); R(-2, -10, 5, 6, '#4F7A42'); R(-1, -14, 4, 4, SKIN); R(-2, -15, 5, 3, '#3C5A32'); R(2, -13, 1, 1, INK); R(-2, -9, 5, 1, tc); R(-3, -12, 1, 6, '#8B5A2B');
          const bx = atk ? 4 : 3; R(bx, -16, 1, 1, '#8B5A2B'); R(bx + 1, -15, 1, 9, '#8B5A2B'); R(bx, -6, 1, 1, '#8B5A2B'); R(bx, -15, 1, 9, '#E2E8EE'); if (atk) R(1, -11, 5, 1, '#C9D6E3');
          R(2, -10, 2, 1, SKIN);
        } else if (id === 'knight') {
          const h = '#E2E8EE', h2 = '#B7C2CE', lg = (dx, up) => R(dx, up ? -6 : -5, 2, 5, '#6E5A4A');
          lg(-8, fr); lg(-5, !fr); lg(5, fr); lg(8, !fr);
          R(-10, -13, 19, 7, '#8C6A4F'); R(-9, -12, 15, 5, tc); R(-9, -12, 15, 1, '#F7F4EC'); R(8, -18, 4, 8, '#8C6A4F'); R(11, -18, 3, 4, '#8C6A4F'); R(12, -17, 1, 1, INK); R(-11, -12, 2, 5, '#4A3A2E');
          R(-3, -20, 5, 7, h2); R(-2, -25, 4, 5, h); R(-2, -23, 4, 1, INK); R(-2, -26, 4, 1, tc); R(-4, -18, 2, 6, tc);
          if (atk) R(2, -17, 14, 1, '#C9B48A'); else { R(3, -25, 1, 12, '#C9B48A'); R(3, -27, 1, 2, '#E2E8EE'); R(4, -25, 3, 2, tc); }
        }
        ctx.globalAlpha = 1;
      }
      function drawFort(vt, sd, ctx, W) {
        const f = vt === 0 ? 1 : -1, x0 = vt === 0 ? 0 : L - 1, tc = TEAM[vt], hpK = sd.hp / sd.max, now = performance.now();
        const P = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round((f > 0 ? x0 + dx : x0 - dx - w + 1) - cam), GROUND + dy, w, h); };
        if (sd.era === 0) {
          for (let i = 0; i < 46; i++) { const h = Math.round(46 * Math.sqrt(Math.max(0, 1 - Math.pow((i - 20) / 26, 2)))); P(i, -h, 1, h, hash(i, 1) < 0.5 ? '#7A6A5A' : '#6A5A4A'); P(i, -h, 1, 2, '#8E7E6C'); }
          for (let i = 0; i < 70; i++) { const x = (hash(i, 5) * 44) | 0, y = (hash(i, 6) * 40) | 0; P(x, -y - 3, 2, 1, '#5A4A3A'); }
          P(26, -16, 12, 16, '#1E140E'); P(27, -18, 10, 2, '#1E140E'); P(29, -19, 6, 1, '#1E140E');
          const fl = (now / 120 | 0) % 2; P(40, -20, 1, 8, '#5A3A22'); P(39, -23 - fl, 3, 3, '#F5B041'); P(40, -24 - fl, 1, 2, '#FB7185');
          for (let i = 0; i < 4; i++) { P(44 + i * 2, -8, 1, 8, '#EDE3CC'); P(43 + i * 2, -9, 3, 1, '#EDE3CC'); }
          P(12, -62, 1, 18, '#5A3A22'); P(13, -62, 9, 6, tc); P(13, -57, 9, 1, TEAM_D[vt]);
        } else {
          for (let y = 0; y < 36; y++) for (let x = 2; x < 44; x++) P(x, -y - 1, 1, 1, (((x >> 2) + (y >> 2)) % 2 ? '#8D96A0' : '#7E8792'));
          for (let x = 2; x < 44; x += 6) P(x, -40, 4, 4, '#8D96A0');
          for (let y = 0; y < 56; y++) P(6, -y - 1, 12, 1, y % 4 ? '#7E8792' : '#6C7580');
          for (let x = 6; x < 18; x += 4) P(x, -60, 2, 4, '#8D96A0');
          P(10, -50, 4, 6, '#1E2A36'); P(24, -28, 3, 5, '#1E2A36');
          P(32, -18, 11, 18, '#3A2A1E'); P(33, -20, 9, 2, '#3A2A1E'); for (let x = 33; x < 42; x += 2) P(x, -18, 1, 18, '#2A1E14');
          P(11, -76, 1, 16, '#5A3A22'); const wv = (now / 200 | 0) % 2; P(12, -76, 10, 6, tc); P(12 + 8 + wv, -71, 2, 1, tc); P(12, -71, 10, 1, TEAM_D[vt]);
        }
        sd.turrets.forEach((tu, i) => {
          if (!tu) return; const bx = 24 + i * 6, by = -44 - i * 8;
          if (tu.era === 0) { P(bx - 4, by, 9, 3, '#6B4423'); P(bx - 3, by + 3, 2, 2, '#3A2414'); P(bx + 2, by + 3, 2, 2, '#3A2414'); P(bx, by - 6, 1, 6, '#8B5A2B'); P(bx - 1, by - 8, 3, 2, '#7A7A7A'); }
          else { P(bx - 4, by, 9, 4, '#6C7580'); P(bx - 2, by - 3, 8, 2, '#8B5A2B'); P(bx + 5, by - 4, 1, 4, '#C9D6E3'); P(bx - 3, by - 2, 2, 1, tc); }
        });
        const dmg = 1 - hpK;
        for (let i = 0; i < dmg * 30; i++) { const x = 4 + ((hash(i, 11 + vt) * 38) | 0), y = 4 + ((hash(i, 12 + vt) * 30) | 0); P(x, -y, 1 + (i % 2), 1, '#2A2420'); }
        if (hpK < 0.5 && rand() < 0.3) W.fx.push({ x: vX(sd.team === 0 ? 10 + rand() * 30 : L - 10 - rand() * 30), y: GROUND - 40, vx: (rand() - 0.5) * 6, vy: -12, t: 1.4, c: 'rgba(60,60,60,.6)', smoke: 1, v: 1 });
        if (hpK < 0.25) { const fl = (now / 90 | 0) % 3; P(20, -40 - fl, 3, 4 + fl, '#F5B041'); P(21, -42 - fl, 1, 3, '#FB7185'); }
      }
      function draw() {
        const W = G.view; if (!W || !C) return;
        const now = performance.now();
        if (!bgs) bgs = [makeBg(0), makeBg(1)];
        const mine = W.units.filter((u) => u.team === G.me && !u.dead);
        if (follow) { const front = mine.length ? Math.max(...mine.map((u) => vX(u.x))) : FORT; const want = Math.max(0, front - Wd * 0.55); cam += (want - cam) * 0.04; clampCam(); }
        const sx = W.shake > 0 ? Math.round((rand() - 0.5) * 4) : 0;
        C.setTransform(1, 0, 0, 1, sx, 0);
        C.drawImage(bgs[W.sides[G.me].era], Math.round(cam), 0, Wd, H, 0, 0, Wd, H);
        C.fillStyle = 'rgba(255,255,255,.7)';
        for (let i = 0; i < 6; i++) { const x = ((i * 137 + now / 300) % (L + 60)) - 30 - cam * 0.5, y = 14 + i * 7 % 30; C.fillRect(Math.round(x), y, 18, 4); C.fillRect(Math.round(x) + 4, y - 3, 10, 3); }
        W.sides.forEach((sd) => drawFort(vT(sd.team), sd, C, W));
        const vis = W.units.slice().sort((a, b) => b.def.w - a.def.w);
        for (const u of vis) {
          const x = vX(u.x) - cam; if (x < -30 || x > Wd + 30) continue;
          const moving = !u.atk && !u.dead, fr = moving ? ((u.t * 6) | 0) % 2 : 0;
          drawUnit(u, x, vT(u.team), fr, u.atk > 0, C, u.def.id);
          if (!u.dead && u.hp < u.def.hp) { const w = Math.max(6, Math.min(16, u.w)), hy = GROUND - (u.def.role === 'h' ? 31 : 19); C.fillStyle = INK; C.fillRect(Math.round(x - w / 2), hy, w, 2); C.fillStyle = TEAM[vT(u.team)]; C.fillRect(Math.round(x - w / 2), hy, Math.max(1, Math.round(w * u.hp / u.def.hp)), 2); }
        }
        for (const p of W.shots) {
          const x = Math.round(vX(p.x) - cam), y = Math.round(p.y), right = (vT(p.team) === 0);
          if (p.kind === 'arrow' || p.kind === 'bolt') { C.fillStyle = '#E2E8EE'; C.fillRect(x - 2, y, p.kind === 'bolt' ? 5 : 4, 1); C.fillStyle = TEAM[vT(p.team)]; C.fillRect(right ? x - 2 : x + 1, y, 1, 1); }
          else { C.fillStyle = '#5A5A5A'; const s = p.kind === 'rock' ? 3 : 2; C.fillRect(x, y, s, s); }
        }
        for (const fl of W.falls) {
          const x = Math.round(vX(fl.x) - cam), y = Math.round(fl.y);
          if (fl.kind === 'arrow') { C.fillStyle = '#E2E8EE'; C.fillRect(x, y - 4, 1, 5); C.fillStyle = TEAM[vT(fl.team)]; C.fillRect(x, y - 5, 1, 1); }
          else { C.fillStyle = '#5E5246'; C.fillRect(x - 3, y - 3, 7, 6); C.fillStyle = '#7A6E60'; C.fillRect(x - 2, y - 3, 4, 2); C.fillStyle = 'rgba(245,176,65,.6)'; C.fillRect(x - 1, y - 7, 3, 3); }
        }
        for (const f of W.fx) { C.fillStyle = f.c; C.fillRect(Math.round((f.v ? f.x : vX(f.x)) - cam), Math.round(f.y), f.smoke ? 3 : 1, f.smoke ? 3 : 1); }
        C.setTransform(1, 0, 0, 1, 0, 0);
        drawMini(W);
      }
      function drawMini(W) {
        const m = $('es-mcv'); if (!m) return; const M = m.getContext('2d'), k = m.width / L; M.clearRect(0, 0, m.width, 7);
        M.fillStyle = 'rgba(247,244,236,.18)'; M.fillRect(Math.round(cam * k), 0, Math.round(Wd * k), 7);
        M.fillStyle = TEAM[0]; M.fillRect(0, 1, 6, 5); M.fillStyle = TEAM[1]; M.fillRect(m.width - 6, 1, 6, 5);
        for (const u of W.units) if (!u.dead) { M.fillStyle = TEAM[vT(u.team)]; M.fillRect(Math.round(vX(u.x) * k), u.def.role === 'h' ? 1 : 3, u.def.role === 'h' ? 3 : 2, u.def.role === 'h' ? 5 : 3); }
      }

      // ---------------- sounds (the site's own synth) ----------------
      let lastHit = 0;
      const tone = (o) => { try { SFX.tone(o); } catch (e) {} };
      const noise = (o) => { try { SFX.noise(o); } catch (e) {} };
      function sounds(W) {
        for (const e of W.ev) {
          const mine = e[1] === G.me;
          if (e[0] === 'hit') { const n = performance.now(); if (n - lastHit > 70) { lastHit = n; noise({ type: 'lowpass', f1: 1400, d: 0.06, v: 0.22 }); } }
          else if (e[0] === 'kill' && mine) tone({ type: 'square', f1: 880, f2: 1320, d: 0.07, v: 0.12 });
          else if (e[0] === 'buy' && mine) tone({ type: 'square', f1: 520, f2: 780, d: 0.08, v: 0.15 });
          else if (e[0] === 'shot' && (mine || rand() < 0.4)) tone({ type: 'triangle', f1: e[2] === 'arrow' || e[2] === 'bolt' ? 900 : 300, f2: e[2] === 'arrow' || e[2] === 'bolt' ? 500 : 180, d: 0.05, v: 0.1 });
          else if (e[0] === 'boom') noise({ type: 'lowpass', f1: 300, d: 0.18, v: 0.35 });
          else if (e[0] === 'turret') { if (mine) { tone({ type: 'square', f1: 300, f2: 600, d: 0.15, v: 0.2 }); toast(nm(ERAS[e[2]].turret.name).toUpperCase() + T(' BUILT', ' ĐÃ XÂY')); } }
          else if (e[0] === 'sell' && mine) tone({ type: 'square', f1: 700, f2: 300, d: 0.12, v: 0.2 });
          else if (e[0] === 'era') {
            if (mine) { toast(T('YOU ADVANCED TO THE ', 'BẠN ĐÃ LÊN THỜI ') + nm(ERAS[e[2]].name) + '!'); [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'square', f1: f, t: i * 0.12, d: 0.18, v: 0.22 })); bar(); }
            else toast(T('THE ENEMY REACHED THE ', 'ĐỐI THỦ ĐÃ LÊN THỜI ') + nm(ERAS[e[2]].name));
          } else if (e[0] === 'special') { const n2 = nm(ERAS[e[2]].special.name).toUpperCase(); if (mine) { toast(n2 + '!'); tone({ type: 'sawtooth', f1: 200, f2: 60, d: 0.6, v: 0.25 }); } else toast(T('ENEMY ', 'ĐỐI THỦ: ') + n2 + '!'); }
          else if (e[0] === 'siege') { toast(T('SIEGE TIME! BOTH FORTS ARE CRUMBLING', 'GIỜ CÔNG THÀNH! CẢ HAI PHÁO ĐÀI ĐANG SỤP')); tone({ type: 'sawtooth', f1: 220, f2: 110, d: 0.5, v: 0.25 }); }
        }
        W.ev.length = 0;
      }
      let toastT = 0;
      function toast(t) { const el = $('es-toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el && el.classList.remove('on'), 1800); }

      // ---------------- the buttons ----------------
      function icon(era, id) {
        const big = id === 'mammoth' || id === 'knight', c = document.createElement('canvas');
        c.width = big ? 30 : 16; c.height = big ? 31 : 18; const g = c.getContext('2d');
        g.translate(0, c.height - 1 - GROUND); drawUnit(null, big ? 13 : 6, 0, 0, false, g, id);
        return c;
      }
      // what this screen's player can do: on the host / this device it happens at once, otherwise it is sent to the host
      function doCmd(c, k) {
        if (!G || G.over) return false;
        const sd = G.view.sides[G.me];
        if (G.sim) return command(G.sim, G.me, c, k);
        // the guest checks what it can (from the last picture) so a click that can't work says so at once
        const E = ERAS[sd.era];
        const ok = c === 'buy' ? sd.gold >= E.units[k].cost && sd.q.length < 5 : c === 'tur' ? sd.gold >= E.turret.cost && sd.turrets.includes(null) : c === 'sp' ? sd.spCd <= 0 : c === 'age' ? sd.era < ERAS.length - 1 && sd.xp >= E.need : c === 'sell' ? sd.turrets.some(Boolean) : false;
        if (ok) { G.S.act({ t: 'cmd', s: G.me, c, k: k || 0 }); if (c === 'buy') tone({ type: 'square', f1: 520, f2: 780, d: 0.08, v: 0.15 }); }
        return ok;
      }
      function bar() {
        const el = $('es-bar'); if (!el || !G.view) return;
        const me = G.view.sides[G.me], E = ERAS[me.era]; G.barEra = me.era;
        const roles = [T('FIGHTER', 'CẬN CHIẾN'), T('RANGED', 'TẦM XA'), T('HEAVY', 'HẠNG NẶNG')];
        el.innerHTML = E.units.map((u, i) => `<button class="es-btn unit" data-k="${i}"><span class="tag">${roles[i]}</span><span class="ic"></span><span class="nm">${esc(nm(u.name))}</span><span class="pr">${u.cost}</span><span class="q"></span><span class="tr"></span></button>`).join('')
          + `<button class="es-btn" id="es-tur"><span class="ico">⌂</span><span class="nm">${esc(nm(E.turret.name))}</span><span class="pr">${E.turret.cost}</span></button>`
          + `<button class="es-btn sp" id="es-sp"><span class="cdv"></span><span class="ico">✸</span><span class="nm">${esc(nm(E.special.name))}</span><span class="pr" id="es-spt">${T('READY', 'SẴN SÀNG')}</span></button>`
          + `<button class="es-btn age" id="es-age"><span class="ico">▲</span><span class="nm">${me.era < ERAS.length - 1 ? T('Advance Era', 'Lên Thời Đại') : T('Sell turret', 'Bán tháp')}</span><span class="pr" id="es-aget"></span></button>`;
        E.units.forEach((u, i) => { const b = el.querySelector(`.es-btn.unit[data-k="${i}"] .ic`); b.appendChild(icon(me.era, u.id)); });
        el.querySelectorAll('.es-btn.unit').forEach((b) => (b.onclick = () => { if (!doCmd('buy', +b.dataset.k)) nope(b); }));
        $('es-tur').onclick = () => { if (!doCmd('tur')) nope($('es-tur')); };
        $('es-sp').onclick = () => { if (!doCmd('sp')) nope($('es-sp')); };
        $('es-age').onclick = () => { const sd = G.view.sides[G.me]; if (!doCmd(sd.era >= ERAS.length - 1 ? 'sell' : 'age')) nope($('es-age')); };
      }
      function nope(b) { tone({ type: 'square', f1: 180, f2: 120, d: 0.12, v: 0.15 }); if (b && b.animate) b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 200 }); }
      function hud() {
        const W = G.view; if (!W) return;
        const me = W.sides[G.me], foe = W.sides[1 - G.me], E = ERAS[me.era];
        if (G.barEra !== me.era) bar();
        const set = (id, v) => { const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; };
        set('es-gold', Math.floor(me.gold)); set('es-era', nm(E.name));
        const last = me.era >= ERAS.length - 1;
        $('es-xpb').style.width = (last ? 100 : Math.min(100, me.xp / E.need * 100)) + '%';
        set('es-xpl', last ? T('TOP ERA REACHED', 'ĐÃ ĐẾN THỜI ĐẠI CAO NHẤT') : `${T('EXPERIENCE', 'KINH NGHIỆM')} ${Math.floor(me.xp)} / ${E.need}`);
        $('es-hpme').style.width = (me.hp / me.max * 100) + '%'; $('es-hpfoe').style.width = (foe.hp / foe.max * 100) + '%';
        const mm = Math.floor(W.t / 60), ss = Math.floor(W.t % 60); set('es-time', `${mm}:${String(ss).padStart(2, '0')}`);
        $('es-timec').classList.toggle('siege', W.t > SIEGE);
        document.querySelectorAll('.es-btn.unit').forEach((b) => {
          const k = +b.dataset.k, u = E.units[k], n = me.q.filter((q) => q.k === k && q.era === me.era).length;
          b.disabled = me.gold < u.cost || me.q.length >= 5; const q = b.querySelector('.q'); q.style.display = n ? 'block' : 'none'; q.textContent = n;
          const tr = b.querySelector('.tr'), head = me.q[0]; tr.style.width = head && head.k === k && head.era === me.era ? Math.min(100, me.tq / ERAS[head.era].units[k].tt * 100) + '%' : '0';
        });
        const tb = $('es-tur'); if (tb) tb.disabled = me.gold < E.turret.cost || !me.turrets.includes(null);
        const sp = $('es-sp'); if (sp) { sp.disabled = me.spCd > 0; sp.querySelector('.cdv').style.transform = `scaleY(${me.spCd / E.special.cd})`; set('es-spt', me.spCd > 0 ? Math.ceil(me.spCd) + 's' : T('READY', 'SẴN SÀNG')); }
        const ab = $('es-age');
        if (ab) { if (!last) { ab.disabled = me.xp < E.need; set('es-aget', me.xp >= E.need ? T('READY!', 'SẴN SÀNG!') : Math.floor(me.xp / E.need * 100) + '%'); } else { ab.disabled = !me.turrets.some(Boolean); set('es-aget', T('+½ back', 'hoàn ½')); } }
      }

      // ---------------- setup, start, the main loop ----------------
      function open(root) {
        const body = gameShell(root, mod, '', 'es-max mx-auto');
        setupScreen(body, mod, [
          { key: 'lvl', label: 'COMPUTER LEVEL', def: 'normal', local: true, choices: [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']] },
        ], (sel) => {
          const S = npLocal([{ name: profile.username, avatar: profile.avatar }, { bot: true, name: T('Computer', 'Máy'), avatar: '🤖' }], sel);
          start(body, sel, S);
        });
      }
      function start(body, sel, S) {
        const me = S.online ? S.me : 0, host = !S.online || S.isHost;
        G = { S, me, host, tok: ++GT.cur, over: false, lvl: sel.lvl || 'normal', speed: 1, paused: false, barEra: -1, snaps: [] };
        cam = 0; follow = true; bgs = null;
        if (host) {
          G.sim = newSim(G.lvl); G.sim.ai = [S.bot(0) ? G.lvl : null, S.bot(1) ? G.lvl : null];
          if (window.__esBoth) G.sim.ai[me] = window.__esBoth;   // tests: the computer plays this side too
          G.view = G.sim;
        } else G.view = newSim(null);
        const opp = S.name(1 - me);
        body.innerHTML = `<div class="es-app" data-no-tr-skip>
          <div class="es-hud">
            <div class="es-chip gold"><small>${T('GOLD', 'VÀNG')}</small><b id="es-gold">0</b></div>
            <div class="es-chip era"><small>${T('ERA', 'THỜI ĐẠI')}</small><b id="es-era">${nm(ERAS[0].name)}</b></div>
            <div class="es-chip xp"><small id="es-xpl">${T('EXPERIENCE', 'KINH NGHIỆM')}</small><div class="bar"><i id="es-xpb"></i></div></div>
            <div class="es-chip hp me" id="es-seat-${me}"><small>${T('YOUR FORT', 'PHÁO ĐÀI CỦA BẠN')}</small><div class="bar"><i id="es-hpme"></i></div></div>
            <div class="es-chip hp foe" id="es-seat-${1 - me}"><small>${esc(S.online ? opp.toUpperCase() : T('ENEMY FORT', 'PHÁO ĐÀI ĐỊCH'))}</small><div class="bar"><i id="es-hpfoe"></i></div></div>
            <div class="es-chip time" id="es-timec"><small>${T('TIME', 'GIỜ')}</small><b id="es-time">0:00</b></div>
            ${S.online ? '' : `<button class="es-tiny" id="es-spd" title="Game speed">1×</button><button class="es-tiny" id="es-pause" title="Pause">II</button>`}
          </div>
          <div id="es-stage"><canvas id="es-cv"></canvas><div id="es-mini"><canvas id="es-mcv" width="260" height="7"></canvas></div><div class="es-toast" id="es-toast"></div></div>
          <div class="es-bar" id="es-bar"></div>
        </div>`;
        const st = $('es-stage');
        // camera: drag to look around (it follows your front line again after 4 s), tap the strip to jump
        let drag = null;
        const back = () => { clearTimeout(followT); followT = setTimeout(() => { if (!drag) follow = true; }, 4000); };
        gOn(st, 'pointerdown', (e) => { if (e.target.closest('#es-mini')) return; drag = { x: e.clientX, cam }; follow = false; try { st.setPointerCapture(e.pointerId); } catch (_) {} });
        gOn(st, 'pointermove', (e) => { if (!drag) return; const K = st.clientHeight / H; cam = drag.cam - (e.clientX - drag.x) / K; clampCam(); });
        gOn(st, 'pointerup', () => { drag = null; back(); });
        gOn(st, 'wheel', (e) => { cam += (e.deltaX || e.deltaY) * 0.4; clampCam(); follow = false; back(); e.preventDefault(); }, { passive: false });
        gOn($('es-mini'), 'pointerdown', (e) => { const r = $('es-mini').getBoundingClientRect(); cam = (e.clientX - r.left) / r.width * L - Wd / 2; clampCam(); follow = false; back(); e.stopPropagation(); });
        gOn(document, 'keydown', (e) => {
          if (!G || G.over || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
          const sd = G.view.sides[G.me];
          if (e.key === '1' || e.key === '2' || e.key === '3') doCmd('buy', +e.key - 1);
          else if (e.key === 't' || e.key === 'T') doCmd('tur');
          else if (e.key === 's' || e.key === 'S') doCmd('sp');
          else if (e.key === 'a' || e.key === 'A') doCmd(sd.era >= ERAS.length - 1 ? 'sell' : 'age');
          else if (e.key === 'ArrowLeft') { cam -= 20; clampCam(); follow = false; back(); }
          else if (e.key === 'ArrowRight') { cam += 20; clampCam(); follow = false; back(); }
        });
        if (!S.online) {
          $('es-spd').onclick = () => { G.speed = G.speed === 1 ? 2 : 1; $('es-spd').textContent = G.speed + '×'; };
          $('es-pause').onclick = () => { G.paused = !G.paused; $('es-pause').textContent = G.paused ? '▶' : 'II'; if (G.paused) toast(T('PAUSED', 'TẠM DỪNG')); };
        }
        if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => { if (G) fit(); }); ro.observe(st); G.ro = ro; }
        fit(); bar(); hud();
        S.on(apply, () => {});
        if (S.online) {
          S.onPeek = (i, d) => { if (!G || G.host || !d || !d.s) return; G.snaps.push({ d, at: performance.now() }); if (G.snaps.length > 3) G.snaps.shift(); };
          npBar('');
        }
        GT.started = true;
        const tok = G.tok;
        let acc = 0, lastT = performance.now(), lastSend = 0;
        const loop = (now) => {
          if (!G || G.tok !== tok) return;
          gRaf(loop);
          const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
          const W = G.view;
          if (G.host) {
            if (!G.paused && !W.over) { acc += dt * (window.__esFast || G.speed); let n = 0; while (acc >= DT && n < 400) { step(W); acc -= DT; n++; } }
            else stepFx(W);
            if (S.online && now - lastSend > 100) { lastSend = now; S.peek(snap(W)); }
            if (W.over && !G.ending) { G.ending = true; S.act({ t: 'end', w: W.winner, s: -1 }); }
          } else {
            // glide between the last two pictures the host sent
            const sn = G.snaps;
            if (sn.length) {
              const b = sn[sn.length - 1], a = sn.length > 1 ? sn[sn.length - 2] : null, gap = a ? Math.max(60, b.at - a.at) : 100;
              const k = a ? Math.min(1, (now - b.at) / gap) : 1;
              fromSnap(b.d, a && a.d, k);
            }
            stepFx(W); W.shake = Math.max(0, W.shake - dt); W.units.forEach((u) => { u.t += dt; });
          }
          sounds(W); draw(); hud();
        };
        gRaf(loop);
      }
      // every table decision, in the same order on every screen
      function apply(a) {
        if (!G || G.over) return 0;
        if (a.t === 'cmd') { if (G.sim) command(G.sim, a.s, a.c, a.k); return 0; }
        if (a.t === 'end') { finish(a.w, ''); return 0; }
        if (a.t === '_left' || a.t === '_gone' || a.t === 'resign') { finish(1 - a.s, a.t === '_gone' ? 'gone' : 'left'); return 0; }
        return 0;
      }
      function finish(w, why) {
        if (!G || G.over) return; G.over = true;
        const W = G.view, S = G.S, me = W.sides[G.me], win = w === G.me;
        if (G.sim) G.sim.over = true;
        if (win) [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone({ type: 'square', f1: f, t: i * 0.14, d: 0.2, v: 0.25 }));
        else [400, 330, 260, 200].forEach((f, i) => tone({ type: 'square', f1: f, f2: f * 0.9, t: i * 0.2, d: 0.3, v: 0.22 }));
        if (win) { gstat('erasiege').fastest = Math.min(gstat('erasiege').fastest || 9999, Math.round(W.t)); }
        gstat('erasiege').kills = (gstat('erasiege').kills || 0) + me.kills;
        const lvName = { easy: T('Easy', 'Dễ'), normal: T('Normal', 'Vừa'), hard: T('Hard', 'Khó') }[G.lvl] || '';
        reportGame('erasiege', win ? 'win' : 'loss', { xp: win ? (S.online ? 50 : { easy: 25, normal: 40, hard: 60 }[G.lvl] || 40) : 15, label: S.online ? `vs ${S.name(1 - G.me)}` : `vs ${lvName} computer`, n: 2 });
        if (S.online && S.finish) S.finish(w);
        const mm = Math.floor(W.t / 60), ss = String(Math.floor(W.t % 60)).padStart(2, '0');
        const sub = why === 'left' || why === 'gone' ? T(`${S.name(1 - G.me)} left the game. You win!`, `${S.name(1 - G.me)} đã rời trận. Bạn thắng!`)
          : win ? T(`You knocked down the enemy fort in ${mm}:${ss}.`, `Bạn đã phá pháo đài địch trong ${mm}:${ss}.`)
          : T('The enemy broke through. Send a better mix of soldiers, and build a turret early.', 'Đối thủ đã phá được pháo đài. Hãy gửi quân đa dạng hơn và xây tháp sớm.');
        gTimeout(() => {
          if (!G || G.S !== S) return;
          gameResult({ title: win ? T('VICTORY!', 'CHIẾN THẮNG!') : T('YOUR FORT FELL', 'PHÁO ĐÀI ĐÃ THẤT THỦ'), sub, tone: win ? 'amber' : 'coral', sprite: win ? 'trophy' : 'anchor',
            rows: [[T('Soldiers sent', 'Quân đã gửi'), me.sent], [T('Enemies defeated', 'Địch bị hạ'), me.kills], [T('Era reached', 'Thời đại'), nm(ERAS[me.era].name)]],
            againLabel: S.online ? T('Back to setup', 'Về cài đặt') : T('Play again', 'Chơi lại'), again: () => open($('game-root')) });
        }, why ? 300 : window.__fast ? 50 : 1500);
      }

      // tile icon: a little cave fort on the left, a castle on the right, a soldier marching between
      const K = '#050E18', rr = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
      GICONS.erasiege = `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${rr(0, 0, 24, 24, '#F7C97E')}${rr(0, 0, 24, 6, '#F2A65A')}${rr(15, 3, 3, 3, '#FFE08A')}${rr(0, 18, 24, 6, '#6E4A2A')}${rr(0, 18, 24, 1, '#7FA34A')}
        ${rr(0, 11, 7, 7, '#7A6A5A')}${rr(1, 9, 5, 2, '#7A6A5A')}${rr(3, 14, 3, 4, '#1E140E')}${rr(2, 4, 1, 5, '#5A3A22')}${rr(3, 4, 3, 2, '#2DD4BF')}
        ${rr(17, 10, 7, 8, '#8D96A0')}${rr(17, 8, 2, 2, '#8D96A0')}${rr(21, 8, 2, 2, '#8D96A0')}${rr(18, 14, 3, 4, '#3A2A1E')}${rr(22, 3, 1, 5, '#5A3A22')}${rr(19, 3, 3, 2, '#FB7185')}
        ${rr(10, 15, 2, 3, '#B5793F')}${rr(9, 12, 3, 3, '#7A4B26')}${rr(10, 10, 2, 2, '#D9A066')}${rr(10, 10, 2, 1, '#2DD4BF')}${rr(12, 9, 1, 4, '#8B5A2B')}${rr(12, 8, 2, 1, '#8B5A2B')}
        ${rr(14, 15, 1, 1, K)}</svg>`;
      const mod = {
        id: 'erasiege', name: 'Era Siege', icon: 'erasiege', cats: ['board'], sub: '1-2 PLAYERS · ~8 MIN', color: '#F5B041', tone: 'amber', btn: 'amber', flag: 'NEW', noRejoin: true,
        blurb: 'Send soldiers down the field, knock down the enemy fort, and grow from the Cave era to the Kingdom era.',
        rules: { tag: 'STRATEGY · 1-2 PLAYERS', steps: [
          '<strong class="text-bone">Buy soldiers.</strong> They march out of your fort and fight whatever they meet.',
          '<strong class="text-bone">Mix them:</strong> fighters beat ranged, ranged beat heavies, heavies beat fighters.',
          '<strong class="text-bone">Gold and experience:</strong> every enemy you defeat gives both. A little gold also comes in by itself.',
          '<strong class="text-bone">Advance an era:</strong> fill the experience bar, then press Advance Era for much stronger soldiers and a stronger fort.',
          '<strong class="text-bone">Turrets and specials:</strong> turrets guard your fort; the special power rains down on every enemy on the field.',
          '<strong class="text-bone">Win:</strong> knock the enemy fort down. After 7 minutes it is SIEGE TIME: both forts start to crumble, so every battle ends.',
        ], tip: 'Build a turret early, and save your special for when a big group is coming.' },
        profileTiles: (s) => [['WINS', s.wins, 'text-amber'], ['GAMES', s.played, 'text-bone'], ['DEFEATED', s.kills || 0, 'text-teal']],
        engine: { newSim, step, command, snap, ERAS, get G() { return G; } }, open,
        close() { if (G && G.ro) G.ro.disconnect(); G = null; },
        online: { seats: () => 2, min: 2, ranked: false, start: (body, sel, S) => start(body, sel, S) },
      };
      registerGame(mod);
    })();
