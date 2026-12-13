'use strict';
// Grinčo išdaiga Nr. 9 (gruodžio 10 d.): Žalias rūkas.
// Grinčo kaminai pučia žalią rūką, kuris slenka per slėnį, o vienas rūko
// debesis klaidžioja skersai slėnio. Palietęs rūką elfas pasiklysta ir
// atsiduria pačioje pradžioje – kaimelyje. Prieš pūsdamas kaminas sudreba
// ir sušnypščia, todėl atidus žaidėjas spėja pasitraukti.
(function (G) {
  const TAU = G.TAU;
  const PERIOD = 4.4, WARN = 1.0, SPEED = 75, BOTTOM = 540;

  const d = {
    nr: 9,
    title: 'Žalias rūkas',
    about: 'Grinčo kaminai pučia žalią rūką. Palietęs jį elfas pasiklysta ir atsiduria pradžioje – kaimelyje.',
    practice: { x: 1600, y: 610 },
    clouds: [],
    bank: null,
    clock: 0,
    flash: 0,

    setup(world) {
      world.clearAround(1530, 615, 24);
      world.addSign(1530, 615, 'Žalias rūkas',
        'Grinčo kaminai pučia žalią rūką. Palietęs jį pasiklysi ir atsidursi pradžioje! Prieš pūsdamas kaminas sudreba ir sušnypščia.');
    },

    reset() {
      this.clouds = [];
      this.clock = 0;
      this.flash = 0;
      this.bank = { x: 1400, y: 330, r: 72, dir: 1, a: 1, still: false, ph: 1.7 };
      for (const c of G.world.chimneys) c.shake = false;
      // slėnis prasideda jau pilnas rūko
      for (const c of G.world.chimneys) {
        for (let k = 1; k <= 2; k++) {
          const age = (PERIOD * k) - c.i * 1.1;
          if (age > 0) this.spawn(c.x, 150 + SPEED * age, age);
        }
      }
    },

    spawn(x, y, age = 0) {
      this.clouds.push({ x, y, x0: x, r: Math.min(92, 26 + age * 22), a: 0.95, t: age, still: false, ph: Math.random() * TAU });
    },

    // Testams: rūko debesis vietoje
    spawnTest(x, y) {
      this.clouds.push({ x, y, x0: x, r: 80, a: 1, t: 5, still: true, ph: 0 });
    },

    update(dt, game) {
      this.clock += dt;
      if (this.flash > 0) this.flash -= dt;
      const P = G.player;

      for (const c of G.world.chimneys) {
        const local = (this.clock + c.i * 1.1) % PERIOD;
        const prev = (this.clock - dt + c.i * 1.1) % PERIOD;
        c.shake = local > PERIOD - WARN;
        if (prev <= PERIOD - WARN && local > PERIOD - WARN && G.dist(P.x, P.y, c.x, c.y) < 520) G.audio.play('hiss');
        if (local < prev) {
          this.spawn(c.x, 150);
          G.fx.puff(c.x, c.y - 110, 'rgba(140,230,100,0.8)', 8);
        }
      }

      for (let i = this.clouds.length - 1; i >= 0; i--) {
        const c = this.clouds[i];
        c.t += dt;
        if (c.still) continue;
        c.y += SPEED * dt;
        c.x = c.x0 + Math.sin(c.t * 1.3 + c.ph) * 18;
        c.r = Math.min(92, 26 + c.t * 22);
        if (c.y > BOTTOM - 60) c.a = Math.max(0, (BOTTOM - c.y) / 60);
        if (c.y > BOTTOM) this.clouds.splice(i, 1);
      }

      // klaidžiojantis rūko debesis
      const b = this.bank;
      b.x += b.dir * 60 * dt;
      if (b.x > 2300) b.dir = -1;
      if (b.x < 1380) b.dir = 1;
      b.y = 330 + Math.sin(this.clock * 0.7) * 40;

      if (P.hidden > 0 || !P.vulnerable()) return;
      for (const c of [...this.clouds, b]) {
        if (c.a < 0.4) continue;
        if (G.dist(P.x, P.y - 10, c.x, c.y) < c.r * 0.72 + 6) {
          this.lost(game);
          break;
        }
      }
    },

    lost() {
      const P = G.player;
      this.flash = 0.7;
      G.audio.play('fog');
      G.fx.burst(P.x, P.y - 10, 'rgba(140,230,100,0.9)', 24, 90, 0.9);
      P.respawn(G.world.start.x, G.world.start.y, { kind: 'fog', delay: 0.8 });
      G.toast('Žalias rūkas! Žiburėlis pasiklydo ir atsidūrė pradžioje.', 'grinch');
    },

    drawCloud(g, c, t) {
      if (c.a <= 0.01) return;
      for (let k = 0; k < 5; k++) {
        const ang = c.ph + k * 1.26 + t * 0.6;
        const x = c.x + Math.cos(ang) * c.r * 0.35;
        const y = c.y + Math.sin(ang) * c.r * 0.22;
        const r = c.r * (0.65 + 0.1 * Math.sin(t * 2 + k));
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(120,225,80,${0.55 * c.a})`);
        gr.addColorStop(0.6, `rgba(90,190,60,${0.32 * c.a})`);
        gr.addColorStop(1, 'rgba(70,160,50,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
      }
    },

    drawAfterDark(g, v, t) {
      for (const c of [...this.clouds, this.bank]) {
        if (!c || c.x + c.r < v.x0 || c.x - c.r > v.x1 || c.y + c.r < v.y0 || c.y - c.r > v.y1) continue;
        this.drawCloud(g, c, t);
      }
      // dūmų kibirkštys virš drebančių kaminų
      for (const c of G.world.chimneys) {
        if (!c.shake) continue;
        g.fillStyle = 'rgba(150,240,110,0.8)';
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.arc(c.x + Math.sin(t * 20 + k * 2) * 10, c.y - 118 - ((t * 60 + k * 12) % 30), 3, 0, TAU);
          g.fill();
        }
      }
      if (this.flash > 0) {
        g.fillStyle = `rgba(110,210,80,${0.45 * this.flash})`;
        g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
      }
    },

    lights(add) {
      for (const c of this.clouds) if (c.a > 0.2) add(c.x, c.y, c.r * 1.1, 0.3);
      if (this.bank) add(this.bank.x, this.bank.y, this.bank.r * 1.1, 0.3);
    },

    minimap(m, k) {
      m.fillStyle = 'rgba(90,190,60,0.85)';
      for (const c of [...this.clouds, this.bank]) {
        if (!c || c.a < 0.4) continue;
        m.beginPath();
        m.arc(c.x * k, c.y * k, Math.max(2, c.r * k * 0.7), 0, TAU);
        m.fill();
      }
    }
  };

  G.registerDisruption(d);
})(window.G);
