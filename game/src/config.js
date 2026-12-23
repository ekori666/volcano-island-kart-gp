// Shared constants for Volcano Island Kart GP. Every marketing number lives in COUNTS so
// data.js can assert the real content matches it, and every screen reads the same values.

export const COUNTS = Object.freeze({ tracks: 8, layouts: 16, racers: 16, items: 12, laps: 3, corners: 96, shortcuts: 24, cupRounds: 8 });
export const GAME_TITLE = 'Volcano Island Kart GP';
export const MARKET_TAGLINE = `${COUNTS.tracks} tracks, ${COUNTS.layouts} layouts, ${COUNTS.racers} racers, ${COUNTS.items} items, ${COUNTS.corners} named corners, ${COUNTS.shortcuts} shortcuts, ${COUNTS.cupRounds}-round championship cup`;
export const LAPS = COUNTS.laps;
export const CORNERS_COUNT = COUNTS.corners;
export const CUP_ROUNDS = COUNTS.cupRounds;

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const STEP = 1 / 60;

// Pseudo-3D road constants (OutRun-style projection on Canvas 2D).
export const SEG_LEN = 200;
export const DRAW_DISTANCE = 230;
export const ROAD_WIDTH = 2000;
export const CAMERA_HEIGHT = 1150;
export const FIELD_OF_VIEW = 100;

// Speeds are world units per second. Top speed reads ~250 km/h, boost ~318 km/h.
export const MAX_SPEED = 9600;
export const BOOST_SPEED = 12200;
export const KMH_PER_UNIT = 1 / 38.5;

export const FONT_DISPLAY = '"RacingSansOne", "Arial Black", "Impact", sans-serif';
export const FONT_LABEL = '"BarlowCondensed", "Arial Narrow", "Helvetica", sans-serif';

/** 0..1 smoothstep. */
export function smoothstep(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

/** Race time as m:ss.cc (e.g. 1:42.36). Null/undefined reads --:--.-- */
export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.--';
  const clamped = Math.max(0, seconds);
  const m = Math.floor(clamped / 60);
  const s = clamped - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
}

/** Speed in display km/h. */
export function speedKmh(speed) {
  return Math.max(0, Math.round(speed * KMH_PER_UNIT));
}
