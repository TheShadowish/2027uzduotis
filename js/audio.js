'use strict';
// Visi garsai sukuriami naršyklėje per Web Audio API – jokių garso failų.
(function (G) {
  let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  let muted = G.store.get('dvs-muted', false);
  let musicOn = false, timer = null, nextTime = 0, step = 0;
  let tempo = 1; // greitėja artėjant vidurnakčiui

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.2;
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.55;
    sfxBus.connect(master);
  }

  function tone(freq, t, dur, type, vol, dest, attack = 0.006, slideTo = null) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function bell(freq, t, dur, vol, dest = sfxBus) {
    tone(freq, t, dur, 'sine', vol, dest);
    tone(freq * 2.01, t, dur * 0.55, 'sine', vol * 0.3, dest);
    tone(freq * 3.03, t, dur * 0.25, 'triangle', vol * 0.1, dest);
  }

  function noise(t, dur, vol, type, f0, f1, q = 0.8) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  const sfx = {
    pickup() {
      const t = ctx.currentTime;
      [76, 79, 83, 88].forEach((n, i) => bell(midi(n), t + i * 0.07, 0.6, 0.22));
    },
    allShards() {
      const t = ctx.currentTime;
      [72, 76, 79, 84, 88, 91].forEach((n, i) => bell(midi(n), t + i * 0.09, 0.9, 0.2));
    },
    step(deep) {
      const t = ctx.currentTime;
      noise(t, deep ? 0.07 : 0.045, deep ? 0.06 : 0.035, 'bandpass', 1300 + Math.random() * 600, 600, 1.3);
    },
    crunch() { noise(ctx.currentTime, 0.13, 0.18, 'bandpass', 1100, 420, 1.4); },
    crack() {
      const t = ctx.currentTime;
      noise(t, 0.08, 0.25, 'highpass', 3000, null, 0.7);
      noise(t + 0.09, 0.06, 0.18, 'highpass', 2400, null, 0.7);
    },
    shatter() {
      const t = ctx.currentTime;
      noise(t, 0.25, 0.3, 'highpass', 2500, 6000, 0.6);
      for (let i = 0; i < 5; i++) bell(midi(90 + Math.floor(Math.random() * 10)), t + i * 0.03, 0.25, 0.06);
    },
    hit() {
      const t = ctx.currentTime;
      tone(320, t, 0.25, 'square', 0.12, sfxBus, 0.005, 120);
      noise(t, 0.15, 0.2, 'lowpass', 900, 200);
    },
    splash() {
      const t = ctx.currentTime;
      noise(t, 0.7, 0.4, 'lowpass', 2600, 180, 0.5);
      tone(180, t, 0.4, 'sine', 0.15, sfxBus, 0.01, 60);
    },
    fog() {
      const t = ctx.currentTime;
      noise(t, 0.9, 0.25, 'bandpass', 300, 1400, 2);
      tone(110, t, 0.9, 'sawtooth', 0.05, sfxBus, 0.1, 70);
    },
    hiss() { noise(ctx.currentTime, 0.45, 0.09, 'bandpass', 1800, 700, 3); },
    laugh() {
      const t = ctx.currentTime;
      for (let i = 0; i < 4; i++) tone(260 - i * 25, t + i * 0.13, 0.12, 'square', 0.07, sfxBus, 0.005, 200 - i * 20);
    },
    // fejerverkas: kylantis švilpukas ir duslus sprogimas (delay – po kiek sekundžių sprogsta)
    firework(delay = 0.9) {
      const t = ctx.currentTime;
      tone(900, t, delay, 'sine', 0.018, sfxBus, 0.05, 2200);
      noise(t + delay, 0.5, 0.12, 'lowpass', 900, 200, 0.8);
      noise(t + delay + 0.05, 0.35, 0.05, 'highpass', 3500, null, 0.7);
    },
    chime(vol = 0.1) {
      const t = ctx.currentTime;
      bell(midi(93), t, 0.5, vol);
      bell(midi(98), t + 0.06, 0.4, vol * 0.6);
    },
    tick() { tone(1800, ctx.currentTime, 0.05, 'square', 0.04, sfxBus); },
    tickAt(vol = 1) {
      const t = ctx.currentTime;
      tone(2400, t, 0.03, 'square', 0.05 * vol, sfxBus);
      tone(1200, t + 0.12, 0.03, 'square', 0.04 * vol, sfxBus);
    },
    swap(back) {
      const t = ctx.currentTime;
      const a = back ? [72, 79] : [79, 72];
      tone(midi(a[0]), t, 0.18, 'triangle', 0.15, sfxBus, 0.005, midi(a[1]));
      tone(midi(a[1]), t + 0.12, 0.18, 'triangle', 0.15, sfxBus, 0.005, midi(a[0]));
    },
    unlock() {
      const t = ctx.currentTime;
      noise(t, 0.08, 0.3, 'highpass', 2000, null, 1);
      noise(t + 0.15, 0.1, 0.3, 'bandpass', 900, null, 2);
      [67, 72, 76, 79].forEach((n, i) => bell(midi(n), t + 0.3 + i * 0.08, 0.7, 0.18));
    },
    locked() {
      const t = ctx.currentTime;
      noise(t, 0.06, 0.25, 'bandpass', 700, null, 3);
      noise(t + 0.1, 0.06, 0.25, 'bandpass', 600, null, 3);
    },
    jump() { tone(midi(74), ctx.currentTime, 0.14, 'triangle', 0.1, sfxBus, 0.005, midi(86)); },
    wind(dur = 6) {
      const t = ctx.currentTime;
      noise(t, dur, 0.16, 'bandpass', 380, 260, 0.7);
      noise(t + 0.4, dur * 0.8, 0.07, 'bandpass', 1400, 700, 3);
    },
    cave() {
      const t = ctx.currentTime;
      noise(t, 0.6, 0.18, 'lowpass', 600, 200, 1);
      tone(midi(50), t, 0.8, 'sine', 0.12, sfxBus, 0.05, midi(43));
    },
    squeak() {
      const t = ctx.currentTime;
      for (let i = 0; i < 3; i++) tone(3200 + Math.random() * 900, t + i * 0.06 + Math.random() * 0.03, 0.05, 'square', 0.035, sfxBus, 0.003, 2400);
    },
    lantern() {
      const t = ctx.currentTime;
      noise(t, 0.25, 0.2, 'highpass', 1500, 3000, 1);
      tone(midi(69), t + 0.05, 0.5, 'sine', 0.12, sfxBus, 0.02, midi(76));
    },
    freeze() {
      const t = ctx.currentTime;
      noise(t, 0.6, 0.18, 'highpass', 3000, 6000, 1);
      [88, 91, 95].forEach((n, i) => tone(midi(n), t + i * 0.12, 0.25, 'sine', 0.05, sfxBus));
    },
    needles() {
      const t = ctx.currentTime;
      for (let i = 0; i < 5; i++) tone(2400 + i * 300, t + i * 0.02, 0.12, 'triangle', 0.05, sfxBus, 0.002, 900);
      noise(t, 0.2, 0.2, 'highpass', 4000, null, 1);
    },
    candy() {
      const t = ctx.currentTime;
      bell(midi(84), t, 0.25, 0.1);
      bell(midi(91), t + 0.05, 0.3, 0.08);
    },
    peck() {
      const t = ctx.currentTime;
      noise(t, 0.05, 0.3, 'bandpass', 2500, null, 4);
      noise(t + 0.08, 0.05, 0.25, 'bandpass', 2200, null, 4);
      tone(midi(79), t, 0.12, 'square', 0.04, sfxBus, 0.003, midi(84));
    },
    treeNote(i = 0) {
      const t = ctx.currentTime;
      bell(midi([72, 76, 79, 84][i % 4]), t, 0.5, 0.18);
    },
    lift() {
      const t = ctx.currentTime;
      tone(midi(55), t, 0.25, 'triangle', 0.14, sfxBus, 0.01, midi(62));
    },
    heavy() {
      const t = ctx.currentTime;
      tone(midi(43), t, 0.3, 'sine', 0.16, sfxBus, 0.01, midi(38));
      noise(t, 0.12, 0.12, 'lowpass', 400, null, 1);
    },
    rumble() {
      const t = ctx.currentTime;
      noise(t, 1.6, 0.35, 'lowpass', 180, 90, 1);
      tone(48, t, 1.4, 'sine', 0.18, sfxBus, 0.2, 36);
    },
    bonk() {
      const t = ctx.currentTime;
      bell(midi(84 + Math.floor(Math.random() * 6)), t, 0.18, 0.05);
    },
    bark() {
      const t = ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        tone(midi(58), t + i * 0.16, 0.09, 'sawtooth', 0.08, sfxBus, 0.005, midi(51));
        noise(t + i * 0.16, 0.08, 0.12, 'bandpass', 900, 500, 2);
      }
    },
    whoosh() { noise(ctx.currentTime, 0.9, 0.08, 'bandpass', 400, 2200, 2.5); },
    thud() {
      const t = ctx.currentTime;
      tone(120, t, 0.3, 'sine', 0.3, sfxBus, 0.004, 45);
      noise(t, 0.2, 0.25, 'lowpass', 700, 150);
    },
    win() {
      const t = ctx.currentTime;
      const seq = [67, 71, 74, 79, 78, 79, 83, 86];
      seq.forEach((n, i) => bell(midi(n), t + i * 0.14, 1.1, 0.2));
      [55, 62, 67].forEach((n) => tone(midi(n), t + 1.1, 1.8, 'triangle', 0.08, sfxBus, 0.05));
    },
    lose() {
      const t = ctx.currentTime;
      for (let i = 0; i < 12; i++) bell(midi(i % 2 ? 60 : 64), t + i * 0.32, 0.8, 0.12);
    }
  };

  function play(name, arg) {
    if (!ctx || muted || ctx.state !== 'running') return;
    try { if (sfx[name]) sfx[name](arg); } catch (e) { /* garsas nebūtinas */ }
  }

  // Originali rami kalėdinė melodija (3/4 taktas, aštuntinės natos).
  const MEL = [
    67, 0, 71, 0, 74, 0, 72, 0, 0, 71, 69, 0,
    71, 0, 74, 0, 79, 0, 78, 0, 0, 76, 74, 0,
    76, 0, 72, 0, 69, 0, 74, 0, 0, 71, 67, 0,
    69, 0, 66, 0, 69, 0, 67, 0, 0, 0, 0, 0
  ];
  const BASS = [43, 48, 43, 50, 45, 43, 50, 43];

  function playStep(i, t) {
    const n = MEL[i % MEL.length];
    if (n) bell(midi(n), t, 0.9, 0.16, musicBus);
    const bar = Math.floor(i / 6) % BASS.length;
    const pos = i % 6;
    if (pos === 0) tone(midi(BASS[bar]), t, 0.9, 'triangle', 0.22, musicBus, 0.02);
    if (pos === 2 || pos === 4) tone(midi(BASS[bar] + 7), t, 0.4, 'triangle', 0.09, musicBus, 0.02);
  }

  function schedule() {
    if (!ctx || !musicOn) return;
    const stepDur = 0.3 / tempo;
    if (nextTime < ctx.currentTime - 0.5) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.25) {
      playStep(step, nextTime);
      nextTime += stepDur;
      step++;
    }
  }

  function startMusic() {
    if (!ctx || musicOn) return;
    musicOn = true;
    nextTime = ctx.currentTime + 0.1;
    step = 0;
    timer = setInterval(schedule, 70);
  }

  function stopMusic() {
    musicOn = false;
    clearInterval(timer);
  }

  function setMuted(m) {
    muted = m;
    G.store.set('dvs-muted', m);
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.85, ctx.currentTime, 0.05);
  }

  G.audio = {
    init,
    play,
    startMusic,
    stopMusic,
    setMuted,
    setTempo: (v) => { tempo = v; },
    isMuted: () => muted
  };
})(window.G);
