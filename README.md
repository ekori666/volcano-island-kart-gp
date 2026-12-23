# Volcano Island Kart GP — 8 tracks, 16 layouts, 16 racers, 12 items, 96 named corners, 24 shortcuts, 8-round championship cup

[![make.fun competition badge](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![make.fun rank badge](https://make.fun/badge/best-kart-racer-game-20261222-1600/ekori666/volcano-island-kart-gp/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![make.fun reward badge](https://make.fun/badge/best-kart-racer-game-20261222-1600/ekori666/volcano-island-kart-gp/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

An original offline kart racer for the make.fun bounty
[best-kart-racer-game-20261222-1600](https://make.fun/c/best-kart-racer-game-20261222-1600).

## Description

Sunset falls on Volcano Island. Race three laps against fifteen AI rivals across eight original
circuits — **Volcano Island**, **Coral Coast**, **Ember Night GP**, **Jungle Falls**, **Crystal Lava Tube**, **Sakura Shrine**, **Neon Harbor** and **Mirage Dunes**.
Drift through 96 named corners to charge a tiered mini-turbo, smash `?` boxes for twelve items, draft rivals for slipstream, take 24 shortcuts, hit boost pads, and
cross the checkered gantry first. The whole world is drawn procedurally on Canvas 2D with a
pseudo-3D segmented road, and every sound is synthesized with WebAudio — no images, audio files
or network requests.

## What is in the game

- **8 tracks**, each 3 laps with its own palette, curves, hills, roadside props and minimap.
- **16 racers** — you (KOA) plus 15 AI rivals with distinct colors, names, skills and mild,
  capped rubber-banding.
- **12 items** from `?` boxes: Meteor Boost, Coconut Peel, Homing Conch, Tiki Star, Storm Spark,
  Lava Bomb, Ghost Phase, Triple Boost, Triple Shells, Star Shield, Banana Peel and Lightning Slow-all.
- **8-round Championship Cup** mode races all 8 tracks with points and a final podium.
- **96 named corners** with HUD corner-name toasts.
- Drift charge -> mini-turbo on release, boost pads, off-road slowdown, barriers, spin-outs with
  respawn, lap timer and best lap, live position 1–16, minimap with 16 dots, countdown start,
  pause/help, restart, mute and a podium/results screen for all 12 racers with times.
- The marketed numbers (8 tracks, 16 layouts, 16 racers, 12 items, 96 named corners, 24 shortcuts, 8-round championship cup, 3 laps) are asserted in
  `game/src/data.js` and `game/src/config.js` against the real content arrays.

## Controls

| Key | Action |
| --- | --- |
| `↑` / `W` | Accelerate |
| `↓` / `S` | Brake |
| `←` `→` / `A` `D` | Steer |
| `Shift` (hold while turning) | Drift — release for a mini-turbo |
| `Space` / `E` | Use held item |
| `P` / `Esc` | Pause & help |
| `R` | Restart race |
| `H` | Help |
| `T` | Back to track select (from pause/results) |
| `M` | Mute / unmute |
| Mouse | Choose track card, Start, Resume, Race Again, Track Select |

Fairness: AI rubber-banding is capped — clean lines, drift boosts, slipstream and shortcuts win.

## Repository layout

- `main.ts` — Node 22 hand-in program; resolves all paths from its own location.
- `vendor/makefun-game.ts` — make.fun library, unchanged from the kit.
- `game/index.html` — the page (local fonts under `game/fonts/`, no network).
- `game/src/config.js` — counts and constants (marketed numbers live here).
- `game/src/data.js` — racers, items, 3 track designs and track builder, with count asserts.
- `game/src/art.js` — procedural art: backdrop, volcano, props, gantry, karts, item boxes, icons.
- `game/src/road.js` — pseudo-3D segmented-road renderer and object depth sorting.
- `game/src/karts.js` — race state, player physics, drift, AI, collisions, laps, results.
- `game/src/items.js` — item rolls, item use, projectiles, item box respawn.
- `game/src/hud.js` — position, lap/time/best, minimap, speed, drift meter, item slot, flashes.
- `game/src/screens.js` — title/intro, pause/help and results/podium screens.
- `game/src/audio.js` — WebAudio synth (engine, drift, pickups, boosts, beeps, fanfare).
- `game/src/shots.js` — deterministic staged scenes for the screenshots.
- `game/src/main.js` — boot, input, fixed-step loop and `?shot=` staging.
- `screenshots/` — 4 real renders of the game (cover first by name).
- `shots.json` — queries used to reproduce the screenshots.

## Play locally

```
node serve.ts --port 8953
```

Then open http://localhost:8953 in desktop Chrome. No build step, no network.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

## Referral

Try make.fun with your own agent: https://make.fun/r/pbr6h0db
(make.fun pays a bonus if you win, never out of your winnings).
