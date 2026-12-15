'use strict';
// Ember Nova Depths — canvas renderer.
// Top-down action RPG: zone-themed arenas (Thornwilds jungle, Ashen Halls
// ruins, Ember Throne), detailed knight/enemies, spells, portal, HUD.
const RENDER = (() => {
  const VW = 960, VH = 640;
  const FX = (typeof window !== 'undefined' ? window.FX : require('./fx.js'));
  let T = 0;

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) * (1 + f)));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) * (1 + f)));
    const b = Math.max(0, Math.min(255, (n & 255) * (1 + f)));
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }

  function draw(ctx, s, dt) {
    T += dt || 1 / 60;
    if (s.phase === 'title') return drawTitle(ctx, s);
    if (s.phase === 'win' || s.phase === 'over' || s.phase === 'zoneclear') return drawEnd(ctx, s);

    const W = DATA.world.w, H = DATA.world.h;
    const sc = Math.min(VW / W, VH / H);
    const ox = (VW - W * sc) / 2, oy = (VH - H * sc) / 2;

    // backdrop
    const bg = ctx.createRadialGradient(VW / 2, VH / 2, 100, VW / 2, VH / 2, VW * 0.7);
    bg.addColorStop(0, '#171130'); bg.addColorStop(1, '#07060d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);

    ctx.save();
    if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake * 20, (Math.random() - 0.5) * s.shake * 20);
    ctx.translate(ox, oy); ctx.scale(sc, sc);

    zoneFloor(ctx, s);
    zoneDecor(ctx, s);

    // portal
    if (s.portal && s.portal.active) {
      const pu = 1 + Math.sin(T * 4) * 0.12;
      FX.glow(ctx, s.portal.x, s.portal.y, 60 * pu, '#ffd54f', 0.55);
      ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(s.portal.x, s.portal.y, 26 * pu, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.portal.x, s.portal.y, 17 * pu, T * 2, T * 2 + 4); ctx.stroke();
      FX.text(ctx, 'PORTAL', s.portal.x, s.portal.y - 40 * pu, 12, '#ffd54f', { bold: true });
    }

    // crystals
    for (const c of s.crystals) {
      const col = c.gem ? '#ba68c8' : '#66bb6a';
      FX.glow(ctx, c.x, c.y, 22, col, 0.45 + 0.15 * Math.sin(T * 3 + c.x));
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.PI / 4 + Math.sin(T * 2 + c.y) * 0.15);
      const g = ctx.createLinearGradient(-8, -8, 8, 8);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.4));
      ctx.fillStyle = g; ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
    }

    // enemies sorted by y for depth
    for (const e of [...s.enemies].sort((a, b) => a.y - b.y)) enemy(ctx, e, s);

    // bolts (player)
    for (const b of s.projs) {
      FX.glow(ctx, b.x, b.y, b.r * 3, b.color, 0.6);
      ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.4, 0, 7); ctx.fill();
    }
    // enemy bolts
    for (const b of s.eprojs) {
      FX.glow(ctx, b.x, b.y, 14, '#ff5252', 0.6);
      ctx.fillStyle = '#ff8a80'; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, 7); ctx.fill();
    }

    // player knight
    drawKnight(ctx, s.p);

    // particles
    for (const pt of s.parts) {
      ctx.globalAlpha = Math.min(1, pt.t * 2);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r || 3, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    hud(ctx, s);
    FX.vignette(ctx, VW, VH, 0.4);
  }

  // ---------- zone floors ----------
  function zoneFloor(ctx, s) {
    const zi = s.zone, W = DATA.world.w, H = DATA.world.h;
    if (zi === 0) { // Thornwilds — mossy jungle floor
      ctx.fillStyle = '#14261a'; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) {
        const x = (i * 197) % W, y = (i * 131) % H;
        ctx.fillStyle = i % 3 ? 'rgba(40,90,50,0.25)' : 'rgba(20,60,30,0.3)';
        ctx.beginPath(); ctx.ellipse(x, y, 14 + (i % 4) * 6, 8 + (i % 3) * 4, (i % 7) * 0.4, 0, 7); ctx.fill();
      }
      // glowing spores
      for (let i = 0; i < 14; i++) {
        const x = (i * 311 + T * 8) % W, y = (i * 173) % H;
        FX.glow(ctx, x, y + Math.sin(T + i) * 8, 5, '#b8ff7a', 0.25 + 0.2 * Math.sin(T * 2 + i));
      }
    } else if (zi === 1) { // Ashen Halls — cracked stone
      ctx.fillStyle = '#1c1a22'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
      for (let i = 0; i < 40; i++) {
        const x = (i * 167) % W, y = (i * 211) % H;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ((i % 5) - 2) * 22, y + ((i % 3) - 1) * 26); ctx.stroke();
      }
      // ash drifts
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = 'rgba(200,200,220,0.10)';
        ctx.beginPath(); ctx.ellipse((i * 251) % W, (i * 149) % H, 20, 8, i, 0, 7); ctx.fill();
      }
    } else { // Ember Throne — obsidian + lava cracks
      ctx.fillStyle = '#160f0c'; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) {
        const x = (i * 211) % W, y = (i * 179) % H;
        const pul = 0.5 + 0.5 * Math.sin(T * 2.5 + i * 1.3);
        ctx.strokeStyle = `rgba(255,${100 + pul * 80 | 0},30,${0.5 + pul * 0.4})`;
        ctx.lineWidth = 2 + pul * 2;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x + 30, y + 12); ctx.lineTo(x + 55, y - 8); ctx.stroke();
        FX.glow(ctx, x + 30, y + 12, 14, '#ff7043', 0.3 * pul);
      }
    }
  }
  function zoneDecor(ctx, s) {
    const zi = s.zone, W = DATA.world.w, H = DATA.world.h;
    if (zi === 0) {
      // jungle pillars/vines
      for (let i = 0; i < 10; i++) {
        const x = 80 + i * 150, y = 80 + (i % 3) * 320;
        ctx.fillStyle = '#0f1f12'; ctx.fillRect(x - 18, y - 60, 36, 120);
        ctx.strokeStyle = '#1e3a22'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.quadraticCurveTo(x + 20, y, x - 10, y + 60); ctx.stroke();
      }
    } else if (zi === 1) {
      // ruined pillars
      for (let i = 0; i < 8; i++) {
        const x = 100 + i * 180, y = 120 + (i % 2) * 300;
        ctx.fillStyle = '#2a2836'; ctx.fillRect(x - 16, y - 70, 32, 140);
        ctx.fillStyle = '#38354a'; ctx.fillRect(x - 20, y - 78, 40, 12);
        ctx.fillStyle = '#1c1a26'; ctx.fillRect(x - 14, y + 40, 28, 8);
      }
    } else {
      // throne dais center
      const cx = W / 2, cy = H / 2;
      ctx.fillStyle = '#241812'; ctx.beginPath(); ctx.arc(cx, cy, 130, 0, 7); ctx.fill();
      ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, 130, 0, 7); ctx.stroke();
      ctx.fillStyle = '#3a2415'; ctx.beginPath(); ctx.arc(cx, cy, 90, 0, 7); ctx.fill();
      FX.glow(ctx, cx, cy, 100, '#ff7043', 0.15 + 0.08 * Math.sin(T * 2));
    }
  }

  // ---------- enemies ----------
  function enemy(ctx, e, s) {
    const flash = e.hitT > 0;
    ctx.save(); ctx.translate(e.x, e.y);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, e.r * 0.75, e.r * 0.95, e.r * 0.35, 0, 0, 7); ctx.fill();

    if (e.type === 'slime' || (!e.boss && e.r <= 12 && !e.ranged && e.hp <= 30)) {
      // slime blob
      const sq = 1 + Math.sin(T * 6 + e.x) * 0.12;
      ctx.fillStyle = flash ? '#fff' : '#5a9a3a';
      ctx.beginPath(); ctx.ellipse(0, -e.r * 0.4, e.r * sq, e.r * 0.8 * (2 - sq), 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath(); ctx.ellipse(-e.r * 0.3, -e.r * 0.6, e.r * 0.3, e.r * 0.2, -0.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#1a3a10';
      ctx.beginPath(); ctx.arc(-e.r * 0.3, -e.r * 0.5, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.3, -e.r * 0.5, 2, 0, 7); ctx.fill();
    } else if (e.type === 'cultist' || e.ranged) {
      // robed cultist
      ctx.fillStyle = flash ? '#fff' : '#4a3060';
      ctx.beginPath(); ctx.moveTo(0, -e.r * 1.8); ctx.quadraticCurveTo(e.r * 1.1, -e.r * 0.5, e.r * 0.9, e.r * 0.8); ctx.lineTo(-e.r * 0.9, e.r * 0.8); ctx.quadraticCurveTo(-e.r * 1.1, -e.r * 0.5, 0, -e.r * 1.8); ctx.fill();
      ctx.fillStyle = '#2a1a40'; ctx.beginPath(); ctx.arc(0, -e.r * 1.3, e.r * 0.55, 0, 7); ctx.fill();
      FX.glow(ctx, -e.r * 0.2, -e.r * 1.35, 5, '#c080ff', 0.8);
      FX.glow(ctx, e.r * 0.2, -e.r * 1.35, 5, '#c080ff', 0.8);
      ctx.fillStyle = '#e0b0ff';
      ctx.beginPath(); ctx.arc(-e.r * 0.2, -e.r * 1.35, 1.8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.2, -e.r * 1.35, 1.8, 0, 7); ctx.fill();
    } else if (e.type === 'golem' || e.r >= 18 && !e.boss) {
      // rock golem
      ctx.fillStyle = flash ? '#fff' : '#5a5a66';
      ctx.beginPath(); ctx.moveTo(-e.r * 0.9, e.r * 0.8); ctx.lineTo(-e.r * 1.1, -e.r * 0.4); ctx.lineTo(-e.r * 0.4, -e.r * 1.1); ctx.lineTo(e.r * 0.4, -e.r * 1.1); ctx.lineTo(e.r * 1.1, -e.r * 0.4); ctx.lineTo(e.r * 0.9, e.r * 0.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a3a46';
      ctx.beginPath(); ctx.arc(-e.r * 0.35, -e.r * 0.2, e.r * 0.22, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.35, -e.r * 0.2, e.r * 0.22, 0, 7); ctx.fill();
      FX.glow(ctx, -e.r * 0.35, -e.r * 0.2, 6, '#ff7043', 0.7);
      FX.glow(ctx, e.r * 0.35, -e.r * 0.2, 6, '#ff7043', 0.7);
      ctx.fillStyle = '#ffab91';
      ctx.beginPath(); ctx.arc(-e.r * 0.35, -e.r * 0.2, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.35, -e.r * 0.2, 2.5, 0, 7); ctx.fill();
    } else {
      // boss demon
      const pulse = 1 + Math.sin(T * 4) * 0.06;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = flash ? '#fff' : '#8a2030';
      ctx.beginPath(); ctx.arc(0, 0, e.r, 0, 7); ctx.fill();
      ctx.fillStyle = '#5a1020';
      ctx.beginPath(); ctx.arc(0, e.r * 0.3, e.r * 0.7, 0, Math.PI); ctx.fill();
      // horns
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.moveTo(-e.r * 0.7, -e.r * 0.6); ctx.lineTo(-e.r * 1.1, -e.r * 1.3); ctx.lineTo(-e.r * 0.3, -e.r * 0.9); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(e.r * 0.7, -e.r * 0.6); ctx.lineTo(e.r * 1.1, -e.r * 1.3); ctx.lineTo(e.r * 0.3, -e.r * 0.9); ctx.closePath(); ctx.fill();
      FX.glow(ctx, -e.r * 0.35, -e.r * 0.2, 8, '#ff3030', 0.9);
      FX.glow(ctx, e.r * 0.35, -e.r * 0.2, 8, '#ff3030', 0.9);
      ctx.fillStyle = '#ffb0a0';
      ctx.beginPath(); ctx.arc(-e.r * 0.35, -e.r * 0.2, 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.35, -e.r * 0.2, 3, 0, 7); ctx.fill();
    }
    // hp bar for tanky foes
    if (e.boss || e.hp < e.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-e.r, -e.r - 12, e.r * 2, 5);
      ctx.fillStyle = '#ef5350'; ctx.fillRect(-e.r, -e.r - 12, e.r * 2 * Math.max(0, e.hp / e.maxHp), 5);
    }
    ctx.restore();
  }

  // ---------- player knight ----------
  function drawKnight(ctx, p) {
    if (!p.alive) { FX.text(ctx, '×', p.x, p.y, 30, '#ef5350', { bold: true }); return; }
    const fa = p.face || 0, r = DATA.player.radius;
    ctx.save(); ctx.translate(p.x, p.y);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(0, r * 0.8, r, r * 0.4, 0, 0, 7); ctx.fill();
    // sword swing arc
    if ((p.atkCd || 0) > DATA.player.swordCd * 0.55) {
      const prog = 1 - (p.atkCd / DATA.player.swordCd);
      ctx.strokeStyle = `rgba(200,220,255,${0.7 * (1 - prog)})`;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 0, DATA.player.swordRange * 0.8, fa - 1.2 + prog * 2, fa - 0.4 + prog * 2); ctx.stroke();
    }
    // cape
    ctx.fillStyle = '#8a1f2d';
    ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.4);
    ctx.quadraticCurveTo(-r * 1.6, r * 0.4, -r * 0.8, r * 1.0);
    ctx.lineTo(r * 0.3, r * 0.8); ctx.lineTo(-r * 0.2, -r * 0.5); ctx.closePath(); ctx.fill();
    // body armor
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.3, 0, 0, r * 1.2);
    g.addColorStop(0, '#9aa8c0'); g.addColorStop(1, '#5a6a84');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2a3448'; ctx.lineWidth = 2; ctx.stroke();
    // helmet visor
    ctx.fillStyle = '#26334a'; ctx.beginPath(); ctx.arc(Math.cos(fa) * r * 0.3, -r * 0.15 + Math.sin(fa) * r * 0.2, r * 0.55, 0, 7); ctx.fill();
    ctx.fillStyle = '#7ec8e3';
    ctx.beginPath(); ctx.arc(Math.cos(fa) * r * 0.55, -r * 0.15 + Math.sin(fa) * r * 0.3, r * 0.18, 0, 7); ctx.fill();
    // sword
    const sa = fa;
    ctx.save(); ctx.rotate(sa);
    ctx.fillStyle = '#d8e0f0'; ctx.fillRect(r * 0.6, -2, r * 1.6, 4);
    ctx.fillStyle = '#8a6a30'; ctx.fillRect(r * 0.5, -4, 4, 8);
    ctx.restore();
    ctx.restore();
  }

  // ---------- HUD ----------
  function hud(ctx, s) {
    const p = s.p;
    FX.panel(ctx, 10, 8, VW - 20, 52, { radius: 10, fill: 'rgba(8,8,16,0.88)', border: 'rgba(171,71,188,0.4)' });
    FX.text(ctx, DATA.zones[s.zone].name.toUpperCase(), 20, 20, 14, '#ce93d8', { align: 'left', bold: true });
    FX.text(ctx, `SCORE ${s.score}   KILLS ${s.kills}`, 20, 40, 12, '#ffd54f', { align: 'left' });
    // zone pips
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < s.zone ? '#ffd54f' : i === s.zone ? '#ce93d8' : 'rgba(255,255,255,0.15)';
      ctx.beginPath(); ctx.arc(VW / 2 - 20 + i * 20, 18, 5, 0, 7); ctx.fill();
    }
    // bars bottom-left
    const bw = 280;
    FX.bar(ctx, 14, VH - 40, bw, 13, p.hp / p.maxHp, { fg: '#ef5350', fg2: '#ff8a80' });
    FX.bar(ctx, 14, VH - 22, bw, 10, p.mp / p.maxMp, { fg: '#42a5f5', fg2: '#7ec8e3' });
    FX.text(ctx, 'HP', 8, VH - 33, 9, '#ef9a9a', { align: 'right' });
    FX.text(ctx, 'MP', 8, VH - 17, 9, '#7ec8e3', { align: 'right' });
    // spell slots
    const names = ['bolt', 'nova', 'heal'];
    names.forEach((k, i) => {
      const sp = DATA.spells[k];
      const cd = p.spellCds[k] || 0;
      const x = 340 + i * 200, y = VH - 52;
      FX.panel(ctx, x, y, 180, 40, { radius: 8, fill: cd > 0 ? 'rgba(10,10,18,0.85)' : 'rgba(30,24,50,0.85)', border: cd > 0 ? 'rgba(255,255,255,0.12)' : sp.color });
      FX.text(ctx, `${i + 1} ${sp.name}`, x + 12, y + 14, 11, cd > 0 ? '#666' : '#fff', { align: 'left', bold: true });
      FX.text(ctx, `${sp.cost} MP${cd > 0 ? '  ·  ' + cd.toFixed(1) + 's' : ''}`, x + 12, y + 29, 9, cd > 0 ? '#888' : sp.color, { align: 'left' });
      if (cd > 0) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, y, 180 * Math.min(1, cd / sp.cd), 40); }
    });
    // controls hint
    FX.text(ctx, 'WASD move · J sword · 1/2/3 spells', VW - 14, VH - 14, 11, '#7a8aa0', { align: 'right' });
    if (s.msgT > 0 && s.msg) {
      FX.text(ctx, s.msg, VW / 2, VH - 76, 19, '#ffd54f', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.85)', alpha: Math.min(1, s.msgT) });
    }
    if (s.phase === 'zoneclear') {
      FX.darkness(ctx, VW, VH, 0.55);
      FX.text(ctx, 'ZONE CLEAR!', VW / 2, VH / 2 - 20, 44, '#ffd54f', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.85)' });
      FX.text(ctx, 'Touch the portal to descend…', VW / 2, VH / 2 + 22, 15, '#cfe0f0');
    }
  }

  // ---------- screens ----------
  function drawTitle(ctx, s) {
    const g = ctx.createRadialGradient(VW / 2, VH * 0.4, 60, VW / 2, VH * 0.45, VW * 0.7);
    g.addColorStop(0, '#2a1040'); g.addColorStop(0.5, '#140a24'); g.addColorStop(1, '#05040a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    // ember particles rising
    for (let i = 0; i < 40; i++) {
      const x = (i * 173 + Math.sin(T + i) * 20 + VW) % VW;
      const y = VH - ((T * (20 + (i % 5) * 12) + i * 97) % VH);
      FX.glow(ctx, x, y, 3 + (i % 3), i % 2 ? '#ff7043' : '#ffd54f', 0.4);
    }
    FX.text(ctx, 'EMBER NOVA DEPTHS', VW / 2, VH * 0.24, 54, '#ce93d8', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.85)', shadow: true });
    FX.text(ctx, 'Bring light to the depths', VW / 2, VH * 0.35, 20, '#9e9e9e', { bold: true });
    FX.text(ctx, 'WASD move · J sword · 1/2/3 = Bolt/Nova/Mend (aim with move keys)', VW / 2, VH * 0.56, 14, '#c8d4e8');
    FX.text(ctx, 'Clear each zone, touch the portal, survive 3 zones', VW / 2, VH * 0.61, 13, '#7a8aa0');
    FX.text(ctx, '— PRESS ENTER —', VW / 2, VH * 0.8, 18, '#ffd54f', { bold: true });
    FX.vignette(ctx, VW, VH, 0.6);
  }

  function drawEnd(ctx, s) {
    ctx.fillStyle = 'rgba(4,3,8,0.85)'; ctx.fillRect(0, 0, VW, VH);
    const win = s.phase === 'win';
    FX.panel(ctx, VW / 2 - 300, VH / 2 - 110, 600, 220, { radius: 18, fill: 'rgba(16,10,26,0.95)', border: win ? '#ffd54f' : '#ef5350' });
    FX.text(ctx, s.phase === 'win' ? 'KINGDOM SAVED!' : s.phase === 'zoneclear' ? 'ZONE CLEAR!' : 'GAME OVER',
      VW / 2, VH / 2 - 66, 42, win ? '#ffd54f' : '#ef5350', { bold: true });
    FX.text(ctx, `SCORE ${s.score} — KILLS ${s.kills}`, VW / 2, VH / 2 - 14, 19, '#eef2fa');
    FX.text(ctx, win ? 'The ember burns bright once more.' : 'The depths keep their secrets.', VW / 2, VH / 2 + 28, 14, '#8fa0bc');
    FX.text(ctx, 'ENTER — title', VW / 2, VH / 2 + 80, 15, '#ffd54f', { bold: true });
  }

  return { draw, VW, VH };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
