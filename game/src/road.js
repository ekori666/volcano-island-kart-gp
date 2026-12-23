// Pseudo-3D road renderer (OutRun-style projection, Canvas 2D): backdrop, curved/hill road
// segments with rumble strips and lane lines, start gantry, roadside props, item boxes,
// boost pads, 8 karts, projectiles, effects and the big foreground player kart.

import {
  CANVAS_W, CANVAS_H, SEG_LEN, DRAW_DISTANCE, ROAD_WIDTH, CAMERA_HEIGHT, FIELD_OF_VIEW,
  MAX_SPEED, FONT_LABEL,
} from './config.js';
import {
  drawBackdrop, drawProp, drawGantry, drawKart, drawItemBox, drawProjectile, drawBoostPad,
} from './art.js';

const W = CANVAS_W;
const H = CANVAS_H;
const CAMERA_DEPTH = 1 / Math.tan(((FIELD_OF_VIEW / 2) * Math.PI) / 180);

const lerp = (a, b, t) => a + (b - a) * t;

/** Project one world point relative to the camera into screen space. */
function projectPoint(out, worldY, camZ, camDX, camY, roadWidth) {
  const z = Math.max(40, camZ);
  const scale = CAMERA_DEPTH / z;
  out.scale = scale;
  out.x = W / 2 + scale * camDX * (W / 2);
  out.y = H / 2 - scale * (worldY - camY) * (H / 2);
  out.w = scale * roadWidth * (W / 2);
  out.z = z;
}

/** Road segment polygon (quad) fill helper. */
function quad(ctx, x1, y1, x2, y2, x3, y3, x4, y4, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

/** Draw the checkered start/finish line across the road for segment 0. */
function drawFinishChecker(ctx, p1, p2) {
  const cols = 14;
  const rows = 3;
  for (let r = 0; r < rows; r += 1) {
    const t0 = r / rows;
    const t1 = (r + 1) / rows;
    for (let c = 0; c < cols; c += 1) {
      const u0 = -1 + (c / cols) * 2;
      const u1 = -1 + ((c + 1) / cols) * 2;
      const x10 = p1.x + u0 * p1.w;
      const x11 = p1.x + u1 * p1.w;
      const x20 = p2.x + u0 * p2.w;
      const x21 = p2.x + u1 * p2.w;
      const y1a = lerp(p1.y, p2.y, t0);
      const y1b = lerp(p1.y, p2.y, t1);
      quad(ctx, lerp(x10, x20, t0), y1a, lerp(x11, x21, t0), y1a, lerp(x11, x21, t1), y1b, lerp(x10, x20, t1), y1b,
        (r + c) % 2 === 0 ? '#fff6e8' : '#1b1328');
    }
  }
}

/** Small name plate above a rival kart. */
function drawNameTag(ctx, racer, cx, cy, fontSize, isTarget) {
  const text = racer.name;
  const weight = racer.position === 1 ? 'AHEAD' : racer.role;
  ctx.font = `700 ${fontSize}px ${FONT_LABEL}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = Math.max(ctx.measureText(text).width, fontSize * 1.6) + fontSize * 0.9;
  const th = fontSize * 1.35;
  ctx.fillStyle = 'rgba(14,10,26,0.84)';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(cx - tw / 2, cy - th, tw, th, th * 0.32) : ctx.rect(cx - tw / 2, cy - th, tw, th);
  ctx.fill();
  ctx.strokeStyle = isTarget ? '#ffe27a' : racer.color;
  ctx.lineWidth = Math.max(1.5, fontSize * 0.12);
  ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.fillText(text, cx, cy - th * 0.52);
  return weight;
}

/** Draw one world-anchored effect (boom, poof, pick ring, burst, dust). */
function drawEffect(ctx, effect, x, baseY, s, time) {
  const t = Math.min(1, effect.age / effect.life);
  const fade = 1 - t;
  ctx.save();
  if (effect.type === 'boom') {
    const r = s * (0.35 + t * 1.15);
    const g = ctx.createRadialGradient(x, baseY - r * 0.35, 2, x, baseY - r * 0.35, r);
    g.addColorStop(0, `rgba(255,250,200,${0.9 * fade})`);
    g.addColorStop(0.4, `rgba(255,170,40,${0.85 * fade})`);
    g.addColorStop(0.75, `rgba(255,70,15,${0.6 * fade})`);
    g.addColorStop(1, 'rgba(255,60,10,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, baseY - r * 0.35, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,240,190,${0.9 * fade})`;
    ctx.lineWidth = Math.max(2, s * 0.07 * fade);
    ctx.beginPath();
    ctx.ellipse(x, baseY, r * 1.25, r * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2 + time;
      ctx.fillStyle = `rgba(90,70,90,${0.5 * fade})`;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.9, baseY - r * 0.5 - Math.sin(a) * r * 0.5, r * (0.2 + 0.15 * (k % 2)), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect.type === 'poof') {
    const r = s * (0.16 + t * 0.34);
    for (let k = 0; k < 4; k += 1) {
      ctx.fillStyle = k % 2 === 0 ? `rgba(255,230,170,${0.8 * fade})` : `rgba(255,140,60,${0.7 * fade})`;
      ctx.beginPath();
      ctx.arc(x + (k - 1.5) * r * 0.5, baseY - r * 0.5 - k * r * 0.15, r * (1 - k * 0.12), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect.type === 'pickRing') {
    const r = s * (0.22 + t * 0.6);
    ctx.strokeStyle = `rgba(255,225,110,${0.9 * fade})`;
    ctx.lineWidth = Math.max(2, s * 0.05 * fade);
    ctx.beginPath();
    ctx.ellipse(x, baseY - r * 0.2, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(120,240,255,${0.7 * fade})`;
    ctx.beginPath();
    ctx.ellipse(x, baseY - r * 0.3, r * 0.65, r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (effect.type === 'burst') {
    const r = s * (0.25 + t * 0.9);
    const g = ctx.createRadialGradient(x, baseY - r * 0.4, 2, x, baseY - r * 0.4, r);
    g.addColorStop(0, `rgba(255,250,210,${0.95 * fade})`);
    g.addColorStop(0.5, `rgba(255,200,70,${0.65 * fade})`);
    g.addColorStop(1, 'rgba(255,150,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, baseY - r * 0.4, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (effect.type === 'dust') {
    ctx.fillStyle = `rgba(220,180,130,${0.4 * fade})`;
    ctx.beginPath();
    ctx.arc(x, baseY - t * s * 0.25, s * (0.08 + t * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Render the whole race world for the player camera (HUD is drawn separately). */
export function renderWorld(ctx, race) {
  const track = race.track;
  const pal = track.palette;
  const time = race.skyTime;
  const player = race.player;
  const L = race.length;
  const N = race.segmentCount;
  const segments = track.segments;

  const playerZ = ((player.dist % L) + L) % L;
  const baseIndex = Math.floor(playerZ / SEG_LEN) % N;
  const basePercent = (playerZ % SEG_LEN) / SEG_LEN;
  const baseSeg = segments[baseIndex];
  const playerY = lerp(baseSeg.p1.world.y, baseSeg.p2.world.y, basePercent);
  const camY = playerY + CAMERA_HEIGHT;
  const camXBase = player.x * ROAD_WIDTH;

  ctx.save();
  if (race.shake > 0.2) {
    ctx.translate(Math.sin(time * 91) * race.shake * 0.7, Math.cos(time * 77) * race.shake * 0.5);
  }

  // Backdrop.
  const mirror = !!race.mirror;
  const parallax = -(player.x * 55 + (mirror ? -(baseSeg.curve || 0) : (baseSeg.curve || 0)) * 26);
  drawBackdrop(ctx, track, time, parallax);

  // Project every visible segment once.
  const projected = new Array(DRAW_DISTANCE + 1);
  let curveX = 0;
  let curveDX = -(baseSeg.curve * basePercent);
  for (let n = 0; n <= DRAW_DISTANCE; n += 1) {
    const seg = segments[(baseIndex + n) % N];
    const p1 = { screen: {} };
    const p2 = { screen: {} };
    const z1 = (n - basePercent) * SEG_LEN;
    const z2 = (n + 1 - basePercent) * SEG_LEN;
    projectPoint(p1.screen, seg.p1.world.y, z1, curveX - camXBase, camY, ROAD_WIDTH);
    projectPoint(p2.screen, seg.p2.world.y, z2, curveX + curveDX - camXBase, camY, ROAD_WIDTH);
    projected[n] = { seg, it: p1.screen, ot: p2.screen, xAt: curveX, dxAt: curveDX, z1, n };
    curveX += curveDX;
    curveDX += mirror ? -seg.curve : seg.curve;
  }

  // Road, far to near.
  for (let n = DRAW_DISTANCE; n >= 0; n -= 1) {
    const pr = projected[n];
    const seg = pr.seg;
    const it = pr.it;
    const ot = pr.ot;
    if (pr.z1 <= 24 || ot.y >= it.y - 0.5 && n > 2) {
      if (pr.z1 <= 24) continue;
    }
    if (it.w <= 0 || ot.w <= 0) continue;
    const yTop = Math.min(it.y, ot.y);
    const yBot = Math.max(it.y, ot.y);
    if (yBot < -40 || yTop > H + 40) continue;

    // Terrain fill: dark neutral shoulder, never reads as road surface.
    ctx.fillStyle = '#15151d';
    ctx.fillRect(0, ot.y, W, Math.max(1, it.y - ot.y + 1));

    // Rumble strips (red/white kerbs).
    const rumble = seg.index % 2 === 0 ? '#e8302a' : '#f2efe6';
    quad(ctx,
      ot.x - ot.w * 1.02, ot.y, ot.x + ot.w * 1.02, ot.y,
      it.x + it.w * 1.02, it.y, it.x - it.w * 1.02, it.y, rumble);
    // Thin black gap between kerb and road.
    quad(ctx,
      ot.x - ot.w * 1.01, ot.y, ot.x + ot.w * 1.01, ot.y,
      it.x + it.w * 1.01, it.y, it.x - it.w * 1.01, it.y, '#0c0a12');

    // Road surface (asphalt).
    const asphalt = seg.index % 2 === 0 ? '#2e2e38' : '#272731';
    quad(ctx,
      ot.x - ot.w, ot.y, ot.x + ot.w, ot.y,
      it.x + it.w, it.y, it.x - it.w, it.y,
      asphalt);
    // Asphalt texture: subtle speckles.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ot.x - ot.w, ot.y);
    ctx.lineTo(ot.x + ot.w, ot.y);
    ctx.lineTo(it.x + it.w, it.y);
    ctx.lineTo(it.x - it.w, it.y);
    ctx.closePath();
    ctx.clip();
    for (let k = 0; k < 16; k += 1) {
      const h = (Math.imul(seg.index * 31 + k * 17, 2654435761) >>> 0) / 4294967296;
      const v = (Math.imul(seg.index * 13 + k * 29, 40503) >>> 0) / 4294967296;
      const px = ot.x + (it.x - ot.x) * v + (h - 0.5) * ot.w * 0.5;
      const py = ot.y + (it.y - ot.y) * v;
      ctx.globalAlpha = 0.05 + h * 0.08;
      ctx.fillStyle = h > 0.5 ? '#ffffff' : '#000000';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.8, ot.w * 0.008 * (0.6 + h)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Edge lines.
    const edgeW = Math.max(1, 0.035);
    quad(ctx,
      ot.x - ot.w * 0.97, ot.y, ot.x - ot.w * (0.97 - edgeW), ot.y,
      it.x - it.w * (0.97 - edgeW), it.y, it.x - it.w * 0.97, it.y, pal.edge);
    quad(ctx,
      ot.x + ot.w * (0.97 - edgeW), ot.y, ot.x + ot.w * 0.97, ot.y,
      it.x + it.w * 0.97, it.y, it.x + it.w * (0.97 - edgeW), it.y, pal.edge);

    // Dashed lane dividers + bright white centre dash.
    if (seg.index % 10 < 5) {
      for (const laneOff of [-0.34, 0, 0.34]) {
        const col = laneOff === 0 ? '#f4f0e6' : pal.lane;
        quad(ctx,
          ot.x + ot.w * (laneOff - 0.016), ot.y, ot.x + ot.w * (laneOff + 0.016), ot.y,
          it.x + it.w * (laneOff + 0.016), it.y, it.x + it.w * (laneOff - 0.016), it.y, col);
      }
    }

    if (seg.start) drawFinishChecker(ctx, it, ot);

    if (seg.pad) {
      drawBoostPad(ctx, ot.x, ot.y, ot.w, it.x, it.y, it.w, time, pal);
    }

    // Distance haze toward the horizon.
    const fog = Math.pow(n / DRAW_DISTANCE, 2.1) * 0.62;
    if (fog > 0.02) {
      ctx.globalAlpha = fog;
      ctx.fillStyle = pal.fog;
      ctx.fillRect(0, ot.y, W, Math.max(1, it.y - ot.y + 1));
      ctx.globalAlpha = 1;
    }
  }

  // Gather every object (props, gantry, boxes, projectiles, rivals, effects) sorted far to near.
  const objects = [];

  const place = (dAhead) => {
    if (dAhead < 0 || dAhead > DRAW_DISTANCE * SEG_LEN) return null;
    const n = Math.floor(dAhead / SEG_LEN);
    const frac = dAhead / SEG_LEN - n;
    const pr = projected[n];
    if (!pr || pr.z1 <= 24) return null;
    return {
      x: lerp(pr.it.x, pr.ot.x, frac),
      y: lerp(pr.it.y, pr.ot.y, frac),
      w: lerp(pr.it.w, pr.ot.w, frac),
    };
  };

  // Static props on segments.
  for (let n = 0; n <= DRAW_DISTANCE; n += 1) {
    const pr = projected[n];
    if (pr.z1 <= 40) continue;
    // Shortcut gate sign.
    if (pr.seg.shortcut) {
      const sc = pr.seg.shortcut;
      const so = mirror ? -sc.x : sc.x;
      let baseX = pr.it.x + so * pr.it.w;
      const size = pr.it.w * 0.5;
      if (size >= 2.5) {
        const drawX = Math.max(size + 20, Math.min(W - size - 20, baseX));
        objects.push({ depth: pr.z1, draw: () => {
          ctx.save();
          ctx.translate(drawX, pr.it.y);
          ctx.scale(size / 40, size / 40);
          ctx.fillStyle = 'rgba(20,40,80,0.85)';
          ctx.fillRect(-30, -24, 60, 40);
          ctx.strokeStyle = '#8ff3ff';
          ctx.lineWidth = 3;
          ctx.strokeRect(-30, -24, 60, 40);
          ctx.fillStyle = '#8ff3ff';
          ctx.font = '700 7px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('SHORTCUT', 0, -10);
          // chevron
          ctx.beginPath();
          ctx.moveTo(-12, 4);
          ctx.lineTo(0, -6);
          ctx.lineTo(12, 4);
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#ffe14a';
          ctx.stroke();
          ctx.restore();
        } });
      }
    }

    const sprites = pr.seg.sprites;
    if (sprites.length === 0) continue;
    for (let s = 0; s < sprites.length; s += 1) {
      const sprite = sprites[s];
      const so = mirror ? -sprite.offset : sprite.offset;
      const baseX = pr.it.x + so * pr.it.w;
      const depth = pr.z1;
      if (sprite.type === 'gantry') {
        objects.push({ depth, draw: () => drawGantry(ctx, pr.it.x, pr.it.y, pr.it.w, track, time) });
      } else {
        const size = pr.it.w * sprite.scale;
        if (size < 2.5) continue;
        if (baseX < -size * 6 || baseX > W + size * 6) continue;
        objects.push({
          depth,
          draw: () => drawProp(ctx, sprite.type, baseX, pr.it.y, size, sprite.seed, pal, time, track.night),
        });
      }
    }
  }

  // Item boxes.
  for (const box of race.boxes) {
    if (!box.active) continue;
    const wz = box.seg * SEG_LEN;
    let d = ((wz - playerZ) % L + L) % L;
    if (d < 320 || d > DRAW_DISTANCE * SEG_LEN - 1200) continue;
    const pr = place(d);
    if (!pr || pr.w <= 0) continue;
    const x = pr.x + box.x * pr.w;
    const size = Math.max(8, Math.min(56, pr.w * 0.12));
    const depth = d;
    objects.push({ depth, draw: () => drawItemBox(ctx, x, pr.y, size, time, pal) });
  }

  // Projectiles.
  for (const proj of race.projectiles) {
    let d = ((proj.z - playerZ) % L + L) % L;
    if (d > L / 2) d -= L;
    if (d < 0 || d > DRAW_DISTANCE * SEG_LEN) continue;
    if (d < 130) continue;
    const pr = place(d);
    if (!pr || pr.w <= 0) continue;
    const x = pr.x + proj.x * pr.w;
    const size = Math.max(9, Math.min(100, pr.w * (proj.type === 'peel' ? 0.3 : 0.28)));
    const depth = d;
    objects.push({ depth, draw: () => drawProjectile(ctx, proj, x, pr.y, size, time, pal) });
  }

  // World-anchored effects.
  for (const effect of race.effects) {
    let d = ((effect.z - playerZ) % L + L) % L;
    if (d > L / 2) d -= L;
    if (d < 40 || d > DRAW_DISTANCE * SEG_LEN * 0.7) continue;
    const pr = place(d);
    if (!pr || pr.w <= 0) continue;
    const ex = pr.x + effect.x * pr.w;
    const size = pr.w;
    const depth = d;
    objects.push({ depth, draw: () => drawEffect(ctx, effect, ex, pr.y, size, time) });
  }

  // Rival karts.
  const nameTags = [];
  for (const racer of race.racers) {
    if (racer.isPlayer) continue;
    const rz = ((racer.dist % L) + L) % L;
    let d = ((rz - playerZ) % L + L) % L;
    if (d > L / 2) d -= L;
    if (d < 230 || d > DRAW_DISTANCE * SEG_LEN - 400) continue;
    const pr = place(d);
    if (!pr || pr.w <= 0) continue;
    const x = pr.x + racer.x * pr.w;
    const kartW = Math.max(10, Math.min(430, pr.w * 0.235));
    const depth = d;
    const close = d < 4200;
    objects.push({
      depth,
      draw: () => {
        drawKart(ctx, x, pr.y, kartW, racer, {
          boost: racer.boostTimer > 0 ? 1 : 0,
          drift: racer.drifting ? 1 : 0,
          tilt: racer.drifting ? -racer.driftDir * 0.08 : 0,
          spin: racer.spinTimer > 0 ? 1 - racer.spinTimer / 1.15 : 0,
          spinDir: racer.spinDir,
          star: racer.starTimer > 0 ? 1 : 0,
          shrink: racer.shrinkTimer > 0 ? 0.6 : 1,
          night: track.night,
          underglow: track.night,
          blink: racer.graceTimer > 0.95 ? racer.graceTimer : 0,
          time,
        });
        if (close && !race.hideTags) {
          const fs = Math.max(11, Math.min(20, pr.w * 0.05));
          nameTags.push({ racer, x, y: pr.y - kartW * 1.08, fs, target: racer.position === player.position - 1 });
        }
      },
    });
  }

  objects.sort((a, b) => b.depth - a.depth);
  for (let i = 0; i < objects.length; i += 1) objects[i].draw();

  // Name tags drawn last so item boxes/scenery never clip them.
  for (const t of nameTags) drawNameTag(ctx, t.racer, t.x, t.y, t.fs, t.target);

  // Ambient motes: lava embers at sunset/night, sea sparkle by day.
  drawAmbient(ctx, track, time, playerZ);

  // Slipstream wind lines when drafting.
  if (race.player.slipstream > 0.35) {
    ctx.save();
    const a = Math.min(1, (race.player.slipstream - 0.35) / 0.65);
    ctx.globalAlpha = a * 0.8;
    ctx.strokeStyle = '#bfe9ff';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      const y = 520 + i * 28 + Math.sin(time * 8 + i) * 6;
      const x0 = 560 + i * 18;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + 120 + i * 10, y + Math.sin(time * 6 + i) * 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Big foreground player kart.
  drawPlayerKart(ctx, race, time, pal);

  // Lightning flash overlay from Storm Spark.
  if (race.lightning) {
    const t = race.lightning.age / race.lightning.life;
    ctx.fillStyle = `rgba(190,230,255,${0.28 * (1 - t)})`;
    ctx.fillRect(0, 0, W, H);
    if (t < 0.45) {
      ctx.strokeStyle = `rgba(235,248,255,${0.9 * (1 - t * 2)})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      let lx = 180;
      let ly = 0;
      ctx.moveTo(lx, ly);
      for (let k = 0; k < 9; k += 1) {
        lx += 70 + Math.sin(k * 3.3 + time * 40) * 46;
        ly += 62;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** Floating embers (sunset/night) or drifting sea spray (day). */
function drawAmbient(ctx, track, time, playerZ) {
  if (track.night || track.skyType === 'sunset') {
    ctx.save();
    for (let i = 0; i < 26; i += 1) {
      const seed = i * 131;
      const x = ((Math.sin(seed) * 0.5 + 0.5) * W + time * (18 + (i % 5) * 9)) % W;
      const y = H - ((time * (36 + (i % 7) * 14) + i * 53) % (H * 0.75));
      const r = 1.6 + (i % 3) * 1.1;
      ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(time * 2 + i));
      ctx.fillStyle = i % 3 === 0 ? '#ffe27a' : '#ff8a2a';
      ctx.beginPath();
      ctx.arc(x, y + Math.sin(time * 1.4 + i) * 9, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    ctx.save();
    for (let i = 0; i < 14; i += 1) {
      const x = ((i * 173 + time * 26) % (W + 80)) - 40;
      const y = 200 + (i % 5) * 62 + Math.sin(time * 1.8 + i) * 12;
      ctx.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(time * 2 + i));
      ctx.fillStyle = '#f2fdff';
      ctx.beginPath();
      ctx.ellipse(x, y, 2.4, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The large player kart with drift tilt, boost flames, drift smoke and speed lines. */
function drawPlayerKart(ctx, race, time, pal) {
  const p = race.player;
  const ratio = Math.min(1.25, p.speed / MAX_SPEED);
  const boost = p.boostTimer > 0;
  const bounce = Math.sin(time * 26) * (1.2 + ratio * 2.2) + (race.track.segmentCount ? 0 : 0);
  const cx = W / 2 + p.x * 46 + (p.steer || 0) * 22;
  const baseY = H - 56 + bounce;
  const width = 276 + (boost ? 12 : 0) + ratio * 6;
  const tilt = -(p.steer || 0) * 0.075 - (p.drifting ? p.driftDir * 0.085 : 0);

  // Drift smoke behind the rear tires.
  if (p.drifting || (Math.abs(p.x) > 1.02 && p.speed > 1200)) {
    for (let k = 0; k < 7; k += 1) {
      const ph = (time * 2.4 + k / 7) % 1;
      const side = k % 2 === 0 ? -1 : 1;
      const sx = cx + side * width * 0.43 + side * ph * 36;
      const sy = baseY - 12 - ph * 56;
      ctx.fillStyle = p.drifting ? `rgba(255,240,215,${0.4 * (1 - ph)})` : `rgba(214,170,120,${0.45 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 12 + ph * 26, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Speed lines when fast or boosting.
  if ((boost || ratio > 0.82) && race.phase !== 'countdown') {
    const strength = boost ? 1 : (ratio - 0.82) / 0.18;
    ctx.save();
    ctx.strokeStyle = boost ? `rgba(255,230,150,${0.55 * strength})` : `rgba(255,255,255,${0.32 * strength})`;
    ctx.lineWidth = 3;
    for (let k = 0; k < 18; k += 1) {
      const a = (k / 18) * Math.PI * 2 + time * (boost ? 1.6 : 0.6);
      const r0 = 300 + ((time * 520 + k * 97) % 240);
      const r1 = r0 + 110 + (boost ? 80 : 0);
      const cx0 = W / 2 + Math.cos(a) * r0 * 1.35;
      const cy0 = 400 + Math.sin(a) * r0 * 0.72;
      const cx1 = W / 2 + Math.cos(a) * r1 * 1.35;
      const cy1 = 400 + Math.sin(a) * r1 * 0.72;
      if (cy0 < 470 && Math.abs(cx0 - W / 2) < 120) continue;
      ctx.beginPath();
      ctx.moveTo(cx0, cy0);
      ctx.lineTo(cx1, cy1);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawKart(ctx, cx, baseY, width, p, {
    boost: boost ? 1 : 0,
    drift: p.drifting ? 1 : 0,
    tilt,
    spin: p.spinTimer > 0 ? 1 - p.spinTimer / 1.15 : 0,
    spinDir: p.spinDir,
    star: p.starTimer > 0 ? 1 : 0,
    shrink: p.shrinkTimer > 0 ? 0.62 : 1,
    night: race.track.night,
    underglow: race.track.night,
    blink: p.graceTimer > 0.95 ? p.graceTimer : 0,
    time,
  });

  // Collision flash.
  if (p.hitFlash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${p.hitFlash * 0.9})`;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - width * 0.45, width * 0.62, width * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return pal;
}

/** Export for tests and staging: the camera depth used by the projection. */
export const ROAD_CAMERA_DEPTH = CAMERA_DEPTH;
