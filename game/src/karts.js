// Race rules, kart physics, drift boosts, AI rivals with capped rubber-banding, lap and
// finish tracking, collisions, spin-outs and race results. Owns the Race state object.

import { COUNTS, LAPS, SEG_LEN, MAX_SPEED, BOOST_SPEED, STEP } from './config.js';
import { RACERS, TRACKS } from './data.js';
import { checkPickups, useItem, stepProjectiles, stepItemBoxes, crossedWorld } from './items.js';

/** Small deterministic RNG (mulberry32) so seeded shots replay identically. */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Track position (0..trackLength) for a racer's signed race distance. */
export function zOf(race, racer) {
  const m = racer.dist % race.length;
  return (m + race.length) % race.length;
}

/** Signed forward distance from `fromDist` to `toDist` along the loop, wrapped to 0..L. */
export function forwardDist(race, fromDist, toDist) {
  const L = race.length;
  return (((toDist - fromDist) % L) + L) % L;
}

/** Signed forward distance in (-L/2, L/2): positive means toDist is ahead. */
export function signedForward(race, fromDist, toDist) {
  const L = race.length;
  const d = forwardDist(race, fromDist, toDist);
  return d > L / 2 ? d - L : d;
}

/** Push a bubble message shown at the top center of the HUD. */
export function addFlash(race, text, color, life = 1.5) {
  race.flashes.push({ text, color: color || '#ffe27a', age: 0, life });
  if (race.flashes.length > 4) race.flashes.shift();
}

/** World-anchored visual effect (projected and drawn by the renderer). */
export function addEffect(race, type, z, x, life) {
  race.effects.push({ type, z, x, age: 0, life });
}

/** Build one racer from a RACERS definition and grid slot. */
export function makeRacer(def, index, dist, x) {
  return {
    def, index, id: def.id, name: def.name, role: def.role,
    color: def.color, dark: def.dark, trim: def.trim, helmet: def.helmet, number: def.number,
    isPlayer: index === 0,
    x, dist, prevDist: dist, speed: 0, steer: 0,
    spinTimer: 0, spinDir: index % 2 === 0 ? 1 : -1, graceTimer: 0,
    boostTimer: 0, starTimer: 0, ghostTimer: 0, shrinkTimer: 0, hitFlash: 0,
    drifting: false, driftDir: 1, driftCharge: 0, driftTier: 0,
    slipstream: 0,
    item: null, itemTimer: 0, itemCooldown: 0,
    lapStart: 0, bestLap: null, lastLap: null, lapTimes: [],
    finished: false, finishTime: null, position: index + 1, overtakeFlash: 0,
    ai: {
      lane: index % 2 === 0 ? -0.28 : 0.28,
      targetLane: index % 2 === 0 ? -0.28 : 0.28,
      laneTimer: 0.4 + index * 0.17,
    },
  };
}

/** Create a fresh 3-lap race on the given track for all 12 racers. mirror flips the layout. */
export function createRace(trackIndex, seed = 1, mirror = false) {
  const baseTrack = TRACKS[trackIndex] || TRACKS[0];
  const track = mirror ? { ...baseTrack, mirror: true } : { ...baseTrack, mirror: false };
  const racers = [];
  const player = makeRacer(RACERS[0], 0, -1260, 0);
  racers.push(player);
  for (let i = 1; i < COUNTS.racers; i += 1) {
    const row = i - 1;
    const dist = -140 - row * 150;
    const x = row % 2 === 0 ? -0.34 : 0.34;
    racers.push(makeRacer(RACERS[i], i, dist, x));
  }
  const race = {
    trackIndex: track.index,
    track,
    length: track.length,
    segmentCount: track.segmentCount,
    laps: LAPS,
    racers,
    player,
    time: 0,
    countdown: 3.2,
    goFlash: 0,
    phase: 'countdown',
    boxes: track.boxes.map((b) => ({ seg: b.seg, x: b.x, active: true, timer: 0 })),
    pads: track.pads.map((p) => ({ seg: p.seg, x: p.x })),
    projectiles: [],
    effects: [],
    flashes: [],
    events: [],
    shake: 0,
    lightning: null,
    skyTime: 0,
    rng: makeRng(seed * 7919 + trackIndex * 131 + 17),
    results: null,
    lastCorner: -1,
    driftBoosts: 0,
    itemsUsed: 0,
    overtakeCooldown: 0,
    mirror,
    shortcutsTaken: 0,
  };
  return race;
}

/** Spin a racer out once (star shield blocks it, and a spinning racer cannot be hit again). */
export function spinRacer(race, racer, cause) {
  if (racer.finished) return false;
  if (racer.starTimer > 0 || racer.ghostTimer > 0) {
    race.events.push({ type: 'blocked', racer, cause });
    return false;
  }
  if (racer.spinTimer > 0 || racer.graceTimer > 0) return false;
  racer.spinTimer = 1.15;
  racer.graceTimer = 2.1;
  racer.spinDir = racer.index % 2 === 0 ? 1 : -1;
  racer.speed *= 0.2;
  racer.drifting = false;
  racer.driftCharge = 0;
  racer.boostTimer = 0;
  racer.hitFlash = 0.4;
  race.events.push({ type: 'spin', racer, cause });
  if (racer.isPlayer) race.shake = Math.max(race.shake, 11);
  return true;
}

/** Curvature of the road at a wrapped track z. */
function curveAtZ(race, z) {
  const N = race.segmentCount;
  const idx = Math.floor((((z % race.length) + race.length) % race.length) / SEG_LEN) % N;
  const c = race.track.segments[idx].curve;
  return race.mirror ? -c : c;
}

/** Player-controlled physics: accelerate/brake/steer, drift charge -> mini-turbo, off-road, barriers. */
function stepPlayer(race, racer, dt, input) {
  const curve = curveAtZ(race, zOf(race, racer));
  const ratio = clamp(racer.speed / MAX_SPEED, 0, 1.3);
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  racer.steer = steer;
  const maxBase = MAX_SPEED * 1.06;
  const offroad = Math.abs(racer.x) > 1.03 && racer.starTimer <= 0;

  let targetMax = race.phase === 'finished' ? 0 : (racer.boostTimer > 0 ? BOOST_SPEED : maxBase);
  if (racer.starTimer > 0) targetMax = Math.max(targetMax, BOOST_SPEED * 0.97);
  if (racer.ghostTimer > 0) targetMax = Math.max(targetMax, BOOST_SPEED * 1.02);
  if (racer.shrinkTimer > 0) targetMax *= 0.6;
  if (offroad) targetMax = Math.min(targetMax, MAX_SPEED * 0.42);

  // Drift: hold drift while turning at speed to charge; release for a mini-turbo.
  if (input.drift && ratio > 0.55 && Math.abs(steer) > 0.15 && !racer.finished) {
    if (!racer.drifting) {
      racer.drifting = true;
      racer.driftDir = Math.sign(steer);
      racer.driftCharge = 0;
      race.events.push({ type: 'drift-start', racer });
    }
    racer.driftCharge = Math.min(1.5, racer.driftCharge + dt);
    racer.x += racer.driftDir * 0.55 * dt * (0.45 + 0.55 * Math.min(1, ratio));
  } else if (racer.drifting) {
    if (racer.driftCharge >= 0.38 && !racer.finished) {
      const tier = racer.driftCharge >= 1.15 ? 3 : racer.driftCharge >= 0.75 ? 2 : 1;
      const boost = tier === 3 ? 1.1 : tier === 2 ? 0.75 : 0.45;
      racer.driftTier = tier;
      racer.boostTimer = Math.max(racer.boostTimer, boost);
      race.driftBoosts += 1;
      race.events.push({ type: 'drift-boost', racer, amount: racer.driftCharge, tier });
      addEffect(race, 'pickRing', zOf(race, racer), racer.x, 0.4);
    }
    racer.drifting = false;
    racer.driftCharge = 0;
  }

  // Steering and centrifugal push from the road curve.
  const latRate = steer * (2.15 + (racer.drifting ? 0.55 : 0)) * (0.35 + 0.65 * Math.min(1, ratio));
  racer.x += latRate * dt;
  racer.x -= curve * 0.5 * Math.min(1.2, ratio) * dt;

  // Barriers at the road edge.
  if (Math.abs(racer.x) > 1.24) {
    racer.x = clamp(racer.x, -1.24, 1.24);
    racer.speed *= Math.max(0, 1 - 1.6 * dt);
    if (racer.speed > MAX_SPEED * 0.3) race.events.push({ type: 'bump', racer });
  }

  // Slipstream drafting: stay behind a rival to fill the meter, then burst.
  let draftTarget = null;
  let bestDraft = 900;
  for (const other of race.racers) {
    if (other === racer || other.finished) continue;
    const d = forwardDist(race, racer.dist, other.dist);
    if (d > 180 && d < 900 && Math.abs(other.x - racer.x) < 0.45) {
      if (d < bestDraft) { bestDraft = d; draftTarget = other; }
    }
  }
  if (draftTarget && racer.speed > MAX_SPEED * 0.6) {
    racer.slipstream = Math.min(1, (racer.slipstream || 0) + dt * 0.9);
    if (racer.slipstream >= 1) {
      racer.boostTimer = Math.max(racer.boostTimer, 0.9);
      racer.slipstream = 0;
      race.events.push({ type: 'slipstream', racer });
      addEffect(race, 'burst', zOf(race, racer), racer.x, 0.4);
    }
  } else {
    racer.slipstream = Math.max(0, (racer.slipstream || 0) - dt * 1.4);
  }

  // Speed.
  if (input.accel) racer.speed += (targetMax - racer.speed) * 2.6 * dt;
  if (input.brake) racer.speed = Math.max(0, racer.speed - 16500 * dt);
  if (!input.accel && !input.brake) racer.speed += (0 - racer.speed) * 0.9 * dt;
  if (offroad && racer.speed > targetMax) racer.speed += (targetMax - racer.speed) * 4.2 * dt;
  racer.speed = clamp(racer.speed, 0, BOOST_SPEED * 1.05);
  if (offroad && racer.speed > 1200 && Math.sin(race.skyTime * 26) > 0.72) {
    addEffect(race, 'dust', zOf(race, racer), racer.x, 0.35);
  }
  if (racer.isPlayer && offroad && racer.speed > 2500) race.shake = Math.max(race.shake, 4);
}

/** AI rival: lane choice, corner slowing, item-box seeking, capped rubber-band. */
function stepAI(race, racer, dt) {
  const curveNow = curveAtZ(race, zOf(race, racer));
  const curveAhead = curveAtZ(race, zOf(race, racer) + SEG_LEN * 14);
  const ai = racer.ai;
  const ratio = Math.min(1.2, racer.speed / MAX_SPEED);

  ai.laneTimer -= dt;
  if (ai.laneTimer <= 0) {
    ai.laneTimer = 1.15 + race.rng() * 1.3;
    let lane = (race.rng() - 0.5) * 1.35 - Math.sign(curveAhead) * 0.22;
    // Seek a live item box row when empty-handed.
    if (!racer.item) {
      for (const box of race.boxes) {
        if (!box.active) continue;
        const d = forwardDist(race, zOf(race, racer), box.seg * SEG_LEN);
        if (d > 1200 && d < 7200) {
          lane = lane * 0.35 + box.x * 0.65;
          break;
        }
      }
    }
    ai.targetLane = clamp(lane, -0.72, 0.72);
  }

  // Occasionally aim for a shortcut gate when one is ahead.
  for (const sc of (race.track.shortcuts || [])) {
    const d = forwardDist(race, zOf(race, racer), sc.seg * SEG_LEN);
    if (d > 0 && d < 1800 && race.rng() < 0.35) {
      const gx = race.mirror ? -sc.x : sc.x;
      ai.targetLane = clamp(ai.targetLane * 0.5 + gx * 0.5, -0.72, 0.72);
    }
  }

  // Steer around nearby rivals.
  let avoid = 0;
  for (const other of race.racers) {
    if (other === racer) continue;
    const d = signedForward(race, racer.dist, other.dist);
    if (d > 0 && d < 540 && Math.abs(other.x - racer.x) < 0.32) {
      avoid += (racer.x >= other.x ? 1 : -1) * 0.34;
    }
  }
  const laneTarget = clamp(ai.targetLane + avoid, -0.84, 0.84);
  racer.x += (laneTarget - racer.x) * Math.min(1, 2.2 * dt);
  racer.x -= curveNow * 0.45 * Math.min(1.2, ratio) * dt;
  racer.x = clamp(racer.x, -1.16, 1.16);

  // Corner speed + skill + capped rubber-band (+6.2% behind, -5.2% ahead).
  const skillNorm = clamp((racer.def.skill - 0.9) / 0.1, 0, 1);
  let target = MAX_SPEED * (0.93 + 0.06 * skillNorm) * (1 - Math.min(0.13, Math.abs(curveAhead) * 0.042));
  const diff = race.player.dist - racer.dist;
  if (diff > 0) target *= 1 + Math.min(0.062, (diff / (race.length * 0.6)) * 0.062);
  else target *= 1 - Math.min(0.052, (-diff / (race.length * 0.45)) * 0.052);
  if (racer.boostTimer > 0) target = BOOST_SPEED * (0.9 + 0.04 * skillNorm);
  if (racer.shrinkTimer > 0) target *= 0.58;
  if (racer.starTimer > 0) target *= 1.05;
  if (racer.ghostTimer > 0) target *= 1.12;
  if (racer.finished) target = MAX_SPEED * 0.55;
  racer.speed += (target - racer.speed) * (racer.speed < target ? 1.7 : 2.2) * dt;

  // Rivals also drift through strong curves and get a mini-turbo out of them.
  const wantDrift = Math.abs(curveNow) > 1.3 && racer.speed > MAX_SPEED * 0.72 && !racer.finished;
  if (wantDrift) {
    if (!racer.drifting) {
      racer.drifting = true;
      racer.driftDir = Math.sign(curveNow);
      racer.driftCharge = 0;
    }
    racer.driftCharge = Math.min(1.5, racer.driftCharge + dt);
  } else if (racer.drifting) {
    if (racer.driftCharge > 0.38 && !racer.finished) {
      const tier = racer.driftCharge >= 1.15 ? 3 : racer.driftCharge >= 0.75 ? 2 : 1;
      const boost = tier === 3 ? 0.95 : tier === 2 ? 0.72 : 0.55;
      racer.driftTier = tier;
      racer.boostTimer = Math.max(racer.boostTimer, boost);
      race.events.push({ type: 'drift-boost', racer, amount: racer.driftCharge, tier });
    }
    racer.drifting = false;
    racer.driftCharge = 0;
  }
}

/** Racer-to-racer bumps: a big speed mismatch spins the slower kart, a light tap slows both. */
function resolveRacerContacts(race) {
  const racers = race.racers;
  for (let i = 0; i < racers.length; i += 1) {
    for (let j = i + 1; j < racers.length; j += 1) {
      const a = racers[i];
      const b = racers[j];
      if (a.finished || b.finished) continue;
      const d = signedForward(race, a.dist, b.dist);
      if (Math.abs(d) > 235) continue;
      if (Math.abs(a.x - b.x) > 0.3) continue;
      // Separate sideways.
      const push = (a.x >= b.x ? 1 : -1) * 0.05;
      a.x = clamp(a.x + push, -1.2, 1.2);
      b.x = clamp(b.x - push, -1.2, 1.2);
      const rear = d > 0 ? a : b;
      const front = d > 0 ? b : a;
      const closing = rear.speed - front.speed;
      if (front.starTimer > 0) {
        spinRacer(race, rear, 'contact');
        continue;
      }
      if (closing > 2300) {
        if (spinRacer(race, front, 'contact')) {
          rear.speed *= 0.86;
          race.events.push({ type: 'bump', racer: rear });
        }
      } else {
        a.speed *= 0.93;
        b.speed *= 0.93;
        if (race.overtakeCooldown <= 0) {
          race.events.push({ type: 'bump', racer: rear });
          race.overtakeCooldown = 0.35;
        }
      }
    }
  }
}

/** Rank all 12 racers by race progress or finish time. */
export function updatePositions(race) {
  const order = race.racers.slice().sort((a, b) => {
    const ka = a.finished ? 1e12 - (a.finishTime || 0) * 1000 : a.dist;
    const kb = b.finished ? 1e12 - (b.finishTime || 0) * 1000 : b.dist;
    return kb - ka;
  });
  order.forEach((racer, i) => {
    racer.position = i + 1;
  });
  return order;
}

/** Final 12-racer results table with times and best laps. */
export function computeResults(race) {
  const total = race.laps * race.length;
  const entries = race.racers.map((racer) => {
    let time;
    if (racer.finished && racer.finishTime !== null) time = racer.finishTime;
    else {
      const remaining = Math.max(0, total - racer.dist);
      time = race.time + remaining / Math.max(MAX_SPEED * 0.8, racer.speed || MAX_SPEED * 0.85);
    }
    return {
      racer, name: racer.name, role: racer.role, color: racer.color, dark: racer.dark, trim: racer.trim,
      number: racer.number, isPlayer: racer.isPlayer, time,
      bestLap: racer.bestLap, lapTimes: racer.lapTimes.slice(),
    };
  });
  entries.sort((a, b) => a.time - b.time);
  entries.forEach((entry, i) => {
    entry.position = i + 1;
    entry.racer.position = i + 1;
  });
  const playerEntry = entries.find((e) => e.isPlayer);
  return { trackName: race.track.name, trackIndex: race.trackIndex, laps: race.laps, entries, playerPosition: playerEntry ? playerEntry.position : 0 };
}

/** Advance the race by one fixed step. Returns the race; read race.events after the call. */
export function stepRace(race, dt, input = {}) {
  race.events = [];
  race.skyTime += dt;

  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.countdown = 0;
      race.phase = 'racing';
      race.goFlash = 1.35;
      race.events.push({ type: 'go' });
    }
    return race;
  }

  race.time += dt;
  race.goFlash = Math.max(0, race.goFlash - dt);
  race.overtakeCooldown = Math.max(0, race.overtakeCooldown - dt);
  race.shake = Math.max(0, race.shake - dt * 26);

  const L = race.length;
  const api = {
    zOf: (r, racer) => zOf(r, racer),
    forwardDist: (from, to) => forwardDist(race, from, to),
    crossed: (prev, next, wz, tl) => {
      const k = Math.floor((next - wz) / tl);
      const at = wz + k * tl;
      return prev < at && at <= next ? at : null;
    },
    spin: (racer, cause) => spinRacer(race, racer, cause),
    effect: (r, type, z, x, life) => addEffect(r, type, z, x, life),
    curveAtZ: (z) => curveAtZ(race, z),
  };

  // Timers shared by every racer.
  for (const racer of race.racers) {
    racer.prevDist = racer.dist;
    racer.boostTimer = Math.max(0, racer.boostTimer - dt);
    racer.starTimer = Math.max(0, racer.starTimer - dt);
    racer.ghostTimer = Math.max(0, racer.ghostTimer - dt);
    racer.shrinkTimer = Math.max(0, racer.shrinkTimer - dt);
    racer.graceTimer = Math.max(0, racer.graceTimer - dt);
    racer.hitFlash = Math.max(0, racer.hitFlash - dt);
    racer.itemCooldown = Math.max(0, racer.itemCooldown - dt);
    racer.overtakeFlash = Math.max(0, racer.overtakeFlash - dt);
  }

  // Controls, physics and movement.
  for (const racer of race.racers) {
    if (racer.spinTimer > 0) {
      racer.spinTimer -= dt;
      racer.speed += (0 - racer.speed) * 2.2 * dt;
      racer.drifting = false;
      racer.driftCharge = 0;
      if (racer.spinTimer <= 0) {
        // Respawn: settle back onto a safe lane with a little speed.
        racer.x = clamp(Math.round(racer.x * 2) / 2, -0.6, 0.6);
        racer.speed = Math.max(racer.speed, MAX_SPEED * 0.26);
        race.events.push({ type: 'respawn', racer });
      }
    } else if (racer.isPlayer) {
      if (race.phase === 'finished') {
        racer.speed += (0 - racer.speed) * 1.6 * dt;
      } else {
        stepPlayer(race, racer, dt, input);
        if (input.useItem && racer.item && racer.itemCooldown <= 0) {
          useItem(race, racer, api);
          race.itemsUsed += 1;
        }
      }
    } else {
      stepAI(race, racer, dt);
      if (racer.item && !racer.finished) {
        racer.itemTimer -= dt;
        if (racer.itemTimer <= 0) useItem(race, racer, api);
      }
    }

    racer.dist += racer.speed * dt;

    // Shortcut gates: driving through the narrow lane skips ahead.
    if (!racer.finished && race.track.shortcuts) {
      for (const s of race.track.shortcuts) {
        const gateZ = s.seg * SEG_LEN;
        const at = crossedWorld(racer.prevDist, racer.dist, gateZ, race.length);
        if (at === null) continue;
        const gx = race.mirror ? -s.x : s.x;
        if (Math.abs(racer.x - gx) > s.width + 0.12) continue;
        racer.dist += race.mirror ? s.skip : s.skip;
        if (racer.isPlayer) {
          race.shortcutsTaken += 1;
          race.events.push({ type: 'shortcut', racer });
          addFlash(race, 'SHORTCUT!', '#8ff3ff', 1.2);
          addEffect(race, 'burst', at, racer.x, 0.5);
        }
        break;
      }
    }

    // Lap crossings and the finish line.
    const prevIdx = Math.floor(racer.prevDist / L);
    const newIdx = Math.floor(racer.dist / L);
    if (newIdx > prevIdx && racer.dist >= L) {
      for (let k = prevIdx + 1; k <= newIdx && k <= race.laps; k += 1) {
        const lapTime = race.time - racer.lapStart;
        racer.lapTimes.push(lapTime);
        racer.lastLap = lapTime;
        if (racer.bestLap === null || lapTime < racer.bestLap) racer.bestLap = lapTime;
        racer.lapStart = race.time;
        race.events.push({ type: 'lap', racer, lap: k + 1, lapTime });
        if (racer.isPlayer && k < race.laps) {
          addFlash(race, k === race.laps - 1 ? 'FINAL LAP!' : `LAP ${k + 1}`, '#ffe27a', 1.5);
        }
        if (k >= race.laps && !racer.finished) {
          racer.finished = true;
          racer.finishTime = race.time;
          racer.drifting = false;
          race.events.push({ type: 'finish-line', racer });
          if (racer.isPlayer) {
            race.phase = 'finished';
            updatePositions(race);
            race.results = computeResults(race);
            race.events.push({ type: 'finish' });
          }
        }
      }
    }

    if (racer.dist < race.laps * L) {
      checkPickups(race, racer, racer.prevDist, racer.dist, api);
    }
  }

  resolveRacerContacts(race);
  stepProjectiles(race, dt, api);
  stepItemBoxes(race, dt);

  // Effects and flashes age out.
  for (let i = race.effects.length - 1; i >= 0; i -= 1) {
    race.effects[i].age += dt;
    if (race.effects[i].age >= race.effects[i].life) race.effects.splice(i, 1);
  }
  for (let i = race.flashes.length - 1; i >= 0; i -= 1) {
    race.flashes[i].age += dt;
    if (race.flashes[i].age >= race.flashes[i].life) race.flashes.splice(i, 1);
  }
  if (race.lightning) {
    race.lightning.age += dt;
    if (race.lightning.age >= race.lightning.life) race.lightning = null;
  }

  // Named-corner toast: fire once each time the player crosses into a new corner chunk.
  if (race.phase === 'racing' && race.track.corners && race.track.corners.length) {
    const N = race.segmentCount;
    const playerSeg = Math.floor(((((race.player.dist % L) + L) % L)) / SEG_LEN) % N;
    const chunks = Math.max(1, Math.floor(N / race.track.corners.length));
    const cornerIdx = Math.min(race.track.corners.length - 1, Math.floor(playerSeg / chunks));
    if (cornerIdx !== race.lastCorner) {
      race.lastCorner = cornerIdx;
      race.events.push({ type: 'corner', racer: race.player, name: race.track.corners[cornerIdx] });
    }
  }

  updatePositions(race);
  if (race.phase === 'finished' && race.results) {
    // Keep positions aligned with the finished results table.
    for (const entry of race.results.entries) entry.racer.position = entry.position;
  }
  return race;
}

/** Simple autopilot input for the live title-screen background and play-test driving. */
export function autopilotInput(race) {
  const p = race.player;
  const z = zOf(race, p);
  const curve = curveAtZ(race, z) * 0.6 + curveAtZ(race, z + SEG_LEN * 10) * 0.5;
  const want = clamp(-curve * 0.4, -0.6, 0.6);
  const err = want - p.x;
  const drifting = Math.abs(curve) > 1.15 && p.speed > MAX_SPEED * 0.62 && Math.abs(err) > 0.08;
  return {
    accel: true,
    brake: false,
    left: err < -0.05,
    right: err > 0.05,
    drift: drifting,
    useItem: false,
  };
}

export { STEP };
