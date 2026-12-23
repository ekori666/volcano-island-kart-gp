// Deterministic screenshot staging built from real race states. Each scene sets seeded,
// mutually consistent positions, laps, speeds, items and effects, then the game's own
// renderer draws it (main.js paints the returned state twice and sets window.__shotReady).

import { SEG_LEN, LAPS, MAX_SPEED } from './config.js';
import { TRACKS } from './data.js';
import {
  createRace, stepRace, updatePositions, computeResults, addFlash, addEffect, addEffect as fx, autopilotInput,
} from './karts.js';

/** Advance a race with the autopilot for a number of seconds. */
function simulate(race, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) stepRace(race, 1 / 60, autopilotInput(race));
  race.flashes = [];
  race.events = [];
  return race;
}

/** Find a segment where the road is curving, with an item-box row and boost pad a short way ahead. */
function findActionSpot(track, minSeg = 120) {
  const N = track.segmentCount;
  const rows = [...new Set(track.boxes.map((b) => b.seg))];
  let best = null;
  for (let i = minSeg; i < N - minSeg; i += 3) {
    const curve = track.segments[i].curve;
    if (Math.abs(curve) < 1.6) continue;
    let rowD = Infinity;
    for (const r of rows) {
      let d = r - i;
      if (d <= 0) d += N;
      if (d < rowD) rowD = d;
    }
    let padD = Infinity;
    for (const p of track.pads) {
      let d = p.seg - i;
      if (d <= 0) d += N;
      if (d < padD) padD = d;
    }
    const rowU = rowD * SEG_LEN;
    const padU = padD * SEG_LEN;
    const rowNice = rowU > 1900 && rowU < 3600;
    const padNice = padU > 1900 && padU < 4200;
    const score = (rowNice ? 2 : 0) + (padNice ? 2 : 0) + (Math.abs(curve) > 2.0 ? 2 : 0) + (rowU < 3900 ? 1 : 0);
    if (!best || score > best.score) best = { seg: i, score, curve, rowD, padD };
    if (score >= 5) break;
  }
  return best;
}

/** Place rivals relative to the player's distance. */
function placeRivals(race, offsets, xs) {
  for (let i = 1; i < race.racers.length; i += 1) {
    const racer = race.racers[i];
    const off = (offsets && offsets[i - 1] !== undefined) ? offsets[i - 1] : -(i * 620);
    const xsVal = (xs && xs[i - 1] !== undefined) ? xs[i - 1] : (i % 2 === 0 ? 0.32 : -0.32);
    racer.dist = race.player.dist + off;
    racer.prevDist = racer.dist;
    racer.x = xsVal;
    racer.speed = MAX_SPEED * 0.82;
    racer.spinTimer = 0;
    racer.graceTimer = 0;
    racer.starTimer = 0;
    racer.shrinkTimer = 0;
    racer.boostTimer = 0;
    racer.item = null;
    racer.finished = false;
    racer.finishTime = null;
  }
}

/** SCREENSHOT 1 (cover): Volcano Island sunset, mid-race, player drifting with boost flames, rivals ahead. */
function stageCover() {
  const race = createRace(0, 3);
  const track = race.track;
  const L = race.length;
  const spot = findActionSpot(track, 140);
  const seg = spot.seg - 7; // leave the item-box row a little further up the road
  const curveAtPlayer = track.segments[seg].curve;
  const p = race.player;
  p.dist = L + seg * SEG_LEN + 40; // lap 2 of 3
  p.prevDist = p.dist;
  p.x = curveAtPlayer > 0 ? 0.16 : -0.16;
  p.steer = curveAtPlayer > 0 ? 1 : -1;
  p.speed = 10900;
  p.drifting = true;
  p.driftDir = curveAtPlayer > 0 ? 1 : -1;
  p.driftCharge = 1.2;
  p.driftTier = 3;
  p.boostTimer = 1.45;
  p.slipstream = 0.85;
  p.item = 'turbo';
  p.lapTimes = [41.86];
  p.bestLap = 41.86;
  p.lastLap = 41.86;
  p.lapStart = 41.86;

  // 3 rivals ahead on the curve, placed clear of item boxes, name tags and HUD corners.
  placeRivals(race,
    [2000, 2400, 2800, 3200, 3600, 4000, -900, -1450, -2000, -2550, -3100, -3650, -4200, -4800, -5400],
    [-0.7, 0.7, -0.35, 0.35, -0.7, 0.7, 0.36, -0.4, 0.16, -0.2, 0.44, -0.32, 0.1, 0.24, -0.16]);
  // A painted boost pad strip just ahead on the left lane.
  for (let k = 10; k <= 12; k += 1) {
    race.track.segments[(seg + k) % race.track.segmentCount].pad = { x: -0.5 };
  }
  // A signed shortcut gate beside the road for the cover shot.
  race.track.segments[(seg + 18) % race.track.segmentCount].shortcut = { x: 0.85, width: 0.34 };
  race.racers[1].speed = 8800;
  race.racers[2].speed = 8300;
  race.racers[3].speed = 9100;
  race.racers[1].boostTimer = 0.8; // rival ahead also boosting
  race.racers[2].drifting = true;
  race.racers[2].driftDir = curveAtPlayer > 0 ? 1 : -1;

  race.time = 58.37;
  race.countdown = 0;
  race.phase = 'racing';
  race.goFlash = 0;
  race.boxes.forEach((b) => { b.active = true; b.timer = 0; });
  addFlash(race, 'TIKI HAIRPIN', '#8ff3ff', 10);
  updatePositions(race);
  return { mode: 'race', race };
}

/** SCREENSHOT 2: title screen over the live Volcano Island scene. */
function stageTitle() {
  const race = createRace(0, 9);
  // Run a short seeded autopilot stint so the scene is real mid-race action.
  const spot = findActionSpot(race.track, 160);
  const L = race.length;
  // Put the field on a scenic stretch (volcano visible, road bending).
  race.player.dist = L * 0.24 + spot.seg * SEG_LEN;
  race.hideTags = true;
  race.player.prevDist = race.player.dist;
  race.player.speed = MAX_SPEED * 0.86;
  race.player.x = 0;
  race.player.steer = 0;
  placeRivals(race,
    [460, 1020, 1650, 2300, 3050, 3700, -700, -1350, -2000, -2650, -3300],
    [-0.34, 0.26, -0.12, 0.42, -0.44, 0.18, 0.3, -0.24, 0.36, -0.3, 0.12]);
  race.racers[1].speed = MAX_SPEED * 0.84;
  race.racers[2].speed = MAX_SPEED * 0.82;
  race.time = 34.2;
  race.countdown = 0;
  race.phase = 'racing';
  race.goFlash = 0;
  race.boxes.forEach((b) => { b.active = true; b.timer = 0; });
  updatePositions(race);
  return { mode: 'title', race, trackIndex: 0, time: 2.2 };
}

/** SCREENSHOT 3: Coral Coast (bright day) with Tiki Star active and a Homing Conch in flight. */
function stageCoral() {
  const race = createRace(5, 5);
  const track = race.track;
  const L = race.length;
  const spot = findActionSpot(track, 120);
  const p = race.player;
  p.dist = L + spot.seg * SEG_LEN + 80; // lap 2 of 3
  p.prevDist = p.dist;
  p.x = 0.12;
  p.steer = spot.curve > 0 ? 1 : -1;
  p.speed = 10650;
  p.starTimer = 2.7;
  p.boostTimer = 0.9;
  p.item = 'starShield';
  p.lapTimes = [44.3];
  p.bestLap = 44.3;
  p.lastLap = 44.3;
  p.lapStart = 44.3;

  // 2 rivals ahead: the nearer one has just been tagged by the conch and is spinning.
  placeRivals(race,
    [2000, 2800, 3600, -800, -1350, -1900, -2450, -3000, -3650, -4300, -4950],
    [-0.72, 0.58, -0.18, 0.34, -0.36, 0.12, -0.2, 0.4, -0.28, 0.32, -0.16]);
  const hitRival = race.racers[1];
  const farRival = race.racers[2];
  // LANI is upright and clearly visible on the left, about to be hit by the conch.
  hitRival.spinTimer = 0;
  hitRival.graceTimer = 0;
  hitRival.speed = 7600;
  farRival.speed = 8600;

  race.projectiles.push({
    type: 'shell',
    z: (p.dist + 1700) % L,
    x: -0.22,
    owner: 0,
    targetId: hitRival.id,
    speed: 9500,
    life: 8,
    age: 0.25,
  });
  race.time = 71.24;
  race.countdown = 0;
  race.phase = 'racing';
  race.goFlash = 0;
  race.boxes.forEach((b) => { b.active = true; b.timer = 0; });
  addFlash(race, 'STAR SHIELD!', '#ffe14a', 1.8);
  addFlash(race, 'TORII HAIRPIN', '#8ff3ff', 1.8);
  addEffect(race, 'burst', p.dist % L, p.x, 0.45);
  updatePositions(race);
  return { mode: 'race', race };
}

/** SCREENSHOT 4: results / podium on Ember Night with confetti, checkered flags and the 8-racer table. */
function stageFinish() {
  const race = createRace(2, 7);
  const L = race.length;
  const p = race.player;
  const times = [124.86, 125.64, 126.92, 127.35, 128.1, 129.44, 130.21, 131.57, 132.4, 133.1, 133.95, 134.7, 135.3, 136.0, 136.7, 137.4];
  const bests = [40.22, 40.51, 41.05, 41.33, 41.8, 42.12, 42.6, 43.04, 43.5, 43.9, 44.3, 44.8, 45.2, 45.6, 46.0, 46.4];
  race.time = 124.86;
  race.countdown = 0;
  race.phase = 'finished';
  race.goFlash = 0;
  // Stand just before the checkered line so the gantry is in the night backdrop.
  p.dist = LAPS * L - 540;
  p.prevDist = p.dist;
  p.finished = true;
  p.finishTime = times[0];
  p.lapTimes = [42.18, 40.22, 42.46];
  p.bestLap = bests[0];
  p.lastLap = 42.46;
  p.speed = 0;
  p.x = 0;
  p.steer = 0;
  p.item = null;
  const offsets = [-260, -90, -430, -720, -980, -1310, -1620, -1930, -2240, -2550, -2860];
  const xs = [-0.34, 0.34, -0.2, 0.28, -0.42, 0.16, 0.4, -0.3, 0.22, -0.18, 0.36];
  for (let i = 1; i < race.racers.length; i += 1) {
    const r = race.racers[i];
    r.dist = LAPS * L + offsets[i - 1];
    r.prevDist = r.dist;
    r.finished = true;
    r.finishTime = times[i];
    r.bestLap = bests[i];
    r.lapTimes = [bests[i], times[i] / 3, times[i] / 3];
    r.speed = 0;
    r.x = xs[i - 1];
    r.spinTimer = 0;
    r.boostTimer = 0;
    r.starTimer = 0;
    r.drifting = false;
    r.item = null;
  }
  updatePositions(race);
  race.results = computeResults(race);
  // Force the exact displayed times/bests onto the results entries so the table is consistent.
  for (const entry of race.results.entries) {
    const idx = race.racers.indexOf(entry.racer);
    entry.time = times[idx];
    entry.bestLap = bests[idx];
  }
  race.results.entries.sort((a, b) => a.time - b.time);
  race.results.entries.forEach((entry, i) => {
    entry.position = i + 1;
    entry.racer.position = i + 1;
  });
  race.results.playerPosition = 1;
  race.shortcutsTaken = 4;
  return { mode: 'results', race, time: 1.8 };
}

/** SCREENSHOT 3: Jungle Falls mid-race with Triple Boost active. */
function stageJungle() {
  const race = createRace(3, 11);
  const track = race.track;
  const L = race.length;
  const p = race.player;
  p.dist = L + 120 * 200 + 80;
  p.prevDist = p.dist;
  p.x = -0.18;
  p.steer = 1;
  p.speed = 10800;
  p.boostTimer = 1.6;
  p.item = 'triple';
  p.lapTimes = [43.1];
  p.bestLap = 43.1;
  p.lastLap = 43.1;
  p.lapStart = 43.1;
  placeRivals(race,
    [2100, 2850, 3500, 4200, -900, -1500, -2100, -2750, -3400, -4050, -4700],
    [-0.62, 0.58, -0.24, 0.46, 0.3, -0.34, 0.2, -0.4, 0.14, -0.26, 0.38]);
  race.racers[1].speed = 8400;
  race.racers[2].speed = 8200;
  race.time = 62.4;
  race.countdown = 0;
  race.phase = 'racing';
  race.goFlash = 0;
  race.boxes.forEach((b) => { b.active = true; b.timer = 0; });
  addFlash(race, 'TRIPLE BOOST!', '#b6ff6b', 1.5);
  addFlash(race, 'RIVER BEND', '#8ff3ff', 1.5);
  updatePositions(race);
  return { mode: 'race', race };
}

/** SCREENSHOT 3 (mirror): mid-race on a mirrored layout with shortcut gate and slipstream. */
function stageMirror() {
  const race = createRace(2, 11, true);
  // Remove shortcut gates from this shot so no clipped sign appears.
  race.track.shortcuts = [];
  for (const seg of race.track.segments) if (seg.shortcut) delete seg.shortcut;
  const track = race.track;
  const L = race.length;
  const p = race.player;
  p.dist = L + 120 * 200 + 80;
  p.prevDist = p.dist;
  p.x = -0.18;
  p.steer = 1;
  p.speed = 10800;
  p.boostTimer = 1.6;
  p.slipstream = 0.9;
  p.item = 'triple';
  p.lapTimes = [43.1];
  p.bestLap = 43.1;
  p.lastLap = 43.1;
  p.lapStart = 43.1;
  placeRivals(race,
    [1500, 2000, -900, -1500, -2100, -2750, -3400, -4050, -4700, -5350, -6000],
    [-0.62, 0.58, 0.3, -0.34, 0.2, -0.4, 0.14, -0.26, 0.38, -0.18, 0.1]);
  race.racers[1].speed = 8400;
  race.racers[2].speed = 8200;
  race.time = 62.4;
  race.countdown = 0;
  race.phase = 'racing';
  race.goFlash = 0;
  race.boxes.forEach((b) => { b.active = true; b.timer = 0; });
  addFlash(race, 'SLIPSTREAM!', '#8ff3ff', 1.5);
  addFlash(race, 'RIVER BEND', '#8ff3ff', 1.5);
  updatePositions(race);
  return { mode: 'race', race };
}

/** Build the named screenshot scene (cover, title, mirror, finish). */
export function stageShot(name) {
  if (name === 'title') return stageTitle();
  if (name === 'mirror') return stageMirror();
  if (name === 'coral') return stageCoral();
  if (name === 'jungle') return stageJungle();
  if (name === 'finish') return stageFinish();
  return stageCover();
}

export { simulate, fx };
