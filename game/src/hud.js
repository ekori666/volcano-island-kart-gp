// Race HUD: huge position counter, lap + race timer + best lap, minimap with 8 racer dots,
// speedometer with drift-boost meter, item slot with icon and name, countdown and flashes.
// Every panel sits inside the 1280x720 frame with a dark backing so every label reads cleanly.

import { CANVAS_W, CANVAS_H, COUNTS, FONT_DISPLAY, FONT_LABEL, formatTime, speedKmh } from './config.js';
import { ITEMS } from './data.js';
import { drawItemIcon } from './art.js';

/** Rounded dark panel with a bright border. */
function panel(ctx, x, y, w, h, border, fill = 'rgba(14,10,28,0.86)') {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = border;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 10);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.stroke();
  ctx.restore();
}

/** Text with a dark outline for contrast on any background. */
function label(ctx, text, x, y, font, fill, align = 'left', stroke = 'rgba(12,8,22,0.95)', lw = 5) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Wrap words to at most two lines inside maxWidth. */
function wrapTwo(ctx, text, font, maxWidth) {
  ctx.save();
  ctx.font = font;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  ctx.restore();
  return lines.slice(0, 2);
}

/** Minimap: track loop with all 8 racer dots (player largest, gold with pulse ring). */
function drawMinimap(ctx, race, x, y, w, h) {
  const track = race.track;
  panel(ctx, x, y, w, h, track.accent);
  const shortName = track.name.toUpperCase().split(' ')[0];
  label(ctx, `${shortName}${race.mirror ? ' · MIRROR' : ''}`, x + w / 2, y + 27, `400 16px ${FONT_DISPLAY}`, '#fff3d6', 'center', 'rgba(12,8,22,0.95)', 4);

  const cx = x + w / 2;
  const cy = y + 40 + (h - 52) / 2;
  const sx = (w - 46) / 2;
  const sy = (h - 58) / 2;
  const pts = track.mapPath;
  const n = pts.length;
  const toXY = (p) => ({ x: cx + p.x * sx, y: cy + p.y * sy });

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // soft glow under the track ribbon
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  for (let i = 0; i <= n; i += 1) {
    const p = toXY(pts[i % n]);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#f2ecff';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = track.accent;
  ctx.lineWidth = 2;
  ctx.stroke();

  // start/finish tick at t = 0
  const p0 = toXY(pts[0]);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(p0.x - 3, p0.y - 3, 6, 6);

  // racer dots
  const L = race.length;
  for (let i = race.racers.length - 1; i >= 0; i -= 1) {
    const racer = race.racers[i];
    const t = ((((racer.dist % L) + L) % L) / L) * n;
    const i0 = Math.floor(t) % n;
    const i1 = (i0 + 1) % n;
    const f = t - Math.floor(t);
    const a = toXY(pts[i0]);
    const b = toXY(pts[i1]);
    const dx = a.x + (b.x - a.x) * f;
    const dy = a.y + (b.y - a.y) * f;
    if (racer.isPlayer) {
      const pulse = 7 + 2.2 * Math.sin(race.skyTime * 6);
      ctx.strokeStyle = 'rgba(255,225,74,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dx, dy, pulse + 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffe14a';
      ctx.beginPath();
      ctx.arc(dx, dy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2a1020';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = racer.color;
      ctx.beginPath();
      ctx.arc(dx, dy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,6,20,0.9)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Item slot panel: icon, name, blurb and use hint. */
function drawItemSlot(ctx, race, x, y, w, h) {
  const player = race.player;
  const accent = race.track.accent;
  panel(ctx, x, y, w, h, accent);
  label(ctx, 'ITEM', x + 16, y + 25, `700 19px ${FONT_LABEL}`, '#ffd9a0', 'left', null, 0);

  const box = 78;
  const bx = x + 14;
  const by = y + 36;
  const def = player.item ? ITEMS.find((it) => it.id === player.item) : null;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bx, by, box, box, 12);
  ctx.fillStyle = def ? 'rgba(40,26,60,0.95)' : 'rgba(24,18,42,0.9)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = def ? def.color : 'rgba(255,255,255,0.3)';
  ctx.stroke();
  if (player.item) {
    const glow = ctx.createRadialGradient(bx + box / 2, by + box / 2, 4, bx + box / 2, by + box / 2, box * 0.62);
    glow.addColorStop(0, `${def.glow}55`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(bx, by, box, box);
    drawItemIcon(ctx, bx + box / 2, by + box / 2, 62, player.item, race.skyTime);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.font = `400 46px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', bx + box / 2, by + box / 2 + 2);
  }
  ctx.restore();

  const tx = x + 104;
  const maxW = w - 116;
  if (def) {
    const font = `700 25px ${FONT_LABEL}`;
    const lines = wrapTwo(ctx, def.name, font, maxW);
    lines.forEach((line, i) => {
      label(ctx, line, tx, y + 56 + i * 26, font, '#fff8ea', 'left', 'rgba(12,8,22,0.95)', 3);
    });
    label(ctx, def.blurb, tx, y + 56 + lines.length * 25 + 4, `600 18px ${FONT_LABEL}`, '#ffe27a', 'left', 'rgba(12,8,22,0.95)', 3);
    label(ctx, 'SPACE to use', tx, y + h - 14, `600 16px ${FONT_LABEL}`, '#bfe9ff', 'left', 'rgba(12,8,22,0.95)', 3);
  } else {
    label(ctx, 'No item', tx, y + 62, `700 26px ${FONT_LABEL}`, '#fff8ea', 'left', 'rgba(12,8,22,0.95)', 3);
    label(ctx, 'Drive through ? boxes', tx, y + 88, `600 17px ${FONT_LABEL}`, '#ffd9a0', 'left', 'rgba(12,8,22,0.95)', 3);
  }
}

/** Speed panel with speedometer and drift-boost meter. */
function drawSpeedPanel(ctx, race, x, y, w, h) {
  const player = race.player;
  const accent = race.track.accent;
  panel(ctx, x, y, w, h, accent);
  label(ctx, 'SPEED', x + 16, y + 25, `700 19px ${FONT_LABEL}`, '#ffd9a0', 'left', null, 0);

  const kmh = speedKmh(player.speed);
  const boost = player.boostTimer > 0;
  ctx.save();
  ctx.font = `400 64px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const num = String(kmh);
  const grad = ctx.createLinearGradient(0, y + 34, 0, y + 88);
  if (boost) {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#ffe14a');
    grad.addColorStop(1, '#ff8a1f');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#ffd9a0');
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(10,6,20,0.95)';
  ctx.strokeText(num, x + w / 2, y + 88);
  ctx.fillStyle = grad;
  ctx.fillText(num, x + w / 2, y + 88);
  ctx.restore();
  label(ctx, 'km/h', x + w / 2, y + 108, `700 20px ${FONT_LABEL}`, '#ffd9a0', 'center', 'rgba(10,6,20,0.95)', 3);

  // Drift boost meter.
  const meterLabel = boost ? 'BOOST ACTIVE' : player.drifting ? 'DRIFT CHARGING' : 'DRIFT BOOST';
  label(ctx, meterLabel, x + 16, y + 130, `700 16px ${FONT_LABEL}`, boost ? '#ffe14a' : player.drifting ? '#8ff3ff' : '#ffd9a0', 'left', 'rgba(10,6,20,0.95)', 3);
  const bx = x + 16;
  const by = y + 137;
  const bw = w - 32;
  const bh = 14;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 7);
  ctx.fillStyle = 'rgba(38,26,58,0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const charge = boost ? 1 : Math.min(1, player.driftCharge / 1.1);
  if (charge > 0.01) {
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 2, Math.max(6, (bw - 4) * charge), bh - 4, 5);
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    if (boost) {
      g.addColorStop(0, '#ff8a1f');
      g.addColorStop(1, '#fff3a0');
    } else {
      g.addColorStop(0, '#27b6ff');
      g.addColorStop(1, '#8ff3ff');
    }
    ctx.fillStyle = g;
    ctx.fill();
  }
  // segment ticks
  ctx.strokeStyle = 'rgba(14,10,28,0.6)';
  ctx.lineWidth = 2;
  for (let k = 1; k < 5; k += 1) {
    ctx.beginPath();
    ctx.moveTo(bx + (bw * k) / 5, by + 2);
    ctx.lineTo(bx + (bw * k) / 5, by + bh - 2);
    ctx.stroke();
  }
  // Drift tier pips (blue -> orange -> purple).
  const tierColors = ['#27b6ff', '#ff8a1f', '#b07bff'];
  for (let t = 0; t < 3; t += 1) {
    ctx.beginPath();
    ctx.arc(bx + bw - 12 - (2 - t) * 16, by - 10, 5, 0, Math.PI * 2);
    ctx.fillStyle = (player.driftTier || 0) >= t + 1 ? tierColors[t] : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(10,6,20,0.9)';
    ctx.stroke();
  }
  ctx.restore();

  // Slipstream meter.
  const ssy = y + 162;
  label(ctx, 'SLIPSTREAM', x + 16, y + 150, `700 14px ${FONT_LABEL}`, player.slipstream > 0.6 ? '#8ff3ff' : '#ffd9a0', 'left', 'rgba(10,6,20,0.95)', 3);
  const ssx = x + 16;
  const ssbw = w - 32;
  const ssbh = 10;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(ssx, ssy, ssbw, ssbh, 5);
  ctx.fillStyle = 'rgba(38,26,58,0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (player.slipstream > 0.01) {
    ctx.beginPath();
    ctx.roundRect(ssx + 2, ssy + 2, Math.max(4, (ssbw - 4) * player.slipstream), ssbh - 4, 4);
    const sg = ctx.createLinearGradient(ssx, 0, ssx + ssbw, 0);
    sg.addColorStop(0, '#6fd6ff');
    sg.addColorStop(1, '#ffffff');
    ctx.fillStyle = sg;
    ctx.fill();
  }
  ctx.restore();
}

/** Draw the whole race HUD for the current frame. */
export function drawHud(ctx, race) {
  const player = race.player;
  const accent = race.track.accent;
  const lap = Math.max(1, Math.min(COUNTS.laps, Math.floor(Math.max(0, player.dist) / race.length) + 1));
  const bestLap = player.bestLap;

  // POSITION panel (top-left).
  const px = 16;
  const py = 14;
  const pw = 200;
  const ph = 148;
  panel(ctx, px, py, pw, ph, '#ffb02e');
  label(ctx, 'POSITION', px + 16, py + 26, `700 20px ${FONT_LABEL}`, '#ffd9a0', 'left', null, 0);
  ctx.save();
  ctx.font = `400 82px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'alphabetic';
  const posText = String(player.position);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(10,6,20,0.95)';
  ctx.strokeText(posText, px + 16, py + 112);
  const pg = ctx.createLinearGradient(0, py + 44, 0, py + 116);
  pg.addColorStop(0, '#fff7c2');
  pg.addColorStop(0.55, '#ffe14a');
  pg.addColorStop(1, '#ff9a1f');
  ctx.fillStyle = pg;
  ctx.fillText(posText, px + 16, py + 112);
  const posW = ctx.measureText(posText).width;
  ctx.font = `400 40px ${FONT_DISPLAY}`;
  ctx.lineWidth = 6;
  ctx.strokeText(`/${COUNTS.racers}`, px + 22 + posW, py + 112);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(`/${COUNTS.racers}`, px + 22 + posW, py + 112);
  ctx.restore();
  label(ctx, `${race.laps} LAP GRAND PRIX`, px + 16, py + 136, `600 16px ${FONT_LABEL}`, '#bfe9ff', 'left', 'rgba(12,8,22,0.95)', 3);

  // LAP / TIME / BEST panel (under position).
  const lx = 16;
  const ly = 172;
  const lw = 200;
  const lh = 112;
  panel(ctx, lx, ly, lw, lh, '#ffb02e');
  label(ctx, 'LAP', lx + 16, ly + 28, `700 19px ${FONT_LABEL}`, '#ffd9a0', 'left', null, 0);
  label(ctx, `${lap}/${COUNTS.laps}`, lx + lw - 16, ly + 36, `400 36px ${FONT_DISPLAY}`, '#fff8ea', 'right', 'rgba(10,6,20,0.95)', 5);
  label(ctx, 'TIME', lx + 16, ly + 66, `700 17px ${FONT_LABEL}`, '#ffd9a0', 'left', null, 0);
  label(ctx, formatTime(race.time), lx + lw - 16, ly + 68, `700 23px ${FONT_LABEL}`, '#fff8ea', 'right', 'rgba(10,6,20,0.95)', 4);
  label(ctx, 'BEST', lx + 16, ly + 96, `700 17px ${FONT_LABEL}`, '#ffd9a0', 'left', null, 0);
  label(ctx, bestLap === null ? '--:--.--' : formatTime(bestLap), lx + lw - 16, ly + 98, `700 23px ${FONT_LABEL}`, bestLap === null ? '#cdc4dd' : '#8ff3ff', 'right', 'rgba(10,6,20,0.95)', 4);

  // Minimap (top-right).
  drawMinimap(ctx, race, CANVAS_W - 228, 14, 212, 208);

  // Speed + drift meter (bottom-right).
  drawSpeedPanel(ctx, race, CANVAS_W - 240, 534, 224, 178);

  // Item slot (bottom-left).
  drawItemSlot(ctx, race, 16, 570, 248, 136);

  // Boost flag small chip under minimap? keep track name in minimap only.

  // Flashes (top center).
  const flashes = race.flashes;
  for (let i = 0; i < flashes.length; i += 1) {
    const f = flashes[i];
    const t = f.age / f.life;
    const pop = f.age < 0.16 ? 0.75 + (f.age / 0.16) * 0.25 : 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
    ctx.translate(CANVAS_W / 2, 112 + i * 46);
    ctx.scale(pop, pop);
    ctx.font = `400 44px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(10,6,20,0.95)';
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }

  // Countdown 3-2-1 and GO!
  if (race.phase === 'countdown') {
    const n = Math.max(1, Math.ceil(race.countdown));
    const frac = race.countdown - Math.floor(race.countdown);
    const pop = 1 + (1 - frac) * 0.18;
    ctx.save();
    ctx.translate(CANVAS_W / 2, 330);
    ctx.scale(pop, pop);
    ctx.font = `400 200px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 16;
    ctx.strokeStyle = 'rgba(10,6,20,0.95)';
    ctx.strokeText(String(n), 0, 0);
    const g = ctx.createLinearGradient(0, -90, 0, 90);
    g.addColorStop(0, '#fff7c2');
    g.addColorStop(0.5, '#ffe14a');
    g.addColorStop(1, '#ff7a1f');
    ctx.fillStyle = g;
    ctx.fillText(String(n), 0, 0);
    ctx.restore();
    label(ctx, `${race.track.name.toUpperCase()} · ${race.laps} LAPS · ${COUNTS.racers} RACERS`, CANVAS_W / 2, 452, `700 26px ${FONT_LABEL}`, '#fff8ea', 'center', 'rgba(10,6,20,0.95)', 5);
  } else if (race.goFlash > 0 && race.phase !== 'finished') {
    const t = 1 - race.goFlash / 1.35;
    const pop = 1 + Math.max(0, 0.4 - t) * 0.6;
    ctx.save();
    ctx.globalAlpha = Math.min(1, race.goFlash * 2.2);
    ctx.translate(CANVAS_W / 2, 320);
    ctx.scale(pop, pop);
    ctx.font = `400 170px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 16;
    ctx.strokeStyle = 'rgba(10,6,20,0.95)';
    ctx.strokeText('GO!', 0, 0);
    ctx.fillStyle = '#8ff3ff';
    ctx.fillText('GO!', 0, 0);
    ctx.restore();
  }

  // Star shield / storm shrink / boost status chips above the item slot? small readable chips.
  const chips = [];
  if (player.starTimer > 0) chips.push({ text: `STAR SHIELD ${player.starTimer.toFixed(1)}s`, color: '#ffe14a' });
  if (player.shrinkTimer > 0) chips.push({ text: `SHRUNK ${player.shrinkTimer.toFixed(1)}s`, color: '#8ff3ff' });
  if (player.boostTimer > 0) chips.push({ text: `TURBO ${player.boostTimer.toFixed(1)}s`, color: '#ff9a3c' });
  for (let i = 0; i < chips.length; i += 1) {
    const cx = 16 + i * 0;
    const cy = 552 - i * 30 - 6;
    ctx.save();
    ctx.font = `700 18px ${FONT_LABEL}`;
    const w = ctx.measureText(chips[i].text).width + 22;
    ctx.beginPath();
    ctx.roundRect(cx, cy - 22, w, 28, 14);
    ctx.fillStyle = 'rgba(14,10,28,0.88)';
    ctx.fill();
    ctx.strokeStyle = chips[i].color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = chips[i].color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(chips[i].text, cx + 11, cy - 7);
    ctx.restore();
  }
  return accent;
}

export { CANVAS_H };
