'use strict';
// CHAOS.* resources; "fantasy kingdom game", "magic system" suggested.
// Original top-down kingdom-crawler with spellcasting.
const DATA = {
  world: { w: 1400, h: 900 },
  player: { speed: 170, hp: 120, mp: 100, radius: 13, swordDmg: 14, swordRange: 44, swordCd: 0.4 },
  spells: {
    bolt:  { cost: 15, cd: 0.8, dmg: 22, speed: 420, color: '#ab47bc', name: 'Ember Bolt' },
    nova:  { cost: 30, cd: 3.0, dmg: 30, radius: 110, color: '#ff7043', name: 'Ember Nova' },
    heal:  { cost: 25, cd: 4.0, amt: 35, color: '#66bb6a', name: 'Mend' },
  },
  enemies: {
    slime:  { hp: 30,  speed: 60,  dmg: 8,  score: 50,  r: 12, xp: 10 },
    cultist:{ hp: 45,  speed: 85,  dmg: 12, score: 90,  r: 12, xp: 18, ranged: true },
    golem:  { hp: 120, speed: 40,  dmg: 20, score: 200, r: 20, xp: 40 },
    boss:   { hp: 500, speed: 55,  dmg: 28, score: 1500,r: 30, xp: 200 },
  },
  zones: [
    { name: 'Thornwilds', spawns: [['slime', 8], ['cultist', 4]], crystals: 3 },
    { name: 'Ashen Halls', spawns: [['cultist', 6], ['golem', 3]], crystals: 4 },
    { name: 'Ember Throne', spawns: [['golem', 4], ['boss', 1]], crystals: 0 },
  ],
  crystalHeal: 20,
};
if (typeof module !== 'undefined') module.exports = DATA;
