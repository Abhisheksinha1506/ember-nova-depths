'use strict';
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = RENDER.VW; canvas.height = RENDER.VH;
  const s = SIM.create();
  const keys = {}; let last = 0;
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    if (!keys[k]) {
      if (s.phase === 'title' && k === 'enter') SIM.start(s);
      else if ((s.phase === 'over' || s.phase === 'win' || s.phase === 'zoneclear') && k === 'enter') { s.phase = 'title'; s.score = 0; }
    }
    keys[k] = true;
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!last) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (s.phase === 'play' || s.phase === 'zoneclear' || s.phase === 'over') {
      const p = s.p;
      const aim = p ? { x: p.x + ((keys['arrowright'] || keys['d']) ? 200 : (keys['arrowleft'] || keys['a']) ? -200 : 0), y: p.y + ((keys['arrowdown'] || keys['s']) ? 200 : (keys['arrowup'] || keys['w']) ? -200 : -40) } : null;
      SIM.step(s, {
        u: keys['arrowup'] || keys['w'], d: keys['arrowdown'] || keys['s'],
        l: keys['arrowleft'] || keys['a'], r: keys['arrowright'] || keys['d'],
        atk: keys['j'] || keys['z'],
        spell: keys['1'] ? 'bolt' : keys['2'] ? 'nova' : keys['3'] ? 'heal' : null,
        aim,
      }, dt);
    }
    RENDER.draw(ctx, s);
  }
  requestAnimationFrame(frame);
})();
