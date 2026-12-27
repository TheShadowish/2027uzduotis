'use strict';
// Grinčo išdaiga Nr. 8 (gruodžio 9 d.): Pūga.
// Sąlyga: „Grinčas sukėlė pūgą, kuri užpusto kelią. Pūgos metu ant kelio atsiranda
// sniego kauburiai, kuriuos reikia peršokti.“
//
// Kas ~50 s Grinčas sukelia pūgą (~18 s). Prieš ją sustiprėja vėjas ir pasirodo
// įspėjimas. Pūgos metu ekraną dengia skersai lekiantis sniegas, o ant takų priešais
// elfą iškyla sniego kauburiai – žemos kliūtys skersai viso tako. Juos reikia
// peršokti (tarpas / mygtukas „Šokti“). Apeiti sunku: pūgos metu šalia takų sniegas
// gilus ir elfas ten klimpsta. Pūgai praėjus kauburiai pamažu sulyginami.
(function (G) {
  const TAU = G.TAU;
  const CALM = [42, 58], WARN = 3, STORM = 18, MELT = 5;
  const MAX = 9;

  const d = {
    nr: 8,
    title: 'Pūga',
    wake: 300, // po 300 s žaidimo – Grinčas pradeda pamažu (žr. js/disruptions.js)
    wakeText: 'Kyla Grinčo pūga! Sniegas užpusto takus kauburiais – per juos peršok.',
    about: 'Grinčas sukelia pūgą: ant takų priešais elfą iškyla sniego kauburiai, kuriuos reikia peršokti (tarpas arba „Šokti“). Šalia takų pūgos metu klimpsta.',
    practice: { x: 1200, y: 1200 },
    phase: 'calm',
    t: 0,
    mounds: [],
    flakes: [],
    spawnT: 0,

    reset() {
      for (const m of this.mounds) this.removeMound(m);
      this.mounds = [];
      this.phase = 'calm';
      this.t = G.rand(CALM[0], CALM[1]) * 0.6; // pirmoji pūga kiek anksčiau
      this.spawnT = 0;
      this.flakes = [];
      for (let i = 0; i < 160; i++) this.flakes.push({ x: Math.random(), y: Math.random(), s: G.rand(0.6, 1.4), l: G.rand(8, 22) });
    },

    get storm() {
      return this.phase === 'storm';
    },

    // Pūgos stiprumas 0..1 (ekrano efektams).
    power() {
      if (this.phase === 'warn') return 0.25 * (1 - this.t / WARN);
      if (this.phase === 'storm') return Math.min(1, (STORM - this.t) / 1.5, this.t / 1.2 + 0.3);
      return 0;
    },

    start(now = false) {
      this.phase = now ? 'storm' : 'warn';
      this.t = now ? STORM : WARN;
      if (now) this.beginStorm();
      else {
        G.audio.play('wind', WARN + 2);
        G.toast('Kyla vėjas... Artėja Grinčo pūga!', 'grinch');
      }
    },

    beginStorm() {
      this.spawnT = 0;
      G.audio.play('wind', STORM);
      G.once('blizzard', () => G.toast('Pūga! Kauburius ant takų peršok – spausk tarpą arba „Šokti“.', 'grinch'));
    },

    // Kauburys – kelios žemos kliūtys skersai tako.
    addMound(x, y, ang) {
      const px = -Math.sin(ang), py = Math.cos(ang);
      const parts = [];
      for (let k = -2; k <= 2; k++) {
        const c = { x: x + px * k * 22, y: y + py * k * 22, r: 15, low: true, mound: true };
        parts.push(c);
        G.world.circles.push(c);
      }
      const m = { x, y, ang, parts, rise: 0, melt: 0, seed: Math.floor(Math.random() * 1e6) };
      this.mounds.push(m);
      G.fx.puff(x, y - 4, 'rgba(245,250,255,0.95)', 10);
      return m;
    },

    removeMound(m) {
      const w = G.world;
      w.circles = w.circles.filter((c) => !m.parts.includes(c));
    },

    // Taškas ant tako priešais elfą (arba šalia, jei elfas stovi).
    findSpot() {
      const P = G.player;
      const dirx = P.vx, diry = P.vy, sp = Math.hypot(dirx, diry);
      let best = null, bestScore = -1e9;
      for (const path of G.world.paths) {
        for (let i = 0; i < path.length - 1; i++) {
          const [ax, ay] = path[i], [bx, by] = path[i + 1];
          const len = Math.hypot(bx - ax, by - ay);
          for (let s = 0; s < len; s += 40) {
            const x = ax + ((bx - ax) * s) / len, y = ay + ((by - ay) * s) / len;
            const dd = G.dist(P.x, P.y, x, y);
            if (dd < 110 || dd > 360) continue;
            if (this.mounds.some((m) => G.dist(m.x, m.y, x, y) < 110)) continue;
            if (G.world.inCave && G.world.inCave(x, y)) continue;
            // labiau tinka vieta ten, kur elfas eina
            const ahead = sp > 20 ? ((x - P.x) * dirx + (y - P.y) * diry) / (dd * sp) : 0;
            const score = ahead * 2 - Math.abs(dd - 200) / 200 + Math.random() * 0.6;
            if (score > bestScore) {
              bestScore = score;
              best = { x, y, ang: Math.atan2(by - ay, bx - ax) };
            }
          }
        }
      }
      return best;
    },

    update(dt) {
      this.t -= dt;
      if (this.phase === 'calm' && this.t <= 0) this.start();
      else if (this.phase === 'warn' && this.t <= 0) {
        this.phase = 'storm';
        this.t = STORM;
        this.beginStorm();
      } else if (this.phase === 'storm') {
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.mounds.length < MAX) {
          this.spawnT = 1.6;
          const s = this.findSpot();
          if (s) this.addMound(s.x, s.y, s.ang);
        }
        if (this.t <= 0) {
          this.phase = 'calm';
          this.t = G.rand(CALM[0], CALM[1]);
          for (const m of this.mounds) m.melt = MELT;
          G.toast('Pūga nurimo. Kauburiai pamažu sulyginami.', 'gold');
        }
      }
      for (let i = this.mounds.length - 1; i >= 0; i--) {
        const m = this.mounds[i];
        m.rise = Math.min(1, m.rise + dt / 0.6);
        if (m.melt > 0) {
          m.melt -= dt;
          if (m.melt <= 0) {
            this.removeMound(m);
            this.mounds.splice(i, 1);
          }
        }
      }
    },

    // Pūgos metu šalia takų gilus sniegas.
    speedFactor(x, y) {
      if (!this.storm) return 1;
      return G.world.onPath && !G.world.onPath(x, y, 34) ? 0.6 : 1;
    },

    sprites(list, v) {
      for (const m of this.mounds) {
        if (m.x < v.x0 - 80 || m.x > v.x1 + 80 || m.y < v.y0 - 80 || m.y > v.y1 + 80) continue;
        list.push({ y: m.y + 6, draw: (g) => this.drawMound(g, m) });
      }
    },

    drawMound(g, m) {
      const h = m.rise * (m.melt > 0 ? m.melt / MELT : 1);
      if (h <= 0.02) return;
      const R = G.rng(m.seed);
      const rs = m.parts.map(() => 0.9 + R() * 0.3);
      // šešėlis po visu kauburiu
      g.fillStyle = 'rgba(70,95,155,0.35)';
      m.parts.forEach((c, i) => {
        g.beginPath();
        g.ellipse(c.x + 3, c.y + 4, c.r * rs[i] * 1.35, c.r * rs[i] * 0.6, 0, 0, TAU);
        g.fill();
      });
      // sniego kupra su melsvu kontūru
      const hump = (c, i, grow) => {
        const rr = c.r * rs[i] + grow;
        g.beginPath();
        g.ellipse(c.x, c.y - 6 * h, rr * 1.2, (rr * 0.55 + 12) * h, 0, Math.PI, 0);
        g.ellipse(c.x, c.y - 6 * h, rr * 1.2, rr * 0.5 * h, 0, 0, Math.PI);
        g.fill();
      };
      g.fillStyle = 'rgba(105,135,195,0.85)';
      m.parts.forEach((c, i) => hump(c, i, 2));
      g.fillStyle = '#f2f7ff';
      m.parts.forEach((c, i) => hump(c, i, 0));
      g.fillStyle = 'rgba(175,195,235,0.8)';
      m.parts.forEach((c, i) => {
        const rr = c.r * rs[i];
        g.beginPath();
        g.ellipse(c.x + rr * 0.25, c.y - 2 * h, rr * 0.9, rr * 0.28 * h, 0, 0, TAU);
        g.fill();
      });
      g.fillStyle = '#ffffff';
      m.parts.forEach((c, i) => {
        const rr = c.r * rs[i];
        g.beginPath();
        g.ellipse(c.x - rr * 0.3, c.y - (9 + rr * 0.65) * h, rr * 0.5, rr * 0.2 * h + 1, -0.2, 0, TAU);
        g.fill();
      });
    },

    drawScreen(g, w, h, t) {
      const p = this.power();
      if (p <= 0) return;
      // balta migla
      g.fillStyle = `rgba(225,235,250,${0.32 * p})`;
      g.fillRect(0, 0, w, h);
      // skersai lekiantis sniegas
      g.strokeStyle = `rgba(255,255,255,${0.75 * p})`;
      g.lineCap = 'round';
      const n = Math.floor(this.flakes.length * p);
      for (let i = 0; i < n; i++) {
        const f = this.flakes[i];
        const x = ((f.x + t * 0.9 * f.s) % 1) * (w + 80) - 40;
        const y = ((f.y + t * 0.35 * f.s) % 1) * (h + 40) - 20;
        g.lineWidth = 1.2 + f.s;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - f.l * f.s, y - f.l * f.s * 0.35);
        g.stroke();
      }
    },

    // Pūgos metu matosi mažiau.
    playerLight(r) {
      return r * (1 - 0.25 * this.power());
    },

    status(add) {
      if (this.phase === 'storm') add(`❄ Pūga ${Math.ceil(this.t)} s`, 'bad');
      else if (this.phase === 'warn') add('Artėja pūga', 'grinch');
    },

    minimap(m, k) {
      m.fillStyle = '#ffffff';
      for (const s of this.mounds) m.fillRect(s.x * k - 1.5, s.y * k - 1.5, 3, 3);
    }
  };

  G.registerDisruption(d);
})(window.G);
