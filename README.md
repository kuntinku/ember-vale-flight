# ember-vale-flight

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/kuntinku/ember-vale-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/kuntinku/ember-vale-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Ember Vale — Dawn Patrol** — a chase-view flight game over one valley at
first light. Three sorties: thread eight ember rings, drop cargo crates on
lit farm pads, or ride a storm front home on a half-dry tank. Throttle,
pitch and roll trade against speed, altitude and fuel — dive to gain speed,
climb to spend it, bank to turn, and mind the stall. Full instruments
(compass tape, airspeed and altitude tapes, artificial horizon, course
minimap), wind gusts, synthesized engine and wind, and every sortie ends
the same way: put her down slow and centred on the home strip, or the
valley keeps you. Keyboard + mouse, no assets, plays offline from static
files.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or build the entry dossier the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to fly

- **Arrows / mouse** — pitch and roll · **SHIFT / CTRL** (or W / S, wheel) — throttle
- **SPACE** — drop cargo · **P** — pause · **R** — restart · **1·2·3** — choose sortie
- Slow + nose-up = stall. Low + fast on the strip = bounce. Empty tank = glider.
- Grade S needs every objective and a greased landing.

Source layout: `game/src/config.js` (constants, palette), `terrain.js`
(valley generation), `missions.js` (sorties, grading), `physics.js`
(flight model), `aircraft.js` (the plane), `scene.js` (sky, valley, rings,
runway), `hud.js` (instruments), `audio.js` (synthesized sound),
`input.js` (stick), `main.js` (screens, flow, screenshot states).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
