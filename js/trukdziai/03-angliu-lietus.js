'use strict';
// Grinčo išdaiga Nr. 3 (gruodžio 4 d.): Anglių lietus.
// Sąlyga: „Grinčas mėto anglis, kurios kelia juodus dūmus. Anglis sudūžta ir kelias
// sekundes ekranas aptemsta.“
//
// Kas 7–11 s Grinčas iš savo kaminų sviedžia anglį elfo link (taiko ten, kur elfas
// eina). Ant sniego didėjantis šešėlis rodo, kur ji nukris. Nukritusi anglis sudūžta
// ir pakelia juodų dūmų debesį. Jei elfas buvo arti, ekranas ~3 s aptemsta – matosi
// tik maža aplinka aplink jį. Tiesiai pataikiusi anglis dar ir apsvaigina.
(function (G) {
  const TAU = G.TAU;
  const FLIGHT = 1.2; // kiek sekundžių anglis skrenda
  const NEAR = 130; // per tokį atstumą dūmai aptemdo ekraną
  const DIM = 3.2; // kiek sekundžių ekranas tamsus

  const d = {
    nr: 3,
    title: 'Anglių lietus',
    wake: 150, // po 150 s žaidimo – Grinčas pradeda pamažu (žr. js/disruptions.js)
    wakeText: 'Grinčas mėto anglis! Ant sniego pamatęs juodą šešėlį – bėk, kitaip dūmai uždengs ekraną.',
    about: 'Grinčas mėto anglis – šešėlis ant sniego rodo, kur kris. Sudužusi anglis pakelia juodus dūmus, ir ekranas kelioms sekundėms aptemsta.',
    practice: { x: 1250, y: 1010 },
    lumps: [],
    smokes: [],
    marks: [],
    timer: 8,
    dim: 0,

    reset() {
      this.lumps = [];
      this.smokes = [];
      this.marks = [];
      this.timer = 8;
      this.dim = 0;
    },

    // Ar čia Grinčas gali mėtyti anglis (lauke, ne oloje).
    canThrow(x, y) {
      return !(G.world.inCave && G.world.inCave(x, y));
    },

    throwAt(x, y, flight = FLIGHT) {
      // anglis atskrenda iš šiaurės rytų – nuo Grinčo kaminų
      this.lumps.push({ x, y, t: 0, flight, sx: x + 160, sy: y - 420, rot: Math.random() * TAU, spin: G.rand(-8, 8) });
      G.audio.play('whoosh');
    },

    update(dt, game) {
      const P = G.player;
      if (this.dim > 0) this.dim -= dt;

      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = G.rand(7, 11);
        if (P.hidden <= 0 && this.canThrow(P.x, P.y)) {
          // taikoma truputį į priekį – ten, kur elfas eina
          const lead = 0.8;
          const n = game.minutes > 240 ? 2 : 1;
          for (let k = 0; k < n; k++) {
            const tx = P.x + P.vx * lead + G.rand(-45, 45) + k * G.rand(-90, 90);
            const ty = P.y + P.vy * lead + G.rand(-35, 35) + k * G.rand(-70, 70);
            this.throwAt(tx, ty);
          }
          G.once('coal', () => G.toast('Grinčas mėto anglis! Bėk nuo šešėlio ant sniego.', 'grinch'));
        }
      }

      for (let i = this.lumps.length - 1; i >= 0; i--) {
        const l = this.lumps[i];
        l.t += dt;
        l.rot += l.spin * dt;
        if (l.t >= l.flight) {
          this.lumps.splice(i, 1);
          this.shatter(l, game);
        }
      }

      for (let i = this.smokes.length - 1; i >= 0; i--) {
        const s = this.smokes[i];
        s.t += dt;
        s.y -= 14 * dt;
        s.r += 22 * dt;
        if (s.t > s.life) this.smokes.splice(i, 1);
      }
      for (let i = this.marks.length - 1; i >= 0; i--) {
        this.marks[i].t += dt;
        if (this.marks[i].t > 25) this.marks.splice(i, 1);
      }
    },

    shatter(l, game) {
      const P = G.player;
      G.audio.play('thud');
      G.audio.play('crunch');
      G.fx.burst(l.x, l.y - 6, '#18181d', 22, 130, 0.7);
      for (let k = 0; k < 5; k++) {
        this.smokes.push({ x: l.x + G.rand(-20, 20), y: l.y - G.rand(5, 25), r: G.rand(16, 26), t: 0, life: G.rand(2.2, 3.2) });
      }
      this.marks.push({ x: l.x, y: l.y, t: 0, seed: Math.floor(Math.random() * 1e6) });
      if (P.hidden > 0) return;
      const dd = G.dist(P.x, P.y, l.x, l.y);
      if (dd < NEAR) {
        this.dim = DIM;
        G.once('coal-dim', () => G.toast('Juodi dūmai! Nieko nesimato...', 'bad'));
      }
      if (dd < 26 && P.vulnerable()) {
        P.hit({ stun: 0.6, kx: (P.x - l.x) * 8 || 120, ky: (P.y - l.y) * 8 });
        G.audio.play('hit');
      }
    },

    drawGround(g, v) {
      // sudužusių anglių likučiai ant sniego
      for (const m of this.marks) {
        if (m.x < v.x0 - 40 || m.x > v.x1 + 40 || m.y < v.y0 - 40 || m.y > v.y1 + 40) continue;
        const a = Math.min(1, (25 - m.t) / 5);
        const R = G.rng(m.seed);
        g.fillStyle = `rgba(30,30,36,${0.25 * a})`;
        g.beginPath();
        g.ellipse(m.x, m.y, 22, 9, 0, 0, TAU);
        g.fill();
        g.fillStyle = `rgba(20,20,26,${0.8 * a})`;
        for (let k = 0; k < 7; k++) {
          g.beginPath();
          g.ellipse(m.x + (R() - 0.5) * 34, m.y + (R() - 0.5) * 14, 2 + R() * 3, 1.5 + R() * 2, R() * 3, 0, TAU);
          g.fill();
        }
      }
      // įspėjamasis šešėlis
      for (const l of this.lumps) {
        const k = l.t / l.flight;
        g.fillStyle = `rgba(20,20,40,${0.18 + 0.4 * k})`;
        g.beginPath();
        g.ellipse(l.x, l.y, 8 + 16 * k, 4 + 6 * k, 0, 0, TAU);
        g.fill();
        g.strokeStyle = `rgba(200,40,30,${0.25 + 0.5 * k})`;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(l.x, l.y, 26, 11, 0, 0, TAU);
        g.stroke();
      }
    },

    drawLump(g, x, y, r, rot) {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.fillStyle = '#1d1d22';
      g.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU;
        const rr = r * (0.8 + ((k * 37) % 5) * 0.08);
        g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(170,175,190,0.5)';
      g.beginPath();
      g.ellipse(-r * 0.3, -r * 0.35, r * 0.35, r * 0.18, -0.5, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(255,110,50,0.8)';
      g.beginPath();
      g.arc(r * 0.3, r * 0.2, r * 0.15, 0, TAU);
      g.fill();
      g.restore();
    },

    drawOver(g, v) {
      for (const l of this.lumps) {
        const k = l.t / l.flight;
        const x = G.lerp(l.sx, l.x, k);
        const y = G.lerp(l.sy, l.y, k) - Math.sin(k * Math.PI) * 60;
        if (x < v.x0 - 60 || x > v.x1 + 60 || y < v.y0 - 60 || y > v.y1 + 60) continue;
        this.drawLump(g, x, y - 8, 9, l.rot);
      }
    },

    drawAfterDark(g) {
      // juodi dūmai matosi ir tamsoje
      for (const s of this.smokes) {
        const a = Math.max(0, 1 - s.t / s.life);
        const gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
        gr.addColorStop(0, `rgba(15,15,20,${0.75 * a})`);
        gr.addColorStop(1, 'rgba(15,15,20,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(s.x, s.y, s.r, 0, TAU);
        g.fill();
      }
    },

    // Aptemęs ekranas: matosi tik maža aplinka aplink elfą.
    drawScreen(g, w, h, t) {
      if (this.dim <= 0) return;
      const a = Math.min(1, (DIM - this.dim) / 0.2, this.dim / 0.8) * 0.93;
      const cx = w / 2, cy = h / 2 - 20;
      const r0 = 40, r1 = 150 + Math.sin(t * 3) * 8;
      const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
      gr.addColorStop(0, `rgba(8,8,12,${a * 0.35})`);
      gr.addColorStop(1, `rgba(8,8,12,${a})`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      // besisukantys juodų dūmų kamuoliai prie matomos vietos krašto
      for (let k = 0; k < 7; k++) {
        const ang = k * 0.9 + t * 0.5;
        const x = cx + Math.cos(ang) * 120, y = cy + Math.sin(ang) * 90;
        const r = 60 + 10 * Math.sin(t * 2 + k);
        const sg = g.createRadialGradient(x, y, 0, x, y, r);
        sg.addColorStop(0, `rgba(0,0,0,${a * 0.55})`);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = sg;
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
      }
    },

    status(add) {
      if (this.dim > 0) add('Juodi dūmai', 'bad');
    }
  };

  G.registerDisruption(d);
})(window.G);
