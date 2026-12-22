// Game content: the 8 racers, the 6 items, and the 3 original tracks (Volcano Island sunset,
// Coral Coast day, Ember Night GP). buildTrack turns a track design into road segments,
// roadside props, item box rows, boost pads and a minimap outline. The marketed counts are
// asserted against the real arrays at the bottom of this file.

import { COUNTS, LAPS, SEG_LEN, smoothstep } from './config.js';

/** The 8 racers: you plus 7 rivals, each with its own colors and AI skill (0..1). */
export const RACERS = [
  { id: 'koa', name: 'KOA', role: 'YOU', color: '#ff5a1f', dark: '#9c2c0b', trim: '#ffd23f', helmet: '#fff1d6', number: 1, skill: 1.0 },
  { id: 'lani', name: 'LANI', role: 'Wave Rider', color: '#2f8fff', dark: '#123f8c', trim: '#bfe9ff', helmet: '#e8f6ff', number: 7, skill: 0.972 },
  { id: 'tavi', name: 'TAVI', role: 'Reef Sprinter', color: '#23c55e', dark: '#0b5e30', trim: '#d6ffe4', helmet: '#f0fff5', number: 12, skill: 0.955 },
  { id: 'nalu', name: 'NALU', role: 'Sun Chaser', color: '#ffd23f', dark: '#8a5c00', trim: '#fff7c9', helmet: '#fffbe8', number: 23, skill: 0.94 },
  { id: 'mako', name: 'MAKO', role: 'Lava Drifter', color: '#a855f7', dark: '#4f1d91', trim: '#ecd7ff', helmet: '#f6ecff', number: 33, skill: 0.992 },
  { id: 'kea', name: 'KEA', role: 'Reef Racer', color: '#ff4fa3', dark: '#8f1654', trim: '#ffd6ea', helmet: '#fff0f7', number: 44, skill: 0.928 },
  { id: 'rangi', name: 'RANGI', role: 'Tide Master', color: '#22d3ee', dark: '#0a6172', trim: '#d5fbff', helmet: '#effdff', number: 58, skill: 0.948 },
  { id: 'hoku', name: 'HOKU', role: 'Night Owl', color: '#e6ecf7', dark: '#56678a', trim: '#ffb347', helmet: '#fff4d9', number: 71, skill: 0.915 },
];

/** The 6 items. Names, art and effects are original to this game. */
export const ITEMS = [
  { id: 'turbo', name: 'Meteor Boost', blurb: 'Rocket surge', color: '#ff8a1f', glow: '#ffe066' },
  { id: 'peel', name: 'Coconut Peel', blurb: 'Drop a trap', color: '#74d94b', glow: '#e2ffb8' },
  { id: 'shell', name: 'Homing Conch', blurb: 'Hits the racer ahead', color: '#ff4f6d', glow: '#ffd0d8' },
  { id: 'star', name: 'Tiki Star', blurb: 'Shield + speed', color: '#ffe14a', glow: '#fff7c2' },
  { id: 'bolt', name: 'Storm Spark', blurb: 'Shrinks all rivals', color: '#6fd6ff', glow: '#e0f8ff' },
  { id: 'bomb', name: 'Lava Bomb', blurb: 'Blasts nearby racers', color: '#ff4a1f', glow: '#ffd0a8' },
];

/** Palette + layout designs for the 3 tracks. */
export const TRACK_DEFS = [
  {
    id: 'volcano',
    name: 'Volcano Island',
    tagline: 'Sunset caldera circuit',
    laps: LAPS,
    length: 1500,
    seed: 11,
    night: false,
    skyType: 'sunset',
    volcano: true,
    falls: 'lavafall',
    accent: '#ffb02e',
    curve: { k1: 5, k2: 11, a1: 1.75, a2: 0.8, p1: 0.6, p2: 2.1 },
    hills: { k1: 2, k2: 5, a1: 1250, a2: 520, p1: 0.4, p2: 1.7 },
    props: ['palm', 'tiki', 'rock', 'lavaRock', 'brazier'],
    palette: {
      skyTop: '#241050', skyMid: '#a52d63', skyLow: '#ff9d45', horizon: '#ffd27d',
      sun: '#fff1a8', sunGlow: '#ff9a3c', cloud: '#ff8a70', cloudShade: '#7a2c6b',
      mountainFar: '#6c2a6b', mountainNear: '#43183f',
      seaBand: '#b23a66', seaShine: '#ffd08a',
      groundA: '#8a4a2c', groundB: '#71391f', groundLight: '#a86033',
      rumbleA: '#ffc93d', rumbleB: '#dd3f2c', roadA: '#3b2b42', roadB: '#33243a',
      lane: '#ffe6a8', edge: '#ff7a3a', fog: '#ff9a5e',
      smoke: '#7b4462', lava: '#ff6a12', lavaGlow: '#ffd24a', accent: '#ffb02e',
    },
  },
  {
    id: 'coral',
    name: 'Coral Coast',
    tagline: 'Bright day beach boardwalk',
    laps: LAPS,
    length: 1450,
    seed: 23,
    night: false,
    skyType: 'day',
    volcano: false,
    falls: 'waterfall',
    accent: '#19d6f2',
    curve: { k1: 4, k2: 9, a1: 1.38, a2: 0.6, p1: 2.2, p2: 0.3 },
    hills: { k1: 2, k2: 4, a1: 680, a2: 330, p1: 1.1, p2: 2.6 },
    props: ['palm', 'coral', 'pierPost', 'hut', 'rock'],
    palette: {
      skyTop: '#1584e8', skyMid: '#4fc3ff', skyLow: '#fff5c8', horizon: '#e9fbff',
      sun: '#fff7b8', sunGlow: '#ffe066', cloud: '#ffffff', cloudShade: '#bfe3f5',
      mountainFar: '#7fd0d8', mountainNear: '#2f8f9a',
      seaBand: '#0fa3c4', seaShine: '#c9f8ff',
      groundA: '#f6cf78', groundB: '#e6b85a', groundLight: '#ffe6a3',
      rumbleA: '#ff5a4f', rumbleB: '#fff6e8', roadA: '#5a5a70', roadB: '#4f4f64',
      lane: '#ffffff', edge: '#ffe9a8', fog: '#d4f4ff',
      smoke: '#d8f2ff', lava: '#19d6f2', lavaGlow: '#b8f6ff', accent: '#19d6f2',
    },
  },
  {
    id: 'ember',
    name: 'Ember Night GP',
    tagline: 'Night lava glow run',
    laps: LAPS,
    length: 1600,
    seed: 37,
    night: true,
    skyType: 'night',
    volcano: true,
    falls: 'lavafall',
    accent: '#ff7a3c',
    curve: { k1: 7, k2: 13, a1: 1.9, a2: 0.85, p1: 1.4, p2: 3.2 },
    hills: { k1: 3, k2: 6, a1: 1400, a2: 560, p1: 0.9, p2: 2.4 },
    props: ['obsidian', 'palmDark', 'lavaRock', 'tiki', 'brazier'],
    palette: {
      skyTop: '#070418', skyMid: '#1a0b3d', skyLow: '#53165e', horizon: '#ff8a3c',
      sun: '#f6ecca', sunGlow: '#8f6bff', cloud: '#3b2563', cloudShade: '#1b1040',
      mountainFar: '#2a1650', mountainNear: '#160b31',
      seaBand: '#1d0e3c', seaShine: '#ff7a3c',
      groundA: '#2a1b3b', groundB: '#1d1230', groundLight: '#3a2752',
      rumbleA: '#ff8a1f', rumbleB: '#241330', roadA: '#271d37', roadB: '#1f172d',
      lane: '#ffd66b', edge: '#ff5d2e', fog: '#3d1a55',
      smoke: '#3a2352', lava: '#ff8a1f', lavaGlow: '#ffd24a', accent: '#ff7a3c',
    },
  },
];

/** Deterministic 0..1 hash for prop placement (no Math.random at build time). */
function hash2(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Minimap outline: a closed loop in a unit box, shaped per track. */
function buildMapPath(trackId) {
  const pts = [];
  const n = 80;
  for (let i = 0; i < n; i += 1) {
    const t = (i / n) * Math.PI * 2;
    let x;
    let y;
    if (trackId === 'volcano') {
      x = 0.95 * Math.cos(t) + 0.16 * Math.cos(3 * t + 0.4);
      y = 0.78 * Math.sin(t) + 0.2 * Math.sin(2 * t + 0.3);
    } else if (trackId === 'coral') {
      x = 1.0 * Math.cos(t);
      y = 0.66 * Math.sin(t) + 0.15 * Math.sin(3 * t + 0.9);
    } else {
      x = 0.86 * Math.cos(t) + 0.24 * Math.cos(2 * t + 1.1);
      y = 0.84 * Math.sin(t) - 0.18 * Math.sin(3 * t + 0.3);
    }
    pts.push({ x, y });
  }
  const maxX = Math.max(...pts.map((p) => Math.abs(p.x)));
  const maxY = Math.max(...pts.map((p) => Math.abs(p.y)));
  return pts.map((p) => ({ x: p.x / maxX, y: p.y / maxY }));
}

/** Turn a TRACK_DEFS entry into segments, roadside sprites, item boxes, boost pads and a route id. */
export function buildTrack(def, index) {
  const N = def.length;
  const curves = new Array(N);
  const ys = new Array(N);
  for (let i = 0; i < N; i += 1) {
    const fromStart = Math.min(i, N - i);
    const ramp = smoothstep(fromStart / 85);
    const t = (i / N) * Math.PI * 2;
    curves[i] = (Math.sin(t * def.curve.k1 + def.curve.p1) * def.curve.a1 + Math.sin(t * def.curve.k2 + def.curve.p2) * def.curve.a2) * ramp;
    ys[i] = (Math.sin(t * def.hills.k1 + def.hills.p1) * def.hills.a1 + Math.sin(t * def.hills.k2 + def.hills.p2) * def.hills.a2) * ramp;
  }

  const segments = [];
  const boxes = [];
  const pads = [];
  for (let i = 0; i < N; i += 1) {
    const seg = {
      index: i,
      curve: curves[i],
      y: ys[i],
      start: i === 0,
      pad: null,
      sprites: [],
      p1: { world: { x: 0, y: ys[i], z: i * SEG_LEN }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: ys[(i + 1) % N], z: (i + 1) * SEG_LEN }, camera: {}, screen: {} },
    };
    segments.push(seg);
  }

  const propTypes = def.props;
  const inside = (i) => i > 22 && i < N - 26;
  for (let i = 0; i < N; i += 1) {
    const seg = segments[i];
    const s = def.seed;
    if (i === 0) seg.sprites.push({ type: 'gantry', offset: 0, scale: 2.5, seed: 1 });
    if (i % 6 === 0 && inside(i)) {
      seg.sprites.push({ type: 'post', offset: -1.17, scale: 0.34, seed: i });
      seg.sprites.push({ type: 'post', offset: 1.17, scale: 0.34, seed: i + 1 });
    }
    if (inside(i) && i % 4 === 0) {
      const pick = hash2(i, s);
      if (pick < 0.8) {
        const type = propTypes[Math.floor(hash2(i, s + 1) * propTypes.length) % propTypes.length];
        const side = hash2(i, s + 2) < 0.5 ? -1 : 1;
        const offset = side * (1.55 + hash2(i, s + 3) * 2.5);
        seg.sprites.push({ type, offset, scale: 0.85 + hash2(i, s + 4) * 0.45, seed: i });
      }
    }
    if (i % 150 === 105) {
      seg.sprites.push({ type: 'tiki', offset: -1.5, scale: 1.05, seed: i });
      seg.sprites.push({ type: 'tiki', offset: 1.5, scale: 1.05, seed: i + 1 });
    }
    if (i % 180 === 42) {
      seg.sprites.push({ type: 'stand', offset: 2.45, scale: 1.35, seed: i });
    }
    if (i % 60 === 20) {
      const side = (Math.floor(i / 60) % 2 === 0) ? -1 : 1;
      seg.sprites.push({ type: 'flag', offset: side * 1.42, scale: 1.1, seed: i });
    }
    if (def.falls === 'waterfall' && i % 240 === 150) {
      seg.sprites.push({ type: 'waterfall', offset: -3.6, scale: 2.5, seed: i });
    }
    if (def.falls === 'lavafall' && i % 250 === 165) {
      seg.sprites.push({ type: 'lavafall', offset: 3.5, scale: 2.4, seed: i });
    }
  }

  for (let rowSeg = 170; rowSeg < N - 45; rowSeg += 150) {
    for (const offset of [-0.56, 0, 0.56]) {
      boxes.push({ seg: rowSeg, x: offset, active: true, timer: 0 });
    }
  }

  const padSegs = [236, 540, 860, 1180];
  for (const ps of padSegs) {
    if (ps < N - 40) {
      const px = (hash2(ps, def.seed + 9) < 0.5 ? -1 : 1) * 0.38;
      segments[ps].pad = { x: px };
      pads.push({ seg: ps, x: px });
    }
  }

  return {
    index,
    id: def.id,
    name: def.name,
    tagline: def.tagline,
    laps: def.laps,
    night: def.night,
    skyType: def.skyType,
    volcano: def.volcano,
    accent: def.accent,
    palette: def.palette,
    length: N * SEG_LEN,
    segmentCount: N,
    segments,
    boxes,
    pads,
    mapPath: buildMapPath(def.id),
  };
}

export const TRACKS = TRACK_DEFS.map((def, index) => buildTrack(def, index));

// Hard assertions: every marketed count equals the real content in code.
if (TRACKS.length !== COUNTS.tracks) throw new Error(`count mismatch: ${TRACKS.length} tracks built, ${COUNTS.tracks} sold`);
if (RACERS.length !== COUNTS.racers) throw new Error(`count mismatch: ${RACERS.length} racers built, ${COUNTS.racers} sold`);
if (ITEMS.length !== COUNTS.items) throw new Error(`count mismatch: ${ITEMS.length} items built, ${COUNTS.items} sold`);
if (!RACERS.some((r) => r.role === 'YOU')) throw new Error('count mismatch: player racer missing');
if (RACERS.filter((r) => r.role !== 'YOU').length !== COUNTS.racers - 1) throw new Error('count mismatch: expected 7 AI rivals');
if (!TRACKS.every((t) => t.laps === COUNTS.laps)) throw new Error('count mismatch: every track must be 3 laps');
if (new Set(TRACKS.map((t) => t.name)).size !== COUNTS.tracks) throw new Error('count mismatch: track names must be unique');
if (new Set(ITEMS.map((t) => t.id)).size !== COUNTS.items) throw new Error('count mismatch: item ids must be unique');
