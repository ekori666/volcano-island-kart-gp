// Procedural art for Volcano Island Kart GP: the parallax sky backdrop (volcano, sun/moon,
// sea, mountains, hot-air balloons, birds), every roadside prop, the start gantry, rear-view
// karts, item boxes, projectiles and the item icons. All drawing is Canvas 2D paths; no images.

import { CANVAS_W, CANVAS_H, FONT_LABEL } from './config.js';

/** Rounded rectangle path helper. */
function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/** Deterministic pseudo random for decorative scatter (0..1). */
function rnd(a, b) {
  let h = (Math.imul(a | 0, 2654435761) + Math.imul(b | 0, 40503)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

// Pre-scattered sky decoration.
const STARS = Array.from({ length: 110 }, (_, i) => ({ x: rnd(i, 1) * CANVAS_W, y: rnd(i, 2) * 330, r: 0.7 + rnd(i, 3) * 1.9, p: rnd(i, 4) * 6.28 }));
const CLOUDS = Array.from({ length: 7 }, (_, i) => ({ x: rnd(i, 11) * (CANVAS_W + 300), y: 60 + rnd(i, 12) * 170, s: 0.7 + rnd(i, 13) * 0.9, v: 4 + rnd(i, 14) * 8, d: rnd(i, 15) }));

const HORIZON_Y = 350;

/** Parallax sky, sun or moon, clouds, mountains, sea, volcano and sky traffic. */
export function drawBackdrop(ctx, track, time, parallaxX) {
  const pal = track.palette;
  const px = parallaxX || 0;

  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 40);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.52, pal.skyMid);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, HORIZON_Y + 60);

  if (track.night) {
    for (let i = 0; i < STARS.length; i += 1) {
      const s = STARS[i];
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.6 + s.p));
      ctx.globalAlpha = tw;
      ctx.fillStyle = i % 7 === 0 ? '#ffd9a0' : '#e9e4ff';
      ctx.beginPath();
      ctx.arc((s.x + px * 0.12 + CANVAS_W) % CANVAS_W, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun, moon or bright day disc.
  if (track.skyType === 'sunset') {
    const sx = 955 + px * 0.25;
    const sy = 248;
    const glow = ctx.createRadialGradient(sx, sy, 20, sx, sy, 260);
    glow.addColorStop(0, 'rgba(255,224,130,0.85)');
    glow.addColorStop(0.35, 'rgba(255,150,70,0.42)');
    glow.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 270, sy - 270, 540, 540);
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(sx, sy, 86, 0, Math.PI * 2);
    ctx.fill();
    // Striped retro sun bands.
    ctx.fillStyle = 'rgba(255,154,70,0.55)';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(sx - 90, sy + 22 + i * 16, 180, 5 + i * 1.6);
  } else if (track.skyType === 'day') {
    const sx = 1050 + px * 0.2;
    const sy = 118;
    const glow = ctx.createRadialGradient(sx, sy, 12, sx, sy, 190);
    glow.addColorStop(0, 'rgba(255,247,190,0.95)');
    glow.addColorStop(0.4, 'rgba(255,240,150,0.4)');
    glow.addColorStop(1, 'rgba(255,240,160,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(sx, sy, 58, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const mx = 1020 + px * 0.22;
    const my = 122;
    const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 180);
    glow.addColorStop(0, 'rgba(240,230,255,0.7)');
    glow.addColorStop(0.4, 'rgba(150,120,255,0.28)');
    glow.addColorStop(1, 'rgba(120,90,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 190, my - 190, 380, 380);
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(mx, my, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath();
    ctx.arc(mx + 20, my - 12, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft clouds.
  for (let i = 0; i < CLOUDS.length; i += 1) {
    const c = CLOUDS[i];
    const cx = ((c.x + time * c.v + px * 0.18) % (CANVAS_W + 320)) - 160;
    const cy = c.y;
    const s = c.s;
    ctx.globalAlpha = track.night ? 0.4 : 0.72;
    for (let k = 0; k < 5; k += 1) {
      ctx.fillStyle = k % 2 === 0 ? pal.cloud : pal.cloudShade;
      ctx.beginPath();
      ctx.ellipse(cx + (k - 2) * 30 * s, cy + Math.sin(k * 1.7 + i) * 9 * s, (46 - Math.abs(k - 2) * 9) * s, (24 - Math.abs(k - 2) * 4) * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Distant mountain ridges.
  for (let layer = 0; layer < 2; layer += 1) {
    ctx.fillStyle = layer === 0 ? pal.mountainFar : pal.mountainNear;
    ctx.beginPath();
    ctx.moveTo(-20, HORIZON_Y + 8);
    const baseY = HORIZON_Y - (layer === 0 ? 4 : 0);
    for (let x = -20; x <= CANVAS_W + 20; x += 40) {
      const wx = x + px * (layer === 0 ? 0.3 : 0.5);
      const h = layer === 0
        ? 46 + 34 * Math.sin(wx * 0.0062 + 1.3) + 18 * Math.sin(wx * 0.017 + 0.4)
        : 26 + 24 * Math.sin(wx * 0.009 + 2.6) + 12 * Math.sin(wx * 0.023);
      ctx.lineTo(x, baseY - Math.max(4, h));
    }
    ctx.lineTo(CANVAS_W + 20, HORIZON_Y + 8);
    ctx.closePath();
    ctx.fill();
  }

  // The volcano (Volcano Island and Ember Night).
  if (track.volcano) {
    const vx = 860 + px * 0.38;
    const base = HORIZON_Y + 8;
    const peakX = vx - 12;
    const peakY = base - 268;
    ctx.fillStyle = track.night ? '#1b0d36' : '#3c1646';
    ctx.beginPath();
    ctx.moveTo(vx - 330, base);
    ctx.lineTo(vx - 170, base - 84);
    ctx.lineTo(vx - 86, base - 168);
    ctx.lineTo(peakX - 58, peakY + 6);
    ctx.lineTo(peakX - 30, peakY);
    ctx.lineTo(peakX + 26, peakY - 4);
    ctx.lineTo(peakX + 58, peakY + 10);
    ctx.lineTo(vx + 110, base - 150);
    ctx.lineTo(vx + 205, base - 76);
    ctx.lineTo(vx + 346, base);
    ctx.closePath();
    ctx.fill();

    // Crater glow and lava streams running down the slopes.
    const craterGlow = ctx.createRadialGradient(peakX, peakY, 2, peakX, peakY, 120);
    craterGlow.addColorStop(0, 'rgba(255,210,90,0.95)');
    craterGlow.addColorStop(0.35, 'rgba(255,110,20,0.6)');
    craterGlow.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.fillStyle = craterGlow;
    ctx.fillRect(peakX - 130, peakY - 110, 260, 240);

    const flows = [
      [peakX - 16, peakY + 4, peakX - 74, peakY + 70, peakX - 96, peakY + 148, peakX - 168, peakY + 214],
      [peakX + 20, peakY + 2, peakX + 66, peakY + 60, peakX + 92, peakY + 128, peakX + 150, peakY + 198],
      [peakX + 2, peakY + 6, peakX + 10, peakY + 90, peakX - 20, peakY + 170, peakX + 12, base - 6],
    ];
    for (let f = 0; f < flows.length; f += 1) {
      const p = flows[f];
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,120,20,0.35)';
      ctx.lineWidth = 16 - f * 3;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]);
      ctx.stroke();
      ctx.strokeStyle = pal.lava;
      ctx.lineWidth = 8 - f * 2;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]);
      ctx.stroke();
      ctx.strokeStyle = pal.lavaGlow;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 16]);
      ctx.lineDashOffset = -time * 46;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Rising smoke plume.
    for (let k = 0; k < 11; k += 1) {
      const t = (time * 0.07 + k / 11) % 1;
      const sx = peakX + t * 190 + Math.sin(t * 8 + k) * 18;
      const sy = peakY - 8 - t * 232;
      const rad = 16 + t * 58;
      ctx.globalAlpha = (1 - t) * (track.night ? 0.5 : 0.62);
      ctx.fillStyle = k % 3 === 0 ? '#c96a4d' : pal.smoke;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    // Coral Coast: green island chain + lighthouse on the horizon.
    const ix = 220 + px * 0.32;
    for (let k = 0; k < 2; k += 1) {
      ctx.fillStyle = k === 0 ? pal.mountainNear : '#3fa36b';
      ctx.beginPath();
      ctx.ellipse(ix + k * 190, HORIZON_Y + 2, 170 - k * 40, 34 - k * 8, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2f7ff';
    ctx.fillRect(ix + 60, HORIZON_Y - 58, 16, 58);
    ctx.fillStyle = '#ff5a4f';
    ctx.fillRect(ix + 60, HORIZON_Y - 44, 16, 10);
    ctx.fillRect(ix + 60, HORIZON_Y - 24, 16, 8);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(ix + 68, HORIZON_Y - 64, 10, 0, Math.PI * 2);
    ctx.fill();
    // Tiny sailboat.
    const bx = 760 + px * 0.35 + Math.sin(time * 0.4) * 18;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(bx, HORIZON_Y - 26);
    ctx.lineTo(bx + 22, HORIZON_Y - 2);
    ctx.lineTo(bx, HORIZON_Y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(bx - 8, HORIZON_Y - 2, 42, 5);
  }

  // Sea band with shimmering highlights.
  const sea = ctx.createLinearGradient(0, HORIZON_Y - 6, 0, HORIZON_Y + 46);
  sea.addColorStop(0, pal.seaBand);
  sea.addColorStop(1, track.night ? '#120a2a' : pal.seaBand);
  ctx.fillStyle = sea;
  ctx.fillRect(0, HORIZON_Y - 4, CANVAS_W, 56);
  ctx.strokeStyle = pal.seaShine;
  ctx.lineWidth = 2;
  for (let k = 0; k < 16; k += 1) {
    const y = HORIZON_Y + 4 + k * 2.6;
    const x = ((k * 137 + time * (10 + k * 2) + px * (0.4 + k * 0.02)) % (CANVAS_W + 120)) - 60;
    const len = 26 + (k % 5) * 16;
    ctx.globalAlpha = 0.28 + 0.3 * Math.abs(Math.sin(time * 1.4 + k));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Hot-air balloons drifting over the island.
  for (let b = 0; b < 2; b += 1) {
    const bx = 180 + b * 560 + px * (0.45 + b * 0.1) + Math.sin(time * 0.25 + b * 2) * 26;
    const by = 96 + b * 74 + Math.sin(time * 0.6 + b) * 8;
    const s = 0.85 + b * 0.25;
    const cols = b === 0 ? [pal.accent, '#fff0c2', '#ff5a1f'] : ['#ff7fb2', '#ffe27a', '#5fd6ff'];
    // envelope
    for (let sgi = 0; sgi < 3; sgi += 1) {
      ctx.fillStyle = cols[sgi];
      ctx.beginPath();
      ctx.ellipse(bx, by, (26 - sgi * 6) * s, 32 * s, 0, 0, Math.PI * 2);
      if (sgi === 0) ctx.fill();
      else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(bx - 30 * s, by - 36 * s, 30 * s, 74 * s);
        ctx.clip();
        ctx.beginPath();
        ctx.ellipse(bx, by, (26 - sgi * 7) * s, 32 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(bx + 14 * s, by + 4 * s, 12 * s, 26 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2a22';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx - 12 * s, by + 30 * s);
    ctx.lineTo(bx - 8 * s, by + 50 * s);
    ctx.moveTo(bx + 12 * s, by + 30 * s);
    ctx.lineTo(bx + 8 * s, by + 50 * s);
    ctx.stroke();
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(bx - 9 * s, by + 49 * s, 18 * s, 12 * s);
    ctx.fillStyle = track.night ? '#ffd27a' : '#ff9a3c';
    ctx.fillRect(bx - 4 * s, by + 45 * s, 8 * s, 5 * s);
  }

  // Seabirds.
  ctx.strokeStyle = track.night ? '#8f7bd8' : '#2a1a3a';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i += 1) {
    const bx = ((i * 260 + time * (22 + i * 6) + px * 0.6) % (CANVAS_W + 80)) - 40;
    const by = 132 + i * 22 + Math.sin(time * 1.7 + i) * 10;
    const flap = Math.sin(time * 6.5 + i * 1.4) * 7;
    const bs = 0.85 + (i % 2) * 0.35;
    ctx.beginPath();
    ctx.moveTo(bx - 13 * bs, by - flap * bs);
    ctx.quadraticCurveTo(bx - 5 * bs, by - 4 * bs, bx, by);
    ctx.quadraticCurveTo(bx + 5 * bs, by - 4 * bs, bx + 13 * bs, by - flap * bs);
    ctx.stroke();
  }
}

/** One roadside prop. s is the screen half-road width in pixels. */
export function drawProp(ctx, type, x, baseY, s, seed, pal, time, night) {
  switch (type) {
    case 'palm':
    case 'palmDark': {
      const dark = type === 'palmDark';
      const H = 2.35 * s;
      const lean = (rnd(seed, 5) - 0.5) * 0.5 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(x, baseY, 0.34 * s, 0.08 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // trunk
      ctx.strokeStyle = dark ? '#2a1b14' : '#7a4a24';
      ctx.lineWidth = Math.max(1.5, 0.085 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + lean * 0.2, baseY - H * 0.5, x + lean, baseY - H * 0.78);
      ctx.stroke();
      ctx.strokeStyle = dark ? '#3d2a1c' : '#a76a34';
      ctx.lineWidth = Math.max(1, 0.03 * s);
      for (let k = 1; k < 6; k += 1) {
        const t = k / 6;
        const tx = x + lean * t * t;
        const ty = baseY - H * 0.78 * t;
        ctx.beginPath();
        ctx.moveTo(tx - 0.06 * s, ty);
        ctx.lineTo(tx + 0.06 * s, ty - 0.03 * s);
        ctx.stroke();
      }
      const topX = x + lean;
      const topY = baseY - H * 0.79;
      // fronds
      const fronds = 7;
      for (let k = 0; k < fronds; k += 1) {
        const a = -Math.PI + (k / (fronds - 1)) * Math.PI;
        const len = (0.62 + rnd(seed + k, 7) * 0.22) * s;
        const dx = Math.cos(a) * len;
        const dy = -Math.abs(Math.sin(a)) * len * 0.45 + 0.16 * s;
        const ex = topX + dx;
        const ey = topY - 0.18 * s + dy + 0.32 * s * Math.abs(Math.cos(a));
        const grad = ctx.createLinearGradient(topX, topY, ex, ey);
        grad.addColorStop(0, dark ? '#1b5c46' : '#2f9a52');
        grad.addColorStop(1, dark ? '#0c2f28' : '#155e33');
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(1.4, 0.12 * s);
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(topX + dx * 0.55, topY - 0.34 * s - dy * 0.2, ex, ey);
        ctx.stroke();
        ctx.strokeStyle = dark ? '#2c7a5f' : '#57c977';
        ctx.lineWidth = Math.max(0.8, 0.025 * s);
        ctx.beginPath();
        ctx.moveTo(topX, topY - 0.02 * s);
        ctx.quadraticCurveTo(topX + dx * 0.55, topY - 0.39 * s - dy * 0.2, ex, ey - 0.02 * s);
        ctx.stroke();
      }
      ctx.fillStyle = dark ? '#3a2418' : '#6b3d1e';
      for (let k = 0; k < 3; k += 1) {
        ctx.beginPath();
        ctx.arc(topX + (k - 1) * 0.1 * s, topY + 0.05 * s, 0.075 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'tiki': {
      const H = 1.45 * s;
      const w = 0.5 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(x, baseY, w * 0.75, 0.08 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      const body = ctx.createLinearGradient(x - w / 2, baseY - H, x + w / 2, baseY);
      body.addColorStop(0, night ? '#7b5f8a' : '#a98a68');
      body.addColorStop(1, night ? '#3d2a4a' : '#5f4632');
      ctx.fillStyle = body;
      rr(ctx, x - w / 2, baseY - H, w, H, 0.1 * s);
      ctx.fill();
      // carved brow and glowing eyes
      ctx.fillStyle = pal.lavaGlow;
      ctx.beginPath();
      ctx.ellipse(x - 0.11 * s, baseY - H * 0.72, 0.065 * s, 0.045 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 0.11 * s, baseY - H * 0.72, 0.065 * s, 0.045 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = night ? '#241634' : '#3f2c1d';
      ctx.lineWidth = Math.max(1, 0.05 * s);
      ctx.beginPath();
      ctx.moveTo(x - 0.19 * s, baseY - H * 0.82);
      ctx.lineTo(x - 0.04 * s, baseY - H * 0.78);
      ctx.moveTo(x + 0.19 * s, baseY - H * 0.82);
      ctx.lineTo(x + 0.04 * s, baseY - H * 0.78);
      ctx.stroke();
      // nose and teeth
      ctx.fillStyle = night ? '#241634' : '#3f2c1d';
      ctx.beginPath();
      ctx.moveTo(x, baseY - H * 0.68);
      ctx.lineTo(x - 0.07 * s, baseY - H * 0.55);
      ctx.lineTo(x + 0.07 * s, baseY - H * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f3e6c8';
      for (let k = 0; k < 4; k += 1) {
        ctx.fillRect(x - 0.16 * s + k * 0.085 * s, baseY - H * 0.42, 0.06 * s, 0.075 * s);
      }
      ctx.fillStyle = night ? '#241634' : '#3f2c1d';
      rr(ctx, x - 0.19 * s, baseY - H * 0.43, 0.38 * s, 0.095 * s, 0.02 * s);
      ctx.fill();
      // leaf headdress
      ctx.fillStyle = night ? '#1c6b4d' : '#2a8a4f';
      for (let k = -2; k <= 2; k += 1) {
        ctx.beginPath();
        ctx.moveTo(x + k * 0.09 * s, baseY - H);
        ctx.lineTo(x + k * 0.12 * s - 0.08 * s, baseY - H - 0.2 * s);
        ctx.lineTo(x + k * 0.12 * s + 0.08 * s, baseY - H - 0.16 * s);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'rock': {
      const H = 0.85 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, baseY, 0.5 * s, 0.09 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createLinearGradient(x, baseY - H, x, baseY);
      g.addColorStop(0, night ? '#4d3b63' : '#8a6a52');
      g.addColorStop(1, night ? '#241733' : '#4c3628');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 0.5 * s, baseY);
      ctx.lineTo(x - 0.42 * s, baseY - H * 0.48);
      ctx.lineTo(x - 0.16 * s, baseY - H * 0.92);
      ctx.lineTo(x + 0.08 * s, baseY - H);
      ctx.lineTo(x + 0.34 * s, baseY - H * 0.6);
      ctx.lineTo(x + 0.52 * s, baseY - H * 0.18);
      ctx.lineTo(x + 0.46 * s, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,170,0.35)';
      ctx.lineWidth = Math.max(1, 0.03 * s);
      ctx.beginPath();
      ctx.moveTo(x - 0.16 * s, baseY - H * 0.92);
      ctx.lineTo(x + 0.02 * s, baseY - H * 0.52);
      ctx.lineTo(x - 0.1 * s, baseY - H * 0.1);
      ctx.stroke();
      break;
    }
    case 'lavaRock': {
      const H = 1.05 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(x, baseY, 0.52 * s, 0.09 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createLinearGradient(x, baseY - H, x, baseY);
      g.addColorStop(0, '#3a2a36');
      g.addColorStop(1, '#1c1222');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 0.48 * s, baseY);
      ctx.lineTo(x - 0.4 * s, baseY - H * 0.55);
      ctx.lineTo(x - 0.1 * s, baseY - H);
      ctx.lineTo(x + 0.22 * s, baseY - H * 0.82);
      ctx.lineTo(x + 0.5 * s, baseY - H * 0.3);
      ctx.lineTo(x + 0.44 * s, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.lava;
      ctx.lineWidth = Math.max(1.2, 0.06 * s);
      ctx.lineCap = 'round';
      const pulse = 0.55 + 0.45 * Math.abs(Math.sin(time * 2 + seed));
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.moveTo(x - 0.22 * s, baseY - H * 0.68);
      ctx.lineTo(x + 0.02 * s, baseY - H * 0.5);
      ctx.lineTo(x - 0.08 * s, baseY - H * 0.22);
      ctx.moveTo(x + 0.06 * s, baseY - H * 0.62);
      ctx.lineTo(x + 0.26 * s, baseY - H * 0.42);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.lavaGlow;
      ctx.lineWidth = Math.max(0.8, 0.022 * s);
      ctx.beginPath();
      ctx.moveTo(x - 0.22 * s, baseY - H * 0.68);
      ctx.lineTo(x + 0.02 * s, baseY - H * 0.5);
      ctx.stroke();
      break;
    }
    case 'obsidian': {
      const H = 1.75 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(x, baseY, 0.52 * s, 0.09 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      const spikes = [[-0.3, 0.52, 0.26], [0.28, 0.62, 0.3], [0, 1.0, 0.36], [-0.12, 0.72, 0.24]];
      for (let k = 0; k < spikes.length; k += 1) {
        const [ox, hf, wf] = spikes[k];
        const g = ctx.createLinearGradient(x, baseY - H * hf, x, baseY);
        g.addColorStop(0, '#6a4bd6');
        g.addColorStop(0.5, '#3a2277');
        g.addColorStop(1, '#170d31');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x + ox * s - wf * 0.5 * s, baseY);
        ctx.lineTo(x + ox * s - wf * 0.12 * s, baseY - H * hf * 0.82);
        ctx.lineTo(x + ox * s, baseY - H * hf);
        ctx.lineTo(x + ox * s + wf * 0.22 * s, baseY - H * hf * 0.7);
        ctx.lineTo(x + ox * s + wf * 0.5 * s, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,140,70,0.75)';
        ctx.lineWidth = Math.max(1, 0.025 * s);
        ctx.beginPath();
        ctx.moveTo(x + ox * s, baseY - H * hf);
        ctx.lineTo(x + ox * s - wf * 0.12 * s, baseY - H * hf * 0.82);
        ctx.stroke();
      }
      break;
    }
    case 'brazier': {
      const H = 1.35 * s;
      ctx.strokeStyle = '#3a2a3a';
      ctx.lineWidth = Math.max(1.8, 0.08 * s);
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY - H * 0.74);
      ctx.stroke();
      ctx.fillStyle = '#5a3a2a';
      ctx.beginPath();
      ctx.moveTo(x - 0.24 * s, baseY - H * 0.72);
      ctx.lineTo(x + 0.24 * s, baseY - H * 0.72);
      ctx.lineTo(x + 0.16 * s, baseY - H * 0.94);
      ctx.lineTo(x - 0.16 * s, baseY - H * 0.94);
      ctx.closePath();
      ctx.fill();
      const fl = 0.8 + 0.2 * Math.sin(time * 9 + seed);
      const fx = x;
      const fy = baseY - H * 0.94;
      const glow = ctx.createRadialGradient(fx, fy - 0.1 * s, 2, fx, fy - 0.1 * s, 0.6 * s);
      glow.addColorStop(0, 'rgba(255,210,90,0.65)');
      glow.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fx - 0.6 * s, fy - 0.7 * s, 1.2 * s, 1.2 * s);
      ctx.fillStyle = '#ff6a12';
      ctx.beginPath();
      ctx.moveTo(fx - 0.16 * s, fy);
      ctx.quadraticCurveTo(fx - 0.24 * s, fy - 0.3 * s * fl, fx, fy - 0.56 * s * fl);
      ctx.quadraticCurveTo(fx + 0.24 * s, fy - 0.3 * s * fl, fx + 0.16 * s, fy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd24a';
      ctx.beginPath();
      ctx.moveTo(fx - 0.08 * s, fy);
      ctx.quadraticCurveTo(fx - 0.12 * s, fy - 0.18 * s * fl, fx, fy - 0.34 * s * fl);
      ctx.quadraticCurveTo(fx + 0.12 * s, fy - 0.18 * s * fl, fx + 0.08 * s, fy);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'coral': {
      const H = 1.05 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(x, baseY, 0.42 * s, 0.07 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineCap = 'round';
      const branches = [[0, -0.5, -0.18, -0.92], [0, -0.5, 0.2, -0.95], [-0.08, -0.72, -0.32, -0.9], [0.1, -0.74, 0.34, -0.86], [0, -0.3, 0.05, -0.62]];
      ctx.strokeStyle = '#ff6f7d';
      ctx.lineWidth = Math.max(2, 0.14 * s);
      for (const b of branches) {
        ctx.beginPath();
        ctx.moveTo(x + b[0] * s, baseY + b[1] * 0.2 * s);
        ctx.quadraticCurveTo(x + b[0] * s, baseY + b[1] * H * 0.8, x + b[2] * s, baseY + b[3] * H);
        ctx.stroke();
      }
      ctx.strokeStyle = '#ffb36b';
      ctx.lineWidth = Math.max(1, 0.05 * s);
      for (const b of branches) {
        ctx.beginPath();
        ctx.moveTo(x + b[0] * s - 0.03 * s, baseY + b[1] * H * 0.6);
        ctx.quadraticCurveTo(x + b[0] * s - 0.02 * s, baseY + b[1] * H * 0.8, x + b[2] * s, baseY + b[3] * H);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff0c2';
      for (const b of branches) {
        ctx.beginPath();
        ctx.arc(x + b[2] * s, baseY + b[3] * H, 0.06 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'pierPost': {
      const H = 1.25 * s;
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(x - 0.09 * s, baseY - H, 0.18 * s, H);
      ctx.fillStyle = '#8f5e30';
      ctx.fillRect(x - 0.09 * s, baseY - H, 0.06 * s, H);
      ctx.fillStyle = '#3d2614';
      ctx.fillRect(x - 0.12 * s, baseY - H, 0.24 * s, 0.1 * s);
      ctx.strokeStyle = '#e8d2a0';
      ctx.lineWidth = Math.max(1, 0.035 * s);
      ctx.beginPath();
      ctx.moveTo(x - 0.1 * s, baseY - H * 0.68);
      ctx.quadraticCurveTo(x, baseY - H * 0.58, x + 0.1 * s, baseY - H * 0.68);
      ctx.moveTo(x - 0.1 * s, baseY - H * 0.52);
      ctx.quadraticCurveTo(x, baseY - H * 0.42, x + 0.1 * s, baseY - H * 0.52);
      ctx.stroke();
      ctx.fillStyle = '#ff5a4f';
      ctx.beginPath();
      ctx.moveTo(x + 0.09 * s, baseY - H);
      ctx.lineTo(x + 0.5 * s, baseY - H * 0.9);
      ctx.lineTo(x + 0.09 * s, baseY - H * 0.78);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'hut': {
      const H = 1.55 * s;
      const w = 0.95 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, baseY, w * 0.6, 0.09 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a2a';
      ctx.fillRect(x - w * 0.42, baseY - H * 0.18, 0.1 * s, H * 0.18);
      ctx.fillRect(x + w * 0.32, baseY - H * 0.18, 0.1 * s, H * 0.18);
      ctx.fillStyle = '#e9c98d';
      ctx.fillRect(x - w * 0.44, baseY - H * 0.62, w * 0.88, H * 0.46);
      ctx.fillStyle = '#c79c5e';
      for (let k = 1; k < 5; k += 1) ctx.fillRect(x - w * 0.44, baseY - H * 0.62 + k * H * 0.09, w * 0.88, 0.03 * s);
      // thatched roof
      ctx.fillStyle = '#a8762f';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.58, baseY - H * 0.58);
      ctx.lineTo(x, baseY - H * 1.04);
      ctx.lineTo(x + w * 0.58, baseY - H * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e3b45c';
      ctx.lineWidth = Math.max(1, 0.03 * s);
      for (let k = 0; k < 7; k += 1) {
        ctx.beginPath();
        ctx.moveTo(x - w * 0.5 + k * w * 0.16, baseY - H * 0.6);
        ctx.lineTo(x - w * 0.14 + k * w * 0.05, baseY - H * 1.0);
        ctx.stroke();
      }
      // window + surfboard
      ctx.fillStyle = '#23364a';
      rr(ctx, x - w * 0.2, baseY - H * 0.46, w * 0.32, H * 0.2, 0.02 * s);
      ctx.fill();
      ctx.fillStyle = '#5fd6ff';
      rr(ctx, x - w * 0.17, baseY - H * 0.44, w * 0.12, H * 0.16, 0.02 * s);
      ctx.fill();
      ctx.save();
      ctx.translate(x + w * 0.42, baseY - H * 0.32);
      ctx.rotate(-0.25);
      ctx.fillStyle = '#ff7fb2';
      rr(ctx, -0.07 * s, -H * 0.3, 0.14 * s, H * 0.58, 0.07 * s);
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.fillRect(-0.02 * s, -H * 0.28, 0.04 * s, H * 0.54);
      ctx.restore();
      break;
    }
    case 'flag': {
      const H = 1.9 * s;
      ctx.strokeStyle = night ? '#b8a8e8' : '#f4f0e6';
      ctx.lineWidth = Math.max(1.4, 0.05 * s);
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY - H);
      ctx.stroke();
      const wave = Math.sin(time * 5 + seed) * 0.08 * s;
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(x + 0.02 * s, baseY - H);
      ctx.quadraticCurveTo(x + 0.36 * s, baseY - H + wave - 0.05 * s, x + 0.72 * s, baseY - H * 0.88 + wave);
      ctx.quadraticCurveTo(x + 0.36 * s, baseY - H * 0.76 + wave, x + 0.02 * s, baseY - H * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(x + 0.02 * s, baseY - H, 0.055 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'post': {
      const H = 0.42 * s;
      ctx.fillStyle = pal.rumbleB;
      rr(ctx, x - 0.075 * s, baseY - H, 0.15 * s, H, 0.03 * s);
      ctx.fill();
      ctx.fillStyle = pal.rumbleA;
      ctx.fillRect(x - 0.075 * s, baseY - H * 0.72, 0.15 * s, H * 0.26);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(x, baseY - H, 0.075 * s, Math.PI, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'stand': {
      const H = 1.95 * s;
      const w = 1.9 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x - w * 0.5, baseY - 0.04 * s, w, 0.08 * s);
      // structure
      ctx.fillStyle = night ? '#2a1e42' : '#4a3550';
      ctx.fillRect(x - w * 0.48, baseY - H * 0.74, w * 0.96, H * 0.72);
      // tiers with crowd dots
      for (let row = 0; row < 4; row += 1) {
        const ry = baseY - H * 0.7 + row * H * 0.15;
        ctx.fillStyle = row % 2 === 0 ? (night ? '#3a2b56' : '#6b4a68') : (night ? '#2d2046' : '#583a56');
        ctx.fillRect(x - w * 0.44, ry, w * 0.88, H * 0.13);
        for (let c = 0; c < 13; c += 1) {
          const h = rnd(c * 13 + row * 7, seed);
          const jitter = Math.sin(time * 2.2 + c + row * 2 + seed) * 0.025 * s;
          ctx.fillStyle = ['#ffd23f', '#ff5a4f', '#5fd6ff', '#ff8ad8', '#7be07b', '#ffffff'][c % 6];
          ctx.beginPath();
          ctx.arc(x - w * 0.4 + c * (w * 0.8 / 12), ry + H * 0.06 + jitter, 0.052 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // striped awning
      const cols = night ? ['#ff7a3c', '#241a3c'] : ['#ff5a4f', '#fff4e0'];
      for (let k = 0; k < 8; k += 1) {
        ctx.fillStyle = cols[k % 2];
        ctx.beginPath();
        ctx.moveTo(x - w * 0.52 + k * w * 0.13, baseY - H * 0.74);
        ctx.lineTo(x - w * 0.52 + k * w * 0.13, baseY - H * 0.94);
        ctx.lineTo(x - w * 0.39 + k * w * 0.13, baseY - H * 0.98);
        ctx.lineTo(x - w * 0.39 + k * w * 0.13, baseY - H * 0.74);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = pal.accent;
      ctx.fillRect(x - w * 0.5, baseY - H * 0.76, w, 0.08 * s);
      // banner
      ctx.fillStyle = night ? '#140c28' : '#2b1638';
      rr(ctx, x - w * 0.32, baseY - H * 0.58, w * 0.64, H * 0.17, 0.03 * s);
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.font = `700 ${Math.max(8, 0.15 * s)}px ${FONT_LABEL}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KART GP', x, baseY - H * 0.495);
      break;
    }
    case 'waterfall': {
      const H = 2.6 * s;
      const w = 1.3 * s;
      const g = ctx.createLinearGradient(x, baseY - H, x, baseY);
      g.addColorStop(0, night ? '#3b3560' : '#9b8f7a');
      g.addColorStop(1, night ? '#1e1836' : '#5c4f3a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.6, baseY);
      ctx.lineTo(x - w * 0.5, baseY - H * 0.82);
      ctx.lineTo(x - w * 0.1, baseY - H);
      ctx.lineTo(x + w * 0.34, baseY - H * 0.9);
      ctx.lineTo(x + w * 0.6, baseY - H * 0.4);
      ctx.lineTo(x + w * 0.56, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = night ? '#2f9fd0' : '#4fd2ff';
      const fw = w * 0.36;
      const fx = x - fw * 0.2;
      ctx.beginPath();
      ctx.moveTo(fx - fw, baseY - H * 0.84);
      ctx.lineTo(fx + fw, baseY - H * 0.84);
      ctx.lineTo(fx + fw * 1.15, baseY);
      ctx.lineTo(fx - fw * 1.15, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(1, 0.035 * s);
      for (let k = 0; k < 5; k += 1) {
        const off = ((time * 90 + k * 40) % (H * 0.8));
        ctx.beginPath();
        ctx.moveTo(fx - fw * 0.7 + k * fw * 0.35, baseY - H * 0.84 + off);
        ctx.lineTo(fx - fw * 0.8 + k * fw * 0.4, baseY - H * 0.84 + off + H * 0.14);
        ctx.stroke();
      }
      // mist pool
      ctx.fillStyle = 'rgba(220,250,255,0.5)';
      for (let k = 0; k < 4; k += 1) {
        const pr = 0.2 * s + Math.sin(time * 3 + k) * 0.03 * s;
        ctx.beginPath();
        ctx.ellipse(fx + (k - 1.5) * 0.15 * s, baseY - 0.03 * s, pr, pr * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'lavafall': {
      const H = 2.5 * s;
      const w = 1.15 * s;
      ctx.fillStyle = night ? '#22163a' : '#3a1c3a';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.58, baseY);
      ctx.lineTo(x - w * 0.46, baseY - H * 0.8);
      ctx.lineTo(x - w * 0.05, baseY - H);
      ctx.lineTo(x + w * 0.36, baseY - H * 0.9);
      ctx.lineTo(x + w * 0.56, baseY - H * 0.36);
      ctx.lineTo(x + w * 0.54, baseY);
      ctx.closePath();
      ctx.fill();
      const fw = w * 0.28;
      const fx = x;
      const glow = ctx.createRadialGradient(fx, baseY - H * 0.4, 4, fx, baseY - H * 0.4, H * 0.7);
      glow.addColorStop(0, 'rgba(255,140,30,0.55)');
      glow.addColorStop(1, 'rgba(255,90,10,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fx - H * 0.7, baseY - H * 1.1, H * 1.4, H * 1.3);
      const g2 = ctx.createLinearGradient(fx, baseY - H * 0.92, fx, baseY);
      g2.addColorStop(0, '#ffd24a');
      g2.addColorStop(0.4, '#ff8a1f');
      g2.addColorStop(1, '#e03a10');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.moveTo(fx - fw * 0.7, baseY - H * 0.92);
      ctx.lineTo(fx + fw * 0.7, baseY - H * 0.92);
      ctx.lineTo(fx + fw * 1.1, baseY);
      ctx.lineTo(fx - fw * 1.1, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,245,180,0.8)';
      for (let k = 0; k < 4; k += 1) {
        const off = ((time * 120 + k * 70) % (H * 0.9));
        ctx.beginPath();
        ctx.ellipse(fx + (k % 2 === 0 ? -1 : 1) * fw * 0.35, baseY - H * 0.9 + off, fw * 0.22, H * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default:
      break;
  }
}

/** Checkered start/finish gantry spanning the road at segment 0. s is the screen half-road width. */
export function drawGantry(ctx, cx, baseY, s, track, time) {
  const span = s * 1.18;
  const topY = baseY - s * 1.22;
  const postW = Math.max(4, s * 0.12);
  const beamH = Math.max(10, s * 0.36);

  // Posts.
  for (const side of [-1, 1]) {
    const px = cx + side * span;
    ctx.fillStyle = '#241a33';
    ctx.fillRect(px - postW / 2, topY, postW, baseY - topY);
    // checkered wrap on the posts
    const cell = postW / 2;
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#fff6e8' : '#1b1328';
        ctx.fillRect(px - postW / 2 + c * cell, topY + r * cell * 1.8, cell, cell * 1.8);
      }
    }
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(px, topY - 0.05 * s, 0.1 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Top beam.
  const beam = ctx.createLinearGradient(0, topY - beamH, 0, topY);
  beam.addColorStop(0, '#ffb02e');
  beam.addColorStop(0.5, '#ff5a1f');
  beam.addColorStop(1, '#a52d63');
  ctx.fillStyle = beam;
  rr(ctx, cx - span - postW * 0.7, topY - beamH, span * 2 + postW * 1.4, beamH, 0.06 * s);
  ctx.fill();
  ctx.strokeStyle = '#fff0c2';
  ctx.lineWidth = Math.max(1.5, s * 0.022);
  rr(ctx, cx - span - postW * 0.7, topY - beamH, span * 2 + postW * 1.4, beamH, 0.06 * s);
  ctx.stroke();
  // Checkered ends.
  for (const side of [-1, 1]) {
    const ex = cx + side * (span - s * 0.12);
    const ew = s * 0.34;
    const cell = beamH / 3;
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < Math.max(2, Math.floor(ew / cell)); c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#1b1328';
        ctx.fillRect(ex - ew / 2 + c * cell, topY - beamH + r * cell, cell, cell);
      }
    }
  }
  // Banner title text.
  const fs = Math.max(8, beamH * 0.56);
  ctx.font = `400 ${fs}px "RacingSansOne", "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, fs * 0.12);
  ctx.strokeStyle = '#2a0f36';
  ctx.strokeText(track.name.toUpperCase(), cx, topY - beamH * 0.52);
  ctx.fillStyle = '#fff6dc';
  ctx.fillText(track.name.toUpperCase(), cx, topY - beamH * 0.52);
  // Bunting lights under the beam.
  for (let k = -6; k <= 6; k += 1) {
    const lx = cx + k * (span / 7);
    const ly = topY + Math.abs(Math.sin(time * 2.4 + k * 0.8)) * 0.04 * s;
    ctx.fillStyle = k % 2 === 0 ? '#ffd23f' : '#5fd6ff';
    ctx.beginPath();
    ctx.arc(lx, ly + 0.02 * s, Math.max(1.5, s * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  // FINISH checker bar across the top of the road.
  ctx.fillStyle = 'rgba(20,12,32,0.85)';
  ctx.fillRect(cx - s, baseY + 2, s * 2, Math.max(3, s * 0.05));
}

/** Rear-view kart with tires, spoiler, engine, exhaust flames, helmet, number plate and shadow. */
export function drawKart(ctx, cx, baseY, width, racer, opts = {}) {
  const w = width;
  if (w < 3) return;
  const boost = opts.boost || 0;
  const drift = opts.drift || 0;
  const tilt = opts.tilt || 0;
  const spin = opts.spin || 0;
  const star = opts.star || 0;
  const shrink = opts.shrink || 1;
  const night = !!opts.night;
  const blink = opts.blink || 0;

  ctx.save();
  if (blink > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(blink * 22));
  ctx.translate(cx, baseY);
  ctx.scale(shrink, shrink);
  if (spin > 0) ctx.rotate(spin * Math.PI * 2 * (opts.spinDir || 1));
  else ctx.rotate(tilt);
  const W = w;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 0.02 * W, 0.56 * W, 0.13 * W, 0, 0, Math.PI * 2);
  ctx.fill();

  if (star > 0) {
    const aura = ctx.createRadialGradient(0, -0.45 * W, 0.1 * W, 0, -0.45 * W, 1.15 * W);
    aura.addColorStop(0, 'rgba(255,245,170,0.62)');
    aura.addColorStop(0.45, 'rgba(255,205,70,0.32)');
    aura.addColorStop(1, 'rgba(255,180,40,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, -0.45 * W, 1.12 * W, 1.0 * W, 0, 0, Math.PI * 2);
    ctx.fill();
    // rotating golden halo rays
    ctx.save();
    ctx.translate(0, -0.45 * W);
    ctx.rotate((opts.time || 0) * 2.2);
    for (let k = 0; k < 12; k += 1) {
      ctx.rotate(Math.PI / 6);
      ctx.fillStyle = k % 2 === 0 ? 'rgba(255,238,130,0.5)' : 'rgba(255,196,60,0.35)';
      ctx.beginPath();
      ctx.moveTo(0.78 * W, -0.07 * W);
      ctx.lineTo(1.18 * W, 0);
      ctx.lineTo(0.78 * W, 0.07 * W);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,236,140,0.85)';
    ctx.lineWidth = Math.max(2, 0.035 * W);
    ctx.beginPath();
    ctx.ellipse(0, -0.45 * W, 0.84 * W, 0.74 * W, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (night && opts.underglow) {
    const ug = ctx.createRadialGradient(0, -0.1 * W, 0.05 * W, 0, -0.1 * W, 0.7 * W);
    ug.addColorStop(0, 'rgba(120,220,255,0.5)');
    ug.addColorStop(1, 'rgba(120,220,255,0)');
    ctx.fillStyle = ug;
    ctx.beginPath();
    ctx.ellipse(0, -0.08 * W, 0.7 * W, 0.24 * W, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rear tires.
  for (const side of [-1, 1]) {
    const tx = side * 0.43 * W - 0.135 * W;
    const ty = -0.46 * W;
    const tw = 0.27 * W;
    const th = 0.46 * W;
    const tg = ctx.createLinearGradient(tx, ty, tx + tw, ty);
    tg.addColorStop(0, '#0c0a12');
    tg.addColorStop(0.5, '#26222f');
    tg.addColorStop(1, '#0c0a12');
    ctx.fillStyle = tg;
    rr(ctx, tx, ty, tw, th, 0.075 * W);
    ctx.fill();
    // tread grooves
    ctx.strokeStyle = 'rgba(110,100,130,0.4)';
    ctx.lineWidth = Math.max(1, 0.018 * W);
    for (let k = 1; k < 4; k += 1) {
      ctx.beginPath();
      ctx.moveTo(tx + 0.02 * W, ty + k * th * 0.22);
      ctx.lineTo(tx + tw - 0.02 * W, ty + k * th * 0.22 + 0.02 * W);
      ctx.stroke();
    }
    // wheel rim hint
    ctx.fillStyle = 'rgba(255,220,160,0.16)';
    ctx.beginPath();
    ctx.ellipse(tx + tw * 0.5, ty + th * 0.3, tw * 0.22, th * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rear bumper / axle.
  ctx.fillStyle = '#1c1826';
  rr(ctx, -0.38 * W, -0.22 * W, 0.76 * W, 0.09 * W, 0.03 * W);
  ctx.fill();

  // Side pods.
  for (const side of [-1, 1]) {
    ctx.fillStyle = racer.dark;
    rr(ctx, side * 0.33 * W - 0.075 * W, -0.5 * W, 0.15 * W, 0.3 * W, 0.05 * W);
    ctx.fill();
  }

  // Main body.
  const bodyGrad = ctx.createLinearGradient(0, -0.68 * W, 0, -0.12 * W);
  bodyGrad.addColorStop(0, racer.color);
  bodyGrad.addColorStop(0.62, racer.color);
  bodyGrad.addColorStop(1, racer.dark);
  ctx.fillStyle = bodyGrad;
  rr(ctx, -0.35 * W, -0.66 * W, 0.7 * W, 0.56 * W, 0.13 * W);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = Math.max(1, 0.02 * W);
  ctx.stroke();
  // trim stripe
  ctx.fillStyle = racer.trim;
  rr(ctx, -0.34 * W, -0.3 * W, 0.68 * W, 0.055 * W, 0.02 * W);
  ctx.fill();

  // Engine block and exhaust pipes.
  ctx.fillStyle = '#2c2937';
  rr(ctx, -0.17 * W, -0.46 * W, 0.34 * W, 0.24 * W, 0.04 * W);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  for (let k = 0; k < 3; k += 1) ctx.fillRect(-0.12 * W, -0.4 * W + k * 0.055 * W, 0.24 * W, 0.018 * W);
  for (const side of [-1, 1]) {
    const ex = side * 0.155 * W;
    const ey = -0.24 * W;
    ctx.fillStyle = '#15121d';
    ctx.beginPath();
    ctx.arc(ex, ey, 0.065 * W, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8f8aa3';
    ctx.lineWidth = Math.max(1, 0.022 * W);
    ctx.stroke();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(ex, ey, 0.032 * W, 0, Math.PI * 2);
    ctx.fill();

    // Exhaust flame while boosting.
    if (boost > 0) {
      const flick = 0.72 + 0.28 * Math.sin((opts.time || 0) * 40 + side);
      const len = (0.22 + 0.42 * boost) * W * flick;
      const glow = ctx.createRadialGradient(ex, ey + len * 0.6, 0.02 * W, ex, ey + len * 0.6, len * 0.9);
      glow.addColorStop(0, 'rgba(255,220,120,0.75)');
      glow.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(ex - len, ey, len * 2, len * 1.7);
      const fg = ctx.createLinearGradient(ex, ey, ex, ey + len);
      fg.addColorStop(0, '#fff7d0');
      fg.addColorStop(0.35, '#ffd23f');
      fg.addColorStop(0.75, '#ff7a1f');
      fg.addColorStop(1, 'rgba(255,60,10,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(ex - 0.085 * W, ey);
      ctx.quadraticCurveTo(ex - 0.09 * W, ey + len * 0.55, ex + side * 0.02 * W, ey + len);
      ctx.quadraticCurveTo(ex + 0.09 * W, ey + len * 0.55, ex + 0.085 * W, ey);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Spoiler.
  ctx.fillStyle = racer.dark;
  rr(ctx, -0.47 * W, -0.86 * W, 0.94 * W, 0.11 * W, 0.035 * W);
  ctx.fill();
  ctx.fillStyle = racer.trim;
  rr(ctx, -0.47 * W, -0.86 * W, 0.94 * W, 0.035 * W, 0.02 * W);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#221c30';
    rr(ctx, side * 0.4 * W - 0.025 * W, -0.86 * W, 0.05 * W, 0.2 * W, 0.02 * W);
    ctx.fill();
    ctx.fillStyle = racer.color;
    rr(ctx, side * 0.31 * W - 0.035 * W, -0.8 * W, 0.07 * W, 0.2 * W, 0.02 * W);
    ctx.fill();
  }

  // Seat.
  ctx.fillStyle = '#1c1826';
  rr(ctx, -0.17 * W, -0.74 * W, 0.34 * W, 0.16 * W, 0.05 * W);
  ctx.fill();
  // Driver torso in racing suit with shoulder pads (raised so helmet/arms read above the seat).
  const suit = ctx.createLinearGradient(0, -0.98 * W, 0, -0.6 * W);
  suit.addColorStop(0, racer.color);
  suit.addColorStop(1, racer.dark);
  ctx.fillStyle = suit;
  rr(ctx, -0.28 * W, -1.16 * W, 0.56 * W, 0.54 * W, 0.13 * W);
  ctx.fill();
  ctx.fillStyle = racer.trim;
  rr(ctx, -0.2 * W, -0.9 * W, 0.4 * W, 0.06 * W, 0.03 * W);
  ctx.fill();
  // Shoulder pads.
  for (const side of [-1, 1]) {
    ctx.fillStyle = racer.dark;
    rr(ctx, side * 0.22 * W - 0.09 * W, -0.96 * W, 0.18 * W, 0.16 * W, 0.06 * W);
    ctx.fill();
    ctx.fillStyle = racer.trim;
    rr(ctx, side * 0.22 * W - 0.07 * W, -0.94 * W, 0.14 * W, 0.05 * W, 0.025 * W);
    ctx.fill();
  }
  // Arms reaching to the steering wheel.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = racer.dark;
    ctx.lineWidth = Math.max(2, 0.075 * W);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(side * 0.16 * W, -0.86 * W);
    ctx.quadraticCurveTo(side * 0.24 * W, -0.72 * W, side * 0.12 * W, -0.56 * W);
    ctx.stroke();
    // glove
    ctx.fillStyle = racer.trim;
    ctx.beginPath();
    ctx.arc(side * 0.12 * W, -0.56 * W, 0.06 * W, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1328';
    ctx.beginPath();
    ctx.arc(side * 0.12 * W, -0.56 * W, 0.03 * W, 0, Math.PI * 2);
    ctx.fill();
  }
  // Steering wheel.
  ctx.strokeStyle = '#1c1826';
  ctx.lineWidth = Math.max(2, 0.05 * W);
  ctx.beginPath();
  ctx.arc(0, -0.52 * W, 0.15 * W, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#2a2438';
  ctx.beginPath();
  ctx.arc(0, -0.52 * W, 0.05 * W, 0, Math.PI * 2);
  ctx.fill();
  const hx = 0;
  const hy = -0.95 * W;
  const hr = 0.24 * W;
  const hg = ctx.createRadialGradient(hx - hr * 0.35, hy - hr * 0.35, hr * 0.1, hx, hy, hr);
  hg.addColorStop(0, '#ffffff');
  hg.addColorStop(0.45, racer.helmet);
  hg.addColorStop(1, racer.dark);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = racer.color;
  ctx.lineWidth = Math.max(1, hr * 0.3);
  ctx.beginPath();
  ctx.arc(hx, hy, hr * 0.82, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.fillStyle = 'rgba(20,14,30,0.65)';
  ctx.beginPath();
  ctx.ellipse(hx, hy + hr * 0.35, hr * 0.55, hr * 0.2, 0, 0, Math.PI);
  ctx.fill();
  // Visor band.
  ctx.fillStyle = 'rgba(12,8,24,0.72)';
  rr(ctx, hx - hr * 0.72, hy - hr * 0.12, hr * 1.44, hr * 0.52, hr * 0.18);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,220,255,0.45)';
  rr(ctx, hx - hr * 0.62, hy - hr * 0.06, hr * 1.24, hr * 0.18, hr * 0.1);
  ctx.fill();
  // Top stripe.
  ctx.fillStyle = racer.trim;
  rr(ctx, hx - hr * 0.85, hy - hr * 0.92, hr * 1.7, hr * 0.22, hr * 0.1);
  ctx.fill();
  ctx.fillStyle = racer.trim;
  ctx.beginPath();
  ctx.arc(hx, hy - hr * 0.72, hr * 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Tail lights.
  for (const side of [-1, 1]) {
    ctx.fillStyle = night ? '#ff4a3a' : '#ff3b30';
    rr(ctx, side * 0.24 * W - 0.055 * W, -0.36 * W, 0.11 * W, 0.06 * W, 0.02 * W);
    ctx.fill();
    const tg = ctx.createRadialGradient(side * 0.24 * W, -0.33 * W, 1, side * 0.24 * W, -0.33 * W, 0.12 * W);
    tg.addColorStop(0, 'rgba(255,80,50,0.55)');
    tg.addColorStop(1, 'rgba(255,80,50,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(side * 0.24 * W - 0.14 * W, -0.45 * W, 0.28 * W, 0.24 * W);
  }

  // Number plate.
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  ctx.arc(0, -0.44 * W, 0.1 * W, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1328';
  ctx.lineWidth = Math.max(1, 0.018 * W);
  ctx.stroke();
  ctx.fillStyle = '#1b1328';
  ctx.font = `700 ${Math.max(5, 0.13 * W)}px ${FONT_LABEL}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(racer.number), 0, -0.435 * W);

  // Star sparkles.
  if (star > 0) {
    for (let k = 0; k < 5; k += 1) {
      const a = (opts.time || 0) * 5 + (k / 5) * Math.PI * 2;
      const rx = Math.cos(a) * 0.62 * W;
      const ry = -0.5 * W + Math.sin(a) * 0.42 * W;
      const sp = 0.05 * W + 0.025 * W * Math.sin((opts.time || 0) * 9 + k);
      ctx.fillStyle = k % 2 === 0 ? '#fff7c2' : '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(rx, ry - sp);
      ctx.lineTo(rx + sp * 0.35, ry);
      ctx.lineTo(rx, ry + sp);
      ctx.lineTo(rx - sp * 0.35, ry);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(rx - sp, ry);
      ctx.lineTo(rx, ry + sp * 0.35);
      ctx.lineTo(rx + sp, ry);
      ctx.lineTo(rx, ry - sp * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Floating rainbow item cube with a 3D top/side edge, soft glow and a question mark. */
export function drawItemBox(ctx, cx, baseY, size, time, pal) {
  const s = Math.max(8, size);
  const bob = Math.sin(time * 3 + cx * 0.02) * 0.08 * s;
  const y = baseY - s * 0.86 + bob;
  const half = s / 2;
  const dx = s * 0.17;
  const dy = -s * 0.21;
  const glow = ctx.createRadialGradient(cx, y, s * 0.1, cx, y, s * 1.35);
  glow.addColorStop(0, 'rgba(255,242,170,0.62)');
  glow.addColorStop(0.55, 'rgba(255,200,90,0.2)');
  glow.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, y, s * 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY, s * 0.48, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  const cols = ['#ff5a4f', '#ffd23f', '#59e07b', '#5fd6ff', '#b07bff', '#ff8ad8'];
  const phase = Math.floor(time * 4);
  // Top face (lit) as three rainbow slabs.
  for (let c = 0; c < 3; c += 1) {
    ctx.fillStyle = cols[(c + 1 + phase) % cols.length];
    ctx.beginPath();
    ctx.moveTo(cx - half + (c * s) / 3, y - half);
    ctx.lineTo(cx - half + ((c + 1) * s) / 3, y - half);
    ctx.lineTo(cx - half + ((c + 1) * s) / 3 + dx, y - half + dy);
    ctx.lineTo(cx - half + (c * s) / 3 + dx, y - half + dy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(cx - half, y - half);
  ctx.lineTo(cx - half + dx, y - half + dy);
  ctx.lineTo(cx + half * 0.2 + dx, y - half + dy);
  ctx.lineTo(cx - half * 0.2, y - half);
  ctx.closePath();
  ctx.fill();
  // Right face (shaded).
  for (let r = 0; r < 3; r += 1) {
    ctx.fillStyle = cols[(r * 2 + 3 + phase) % cols.length];
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(cx + half, y - half + (r * s) / 3);
    ctx.lineTo(cx + half, y - half + ((r + 1) * s) / 3);
    ctx.lineTo(cx + half + dx, y - half + ((r + 1) * s) / 3 + dy);
    ctx.lineTo(cx + half + dx, y - half + (r * s) / 3 + dy);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Front face 3x3 grid.
  const cell = s / 3;
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      ctx.fillStyle = cols[(r * 2 + c + phase) % cols.length];
      ctx.fillRect(cx - half + c * cell, y - half + r * cell, cell + 0.5, cell + 0.5);
    }
  }
  // Glossy highlight and dark frame.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(cx - half, y - half);
  ctx.lineTo(cx + half * 0.1, y - half);
  ctx.lineTo(cx - half, y - half * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1b1328';
  ctx.lineWidth = Math.max(1.5, s * 0.075);
  ctx.strokeRect(cx - half, y - half, s, s);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - half, y - half);
  ctx.lineTo(cx - half + dx, y - half + dy);
  ctx.lineTo(cx + half + dx, y - half + dy);
  ctx.lineTo(cx + half, y - half);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + half, y - half);
  ctx.lineTo(cx + half + dx, y - half + dy);
  ctx.lineTo(cx + half + dx, y + half + dy);
  ctx.lineTo(cx + half, y + half);
  ctx.stroke();
  // Question mark.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1b1328';
  ctx.lineWidth = Math.max(1.5, s * 0.09);
  ctx.font = `400 ${s * 0.74}px "RacingSansOne", "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('?', cx, y + s * 0.04);
  ctx.fillText('?', cx, y + s * 0.04);
}

/** Draw one in-flight projectile (peel, homing conch or lava bomb). */
export function drawProjectile(ctx, proj, cx, baseY, size, time, pal) {
  const s = Math.max(10, size);
  ctx.save();
  if (proj.type === 'peel') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY, s * 0.55, s * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    // coconut shell halves
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.2, baseY - s * 0.18, s * 0.34, s * 0.24, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + s * 0.24, baseY - s * 0.14, s * 0.28, s * 0.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff4dc';
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.2, baseY - s * 0.18, s * 0.22, s * 0.12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fe04a';
    ctx.beginPath();
    ctx.ellipse(cx + s * 0.12, baseY - s * 0.32, s * 0.3, s * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (proj.type === 'shell') {
    const bob = Math.sin(time * 12) * s * 0.08;
    const y = baseY - s * 0.55 + bob;
    const glow = ctx.createRadialGradient(cx, y, 2, cx, y, s * 1.2);
    glow.addColorStop(0, 'rgba(255,120,150,0.6)');
    glow.addColorStop(1, 'rgba(255,80,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, y, s * 1.2, 0, Math.PI * 2);
    ctx.fill();
    // conch spiral body
    ctx.fillStyle = '#ffd8c2';
    ctx.beginPath();
    ctx.ellipse(cx, y, s * 0.72, s * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5a78';
    ctx.beginPath();
    ctx.ellipse(cx, y, s * 0.6, s * 0.36, 0, Math.PI * 0.1, Math.PI * 1.7);
    ctx.fill();
    ctx.strokeStyle = '#fff0e2';
    ctx.lineWidth = Math.max(1.5, s * 0.09);
    ctx.beginPath();
    ctx.arc(cx, y, s * 0.34, 0, Math.PI * 1.6);
    ctx.stroke();
    ctx.fillStyle = '#ff5a78';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.6, y + s * 0.08);
    ctx.lineTo(cx + s * 0.62, y + s * 0.08);
    ctx.lineTo(cx + s * 0.5, y + s * 0.26);
    ctx.lineTo(cx - s * 0.5, y + s * 0.26);
    ctx.closePath();
    ctx.fill();
  } else if (proj.type === 'bomb') {
    const y = baseY - s * 0.65 - Math.sin(Math.min(1, proj.age / (proj.life || 1)) * Math.PI) * s * 0.7;
    const glow = ctx.createRadialGradient(cx, y, 2, cx, y, s * 1.3);
    glow.addColorStop(0, 'rgba(255,140,40,0.65)');
    glow.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, y, s * 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1626';
    ctx.beginPath();
    ctx.arc(cx, y + s * 0.15, s * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff6a12';
    ctx.fillRect(cx - s * 0.58, y + s * 0.1, s * 1.16, s * 0.16);
    ctx.strokeStyle = '#c9b28a';
    ctx.lineWidth = Math.max(1.5, s * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.1, y - s * 0.38);
    ctx.quadraticCurveTo(cx + s * 0.3, y - s * 0.72, cx + s * 0.48, y - s * 0.62);
    ctx.stroke();
    const spark = 0.6 + 0.4 * Math.sin(time * 22);
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(cx + s * 0.52, y - s * 0.64, s * 0.15 * spark, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return pal;
}

/** Item icons for the HUD slot and results cards. */
export function drawItemIcon(ctx, cx, cy, size, id, time) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy);
  const drawId = id === 'tripleShell' ? 'shell' : id === 'starShield' ? 'star' : id === 'banana' ? 'peel' : id === 'lightning' ? 'bolt' : id;
  switch (drawId) {
    case 'turbo': {
      const g = ctx.createRadialGradient(0, s * 0.12, 2, 0, s * 0.12, s * 0.5);
      g.addColorStop(0, '#fff7c2');
      g.addColorStop(0.45, '#ffd23f');
      g.addColorStop(1, '#ff5a1f');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, s * 0.12, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff7a1f';
      ctx.beginPath();
      ctx.moveTo(-s * 0.28, s * 0.02);
      ctx.quadraticCurveTo(-s * 0.04, -s * 0.42, s * 0.4, -s * 0.4);
      ctx.quadraticCurveTo(s * 0.08, -s * 0.2, s * 0.28, s * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3c0';
      ctx.beginPath();
      ctx.arc(-s * 0.04, s * 0.12, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(s * 0.34, -s * 0.3, s * 0.07, 0, Math.PI * 2);
      ctx.arc(-s * 0.36, -s * 0.2, s * 0.05, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'peel': {
      ctx.fillStyle = '#fff4dc';
      ctx.beginPath();
      ctx.ellipse(0, s * 0.14, s * 0.3, s * 0.2, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#74d94b';
      ctx.lineWidth = s * 0.14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, s * 0.02);
      ctx.quadraticCurveTo(-s * 0.42, -s * 0.3, -s * 0.14, -s * 0.34);
      ctx.moveTo(0, s * 0.02);
      ctx.quadraticCurveTo(0, -s * 0.34, s * 0.2, -s * 0.3);
      ctx.moveTo(s * 0.36, s * 0.02);
      ctx.quadraticCurveTo(s * 0.42, -s * 0.26, s * 0.24, -s * 0.36);
      ctx.stroke();
      ctx.fillStyle = '#5a3320';
      ctx.beginPath();
      ctx.ellipse(0, s * 0.14, s * 0.28, s * 0.16, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2ffb8';
      ctx.beginPath();
      ctx.arc(-s * 0.38, s * 0.02, s * 0.07, 0, Math.PI * 2);
      ctx.arc(s * 0.38, s * 0.02, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'shell': {
      const g = ctx.createRadialGradient(-s * 0.1, -s * 0.1, 2, 0, 0, s * 0.45);
      g.addColorStop(0, '#fff0e2');
      g.addColorStop(0.6, '#ff9db0');
      g.addColorStop(1, '#ff4f6d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.4, s * 0.3, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff6ea';
      ctx.lineWidth = s * 0.07;
      ctx.beginPath();
      ctx.arc(s * 0.04, s * 0.02, s * 0.2, 0.2, Math.PI * 1.8);
      ctx.arc(s * 0.04, s * 0.02, s * 0.1, 0.4, Math.PI * 1.9);
      ctx.stroke();
      ctx.fillStyle = '#ff4f6d';
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, -s * 0.18);
      ctx.lineTo(-s * 0.2, -s * 0.42);
      ctx.lineTo(-s * 0.08, -s * 0.2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'star': {
      const pulse = 0.92 + 0.08 * Math.sin(time * 6);
      ctx.fillStyle = 'rgba(255,225,74,0.3)';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.48 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe14a';
      ctx.strokeStyle = '#b06a00';
      ctx.lineWidth = s * 0.05;
      ctx.beginPath();
      for (let k = 0; k < 10; k += 1) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const r = k % 2 === 0 ? s * 0.4 : s * 0.18;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7a4100';
      ctx.beginPath();
      ctx.arc(-s * 0.1, -s * 0.02, s * 0.035, 0, Math.PI * 2);
      ctx.arc(s * 0.1, -s * 0.02, s * 0.035, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a4100';
      ctx.lineWidth = s * 0.035;
      ctx.beginPath();
      ctx.arc(0, s * 0.04, s * 0.09, 0.15, Math.PI - 0.15);
      ctx.stroke();
      break;
    }
    case 'bolt': {
      ctx.fillStyle = '#6fd6ff';
      ctx.strokeStyle = '#124a6b';
      ctx.lineWidth = s * 0.05;
      ctx.beginPath();
      ctx.moveTo(s * 0.12, -s * 0.42);
      ctx.lineTo(-s * 0.24, s * 0.04);
      ctx.lineTo(-s * 0.02, s * 0.04);
      ctx.lineTo(-s * 0.14, s * 0.42);
      ctx.lineTo(s * 0.28, -s * 0.08);
      ctx.lineTo(s * 0.04, -s * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0f8ff';
      ctx.beginPath();
      ctx.moveTo(s * 0.06, -s * 0.28);
      ctx.lineTo(-s * 0.12, s * 0.0);
      ctx.lineTo(s * 0.02, s * 0.0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'bomb': {
      const g = ctx.createRadialGradient(-s * 0.12, -s * 0.1, 2, 0, s * 0.06, s * 0.4);
      g.addColorStop(0, '#5a4a6e');
      g.addColorStop(1, '#171022');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, s * 0.08, s * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6a12';
      ctx.fillRect(-s * 0.34, s * 0.02, s * 0.68, s * 0.1);
      ctx.strokeStyle = '#c9b28a';
      ctx.lineWidth = s * 0.06;
      ctx.beginPath();
      ctx.moveTo(s * 0.08, -s * 0.24);
      ctx.quadraticCurveTo(s * 0.24, -s * 0.44, s * 0.34, -s * 0.34);
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(s * 0.38, -s * 0.36, s * 0.1 * (0.75 + 0.25 * Math.sin(time * 16)), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff4a1f';
      ctx.beginPath();
      ctx.arc(s * 0.38, -s * 0.36, s * 0.045, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ghost': {
      const pulse = 0.88 + 0.12 * Math.sin(time * 6);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#9de7ff';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.46 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#e8fbff';
      ctx.lineWidth = s * 0.06;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#cfefff';
      ctx.beginPath();
      ctx.moveTo(-s * 0.12, -s * 0.28);
      ctx.quadraticCurveTo(0, -s * 0.42, s * 0.12, -s * 0.28);
      ctx.lineTo(s * 0.06, s * 0.28);
      ctx.lineTo(-s * 0.06, s * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6fd6ff';
      ctx.beginPath();
      ctx.arc(-s * 0.22, s * 0.08, s * 0.07, 0, Math.PI * 2);
      ctx.arc(s * 0.22, s * 0.08, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'triple': {
      for (let k = 0; k < 3; k += 1) {
        const x = (k - 1) * s * 0.26;
        const g = ctx.createRadialGradient(x, 0, 2, x, 0, s * 0.24);
        g.addColorStop(0, '#fff7c2');
        g.addColorStop(0.5, '#b6ff6b');
        g.addColorStop(1, '#4fd23f');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, 0, s * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1b1328';
        ctx.lineWidth = s * 0.04;
        ctx.stroke();
      }
      ctx.fillStyle = '#1b1328';
      ctx.font = `700 ${s * 0.22}px ${FONT_LABEL}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('x3', 0, s * 0.02);
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

/** Low, painted boost-pad strip with small animated chevrons lying flat on the road. */
export function drawBoostPad(ctx, x1, y1, w1, x2, y2, w2, time, pal) {
  const hw = 0.3;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x2 - w2 * hw, y2);
  ctx.lineTo(x2 + w2 * hw, y2);
  ctx.lineTo(x1 + w1 * hw, y1);
  ctx.lineTo(x1 - w1 * hw, y1);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, y2, 0, y1);
  g.addColorStop(0, 'rgba(80,220,255,0.34)');
  g.addColorStop(1, 'rgba(80,120,255,0.16)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(210,246,255,0.45)';
  ctx.lineWidth = Math.max(1, w2 * 0.014);
  ctx.stroke();
  // Small chevrons scrolling along the strip toward the viewer.
  const steps = 3;
  for (let k = 0; k < steps; k += 1) {
    const f = ((time * 1.5 + k / steps) % 1);
    const midW = w2 + (w1 - w2) * f;
    const midX = x2 + (x1 - x2) * f;
    const midY = y2 + (y1 - y2) * f;
    ctx.strokeStyle = 'rgba(200,246,255,0.8)';
    ctx.lineWidth = Math.max(1, midW * 0.026);
    ctx.beginPath();
    ctx.moveTo(midX - midW * hw * 0.62, midY + midW * 0.026);
    ctx.lineTo(midX, midY - midW * 0.012);
    ctx.lineTo(midX + midW * hw * 0.62, midY + midW * 0.026);
    ctx.stroke();
  }
  ctx.restore();
}
