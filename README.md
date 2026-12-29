# Ember Nova Depths

![Concept art: A spellblade hurls ember bolts toward a cracked throne of violet crystal guarded by hooded cultists.](docs/concept-art.svg)

Cast spells through three dark zones, collect crystals and defeat the ruler of the depths.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://ember-nova-depths.vercel.app

![ember-nova-depths Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["paintArena, cracks, thorn, pillars"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Three.js"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- Top-down exploration of three themed zones — Thornwilds, Ashen Halls,
  and the Ember Throne — on a dark fantasy arena.
- A hero with a melee sword arc plus three mana-costing spells:
  Ember Bolt (aimed projectile), Ember Nova (area burst), and Mend
  (healing).
- Four enemy archetypes including a ranged cultist that keeps its
  distance and a zone-finale boss.
- Crystal pickups that restore health, gem drops that restore mana,
  knockback on hits, screen shake, and particle effects.
- Zone-clear portals, score and kill tracking, and full win/lose/restart
  flow.

## How to play / controls

Open `game/index.html` in any modern browser.

- **WASD / Arrow keys** — move; the direction also aims your spells.
- **J / Z** — sword swing in an arc in front of you.
- **1** — Ember Bolt: fast aimed projectile (15 MP).
- **2** — Ember Nova: damages everything around you (30 MP).
- **3** — Mend: restore 35 HP (25 MP).
- **Enter** — start or restart.

Clear every enemy in a zone to activate the portal at the top of the
arena; stand on it to advance. Reach and defeat the boss in the Ember Throne to win. Health regenerates only through Mend and crystals —
managing mana and health between pulls is the core skill.

## Getting started / run

No build step, dependencies, or network access. Open
`game/index.html` directly in a browser. To run the test suite:

```
node --check game/js/*.js game/tests/*.js
node game/tests/smoke.js
```

The smoke suite runs 16 headless checks covering data sanity, movement,
sword combat, all three spells, pickups, contact damage, a long
randomized stability simulation, the full three-zone victory path, and
the game-over path.

## Game content

- **Zone 1 — Thornwilds**: eight slimes and four cultists; three
  healing crystals. Teaches spacing against the ranged cultists.
- **Zone 2 — Ashen Halls**: six cultists and three golems; four
  crystals. Golems soak hits and demand kiting or Nova bursts.
- **Zone 3 — Ember Throne**: four golems plus the 500-HP Chaos boss —
  the finale.

Each zone spawns its roster from a shuffled queue at the arena edges, so encounter order varies between runs.

## Project structure

- `game/js/data.js` — player stats, spell definitions, enemy table,
  zone compositions, world dimensions. All balance lives here.
- `game/js/sim.js` — pure simulation core (`create`, `start`, `step`,
  `cast`) with zero DOM access, so the whole game is headless-testable.
- `game/js/render.js` — canvas renderer: tiled floor, portal, crystals,
  enemies with hp bars, glowing bolts, hero, particles, HUD with
  health/mana bars and spell cooldown labels.
- `game/js/game.js` — keyboard input and requestAnimationFrame shell.
- `game/tests/smoke.js` — 16 headless checks.
- `docs/` — build plan, playtest notes, known issues.

## Roadmap / known issues

Possible extensions: additional spells and a skill tree, NPCs and quests, tilemap art, save files, and WebAudio sound. Known limitations: procedural canvas art only, no audio, linear zone progression without exploration, and no character progression beyond score — see `docs/KNOWN_ISSUES.md` for the full list.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
