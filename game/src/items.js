// The 8 items: weighted item-box rolls (comeback friendly), item use, and projectile
// stepping (coconut peel traps, homing conch, lava bomb), plus item box respawn timers.
// Race-level physics callbacks (crossing check, spin, effects) arrive through `api`.

import { MAX_SPEED, SEG_LEN } from './config.js';
import { ITEMS } from './data.js';

/** Item ids in display order (matches ITEMS). */
export const ITEM_IDS = ITEMS.map((item) => item.id);

/** The item definition for an id. */
export function itemDef(id) {
  return ITEMS.find((item) => item.id === id) || ITEMS[0];
}

/** Did [prevDist, newDist] pass the world position worldZ? Returns the crossed distance or null. */
export function crossedWorld(prevDist, newDist, worldZ, trackLength) {
  if (newDist <= prevDist) return null;
  const k = Math.floor((newDist - worldZ) / trackLength);
  const at = worldZ + k * trackLength;
  return prevDist < at && at <= newDist ? at : null;
}

/** Weighted item roll: racers further back get stronger comeback items. */
export function rollItem(race, racer) {
  const weights = {
    1: { turbo: 1, peel: 2, shell: 1, star: 1, bolt: 1, bomb: 2, ghost: 1, triple: 1, tripleShell: 1, starShield: 1, banana: 2, lightning: 1 },
    2: { turbo: 2, peel: 1.5, shell: 2, star: 1, bolt: 1.2, bomb: 2, ghost: 1.2, triple: 1.4, tripleShell: 1.6, starShield: 1.2, banana: 1.5, lightning: 1.2 },
    3: { turbo: 3, peel: 1, shell: 2, star: 1.5, bolt: 1.5, bomb: 1.4, ghost: 1.6, triple: 1.8, tripleShell: 2, starShield: 1.6, banana: 1, lightning: 1.6 },
    4: { turbo: 4, peel: 0.8, shell: 2, star: 2.4, bolt: 2, bomb: 1.1, ghost: 2.2, triple: 2.4, tripleShell: 2.2, starShield: 2.6, banana: 0.8, lightning: 2.2 },
  };
  const tier = racer.position <= 1 ? 1 : racer.position <= 3 ? 2 : racer.position <= 5 ? 3 : 4;
  const table = weights[tier];
  const total = ITEM_IDS.reduce((n, id) => n + table[id], 0);
  let r = race.rng() * total;
  for (const id of ITEM_IDS) {
    r -= table[id];
    if (r <= 0) return id;
  }
  return ITEM_IDS[ITEM_IDS.length - 1];
}

/** Check item box rows and boost pads a racer just drove through. */
export function checkPickups(race, racer, prevDist, newDist, api) {
  if (racer.finished) return;
  for (const box of race.boxes) {
    if (!box.active) continue;
    const at = crossedWorld(prevDist, newDist, box.seg * SEG_LEN, race.length);
    if (at === null) continue;
    if (Math.abs(racer.x - box.x) > 0.27) continue;
    box.active = false;
    box.timer = 4.5;
    if (!racer.item) {
      racer.item = rollItem(race, racer);
      racer.itemTimer = 1.1 + race.rng() * 2.2;
      race.events.push({ type: 'pickup', racer, item: racer.item });
      api.effect(race, 'pickRing', box.seg * SEG_LEN, box.x, 0.45);
    } else {
      race.events.push({ type: 'box-break', racer });
    }
  }
  for (const pad of race.pads) {
    const at = crossedWorld(prevDist, newDist, pad.seg * SEG_LEN, race.length);
    if (at === null) continue;
    if (Math.abs(racer.x - pad.x) > 0.46) continue;
    if (racer.spinTimer > 0) continue;
    racer.boostTimer = Math.max(racer.boostTimer, 1.05);
    race.events.push({ type: 'pad', racer });
    api.effect(race, 'pickRing', pad.seg * SEG_LEN, pad.x, 0.4);
  }
}

/** Use the racer's held item (called for the player on key press, and by AI on a timer). */
export function useItem(race, racer, api) {
  if (!racer.item || racer.finished) return;
  const id = racer.item;
  racer.item = null;
  racer.itemCooldown = 0.35;
  race.events.push({ type: 'item', racer, item: id });
  const zNow = api.zOf(race, racer);

  if (id === 'turbo') {
    racer.boostTimer = Math.max(racer.boostTimer, 2.0);
    api.effect(race, 'burst', zNow, racer.x, 0.6);
  } else if (id === 'peel') {
    race.projectiles.push({ type: 'peel', z: (zNow - 200 + race.length) % race.length, x: racer.x, owner: racer.index, life: 45, age: 0 });
  } else if (id === 'shell') {
    let target = null;
    let bestAhead = race.length;
    for (const other of race.racers) {
      if (other === racer || other.finished) continue;
      const d = api.forwardDist(racer.dist, other.dist);
      if (d > 0 && d < race.length / 2 && d < bestAhead) {
        bestAhead = d;
        target = other;
      }
    }
    if (!target) target = race.racers.find((r) => r !== racer && !r.finished) || race.racers.find((r) => r !== racer);
    race.projectiles.push({
      type: 'shell', z: (zNow + 160) % race.length, x: racer.x, owner: racer.index,
      targetId: target ? target.id : null, speed: Math.max(racer.speed + 3200, MAX_SPEED * 1.18), life: 10, age: 0,
    });
  } else if (id === 'star') {
    racer.starTimer = Math.max(racer.starTimer, 4.2);
    racer.boostTimer = Math.max(racer.boostTimer, 0.5);
    api.effect(race, 'burst', zNow, racer.x, 0.7);
  } else if (id === 'bolt') {
    let hitAny = false;
    for (const other of race.racers) {
      if (other === racer || other.finished) continue;
      if (other.starTimer > 0) continue;
      other.shrinkTimer = Math.max(other.shrinkTimer, 2.9);
      other.speed *= 0.85;
      hitAny = true;
    }
    race.lightning = { age: 0, life: 0.9, active: hitAny };
    race.events.push({ type: 'bolt', racer, hitAny });
  } else if (id === 'ghost') {
    racer.ghostTimer = Math.max(racer.ghostTimer, 4.0);
    racer.boostTimer = Math.max(racer.boostTimer, 1.2);
    api.effect(race, 'burst', zNow, racer.x, 0.7);
  } else if (id === 'triple') {
    racer.boostTimer = Math.max(racer.boostTimer, 3.0);
    api.effect(race, 'burst', zNow, racer.x, 0.6);
  } else if (id === 'tripleShell') {
    let target = null;
    let bestAhead = race.length;
    for (const other of race.racers) {
      if (other === racer || other.finished) continue;
      const d = api.forwardDist(racer.dist, other.dist);
      if (d > 0 && d < race.length / 2 && d < bestAhead) {
        bestAhead = d;
        target = other;
      }
    }
    if (!target) target = race.racers.find((r) => r !== racer && !r.finished) || race.racers.find((r) => r !== racer);
    for (let k = 0; k < 3; k += 1) {
      race.projectiles.push({
        type: 'shell', z: (zNow + 120 + k * 90) % race.length, x: racer.x, owner: racer.index,
        targetId: target ? target.id : null, speed: Math.max(racer.speed + 3000, MAX_SPEED * 1.16), life: 10, age: 0,
      });
    }
    api.effect(race, 'burst', zNow, racer.x, 0.6);
  } else if (id === 'starShield') {
    racer.starTimer = Math.max(racer.starTimer, 4.6);
    racer.boostTimer = Math.max(racer.boostTimer, 0.9);
    api.effect(race, 'burst', zNow, racer.x, 0.8);
  } else if (id === 'banana') {
    race.projectiles.push({ type: 'peel', z: (zNow - 180 + race.length) % race.length, x: racer.x, owner: racer.index, life: 50, age: 0 });
    api.effect(race, 'burst', zNow, racer.x, 0.4);
  } else if (id === 'lightning') {
    let hitAny = false;
    for (const other of race.racers) {
      if (other === racer || other.finished) continue;
      if (other.starTimer > 0 || other.ghostTimer > 0) continue;
      other.shrinkTimer = Math.max(other.shrinkTimer, 3.4);
      other.speed *= 0.78;
      hitAny = true;
    }
    race.lightning = { age: 0, life: 1.1, active: hitAny };
    race.events.push({ type: 'bolt', racer, hitAny });
    api.effect(race, 'burst', zNow, racer.x, 0.7);
  } else if (id === 'bomb') {
    race.projectiles.push({
      type: 'bomb', z: (zNow + 620) % race.length, x: racer.x, owner: racer.index,
      fuse: 1.05, life: 1.05, age: 0, vz: racer.speed * 0.6,
    });
  }
}

/** Advance every in-flight projectile and resolve hits. */
export function stepProjectiles(race, dt, api) {
  const L = race.length;
  for (let i = race.projectiles.length - 1; i >= 0; i -= 1) {
    const proj = race.projectiles[i];
    proj.age += dt;
    let dead = false;

    if (proj.type === 'peel') {
      proj.life -= dt;
      if (proj.life <= 0) dead = true;
      if (!dead) {
        for (const racer of race.racers) {
          if (racer.finished || racer.spinTimer > 0) continue;
          if (api.crossed(racer.prevDist, racer.dist, proj.z, L) === null) continue;
          if (Math.abs(racer.x - proj.x) > 0.27) continue;
          if (api.spin(racer, 'peel')) {
            api.effect(race, 'poof', proj.z, proj.x, 0.45);
            dead = true;
            break;
          }
        }
      }
    } else if (proj.type === 'shell') {
      proj.life -= dt;
      if (proj.life <= 0) dead = true;
      if (!dead) {
        proj.z = (proj.z + proj.speed * dt) % L;
        let target = race.racers.find((r) => r.id === proj.targetId && !r.finished);
        if (!target) {
          let best = L;
          for (const other of race.racers) {
            if (other.index === proj.owner || other.finished) continue;
            const d = api.forwardDist(proj.z, api.zOf(race, other));
            if (d < best) {
              best = d;
              target = other;
            }
          }
        }
        if (target) {
          const dx = target.x - proj.x;
          proj.x += Math.max(-1, Math.min(1, dx)) * Math.min(1, 3.4 * dt);
          const d = api.forwardDist(proj.z, api.zOf(race, target));
          if (d < 330 || d > L - 420) {
            if (api.spin(target, 'shell')) api.effect(race, 'poof', proj.z, proj.x, 0.5);
            dead = true;
          }
        }
        if (!dead) {
          for (const other of race.racers) {
            if (other.index === proj.owner || other.finished || other.spinTimer > 0) continue;
            const d = api.forwardDist(proj.z, api.zOf(race, other));
            if (d < 240 && Math.abs(proj.x - other.x) < 0.3) {
              if (api.spin(other, 'shell')) api.effect(race, 'poof', proj.z, proj.x, 0.5);
              dead = true;
              break;
            }
          }
        }
      }
    } else if (proj.type === 'bomb') {
      proj.fuse -= dt;
      proj.life = Math.max(0, proj.fuse);
      proj.z = (proj.z + proj.vz * dt) % L;
      proj.vz *= Math.pow(0.55, dt);
      if (proj.fuse <= 0) {
        for (const racer of race.racers) {
          if (racer.finished || racer.index === proj.owner) continue;
          const dAhead = api.forwardDist(proj.z, api.zOf(race, racer));
          const dBehind = api.forwardDist(api.zOf(race, racer), proj.z);
          if ((dAhead < 560 || dBehind < 240) && Math.abs(racer.x - proj.x) < 0.66) {
            api.spin(racer, 'bomb');
          }
        }
        api.effect(race, 'boom', proj.z, proj.x, 0.75);
        race.events.push({ type: 'explosion', x: proj.x, z: proj.z });
        if (api.forwardDist(api.zOf(race, race.player), proj.z) < 2600) race.shake = Math.max(race.shake, 9);
        dead = true;
      }
    }

    if (dead) race.projectiles.splice(i, 1);
  }
}

/** Reactivate item boxes after their respawn timer. */
export function stepItemBoxes(race, dt) {
  for (const box of race.boxes) {
    if (box.active) continue;
    box.timer -= dt;
    if (box.timer <= 0) {
      box.active = true;
      box.timer = 0;
    }
  }
}
