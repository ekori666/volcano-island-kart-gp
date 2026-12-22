// WebAudio synth for Volcano Island Kart GP: speed-pitched engine hum, drift screech,
// item pickup, boost whoosh, countdown beeps, item sounds, crash and finish fanfare.
// No audio files — every sound is synthesized at run time; safe when audio is unavailable.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engine = null;
  let drift = null;
  let noiseBuf = null;
  let started = false;
  let muted = false;

  function makeNoise() {
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function ensure() {
    if (started) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      noiseBuf = makeNoise();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      master.connect(ctx.destination);

      const o1 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.value = 70;
      const o2 = ctx.createOscillator();
      o2.type = 'square';
      o2.frequency.value = 35;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 520;
      filt.Q.value = 2.2;
      const eg = ctx.createGain();
      eg.gain.value = 0;
      o1.connect(filt);
      o2.connect(filt);
      filt.connect(eg);
      eg.connect(master);
      o1.start();
      o2.start();
      engine = { o1, o2, filt, eg };

      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1700;
      bp.Q.value = 1.2;
      const dg = ctx.createGain();
      dg.gain.value = 0;
      src.connect(bp);
      bp.connect(dg);
      dg.connect(master);
      src.start();
      drift = { src, bp, dg };
      started = true;
    } catch {
      started = false;
    }
    return ctx;
  }

  function unlock() {
    try {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    } catch {
      // Audio is optional; the game runs without it.
    }
  }

  function tone(freq, dur, opts = {}) {
    if (!ctx || !started) return;
    try {
      const t0 = ctx.currentTime + (opts.delay || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = opts.type || 'square';
      o.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(opts.gain || 0.12, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(master);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    } catch {
      // ignore
    }
  }

  function noiseBurst(dur, gain, f0, f1, q = 1) {
    if (!ctx || !started || !noiseBuf) return;
    try {
      const t0 = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(Math.max(40, f0), t0);
      f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch {
      // ignore
    }
  }

  return {
    unlock,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.85;
      return muted;
    },
    /** Engine hum: pitch follows speed, gets brighter while boosting. */
    engine(ratio, boosting, running) {
      if (!started || !engine) return;
      try {
        const t = ctx.currentTime;
        const base = 52 + Math.min(1.25, ratio) * 150 + (boosting ? 38 : 0);
        engine.o1.frequency.setTargetAtTime(base, t, 0.06);
        engine.o2.frequency.setTargetAtTime(base * 0.5, t, 0.06);
        engine.filt.frequency.setTargetAtTime(380 + Math.min(1.25, ratio) * 1500 + (boosting ? 600 : 0), t, 0.08);
        engine.eg.gain.setTargetAtTime(running ? 0.026 + Math.min(1.2, ratio) * 0.034 : 0, t, 0.08);
      } catch {
        // ignore
      }
    },
    /** Drift tire screech on/off. */
    drift(active) {
      if (!started || !drift) return;
      try {
        drift.dg.gain.setTargetAtTime(active ? 0.05 : 0, ctx.currentTime, 0.05);
      } catch {
        // ignore
      }
    },
    countdownBeep(high) {
      tone(high ? 880 : 440, high ? 0.34 : 0.16, { type: 'square', gain: 0.16 });
    },
    go() {
      tone(880, 0.5, { type: 'square', gain: 0.18 });
      tone(1320, 0.5, { type: 'triangle', gain: 0.13, delay: 0.02 });
    },
    pickup() {
      [660, 880, 1100].forEach((f, i) => tone(f, 0.09, { type: 'triangle', gain: 0.14, delay: i * 0.06 }));
    },
    boost() {
      noiseBurst(0.5, 0.2, 400, 3200, 1.2);
      tone(180, 0.45, { type: 'sawtooth', gain: 0.11, slideTo: 740 });
    },
    hit() {
      noiseBurst(0.35, 0.26, 900, 120, 0.8);
      tone(220, 0.3, { type: 'square', gain: 0.13, slideTo: 70 });
    },
    bump() {
      tone(120, 0.12, { type: 'square', gain: 0.13, slideTo: 60 });
    },
    lap() {
      [784, 1046].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.15, delay: i * 0.12 }));
    },
    item(id) {
      if (id === 'turbo') {
        noiseBurst(0.45, 0.2, 300, 2600, 1.2);
        tone(200, 0.4, { type: 'sawtooth', gain: 0.12, slideTo: 800 });
      } else if (id === 'peel') {
        tone(320, 0.18, { type: 'triangle', gain: 0.14, slideTo: 160 });
      } else if (id === 'shell') {
        noiseBurst(0.35, 0.18, 2200, 500, 1.5);
        tone(700, 0.3, { type: 'sawtooth', gain: 0.09, slideTo: 260 });
      } else if (id === 'star') {
        [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.15, delay: i * 0.06 }));
      } else if (id === 'bolt') {
        noiseBurst(0.4, 0.2, 3200, 600, 1.5);
        tone(1200, 0.26, { type: 'sawtooth', gain: 0.09, slideTo: 300 });
      } else if (id === 'bomb') {
        tone(160, 0.25, { type: 'square', gain: 0.13, slideTo: 90 });
      } else if (id === 'ghost') {
        [440, 660, 880].forEach((f, i) => tone(f, 0.14, { type: 'triangle', gain: 0.14, delay: i * 0.05 }));
        noiseBurst(0.4, 0.16, 1200, 3000, 1.3);
      } else if (id === 'triple') {
        [330, 440, 550].forEach((f, i) => tone(f, 0.12, { type: 'sawtooth', gain: 0.12, delay: i * 0.07, slideTo: f * 1.6 }));
      }
    },
    boom() {
      noiseBurst(0.6, 0.3, 300, 60, 0.7);
      tone(70, 0.5, { type: 'sine', gain: 0.28, slideTo: 35 });
    },
    finish() {
      const notes = [523, 659, 784, 1046, 1318, 1568];
      notes.forEach((f, i) => {
        tone(f, 0.22, { type: 'triangle', gain: 0.16, delay: i * 0.11 });
        tone(f / 2, 0.22, { type: 'square', gain: 0.06, delay: i * 0.11 });
      });
      tone(1568, 0.7, { type: 'triangle', gain: 0.15, delay: notes.length * 0.11 });
    },
  };
}
