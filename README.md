# Cendrawasih Ridge Run

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/mochhidayah/best-flight-game-20261126-0057/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/mochhidayah/best-flight-game-20261126-0057/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

A chase-view flight game that plays offline in a desktop browser from its own
static files. Fly the red prop plane *Cendrawasih* over one procedurally grown
valley in three sorties: thread the rings, mind the fuel, and stick the dawn
landing on strip 09.

## Play

Serve `game/` with any static server (or `node serve.ts` if present) and open
`game/index.html`, or just open the file in desktop Chrome. No network, no
build step, no account.

- **↑↓ / W/S** — pitch · **←→ / A/D** — bank and turn · **Shift / E** —
  throttle up · **Ctrl / Q** — throttle down · **B** — idle · **mouse drag** —
  virtual stick · **P** — pause · **R** — restart sortie · **M** — mute
- **1 · Ring Rally** — 12 rings over the Merapi ridge, clear noon air.
- **2 · Canyon Dash** — 10 low gates through the gorge in gusty dusk wind.
- **3 · Dawn Landing** — 6 rings in morning fog, then a landing on strip 09.

Lift, drag, stalls, wind gusts, fuel burn and hull damage are all live: a
soft bush landing can be rolled out of, a hard one ends the sortie. Rings pay
250 plus a combo step and a dead-centre bonus; a gentle touchdown pays a
landing bonus. Best score is kept in `localStorage`.

## Structure

- `game/index.html` — the page, canvas only
- `game/src/main.js` — state machine, menu, game loop
- `game/src/physics.js` — lift / drag / stall / wind flight model
- `game/src/terrain.js` — seeded valley: ridges, gorge, runway
- `game/src/missions.js` — ring courses, scoring, landing report
- `game/src/render.js` — chase-view canvas renderer (sky, ridges, rings, plane)
- `game/src/hud.js` — lit instruments: speed / altitude tapes, compass, fuel, hull
- `game/src/input.js` — keyboard, mouse and touch as one stick
- `game/src/audio.js` — synthesised WebAudio: engine, wind, chimes, alarms
- `game/src/shots.js` — deterministic `?shot=start|play|end` screenshot poses
- `game/src/config.js` — every tuning number in one place
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — 3 real renders of the game's own code (menu, flight, landing)

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Original art, sounds and names throughout — no assets from any commercial game.
