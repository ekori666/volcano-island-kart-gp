// Game content: the 12 racers, the 8 items, and the 5 tracks (Volcano Island sunset,
// Coral Coast day, Ember Night GP). buildTrack turns a track design into road segments,
// roadside props, item box rows, boost pads and a minimap outline. The marketed counts are
// asserted against the real arrays at the bottom of this file.

import { COUNTS, LAPS, SEG_LEN, smoothstep } from './config.js';

/** The 12 racers: you plus 11 rivals, each with its own colors and AI skill (0..1). */
export const RACERS = [
  { id: 'koa', name: 'KOA', role: 'YOU', color: '#ff5a1f', dark: '#9c2c0b', trim: '#ffd23f', helmet: '#fff1d6', number: 1, skill: 1.0 },
  { id: 'lani', name: 'LANI', role: 'Wave Rider', color: '#2f8fff', dark: '#123f8c', trim: '#bfe9ff', helmet: '#e8f6ff', number: 7, skill: 0.972 },
  { id: 'tavi', name: 'TAVI', role: 'Reef Sprinter', color: '#23c55e', dark: '#0b5e30', trim: '#d6ffe4', helmet: '#f0fff5', number: 12, skill: 0.955 },
  { id: 'nalu', name: 'NALU', role: 'Sun Chaser', color: '#ffd23f', dark: '#8a5c00', trim: '#fff7c9', helmet: '#fffbe8', number: 23, skill: 0.94 },
  { id: 'mako', name: 'MAKO', role: 'Lava Drifter', color: '#a855f7', dark: '#4f1d91', trim: '#ecd7ff', helmet: '#f6ecff', number: 33, skill: 0.992 },
  { id: 'kea', name: 'KEA', role: 'Reef Racer', color: '#ff4fa3', dark: '#8f1654', trim: '#ffd6ea', helmet: '#fff0f7', number: 44, skill: 0.928 },
  { id: 'rangi', name: 'RANGI', role: 'Tide Master', color: '#22d3ee', dark: '#0a6172', trim: '#d5fbff', helmet: '#effdff', number: 58, skill: 0.948 },
  { id: 'hoku', name: 'HOKU', role: 'Night Owl', color: '#e6ecf7', dark: '#56678a', trim: '#ffb347', helmet: '#fff4d9', number: 71, skill: 0.915 },
  { id: 'iwa', name: 'IWA', role: 'Stone Breaker', color: '#7bd67b', dark: '#2f6b2f', trim: '#d8ffd8', helmet: '#f6fff6', number: 88, skill: 0.935 },
  { id: 'piko', name: 'PIKO', role: 'Wind Catcher', color: '#9fd3ff', dark: '#2a6fa0', trim: '#e8f7ff', helmet: '#fbfeff', number: 14, skill: 0.962 },
  { id: 'suri', name: 'SURI', role: 'Crystal Ace', color: '#c9a6ff', dark: '#5a33a0', trim: '#f0e6ff', helmet: '#faf6ff', number: 27, skill: 0.981 },
  { id: 'kaleo', name: 'KALEO', role: 'Jungle Scout', color: '#ff9f43', dark: '#8a4a00', trim: '#ffe7c9', helmet: '#fff8ee', number: 51, skill: 0.92 },
  { id: 'sakura', name: 'SAKURA', role: 'Shrine Maiden', color: '#ff8ad8', dark: '#8f1654', trim: '#ffe0f2', helmet: '#fff0f8', number: 16, skill: 0.966 },
  { id: 'neon', name: 'NEON', role: 'Harbor Flash', color: '#22d3ee', dark: '#0a6172', trim: '#d5fbff', helmet: '#effdff', number: 64, skill: 0.975 },
  { id: 'mirage', name: 'MIRAGE', role: 'Dune Phantom', color: '#f6c453', dark: '#8a5c00', trim: '#fff4c9', helmet: '#fffbe8', number: 91, skill: 0.95 },
  { id: 'comet', name: 'COMET', role: 'Cup Contender', color: '#7be07b', dark: '#2f6b2f', trim: '#d8ffd8', helmet: '#f6fff6', number: 77, skill: 0.945 },
];

/** The 8 items. Names, art and effects are original to this game. */
export const ITEMS = [
  { id: 'turbo', name: 'Meteor Boost', blurb: 'Rocket surge', color: '#ff8a1f', glow: '#ffe066' },
  { id: 'peel', name: 'Coconut Peel', blurb: 'Drop a trap', color: '#74d94b', glow: '#e2ffb8' },
  { id: 'shell', name: 'Homing Conch', blurb: 'Hits the racer ahead', color: '#ff4f6d', glow: '#ffd0d8' },
  { id: 'star', name: 'Tiki Star', blurb: 'Shield + speed', color: '#ffe14a', glow: '#fff7c2' },
  { id: 'bolt', name: 'Storm Spark', blurb: 'Shrinks all rivals', color: '#6fd6ff', glow: '#e0f8ff' },
  { id: 'bomb', name: 'Lava Bomb', blurb: 'Blasts nearby racers', color: '#ff4a1f', glow: '#ffd0a8' },
  { id: 'ghost', name: 'Ghost Phase', blurb: 'Invulnerable + speed', color: '#9de7ff', glow: '#e8fbff' },
  { id: 'triple', name: 'Triple Boost', blurb: 'Three boost surges', color: '#b6ff6b', glow: '#e8ffc2' },
  { id: 'tripleShell', name: 'Triple Shells', blurb: 'Three homing conches', color: '#ff7fb2', glow: '#ffd6ea' },
  { id: 'starShield', name: 'Star Shield', blurb: 'Shield + speed burst', color: '#ffe14a', glow: '#fff7c2' },
  { id: 'banana', name: 'Banana Peel', blurb: 'Drop a peel trap', color: '#f6c453', glow: '#fff4c9' },
  { id: 'lightning', name: 'Lightning Slow-all', blurb: 'Slows all rivals', color: '#6fd6ff', glow: '#e0f8ff' },
];

/** Palette + layout designs for the 5 tracks. */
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
    cornerNames: ['TIKI HAIRPIN','CALDERA BEND','LAVA DROP','ASH CHICANE','SUNSET SWEEP','CRATER KINK','MAGMA DIVE','EMBER EXIT','HOT SPRINGS','PUMICE TWIST','SMOKE CURVE','CROWN JUMP'],
    palette: {
      skyTop: '#241050', skyMid: '#a52d63', skyLow: '#ff9d45', horizon: '#ffd27d',
      sun: '#fff1a8', sunGlow: '#ff9a3c', cloud: '#ff8a70', cloudShade: '#7a2c6b',
      mountainFar: '#6c2a6b', mountainNear: '#43183f',
      seaBand: '#b23a66', seaShine: '#ffd08a',
      groundA: '#2a1e1a', groundB: '#241a16', groundLight: '#332620',
      rumbleA: '#ffc93d', rumbleB: '#dd3f2c', roadA: '#2e2e38', roadB: '#272731',
      lane: '#d8d8e2', edge: '#4a4a58', fog: '#2a1a3a',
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
    cornerNames: ['REEF RUN','PALM BEND','TIDE SWEEP','BOARDWALK KINK','LIGHTHOUSE HAIRPIN','SANDY CHICANE','WAVE DROP','SUNNY EXIT','SHELL CURVE','CURRENT TWIST','BLUE LAGOON','FINISH STRAIGHT'],
    palette: {
      skyTop: '#1584e8', skyMid: '#4fc3ff', skyLow: '#fff5c8', horizon: '#e9fbff',
      sun: '#fff7b8', sunGlow: '#ffe066', cloud: '#ffffff', cloudShade: '#bfe3f5',
      mountainFar: '#7fd0d8', mountainNear: '#2f8f9a',
      seaBand: '#0fa3c4', seaShine: '#c9f8ff',
      groundA: '#f6cf78', groundB: '#e6b85a', groundLight: '#ffe6a3',
      rumbleA: '#ff5a4f', rumbleB: '#fff6e8', roadA: '#2e2e38', roadB: '#272731',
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
    cornerNames: ['NIGHT HAIRPIN','GLOW BEND','CINDER CHICANE','MAGMA SWEEP','OBSIDIAN KINK','MAGMA DROP','GLOW EXIT','OBSIDIAN TWIST','NIGHTFALL CURVE','CINDER JUMP','SHADOW SWEEP','FINAL FLAME'],
    palette: {
      skyTop: '#070418', skyMid: '#1a0b3d', skyLow: '#53165e', horizon: '#ff8a3c',
      sun: '#f6ecca', sunGlow: '#8f6bff', cloud: '#3b2563', cloudShade: '#1b1040',
      mountainFar: '#2a1650', mountainNear: '#160b31',
      seaBand: '#1d0e3c', seaShine: '#ff7a3c',
      groundA: '#2a1b3b', groundB: '#1d1230', groundLight: '#3a2752',
      rumbleA: '#ff8a1f', rumbleB: '#241330', roadA: '#2e2e38', roadB: '#272731',
      lane: '#ffd66b', edge: '#ff5d2e', fog: '#3d1a55',
      smoke: '#3a2352', lava: '#ff8a1f', lavaGlow: '#ffd24a',       accent: '#ff7a3c',
    },
  },
  {
    id: 'jungle',
    name: 'Jungle Falls',
    tagline: 'Lush river and waterfall run',
    laps: LAPS,
    length: 1500,
    seed: 41,
    night: false,
    skyType: 'day',
    volcano: false,
    falls: 'waterfall',
    accent: '#4fe07a',
    curve: { k1: 6, k2: 10, a1: 1.55, a2: 0.72, p1: 0.9, p2: 2.8 },
    hills: { k1: 3, k2: 5, a1: 760, a2: 400, p1: 0.6, p2: 1.9 },
    props: ['palm', 'coral', 'pierPost', 'hut', 'waterfall', 'flag'],
    cornerNames: ['RIVER BEND','FALLS HAIRPIN','VINE CHICANE','CANOPY SWEEP','WATER DROP','BRIDGE KINK','FERN TWIST','JUNGLE EXIT','MONKEY CURVE','MOSS SWEEP','RAPID DIVE','GREEN FINISH'],
    palette: {
      skyTop: '#6dd6ff', skyMid: '#a8f0c8', skyLow: '#fff7c8', horizon: '#e9fbff',
      sun: '#fff7b8', sunGlow: '#ffe066', cloud: '#ffffff', cloudShade: '#cfeee0',
      mountainFar: '#5fa87a', mountainNear: '#2f7a55',
      seaBand: '#2fb8a8', seaShine: '#b8fff2',
      groundA: '#2a2a2e', groundB: '#1e1e22', groundLight: '#3a3a40',
      rumbleA: '#cc3a2f', rumbleB: '#c8c8c8', roadA: '#2e2e38', roadB: '#272731',
      lane: '#ffffff', edge: '#ffe9a8', fog: '#1a1a20',
      smoke: '#d8f2ff', lava: '#4fe07a', lavaGlow: '#b8ffc2', accent: '#4fe07a',
    },
  },
  {
    id: 'crystal',
    name: 'Crystal Lava Tube',
    tagline: 'Bright cavern crystal run',
    laps: LAPS,
    length: 1520,
    seed: 53,
    night: false,
    skyType: 'day',
    volcano: false,
    falls: 'lavafall',
    accent: '#b07bff',
    curve: { k1: 8, k2: 12, a1: 1.7, a2: 0.9, p1: 1.3, p2: 2.4 },
    hills: { k1: 2, k2: 6, a1: 900, a2: 420, p1: 1.0, p2: 2.1 },
    props: ['obsidian', 'lavaRock', 'brazier', 'tiki', 'rock', 'stand'],
    palette: {
      skyTop: '#9b7cff', skyMid: '#c9b0ff', skyLow: '#ffe2ff', horizon: '#f2e8ff',
      sun: '#fff2ff', sunGlow: '#d9a6ff', cloud: '#ffffff', cloudShade: '#e6d8ff',
      mountainFar: '#7a5cff', mountainNear: '#4a32a0',
      seaBand: '#8a4cff', seaShine: '#e8d4ff',
      groundA: '#6b5aa0', groundB: '#554580', groundLight: '#9a86d6',
      rumbleA: '#ff5a4f', rumbleB: '#fff6e8', roadA: '#2e2e38', roadB: '#272731',
      lane: '#ffffff', edge: '#ffe9a8', fog: '#e8d8ff',
      smoke: '#e8d8ff',       lava: '#ff8a1f', lavaGlow: '#ffd24a', accent: '#b07bff',
    },
    cornerNames: ['CRYSTAL HAIRPIN','TUBE BEND','PRISM SWEEP','GLOW CHICANE','CAVERN KINK','SHARD DROP','NEON EXIT','FACET TWIST','LUMINA CURVE','QUARTZ SWEEP','TUNNEL DIVE','CRYSTAL FINISH'],
  },
  {
    id: 'sakura',
    name: 'Sakura Shrine',
    tagline: 'Dawn pink torii and cherry run',
    laps: LAPS,
    length: 1480,
    seed: 61,
    night: false,
    skyType: 'day',
    volcano: false,
    falls: 'waterfall',
    accent: '#ff7fb2',
    curve: { k1: 5, k2: 10, a1: 1.5, a2: 0.7, p1: 0.8, p2: 2.3 },
    hills: { k1: 2, k2: 4, a1: 720, a2: 360, p1: 0.7, p2: 2.0 },
    props: ['palm', 'tiki', 'rock', 'flag', 'hut'],
    palette: {
      skyTop: '#ffb3d9', skyMid: '#ffd9ec', skyLow: '#fff1f7', horizon: '#ffe6f2',
      sun: '#fff7b8', sunGlow: '#ffd2e8', cloud: '#ffffff', cloudShade: '#f3d6e8',
      mountainFar: '#c78ab0', mountainNear: '#8a5a7a',
      seaBand: '#ff9fc7', seaShine: '#ffe6f2',
      groundA: '#f2c7d8', groundB: '#e6b0c8', groundLight: '#ffe0ee',
      rumbleA: '#ff5a4f', rumbleB: '#fff6e8', roadA: '#2e2e38', roadB: '#272731',
      lane: '#d8d8e2', edge: '#4a4a58', fog: '#2a1a3a',
      smoke: '#fde2f0', lava: '#ff7fb2', lavaGlow: '#ffd6ea', accent: '#ff7fb2',
    },
    cornerNames: ['TORII HAIRPIN','BLOSSOM BEND','SHRINE SWEEP','CHERRY CHICANE','PAGODA KINK','PETAL DROP','DAWN EXIT','BLOSSOM TWIST','LANTERN CURVE','SAKURA SWEEP','GATE DIVE','SPRING FINISH'],
  },
  {
    id: 'neon',
    name: 'Neon Harbor',
    tagline: 'Teal night waterfront neon run',
    laps: LAPS,
    length: 1500,
    seed: 71,
    night: true,
    skyType: 'night',
    volcano: false,
    falls: 'waterfall',
    accent: '#22d3ee',
    curve: { k1: 6, k2: 11, a1: 1.6, a2: 0.75, p1: 1.2, p2: 2.7 },
    hills: { k1: 2, k2: 5, a1: 640, a2: 320, p1: 0.9, p2: 2.2 },
    props: ['pierPost', 'hut', 'stand', 'flag', 'rock', 'coral'],
    palette: {
      skyTop: '#061828', skyMid: '#0f3a5a', skyLow: '#1a6a7a', horizon: '#22d3ee',
      sun: '#e0f8ff', sunGlow: '#22d3ee', cloud: '#1a4a6a', cloudShade: '#0a2a40',
      mountainFar: '#0f2a3a', mountainNear: '#0a1a2a',
      seaBand: '#0a3a5a', seaShine: '#22d3ee',
      groundA: '#1a2a3a', groundB: '#12202e', groundLight: '#2a3a4a',
      rumbleA: '#ff3b30', rumbleB: '#fff6e8', roadA: '#2e2e38', roadB: '#272731',
      lane: '#e0f8ff', edge: '#22d3ee', fog: '#1a4a6a',
      smoke: '#1a4a6a', lava: '#22d3ee', lavaGlow: '#b8f6ff', accent: '#22d3ee',
    },
    cornerNames: ['HARBOR HAIRPIN','NEON BEND','DOCK SWEEP','CRANE CHICANE','REFLECTION KINK','WATERFRONT DROP','NIGHT EXIT','SIGN TWIST','PIER CURVE','NEON SWEEP','HARBOR DIVE','LIGHT FINISH'],
  },
  {
    id: 'mirage',
    name: 'Mirage Dunes',
    tagline: 'Golden desert dunes and oasis',
    laps: LAPS,
    length: 1520,
    seed: 83,
    night: false,
    skyType: 'day',
    volcano: false,
    falls: 'none',
    accent: '#f6c453',
    curve: { k1: 4, k2: 9, a1: 1.35, a2: 0.65, p1: 1.0, p2: 2.5 },
    hills: { k1: 2, k2: 4, a1: 820, a2: 400, p1: 0.5, p2: 1.8 },
    props: ['rock', 'tiki', 'stand', 'flag', 'palm'],
    palette: {
      skyTop: '#7fd6ff', skyMid: '#ffe2a8', skyLow: '#fff7d6', horizon: '#ffeec8',
      sun: '#fff7b8', sunGlow: '#ffe066', cloud: '#ffffff', cloudShade: '#f5e6c8',
      mountainFar: '#d9a86b', mountainNear: '#b8844a',
      seaBand: '#f6c453', seaShine: '#fff1c2',
      groundA: '#e8c98a', groundB: '#d6b06a', groundLight: '#ffe6a3',
      rumbleA: '#ff5a4f', rumbleB: '#fff6e8', roadA: '#2e2e38', roadB: '#272731',
      lane: '#ffffff', edge: '#ffe9a8', fog: '#ffeec8',
      smoke: '#ffeec8', lava: '#f6c453', lavaGlow: '#fff1c2', accent: '#f6c453',
    },
    cornerNames: ['DUNE HAIRPIN','OASIS BEND','SAND SWEEP','CACTUS CHICANE','MIRAGE KINK','HEAT DROP','DESERT EXIT','DUNE TWIST','SUN CURVE','GOLD SWEEP','DUNE DIVE','MIRAGE FINISH'],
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
    } else if (trackId === 'jungle') {
      x = 0.92 * Math.cos(t) + 0.18 * Math.cos(4 * t + 0.7);
      y = 0.72 * Math.sin(t) + 0.16 * Math.sin(2 * t + 1.1);
    } else if (trackId === 'crystal') {
      x = 0.88 * Math.cos(t) + 0.22 * Math.cos(3 * t + 0.5);
      y = 0.86 * Math.sin(t) - 0.14 * Math.sin(2 * t + 0.9);
    } else if (trackId === 'sakura') {
      x = 0.9 * Math.cos(t) + 0.2 * Math.cos(4 * t + 0.6);
      y = 0.74 * Math.sin(t) + 0.18 * Math.sin(3 * t + 1.0);
    } else if (trackId === 'neon') {
      x = 0.94 * Math.cos(t) + 0.16 * Math.cos(2 * t + 0.8);
      y = 0.7 * Math.sin(t) + 0.2 * Math.sin(4 * t + 0.4);
    } else if (trackId === 'mirage') {
      x = 0.96 * Math.cos(t) + 0.18 * Math.cos(3 * t + 1.2);
      y = 0.82 * Math.sin(t) - 0.12 * Math.sin(2 * t + 0.7);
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
      seg.sprites.push({ type: 'stand', offset: 3.2, scale: 0.95, seed: i });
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

  // 3 shortcut gates per track: a narrow lane that skips ahead when driven through.
  const shortcutSegs = [260, 620, 1000];
  const shortcuts = [];
  for (const ss of shortcutSegs) {
    if (ss < N - 60) {
      const sx = (hash2(ss, def.seed + 17) < 0.5 ? -1 : 1) * 0.72;
      shortcuts.push({ seg: ss, x: sx, skip: 620, width: 0.34 });
      segments[ss].shortcut = { x: sx, width: 0.34 };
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
    shortcuts,
    mapPath: buildMapPath(def.id),
    corners: def.cornerNames || [],
  };
}

export const TRACKS = TRACK_DEFS.map((def, index) => buildTrack(def, index));

// Hard assertions: every marketed count equals the real content in code.
if (TRACKS.length !== COUNTS.tracks) throw new Error(`count mismatch: ${TRACKS.length} tracks built, ${COUNTS.tracks} sold`);
if (RACERS.length !== COUNTS.racers) throw new Error(`count mismatch: ${RACERS.length} racers built, ${COUNTS.racers} sold`);
if (ITEMS.length !== COUNTS.items) throw new Error(`count mismatch: ${ITEMS.length} items built, ${COUNTS.items} sold`);
if (!RACERS.some((r) => r.role === 'YOU')) throw new Error('count mismatch: player racer missing');
if (RACERS.filter((r) => r.role !== 'YOU').length !== COUNTS.racers - 1) throw new Error('count mismatch: expected 15 AI rivals');
if (TRACKS.reduce((n, t) => n + (t.corners ? t.corners.length : 0), 0) !== COUNTS.corners) throw new Error('count mismatch: expected 96 named corners');
if (new Set(TRACKS.flatMap((t) => t.corners || [])).size !== COUNTS.corners) throw new Error('count mismatch: corner names must be unique');
if (!TRACKS.every((t) => t.corners && t.corners.length === 12)) throw new Error('count mismatch: every track must have 12 named corners');
if (!TRACKS.every((t) => t.laps === COUNTS.laps)) throw new Error('count mismatch: every track must be 3 laps');
if (!TRACKS.every((t) => Array.isArray(t.shortcuts) && t.shortcuts.length === 3)) throw new Error('count mismatch: every track must have 3 shortcuts');
if (TRACKS.reduce((n, t) => n + (t.shortcuts ? t.shortcuts.length : 0), 0) !== COUNTS.shortcuts) throw new Error('count mismatch: expected 24 shortcuts');
if (new Set(TRACKS.map((t) => t.name)).size !== COUNTS.tracks) throw new Error('count mismatch: track names must be unique');
if (new Set(ITEMS.map((t) => t.id)).size !== COUNTS.items) throw new Error('count mismatch: item ids must be unique');
