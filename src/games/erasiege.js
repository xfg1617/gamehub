    /* =========================================================================
       ERA SIEGE (Dec 7 2026, Inna: "add age of war"; our own game in that genre, from prototypes/round15/era-siege.html)
       v2 same day (Inna: "better sound, graphics, more addicting", "upgradable soldiers", "stats on hover"):
       three eras (Cave → Kingdom → Gunpowder), team-coloured soldiers marching in ranks, hit flashes, falling soldiers,
       gold coins on kills, muzzle flashes, explosions, boulder shadows, forts that shake, crack and collapse, a white
       flash on a new era; battle sounds made by the browser (thuds, clangs, whooshes, musket cracks, cannon booms,
       coins) + war drums in big fights; kill streaks; a COUNTER! tip on the soldier that beats what is coming;
       UPGRADES (fighters / ranged / heavies ★★★, +25 % health and damage each, kept through eras) and a GOLD MINE
       (more income); stat cards on hover (buttons and soldiers on the field); 3 stars per computer level.
       Two forts at the ends of one field. Fighters beat ranged, ranged beat heavies, heavies beat fighters. Defeated
       enemies give gold + experience; a full bar = next era. Turrets, one special per era. After 7 minutes SIEGE TIME:
       both forts crumble a little more every second and take extra damage, so every battle ends.
       Online: the host's screen runs the battle (fixed 30 steps a second) and sends a picture of it ~10 times a second
       (S.peek); the other screen draws it, works out what happened between two pictures (diffEv: hits, kills, shots,
       landings...) for its effects and sounds, and sends its buttons as table actions ('cmd'). Each screen sees itself
       on the left in teal. No rejoin (mod.noRejoin): the battle only lives on the host's screen.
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
        { name: ['KINGDOM', 'VƯƠNG QUỐC'], base: 1300, need: 4800, sky: ['#3B6EA8', '#6FA3D8', '#A9CDEB'], hill: '#4E7A52', hill2: '#3C6442', ground: '#5A4632', grass: '#5FA055',
          units: [
            { id: 'sword', name: ['Swordsman', 'Kiếm Sĩ'], role: 'm', cost: 45, hp: 150, dmg: 20, rng: 5, spd: 15, cd: 0.9, tt: 1.2, w: 7 },
            { id: 'archer', name: ['Archer', 'Cung Thủ'], role: 'r', cost: 65, hp: 100, dmg: 15, rng: 70, spd: 14, cd: 1.1, tt: 1.5, w: 6 },
            { id: 'knight', name: ['Knight', 'Hiệp Sĩ'], role: 'h', cost: 260, hp: 700, dmg: 50, rng: 8, spd: 13, cd: 1.4, tt: 3.4, w: 20 },
          ],
          turret: { name: ['Crossbow', 'Nỏ Lớn'], cost: 320, dmg: 22, rng: 90, cd: 1.1, kind: 'bolt' },
          special: { name: ['Arrow Storm', 'Mưa Tên'], cd: 55, n: 30, dmg: 34, kind: 'arrow' } },
        { name: ['GUNPOWDER', 'THUỐC SÚNG'], base: 2200, need: 99999, sky: ['#4A6678', '#7F9AAA', '#C3D1D8'], hill: '#56685C', hill2: '#425247', ground: '#4E3F30', grass: '#5E8A4E',
          units: [
            { id: 'grenadier', name: ['Grenadier', 'Lính Lưỡi Lê'], role: 'm', cost: 110, hp: 380, dmg: 44, rng: 6, spd: 15, cd: 0.9, tt: 1.5, w: 7 },
            { id: 'musket', name: ['Musketeer', 'Lính Hỏa Mai'], role: 'r', cost: 150, hp: 240, dmg: 40, rng: 82, spd: 13, cd: 1.4, tt: 1.8, w: 7 },
            { id: 'cannon', name: ['Field Cannon', 'Đại Pháo'], role: 'h', cost: 520, hp: 1300, dmg: 105, rng: 62, spd: 9, cd: 2.4, tt: 4.0, w: 20, shot: 'ball' },
          ],
          turret: { name: ['Cannon Tower', 'Tháp Pháo'], cost: 650, dmg: 55, rng: 100, cd: 2.0, kind: 'ball' },
          special: { name: ['Cannon Barrage', 'Mưa Đạn Pháo'], cd: 60, n: 14, dmg: 140, kind: 'shell' } },
      ];
      const nm = (a) => T(a[0], a[1]);
      // fighters beat ranged, ranged beat heavies, heavies beat fighters
      const BEATS = { m: 'r', r: 'h', h: 'm' };
      const ROLE = { m: ['FIGHTER', 'CẬN CHIẾN'], r: ['RANGED', 'TẦM XA'], h: ['HEAVY', 'HẠNG NẶNG'] };
      const mult = (a, b) => (BEATS[a] === b ? 1.5 : BEATS[b] === a ? 0.75 : 1);
      const DT = 1 / 30, SIEGE = 420;
      const KINDS = ['stone', 'arrow', 'rock', 'bolt', 'boulder', 'bullet', 'ball', 'shell'];
      const SPLASH = { ball: 14, shell: 16, boulder: 12, arrow: 6 };
      // upgrades: each soldier type ★ x3 (+25 % health and damage each, kept through every era), and a gold mine x3
      const UPK = 0.25, UPMUL = [4, 7, 11], MINE = [120, 260, 450], MINE_GOLD = 1.6;
      const upCost = (sd, k) => (k === 3 ? MINE[sd.ups[3]] : Math.round(ERAS[sd.era].units[k].cost * UPMUL[sd.ups[k]]));

      let G = null;   // { S, me, host, sim (host/offline only), view (what is drawn), lvl, ... }

      // ---------------- the battle (runs on the host's screen, or on this device vs the computer) ----------------
      function side(team) { return { team, gold: 175, xp: 0, era: 0, hp: ERAS[0].base, max: ERAS[0].base, q: [], tq: 0, turrets: [null, null], spCd: 0, sent: 0, kills: 0, aiT: 0, plan: 0, ups: [0, 0, 0, 0] }; }
      function newSim(lv) { return { t: 0, sides: [side(0), side(1)], units: [], shots: [], falls: [], fx: [], over: false, winner: -1, id: 1, lv, ev: [] }; }
      const dir = (t) => (t === 0 ? 1 : -1);
      const fortFront = (t) => (t === 0 ? FORT : L - FORT);
      const spawnX = (t) => (t === 0 ? FORT + 4 : L - FORT - 4);
      const rand = Math.random;
      const ev = (W, e) => { W.ev.push(e); if (W.ev.length > 600) W.ev.splice(0, 300); };

      function buy(W, t, k) {
        const sd = W.sides[t], u = ERAS[sd.era].units[k];
        if (!u || W.over || sd.gold < u.cost || sd.q.length >= 5) return false;
        sd.gold -= u.cost; sd.q.push({ era: sd.era, k }); if (sd.q.length === 1) sd.tq = 0;
        ev(W, ['buy', t]); return true;
      }
      function upgrade(W, t, k) {
        const sd = W.sides[t]; if (W.over || !(k >= 0 && k <= 3) || sd.ups[k] >= 3) return false;
        const c = upCost(sd, k); if (sd.gold < c) return false;
        sd.gold -= c; sd.ups[k]++; ev(W, ['up', t, k, sd.ups[k]]); return true;
      }
      function buildTurret(W, t) {
        const sd = W.sides[t], tr = ERAS[sd.era].turret, i = sd.turrets.indexOf(null);
        if (W.over || i < 0 || sd.gold < tr.cost) return false;
        sd.gold -= tr.cost; sd.turrets[i] = { era: sd.era, cd: 0, cost: tr.cost }; ev(W, ['turret', t, sd.era]);
        return true;
      }
      function sellTurret(W, t) {
        const sd = W.sides[t];
        // the oldest turret goes first
        let i = -1; sd.turrets.forEach((x, j) => { if (x && (i < 0 || x.era < sd.turrets[i].era)) i = j; });
        if (i < 0) return false;
        sd.gold += Math.floor(sd.turrets[i].cost / 2); sd.turrets[i] = null; ev(W, ['sell', t]); return true;
      }
      function advance(W, t) {
        const sd = W.sides[t]; if (W.over || sd.era >= ERAS.length - 1 || sd.xp < ERAS[sd.era].need) return false;
        sd.xp -= ERAS[sd.era].need; sd.era++; const add = ERAS[sd.era].base - sd.max; sd.max += add; sd.hp += add; sd.spCd = Math.min(sd.spCd, 10);
        ev(W, ['era', t, sd.era]);
        return true;
      }
      function special(W, t) {
        const sd = W.sides[t], sp = ERAS[sd.era].special; if (W.over || sd.spCd > 0) return false;
        sd.spCd = sp.cd; const foes = W.units.filter((u) => u.team !== t && !u.dead);
        for (let i = 0; i < sp.n; i++) {
          const target = foes.length ? foes[(rand() * foes.length) | 0].x : (t === 0 ? L * 0.55 + rand() * L * 0.35 : L * 0.1 + rand() * L * 0.35);
          W.falls.push({ id: W.id++, x: target + (rand() - 0.5) * 24, y: -10 - rand() * 70 - i * (sp.kind === 'arrow' ? 3 : 12), vy: sp.kind === 'arrow' ? 160 : 90, team: t, dmg: sp.dmg, kind: sp.kind });
        }
        ev(W, ['special', t, sd.era]);
        return true;
      }
      function command(W, t, c, k) {
        if (c === 'buy') return buy(W, t, k);
        if (c === 'tur') return buildTurret(W, t);
        if (c === 'sell') return sellTurret(W, t);
        if (c === 'age') return advance(W, t);
        if (c === 'sp') return special(W, t);
        if (c === 'up') return upgrade(W, t, k);
        return false;
      }
      const lvOf = (W, t) => (W.ai && W.ai[t]) || null;
      const maxHp = (u) => Math.round(u.def.hp * (1 + UPK * (u.lv || 0)));
      function step(W) {
        if (W.over) return;
        W.t += DT;
        if (W.t > SIEGE && W.t - DT <= SIEGE) ev(W, ['siege']);
        // siege time: both forts crumble a little faster every second, so even an even battle ends (~1 minute)
        if (W.t > SIEGE) {
          for (const sd of W.sides) sd.hp = Math.max(0, sd.hp - sd.max * 0.01 * DT * (1 + (W.t - SIEGE) / 60));
          if (W.sides.some((sd) => sd.hp <= 0)) {
            const [a, b] = W.sides, ka = a.hp / a.max, kb = b.hp / b.max;
            W.over = true; W.winner = ka !== kb ? (ka > kb ? 0 : 1) : a.kills !== b.kills ? (a.kills > b.kills ? 0 : 1) : (rand() < 0.5 ? 0 : 1);
            ev(W, ['over', W.winner]); return;
          }
        }
        for (const sd of W.sides) {
          // a little steady income (more with a gold mine); the side that is behind earns more
          const o = W.sides[1 - sd.team], me = sd.hp / sd.max, them = o.hp / o.max, lv = lvOf(W, sd.team);
          sd.gold += DT * (3 + MINE_GOLD * sd.ups[3] + (them - me > 0.3 ? 2 : 0)) * ({ easy: 0.7, normal: 1, hard: 1.3 }[lv] || 1);
          sd.spCd = Math.max(0, sd.spCd - DT);
          // training: one soldier at a time, it walks out when the gate is clear
          if (sd.q.length) {
            const it = sd.q[0], u = ERAS[it.era].units[it.k];
            sd.tq += DT;
            const busy = W.units.some((q) => q.team === sd.team && !q.dead && Math.abs(q.x - spawnX(sd.team)) < 3);
            if (sd.tq >= u.tt && !busy) {
              sd.q.shift(); sd.tq = 0; sd.sent++;
              const lvl = sd.ups[it.k], nu = { id: W.id++, team: sd.team, def: u, era: it.era, k: it.k, lv: lvl, x: spawnX(sd.team), cd: 0.3, t: rand(), atk: 0, w: u.w, dead: 0 };
              nu.hp = maxHp(nu); W.units.push(nu);
              ev(W, ['spawn', sd.team, u.id, nu.x]);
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
              const dmg = u.def.dmg * (1 + UPK * (u.lv || 0)) * (target === 'base' ? 1.6 : mult(u.def.role, target.def.role)) * (0.9 + rand() * 0.2);
              if (u.def.role === 'r' || u.def.shot) shoot(W, u.team, u.x + d * (u.def.shot ? 11 : 3), GROUND - (u.def.shot ? 10 : 12), target, dmg, u.def.shot || (u.era === 0 ? 'stone' : u.era === 1 ? 'arrow' : 'bullet'));
              else if (u.def.role === 'h' && target !== 'base') { for (const o of W.units) if (o.team !== u.team && !o.dead && (o.x - u.x) * d > -4 && (o.x - u.x) * d - o.w / 2 <= reach + 8) hit(W, u.team, o, o === target ? dmg : dmg * 0.6 * mult('h', o.def.role), u.def.id); }
              else hit(W, u.team, target, dmg, u.def.id);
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
          if (k >= 1) {
            p.done = true;
            if (SPLASH[p.kind] && p.target !== 'base') {
              for (const u of W.units) if (u.team !== p.team && !u.dead && Math.abs(u.x - p.tx) < SPLASH[p.kind]) hit(W, p.team, u, u === p.target ? p.dmg : p.dmg * 0.6, p.kind);
              ev(W, ['land', p.team, p.kind, p.tx]);
            } else if (p.target === 'base' || !p.target.dead) hit(W, p.team, p.target, p.dmg, p.kind);
            if (SPLASH[p.kind] && p.target === 'base') ev(W, ['land', p.team, p.kind, p.tx]);
          }
        }
        W.shots = W.shots.filter((p) => !p.done);
        for (const f of W.falls) {
          f.y += f.vy * DT; f.vy += 140 * DT;
          if (f.y >= GROUND - 2) {
            f.done = true;
            for (const u of W.units) if (u.team !== f.team && !u.dead && Math.abs(u.x - f.x) < SPLASH[f.kind]) hit(W, f.team, u, f.dmg, f.kind);
            ev(W, ['land', f.team, f.kind, f.x]);
          }
        }
        W.falls = W.falls.filter((f) => !f.done);
        stepFx(W, DT);
        for (const u of W.units) if (u.dead) u.dead += DT;
        W.units = W.units.filter((u) => !u.dead || u.dead < 1.2);
        if (W.ai) [0, 1].forEach((t) => { if (W.ai[t]) ai(W, t); });
      }
      function stepFx(W, dt) { for (const f of W.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.g == null ? 120 : f.g) * dt; f.t -= dt; } W.fx = W.fx.filter((f) => f.t > 0); if (W.fx.length > 500) W.fx.splice(0, W.fx.length - 500); }
      function shoot(W, team, x, y, target, dmg, kind) {
        const tx = target === 'base' ? fortFront(1 - team) + dir(team) * 10 : target.x, ty = target === 'base' ? GROUND - 20 : GROUND - 8;
        const fast = { arrow: 160, bolt: 170, bullet: 420, ball: 150 }[kind] || 110;
        const dist = Math.abs(tx - x), Tt = Math.max(kind === 'bullet' ? 0.08 : 0.25, dist / fast);
        W.shots.push({ id: W.id++, team, x0: x, y0: y, x, y, tx, ty, T: Tt, t: 0, arc: { rock: 30, stone: 14, ball: 16, bullet: 0 }[kind] != null ? { rock: 30, stone: 14, ball: 16, bullet: 0 }[kind] : 8, dmg, target, kind });
        ev(W, ['shot', team, kind, x, y]);
      }
      function hit(W, team, target, dmg, src) {
        const sd = W.sides[team];
        if (target === 'base') {
          const e = W.sides[1 - team], d = dmg * (W.t > SIEGE ? 2.5 + (W.t - SIEGE) / 20 : 1);   // siege time keeps getting stronger
          e.hp = Math.max(0, e.hp - d);
          sd.xp += dmg * 0.15;
          ev(W, ['fort', 1 - team, d, src]);
          if (e.hp <= 0 && !W.over) { W.over = true; W.winner = team; ev(W, ['over', team]); }
          return;
        }
        target.hp -= dmg; ev(W, ['hit', target.team, target.x, src, target.id]);
        if (target.hp <= 0 && !target.dead) {
          target.dead = 0.0001; const c = target.def.cost;
          sd.gold += Math.round(c * 0.7); sd.xp += c * 2.2; sd.kills++;
          ev(W, ['kill', team, target.x, Math.round(c * 0.7), target.id, target.def.role === 'h' ? 1 : 0]);
        }
      }

      // ---------------- the computer player ----------------
      function ai(W, t) {
        const sd = W.sides[t], lv = W.ai[t];
        sd.aiT -= DT; if (sd.aiT > 0) return;
        sd.aiT = { easy: 3, normal: 1.3, hard: 0.8 }[lv] * (0.8 + rand() * 0.4);
        const era = ERAS[sd.era];
        // easy dawdles before moving up an era
        if (sd.era < ERAS.length - 1 && sd.xp >= era.need) { sd.readyAt = sd.readyAt || W.t; if (lv !== 'easy' || W.t - sd.readyAt > 45) { sd.readyAt = 0; if (advance(W, t)) return; } }
        const foes = W.units.filter((u) => u.team !== t && !u.dead);
        const near = foes.filter((u) => Math.abs(u.x - (t ? L : 0)) < L * 0.45);
        if (sd.spCd <= 0 && (near.length >= (lv === 'easy' ? 8 : 4) || (sd.hp < sd.max * 0.35 && near.length >= 2))) { special(W, t); return; }
        if (lv === 'easy') { const r = rand(); buy(W, t, r < 0.6 ? 0 : r < 0.92 ? 1 : 2); return; }   // random soldiers, mostly cheap ones, no turrets, no upgrades
        const saving = sd.era < ERAS.length - 1 && sd.xp > era.need * 0.8 && near.length < 3;
        if (sd.turrets.includes(null) && sd.gold > era.turret.cost + 80 && W.t > 40 && (lv === 'hard' || sd.turrets[0] === null)) { buildTurret(W, t); return; }
        if (sd.turrets.some((x) => x && x.era < sd.era) && sd.gold > era.turret.cost * 1.4) { sellTurret(W, t); return; }
        // upgrades when there is spare gold and no danger
        if (near.length < 3 && W.t > 60) {
          const cheap = [3, 0, 1, 2].filter((k) => sd.ups[k] < 3).sort((a, b) => upCost(sd, a) - upCost(sd, b))[0];
          if (cheap != null && sd.gold > upCost(sd, cheap) + (lv === 'hard' ? 60 : 160) && rand() < (lv === 'hard' ? 0.5 : 0.25)) { upgrade(W, t, cheap); return; }
        }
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
          t: r1(W.t), o: W.over ? W.winner : -1,
          s: W.sides.map((sd) => [Math.floor(sd.gold), Math.floor(sd.xp), sd.era, Math.ceil(sd.hp), sd.max, sd.q.map((q) => q.era * 10 + q.k), r1(sd.tq), sd.turrets.map((x) => (x ? x.era : -1)), r1(sd.spCd), sd.sent, sd.kills, sd.ups.slice()]),
          u: W.units.map((u) => [u.id, u.team, u.era, u.k, r1(u.x), Math.ceil(u.hp), u.atk > 0 ? 1 : 0, u.dead ? r1(u.dead) : 0, u.lv || 0]),
          p: W.shots.map((p) => [p.id, r1(p.x), r1(p.y), KINDS.indexOf(p.kind), p.team]),
          f: W.falls.map((f) => [f.id, r1(f.x), r1(f.y), KINDS.indexOf(f.kind), f.team]),
        };
      }
      // the guest works out what happened between two pictures, so it gets the same effects and sounds
      function diffEv(W, a, b) {
        if (!a) return;
        const P = new Map(a.u.map((u) => [u[0], u]));
        b.u.forEach((u) => {
          const p = P.get(u[0]), def = ERAS[u[2]].units[u[3]];
          if (!p) { ev(W, ['spawn', u[1], def.id, u[4]]); return; }
          if (u[5] < p[5] || (u[7] && !p[7])) ev(W, ['hit', u[1], u[4], null, u[0]]);
          if (u[7] && !p[7]) ev(W, ['kill', 1 - u[1], u[4], Math.round(def.cost * 0.7), u[0], def.role === 'h' ? 1 : 0]);
        });
        b.s.forEach((s, t) => {
          const o = a.s[t];
          if (s[2] > o[2]) ev(W, ['era', t, s[2]]);
          if (s[8] > o[8] + 1) ev(W, ['special', t, s[2]]);
          const n1 = s[7].filter((x) => x >= 0).length, n0 = o[7].filter((x) => x >= 0).length;
          if (n1 > n0) ev(W, ['turret', t, s[2]]); else if (n1 < n0) ev(W, ['sell', t]);
          if (s[3] < o[3] - 1 && b.t <= SIEGE) ev(W, ['fort', t, o[3] - s[3]]);
          s[11].forEach((v, k) => { if (v > o[11][k]) ev(W, ['up', t, k, v]); });
        });
        const ps = new Map(a.p.map((p) => [p[0], p])), ns = new Set(b.p.map((p) => p[0]));
        b.p.forEach((p) => { if (!ps.has(p[0])) ev(W, ['shot', p[4], KINDS[p[3]], p[1], p[2]]); });
        a.p.forEach((p) => { if (!ns.has(p[0]) && SPLASH[KINDS[p[3]]]) ev(W, ['land', p[4], KINDS[p[3]], p[1]]); });
        const nf = new Set(b.f.map((f) => f[0]));
        a.f.forEach((f) => { if (!nf.has(f[0])) ev(W, ['land', f[4], KINDS[f[3]], f[1]]); });
        if (a.t <= SIEGE && b.t > SIEGE) ev(W, ['siege']);
      }
      // the guest builds what to draw from the last two pictures (soldiers glide between them)
      function fromSnap(d, prev, k) {
        const W = G.view;
        const P = new Map(); if (prev) prev.u.forEach((u) => P.set(u[0], u));
        const old = new Map(W.units.map((u) => [u.id, u]));
        W.t = d.t;
        W.sides = d.s.map((a, t) => ({ team: t, gold: a[0], xp: a[1], era: a[2], hp: a[3], max: a[4], q: a[5].map((v) => ({ era: Math.floor(v / 10), k: v % 10 })), tq: a[6], turrets: a[7].map((e) => (e < 0 ? null : { era: e })), spCd: a[8], sent: a[9], kills: a[10], ups: a[11] || [0, 0, 0, 0] }));
        W.units = d.u.map((a) => {
          const was = old.get(a[0]), p = P.get(a[0]), def = ERAS[a[2]].units[a[3]];
          const x = p ? p[4] + (a[4] - p[4]) * k : a[4];
          return { id: a[0], team: a[1], era: a[2], k: a[3], def, x, hp: a[5], atk: a[6], dead: a[7] ? Math.max(a[7], was ? was.dead : 0) : 0, lv: a[8] || 0, t: was ? was.t : rand(), w: def.w, fl: was ? was.fl : 0 };
        });
        W.shots = d.p.map((a) => ({ id: a[0], x: a[1], y: a[2], kind: KINDS[a[3]], team: a[4] }));
        W.falls = d.f.map((a) => ({ id: a[0], x: a[1], y: a[2], kind: KINDS[a[3]], team: a[4] }));
        return W;
      }

      // ---------------- sounds (made by the browser, mixed into the site's sound volume) ----------------
      const last = {};
      const gap = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
      const tone = (o) => { try { SFX.tone(o); } catch (e) {} };
      const noise = (o) => { try { SFX.noise(o); } catch (e) {} };
      const real = (n, v, r, lp) => { try { return window.realSnd ? window.realSnd(n, v, r, lp) : false; } catch (e) { return false; } };
      // real recordings first (src/sfx/es*.mp3, CC0 from freesound.org, tools/sfx_era/make.py); the made-up sound is the backup
      // until the recordings are ready (they are decoded on the first tap) or if they can't play
      const es = (n, v, r = 1, lp = 0) => real('es' + n, v, r, lp);
      const later = (ms, fn) => gTimeout(() => { if (G) fn(); }, ms);
      const SND = {
        thud(v) { if (!es('thud', 0.55 * v, 0.85 + rand() * 0.3)) { noise({ type: 'lowpass', f1: 500, f2: 120, d: 0.12, v: 0.9 * v }); tone({ type: 'sine', f1: 120, f2: 60, d: 0.1, v: 0.25 * v }); } },
        clang(v) { if (es('clang', 0.42 * v, 0.9 + rand() * 0.25)) return; const f = 1700 + rand() * 500; tone({ type: 'square', f1: f, d: 0.04, v: 0.05 * v }); tone({ type: 'triangle', f1: f * 1.53, d: 0.16, v: 0.07 * v, r: 0.2 }); tone({ type: 'sine', f1: f * 2.31, d: 0.22, v: 0.04 * v }); noise({ type: 'highpass', f1: 3500, d: 0.04, v: 0.5 * v }); },
        stab(v) { if (es('thud', 0.5 * v, 1.15)) { es('clang', 0.12 * v, 1.3); return; } noise({ type: 'bandpass', f1: 1800, f2: 700, q: 2, d: 0.07, v: 0.7 * v }); tone({ type: 'sine', f1: 180, f2: 90, d: 0.08, v: 0.2 * v }); },
        heavy(v) { if (es('fall', 0.6 * v, 0.8 + rand() * 0.2) || real('plank', 0.45 * v, 0.55, 700)) return; noise({ type: 'lowpass', f1: 300, f2: 60, d: 0.25, v: 1.1 * v }); tone({ type: 'sine', f1: 90, f2: 40, d: 0.2, v: 0.35 * v }); },
        whoosh(v) { if (!es('bow', 0.45 * v, 0.95 + rand() * 0.15)) noise({ type: 'bandpass', f1: 2600, f2: 900, q: 1.5, a: 0.02, d: 0.13, v: 0.55 * v }); },
        sling(v) { if (!es('sling', 0.4 * v, 0.9 + rand() * 0.2)) noise({ type: 'bandpass', f1: 700, f2: 1500, q: 2, a: 0.03, d: 0.1, v: 0.5 * v }); },
        musket(v) { if (es('musket', 0.55 * v, 0.95 + rand() * 0.1)) return; noise({ type: 'lowpass', f1: 4000, f2: 300, d: 0.28, v: 1.2 * v, r: 0.3 }); tone({ type: 'square', f1: 140, f2: 50, d: 0.12, v: 0.12 * v }); },
        cannon(v) { if (es('cannon', 0.85 * v, 0.9 + rand() * 0.15)) return; noise({ type: 'lowpass', f1: 900, f2: 50, a: 0.005, d: 0.7, v: 1.6 * v, r: 0.5 }); tone({ type: 'sine', f1: 85, f2: 30, d: 0.55, v: 0.6 * v }); },
        boom(v) { if (es('boom', 0.75 * v, 0.85 + rand() * 0.25)) return; noise({ type: 'lowpass', f1: 600, f2: 45, d: 0.6, v: 1.5 * v, r: 0.4 }); tone({ type: 'sine', f1: 70, f2: 28, d: 0.5, v: 0.55 * v }); },
        rock(v) { if (!es('rock', 0.6 * v, 0.7 + rand() * 0.2, 2500)) SND.boom(v); },
        tick(v) { if (!es('arrowhit', 0.3 * v, 0.9 + rand() * 0.25)) noise({ type: 'highpass', f1: 2500, d: 0.03, v: 0.35 * v }); },
        bullet(v) { if (!es('thud', 0.3 * v, 1.4 + rand() * 0.2, 3000)) noise({ type: 'highpass', f1: 2500, d: 0.03, v: 0.35 * v }); },
        coin() { if (es('coin', 0.35, 1 + rand() * 0.1)) return; tone({ type: 'square', f1: 1318, d: 0.05, v: 0.09 }); tone({ type: 'square', f1: 1760, t: 0.06, d: 0.14, v: 0.09 }); },
        grunt(v) { if (!es('grunt', 0.3 * v, 0.9 + rand() * 0.25)) tone({ type: 'square', f1: 230 + rand() * 60, f2: 80, d: 0.16, v: 0.07 * v }); },
        trumpet() { if (es('trumpet', 0.5, 0.85)) return; tone({ type: 'sawtooth', f1: 280, f2: 520, a: 0.05, d: 0.4, v: 0.08, r: 0.3 }); tone({ type: 'sawtooth', f1: 286, f2: 530, a: 0.05, d: 0.4, v: 0.07 }); },
        hooves() { if (es('gallop', 0.5, 1.05)) return; for (let i = 0; i < 4; i++) { tone({ type: 'triangle', f1: 380, f2: 200, t: i * 0.11, d: 0.05, v: 0.12 }); noise({ type: 'bandpass', f1: 900, q: 3, t: i * 0.11, d: 0.04, v: 0.3 }); } },
        wheels() { if (es('gallop', 0.3, 0.55, 600)) return; noise({ type: 'lowpass', f1: 220, d: 0.6, a: 0.1, v: 0.6 }); tone({ type: 'square', f1: 70, d: 0.5, a: 0.1, v: 0.04 }); },
        hammer() { if (es('hammer', 0.5, 1)) { later(170, () => es('hammer', 0.45, 1.05)); later(340, () => es('hammer', 0.5, 0.95)); return; } for (let i = 0; i < 3; i++) tone({ type: 'square', f1: 300, f2: 200, t: i * 0.14, d: 0.05, v: 0.15 }); },
        upgrade() { es('coin', 0.3, 0.9); [523, 784, 1046].forEach((f, i) => tone({ type: 'square', f1: f, t: i * 0.07, d: 0.12, v: 0.1 })); tone({ type: 'triangle', f1: 2093, t: 0.22, d: 0.3, v: 0.07, r: 0.3 }); },
        fanfare() { if (es('horn', 0.55, 1)) { es('drum', 0.5, 0.8); later(300, () => es('drum', 0.5, 0.8)); return; } [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'square', f1: f, t: i * 0.12, d: 0.2, v: 0.18, r: 0.3 })); tone({ type: 'sawtooth', f1: 1046, t: 0.5, d: 0.6, v: 0.08, r: 0.4 }); },
        rumble() { if (es('crumble', 0.4, 1.3, 900)) return; noise({ type: 'lowpass', f1: 160, f2: 90, a: 0.2, d: 1.2, v: 1.2 }); },
        storm() { if (es('bow', 0.5)) { for (let i = 1; i < 7; i++) later(i * 70 + rand() * 50, () => es('bow', 0.35, 0.9 + rand() * 0.3)); return; } noise({ type: 'bandpass', f1: 3200, f2: 700, q: 1, a: 0.1, d: 1.0, v: 1.0 }); },
        whistle() { tone({ type: 'sine', f1: 1500, f2: 420, a: 0.05, d: 0.9, v: 0.06 }); es('cannon', 0.4, 0.8); },
        crumble() { if (es('crumble', 0.9, 0.9)) { es('boom', 0.6, 0.6); return; } noise({ type: 'lowpass', f1: 500, f2: 60, a: 0.1, d: 2.2, v: 1.6, r: 0.5 }); for (let i = 0; i < 6; i++) tone({ type: 'sine', f1: 90 - i * 8, f2: 35, t: i * 0.25, d: 0.4, v: 0.3 }); },
        fort(v) { if (!es('rock', 0.35 * v, 0.6 + rand() * 0.2, 1500) && !real('plank', 0.35, 0.7, 1200)) noise({ type: 'lowpass', f1: 400, f2: 90, d: 0.2, v: 0.7 }); },
        streak(n) { [659, 784, 988, 1318, 1568].slice(0, Math.min(5, n + 1)).forEach((f, i) => tone({ type: 'square', f1: f, t: i * 0.06, d: 0.1, v: 0.12 })); },
        click() { tone({ type: 'square', f1: 520, f2: 780, d: 0.06, v: 0.14 }); },
        nope() { tone({ type: 'square', f1: 180, f2: 120, d: 0.12, v: 0.15 }); },
        // Cave era: wooden clubs, thrown stones, mammoth steps, cavemen, rockslides, tribal drums (es c* recordings)
        club(v) { if (!es('cclub', 0.6 * v, 0.85 + rand() * 0.25)) SND.thud(v); },
        stone(v) { if (!es('cstone', 0.9 * v, 0.9 + rand() * 0.3)) SND.thud(v); },
        rockhit(v) { if (es('cstone', 1.1 * v, 0.6 + rand() * 0.15, 2200)) { es('rock', 0.25 * v, 0.7, 1500); return; } SND.rock(v); },
        stomp(v) { if (!es('cstomp', 0.6 * v, 0.85 + rand() * 0.15, 1400)) SND.heavy(v); },
        caveman(v) { if (!es('cgrunt', 0.32 * v, 0.85 + rand() * 0.3)) SND.grunt(v); },
        cry(v) { es('ccry', 0.3 * v, 0.8 + rand() * 0.2, 2500); },
        slide(v) { if (es('cslide', 1.3 * v, 0.9 + rand() * 0.15)) { later(450, () => es('cstone', 0.8 * v, 0.7)); return; } SND.rumble(); },
        drum(k, v) { if (G.view && G.view.sides[G.me] && G.view.sides[G.me].era === 0 && es('cdrum', (k === 'K' ? 0.75 : 0.45) * v, k === 'K' ? 0.8 : 1.2)) return; if (es('drum', (k === 'K' ? 0.55 : 0.35) * v, k === 'K' ? 0.75 : 1.15)) return; if (k === 'K') { tone({ type: 'sine', f1: 110, f2: 42, d: 0.28, v: 0.55 * v }); noise({ type: 'lowpass', f1: 200, d: 0.08, v: 0.4 * v }); } else { tone({ type: 'sine', f1: 190, f2: 120, d: 0.18, v: 0.3 * v }); noise({ type: 'bandpass', f1: 800, q: 1, d: 0.05, v: 0.25 * v }); } },
      };
      const HIT_SND = { club: 'club', mammoth: 'stomp', sword: 'clang', knight: 'clang', grenadier: 'stab', stone: 'stone', arrow: 'tick', bullet: 'bullet', bolt: 'tick', rock: 'rockhit' };

      // ---------------- effects: what every screen does with what happened ----------------
      function puff(W, x, y, n, c, o = {}) { for (let i = 0; i < n; i++) W.fx.push({ x: x + (rand() - 0.5) * (o.w || 4), y, vx: (rand() - 0.5) * (o.sp || 50), vy: -rand() * (o.up || 50), t: (o.t || 0.5) * (0.6 + rand() * 0.6), c: Array.isArray(c) ? c[i % c.length] : c, g: o.g, s: o.s }); }
      const FIRE = ['#FFF1B8', '#F5B041', '#FB7185', '#F7F4EC'], SMOKE = ['rgba(90,90,90,.75)', 'rgba(130,130,130,.6)', 'rgba(60,60,60,.7)'];
      function explode(W, x, big) {
        puff(W, x, GROUND - 3, big ? 18 : 10, FIRE, { sp: big ? 90 : 60, up: big ? 80 : 55, t: 0.45, w: 6 });
        puff(W, x, GROUND - 6, big ? 10 : 6, SMOKE, { sp: 30, up: 20, t: 1.6, g: -10, s: 3, w: 10 });
        puff(W, x, GROUND - 2, 8, ['#6E4A2A', '#4A3220'], { sp: 70, up: 60, t: 0.6 });
      }
      function react(e) {
        const W = G.view, k = e[0], mine = e[1] === G.me;
        if (k === 'hit') {
          const u = W.units.find((q) => q.id === e[4]); if (u) u.fl = 0.1;
          puff(W, e[2], GROUND - 9, 3, '#F7F4EC', { sp: 40, up: 40, t: 0.3 });
          const s = HIT_SND[e[3]] || (e[3] == null ? ['club', 'clang', 'stab'][W.sides[1 - e[1]].era] : null);
          if (s && gap('hit' + s, s === 'tick' ? 90 : 75)) SND[s](0.8);
        } else if (k === 'kill') {
          puff(W, e[2], GROUND - 4, e[5] ? 12 : 6, ['#8A6A4A', '#6E4A2A', '#C9B48A'], { sp: 50, up: 30, t: 0.6 });
          if (mine) {
            W.fx.push({ x: e[2], y: GROUND - 22, vx: 0, vy: -18, g: 0, t: 1.1, txt: '+' + e[3], c: '#F5B041' });
            if (gap('coin', 60)) SND.coin();
            G.goldBump = true; streak();
          }
          const du = W.units.find((q) => q.id === e[4]), cave = du ? du.era === 0 : W.sides[1 - e[1]].era === 0;
          if (cave) { if (gap('cgrunt', mine ? 260 : 160)) SND.caveman(mine ? 0.7 : 0.9); }
          else if (!mine && gap('grunt', 120)) SND.grunt(0.8);
          if (e[5] && gap('heavyfall', 200)) { if (cave) SND.stomp(1.2); else SND.heavy(1); }
        } else if (k === 'spawn') {
          puff(W, e[3], GROUND - 2, 4, ['#8A6A4A', '#C9B48A'], { sp: 30, up: 20, t: 0.4 });
          if (e[2] === 'mammoth') { SND.trumpet(); later(260, () => SND.stomp(0.9)); later(620, () => SND.stomp(0.7)); }
          else if (e[2] === 'club' && gap('cry', 5000) && rand() < 0.5) SND.cry(mine ? 1 : 0.7); else if (e[2] === 'knight') SND.hooves(); else if (e[2] === 'cannon') SND.wheels();
          else if (mine && gap('march', 120)) tone({ type: 'triangle', f1: 330, f2: 300, d: 0.05, v: 0.08 });
        } else if (k === 'shot') {
          const kind = e[2], v = mine ? 1 : 0.6, dx = (e[1] === 0 ? 1 : -1) * 2;
          if (kind === 'bullet') { W.fx.push({ x: e[3] + dx, y: e[4], vx: 0, vy: 0, g: 0, t: 0.07, c: '#FFF1B8', s: 3 }); puff(W, e[3] + dx, e[4], 3, SMOKE, { sp: 12, up: 8, t: 1.1, g: -8, s: 2 }); if (gap('musket', 70)) SND.musket(v); }
          else if (kind === 'ball') { W.fx.push({ x: e[3] + dx, y: e[4], vx: 0, vy: 0, g: 0, t: 0.1, c: '#FFF1B8', s: 4 }); puff(W, e[3] + dx * 2, e[4], 6, SMOKE, { sp: 20, up: 12, t: 1.5, g: -8, s: 3 }); if (gap('cannon', 150)) SND.cannon(v); G.shake = Math.max(G.shake, 0.08); }
          else if (kind === 'arrow' || kind === 'bolt') { if (gap('whoosh', 60)) SND.whoosh(v); }
          else if (gap('sling', 70)) SND.sling(v);
        } else if (k === 'land') {
          const kind = e[2];
          if (kind === 'arrow') { puff(W, e[3], GROUND - 2, 2, '#C9D6E3', { sp: 20, up: 15, t: 0.3 }); if (gap('atick', 50)) SND.tick(0.7); }
          else if (kind === 'boulder') { puff(W, e[3], GROUND - 2, 12, ['#8A7A6A', '#6E4A2A', '#C9B48A'], { sp: 90, up: 70, t: 0.7, w: 8 }); G.shake = Math.max(G.shake, 0.22); if (gap('boom', 90)) { SND.rockhit(1.2); if (gap('cslidel', 1500)) SND.slide(0.4); } }
          else { explode(W, e[3], kind === 'shell'); G.shake = Math.max(G.shake, kind === 'shell' ? 0.25 : 0.15); if (gap('boom', 90)) SND.boom(kind === 'shell' ? 1 : 0.75); }
        } else if (k === 'fort') {
          G.fs[e[1]] = 0.15;
          const fx = e[1] === 0 ? FORT - 4 : L - FORT + 4;
          if (rand() < 0.6) puff(W, fx, GROUND - 10 - rand() * 30, 3, ['#8A8A8A', '#6A6A6A', '#B5AFA3'], { sp: 40, up: 30, t: 0.6 });
          if (gap('fort' + e[1], 260)) SND.fort(1);
        } else if (k === 'buy') { if (mine) SND.click(); }
        else if (k === 'up') {
          if (mine) { SND.upgrade(); toast(upName(e[2]).toUpperCase() + ' ' + '★'.repeat(e[3])); }
          else if (e[2] < 3) toast(T('ENEMY UPGRADED ', 'ĐỐI THỦ NÂNG CẤP ') + upName(e[2]).toUpperCase());
        } else if (k === 'turret') { SND.hammer(); if (mine) toast(nm(ERAS[e[2]].turret.name).toUpperCase() + T(' BUILT', ' ĐÃ XÂY')); }
        else if (k === 'sell') { if (mine) SND.coin(); }
        else if (k === 'era') {
          G.flash = mine ? 1 : 0.5; G.shake = Math.max(G.shake, 0.3);
          const fx = e[1] === 0 ? 24 : L - 24;
          for (let i = 0; i < 40; i++) W.fx.push({ x: fx + (rand() - 0.5) * 44, y: GROUND - rand() * 70, vx: (rand() - 0.5) * 40, vy: -20 - rand() * 50, t: 1.2, c: i % 3 ? '#F5B041' : '#F7F4EC' });
          SND.fanfare();
          if (mine) { big(T('NEW ERA: ', 'THỜI ĐẠI MỚI: ') + nm(ERAS[e[2]].name) + '!'); G.barEra = -1; G.ageTold = false; }
          else toast(T('THE ENEMY REACHED THE ', 'ĐỐI THỦ ĐÃ LÊN THỜI ') + nm(ERAS[e[2]].name));
        } else if (k === 'special') {
          const sp = ERAS[e[2]].special;
          if (sp.kind === 'boulder') SND.slide(1); else if (sp.kind === 'arrow') SND.storm(); else SND.whistle();
          if (mine) big(nm(sp.name).toUpperCase() + '!'); else toast(T('INCOMING: ', 'ĐỊCH TUNG CHIÊU: ') + nm(sp.name).toUpperCase() + '!');
        } else if (k === 'siege') { big(T('SIEGE TIME!', 'GIỜ CÔNG THÀNH!')); toast(T('BOTH FORTS ARE CRUMBLING', 'CẢ HAI PHÁO ĐÀI ĐANG SỤP')); tone({ type: 'sawtooth', f1: 220, f2: 110, d: 0.6, v: 0.2, r: 0.4 }); }
      }
      function streak() {
        const n = performance.now(); G.ks = (G.ks || []).filter((t) => n - t < 2600); G.ks.push(n);
        const c = G.ks.length; G.bestStreak = Math.max(G.bestStreak || 0, c);
        const names = { 2: T('DOUBLE KILL!', 'HẠ 2!'), 3: T('TRIPLE KILL!', 'HẠ 3!'), 5: T('RAMPAGE!', 'CÀN QUÉT!'), 8: T('UNSTOPPABLE!', 'KHÔNG THỂ CẢN!'), 12: T('LEGENDARY!', 'HUYỀN THOẠI!') };
        if (names[c]) { big(names[c], 'streak'); SND.streak(c); }
      }
      const upName = (k) => [T('Fighters', 'Cận chiến'), T('Ranged', 'Tầm xa'), T('Heavies', 'Hạng nặng'), T('Gold mine', 'Mỏ vàng')][k];
      let toastT = 0, bigT = 0;
      function toast(t) { const el = $('es-toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el && el.classList.remove('on'), 1800); }
      function big(t, cls) {
        const el = $('es-big'); if (!el) return;
        el.textContent = t; el.className = 'es-big'; void el.offsetWidth; el.className = 'es-big on ' + (cls || '');
        clearTimeout(bigT); bigT = setTimeout(() => el && (el.className = 'es-big'), 1400);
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
      const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
      const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      function makeBg(e) {
        const c = document.createElement('canvas'); c.width = L; c.height = H; const g = c.getContext('2d'), E = ERAS[e];
        // sky: a pixel-dithered gradient through three colours
        const img = g.createImageData(L, GROUND), st = E.sky.map(rgb);
        for (let y = 0; y < GROUND; y++) {
          const k = Math.min(1.999, y / GROUND * 2), i = Math.floor(k), f = k - i;
          for (let x = 0; x < L; x++) {
            const col = f * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? st[i + 1] : st[i], o = (y * L + x) * 4;
            img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
          }
        }
        g.putImageData(img, 0, 0);
        // the sun with a dithered glow
        const sx = L * 0.62, sy = 30;
        for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) {
          const d = Math.sqrt(x * x + y * y);
          if (d <= 7) { g.fillStyle = e === 1 ? '#FFF1B8' : e === 2 ? '#F2EEDF' : '#FFE08A'; g.fillRect(sx + x, sy + y, 1, 1); }
          else if (d < 15 && (d - 7) / 8 * 16 < BAYER[((y + 16) & 3) * 4 + ((x + 16) & 3)]) { g.fillStyle = 'rgba(255,240,200,.25)'; g.fillRect(sx + x, sy + y, 1, 1); }
        }
        for (let x = 0; x < L; x++) {
          const h0 = 52 + Math.sin(x / 61) * 12 + Math.sin(x / 19) * 4;   // far hills, very faint
          g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x, GROUND - h0, 1, h0);
          const h1 = 34 + Math.sin(x / 37) * 10 + Math.sin(x / 13) * 4, h2 = 18 + Math.sin(x / 23 + 2) * 7 + Math.sin(x / 7) * 2;
          g.fillStyle = E.hill; g.fillRect(x, GROUND - h1 - 6, 1, h1 + 6);
          g.fillStyle = E.hill2; g.fillRect(x, GROUND - h2, 1, h2);
          if (e === 1 && hash(x, 3) < 0.06) { g.fillStyle = '#2F5236'; const th = 6 + ((hash(x, 9) * 6) | 0); g.fillRect(x - 1, GROUND - h2 - th, 3, th); g.fillRect(x - 2, GROUND - h2 - th + 2, 5, th - 3); g.fillStyle = '#5A3A22'; g.fillRect(x, GROUND - h2, 1, 2); }
          if (e === 0 && hash(x, 4) < 0.03) { g.fillStyle = '#5E3A26'; g.fillRect(x - 2, GROUND - h2 - 3, 5, 3); }
          if (e === 2 && hash(x, 5) < 0.025) { g.fillStyle = '#3A463E'; const hh = 4 + ((hash(x, 8) * 4) | 0); g.fillRect(x - 3, GROUND - h2 - hh, 6, hh); g.fillRect(x - 2, GROUND - h2 - hh - 2, 4, 2); }
        }
        if (e === 1) { const cx = 300; g.fillStyle = 'rgba(40,70,60,.55)'; g.fillRect(cx, GROUND - 66, 22, 14); g.fillRect(cx - 4, GROUND - 74, 6, 22); g.fillRect(cx + 20, GROUND - 74, 6, 22); g.fillRect(cx + 9, GROUND - 80, 4, 8); }
        if (e === 2) for (let i = 0; i < 3; i++) { const cx = 140 + i * 150; for (let y = 0; y < 34; y++) { g.fillStyle = `rgba(70,80,80,${0.25 - y * 0.006})`; g.fillRect(cx + Math.round(Math.sin(y / 5) * 3) - 2 - (y >> 3), GROUND - 40 - y, 5 + (y >> 2), 1); } }
        // ground: grass edge, a trodden path, earth below
        for (let y = GROUND; y < H; y++) for (let x = 0; x < L; x++) {
          const r = hash(x >> 1, y >> 1);
          g.fillStyle = y < GROUND + 2 ? (r < 0.3 ? '#4F7A35' : E.grass) : y < GROUND + 6 ? (r < 0.15 ? '#5A4632' : r > 0.9 ? '#A88A64' : '#8A6E4C') : r < 0.12 ? '#4A3220' : r > 0.93 ? '#8A6A4A' : E.ground;
          g.fillRect(x, y, 1, 1);
        }
        for (let x = 0; x < L; x += 1) if (hash(x, 77) < 0.12) { g.fillStyle = hash(x, 78) < 0.5 ? '#4F7A35' : E.grass; g.fillRect(x, GROUND - 1 - ((hash(x, 79) * 2) | 0), 1, 2); }
        return c;
      }
      // ---- soldiers: pixel sprites drawn from rectangles; R(dx, dy, w, h, colour) mirrors for the right side ----
      let R = null, FL = false;
      function spr(x, f, ctx, gy) { const X0 = Math.round(x); R = (dx, dy, w, h, c) => { ctx.fillStyle = FL ? '#FFFFFF' : c; ctx.fillRect(f > 0 ? X0 + dx : X0 - dx - w + 1, gy + dy, w, h); }; }
      const SKIN = '#D9A066', SKIN2 = '#B5793F', INK = '#050E18';
      function legs(fr, c, x1 = -2, x2 = 1) { if (fr) { R(x1, -4, 1, 4, c); R(x2, -4, 1, 3, c); R(x2 + 1, -1, 1, 1, c); } else { R(x1 + 1, -4, 1, 4, c); R(x2 - 1, -4, 1, 4, c); } }
      // vt = which side it is drawn on (0 = left, faces right)
      function drawUnit(u, x, vt, fr, atk, ctx, id, gy = GROUND) {
        const f = vt === 0 ? 1 : -1, tc = TEAM[vt], td = TEAM_D[vt];
        const dead = u && u.dead ? u.dead : 0;
        FL = !!(u && u.fl > 0 && !dead);
        if (dead) {
          ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (1.2 - dead) / 0.5));
          ctx.translate(Math.round(x), gy); ctx.rotate(-f * Math.min(1, dead / 0.25) * Math.PI / 2); ctx.translate(-Math.round(x), -gy);
        }
        spr(x, f, ctx, gy);
        if (!dead) R(-4, 0, 9, 1, 'rgba(0,0,0,.3)');
        if (id === 'club') {
          legs(fr, SKIN2); R(-2, -9, 5, 5, td); R(-2, -9, 5, 1, tc); R(-2, -5, 5, 1, '#5E3A1E'); R(-1, -13, 4, 4, SKIN); R(-1, -14, 4, 2, '#3A2414'); R(-1, -12, 4, 1, tc); R(2, -12, 1, 1, INK);
          if (atk) { R(3, -9, 2, 1, SKIN); R(5, -10, 5, 3, '#8B5A2B'); } else { R(2, -8, 1, 3, SKIN); R(3, -14, 2, 6, '#8B5A2B'); R(3, -15, 3, 2, '#8B5A2B'); }
        } else if (id === 'sling') {
          legs(fr, SKIN2); R(-2, -9, 5, 5, td); R(-1, -9, 1, 5, tc); R(-1, -13, 4, 4, SKIN); R(-1, -14, 4, 2, '#6B4423'); R(-1, -12, 4, 1, tc); R(2, -12, 1, 1, INK);
          if (atk) { R(2, -13, 1, 4, SKIN); R(2, -17, 1, 4, '#C9B48A'); R(1, -18, 3, 2, '#7A7A7A'); } else { R(2, -8, 1, 3, SKIN); R(3, -6, 1, 3, '#C9B48A'); R(3, -3, 2, 2, '#7A7A7A'); }
        } else if (id === 'mammoth') {
          const b = '#7A4B26', b2 = '#5E3A1E', lg = (dx, up) => R(dx, up ? -6 : -5, 3, 5, b2);
          lg(-9, fr); lg(-5, !fr); lg(4, fr); lg(8, !fr);
          R(-11, -15, 21, 10, b); R(-11, -15, 21, 2, '#93603A'); R(-12, -13, 1, 6, b2);
          R(9, -17, 6, 8, b); R(13, -11, 2, 6 + (atk ? -3 : 0), b2); R(13, -9 + (atk ? -3 : 0), 1, 2, b2); R(11, -10, 5, 1, '#F2E6C8'); R(15, -11, 1, 1, '#F2E6C8'); R(12, -15, 1, 1, INK);
          R(-7, -17, 11, 4, td); R(-7, -17, 11, 1, tc); R(-7, -14, 11, 1, tc); R(-3, -21, 3, 4, td); R(-3, -25, 3, 3, SKIN); R(-3, -26, 3, 1, '#3A2414'); R(-3, -24, 3, 1, tc);
          if (atk) R(0, -22, 9, 1, '#8B5A2B'); else R(1, -29, 1, 9, '#8B5A2B');
        } else if (id === 'sword') {
          legs(fr, '#5A6A7E'); R(-2, -10, 5, 6, '#8D9BAA'); R(-1, -10, 3, 6, td); R(0, -10, 1, 6, tc); R(-2, -5, 5, 1, '#5A6A7E'); R(-1, -14, 4, 4, SKIN); R(-2, -15, 6, 3, '#A9B6C3'); R(2, -13, 1, 1, INK); R(-1, -16, 4, 1, tc);
          R(-3, -10, 2, 6, tc); R(-3, -10, 2, 1, '#F7F4EC');
          if (atk) { R(3, -9, 2, 1, SKIN); R(5, -9, 7, 1, '#E2E8EE'); R(4, -10, 1, 3, '#8B5A2B'); } else { R(3, -8, 1, 2, SKIN); R(4, -16, 1, 8, '#E2E8EE'); R(3, -8, 3, 1, '#8B5A2B'); }
        } else if (id === 'archer') {
          legs(fr, '#3C5A32'); R(-2, -10, 5, 6, td); R(-2, -6, 5, 1, tc); R(-1, -14, 4, 4, SKIN); R(-2, -15, 5, 3, '#3C5A32'); R(2, -13, 1, 1, INK); R(-3, -12, 1, 6, '#8B5A2B');
          const bx = atk ? 4 : 3; R(bx, -16, 1, 1, '#8B5A2B'); R(bx + 1, -15, 1, 9, '#8B5A2B'); R(bx, -6, 1, 1, '#8B5A2B'); R(bx, -15, 1, 9, '#E2E8EE'); if (atk) R(1, -11, 5, 1, '#C9D6E3');
          R(2, -10, 2, 1, SKIN);
        } else if (id === 'knight') {
          const h = '#E2E8EE', h2 = '#B7C2CE', lg = (dx, up) => R(dx, up ? -6 : -5, 2, 5, '#6E5A4A');
          lg(-8, fr); lg(-5, !fr); lg(5, fr); lg(8, !fr);
          R(-10, -13, 19, 7, '#8C6A4F'); R(-9, -12, 15, 5, td); R(-9, -12, 15, 1, tc); R(-9, -8, 15, 1, tc); R(8, -18, 4, 8, '#8C6A4F'); R(11, -18, 3, 4, '#8C6A4F'); R(12, -17, 1, 1, INK); R(-11, -12, 2, 5, '#4A3A2E');
          R(-3, -20, 5, 7, h2); R(-2, -25, 4, 5, h); R(-2, -23, 4, 1, INK); R(-2, -26, 4, 1, tc); R(-4, -18, 2, 6, tc);
          if (atk) R(2, -17, 14, 1, '#C9B48A'); else { R(3, -25, 1, 12, '#C9B48A'); R(3, -27, 1, 2, '#E2E8EE'); R(4, -25, 3, 2, tc); }
        } else if (id === 'grenadier') {
          legs(fr, '#2A2F36'); R(-2, -11, 5, 7, td); R(-2, -11, 5, 1, tc); R(-1, -10, 1, 5, '#F7F4EC'); R(1, -10, 1, 5, '#F7F4EC'); R(-2, -5, 5, 1, '#2A2F36');
          R(-1, -15, 4, 4, SKIN); R(2, -14, 1, 1, INK); R(-2, -16, 6, 1, '#1E2228'); R(-1, -18, 4, 2, '#1E2228'); R(0, -19, 2, 1, tc);
          if (atk) { R(2, -9, 9, 1, '#6B4423'); R(11, -9, 3, 1, '#E2E8EE'); R(3, -10, 1, 1, SKIN); } else { R(3, -17, 1, 12, '#6B4423'); R(3, -19, 1, 2, '#E2E8EE'); R(2, -9, 1, 1, SKIN); }
        } else if (id === 'musket') {
          legs(fr, '#2A2F36'); R(-2, -11, 5, 7, td); R(-2, -7, 5, 1, '#F7F4EC'); R(-2, -11, 1, 7, tc);
          R(-1, -15, 4, 4, SKIN); R(2, -14, 1, 1, INK); R(-1, -19, 4, 4, '#1E2228'); R(-1, -16, 4, 1, tc); R(1, -20, 1, 1, '#F7F4EC');
          if (atk) { R(1, -12, 6, 1, '#6B4423'); R(7, -12, 6, 1, '#4A535E'); R(2, -11, 1, 1, SKIN); } else { R(-3, -18, 1, 13, '#4A535E'); R(-3, -8, 1, 3, '#6B4423'); }
        } else if (id === 'cannon') {
          const wood = '#6B4423', wd2 = '#4A2E18', iron = '#2A2F36';
          const wheel = (dx) => { R(dx, -6, 5, 5, wd2); R(dx + 1, -7, 3, 7, wd2); R(dx - 1, -5, 7, 3, wd2); R(dx + 2, -4, 1, 1, '#C9B48A'); if (fr) R(dx, -4, 5, 1, wood); else R(dx + 2, -6, 1, 5, wood); };
          R(-14, -6, 8, 2, wood); R(-8, -8, 14, 3, wood);
          const rc = atk ? -2 : 0;
          R(-5 + rc, -12, 16, 4, iron); R(-5 + rc, -12, 14, 1, '#4A535E'); R(11 + rc, -13, 2, 6, iron); R(-7 + rc, -11, 2, 2, iron);
          wheel(-6); wheel(2);
          // the gunner behind it
          legs(fr, '#2A2F36', -18, -15); R(-18, -11, 5, 7, td); R(-18, -11, 5, 1, tc); R(-17, -15, 4, 4, SKIN); R(-18, -16, 6, 1, '#1E2228'); R(-17, -17, 4, 1, '#1E2228');
          R(-13, -10, 1, 8, '#8B5A2B');
        }
        if (u && u.lv && !dead) for (let i = 0; i < u.lv; i++) R(-2 + i * 2, u.def.role === 'h' ? -32 : -22, 1, 1, '#F5B041');   // upgrade stars
        FL = false;
        if (dead) ctx.restore();
      }
      // a 3x5 pixel font for the floating gold numbers
      const FONT = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111', '+': '000010111010000' };
      function ptext(ctx, s, x, y, c) {
        const w = s.length * 4 + 4; let X = Math.round(x - w / 2), Y = Math.round(y);
        ctx.fillStyle = INK; ctx.fillRect(X - 1, Y - 1, 5, 5); ctx.fillStyle = '#F5B041'; ctx.fillRect(X, Y, 3, 3); ctx.fillStyle = '#FFF1B8'; ctx.fillRect(X, Y, 1, 1);   // a coin
        X += 5;
        for (const ch of s) { const g = FONT[ch]; if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') { ctx.fillStyle = INK; ctx.fillRect(X + i % 3 + 1, Y - 1 + ((i / 3) | 0) + 1, 1, 1); ctx.fillStyle = c; ctx.fillRect(X + i % 3, Y - 1 + ((i / 3) | 0), 1, 1); } X += 4; }
      }
      function drawFort(vt, sd, ctx, W) {
        const f = vt === 0 ? 1 : -1, x0 = vt === 0 ? 0 : L - 1, tc = TEAM[vt], hpK = sd.hp / sd.max, now = performance.now();
        const sh = G.fs[sd.team] > 0 ? Math.round((rand() - 0.5) * 2) : 0;
        const down = G.fall[vt] ? Math.min(60, Math.pow(G.fall[vt], 1.6) * 30) : 0;
        if (down) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, Wd, GROUND); ctx.clip(); }
        const P = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round((f > 0 ? x0 + dx : x0 - dx - w + 1) - cam) + sh, GROUND + dy + Math.round(down), w, h); };
        if (sd.era === 0) {
          for (let i = 0; i < 46; i++) { const h = Math.round(46 * Math.sqrt(Math.max(0, 1 - Math.pow((i - 20) / 26, 2)))); P(i, -h, 1, h, hash(i, 1) < 0.5 ? '#7A6A5A' : '#6A5A4A'); P(i, -h, 1, 2, '#8E7E6C'); }
          for (let i = 0; i < 70; i++) { const x = (hash(i, 5) * 44) | 0, y = (hash(i, 6) * 40) | 0; P(x, -y - 3, 2, 1, '#5A4A3A'); }
          P(26, -16, 12, 16, '#1E140E'); P(27, -18, 10, 2, '#1E140E'); P(29, -19, 6, 1, '#1E140E');
          const fl = (now / 120 | 0) % 2; P(40, -20, 1, 8, '#5A3A22'); P(39, -23 - fl, 3, 3, '#F5B041'); P(40, -24 - fl, 1, 2, '#FB7185');
          P(28, -6, 2, 2, '#F5B041'); P(29, -8 - fl, 1, 2, '#FB7185');   // campfire glow inside the cave
          for (let i = 0; i < 4; i++) { P(44 + i * 2, -8, 1, 8, '#EDE3CC'); P(43 + i * 2, -9, 3, 1, '#EDE3CC'); }
          P(12, -62, 1, 18, '#5A3A22'); P(13, -62, 9, 6, tc); P(13, -57, 9, 1, TEAM_D[vt]);
        } else if (sd.era === 1) {
          for (let y = 0; y < 36; y++) for (let x = 2; x < 44; x++) P(x, -y - 1, 1, 1, (((x >> 2) + (y >> 2)) % 2 ? '#8D96A0' : '#7E8792'));
          for (let x = 2; x < 44; x += 6) P(x, -40, 4, 4, '#8D96A0');
          for (let y = 0; y < 56; y++) P(6, -y - 1, 12, 1, y % 4 ? '#7E8792' : '#6C7580');
          for (let x = 6; x < 18; x += 4) P(x, -60, 2, 4, '#8D96A0');
          P(10, -50, 4, 6, '#1E2A36'); P(24, -28, 3, 5, '#1E2A36'); P(24, -28, 3, 1, '#F5B041');
          P(32, -18, 11, 18, '#3A2A1E'); P(33, -20, 9, 2, '#3A2A1E'); for (let x = 33; x < 42; x += 2) P(x, -18, 1, 18, '#2A1E14');
          P(20, -34, 4, 9, tc); P(20, -26, 4, 1, TEAM_D[vt]); P(36, -34, 4, 9, tc); P(36, -26, 4, 1, TEAM_D[vt]);   // banners on the wall
          P(11, -76, 1, 16, '#5A3A22'); const wv = (now / 200 | 0) % 2; P(12, -76, 10, 6, tc); P(12 + 8 + wv, -71, 2, 1, tc); P(12, -71, 10, 1, TEAM_D[vt]);
        } else {
          // a low star fort: sloped earth bank, stone wall, a keep with gun ports
          for (let i = 0; i < 48; i++) { const h = i < 36 ? 26 : 26 - (i - 36) * 2; P(i, -h, 1, h, i % 7 === 0 ? '#625C52' : '#7C766A'); P(i, -h, 1, 1, '#9A9384'); }
          for (let y = 0; y < 24; y += 4) P(0, -26 - y, 34, 1, '#5E584E');
          for (let y = 0; y < 22; y++) P(0, -27 - y, 34, 1, y % 4 === 3 ? '#5E584E' : ((y >> 2) % 2 ? '#7A7468' : '#847E72'));
          for (let x = 0; x < 34; x += 6) P(x, -52, 4, 3, '#847E72');
          for (let y = 0; y < 20; y++) P(8, -49 - y, 14, 1, y % 4 === 3 ? '#5E584E' : '#8E887C');
          P(12, -60, 4, 5, '#1E2228'); P(26, -38, 4, 3, '#1E2228'); P(29, -37, 5, 2, '#2A2F36'); P(12, -34, 4, 3, '#1E2228'); P(15, -33, 5, 2, '#2A2F36');
          P(36, -16, 9, 16, '#3A2A1E'); P(37, -18, 7, 2, '#3A2A1E'); P(36, -10, 9, 1, '#2A2F36'); P(36, -5, 9, 1, '#2A2F36');
          P(14, -86, 1, 17, '#5A3A22'); const wv = (now / 180 | 0) % 2; P(15, -86, 11, 7, tc); P(15 + 9 + wv, -80, 2, 1, tc); P(15, -80, 11, 1, TEAM_D[vt]); P(18, -84, 3, 3, '#F7F4EC');
          if (rand() < 0.05) W.fx.push({ x: f > 0 ? x0 + 14 : x0 - 14, y: GROUND - 60, vx: (rand() - 0.5) * 4, vy: -10, g: -2, t: 2, c: 'rgba(120,120,120,.4)', s: 3, v: 1, cam: 1 });
        }
        sd.turrets.forEach((tu, i) => {
          if (!tu) return; const bx = 24 + i * 6, by = -44 - i * 8;
          if (tu.era === 0) { P(bx - 4, by, 9, 3, '#6B4423'); P(bx - 3, by + 3, 2, 2, '#3A2414'); P(bx + 2, by + 3, 2, 2, '#3A2414'); P(bx, by - 6, 1, 6, '#8B5A2B'); P(bx - 1, by - 8, 3, 2, '#7A7A7A'); }
          else if (tu.era === 1) { P(bx - 4, by, 9, 4, '#6C7580'); P(bx - 2, by - 3, 8, 2, '#8B5A2B'); P(bx + 5, by - 4, 1, 4, '#C9D6E3'); P(bx - 3, by - 2, 2, 1, tc); }
          else { P(bx - 4, by, 9, 3, '#4A2E18'); P(bx - 3, by + 2, 3, 3, '#2A1E14'); P(bx + 2, by + 2, 3, 3, '#2A1E14'); P(bx - 2, by - 3, 10, 3, '#2A2F36'); P(bx - 2, by - 3, 9, 1, '#4A535E'); P(bx - 4, by - 2, 2, 1, tc); }
        });
        const dmg = 1 - hpK;
        for (let i = 0; i < dmg * 40; i++) { const x = 4 + ((hash(i, 11 + vt) * 38) | 0), y = 4 + ((hash(i, 12 + vt) * 30) | 0); P(x, -y, 1 + (i % 2), 1 + (i % 3 === 0 ? 1 : 0), '#2A2420'); }
        if (hpK < 0.5 && rand() < 0.3) W.fx.push({ x: (f > 0 ? 10 + rand() * 30 : L - 10 - rand() * 30), y: GROUND - 40, vx: (rand() - 0.5) * 6, vy: -12, g: -2, t: 1.4, c: 'rgba(60,60,60,.6)', s: 3, v: 1, cam: 1 });
        if (hpK < 0.25) { const fl = (now / 90 | 0) % 3; P(20, -40 - fl, 3, 4 + fl, '#F5B041'); P(21, -42 - fl, 1, 3, '#FB7185'); P(30, -22 - fl, 3, 4 + fl, '#F5B041'); }
        if (down) ctx.restore();
      }
      function draw(dt) {
        const W = G.view; if (!W || !C) return;
        const now = performance.now();
        if (!bgs) bgs = ERAS.map((_, i) => makeBg(i));
        const mine = W.units.filter((u) => u.team === G.me && !u.dead);
        if (follow) { const front = mine.length ? Math.max(...mine.map((u) => vX(u.x))) : FORT; const want = Math.max(0, front - Wd * 0.55); cam += (want - cam) * 0.04; clampCam(); }
        const sx = G.shake > 0 ? Math.round((rand() - 0.5) * 5 * Math.min(1, G.shake * 5)) : 0, sy = G.shake > 0.1 ? Math.round((rand() - 0.5) * 2) : 0;
        C.setTransform(1, 0, 0, 1, sx, sy);
        C.drawImage(bgs[W.sides[G.me].era], Math.round(cam), 0, Wd, H, 0, 0, Wd, H);
        // drifting clouds and a few birds
        C.fillStyle = 'rgba(255,255,255,.75)';
        for (let i = 0; i < 6; i++) { const x = ((i * 137 + now / 300) % (L + 60)) - 30 - cam * 0.5, y = 14 + i * 7 % 30; C.fillRect(Math.round(x), y, 18, 4); C.fillRect(Math.round(x) + 4, y - 3, 10, 3); C.fillStyle = 'rgba(255,255,255,.4)'; C.fillRect(Math.round(x) + 2, y + 4, 14, 1); C.fillStyle = 'rgba(255,255,255,.75)'; }
        C.fillStyle = '#2A2F36';
        for (let i = 0; i < 3; i++) { const x = Math.round(((i * 211 + now / 90) % (L + 80)) - 40 - cam * 0.7), y = 40 + i * 9 + Math.round(Math.sin(now / 400 + i) * 2), fl = ((now / 160 + i) | 0) % 2; C.fillRect(x, y, 1, 1); C.fillRect(x - 1, y - fl, 1, 1); C.fillRect(x + 1, y - fl, 1, 1); C.fillRect(x - 2, y - 1 + fl, 1, 1); C.fillRect(x + 2, y - 1 + fl, 1, 1); }
        W.sides.forEach((sd) => drawFort(vT(sd.team), sd, C, W));
        // falling boulders / shells cast a shadow that grows as they come down
        for (const fl of W.falls) if (fl.kind !== 'arrow') { const x = Math.round(vX(fl.x) - cam), k = Math.max(0, Math.min(1, (fl.y + 60) / (GROUND + 60))), w = Math.round(2 + k * 8); C.fillStyle = `rgba(0,0,0,${0.15 + k * 0.25})`; C.fillRect(x - (w >> 1), GROUND + 1, w, 2); }
        // soldiers in three ranks (the back rank a little higher), back to front
        const vis = W.units.map((u) => ({ u, ly: u.def.role === 'h' ? 0 : ((u.id % 3) - 1) * 2 })).sort((a, b) => (a.ly - b.ly) || (b.u.def.w - a.u.def.w));
        for (const { u, ly } of vis) {
          const x = vX(u.x) - cam; if (x < -30 || x > Wd + 30) continue;
          const moving = !u.atk && !u.dead, fr = moving ? ((u.t * 6) | 0) % 2 : 0, bob = moving && fr ? -0 : 0;
          drawUnit(u, x, vT(u.team), fr, u.atk > 0, C, u.def.id, GROUND + ly + bob);
          if (!u.dead && u.hp < maxHp(u)) { const w = Math.max(6, Math.min(16, u.w)), hy = GROUND + ly - (u.def.role === 'h' ? 31 : 21); C.fillStyle = INK; C.fillRect(Math.round(x - w / 2), hy, w, 2); C.fillStyle = TEAM[vT(u.team)]; C.fillRect(Math.round(x - w / 2), hy, Math.max(1, Math.round(w * u.hp / maxHp(u))), 2); }
        }
        for (const p of W.shots) {
          const x = Math.round(vX(p.x) - cam), y = Math.round(p.y), right = vX(p.tx != null ? p.tx : p.x + (p.team === 0 ? 1 : -1)) > vX(p.x) || (p.tx == null && vT(p.team) === 0);
          if (p.kind === 'arrow' || p.kind === 'bolt') { C.fillStyle = '#E2E8EE'; C.fillRect(x - 2, y, p.kind === 'bolt' ? 5 : 4, 1); C.fillStyle = TEAM[vT(p.team)]; C.fillRect(right ? x - 2 : x + 1, y, 1, 1); }
          else if (p.kind === 'bullet') { C.fillStyle = '#FFF1B8'; C.fillRect(right ? x - 3 : x, y, 4, 1); }
          else if (p.kind === 'ball') { C.fillStyle = INK; C.fillRect(x - 1, y - 1, 3, 3); C.fillStyle = '#4A535E'; C.fillRect(x - 1, y - 1, 1, 1); C.fillStyle = 'rgba(150,150,150,.4)'; C.fillRect(right ? x - 4 : x + 2, y, 3, 1); }
          else { C.fillStyle = '#5A5A5A'; const s = p.kind === 'rock' ? 3 : 2; C.fillRect(x, y, s, s); }
        }
        for (const fl of W.falls) {
          const x = Math.round(vX(fl.x) - cam), y = Math.round(fl.y);
          if (fl.kind === 'arrow') { C.fillStyle = '#E2E8EE'; C.fillRect(x, y - 4, 1, 5); C.fillStyle = TEAM[vT(fl.team)]; C.fillRect(x, y - 5, 1, 1); }
          else if (fl.kind === 'shell') { C.fillStyle = INK; C.fillRect(x - 2, y - 2, 5, 5); C.fillStyle = '#4A535E'; C.fillRect(x - 1, y - 2, 2, 1); C.fillStyle = (now / 80 | 0) % 2 ? '#F5B041' : '#FFF1B8'; C.fillRect(x, y - 4, 1, 2); }
          else { C.fillStyle = '#5E5246'; C.fillRect(x - 3, y - 3, 7, 6); C.fillStyle = '#7A6E60'; C.fillRect(x - 2, y - 3, 4, 2); C.fillStyle = 'rgba(245,176,65,.6)'; C.fillRect(x - 1, y - 7, 3, 3); }
        }
        for (const f of W.fx) {
          const x = Math.round((f.v ? f.x : vX(f.x)) - cam);
          if (f.txt) { ptext(C, f.txt, x, Math.round(f.y), f.c); continue; }
          C.fillStyle = f.c; C.fillRect(x, Math.round(f.y), f.s || 1, f.s || 1);
        }
        C.setTransform(1, 0, 0, 1, 0, 0);
        if (G.flash > 0) { C.fillStyle = `rgba(255,250,235,${Math.min(0.85, G.flash)})`; C.fillRect(0, 0, Wd, H); }
        drawMini(W);
      }
      function drawMini(W) {
        const m = $('es-mcv'); if (!m) return; const M = m.getContext('2d'), k = m.width / L; M.clearRect(0, 0, m.width, 7);
        M.fillStyle = 'rgba(247,244,236,.18)'; M.fillRect(Math.round(cam * k), 0, Math.round(Wd * k), 7);
        M.fillStyle = TEAM[0]; M.fillRect(0, 1, 6, 5); M.fillStyle = TEAM[1]; M.fillRect(m.width - 6, 1, 6, 5);
        for (const u of W.units) if (!u.dead) { M.fillStyle = TEAM[vT(u.team)]; M.fillRect(Math.round(vX(u.x) * k), u.def.role === 'h' ? 1 : 3, u.def.role === 'h' ? 3 : 2, u.def.role === 'h' ? 5 : 3); }
      }

      // ---------------- war drums: they start when a big fight breaks out ----------------
      let beatAt = 0, beat = 0;
      function drums(W, now) {
        const fighting = W.units.reduce((n, u) => n + (u.atk > 0 && !u.dead ? 1 : 0), 0);
        G.heat += (fighting - G.heat) * 0.02;
        const siege = W.t > SIEGE, step = siege ? 0.23 : 0.3;
        if (G.heat < (siege ? 1 : 4) || now < beatAt) return;
        beatAt = now + step * 1000;
        const pat = 'K.T.KKT.', c = pat[beat++ % 8], v = Math.min(1, (G.heat - 2) / 10) * (siege ? 1 : 0.8);
        if (c !== '.') SND.drum(c, v);
      }

      // ---------------- the buttons + stat cards ----------------
      function icon(era, id) {
        const big = ['mammoth', 'knight', 'cannon'].includes(id), c = document.createElement('canvas');
        c.width = big ? 34 : 16; c.height = big ? 31 : 21; const g = c.getContext('2d');
        drawUnit(null, big ? 21 : 6, 0, 0, false, g, id, c.height - 1);
        return c;
      }
      // what this screen's player can do: on the host / this device it happens at once, otherwise it is sent to the host
      function can(c, k) {
        const sd = G.view.sides[G.me], E = ERAS[sd.era];
        if (c === 'buy') return sd.gold >= E.units[k].cost && sd.q.length < 5;
        if (c === 'tur') return sd.gold >= E.turret.cost && sd.turrets.includes(null);
        if (c === 'sp') return sd.spCd <= 0;
        if (c === 'age') return sd.era < ERAS.length - 1 && sd.xp >= E.need;
        if (c === 'sell') return sd.turrets.some(Boolean);
        if (c === 'up') return sd.ups[k] < 3 && sd.gold >= upCost(sd, k);
        return false;
      }
      function doCmd(c, k) {
        if (!G || G.over) return false;
        if (G.sim) return command(G.sim, G.me, c, k);
        const ok = can(c, k);
        if (ok) { G.S.act({ t: 'cmd', s: G.me, c, k: k || 0 }); if (c === 'buy') SND.click(); }
        return ok;
      }
      const isTouch = () => window.matchMedia && matchMedia('(hover: none)').matches;
      function bar() {
        const el = $('es-bar'); if (!el || !G.view) return;
        const me = G.view.sides[G.me], E = ERAS[me.era]; G.barEra = me.era;
        const roleN = (r) => nm(ROLE[r]);
        el.innerHTML = E.units.map((u, i) => `<button class="es-btn unit" data-k="${i}" data-tip="u${i}"><span class="hk">${i + 1}</span><span class="tag">${roleN(u.role)}</span><span class="cnt">${T('COUNTER!', 'KHẮC CHẾ!')}</span><span class="ic"></span><span class="nm">${esc(nm(u.name))}<i class="st"></i></span><span class="pr">${u.cost}</span><span class="bt">${T('beats', 'thắng')} ${roleN(BEATS[u.role]).toLowerCase()}</span><span class="q"></span><span class="tr"></span></button>`).join('')
          + `<button class="es-btn" id="es-tur" data-tip="tur"><span class="hk">T</span><span class="ico">⌂</span><span class="nm">${esc(nm(E.turret.name))}</span><span class="pr">${E.turret.cost}</span></button>`
          + `<button class="es-btn sp" id="es-sp" data-tip="sp"><span class="hk">S</span><span class="cdv"></span><span class="ico">✸</span><span class="nm">${esc(nm(E.special.name))}</span><span class="pr" id="es-spt">${T('READY', 'SẴN SÀNG')}</span></button>`
          + `<button class="es-btn age" id="es-age" data-tip="age"><span class="hk">A</span><span class="ico">▲</span><span class="nm">${me.era < ERAS.length - 1 ? T('Advance Era', 'Lên Thời Đại') : T('Sell turret', 'Bán tháp')}</span><span class="pr" id="es-aget"></span></button>`;
        E.units.forEach((u, i) => { el.querySelector(`.es-btn.unit[data-k="${i}"] .ic`).appendChild(icon(me.era, u.id)); });
        el.querySelectorAll('.es-btn.unit').forEach((b) => (b.onclick = () => { if (!doCmd('buy', +b.dataset.k)) nope(b); }));
        $('es-tur').onclick = () => { if (!doCmd('tur')) nope($('es-tur')); };
        $('es-sp').onclick = () => { if (!doCmd('sp')) nope($('es-sp')); };
        $('es-age').onclick = () => { const sd = G.view.sides[G.me]; if (!doCmd(sd.era >= ERAS.length - 1 ? 'sell' : 'age')) nope($('es-age')); };
        const up = $('es-ups');
        up.innerHTML = `<span class="es-ups-t pix">${T('UPGRADES', 'NÂNG CẤP')}</span>` + [0, 1, 2, 3].map((k) => `<button class="es-up" data-up="${k}" data-tip="up${k}"><span class="hk">${'QWER'[k]}</span><b>${k === 3 ? '⛏ ' : ''}${esc(upName(k))}</b><span class="stars"></span><span class="pr"></span></button>`).join('');
        up.querySelectorAll('.es-up').forEach((b) => (b.onclick = () => { if (!doCmd('up', +b.dataset.up)) nope(b); }));
        wireTips(el); wireTips(up);
      }
      function nope(b) { SND.nope(); if (b && b.animate) b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 200 }); }
      // stat cards: hover a button (or a soldier on the field) to see what it does
      function statRows(rows) { return rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join(''); }
      function tipHTML(key) {
        const sd = G.view.sides[G.me], E = ERAS[sd.era];
        if (key[0] === 'u' && key[1] !== 'p') {
          const k = +key.slice(1), u = E.units[k], lv = sd.ups[k], m = 1 + UPK * lv;
          return `<h4>${esc(nm(u.name))} <small>${nm(ROLE[u.role])}${lv ? ' ' + '★'.repeat(lv) : ''}</small></h4>` + statRows([
            [T('Health', 'Máu'), Math.round(u.hp * m)], [T('Damage', 'Sát thương'), Math.round(u.dmg * m) + (u.def && u.def.shot || u.shot ? ' ' + T('(splash)', '(lan)') : '')],
            [T('Attacks every', 'Đánh mỗi'), u.cd + ' s'], [T('Range', 'Tầm đánh'), u.rng > 20 ? T('long', 'xa') + ' (' + u.rng + ')' : T('close', 'gần')],
            [T('Speed', 'Tốc độ'), u.spd >= 15 ? T('fast', 'nhanh') : u.spd >= 13 ? T('normal', 'vừa') : T('slow', 'chậm')], [T('Training', 'Huấn luyện'), u.tt + ' s'],
            [T('Cost', 'Giá'), u.cost + T(' gold', ' vàng')], [T('Reward for a kill', 'Hạ được'), Math.round(u.cost * 0.7) + T(' gold', ' vàng')]])
            + `<p class="good">${T('Strong vs', 'Mạnh với')} ${nm(ROLE[BEATS[u.role]]).toLowerCase()} (×1.5)</p><p class="bad">${T('Weak vs', 'Yếu với')} ${nm(ROLE[Object.keys(BEATS).find((r) => BEATS[r] === u.role)]).toLowerCase()} (×0.75)</p>`
            + (u.role === 'h' && !u.shot ? `<p>${T('Hits every enemy in front of it.', 'Đánh trúng mọi địch phía trước.')}</p>` : '');
        }
        if (key === 'tur') { const t = E.turret; return `<h4>${esc(nm(t.name))} <small>${T('TURRET', 'THÁP')}</small></h4>` + statRows([[T('Damage', 'Sát thương'), t.dmg], [T('Fires every', 'Bắn mỗi'), t.cd + ' s'], [T('Range', 'Tầm bắn'), t.rng], [T('Cost', 'Giá'), t.cost], [T('Turrets on your fort', 'Tháp đang có'), sd.turrets.filter(Boolean).length + ' / 2']]) + `<p>${T('Shoots the nearest enemy near your fort.', 'Bắn lính địch gần pháo đài nhất.')}</p>`; }
        if (key === 'sp') { const s = E.special; return `<h4>${esc(nm(s.name))} <small>${T('SPECIAL', 'CHIÊU')}</small></h4>` + statRows([[T('Hits', 'Số đòn'), s.n], [T('Damage each', 'Sát thương mỗi đòn'), s.dmg], [T('Recharge', 'Hồi chiêu'), s.cd + ' s']]) + `<p>${T('Rains down on the enemy soldiers on the field.', 'Trút xuống lính địch trên chiến trường.')}</p>`; }
        if (key === 'age') {
          if (sd.era >= ERAS.length - 1) return `<h4>${T('Sell turret', 'Bán tháp')}</h4><p>${T('Sells your oldest turret for half its price, to make room for a new one.', 'Bán tháp cũ nhất lấy một nửa giá, để xây tháp mới.')}</p>`;
          const n = ERAS[sd.era + 1];
          return `<h4>${T('Advance to ', 'Lên thời ')}${nm(n.name)}</h4>` + statRows([[T('Experience', 'Kinh nghiệm'), Math.floor(sd.xp) + ' / ' + ERAS[sd.era].need], [T('Fort health', 'Máu pháo đài'), '+' + (n.base - ERAS[sd.era].base)], [T('New soldiers', 'Lính mới'), n.units.map((u) => nm(u.name)).join(', ')]]) + `<p>${T('Upgrades you bought stay.', 'Nâng cấp đã mua vẫn giữ nguyên.')}</p>`;
        }
        if (key.startsWith('up')) {
          const k = +key.slice(2), lv = sd.ups[k];
          if (k === 3) return `<h4>⛏ ${T('Gold mine', 'Mỏ vàng')} <small>${'★'.repeat(lv)}${'☆'.repeat(3 - lv)}</small></h4>` + statRows([[T('Gold per second', 'Vàng mỗi giây'), (3 + MINE_GOLD * lv).toFixed(1) + (lv < 3 ? ' → ' + (3 + MINE_GOLD * (lv + 1)).toFixed(1) : '')], [T('Next level', 'Cấp tiếp'), lv < 3 ? upCost(sd, 3) + T(' gold', ' vàng') : T('MAX', 'TỐI ĐA')]]) + `<p>${T('More gold all game long. Pays for itself in a few minutes.', 'Thêm vàng suốt trận. Vài phút là hoàn vốn.')}</p>`;
          const u = E.units[k];
          return `<h4>${esc(upName(k))} <small>${'★'.repeat(lv)}${'☆'.repeat(3 - lv)}</small></h4>` + statRows([[T('Health and damage', 'Máu và sát thương'), '+' + lv * 25 + '%' + (lv < 3 ? ' → +' + (lv + 1) * 25 + '%' : '')], [T('Next level', 'Cấp tiếp'), lv < 3 ? upCost(sd, k) + T(' gold', ' vàng') : T('MAX', 'TỐI ĐA')], [T('Now', 'Hiện tại'), esc(nm(u.name))]]) + `<p>${T('For every new soldier of this kind, in every era.', 'Áp dụng cho mọi lính loại này về sau, ở mọi thời đại.')}</p>`;
        }
        return '';
      }
      function unitTip(u) {
        const mineU = u.team === G.me, mh = maxHp(u);
        return `<h4 class="${mineU ? 'me' : 'foe'}">${esc(nm(u.def.name))} <small>${mineU ? T('YOURS', 'CỦA BẠN') : T('ENEMY', 'ĐỊCH')}${u.lv ? ' ' + '★'.repeat(u.lv) : ''}</small></h4>`
          + statRows([[T('Health', 'Máu'), Math.max(0, Math.ceil(u.hp)) + ' / ' + mh], [T('Damage', 'Sát thương'), Math.round(u.def.dmg * (1 + UPK * (u.lv || 0)))], [nm(ROLE[u.def.role]), T('beats ', 'thắng ') + nm(ROLE[BEATS[u.def.role]]).toLowerCase()]]);
      }
      function showTip(html, r) {
        const t = $('es-tip'); if (!t || !html) return;
        t.innerHTML = html; t.style.display = 'block';
        const w = t.offsetWidth, h = t.offsetHeight;
        t.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
        t.style.top = Math.max(6, r.top - h - 10) + 'px';
      }
      const hideTip = () => { const t = $('es-tip'); if (t) t.style.display = 'none'; G && (G.tipKey = null); };
      function wireTips(host) {
        host.querySelectorAll('[data-tip]').forEach((b) => {
          b.onmouseenter = () => { if (isTouch()) return; G.tipKey = b.dataset.tip; G.tipEl = b; showTip(tipHTML(b.dataset.tip), b.getBoundingClientRect()); };
          b.onmouseleave = hideTip;
        });
      }
      function hud() {
        const W = G.view; if (!W) return;
        const me = W.sides[G.me], foe = W.sides[1 - G.me], E = ERAS[me.era];
        if (G.barEra !== me.era) bar();
        const set = (id, v) => { const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; };
        set('es-gold', Math.floor(me.gold)); set('es-era', nm(E.name));
        if (G.goldBump) { G.goldBump = false; const c = $('es-goldc'); if (c) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); } }
        const lastE = me.era >= ERAS.length - 1;
        $('es-xpb').style.width = (lastE ? 100 : Math.min(100, me.xp / E.need * 100)) + '%';
        set('es-xpl', lastE ? T('TOP ERA REACHED', 'ĐÃ ĐẾN THỜI ĐẠI CAO NHẤT') : `${T('EXPERIENCE', 'KINH NGHIỆM')} ${Math.floor(me.xp)} / ${E.need}`);
        $('es-hpme').style.width = (me.hp / me.max * 100) + '%'; $('es-hpfoe').style.width = (foe.hp / foe.max * 100) + '%';
        set('es-hpmet', Math.ceil(me.hp)); set('es-hpfoet', Math.ceil(foe.hp));
        const mm = Math.floor(W.t / 60), ss = Math.floor(W.t % 60); set('es-time', `${mm}:${String(ss).padStart(2, '0')}`);
        $('es-timec').classList.toggle('siege', W.t > SIEGE);
        // which soldier beats what is coming? (enemies in the half of the field nearest your fort)
        const now = performance.now();
        if (!G.cntAt || now - G.cntAt > 500) {
          G.cntAt = now; const cnt = { m: 0, r: 0, h: 0 }; let n = 0;
          W.units.forEach((u) => { if (u.team !== G.me && !u.dead && vX(u.x) < L * 0.6) { cnt[u.def.role] += u.def.cost; n++; } });
          const top = n >= 2 ? Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] : null;
          G.counter = top ? E.units.findIndex((u) => BEATS[u.role] === top) : -1;
        }
        document.querySelectorAll('.es-btn.unit').forEach((b) => {
          const k = +b.dataset.k, u = E.units[k], n = me.q.filter((q) => q.k === k && q.era === me.era).length;
          b.disabled = me.gold < u.cost || me.q.length >= 5; const q = b.querySelector('.q'); q.style.display = n ? 'block' : 'none'; q.textContent = n;
          const tr = b.querySelector('.tr'), head = me.q[0]; tr.style.width = head && head.k === k && head.era === me.era ? Math.min(100, me.tq / ERAS[head.era].units[k].tt * 100) + '%' : '0';
          b.classList.toggle('counter', G.counter === k);
          const st = b.querySelector('.st'), s = me.ups[k] ? ' ' + '★'.repeat(me.ups[k]) : ''; if (st.textContent !== s) st.textContent = s;
        });
        document.querySelectorAll('.es-up').forEach((b) => {
          const k = +b.dataset.up, lv = me.ups[k];
          b.disabled = lv >= 3 || me.gold < upCost(me, k);
          const s = '★'.repeat(lv) + '<em>' + '★'.repeat(3 - lv) + '</em>', st = b.querySelector('.stars'); if (st.dataset.v !== s) { st.dataset.v = s; st.innerHTML = s; }
          const p = lv >= 3 ? T('MAX', 'TỐI ĐA') : upCost(me, k), pr = b.querySelector('.pr'); if (pr.textContent !== String(p)) pr.textContent = p;
        });
        const tb = $('es-tur'); if (tb) tb.disabled = me.gold < E.turret.cost || !me.turrets.includes(null);
        const sp = $('es-sp'); if (sp) { sp.disabled = me.spCd > 0; sp.querySelector('.cdv').style.transform = `scaleY(${me.spCd / E.special.cd})`; set('es-spt', me.spCd > 0 ? Math.ceil(me.spCd) + 's' : T('READY', 'SẴN SÀNG')); }
        const ab = $('es-age');
        if (ab) {
          if (!lastE) {
            const rdy = me.xp >= E.need; ab.disabled = !rdy; ab.classList.toggle('rdy', rdy); set('es-aget', rdy ? T('READY!', 'SẴN SÀNG!') : Math.floor(me.xp / E.need * 100) + '%');
            if (rdy && !G.ageTold && !G.over) { G.ageTold = true; toast(T('NEW ERA READY! PRESS ▲', 'SẴN SÀNG LÊN THỜI ĐẠI MỚI! BẤM ▲')); tone({ type: 'square', f1: 784, f2: 1046, d: 0.15, v: 0.14 }); }
          } else { ab.classList.remove('rdy'); ab.disabled = !me.turrets.some(Boolean); set('es-aget', T('+½ back', 'hoàn ½')); }
        }
        if (G.tipKey && G.tipEl && G.tipEl.isConnected && (!G.tipAt || now - G.tipAt > 300)) { G.tipAt = now; showTip(tipHTML(G.tipKey), G.tipEl.getBoundingClientRect()); }
      }

      // ---------------- setup, start, the main loop ----------------
      function starLine() {
        const s = gstat('erasiege').stars || {}, st = (n) => '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0));
        return T(`Your stars: Easy ${st(s.easy)} · Normal ${st(s.normal)} · Hard ${st(s.hard)}. Win (★), keep your fort above half (★), win within 6 minutes (★).`,
          `Sao của bạn: Dễ ${st(s.easy)} · Vừa ${st(s.normal)} · Khó ${st(s.hard)}. Thắng (★), giữ pháo đài trên một nửa (★), thắng trong 6 phút (★).`);
      }
      function open(root) {
        const body = gameShell(root, mod, '', 'es-max mx-auto');
        setupScreen(body, mod, [
          { key: 'lvl', label: 'COMPUTER LEVEL', def: 'normal', local: true, choices: [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], hint: starLine() },
        ], (sel) => {
          const S = npLocal([{ name: profile.username, avatar: profile.avatar }, { bot: true, name: T('Computer', 'Máy'), avatar: '🤖' }], sel);
          start(body, sel, S);
        });
      }
      function start(body, sel, S) {
        const me = S.online ? S.me : 0, host = !S.online || S.isHost;
        G = { S, me, host, tok: ++GT.cur, over: false, lvl: sel.lvl || 'normal', speed: 1, paused: false, barEra: -1, snaps: [], fs: [0, 0], fall: [0, 0], shake: 0, flash: 0, heat: 0, ks: [], bestStreak: 0 };
        cam = 0; follow = true; bgs = null;
        if (host) {
          G.sim = newSim(G.lvl); G.sim.ai = [S.bot(0) ? G.lvl : null, S.bot(1) ? G.lvl : null];
          if (window.__esBoth) G.sim.ai[me] = window.__esBoth;   // tests: the computer plays this side too
          G.view = G.sim;
        } else G.view = newSim(null);
        const opp = S.name(1 - me);
        body.innerHTML = `<div class="es-app">
          <div class="es-hud">
            <div class="es-chip gold" id="es-goldc"><small>${T('GOLD', 'VÀNG')}</small><b id="es-gold">0</b></div>
            <div class="es-chip era"><small>${T('ERA', 'THỜI ĐẠI')}</small><b id="es-era">${nm(ERAS[0].name)}</b></div>
            <div class="es-chip xp"><small id="es-xpl">${T('EXPERIENCE', 'KINH NGHIỆM')}</small><div class="bar"><i id="es-xpb"></i></div></div>
            <div class="es-chip hp me" id="es-seat-${me}"><small>${T('YOUR FORT', 'PHÁO ĐÀI CỦA BẠN')} <span id="es-hpmet"></span></small><div class="bar"><i id="es-hpme"></i></div></div>
            <div class="es-chip hp foe" id="es-seat-${1 - me}"><small><span id="es-hpfoet"></span> ${esc(S.online ? opp.toUpperCase() : T('ENEMY FORT', 'PHÁO ĐÀI ĐỊCH'))}</small><div class="bar"><i id="es-hpfoe"></i></div></div>
            <div class="es-chip time" id="es-timec"><small>${T('TIME', 'GIỜ')}</small><b id="es-time">0:00</b></div>
            ${S.online ? '' : `<button class="es-tiny" id="es-spd" title="Game speed">1×</button><button class="es-tiny" id="es-pause" title="Pause">II</button>`}
          </div>
          <div id="es-stage"><canvas id="es-cv"></canvas><div id="es-mini"><canvas id="es-mcv" width="260" height="7"></canvas></div><div class="es-toast" id="es-toast"></div><div class="es-big" id="es-big"></div></div>
          <div class="es-bar" id="es-bar"></div>
          <div class="es-ups" id="es-ups"></div>
          <div class="es-tip" id="es-tip"></div>
        </div>`;
        const st = $('es-stage');
        // camera: drag to look around (it follows your front line again after 4 s), tap the strip to jump;
        // hover a soldier to see its stats
        let drag = null;
        const back = () => { clearTimeout(followT); followT = setTimeout(() => { if (!drag) follow = true; }, 4000); };
        gOn(st, 'pointerdown', (e) => { if (e.target.closest('#es-mini')) return; drag = { x: e.clientX, cam, moved: 0 }; hideTip(); try { st.setPointerCapture(e.pointerId); } catch (_) {} });
        gOn(st, 'pointermove', (e) => {
          if (drag) { const K = st.clientHeight / H, dx = e.clientX - drag.x; if (Math.abs(dx) > 3) { drag.moved = 1; follow = false; } cam = drag.cam - dx / K; clampCam(); return; }
          if (isTouch() || !G || !G.view) return;
          const cv = $('es-cv').getBoundingClientRect(), K = cv.height / H, px = (e.clientX - cv.left) / K + cam, py = (e.clientY - cv.top) / K;
          let best = null, bd = 9;
          if (py > GROUND - 34 && py < GROUND + 6) for (const u of G.view.units) { if (u.dead) continue; const d = Math.abs(vX(u.x) - px); if (d < Math.max(bd, u.w / 2)) { bd = d; best = u; } }
          if (best) { G.tipKey = null; showTip(unitTip(best), { left: e.clientX - 1, top: e.clientY - 12, width: 2 }); } else if (!G.tipKey) hideTip();
        });
        gOn(st, 'pointerleave', () => { if (!G || !G.tipKey) hideTip(); });
        gOn(st, 'pointerup', () => { drag = null; back(); });
        gOn(st, 'wheel', (e) => { cam += (e.deltaX || e.deltaY) * 0.4; clampCam(); follow = false; back(); e.preventDefault(); }, { passive: false });
        gOn($('es-mini'), 'pointerdown', (e) => { const r = $('es-mini').getBoundingClientRect(); cam = (e.clientX - r.left) / r.width * L - Wd / 2; clampCam(); follow = false; back(); e.stopPropagation(); });
        gOn(document, 'keydown', (e) => {
          if (!G || G.over || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
          const sd = G.view.sides[G.me], key = e.key.toLowerCase();
          if (key === '1' || key === '2' || key === '3') doCmd('buy', +key - 1);
          else if (key === 't') doCmd('tur');
          else if (key === 's') doCmd('sp');
          else if (key === 'a') doCmd(sd.era >= ERAS.length - 1 ? 'sell' : 'age');
          else if ('qwer'.includes(key) && key.length === 1) { if (!doCmd('up', 'qwer'.indexOf(key))) SND.nope(); }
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
            else stepFx(W, dt);
            if (S.online && now - lastSend > 100) { lastSend = now; S.peek(snap(W)); }
            if (W.over && !G.ending) { G.ending = true; S.act({ t: 'end', w: W.winner, s: -1 }); }
          } else {
            // glide between the last two pictures the host sent; work out what happened when a new one arrives
            const sn = G.snaps;
            if (sn.length) {
              const b = sn[sn.length - 1], a = sn.length > 1 ? sn[sn.length - 2] : null, gp = a ? Math.max(60, b.at - a.at) : 100;
              if (G.lastSnap !== b) { diffEv(W, G.lastSnap && G.lastSnap.d, b.d); G.lastSnap = b; }
              fromSnap(b.d, a && a.d, a ? Math.min(1, (now - b.at) / gp) : 1);
            }
            stepFx(W, dt); W.units.forEach((u) => { u.t += dt; if (u.dead) u.dead += 0; });
          }
          // local timers: hit flashes, fort shakes, collapse, screen shake, flash
          W.units.forEach((u) => { if (u.fl > 0) u.fl -= dt; });
          G.fs[0] = Math.max(0, G.fs[0] - dt); G.fs[1] = Math.max(0, G.fs[1] - dt);
          G.shake = Math.max(0, G.shake - dt); G.flash = Math.max(0, G.flash - dt * 1.6);
          [0, 1].forEach((t) => { const vt = vT(t); if (W.sides[t].hp <= 0 || (G.over && G.loser === t)) { if (!G.fall[vt]) { G.fall[vt] = 0.0001; SND.crumble(); G.shake = 1; } G.fall[vt] += dt; for (let i = 0; i < 3; i++) W.fx.push({ x: t === 0 ? 4 + rand() * 40 : L - 4 - rand() * 40, y: GROUND - rand() * 40, vx: (rand() - 0.5) * 40, vy: -rand() * 40, t: 0.8, c: rand() < 0.5 ? 'rgba(140,130,120,.8)' : '#6A5A4A', s: 2 }); } });
          while (W.ev.length) react(W.ev.shift());
          if (!G.paused) drums(W, now);
          draw(dt); hud();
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
        if (!G || G.over) return; G.over = true; G.loser = why ? -1 : 1 - w;
        const W = G.view, S = G.S, me = W.sides[G.me], win = w === G.me;
        if (G.sim) G.sim.over = true;
        hideTip();
        const later = why ? 0.3 : 1.6;
        if (win) [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone({ type: 'square', f1: f, t: later + i * 0.14, d: 0.2, v: 0.22, r: 0.3 }));
        else [400, 330, 260, 200].forEach((f, i) => tone({ type: 'square', f1: f, f2: f * 0.9, t: later + i * 0.2, d: 0.3, v: 0.2 }));
        const gs = gstat('erasiege');
        if (win) gs.fastest = Math.min(gs.fastest || 9999, Math.round(W.t));
        gs.kills = (gs.kills || 0) + me.kills;
        gs.bestStreak = Math.max(gs.bestStreak || 0, G.bestStreak || 0);
        // three stars against the computer: win, fort above half, within 6 minutes
        let stars = 0, best = 0;
        if (!S.online) {
          stars = win ? 1 + (me.hp / me.max >= 0.5 ? 1 : 0) + (W.t <= 360 ? 1 : 0) : 0;
          gs.stars = gs.stars || {}; best = gs.stars[G.lvl] = Math.max(gs.stars[G.lvl] || 0, stars);
        }
        const lvName = { easy: T('Easy', 'Dễ'), normal: T('Normal', 'Vừa'), hard: T('Hard', 'Khó') }[G.lvl] || '';
        reportGame('erasiege', win ? 'win' : 'loss', { xp: win ? (S.online ? 50 : { easy: 25, normal: 40, hard: 60 }[G.lvl] || 40) + stars * 5 : 15, label: S.online ? `vs ${S.name(1 - G.me)}` : `vs ${lvName} computer`, n: 2 });
        if (S.online && S.finish) S.finish(w);
        const mm = Math.floor(W.t / 60), ss = String(Math.floor(W.t % 60)).padStart(2, '0');
        const sub = why === 'left' || why === 'gone' ? T(`${S.name(1 - G.me)} left the game. You win!`, `${S.name(1 - G.me)} đã rời trận. Bạn thắng!`)
          : win ? T(`You knocked down the enemy fort in ${mm}:${ss}.`, `Bạn đã phá pháo đài địch trong ${mm}:${ss}.`)
          : T('The enemy broke through. Watch for the COUNTER! tip, upgrade your soldiers, and build a turret early.', 'Đối thủ đã phá được pháo đài. Để ý gợi ý KHẮC CHẾ!, nâng cấp lính và xây tháp sớm.');
        const st = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
        const rows = [[T('Enemies defeated', 'Địch bị hạ'), me.kills], [T('Best kill streak', 'Chuỗi hạ địch'), G.bestStreak || 0], [T('Soldiers sent', 'Quân đã gửi'), me.sent], [T('Era reached', 'Thời đại'), nm(ERAS[me.era].name)]];
        if (!S.online) rows.unshift([T('Stars', 'Sao'), st(stars) + (best > stars ? T(`  (best ${st(best)})`, `  (cao nhất ${st(best)})`) : '')]);
        gTimeout(() => {
          if (!G || G.S !== S) return;
          gameResult({ title: win ? T('VICTORY!', 'CHIẾN THẮNG!') : T('YOUR FORT FELL', 'PHÁO ĐÀI ĐÃ THẤT THỦ'), sub, tone: win ? 'amber' : 'coral', sprite: win ? 'trophy' : 'anchor',
            rows, againLabel: S.online ? T('Back to setup', 'Về cài đặt') : T('Play again', 'Chơi lại'), again: () => open($('game-root')) });
        }, why ? 300 : window.__fast ? 50 : 2600);
      }

      // tile icon: a little cave fort on the left, a castle on the right, a soldier marching between
      const K = '#050E18', rr = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
      GICONS.erasiege = `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${rr(0, 0, 24, 24, '#F7C97E')}${rr(0, 0, 24, 6, '#F2A65A')}${rr(15, 3, 3, 3, '#FFE08A')}${rr(0, 18, 24, 6, '#6E4A2A')}${rr(0, 18, 24, 1, '#7FA34A')}
        ${rr(0, 11, 7, 7, '#7A6A5A')}${rr(1, 9, 5, 2, '#7A6A5A')}${rr(3, 14, 3, 4, '#1E140E')}${rr(2, 4, 1, 5, '#5A3A22')}${rr(3, 4, 3, 2, '#2DD4BF')}
        ${rr(17, 10, 7, 8, '#8D96A0')}${rr(17, 8, 2, 2, '#8D96A0')}${rr(21, 8, 2, 2, '#8D96A0')}${rr(18, 14, 3, 4, '#3A2A1E')}${rr(22, 3, 1, 5, '#5A3A22')}${rr(19, 3, 3, 2, '#FB7185')}
        ${rr(10, 15, 2, 3, '#B5793F')}${rr(9, 12, 3, 3, '#16907F')}${rr(10, 10, 2, 2, '#D9A066')}${rr(10, 10, 2, 1, '#2DD4BF')}${rr(12, 9, 1, 4, '#8B5A2B')}${rr(12, 8, 2, 1, '#8B5A2B')}
        ${rr(14, 15, 1, 1, K)}</svg>`;
      const mod = {
        id: 'erasiege', name: 'Era Siege', icon: 'erasiege', cats: ['board'], sub: '1-2 PLAYERS · ~8 MIN', color: '#F5B041', tone: 'amber', btn: 'amber', flag: 'NEW', noRejoin: true,
        blurb: 'Send soldiers down the field, knock down the enemy fort, and grow from the Cave era to the age of cannons.',
        rules: { tag: 'STRATEGY · 1-2 PLAYERS', steps: [
          '<strong class="text-bone">Buy soldiers.</strong> They march out of your fort and fight whatever they meet.',
          '<strong class="text-bone">Mix them:</strong> fighters beat ranged, ranged beat heavies, heavies beat fighters. The COUNTER! tip shows which one to send.',
          '<strong class="text-bone">Gold and experience:</strong> every enemy you defeat gives both. A little gold also comes in by itself.',
          '<strong class="text-bone">Upgrade:</strong> each kind of soldier can be upgraded 3 times (+25% health and damage each), and a gold mine brings in more gold.',
          '<strong class="text-bone">Advance an era:</strong> Cave → Kingdom → Gunpowder, with much stronger soldiers and a stronger fort.',
          '<strong class="text-bone">Win:</strong> knock the enemy fort down. After 7 minutes it is SIEGE TIME: both forts start to crumble, so every battle ends.',
        ], tip: 'Hover a button or a soldier to see its stats. Build a turret early, and save your special for when a big group is coming.' },
        profileTiles: (s) => [['WINS', s.wins, 'text-amber'], ['GAMES', s.played, 'text-bone'], ['DEFEATED', s.kills || 0, 'text-teal']],
        engine: { newSim, step, command, snap, ERAS, upCost, get G() { return G; } }, open,
        close() { if (G && G.ro) G.ro.disconnect(); hideTip(); G = null; },
        online: { seats: () => 2, min: 2, ranked: false, start: (body, sel, S) => start(body, sel, S) },
      };
      registerGame(mod);
    })();
