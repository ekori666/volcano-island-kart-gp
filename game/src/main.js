// Boot and the one loop for Volcano Island Kart GP: title -> race -> paused -> results.
// Reads keyboard and mouse input, advances the race in fixed 1/60 s steps, renders the world
// and the HUD, and drives the WebAudio synth. ?shot=cover|title|coral|finish stages a
// deterministic scene instead of running the loop (used for the real screenshots).

import {
  CANVAS_W, CANVAS_H, STEP, COUNTS, GAME_TITLE, MARKET_TAGLINE, FONT_DISPLAY, FONT_LABEL, MAX_SPEED,
} from './config.js';
import { TRACKS } from './data.js';
import {
  createRace, stepRace, addFlash, autopilotInput, computeResults,
} from './karts.js';
import { itemDef } from './items.js';
import { renderWorld } from './road.js';
import { drawHud } from './hud.js';
import { drawTitle, drawPause, drawResults, TITLE_LAYOUT, RESULTS_LAYOUT } from './screens.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const baseSeed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 100000) + 1;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
const audio = createAudio();

let mode = 'title'; // 'title' | 'race' | 'paused' | 'results'
let selectedTrack = 0;
let selectedMirror = false;
let championship = null; // { active, trackIndex, points, completedTrack }
let titleRace = null;
let race = null;
let resultsTime = 0;
let lastBeep = 0;
let useItemQueued = false;
const keys = new Set();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startTitleRace(index) {
  titleRace = createRace(index, 7 + index);
  titleRace.hideTags = true;
  // Seed the live background race a little so the field is already spread out.
  titleRace.countdown = 0.01;
  for (let i = 0; i < 90; i += 1) stepRace(titleRace, STEP, autopilotInput(titleRace));
  titleRace.events = [];
}

function startRace(trackIndex) {
  selectedTrack = Math.max(0, Math.min(TRACKS.length - 1, trackIndex));
  if (championship && championship.active) selectedTrack = championship.trackIndex;
  race = createRace(selectedTrack, baseSeed + selectedTrack * 13, selectedMirror);
  race.championship = championship && championship.active ? championship : null;
  race.cupAwarded = false;
  mode = 'race';
  resultsTime = 0;
  lastBeep = 0;
  useItemQueued = false;
  keys.clear();
  announce(`${GAME_TITLE}. ${race.track.name}. 3 laps. ${COUNTS.racers} racers.`);
}

function startChampionship() {
  championship = { active: true, trackIndex: 0, points: Array.from({ length: COUNTS.racers }, () => 0), completedTrack: -1 };
  startRace(0);
}

function nextChampionshipTrack() {
  if (!championship || !championship.active) { toTitle(); return; }
  championship.trackIndex += 1;
  if (championship.trackIndex >= COUNTS.tracks) {
    championship.active = false;
    championship = null;
    toTitle();
    return;
  }
  startRace(championship.trackIndex);
}

function toTitle() {
  mode = 'title';
  race = null;
  championship = null;
  if (!titleRace || titleRace.trackIndex !== selectedTrack) startTitleRace(selectedTrack);
  keys.clear();
  audio.drift(false);
  audio.engine(0, false, false);
  announce(`${GAME_TITLE}. ${MARKET_TAGLINE}. Press Enter to start.`);
}

function handleEvents(r) {
  for (const ev of r.events) {
    if (ev.type === 'go') {
      audio.go();
    } else if (ev.type === 'lap' && ev.racer.isPlayer) {
      audio.lap();
    } else if (ev.type === 'drift-boost' && ev.racer.isPlayer) {
      audio.boost();
      addFlash(r, 'DRIFT BOOST!', '#8ff3ff', 1.1);
    } else if (ev.type === 'pad' && ev.racer.isPlayer) {
      audio.boost();
      addFlash(r, 'BOOST PAD!', '#8ff3ff', 0.95);
    } else if (ev.type === 'pickup' && ev.racer.isPlayer) {
      audio.pickup();
      const def = itemDef(ev.item);
      addFlash(r, `ITEM: ${def.name.toUpperCase()}`, def.glow, 1.3);
    } else if (ev.type === 'item' && ev.racer.isPlayer) {
      audio.item(ev.item);
      const def = itemDef(ev.item);
      addFlash(r, def.name.toUpperCase(), def.color, 1.15);
    } else if (ev.type === 'spin' && ev.racer.isPlayer) {
      audio.hit();
      addFlash(r, 'SPUN OUT!', '#ff7a6a', 1.1);
    } else if (ev.type === 'bump' && ev.racer.isPlayer) {
      audio.bump();
    } else if (ev.type === 'bolt' && ev.racer.isPlayer) {
      audio.item('bolt');
      addFlash(r, 'STORM SPARK! RIVALS SHRUNK', '#8ff3ff', 1.3);
    } else if (ev.type === 'explosion') {
      audio.boom();
    } else if (ev.type === 'corner' && ev.racer.isPlayer) {
      audio.pickup();
      addFlash(race, ev.name, '#8ff3ff', 1.2);
    } else if (ev.type === 'shortcut' && ev.racer.isPlayer) {
      audio.boost();
    } else if (ev.type === 'slipstream' && ev.racer.isPlayer) {
      audio.boost();
      addFlash(race, 'SLIPSTREAM!', '#8ff3ff', 0.9);
    } else if (ev.type === 'respawn' && ev.racer.isPlayer) {
      addFlash(r, 'BACK ON TRACK', '#ffd9a0', 0.9);
    }
  }
}

function readInput() {
  const input = {
    accel: keys.has('ArrowUp') || keys.has('KeyW'),
    brake: keys.has('ArrowDown') || keys.has('KeyS'),
    left: keys.has('ArrowLeft') || keys.has('KeyA'),
    right: keys.has('ArrowRight') || keys.has('KeyD'),
    drift: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    useItem: useItemQueued,
  };
  useItemQueued = false;
  return input;
}

function pointerToCanvas(ev) {
  const rect = canvas.getBoundingClientRect();
  const x = ((ev.clientX - rect.left) / rect.width) * CANVAS_W;
  const y = ((ev.clientY - rect.top) / rect.height) * CANVAS_H;
  return { x, y };
}

function inRect(pt, rect) {
  return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
}

function toggleMute() {
  const muted = audio.toggleMute();
  addFlashOrToast(muted ? 'SOUND MUTED' : 'SOUND ON');
}

function addFlashOrToast(text) {
  if (mode === 'race' && race) addFlash(race, text, '#ffe14a', 1.0);
}

function onKeyDown(ev) {
  const code = ev.code;
  if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space') {
    ev.preventDefault();
  }
  audio.unlock();
  keys.add(code);
  if (ev.repeat) return;

  if (mode === 'title') {
    if (code === 'Enter' || code === 'Space') startRace(selectedTrack);
    else if (code === 'KeyC') startChampionship();
    else if (code === 'ArrowLeft' || code === 'KeyA') {
      selectedTrack = (selectedTrack + TRACKS.length - 1) % TRACKS.length;
      startTitleRace(selectedTrack);
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      selectedTrack = (selectedTrack + 1) % TRACKS.length;
      startTitleRace(selectedTrack);
    } else if (/^Digit[1-8]$/.test(code)) {
      selectedTrack = Number(code.slice(-1)) - 1;
      startTitleRace(selectedTrack);
    } else if (code === 'KeyM') toggleMute();
  } else if (mode === 'race') {
    if (code === 'KeyP' || code === 'Escape') {
      mode = 'paused';
      audio.drift(false);
      audio.engine(0, false, false);
      announce('Paused.');
    } else if (code === 'KeyH') {
      mode = 'paused';
      audio.drift(false);
      audio.engine(0, false, false);
      announce('Help. Paused.');
    } else if (code === 'KeyR') {
      startRace(selectedTrack);
    } else if (code === 'Space' || code === 'KeyE' || code === 'KeyF') {
      useItemQueued = true;
    } else if (code === 'KeyM') toggleMute();
  } else if (mode === 'paused') {
    if (code === 'KeyP' || code === 'Escape' || code === 'KeyH' || code === 'Enter') {
      mode = 'race';
      keys.clear();
      announce('Racing.');
    } else if (code === 'KeyR') {
      startRace(selectedTrack);
    } else if (code === 'KeyT') {
      toTitle();
    } else if (code === 'KeyM') toggleMute();
  } else if (mode === 'results') {
    if (code === 'Enter' || code === 'Space' || code === 'KeyR') {
      if (championship && championship.active) nextChampionshipTrack();
      else startRace(selectedTrack);
    } else if (code === 'KeyT' || code === 'Escape') toTitle();
    else if (code === 'KeyM') toggleMute();
  }
}

function onKeyUp(ev) {
  keys.delete(ev.code);
}

function onPointerDown(ev) {
  ev.preventDefault();
  audio.unlock();
  const pt = pointerToCanvas(ev);
  if (mode === 'title') {
    for (let i = 0; i < TITLE_LAYOUT.cards.length; i += 1) {
      if (inRect(pt, TITLE_LAYOUT.cards[i])) {
        if (selectedTrack === i) {
          startRace(i);
        } else {
          selectedTrack = i;
          startTitleRace(i);
        }
        return;
      }
    }
    if (inRect(pt, TITLE_LAYOUT.mirrorToggle)) { selectedMirror = !selectedMirror; startTitleRace(selectedTrack); return; }
    if (inRect(pt, TITLE_LAYOUT.start)) startRace(selectedTrack);
    else if (inRect(pt, TITLE_LAYOUT.championship)) startChampionship();
  } else if (mode === 'paused') {
    if (inRect(pt, TITLE_LAYOUT.pauseResume)) {
      mode = 'race';
      keys.clear();
    }
  } else if (mode === 'results') {
    if (inRect(pt, RESULTS_LAYOUT.again)) {
      if (championship && championship.active) nextChampionshipTrack();
      else startRace(selectedTrack);
    } else if (inRect(pt, RESULTS_LAYOUT.select)) toTitle();
  } else if (mode === 'race') {
    // Tap/click the item slot to use the held item.
    if (pt.x < 280 && pt.y > 550) useItemQueued = true;
  }
}

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('blur', () => keys.clear());
canvas.addEventListener('pointerdown', onPointerDown);

async function loadFonts() {
  try {
    await Promise.all([
      document.fonts.load(`400 80px ${FONT_DISPLAY}`),
      document.fonts.load(`700 24px ${FONT_LABEL}`),
      document.fonts.load(`600 24px ${FONT_LABEL}`),
    ]);
    await document.fonts.ready;
  } catch {
    // fall back to system fonts if the font API is unavailable
  }
}

async function runShot(name) {
  await loadFonts();
  const scene = stageShot(name);
  let painted = 0;
  function paint() {
    if (scene.mode === 'race') {
      renderWorld(ctx, scene.race);
      drawHud(ctx, scene.race);
    } else if (scene.mode === 'title') {
      renderWorld(ctx, scene.race);
      drawTitle(ctx, scene.trackIndex || 0, scene.time || 2, selectedMirror);
    } else if (scene.mode === 'results') {
      renderWorld(ctx, scene.race);
      drawResults(ctx, scene.race, scene.time || 1.6);
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  startTitleRace(selectedTrack);
  announce(`${GAME_TITLE}. ${MARKET_TAGLINE}. Press Enter to start.`);
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const nowSec = now / 1000;

    if (mode === 'title') {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 6) {
        stepRace(titleRace, STEP, autopilotInput(titleRace));
        acc -= STEP;
        guard += 1;
      }
      if (titleRace.phase === 'finished' || titleRace.time > 48) startTitleRace(selectedTrack);
      titleRace.events = [];
      renderWorld(ctx, titleRace);
      drawTitle(ctx, selectedTrack, nowSec, selectedMirror);
      audio.engine(0, false, false);
      audio.drift(false);
    } else if (mode === 'race') {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 6) {
        if (race.phase === 'countdown') {
          const n = Math.max(1, Math.ceil(race.countdown));
          if (n !== lastBeep) {
            lastBeep = n;
            audio.countdownBeep(false);
          }
        }
        stepRace(race, STEP, readInput());
        handleEvents(race);
        acc -= STEP;
        guard += 1;
        if (race.phase === 'finished') {
          if (race.championship && race.championship.active && !race.cupAwarded) {
            const ptsTable = [15, 12, 10, 8, 6, 5, 4, 3, 2, 1, 1, 1, 1, 1, 1, 1];
            for (const entry of race.results.entries) {
              const p = ptsTable[entry.position - 1] || 1;
              race.championship.points[entry.racer.index] += p;
            }
            race.championship.completedTrack = race.championship.trackIndex;
            race.cupAwarded = true;
          }
          mode = 'results';
          resultsTime = 0;
          audio.finish();
          audio.drift(false);
          audio.engine(0, false, false);
          const res = race.results;
          announce(`Race complete. You finished position ${res.playerPosition} of ${COUNTS.racers}.`);
          break;
        }
      }
      renderWorld(ctx, race);
      drawHud(ctx, race);
      const p = race.player;
      audio.engine(p.speed / MAX_SPEED, p.boostTimer > 0, race.phase === 'racing');
      audio.drift(p.drifting && race.phase === 'racing');
    } else if (mode === 'paused') {
      renderWorld(ctx, race);
      drawHud(ctx, race);
      drawPause(ctx, race, nowSec, audio.isMuted());
      audio.engine(0, false, false);
      audio.drift(false);
    } else if (mode === 'results') {
      resultsTime += dt;
      race.skyTime += dt;
      renderWorld(ctx, race);
      drawResults(ctx, race, resultsTime);
      audio.engine(0, false, false);
      audio.drift(false);
    }
  }
  requestAnimationFrame(frame);
}

// Small debug surface for the play-test harness (also useful in the browser console).
window.__game = {
  get mode() { return mode; },
  get selectedTrack() { return selectedTrack; },
  get race() { return race; },
  get titleRace() { return titleRace; },
  get trackCount() { return TRACKS.length; },
  get counts() { return COUNTS; },
  startRace,
  startChampionship,
  nextChampionshipTrack,
  toTitle,
  computeResults,
};

if (shotName) runShot(shotName);
else runGame();

export { CANVAS_H };
