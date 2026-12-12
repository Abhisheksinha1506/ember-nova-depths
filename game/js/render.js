'use strict';
const RENDER = (() => {
  const VW = 960, VH = 640;
  function draw(ctx, s) {
    ctx.fillStyle = '#0e0a1a'; ctx.fillRect(0, 0, VW, VH);
    // kingdom floor: dark stone tiles
    for (let y = 0; y < VH; y += 40) for (let x = 0; x < VW; x += 40)
      ctx.fillStyle = ((x / 40 + y / 40) | 0) % 2 ? '#171226' : '#1d1630', ctx.fillRect(x, y, 40, 40);
    // vignette pillars decor
    ctx.strokeStyle = '#2d2350'; ctx.lineWidth = 6;
    for (let i = 0; i < 6; i++) { ctx.strokeRect(30 + i * 160, 30, 60, VH - 60); }
    if (s.phase === 'title') return drawTitle(ctx, s);
    if (s.phase === 'win' || s.phase === 'over' || s.phase === 'zoneclear') return drawEnd(ctx, s);
    const sc = Math.min(VW / DATA.world.w, VH / DATA.world.h);
    const ox = (VW - DATA.world.w * sc) / 2, oy = (VH - DATA.world.h * sc) / 2;
    ctx.save();
    if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake * 20, (Math.random() - 0.5) * s.shake * 20);
    ctx.translate(ox, oy); ctx.scale(sc, sc);
    // portal
    if (s.portal && s.portal.active) {
      const pu = 1 + Math.sin(s.time * 4) * 0.15;
      ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(s.portal.x, s.portal.y, 26 * pu, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,213,79,0.25)'; ctx.beginPath(); ctx.arc(s.portal.x, s.portal.y, 20 * pu, 0, 7); ctx.fill();
    }
    // crystals
    for (const c of s.crystals) {
      ctx.fillStyle = c.gem ? '#ba68c8' : '#66bb6a';
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-6, -6, 12, 12); ctx.restore();
    }
    // enemies
    for (const e of s.enemies) {
      ctx.fillStyle = e.hitT > 0 ? '#fff' : (e.boss ? '#d32f2f' : e.ranged ? '#7e57c2' : '#558b2f');
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 7); ctx.fill();
      ctx.fillStyle = '#000';
      const a = Math.atan2(s.p.y - e.y, s.p.x - e.x);
      ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * e.r * 0.4 - Math.sin(a) * 3, e.y + Math.sin(a) * e.r * 0.4 + Math.cos(a) * 3, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * e.r * 0.4 + Math.sin(a) * 3, e.y + Math.sin(a) * e.r * 0.4 - Math.cos(a) * 3, 2.5, 0, 7); ctx.fill();
      if (e.boss || e.hp < e.maxHp) { ctx.fillStyle = '#000'; ctx.fillRect(e.x - e.r, e.y - e.r - 8, e.r * 2, 4); ctx.fillStyle = '#ef5350'; ctx.fillRect(e.x - e.r, e.y - e.r - 8, e.r * 2 * e.hp / e.maxHp, 4); }
    }
    // bolts
    for (const b of s.projs) { ctx.fillStyle = b.color; ctx.shadowColor = b.color; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    for (const b of s.eprojs) { ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, 7); ctx.fill(); }
    // player
    const p = s.p;
    if (p.alive) {
      ctx.fillStyle = '#eceff1'; ctx.beginPath(); ctx.arc(p.x, p.y, DATA.player.radius, 0, 7); ctx.fill();
      ctx.fillStyle = '#42a5f5'; ctx.beginPath(); ctx.arc(p.x, p.y - 4, 9, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#263238';
      const fa = p.face;
      ctx.beginPath(); ctx.moveTo(p.x - 8, p.y); ctx.lineTo(p.x + Math.cos(fa) * 26, p.y + Math.sin(fa) * 26); ctx.lineTo(p.x + Math.cos(fa) * 26 + 8, p.y + Math.sin(fa) * 26); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x + Math.cos(fa) * 4 - Math.sin(fa) * 4, p.y + Math.sin(fa) * 4 + Math.cos(fa) * 4, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x + Math.cos(fa) * 4 + Math.sin(fa) * 4, p.y + Math.sin(fa) * 4 - Math.cos(fa) * 4, 2, 0, 7); ctx.fill();
    }
    // particles
    for (const pt of s.parts) { ctx.globalAlpha = Math.min(1, pt.t * 2); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, VW, 58);
    ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd54f'; ctx.fillText(DATA.zones[s.zone].name.toUpperCase(), 14, 20);
    ctx.fillText(`SCORE ${s.score}  KILLS ${s.kills}`, 14, 40);
    bar(ctx, 14, VH - 26, 300, 12, p.hp / p.maxHp, '#ef5350');
    bar(ctx, 14, VH - 12, 300, 8, p.mp / p.maxMp, '#42a5f5');
    // spell cooldowns
    const names = ['bolt', 'nova', 'heal'];
    names.forEach((k, i) => {
      const sp = DATA.spells[k];
      const cd = p.spellCds[k] || 0;
      ctx.fillStyle = cd > 0 ? '#444' : sp.color;
      ctx.font = '11px monospace';
      ctx.fillText(`${k === 'bolt' ? '1' : k === 'nova' ? '2' : '3'}:${sp.name} ${sp.cost}mp${cd > 0 ? ' CD' : ''}`, 340 + i * 190, VH - 18);
    });
    if (s.msgT > 0) { ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillText(s.msg, VW / 2, VH - 70); }
  }
  function bar(ctx, x, y, w, h, f, c) { ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); ctx.fillStyle = c; ctx.fillRect(x, y, w * Math.max(0, f), h); }
  function drawTitle(ctx, s) {
    ctx.fillStyle = '#0e0a1a'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ab47bc'; ctx.font = 'bold 50px monospace';
    ctx.fillText('EMBER NOVA DEPTHS', VW / 2, VH / 2 - 80);
    ctx.fillStyle = '#9e9e9e'; ctx.font = '15px monospace';
    ctx.fillText('Bring light to the depths', VW / 2, VH / 2 - 52);
    ctx.fillStyle = '#ccc'; ctx.font = '15px monospace';
    ctx.fillText('WASD move · J sword · 1/2/3 = Bolt/Nova/Mend (aim with move keys)', VW / 2, VH / 2 - 10);
    ctx.fillText('clear each zone, touch the portal, survive 3 zones', VW / 2, VH / 2 + 16);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 18px monospace';
    ctx.fillText('— PRESS ENTER —', VW / 2, VH / 2 + 70);
  }
  function drawEnd(ctx, s) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.phase === 'win' ? '#ffd54f' : '#ef5350';
    ctx.font = 'bold 38px monospace';
    ctx.fillText(s.phase === 'win' ? 'KINGDOM SAVED!' : s.phase === 'zoneclear' ? 'ZONE CLEAR!' : 'GAME OVER', VW / 2, VH / 2 - 20);
    ctx.fillStyle = '#fff'; ctx.font = '18px monospace';
    ctx.fillText(`SCORE ${s.score} — KILLS ${s.kills}`, VW / 2, VH / 2 + 20);
    ctx.fillText('ENTER — title', VW / 2, VH / 2 + 56);
  }
  return { draw, VW, VH };
})();
