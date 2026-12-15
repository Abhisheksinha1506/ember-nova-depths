'use strict';
/* Ember Nova Depths renderer: three themed arenas (forest, ash halls, ember
   throne), a sword-and-spell hero and four kinds of foe. Reads the
   simulation state and draws it; it never changes the rules. */
const RENDER = (() => {
  const VW = 960, VH = 640;               // canvas size game.js starts with
  const WW = DATA.world.w, WH = DATA.world.h;
  const OY = 86;                          // world (0,0) sits at stage (0,OY)
  const SW = WW, SH = WH + OY + 96;       // stage size
  const { TAU, rnd } = FX;
  const INK = '#120b16';
  const SERIF = "Palatino,'Palatino Linotype','Book Antiqua',Georgia,serif";
  const FONT = "'Trebuchet MS','Segoe UI',sans-serif";
  const THEME = [
    { ground: ['#46633a', '#324a29'], accent: '#9ccc65', light: 'rgba(190,255,150,.8)', mote: '#d8ff9a' },
    { ground: ['#4a4454', '#36313e'], accent: '#ffb74d', light: 'rgba(255,190,110,.8)', mote: '#c9c2cf' },
    { ground: ['#3a1a18', '#1f0d0e'], accent: '#ff7043', light: 'rgba(255,120,60,.9)', mote: '#ffab40' },
  ];
  const look = { phase: '', zone: -1, cds: {}, hp: 0, score: 0, motes: [] };

  // ---------- arenas (cached per zone and window size) ----------
  function paintArena(g, z, v) {
    const th = THEME[z];
    g.fillStyle = '#07040a'; g.fillRect(v.x, v.y, v.w, v.h);
    g.save(); g.translate(0, OY);
    g.fillStyle = FX.fade(g, 0, 0, 0, WH, th.ground); g.fillRect(0, 0, WW, WH);
    if (z === 0) {
      for (let i = 0; i < 2600; i++) { g.fillStyle = rnd(i) < 0.5 ? 'rgba(10,25,5,.35)' : 'rgba(170,220,120,.1)'; g.fillRect(rnd(i + 1) * WW, rnd(i + 2) * WH, 2, 5); }
      for (let i = 0; i < 26; i++) { const x = rnd(i + 30) * WW, y = rnd(i + 60) * WH; g.fillStyle = 'rgba(90,130,60,.3)'; FX.disc(g, x, y, 30 + rnd(i) * 40, 18 + rnd(i + 5) * 20); g.fill(); }
      for (let i = 0; i < 18; i++) { const x = rnd(i + 90) * WW, y = rnd(i + 120) * WH; g.fillStyle = '#6d6a60'; FX.disc(g, x, y, 10 + rnd(i) * 8, 7 + rnd(i) * 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; FX.disc(g, x - 3, y - 3, 5, 3); g.fill(); }
      // thorny hedges around the rim
      for (let x = 0; x < WW; x += 34) for (const y of [8, WH - 8]) thorn(g, x + rnd(x) * 10, y, x);
      for (let y = 0; y < WH; y += 34) for (const x of [8, WW - 8]) thorn(g, x, y + rnd(y) * 10, y + 7);
    } else if (z === 1) {
      for (let y = 0; y < WH; y += 60) for (let x = (y / 60 % 2) * 40; x < WW; x += 80) {
        const n = x * 3 + y * 7;
        g.fillStyle = `rgba(255,255,255,${0.02 + rnd(n) * 0.04})`; g.fillRect(x + 2, y + 2, 76, 56);
        g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, 78, 58);
        if (rnd(n + 1) < 0.15) { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 10, y + 10); g.lineTo(x + 30, y + 28); g.lineTo(x + 26, y + 46); g.stroke(); }
      }
      g.fillStyle = '#4a1f2a'; g.fillRect(WW / 2 - 70, 0, 140, WH);
      g.fillStyle = 'rgba(255,200,120,.12)'; g.fillRect(WW / 2 - 62, 0, 4, WH); g.fillRect(WW / 2 + 58, 0, 4, WH);
      for (const [x, y] of pillars()) pillar(g, x, y);
    } else {
      for (let i = 0; i < 1800; i++) { g.fillStyle = rnd(i) < 0.6 ? 'rgba(0,0,0,.35)' : 'rgba(120,60,50,.15)'; g.fillRect(rnd(i + 1) * WW, rnd(i + 2) * WH, 3, 3); }
      // throne dais behind the portal
      g.fillStyle = '#1b0c0e'; FX.box(g, WW / 2 - 220, -10, 440, 150, 20); g.fill();
      g.fillStyle = '#2c1215'; FX.box(g, WW / 2 - 170, -10, 340, 110, 16); g.fill();
      g.fillStyle = '#3e1a1d'; FX.poly(g, [WW / 2 - 60, 0, WW / 2 - 70, -10, WW / 2 + 70, -10, WW / 2 + 60, 0]); g.fill();
    }
    g.restore();
  }
  function cracks(ctx, t) {
    // glowing lava seams in the ember throne floor
    ctx.save(); ctx.translate(0, OY); ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.55 + Math.sin(t * 1.6) * 0.2;
    for (let i = 0; i < 22; i++) {
      let x = rnd(i + 300) * WW, y = 160 + rnd(i + 330) * (WH - 180);
      ctx.strokeStyle = `rgba(255,${90 + (i % 3) * 30},30,${pulse * (0.4 + rnd(i) * 0.4)})`; ctx.lineWidth = 2 + rnd(i + 7) * 3;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rnd(i * 9 + k) - 0.5) * 90; y += (rnd(i * 7 + k + 3) - 0.3) * 50; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.restore();
  }
  function thorn(g, x, y, n) {
    g.fillStyle = '#1b2a14'; FX.disc(g, x, y, 22, 18); g.fill();
    g.fillStyle = '#2f4a22'; FX.disc(g, x - 4, y - 4, 15, 12); g.fill();
    g.strokeStyle = '#4a3324'; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { const a = rnd(n + k) * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 24, y + Math.sin(a) * 20); g.stroke(); }
    if (rnd(n + 9) < 0.3) { g.fillStyle = '#c2185b'; FX.disc(g, x + 6, y - 5, 3); g.fill(); }
  }
  function pillars() { const out = []; for (const x of [180, WW - 180]) for (let y = 170; y < WH; y += 260) out.push([x, y]); return out; }
  function pillar(g, x, y) {
    g.fillStyle = 'rgba(0,0,0,.4)'; FX.disc(g, x + 10, y + 26, 42, 18); g.fill();
    g.fillStyle = '#4b4554'; FX.box(g, x - 34, y - 34, 68, 68, 8); g.fill();
    g.fillStyle = '#5d5668'; FX.disc(g, x, y, 26); g.fill();
    g.fillStyle = '#6f6880'; FX.disc(g, x - 5, y - 5, 18); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; FX.disc(g, x, y, 26); g.stroke();
  }
  function arena(ctx, z, v, t) {
    const c = FX.layer('arena' + z, v.w, v.h, g => { g.translate(-v.x, -v.y); paintArena(g, z, v); });
    ctx.drawImage(c, v.x, v.y, v.w, v.h);
    if (z === 1) for (const [x, y] of pillars()) brazier(ctx, x, OY + y - 46, t + x);
    if (z === 2) { cracks(ctx, t); throne(ctx, t); }
    if (z === 0) for (let i = 0; i < 14; i++) {
      const x = (rnd(i) * WW + Math.sin(t * 0.4 + i) * 60), y = OY + rnd(i + 3) * WH + Math.cos(t * 0.5 + i * 2) * 40;
      FX.glow(ctx, x, y, 14, 'rgba(220,255,140,.9)', 0.35 + Math.sin(t * 3 + i) * 0.25);
    }
  }
  function brazier(ctx, x, y, t) {
    ctx.fillStyle = '#2a2430'; FX.poly(ctx, [x - 14, y, x + 14, y, x + 9, y + 12, x - 9, y + 12]); ctx.fill();
    flame(ctx, x, y + 1, 12, t);
    FX.glow(ctx, x, y, 120, 'rgba(255,170,80,.8)', 0.3 + Math.sin(t * 9) * 0.05);
  }
  function flame(ctx, x, y, h, t) {
    const f = Math.sin(t * 12) * 0.15;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.moveTo(x - h * 0.6, y); ctx.quadraticCurveTo(x - h * 0.7, y - h * 0.9, x + f * h, y - h * (1.6 + f)); ctx.quadraticCurveTo(x + h * 0.7, y - h * 0.9, x + h * 0.6, y); ctx.fill();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath(); ctx.moveTo(x - h * 0.3, y); ctx.quadraticCurveTo(x - h * 0.3, y - h * 0.6, x + f * h * 0.5, y - h); ctx.quadraticCurveTo(x + h * 0.3, y - h * 0.6, x + h * 0.3, y); ctx.fill();
  }
  function throne(ctx, t) {
    const x = WW / 2, y = OY + 24;
    ctx.fillStyle = '#120708'; FX.poly(ctx, [x - 54, y + 50, x - 46, y - 40, x - 30, y - 70, x, y - 52, x + 30, y - 70, x + 46, y - 40, x + 54, y + 50]); ctx.fill();
    ctx.strokeStyle = '#ff7043'; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + Math.sin(t * 2) * 0.2; ctx.stroke(); ctx.globalAlpha = 1;
    for (const s of [-1, 1]) { flame(ctx, x + s * 120, y + 30, 22, t + s); FX.glow(ctx, x + s * 120, y + 10, 140, 'rgba(255,120,40,.9)', 0.35); }
  }

  // ---------- characters ----------
  function hero(ctx, p, t) {
    const x = p.x, y = OY + p.y, fx = Math.cos(p.face), fy = Math.sin(p.face), dir = fx < -0.2 ? -1 : 1;
    const step = p.moving ? Math.sin(t * 14) : 0, bob = Math.abs(step) * 2;
    const swing = p.atkCd > DATA.player.swordCd - 0.2 ? 1 - (p.atkCd - (DATA.player.swordCd - 0.2)) / 0.2 : -1;
    FX.shadow(ctx, x, y + 14, 16, 6, 0.45);
    FX.glow(ctx, x, y, 110, THEME[look.zone >= 0 ? look.zone : 0].light, 0.18);
    if (p.hurtT > 0 && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.save(); ctx.translate(x, y - bob); ctx.scale(1.3, 1.3);
    // slash arc
    if (swing >= 0) {
      ctx.save(); ctx.rotate(p.face);
      ctx.globalCompositeOperation = 'lighter';
      const a0 = -1.2 + swing * 2.2;
      ctx.strokeStyle = `rgba(255,245,180,${0.9 * (1 - swing * 0.5)})`; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(0, 0, DATA.player.swordRange - 4, -1.25, a0); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, DATA.player.swordRange - 4, a0 - 0.5, a0); ctx.stroke();
      ctx.restore();
    }
    ctx.scale(dir, 1);
    // cape
    ctx.beginPath(); ctx.moveTo(-8, -14); ctx.quadraticCurveTo(-16 - step * 2, 4, -12, 14); ctx.lineTo(6, 12); ctx.lineTo(6, -12); ctx.closePath();
    FX.ink(ctx, '#6a1b2a', 1.8, INK);
    // legs
    for (const s of [-1, 1]) { FX.box(ctx, -5 + s * 4 + step * s * 3, 6, 6, 11, 2); FX.ink(ctx, '#3b2f45', 1.5, INK); }
    // body
    FX.box(ctx, -10, -14, 20, 24, 7); FX.ink(ctx, FX.fade(ctx, -10, 0, 10, 0, ['#5c6bc0', '#8c9eff']), 1.8, INK);
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(-10, 0, 20, 3);
    // head with hood
    FX.disc(ctx, 0, -22, 10); FX.ink(ctx, '#f2c9a0', 1.8, INK);
    ctx.fillStyle = '#3949ab'; ctx.beginPath(); ctx.arc(0, -23, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(-11, -18); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = INK; FX.disc(ctx, 4, -21, 1.6); ctx.fill();
    // sword in the leading hand
    ctx.save(); ctx.translate(9, -4); ctx.rotate(swing >= 0 ? -1 + swing * 2 : 0.5 + step * 0.1);
    ctx.fillStyle = '#e8eef5'; FX.poly(ctx, [0, -2, 26, -2, 31, 0, 26, 2, 0, 2]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#c9a23a'; ctx.fillRect(-2, -5, 3, 10);
    ctx.restore();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function foe(ctx, e, t, i) {
    const x = e.x, y = OY + e.y, hit = e.hitT > 0, w = Math.sin(t * 5 + e.wob);
    FX.shadow(ctx, x, y + e.r * 0.8, e.r * 1.1, e.r * 0.4, 0.45);
    ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3);
    if (e.type === 'slime') {
      ctx.scale(1 + w * 0.1, 1 - w * 0.1);
      ctx.beginPath(); ctx.moveTo(-14, 10); ctx.quadraticCurveTo(-16, -14, 0, -14); ctx.quadraticCurveTo(16, -14, 14, 10); ctx.quadraticCurveTo(0, 14, -14, 10);
      FX.ink(ctx, hit ? '#ffffff' : FX.fade(ctx, 0, -14, 0, 12, ['#b9f27a', '#5fbf3a', '#2f7d22']), 2, INK);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; FX.disc(ctx, -6, -8, 4, 2.5); ctx.fill();
      ctx.fillStyle = INK; FX.disc(ctx, -4, -2, 2.2); ctx.fill(); FX.disc(ctx, 5, -2, 2.2); ctx.fill();
    } else if (e.type === 'cultist') {
      ctx.beginPath(); ctx.moveTo(-13, 14); ctx.quadraticCurveTo(-12, -10, 0, -22); ctx.quadraticCurveTo(12, -10, 13, 14); ctx.closePath();
      FX.ink(ctx, hit ? '#ffffff' : FX.fade(ctx, 0, -22, 0, 14, ['#6a1b9a', '#2e0c45']), 2, INK);
      ctx.fillStyle = '#0d0612'; FX.disc(ctx, 0, -10, 7, 6); ctx.fill();
      FX.glow(ctx, -3, -10, 8, '#ff40ff', 0.9); FX.glow(ctx, 3, -10, 8, '#ff40ff', 0.9);
      const orb = 0.6 + Math.sin(t * 6 + i) * 0.4;
      FX.glow(ctx, 14, -2, 18, '#e040fb', orb * 0.8); ctx.fillStyle = '#f3b0ff'; FX.disc(ctx, 14, -2, 3.5); ctx.fill();
    } else if (e.type === 'golem') {
      const s = 1 + w * 0.03;
      ctx.scale(s, s);
      for (const sx of [-1, 1]) { FX.box(ctx, sx * 22 - 8, -8 + w * sx * 2, 16, 22, 6); FX.ink(ctx, hit ? '#fff' : '#6d6873', 2, INK); }
      FX.box(ctx, -18, -22, 36, 38, 10); FX.ink(ctx, hit ? '#ffffff' : FX.fade(ctx, -18, -22, 18, 16, ['#9a94a0', '#5e5866']), 2.2, INK);
      ctx.strokeStyle = 'rgba(255,150,60,.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(-2, -4); ctx.lineTo(-8, 8); ctx.moveTo(8, -18); ctx.lineTo(4, -6); ctx.lineTo(12, 4); ctx.stroke();
      FX.box(ctx, -10, -34, 20, 16, 5); FX.ink(ctx, hit ? '#fff' : '#807a88', 2, INK);
      FX.glow(ctx, 0, -27, 14, '#ffa040', 0.9); ctx.fillStyle = '#ffd180'; ctx.fillRect(-6, -28, 12, 3);
    } else {
      const r = e.r;
      FX.glow(ctx, 0, 0, r * 4, 'rgba(255,90,30,.9)', 0.35 + w * 0.08);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.5, -r * 0.5); ctx.quadraticCurveTo(s * r * 1.9, -r * 0.4 + w * 4, s * r * 2.1, r * 0.6); ctx.quadraticCurveTo(s * r * 1.2, 0, s * r * 0.6, r * 0.3); FX.ink(ctx, hit ? '#fff' : '#4a0f12', 2, INK); }
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.05, 0, 0, TAU); FX.ink(ctx, hit ? '#ffffff' : FX.fade(ctx, 0, -r, 0, r, ['#b3261e', '#5a0c10']), 2.5, INK);
      ctx.strokeStyle = 'rgba(255,160,60,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.1); ctx.lineTo(0, r * 0.5); ctx.lineTo(r * 0.5, r * 0.1); ctx.stroke();
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.4, -r * 0.7); ctx.quadraticCurveTo(s * r * 0.9, -r * 1.4, s * r * 0.5, -r * 1.7); ctx.lineTo(s * r * 0.2, -r * 0.85); FX.ink(ctx, '#f5e6c8', 2, INK); }
      ctx.fillStyle = '#ffca28'; FX.poly(ctx, [-r * 0.45, -r * 0.8, -r * 0.3, -r * 1.15, -r * 0.1, -r * 0.9, 0, -r * 1.25, r * 0.1, -r * 0.9, r * 0.3, -r * 1.15, r * 0.45, -r * 0.8]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      for (const s of [-1, 1]) { FX.glow(ctx, s * r * 0.35, -r * 0.3, 14, '#ffeb3b', 1); ctx.fillStyle = '#fff59d'; FX.disc(ctx, s * r * 0.35, -r * 0.3, 3.5); ctx.fill(); }
    }
    ctx.restore();
    if (e.hp < e.maxHp && !e.boss) FX.bar(ctx, x - 18, y - e.r - 24, 36, 7, e.hp / e.maxHp, ['#ff8a80', '#c62828']);
  }
  function bolt(ctx, b, t, enemy) {
    const x = b.x, y = OY + b.y, col = enemy ? '#ff3d3d' : '#d65bff';
    const sp = Math.hypot(b.vx, b.vy) || 1;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = enemy ? 'rgba(255,60,60,.45)' : 'rgba(214,91,255,.5)'; ctx.lineWidth = enemy ? 6 : 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - b.vx / sp * 30, y - b.vy / sp * 30); ctx.stroke();
    ctx.restore();
    FX.glow(ctx, x, y, enemy ? 22 : 30, col, 0.9);
    ctx.fillStyle = '#fff'; FX.disc(ctx, x, y, enemy ? 3.5 : 5); ctx.fill();
    if (!enemy && !FX.view.calm && Math.random() < 0.5) FX.emit({ x, y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, life: 0.35, size: 3, color: '#e9a6ff', kind: 'dot' });
  }
  function crystal(ctx, c, t, i) {
    const x = c.x, y = OY + c.y + Math.sin(t * 2 + i) * 3, gem = c.gem;
    const col = gem ? ['#f3c6ff', '#ba68c8', '#6a1b9a'] : ['#d6ffd8', '#66bb6a', '#1b5e20'];
    FX.shadow(ctx, x, OY + c.y + 14, 12, 4, 0.35);
    FX.glow(ctx, x, y, 34, gem ? 'rgba(220,120,255,.9)' : 'rgba(120,255,150,.9)', 0.4 + Math.sin(t * 4 + i) * 0.1);
    const shard = (dx, h, w) => { FX.poly(ctx, [x + dx, y - h, x + dx + w, y - h * 0.4, x + dx + w * 0.6, y + 8, x + dx - w * 0.6, y + 8, x + dx - w, y - h * 0.4]); FX.ink(ctx, FX.fade(ctx, x + dx - w, y - h, x + dx + w, y + 8, col), 1.5, INK); };
    if (!gem) { shard(-8, 14, 5); shard(8, 12, 5); }
    shard(0, 22, 7);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - 2, y - 16, 2, 10);
  }
  function portal(ctx, p, t) {
    const x = p.x, y = OY + p.y;
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.ellipse(0, 0, 46, 30, 0, 0, TAU); FX.ink(ctx, '#2a2430', 4, '#5d5668');
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.fillStyle = p.active ? '#ffcc80' : '#5d5668'; FX.disc(ctx, Math.cos(a) * 46, Math.sin(a) * 30, 3); ctx.fill(); }
    if (p.active) {
      FX.glow(ctx, 0, 0, 130, 'rgba(120,200,255,.9)', 0.55);
      ctx.save(); ctx.scale(1, 0.65);
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = ['rgba(150,220,255,.9)', 'rgba(255,190,110,.8)', 'rgba(255,255,255,.8)'][k]; ctx.lineWidth = 4 - k;
        ctx.beginPath(); ctx.arc(0, 0, 36 - k * 10, t * (2 + k) + k, t * (2 + k) + k + 4.2); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- events seen from state changes ----------
  function watch(s) {
    const p = s.p, v = FX.view;
    if (look.phase !== s.phase) { if (s.phase === 'play' && look.phase === 'title') { FX.clear(); look.cds = {}; } look.phase = s.phase; }
    if (s.zone !== look.zone) { look.zone = s.zone; look.banner = 2.4; }
    const cds = p.spellCds;
    if ((cds.nova || 0) > (look.cds.nova || 0) + 1) {
      FX.emit({ x: p.x, y: OY + p.y, life: 0.5, size: 20, grow: (DATA.spells.nova.radius - 20) / 0.5 * 1.3, color: '#ffb74d', kind: 'ring', width: 14 });
      FX.emit({ x: p.x, y: OY + p.y, life: 0.35, size: 10, grow: 300, color: '#ff7043', kind: 'ring', width: 8 });
      FX.burst(40, 360, { x: p.x, y: OY + p.y, life: 0.55, size: 4, color: '#ffab40', kind: 'spark' });
    }
    if ((cds.heal || 0) > (look.cds.heal || 0) + 1) {
      for (let i = 0; i < (v.calm ? 6 : 18); i++) FX.emit({ x: p.x + (Math.random() - 0.5) * 40, y: OY + p.y + 10, vx: 0, vy: -60 - Math.random() * 60, life: 1, size: 3, color: '#b9f6ca', kind: 'dot' });
      FX.emit({ x: p.x, y: OY + p.y - 30, vy: -40, life: 1, size: 22, color: '#b9f6ca', kind: 'text', str: `+${DATA.spells.heal.amt}` });
    }
    look.cds = Object.assign({}, cds);
    if (s.score > look.score && s.phase === 'play') {
      const gain = s.score - look.score;
      if (gain >= 50 && gain !== 300) FX.emit({ x: p.x, y: OY + p.y - 40, vy: -50, life: 0.9, size: 20, color: '#ffe082', kind: 'text', str: `+${gain}` });
    }
    look.score = s.score;
    look.banner = Math.max(0, (look.banner || 0) - v.dt);
    // drifting motes for each zone
    if (!v.calm && Math.random() < 0.5) {
      const z = s.zone, th = THEME[z];
      FX.emit({ x: Math.random() * WW, y: OY + (z === 2 ? WH : Math.random() * WH), vx: (Math.random() - 0.5) * 20, vy: z === 2 ? -40 - Math.random() * 40 : z === 1 ? 14 : -8, life: 3, size: 2, color: th.mote, kind: 'dot' });
    }
  }

  // ---------- HUD ----------
  function spellIcon(ctx, key, x, y) {
    ctx.save(); ctx.translate(x, y);
    if (key === 'bolt') { FX.glow(ctx, 0, 0, 22, '#d65bff', 0.9); ctx.fillStyle = '#fff'; FX.poly(ctx, [-4, -12, 6, -2, 0, -1, 5, 12, -6, 1, 0, 0]); ctx.fill(); }
    else if (key === 'nova') { ctx.strokeStyle = '#ffb74d'; ctx.lineWidth = 3; FX.disc(ctx, 0, 0, 11); ctx.stroke(); FX.glow(ctx, 0, 0, 18, '#ff7043', 0.9); ctx.fillStyle = '#ffe0b2'; FX.disc(ctx, 0, 0, 4); ctx.fill(); }
    else if (key === 'heal') { ctx.fillStyle = '#69f0ae'; ctx.fillRect(-3.5, -11, 7, 22); ctx.fillRect(-11, -3.5, 22, 7); FX.glow(ctx, 0, 0, 18, '#66bb6a', 0.6); }
    else { ctx.rotate(-0.8); ctx.fillStyle = '#e8eef5'; FX.poly(ctx, [-12, -2, 10, -2, 14, 0, 10, 2, -12, 2]); ctx.fill(); ctx.fillStyle = '#c9a23a'; ctx.fillRect(-13, -5, 3, 10); }
    ctx.restore();
  }
  function hud(ctx, s) {
    const v = FX.view, p = s.p, top = v.y + 12, zn = DATA.zones[s.zone];
    FX.box(ctx, 16, Math.max(top, 8), SW - 32, 70, 16); FX.ink(ctx, 'rgba(16,10,22,.9)', 2, 'rgba(255,190,120,.3)');
    const ty = Math.max(top, 8);
    FX.text(ctx, zn.name, 40, ty + 28, { size: 30, align: 'left', font: SERIF, color: '#ffe0b2' });
    FX.text(ctx, `Zone ${s.zone + 1} of ${DATA.zones.length}`, 40, ty + 56, { size: 17, align: 'left', color: '#c8a98a', weight: 600 });
    FX.text(ctx, 'HP', 420, ty + 23, { size: 16, align: 'right', color: '#ff9e9e' });
    FX.bar(ctx, 430, ty + 12, 300, 22, p.hp / p.maxHp, ['#ff8a80', '#c62828']);
    FX.text(ctx, `${Math.ceil(p.hp)}`, 580, ty + 24, { size: 14, color: '#fff' });
    FX.text(ctx, 'MP', 420, ty + 51, { size: 16, align: 'right', color: '#b3c7ff' });
    FX.bar(ctx, 430, ty + 40, 300, 22, p.mp / p.maxMp, ['#9fb6ff', '#3949ab']);
    FX.text(ctx, `${Math.floor(p.mp)}`, 580, ty + 52, { size: 14, color: '#fff' });
    FX.text(ctx, `${s.score}`, SW - 40, ty + 30, { size: 34, align: 'right', weight: 900, color: '#ffd54f', line: INK, width: 5 });
    FX.text(ctx, `${s.kills} defeated`, SW - 40, ty + 58, { size: 16, align: 'right', color: '#c8a98a' });
    const left = s.spawnQ.length + s.enemies.length;
    FX.text(ctx, left ? `${left} foes remain` : 'Portal open: go north', SW / 2 + 230, ty + 36, { size: 20, color: left ? '#ffccbc' : '#80d8ff', weight: 800 });
    // action bar
    const by = Math.min(v.y + v.h - 50, OY + WH + 50);
    const slots = [['J', 'sword', 'Sword', 0, p.atkCd / DATA.player.swordCd], ['1', 'bolt'], ['2', 'nova'], ['3', 'heal']];
    slots.forEach((sl, i) => {
      const x = SW / 2 - 330 + i * 165, key = sl[1], sp = DATA.spells[key];
      const cd = sp ? Math.max(0, (p.spellCds[key] || 0) / sp.cd) : Math.max(0, sl[4]);
      const poor = sp && p.mp < sp.cost;
      FX.box(ctx, x, by - 34, 150, 68, 14); FX.ink(ctx, 'rgba(16,10,22,.9)', 2, poor ? 'rgba(255,80,80,.5)' : 'rgba(255,190,120,.35)');
      spellIcon(ctx, key, x + 34, by);
      if (cd > 0) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.moveTo(x + 34, by); ctx.arc(x + 34, by, 24, -Math.PI / 2, -Math.PI / 2 + TAU * cd); ctx.fill(); }
      FX.box(ctx, x + 6, by - 30, 22, 22, 5); FX.ink(ctx, '#f6efe8', 1.5, INK); FX.text(ctx, sl[0], x + 17, by - 19, { size: 15, color: INK });
      FX.text(ctx, sp ? sp.name : 'Sword', x + 64, by - 8, { size: 17, align: 'left', color: poor ? '#ff9e9e' : '#ffe0b2', fit: 82 });
      FX.text(ctx, sp ? `${sp.cost} MP` : 'melee', x + 64, by + 16, { size: 14, align: 'left', color: '#b3c7ff' });
    });
  }
  function bossBar(ctx, s) {
    const b = s.enemies.find(e => e.boss);
    if (!b) return;
    const y = OY + 40;
    FX.text(ctx, 'THE EMBER KING', SW / 2, y, { size: 24, font: SERIF, weight: 700, color: '#ffccbc', line: INK, width: 5 });
    FX.bar(ctx, SW / 2 - 300, y + 16, 600, 20, b.hp / b.maxHp, ['#ff8a65', '#b71c1c']);
  }
  function banner(ctx, s) {
    const v = FX.view;
    if (s.msgT > 0 && s.phase === 'play' && look.banner <= 0) {
      ctx.globalAlpha = Math.min(1, s.msgT * 2.5);
      FX.text(ctx, s.msg, SW / 2, OY + WH - 70, { size: 34, weight: 900, color: '#ffe082', line: INK, width: 7 });
      ctx.globalAlpha = 1;
    }
    if (look.banner > 0) {
      const a = Math.min(1, look.banner * 1.5), zn = DATA.zones[s.zone];
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(8,4,12,.65)'; ctx.fillRect(v.x, OY + WH / 2 - 80, v.w, 160);
      FX.text(ctx, `ZONE ${s.zone + 1}`, SW / 2, OY + WH / 2 - 36, { size: 24, color: '#c8a98a', weight: 800 });
      FX.text(ctx, zn.name, SW / 2, OY + WH / 2 + 18, { size: 76, font: SERIF, weight: 700, color: THEME[s.zone].accent, line: INK, width: 9 });
      ctx.globalAlpha = 1;
    }
  }

  // ---------- title and end screens ----------
  function drawTitle(ctx) {
    const v = FX.begin(ctx, 1400, 900), t = v.t;
    ctx.fillStyle = FX.fade(ctx, 0, v.y, 0, v.y + v.h, ['#05030a', '#1a0a14', '#3a1208']); ctx.fillRect(v.x, v.y, v.w, v.h);
    // cavern walls
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#0b0609';
      ctx.beginPath(); const x0 = side < 0 ? v.x : v.x + v.w; ctx.moveTo(x0, v.y);
      for (let y = v.y; y <= v.y + v.h + 40; y += 40) ctx.lineTo(700 + side * (440 + Math.sin(y * 0.02) * 60 + rnd(Math.floor(y)) * 40), y);
      ctx.lineTo(x0, v.y + v.h); ctx.fill();
    }
    FX.glow(ctx, 700, 900, 600, 'rgba(255,110,40,.9)', 0.55 + Math.sin(t * 1.3) * 0.08);
    if (!v.calm && Math.random() < 0.7) FX.emit({ x: 400 + Math.random() * 600, y: 920, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 80, life: 5, size: 2.5, color: '#ffab40', kind: 'dot' });
    FX.particles(ctx);
    // the hero silhouette on a ledge
    ctx.fillStyle = '#0b0609'; FX.poly(ctx, [520, 960, 560, 830, 840, 815, 880, 960]); ctx.fill();
    hero(ctx, { x: 700, y: 812 - OY - 12, face: -Math.PI / 2, moving: false, atkCd: 0, hurtT: 0 }, t);
    FX.text(ctx, 'EMBER NOVA', 700, 170, { size: 120, font: SERIF, weight: 700, color: FX.fade(ctx, 0, 110, 0, 220, ['#fff3c4', '#ffb74d', '#e64a19']), line: INK, width: 12 });
    FX.text(ctx, 'DEPTHS', 700, 270, { size: 76, font: SERIF, weight: 700, color: '#ffccbc', line: INK, width: 9 });
    FX.text(ctx, 'Bring light to the depths', 700, 330, { size: 30, font: SERIF, color: '#ffe0b2' });
    FX.box(ctx, 380, 372, 640, 270, 22); FX.ink(ctx, 'rgba(16,8,16,.86)', 2, 'rgba(255,170,100,.4)');
    FX.text(ctx, 'Clear each zone, then step into the portal.', 700, 410, { size: 23, color: '#ffffff' });
    FX.text(ctx, 'Survive all three zones.', 700, 442, { size: 23, color: '#ffffff' });
    const rows = [['WASD', 'move and aim'], ['J', 'sword'], ['1 2 3', 'Ember Bolt, Ember Nova, Mend']];
    rows.forEach(([k, w], i) => {
      const y = 494 + i * 44;
      ctx.font = `700 19px ${FONT}`; const kw = ctx.measureText(k).width + 22;
      FX.box(ctx, 560 - kw, y - 17, kw, 34, 8); FX.ink(ctx, '#f6efe8', 1.5, INK);
      FX.text(ctx, k, 560 - kw / 2, y, { size: 19, color: INK });
      FX.text(ctx, w, 576, y + 1, { size: 21, align: 'left', color: '#ffe0b2' });
    });
    ctx.globalAlpha = v.calm ? 1 : 0.7 + Math.sin(t * 3) * 0.3;
    FX.text(ctx, 'Press Enter to descend', 700, 690, { size: 40, font: SERIF, weight: 700, color: '#ffd54f', line: INK, width: 7 });
    ctx.globalAlpha = 1;
    FX.vignette(ctx, 0.6);
  }
  function drawEnd(ctx, s) {
    const v = FX.view, win = s.phase === 'win', cx = SW / 2, cy = OY + WH / 2;
    ctx.fillStyle = win ? 'rgba(20,10,0,.6)' : 'rgba(25,0,0,.7)'; ctx.fillRect(v.x, v.y, v.w, v.h);
    if (win) FX.glow(ctx, cx, cy, 500, 'rgba(255,200,120,.8)', 0.3);
    FX.box(ctx, cx - 380, cy - 160, 760, 320, 26); FX.ink(ctx, 'rgba(16,8,16,.94)', 3, win ? '#ffd54f' : '#e57373');
    FX.text(ctx, win ? 'KINGDOM SAVED!' : 'YOU HAVE FALLEN', cx, cy - 72, { size: 70, font: SERIF, weight: 700, color: win ? '#ffd54f' : '#ff8a80', line: INK, width: 9, fit: 700 });
    FX.text(ctx, `Score ${s.score}`, cx, cy + 4, { size: 42, weight: 900, color: '#ffffff' });
    FX.text(ctx, `${s.kills} foes defeated · reached zone ${s.zone + 1}`, cx, cy + 52, { size: 24, color: '#ffccbc' });
    FX.text(ctx, 'Press Enter for the title screen', cx, cy + 112, { size: 26, color: '#ffe0b2' });
  }

  // ---------- frame ----------
  function draw(ctx, s) {
    if (s.phase === 'title' || !s.p) { look.phase = s.phase; drawTitle(ctx); return; }
    const v = FX.begin(ctx, SW, SH), t = v.t, p = s.p;
    watch(s);
    ctx.fillStyle = '#07040a'; ctx.fillRect(v.x, v.y, v.w, v.h);
    ctx.save();
    if (s.shake > 0 && !v.calm) ctx.translate((Math.random() - 0.5) * s.shake * 26, (Math.random() - 0.5) * s.shake * 26);
    arena(ctx, s.zone, v, t);
    if (s.portal) portal(ctx, s.portal, t);
    s.crystals.forEach((c, i) => { if (!c.taken) crystal(ctx, c, t, i); });
    const actors = s.enemies.map((e, i) => ({ y: e.y, draw: () => foe(ctx, e, t, i) }));
    if (p.alive || s.phase !== 'over') actors.push({ y: p.y, draw: () => hero(ctx, p, t) });
    actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
    for (const b of s.projs) bolt(ctx, b, t, false);
    for (const b of s.eprojs) bolt(ctx, b, t, true);
    for (const pt of s.parts) { ctx.globalAlpha = Math.min(1, pt.t * 2.5); FX.glow(ctx, pt.x, OY + pt.y, pt.r * 3, pt.color, 0.6); ctx.fillStyle = pt.color; FX.disc(ctx, pt.x, OY + pt.y, pt.r); ctx.fill(); }
    ctx.globalAlpha = 1;
    FX.particles(ctx);
    ctx.restore();
    FX.vignette(ctx, 0.55);
    if (p.hurtT > 0.6) { ctx.fillStyle = `rgba(200,0,0,${(p.hurtT - 0.6) * 1.2})`; ctx.fillRect(v.x, v.y, v.w, v.h); }
    bossBar(ctx, s);
    hud(ctx, s);
    banner(ctx, s);
    if (s.phase === 'zoneclear') {
      const a = Math.min(1, s.overT * 2);
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(8,4,12,.6)'; ctx.fillRect(v.x, v.y, v.w, v.h);
      FX.text(ctx, 'ZONE CLEAR!', SW / 2, OY + WH / 2 - 10, { size: 84, font: SERIF, weight: 700, color: '#ffd54f', line: INK, width: 9 });
      FX.text(ctx, '+300', SW / 2, OY + WH / 2 + 56, { size: 34, weight: 900, color: '#ffe082' });
      ctx.globalAlpha = 1;
    }
    if (s.phase === 'over' || s.phase === 'win') drawEnd(ctx, s);
  }
  return { draw, VW, VH };
})();
