'use strict';
const SIM = (() => {
  const W = () => DATA.world.w, H = () => DATA.world.h;
  function create() {
    return { phase: 'title', zone: 0, score: 0, time: 0, kills: 0,
      p: null, enemies: [], projs: [], eprojs: [], crystals: [], parts: [],
      spawnQ: [], spawnT: 0, msg: '', msgT: 0, shake: 0, overT: 0, portal: null };
  }
  function toast(s, m) { s.msg = m; s.msgT = 1.5; }
  function start(s) {
    s.zone = 0; s.score = 0; s.kills = 0;
    s.p = { x: W() / 2, y: H() - 80, hp: DATA.player.hp, maxHp: DATA.player.hp,
      mp: DATA.player.mp, maxMp: DATA.player.mp, atkCd: 0, spellCds: {}, hurtT: 0,
      alive: true, face: 0, moving: false };
    s.enemies = []; s.projs = []; s.eprojs = []; s.crystals = []; s.parts = [];
    s.phase = 'play'; s.overT = 0;
    startZone(s, 0);
  }
  function startZone(s, z) {
    s.zone = z;
    const zn = DATA.zones[z];
    s.spawnQ = [];
    for (const [t, n] of zn.spawns) for (let i = 0; i < n; i++) s.spawnQ.push(t);
    for (let i = s.spawnQ.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [s.spawnQ[i], s.spawnQ[j]] = [s.spawnQ[j], s.spawnQ[i]]; }
    s.crystals = [];
    for (let i = 0; i < zn.crystals; i++) s.crystals.push({ x: 80 + Math.random() * (W() - 160), y: 80 + Math.random() * (H() - 200), taken: false });
    s.portal = { x: W() / 2, y: 60, active: false };
    s.spawnT = 0.6;
    toast(s, zn.name.toUpperCase());
  }
  function spawnEnemy(s, type) {
    const d = DATA.enemies[type];
    const side = (Math.random() * 4) | 0;
    let x, y;
    if (side === 0) { x = Math.random() * W(); y = -20; }
    else if (side === 1) { x = Math.random() * W(); y = H() + 20; }
    else if (side === 2) { x = -20; y = Math.random() * H(); }
    else { x = W() + 20; y = Math.random() * H(); }
    s.enemies.push({ type, x, y, hp: d.hp, maxHp: d.hp, r: d.r, dmg: d.dmg, score: d.score,
      xp: d.xp, speed: d.speed * (0.85 + Math.random() * 0.3), ranged: !!d.ranged, boss: type === 'boss',
      hitT: 0, fireT: 1.5 + Math.random() * 2, wob: Math.random() * 6, slowT: 0 });
  }
  function burst(s, x, y, color, n) {
    for (let i = 0; i < n; i++) s.parts.push({ x, y, vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200, t: 0.4 + Math.random() * 0.3, color, r: 2 + Math.random() * 3 });
  }
  function hurtP(s, dmg, sx, sy) {
    const p = s.p;
    if (!p.alive || p.hurtT > 0) return;
    p.hp -= dmg; p.hurtT = 0.8; s.shake = 0.3; burst(s, p.x, p.y, '#ef5350', 10);
    if (sx !== undefined) { const d = Math.hypot(p.x - sx, p.y - sy) || 1; p.kx = (p.x - sx) / d * 160; p.ky = (p.y - sy) / d * 160; }
    if (p.hp <= 0) { p.hp = 0; p.alive = false; s.phase = 'over'; s.overT = 0; toast(s, 'YOU HAVE FALLEN'); }
  }
  function killEnemy(s, e) {
    e.dead = true; s.score += e.score; s.kills++;
    burst(s, e.x, e.y, '#ba68c8', 14);
    if (Math.random() < 0.2) s.crystals.push({ x: e.x, y: e.y, taken: false, gem: true });
  }
  function cast(s, spellKey, aimX, aimY) {
    const p = s.p, sp = DATA.spells[spellKey];
    if (!p.alive || p.mp < sp.cost) return false;
    if ((p.spellCds[spellKey] || 0) > 0) return false;
    p.mp -= sp.cost; p.spellCds[spellKey] = sp.cd;
    if (spellKey === 'bolt') {
      const a = Math.atan2(aimY - p.y, aimX - p.x);
      s.projs.push({ x: p.x, y: p.y - 10, vx: Math.cos(a) * sp.speed, vy: Math.sin(a) * sp.speed, dmg: sp.dmg, color: sp.color, r: 8, life: 2 });
    } else if (spellKey === 'nova') {
      burst(s, p.x, p.y, sp.color, 30);
      for (const e of s.enemies) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < sp.radius + e.r) damageEnemy(s, e, sp.dmg, p.x, p.y);
      s.shake = 0.3;
    } else if (spellKey === 'heal') {
      p.hp = Math.min(p.maxHp, p.hp + sp.amt); burst(s, p.x, p.y - 10, sp.color, 16);
    }
    return true;
  }
  function damageEnemy(s, e, dmg, fx, fy) {
    if (e.dead) return;
    e.hp -= dmg; e.hitT = 0.12;
    if (fx !== undefined) { const d = Math.hypot(e.x - fx, e.y - fy) || 1; e.kx = (e.x - fx) / d * 120; e.ky = (e.y - fy) / d * 120; }
    if (e.hp <= 0) killEnemy(s, e);
  }
  function step(s, inp, dt) {
    s.time += dt;
    if (s.msgT > 0) s.msgT -= dt;
    if (s.shake > 0) s.shake -= dt;
    for (const pt of s.parts) pt.t -= dt;
    if (s.parts) for (let i = s.parts.length - 1; i >= 0; i--) { const pt = s.parts[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; if (pt.t <= 0) s.parts.splice(i, 1); }
    if (s.phase === 'over') { s.overT += dt; return; }
    if (s.phase === 'zoneclear') { s.overT += dt; if (s.overT > 2.2) { if (s.zone + 1 >= DATA.zones.length) { s.phase = 'win'; s.overT = 0; } else { s.phase = 'play'; startZone(s, s.zone + 1); } } return; }
    if (s.phase !== 'play') return;
    const p = s.p;
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.atkCd > 0) p.atkCd -= dt;
    for (const k in p.spellCds) if (p.spellCds[k] > 0) p.spellCds[k] -= dt;
    // regen mp slowly
    p.mp = Math.min(p.maxMp, p.mp + 4 * dt);
    // move
    const mx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), my = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    const ml = Math.hypot(mx, my) || 1;
    p.moving = !!(mx || my);
    if (mx || my) { p.face = Math.atan2(my, mx); }
    p.x += mx / ml * DATA.player.speed * dt + (p.kx || 0) * dt;
    p.y += my / ml * DATA.player.speed * dt + (p.ky || 0) * dt;
    p.kx = (p.kx || 0) * (1 - dt * 8); p.ky = (p.ky || 0) * (1 - dt * 8);
    p.x = Math.max(20, Math.min(W() - 20, p.x)); p.y = Math.max(20, Math.min(H() - 20, p.y));
    // sword swing: hits all in arc
    if (inp.atk && p.atkCd <= 0) {
      p.atkCd = DATA.player.swordCd;
      burst(s, p.x + Math.cos(p.face) * 30, p.y + Math.sin(p.face) * 30, '#fff176', 5);
      for (const e of s.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < DATA.player.swordRange + e.r) {
          const ea = Math.atan2(e.y - p.y, e.x - p.x);
          let da = ea - p.face; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          if (Math.abs(da) < 1.3 || d < 20) damageEnemy(s, e, DATA.player.swordDmg, p.x, p.y);
        }
      }
    }
    // spells
    const aim = inp.aim || { x: p.x + Math.cos(p.face) * 200, y: p.y + Math.sin(p.face) * 200 };
    if (inp.spell === 'bolt') cast(s, 'bolt', aim.x, aim.y);
    if (inp.spell === 'nova') cast(s, 'nova', aim.x, aim.y);
    if (inp.spell === 'heal') cast(s, 'heal', aim.x, aim.y);
    // spawn
    if (s.spawnQ.length) { s.spawnT -= dt; if (s.spawnT <= 0) { s.spawnT = 0.55; spawnEnemy(s, s.spawnQ.shift()); } }
    // player bolts
    for (let i = s.projs.length - 1; i >= 0; i--) {
      const b = s.projs[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let dead = b.life <= 0 || b.x < 0 || b.x > W() || b.y < 0 || b.y > H();
      if (!dead) for (const e of s.enemies) {
        if (e.dead) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + b.r) { damageEnemy(s, e, b.dmg, b.x - b.vx * 0.02, b.y - b.vy * 0.02); dead = true; break; }
      }
      if (dead) s.projs.splice(i, 1);
    }
    // enemies
    for (const e of s.enemies) {
      if (e.dead) continue;
      if (e.hitT > 0) e.hitT -= dt;
      if (e.slowT > 0) e.slowT -= dt;
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      const spd = e.speed * (e.slowT > 0 ? 0.4 : 1);
      let mxv = dx / d, myv = dy / d;
      if (e.ranged && d < 260) { mxv = -dx / d * 0.6; myv = -dy / d * 0.6; }
      if (e.ranged && d < 420 && d > 120) {
        e.fireT -= dt;
        if (e.fireT <= 0) { e.fireT = 2.4; s.eprojs.push({ x: e.x, y: e.y, vx: dx / d * 260, vy: dy / d * 260, dmg: e.dmg, life: 3 }); }
      } else if (!e.ranged) e.fireT = Math.max(e.fireT, 0.5);
      if (e.boss && d < 90 && Math.random() < 0.008) { e.dmg *= 1; s.shake = 0.2; }
      e.x += mxv * spd * dt + (e.kx || 0) * dt; e.y += myv * spd * dt + (e.ky || 0) * dt;
      e.kx = (e.kx || 0) * (1 - dt * 6); e.ky = (e.ky || 0) * (1 - dt * 6);
      e.x = Math.max(15, Math.min(W() - 15, e.x)); e.y = Math.max(15, Math.min(H() - 15, e.y));
      // separation
      for (const o of s.enemies) {
        if (o === e || o.dead) continue;
        const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy), min = e.r + o.r;
        if (od > 0.01 && od < min) { e.x += ox / od * (min - od) * 0.25; e.y += oy / od * (min - od) * 0.25; }
      }
      if (p.alive && d < e.r + DATA.player.radius - 4 && p.hurtT <= 0) hurtP(s, e.dmg, e.x, e.y);
    }
    s.enemies = s.enemies.filter(e => !e.dead);
    // enemy bolts
    for (let i = s.eprojs.length - 1; i >= 0; i--) {
      const b = s.eprojs[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (p.alive && Math.hypot(b.x - p.x, b.y - p.y) < DATA.player.radius + 6) { hurtP(s, b.dmg, b.x - b.vx * 0.02, b.y - b.vy * 0.02); s.eprojs.splice(i, 1); continue; }
      if (b.life <= 0) s.eprojs.splice(i, 1);
    }
    // crystals (health gems drop as pickups; zone crystals heal on touch)
    for (let i = s.crystals.length - 1; i >= 0; i--) {
      const c = s.crystals[i];
      if (c.taken) continue;
      if (Math.hypot(c.x - p.x, c.y - p.y) < DATA.player.radius + 14) {
        if (c.gem) { p.mp = Math.min(p.maxMp, p.mp + 30); toast(s, '+30 MP'); }
        else { p.hp = Math.min(p.maxHp, p.hp + DATA.crystalHeal); toast(s, `+${DATA.crystalHeal} HP`); }
        c.taken = true; burst(s, c.x, c.y, c.gem ? '#ba68c8' : '#66bb6a', 10);
        s.crystals.splice(i, 1);
      }
    }
    // zone clear: queue empty & no enemies
    if (!s.spawnQ.length && !s.enemies.length) {
      s.portal.active = true;
      if (p.alive && Math.hypot(p.x - s.portal.x, p.y - s.portal.y) < 40) {
        s.score += 300;
        s.phase = 'zoneclear'; s.overT = 0;
        toast(s, 'ZONE CLEARED!');
      }
    }
  }
  return { create, start, step, cast, DATA: () => DATA };
})();
if (typeof module !== 'undefined') module.exports = SIM;
