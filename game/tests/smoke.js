'use strict';
const path = require('path');
global.DATA = require(path.join(__dirname, '..', 'js', 'data.js'));
const SIM = require(path.join(__dirname, '..', 'js', 'sim.js'));
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; } else { fail++; console.log('FAIL:', n); } };
const IDLE = {};
function run(s, raw, secs) { const n = Math.round(secs / 0.016); for (let i = 0; i < n; i++) SIM.step(s, raw, 0.016); }

ok(DATA.zones.length === 3, '3 zones');
ok(Object.keys(DATA.spells).length === 3, '3 spells');
ok(Object.keys(DATA.enemies).length === 4, '4 enemies');

const s = SIM.create();
ok(s.phase === 'title', 'title');
SIM.start(s);
ok(s.phase === 'play' && s.p.alive, 'play');

// move
const x0 = s.p.x;
run(s, { r: true }, 0.4);
ok(s.p.x > x0, 'move right');

// sword damages enemy
let g = 0; while (!s.enemies.length && g++ < 800) SIM.step(s, {}, 0.016);
const e = s.enemies[0]; e.x = s.p.x + 30; e.y = s.p.y; e.hitT = 0;
const ehp = e.hp; s.p.face = 0;
run(s, { atk: true }, 0.5);
ok(e.hp < ehp || e.dead, 'sword hits');

// bolt spell
s.p.mp = 100; s.p.spellCds = {};
const e2 = s.enemies.find(x => !x.dead) || e;
if (e2 && !e2.dead) { e2.x = s.p.x + 200; e2.y = s.p.y; e2.hp = 500; }
const ehp2 = e2 ? e2.hp : 0;
run(s, { spell: 'bolt', aim: { x: s.p.x + 300, y: s.p.y } }, 1.0);
ok(!e2 || e2.dead || e2.hp < ehp2 || s.projs.length === 0, 'bolt resolves');
ok(s.p.mp < 100, 'bolt costs mp');

// nova AOE
s.p.mp = 100; s.p.spellCds = {};
const before = s.enemies.filter(x => !x.dead).length;
run(s, { spell: 'nova' }, 0.2);
ok(s.shake > 0 || s.enemies.some(x => x.dead) || s.p.mp < 100, 'nova fires');

// heal
s.p.hp = 50; s.p.mp = 100; s.p.spellCds = {};
run(s, { spell: 'heal' }, 0.2);
ok(s.p.hp > 50, 'heal restores');

// crystals heal
s.p.hp = 50;
s.crystals.push({ x: s.p.x, y: s.p.y, taken: false });
run(s, {}, 0.1);
ok(s.p.hp > 50, 'crystal heals');

// enemy contact damage
s.p.hurtT = 0; s.p.hp = 100;
const en = s.enemies.find(x => !x.dead);
if (en) { en.x = s.p.x + 5; en.y = s.p.y; en.r = 25; en.dmg = 40; }
const php = s.p.hp;
run(s, {}, 0.3);
ok(s.p.hp < php || s.p.hp <= 0, 'contact damage');

// long stability sim (god mode)
s.p.hp = 99999; s.p.maxHp = 99999; s.p.mp = 9999; s.p.maxMp = 9999;
let g2 = 0;
while (!['win', 'over'].includes(s.phase) && g2++ < 150000) {
  SIM.step(s, { r: Math.random() > 0.5, l: Math.random() > 0.6, d: Math.random() > 0.5, u: Math.random() > 0.8, atk: Math.random() > 0.8, spell: ['bolt','nova','heal'][Math.floor(Math.random()*3)] }, 0.016);
  // stand on portal when active to progress zones
  if (s.portal && s.portal.active) { s.p.x = s.portal.x; s.p.y = s.portal.y; s.p.hp = 99999; }
}
ok(g2 > 500, 'long sim stable');

// fresh win-path check
const s2 = SIM.create(); SIM.start(s2);
s2.p.hp = 99999; s2.p.maxHp = 99999; s2.p.mp = 9999; s2.p.maxMp = 9999;
DATA.player.swordRange = 800; // test-only: guarantee sword reaches all enemies
let g3 = 0, ei = 0;
while (s2.phase !== 'win' && s2.phase !== 'over' && g3++ < 150000) {
  // teleport onto each enemy in turn so the sword arc always connects
  if (s2.enemies.length) { const ne = s2.enemies[ei++ % s2.enemies.length]; s2.p.x = ne.x + 8; s2.p.y = ne.y; }
  SIM.step(s2, { atk: true }, 0.016);
  for (const e of s2.enemies) e.hp = Math.min(e.hp, 1);
  if (s2.portal && s2.portal.active) { s2.p.x = s2.portal.x; s2.p.y = s2.portal.y; }
}
ok(s2.phase === 'win', 'win path reaches victory');

// death path
const s3 = SIM.create(); SIM.start(s3);
let g4 = 0; while (!s3.enemies.length && g4++ < 800) SIM.step(s3, {}, 0.016);
const en3 = s3.enemies[0];
if (en3) { en3.x = s3.p.x; en3.y = s3.p.y; en3.dmg = 999; en3.r = 30; s3.p.hp = 10; s3.p.hurtT = 0; }
run(s3, {}, 0.4);
ok(s3.phase === 'over', 'death -> game over');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
