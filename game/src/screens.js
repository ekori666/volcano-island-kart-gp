// Full-screen UI over the world: the title/intro screen (name, pills, story, controls,
// fairness line, 3 track select cards, Start), the pause/help overlay and the results /
// podium screen with confetti and the 8-racer results table.

import { CANVAS_W, CANVAS_H, COUNTS, FONT_DISPLAY, FONT_LABEL, formatTime } from './config.js';
import { TRACKS } from './data.js';
import { drawKart } from './art.js';

const W = CANVAS_W;
const H = CANVAS_H;

/** Clickable regions shared with main.js. */
export const TITLE_LAYOUT = {
  cards: [
    { x: 640, y: 60, w: 150, h: 124 },
    { x: 800, y: 60, w: 150, h: 124 },
    { x: 960, y: 60, w: 150, h: 124 },
    { x: 1120, y: 60, w: 150, h: 124 },
    { x: 640, y: 196, w: 150, h: 124 },
    { x: 800, y: 196, w: 150, h: 124 },
    { x: 960, y: 196, w: 150, h: 124 },
    { x: 1120, y: 196, w: 150, h: 124 },
  ],
  start: { x: 640, y: 340, w: 258, h: 74 },
  championship: { x: 912, y: 340, w: 258, h: 74 },
  mirrorToggle: { x: 1080, y: 24, w: 180, h: 40 },
  pauseResume: { x: 480, y: 548, w: 320, h: 46 },
};
export const RESULTS_LAYOUT = {
  again: { x: 652, y: 650, w: 280, h: 50 },
  select: { x: 948, y: 650, w: 292, h: 50 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Text with dark outline for readability over any art. */
function txt(ctx, text, x, y, font, fill, align = 'left', stroke = 'rgba(10,6,20,0.95)', lw = 5) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Largest font size (<= maxSize) at which text fits maxWidth. */
function fitFont(ctx, text, weight, maxSize, maxWidth, family = FONT_DISPLAY) {
  let size = maxSize;
  ctx.save();
  for (let i = 0; i < 24; i += 1) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.restore();
  return size;
}

/** Word-wrap into lines at most maxWidth wide. */
function wrapLines(ctx, text, font, maxWidth) {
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
  return lines;
}

/** Small stylized track preview card art. */
function drawTrackPreview(ctx, track, x, y, w, h) {
  const pal = track.palette;
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.62, pal.skyMid);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // sun / moon
  ctx.fillStyle = pal.sun;
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  ctx.arc(x + w * 0.72, y + h * 0.34, h * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // mountain / volcano
  ctx.fillStyle = pal.mountainNear;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.06, y + h * 0.68);
  ctx.lineTo(x + w * 0.34, y + h * 0.3);
  ctx.lineTo(x + w * 0.48, y + h * 0.5);
  ctx.lineTo(x + w * 0.62, y + h * 0.36);
  ctx.lineTo(x + w * 0.94, y + h * 0.68);
  ctx.closePath();
  ctx.fill();
  if (track.volcano) {
    ctx.fillStyle = pal.lava;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.34, y + h * 0.32);
    ctx.lineTo(x + w * 0.3, y + h * 0.52);
    ctx.lineTo(x + w * 0.36, y + h * 0.68);
    ctx.lineTo(x + w * 0.4, y + h * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  // terrain and road
  ctx.fillStyle = pal.groundA;
  ctx.fillRect(x, y + h * 0.66, w, h * 0.34);
  ctx.fillStyle = pal.roadB;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.38, y + h * 0.66);
  ctx.lineTo(x + w * 0.62, y + h * 0.66);
  ctx.lineTo(x + w * 0.86, y + h);
  ctx.lineTo(x + w * 0.14, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.rumbleA;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.38, y + h * 0.66);
  ctx.lineTo(x + w * 0.14, y + h);
  ctx.moveTo(x + w * 0.62, y + h * 0.66);
  ctx.lineTo(x + w * 0.86, y + h);
  ctx.stroke();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = pal.lane;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y + h * 0.68);
  ctx.lineTo(x + w * 0.5, y + h);
  ctx.stroke();
  ctx.setLineDash([]);
  // tiny kart silhouette
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.62, y + h * 0.88, w * 0.075, h * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b1328';
  ctx.fillRect(x + w * 0.55, y + h * 0.86, w * 0.14, h * 0.05);
  ctx.restore();
}

/** Pills row: 5 tracks, 12 racers, 8 items (values come from COUNTS). */
function drawPills(ctx, x, y, time) {
  const pills = [
    { text: `${COUNTS.tracks} TRACKS`, color: '#ffb02e' },
    { text: `${COUNTS.layouts} LAYOUTS`, color: '#b07bff' },
    { text: `${COUNTS.racers} RACERS`, color: '#5fd6ff' },
    { text: `${COUNTS.items} ITEMS`, color: '#ff7fb2' },
    { text: `${COUNTS.corners} CORNERS`, color: '#8ff3ff' },
    { text: `${COUNTS.shortcuts} SHORTCUTS`, color: '#ffe14a' },
    { text: `${COUNTS.cupRounds}-ROUND CUP`, color: '#b6ff6b' },
  ];
  let cx = x;
  let cy = y;
  for (const pill of pills) {
    ctx.save();
    ctx.font = `700 19px ${FONT_LABEL}`;
    const tw = ctx.measureText(pill.text).width;
    const pw = tw + 30;
    if (cx + pw > x + 652 && cx > x) {
      cx = x;
      cy += 44;
    }
    rr(ctx, cx, cy, pw, 34, 17);
    ctx.fillStyle = 'rgba(14,10,28,0.9)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = pill.color;
    ctx.stroke();
    ctx.fillStyle = pill.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(pill.text, cx + 15, cy + 18 + Math.sin(time * 2 + cx * 0.01) * 0.6);
    ctx.restore();
    cx += pw + 10;
  }
}

/** Title / intro over the live track scene. */
export function drawTitle(ctx, selectedTrack, time, mirror = false) {
  // Dim the live scene behind the UI so every line of text stays clean, then shade the left.
  ctx.fillStyle = 'rgba(8,5,20,0.46)';
  ctx.fillRect(0, 0, W, H);
  const shade = ctx.createLinearGradient(0, 0, 900, 0);
  shade.addColorStop(0, 'rgba(8,5,20,0.93)');
  shade.addColorStop(0.68, 'rgba(8,5,20,0.84)');
  shade.addColorStop(0.86, 'rgba(8,5,20,0.32)');
  shade.addColorStop(1, 'rgba(8,5,20,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 920, H);
  const bottom = ctx.createLinearGradient(0, 480, 0, H);
  bottom.addColorStop(0, 'rgba(8,5,20,0)');
  bottom.addColorStop(1, 'rgba(8,5,20,0.72)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, 480, W, 240);

  const lx = 36;
  const colW = 652;

  // Kicker badge.
  ctx.save();
  rr(ctx, lx, 40, 330, 32, 16);
  ctx.fillStyle = 'rgba(255,176,46,0.16)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffb02e';
  ctx.stroke();
  ctx.font = `700 18px ${FONT_LABEL}`;
  ctx.fillStyle = '#ffe14a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ORIGINAL OFFLINE KART RACER · GRAND PRIX', lx + 16, 57);
  ctx.restore();

  // Title in a slanted racing display face, two lines, fitted to the column.
  const line1 = 'VOLCANO ISLAND';
  const line2 = 'KART GP';
  const size1 = fitFont(ctx, line1, 400, 72, colW);
  const size2 = fitFont(ctx, line2, 400, 104, colW * 0.78);
  const g1 = ctx.createLinearGradient(0, 92, 0, 154);
  g1.addColorStop(0, '#fff7c2');
  g1.addColorStop(0.55, '#ffd23f');
  g1.addColorStop(1, '#ff7a1f');
  ctx.save();
  ctx.font = `400 ${size1}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20,7,32,0.96)';
  ctx.strokeText(line1, lx, 148);
  ctx.fillStyle = g1;
  ctx.fillText(line1, lx, 148);
  const g2 = ctx.createLinearGradient(0, 178, 0, 254);
  g2.addColorStop(0, '#ffffff');
  g2.addColorStop(0.5, '#ffb02e');
  g2.addColorStop(1, '#ff3d6e');
  ctx.font = `400 ${size2}px ${FONT_DISPLAY}`;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(20,7,32,0.96)';
  ctx.strokeText(line2, lx, 242);
  ctx.fillStyle = g2;
  ctx.fillText(line2, lx, 242);
  ctx.restore();

  // Live-count pills.
  drawPills(ctx, lx, 264, time);

  // 3-line story.
  const storyFont = `600 19px ${FONT_LABEL}`;
  const story = [
    'Volcano Island Kart GP — 8 tracks, 16 layouts, 16 racers, 12 items, 96 named corners, 24 shortcuts, 8-round championship cup.',
    'Drift the bends, smash ? boxes, draft rivals and rocket past fifteen rivals for the GP crown.',
    'Sakura shrines, neon harbors and mirage dunes are all waiting on the grid tonight.',
  ];
  ctx.save();
  ctx.font = storyFont;
  let sy = 334;
  for (const line of story) {
    for (const wrapped of wrapLines(ctx, line, storyFont, colW)) {
      txt(ctx, wrapped, lx, sy, storyFont, '#fff3e0', 'left', 'rgba(10,6,20,0.92)', 4);
      sy += 26;
    }
  }
  ctx.restore();

  // Controls + rules + fairness panel (two columns + fairness line).
  const boxY = 414;
  const boxH = 170;
  ctx.save();
  rr(ctx, lx, boxY, colW, boxH, 14);
  ctx.fillStyle = 'rgba(14,10,28,0.92)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,176,46,0.85)';
  ctx.stroke();
  ctx.font = `700 19px ${FONT_LABEL}`;
  ctx.fillStyle = '#ffd23f';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('CONTROLS & RULES', lx + 16, boxY + 28);
  ctx.restore();
  const ruleFont = `600 17px ${FONT_LABEL}`;
  const col1 = [
    'Drive: ↑/W gas · ↓/S brake · ←→/A D steer',
    'SHIFT hold drift (blue/orange/purple tiers) · SPACE/E item',
    'P pause · R restart · M mute · H help',
  ];
  const col2 = [
    'Drift: hold SHIFT, release for tiered boost.',
    'Slipstream: draft rivals for burst · shortcuts skip ahead.',
    '? boxes give items · blue pads boost.',
  ];
  ctx.save();
  ctx.font = ruleFont;
  for (let i = 0; i < 3; i += 1) {
    // two-column rules text drawn below
    const ly2 = boxY + 54 + i * 25;
    txt(ctx, col1[i], lx + 16, ly2, ruleFont, '#f4ecff', 'left', 'rgba(10,6,20,0.95)', 3);
    txt(ctx, col2[i], lx + 380, ly2, ruleFont, '#f4ecff', 'left', 'rgba(10,6,20,0.95)', 3);
  }
  ctx.restore();
  txt(ctx, 'Fairness: AI rubber-banding is capped — clean lines, drift boosts, slipstream and shortcuts win.', lx + 16, boxY + boxH - 18, `700 17px ${FONT_LABEL}`, '#8ff3ff', 'left', 'rgba(10,6,20,0.95)', 3);

  // Footer lines (left).
  txt(ctx, 'Desktop Chrome · keyboard + mouse · offline · no network requests', lx, 612, `600 17px ${FONT_LABEL}`, '#d9d0ee', 'left', 'rgba(10,6,20,0.95)', 3);
  txt(ctx, 'Original art, sound & names, all drawn and synthesized in code.', lx, 636, `600 17px ${FONT_LABEL}`, '#d9d0ee', 'left', 'rgba(10,6,20,0.95)', 3);

  // Mirror toggle button (top right).
  const mt = TITLE_LAYOUT.mirrorToggle;
  ctx.save();
  rr(ctx, mt.x, mt.y, mt.w, mt.h, 12);
  ctx.fillStyle = mirror ? 'rgba(120,80,255,0.35)' : 'rgba(14,10,28,0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = mirror ? '#b07bff' : 'rgba(255,255,255,0.3)';
  ctx.stroke();
  ctx.restore();
  txt(ctx, mirror ? 'MIRROR: ON' : 'MIRROR: OFF', mt.x + mt.w / 2, mt.y + 26, `700 20px ${FONT_LABEL}`, mirror ? '#d8b4ff' : '#fff8ea', 'center', 'rgba(10,6,20,0.95)', 4);

  // Right column: track select cards + Start.
  const rx = 684;
  txt(ctx, 'CHOOSE YOUR CIRCUIT', rx + 2, 54, `400 26px ${FONT_DISPLAY}`, '#fff3d6', 'left', 'rgba(10,6,20,0.95)', 6);
  for (let i = 0; i < TRACKS.length; i += 1) {
    const track = TRACKS[i];
    const card = TITLE_LAYOUT.cards[i];
    const selected = i === selectedTrack;
    ctx.save();
    if (selected) {
      ctx.shadowColor = 'rgba(255,176,46,0.7)';
      ctx.shadowBlur = 20;
    }
    rr(ctx, card.x, card.y, card.w, card.h, 16);
    ctx.fillStyle = selected ? 'rgba(32,20,44,0.96)' : 'rgba(14,10,28,0.92)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeStyle = selected ? '#ffb02e' : 'rgba(255,255,255,0.22)';
    ctx.stroke();
    ctx.restore();

    const cardTxt = selected ? '#fff8ea' : '#e2daee';
    drawTrackPreview(ctx, track, card.x + 8, card.y + 8, 64, card.h - 16);

    const tx = card.x + 80;
    const maxTextW = card.w - 88;

    const nameSize = fitFont(ctx, track.name, 400, 14, maxTextW, FONT_DISPLAY);
    txt(ctx, track.name, tx, card.y + 24, `400 ${nameSize}px ${FONT_DISPLAY}`, cardTxt, 'left', 'rgba(10,6,20,0.95)', 4);
    const tagFont = `600 11px ${FONT_LABEL}`;
    const tagLines = wrapLines(ctx, track.tagline, tagFont, maxTextW).slice(0, 2);
    let ty = card.y + 38;
    for (const line of tagLines) {
      txt(ctx, line, tx, ty, tagFont, '#ffd9a0', 'left', 'rgba(10,6,20,0.95)', 3);
      ty += 13;
    }

    // mini pills (wrap to a second row if needed, keep inside the card)
    const chips = [`${COUNTS.laps} LAPS`, `GRID ${COUNTS.racers}`, track.night ? 'NIGHT' : track.skyType === 'day' ? 'BRIGHT DAY' : 'SUNSET'];
    const chipFont = `700 11px ${FONT_LABEL}`;
    ctx.save();
    ctx.font = chipFont;
    let cx = tx;
    let cy = ty + 4;
    for (let c = 0; c < chips.length; c += 1) {
      const cw = ctx.measureText(chips[c]).width + 12;
      if (cx + cw > card.x + card.w - 6 && cx > tx) {
        cx = tx;
        cy += 16;
      }
      rr(ctx, cx, cy, cw, 16, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fill();
      ctx.strokeStyle = c === 0 ? track.accent : 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = c === 0 ? '#fff8ea' : '#e2daee';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(chips[c], cx + 6, cy + 8.5);
      cx += cw + 4;
    }
    ctx.restore();
    txt(ctx, selected ? 'SELECTED' : 'Click to pick', tx, card.y + card.h - 12, `600 12px ${FONT_LABEL}`, selected ? '#ffd23f' : '#bfb5d6', 'left', 'rgba(10,6,20,0.95)', 3);
  }

  // Mode buttons.
  const drawModeButton = (btn, text, fill0, fill1, sub) => {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.4);
    ctx.save();
    ctx.shadowColor = 'rgba(255,120,40,0.7)';
    ctx.shadowBlur = 12 + pulse * 8;
    const bg = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
    bg.addColorStop(0, fill0);
    bg.addColorStop(1, fill1);
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 16);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff0c2';
    ctx.stroke();
    ctx.restore();
    txt(ctx, text, btn.x + btn.w / 2, btn.y + 34, `400 26px ${FONT_DISPLAY}`, '#ffffff', 'center', 'rgba(40,14,20,0.95)', 5);
    txt(ctx, sub, btn.x + btn.w / 2, btn.y + 58, `600 15px ${FONT_LABEL}`, '#fff3d6', 'center', 'rgba(40,14,20,0.95)', 3);
  };
  drawModeButton(TITLE_LAYOUT.start, 'SINGLE RACE  ▶', '#ffb02e', '#e0345e', 'ENTER · one circuit');
  drawModeButton(TITLE_LAYOUT.championship, 'CHAMPIONSHIP  ▶', '#4fe07a', '#1f8a4f', 'all 8 tracks · points');
  // Dark backdrop so no background kart sits behind the footer lines.
  ctx.save();
  ctx.fillStyle = 'rgba(8,5,20,0.72)';
  rr(ctx, rx, 452, 260, 62, 12);
  ctx.fill();
  ctx.restore();
  txt(ctx, 'ENTER single · C championship · ←/→ choose circuit', rx + 2, 470, `600 17px ${FONT_LABEL}`, '#fff3d6', 'left', 'rgba(10,6,20,0.95)', 3);
  txt(ctx, 'M mute  ·  H help', rx + 2, 494, `600 16px ${FONT_LABEL}`, '#d9d0ee', 'left', 'rgba(10,6,20,0.95)', 3);
}

/** Pause + help overlay. */
export function drawPause(ctx, race, time, muted) {
  ctx.fillStyle = 'rgba(7,4,16,0.74)';
  ctx.fillRect(0, 0, W, H);
  const x = 330;
  const y = 96;
  const w = 620;
  const h = 528;
  ctx.save();
  rr(ctx, x, y, w, h, 20);
  ctx.fillStyle = 'rgba(18,12,34,0.97)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffb02e';
  ctx.stroke();
  ctx.restore();
  txt(ctx, 'PAUSED', W / 2, y + 68, `400 64px ${FONT_DISPLAY}`, '#ffe14a', 'center', 'rgba(10,6,20,0.95)', 8);
  txt(ctx, `${race.track.name} · LAP ${Math.max(1, Math.min(COUNTS.laps, Math.floor(Math.max(0, race.player.dist) / race.length) + 1))}/${COUNTS.laps} · POSITION ${race.player.position}/${COUNTS.racers}`, W / 2, y + 102, `700 22px ${FONT_LABEL}`, '#ffd9a0', 'center', null, 0);

  const lines = [
    ['↑/W', 'Accelerate'],
    ['↓/S', 'Brake'],
    ['← → / A D', 'Steer'],
    ['SHIFT (hold)', 'Drift + mini-turbo on release'],
    ['SPACE / E', 'Use item'],
    ['P / ESC', 'Pause / resume'],
    ['H', 'This help'],
    ['R', 'Restart race'],
    ['T', 'Back to track select'],
    ['M', muted ? 'Unmute sound' : 'Mute sound'],
  ];
  const colL = x + 52;
  for (let i = 0; i < lines.length; i += 1) {
    const col = i < 5 ? 0 : 1;
    const row = i % 5;
    const lx = colL + col * 288;
    const ly = y + 150 + row * 50;
    txt(ctx, lines[i][0], lx, ly, `700 22px ${FONT_LABEL}`, '#ffe14a', 'left', 'rgba(10,6,20,0.95)', 4);
    txt(ctx, lines[i][1], lx, ly + 20, `600 18px ${FONT_LABEL}`, '#f4ecff', 'left', 'rgba(10,6,20,0.95)', 3);
  }
  txt(ctx, 'Drift boost meter fills while you drift — release for a turbo.', W / 2, y + 430, `600 18px ${FONT_LABEL}`, '#8ff3ff', 'center', 'rgba(10,6,20,0.95)', 3);
  // Resume button.
  const btn = TITLE_LAYOUT.pauseResume;
  ctx.save();
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 23);
  ctx.fillStyle = '#ff7a1f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff0c2';
  ctx.stroke();
  ctx.restore();
  txt(ctx, 'RESUME  (P / ESC)', W / 2, btn.y + 31, `700 24px ${FONT_LABEL}`, '#ffffff', 'center', 'rgba(60,12,10,0.9)', 4);
  return time;
}

/** Results + podium screen with confetti, checkered flags and the 8-racer table. */
export function drawResults(ctx, race, time) {
  const result = race.results;
  if (!result) return;
  const champ = race.championship || null;
  const isChamp = !!champ;
  const finalTrack = isChamp && champ.trackIndex >= COUNTS.tracks - 1;
  let entries = result.entries;
  let cupEntries = null;
  if (isChamp) {
    cupEntries = race.racers.map((racer) => {
      const raceEntry = entries.find((e) => e.racer === racer);
      return {
        racer,
        name: racer.name,
        role: racer.role,
        color: racer.color,
        dark: racer.dark,
        trim: racer.trim,
        number: racer.number,
        isPlayer: racer.isPlayer,
        points: champ.points[racer.index] || 0,
        racePos: raceEntry ? raceEntry.position : racer.position,
        time: raceEntry ? raceEntry.time : 0,
        bestLap: raceEntry ? raceEntry.bestLap : null,
      };
    }).sort((a, b) => b.points - a.points || a.racePos - b.racePos);
    cupEntries.forEach((e, i) => { e.position = i + 1; e.racer.position = i + 1; });
    entries = cupEntries;
  }
  const accent = race.track.accent;

  // Dark stage wash.
  ctx.fillStyle = 'rgba(8,5,18,0.62)';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.28, 330, 40, W * 0.28, 330, 520);
  glow.addColorStop(0, 'rgba(255,150,50,0.22)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 720, H);

  // Checkered ribbons in the top corners.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side === -1 ? 0 : W, 0);
    ctx.scale(side === -1 ? 1 : -1, 1);
    const cell = 16;
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 13; c += 1) {
        const wave = Math.sin(c * 0.55 + time * 3 + r * 0.8) * 5;
        ctx.fillStyle = (r + c) % 2 === 0 ? '#fff6e8' : '#181026';
        ctx.fillRect(c * cell + 6, r * cell + 6 + wave - c * 1.6, cell, cell);
      }
    }
    ctx.restore();
  }

  // Confetti.
  ctx.save();
  const confCols = ['#ffe14a', '#ff5a4f', '#5fd6ff', '#8fe04a', '#ff8ad8', '#ffffff', '#ffb02e'];
  for (let i = 0; i < 90; i += 1) {
    const sx = (i * 173.3) % W;
    const speed = 46 + (i % 7) * 14;
    const yy = ((i * 47.7 + time * speed) % (H + 40)) - 20;
    const xx = sx + Math.sin(time * 1.6 + i) * 22;
    ctx.save();
    ctx.translate(xx, yy);
    ctx.rotate(time * (1.5 + (i % 5) * 0.5) + i);
    ctx.fillStyle = confCols[i % confCols.length];
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-5, -3, 10 + (i % 3) * 2, 6);
    ctx.restore();
  }
  ctx.restore();

  // Header.
  if (isChamp) {
    txt(ctx, finalTrack ? 'CHAMPIONSHIP CUP FINAL' : 'CHAMPIONSHIP CUP', 44, 70, `400 46px ${FONT_DISPLAY}`, '#ffe14a', 'left', 'rgba(10,6,20,0.95)', 9);
    txt(ctx, `TRACK ${champ.trackIndex + 1}/${COUNTS.tracks} COMPLETE · ${race.track.name.toUpperCase()} · ${COUNTS.racers} RACERS`, 46, 98, `700 20px ${FONT_LABEL}`, '#ffd9a0', 'left', 'rgba(10,6,20,0.95)', 4);
  } else {
    txt(ctx, 'RACE COMPLETE', 44, 70, `400 56px ${FONT_DISPLAY}`, '#ffe14a', 'left', 'rgba(10,6,20,0.95)', 9);
    txt(ctx, `${race.track.name.toUpperCase()} · ${COUNTS.laps} LAPS · ${COUNTS.racers} RACERS`, 46, 98, `700 22px ${FONT_LABEL}`, '#ffd9a0', 'left', 'rgba(10,6,20,0.95)', 4);
  }

  // Podium stage.
  const stageY = 520;
  const slots = [
    { entry: entries[1], cx: 148, top: 392, w: 150, label: '2', color: '#c9d2e6', dark: '#6f7a94' },
    { entry: entries[0], cx: 336, top: 330, w: 172, label: '1', color: '#ffe14a', dark: '#b47a00' },
    { entry: entries[2], cx: 524, top: 420, w: 146, label: '3', color: '#e59a5c', dark: '#8a4a1d' },
  ];
  for (const slot of slots) {
    if (!slot.entry) continue;
    // Kart on top of the block.
    const kr = slot.entry.racer;
    drawKart(ctx, slot.cx, slot.top + 4, slot.w, kr, { time, star: slot.entry.isPlayer ? 1 : 0, night: false });
    // Block.
    const bw = 154;
    const bx = slot.cx - bw / 2;
    const bh = stageY - slot.top;
    ctx.save();
    const g = ctx.createLinearGradient(bx, slot.top, bx, stageY);
    g.addColorStop(0, slot.color);
    g.addColorStop(0.5, slot.color);
    g.addColorStop(1, slot.dark);
    rr(ctx, bx, slot.top, bw, bh + 10, 12);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(20,10,30,0.85)';
    ctx.stroke();
    ctx.restore();
    txt(ctx, slot.label, slot.cx, slot.top + 78, `400 70px ${FONT_DISPLAY}`, 'rgba(24,12,34,0.9)', 'center', null, 0);
    txt(ctx, slot.entry.name, slot.cx, stageY + 34, `700 28px ${FONT_LABEL}`, '#fff8ea', 'center', 'rgba(10,6,20,0.95)', 5);
    txt(ctx, formatTime(slot.entry.time), slot.cx, stageY + 58, `700 22px ${FONT_LABEL}`, '#ffd9a0', 'center', 'rgba(10,6,20,0.95)', 4);
  }

  // Player highlight line under the podium.
  const pEntry = entries.find((e) => e.isPlayer);
  if (pEntry) {
    let msg;
    if (isChamp) {
      msg = finalTrack
        ? (pEntry.position === 1 ? 'YOU WON THE CHAMPIONSHIP CUP!' : `CUP RESULT: P${pEntry.position} OF ${COUNTS.racers}`)
        : `TRACK RESULT: P${pEntry.racePos} · CUP P${pEntry.position}`;
    } else {
      msg = pEntry.position === 1 ? 'YOU WON THE GRAND PRIX!' : `YOU FINISHED P${pEntry.position} OF ${COUNTS.racers}`;
    }
    txt(ctx, msg, 336, 626, `400 30px ${FONT_DISPLAY}`, pEntry.position === 1 ? '#ffe14a' : '#fff8ea', 'center', 'rgba(10,6,20,0.95)', 7);
    txt(ctx, `SHORTCUTS ${race.shortcutsTaken || 0}/9 · BEST LAP ${pEntry.bestLap ? formatTime(pEntry.bestLap) : '--:--.--'}`, 336, 652, `700 18px ${FONT_LABEL}`, '#8ff3ff', 'center', 'rgba(10,6,20,0.95)', 4);
  }

  // Results table (right).
  const tx0 = 640;
  const ty0 = 96;
  const tw = 600;
  ctx.save();
  rr(ctx, tx0, ty0, tw, 544, 16);
  ctx.fillStyle = 'rgba(14,10,28,0.9)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.restore();
  txt(ctx, isChamp ? `CUP STANDINGS · ${COUNTS.racers} RACERS` : `RESULTS · ${COUNTS.racers} RACERS`, tx0 + 20, ty0 + 34, `400 24px ${FONT_DISPLAY}`, '#fff3d6', 'left', 'rgba(10,6,20,0.95)', 5);
  txt(ctx, 'POS', tx0 + 22, ty0 + 62, `700 16px ${FONT_LABEL}`, '#ffd9a0', 'left', null, 0);
  txt(ctx, 'RACER', tx0 + 82, ty0 + 62, `700 16px ${FONT_LABEL}`, '#ffd9a0', 'left', null, 0);
  if (isChamp) {
    txt(ctx, 'POINTS', tx0 + 440, ty0 + 62, `700 16px ${FONT_LABEL}`, '#ffd9a0', 'right', null, 0);
    txt(ctx, 'LAST RACE', tx0 + 578, ty0 + 62, `700 16px ${FONT_LABEL}`, '#ffd9a0', 'right', null, 0);
  } else {
    txt(ctx, 'TOTAL TIME', tx0 + 440, ty0 + 62, `700 16px ${FONT_LABEL}`, '#ffd9a0', 'right', null, 0);
    txt(ctx, 'BEST LAP', tx0 + 578, ty0 + 62, `700 16px ${FONT_LABEL}`, '#ffd9a0', 'right', null, 0);
  }

  const rowH = 28;
  for (let i = 0; i < entries.length; i += 1) {
    const e = entries[i];
    const ry = ty0 + 72 + i * rowH;
    ctx.save();
    rr(ctx, tx0 + 12, ry, tw - 24, rowH - 6, 10);
    ctx.fillStyle = e.isPlayer ? 'rgba(255,176,46,0.28)' : i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
    ctx.fill();
    if (e.isPlayer) {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffb02e';
      ctx.stroke();
    }
    ctx.restore();
    const base = ry + 27;
    txt(ctx, String(e.position), tx0 + 34, base, `400 30px ${FONT_DISPLAY}`, e.position === 1 ? '#ffe14a' : '#fff8ea', 'center', 'rgba(10,6,20,0.95)', 4);
    // color swatch
    ctx.save();
    ctx.beginPath();
    ctx.arc(tx0 + 66, base - 9, 11, 0, Math.PI * 2);
    ctx.fillStyle = e.color;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1b1328';
    ctx.stroke();
    ctx.restore();
    txt(ctx, e.name, tx0 + 88, base, `700 24px ${FONT_LABEL}`, e.isPlayer ? '#ffe14a' : '#fff8ea', 'left', 'rgba(10,6,20,0.95)', 4);
    txt(ctx, e.isPlayer ? 'YOU' : e.role, tx0 + 175, base - 1, `600 15px ${FONT_LABEL}`, '#bfb5d6', 'left', 'rgba(10,6,20,0.95)', 3);
    if (isChamp) {
      txt(ctx, String(e.points), tx0 + 440, base, `700 26px ${FONT_LABEL}`, '#ffe14a', 'right', 'rgba(10,6,20,0.95)', 4);
      txt(ctx, `P${e.racePos}`, tx0 + 578, base, `600 21px ${FONT_LABEL}`, '#8ff3ff', 'right', 'rgba(10,6,20,0.95)', 3);
    } else {
      txt(ctx, formatTime(e.time), tx0 + 440, base, `700 24px ${FONT_LABEL}`, '#fff8ea', 'right', 'rgba(10,6,20,0.95)', 4);
      txt(ctx, e.bestLap ? formatTime(e.bestLap) : '--:--.--', tx0 + 578, base, `600 21px ${FONT_LABEL}`, '#8ff3ff', 'right', 'rgba(10,6,20,0.95)', 3);
    }
  }

  // Buttons.
  const drawButton = (rect, text, fill) => {
    ctx.save();
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    g.addColorStop(0, fill[0]);
    g.addColorStop(1, fill[1]);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff0c2';
    ctx.stroke();
    ctx.restore();
    txt(ctx, text, rect.x + rect.w / 2, rect.y + 35, `700 26px ${FONT_LABEL}`, '#ffffff', 'center', 'rgba(50,14,20,0.9)', 4);
  };
  const againLabel = isChamp
    ? (finalTrack ? 'NEW CUP  (ENTER)' : 'NEXT TRACK  (ENTER)')
    : 'RACE AGAIN  (ENTER)';
  drawButton(RESULTS_LAYOUT.again, againLabel, ['#ffb02e', '#e0345e']);
  drawButton(RESULTS_LAYOUT.select, `TRACK SELECT  (T)`, ['#2fb6ff', '#2453c8']);
}
