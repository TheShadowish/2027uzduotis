'use strict';
// Grinčo išdaiga Nr. 6 (gruodžio 7 d.): Lūžtantis ledas.
// Sąlyga: „Grinčas palieka pėdsakus ant ledo. Saugu eiti tik žaliais Grinčo
// pėdsakais, o kitur ledas lūžta.“
// Ežero ledas suplonėjo. Grinčas perėjo ežerą ir paliko žalius pėdsakus – tik jais
// eidamas elfas nepramuš ledo. Nukrypus ledas sutraška, o po akimirkos įlūžta:
// elfas iškrenta į krantą ir praranda 3 minutes. Pramušta eketė po kiek laiko užšąla.
(function (G) {
  const TAU = G.TAU;
  const CELL = 44;
  const CRACK_TIME = 0.55; // kiek sekundžių ledas atlaiko už pėdsakų
  const SHORE = { x: 1430, y: 1066 };

  // Saugus takas langeliais [stulpelis, eilutė]
  const ROUTES = [
    // vakarų krantas → didžioji salelė
    [[0, 6], [1, 6], [2, 6], [2, 5], [2, 4], [3, 4], [4, 4], [4, 5], [4, 6], [4, 7], [5, 7], [6, 7], [6, 6], [7, 6]],
    // didžioji salelė → mažoji salelė
    [[9, 6], [10, 6], [10, 5], [11, 5], [12, 5], [12, 4], [13, 4], [14, 4], [14, 3], [15, 3]]
  ];

  const d = {
    nr: 6,
    title: 'Lūžtantis ledas',
    about: 'Ežero ledas plonas. Saugu eiti tik žaliais Grinčo pėdsakais – kitur ledas lūžta, elfas atsiduria krante ir praranda 3 minutes.',
    practice: { x: SHORE.x, y: SHORE.y },
    safe: new Set(),
    cells: new Map(),
    gx0: 0, gy0: 0,

    key: (i, j) => i + ',' + j,

    cellOf(x, y) {
      return [Math.floor((x - this.gx0) / CELL), Math.floor((y - this.gy0) / CELL)];
    },

    cellCenter(i, j) {
      return { x: this.gx0 + i * CELL + CELL / 2, y: this.gy0 + j * CELL + CELL / 2 };
    },

    onIce(x, y) {
      const w = G.world;
      return G.inEllipse(x, y, w.lake) && !G.inEllipse(x, y, w.island) && !G.inEllipse(x, y, w.islet);
    },

    isSafe(x, y) {
      if (!this.onIce(x, y)) return true;
      const [i, j] = this.cellOf(x, y);
      return this.safe.has(this.key(i, j));
    },

    setup(world) {
      this.gx0 = world.lake.x - world.lake.rx;
      this.gy0 = world.lake.y - world.lake.ry;
      this.safe.clear();
      for (const r of ROUTES) for (const [i, j] of r) this.safe.add(this.key(i, j));
      world.clearAround(1410, 990, 26);
      world.addSign(1410, 990, 'Lūžtantis ledas', 'Ledas suplonėjo! Grinčas perėjo ežerą – jo žali pėdsakai rodo, kur ledas laiko. Nukrypsi – įlūši.');

      // Grinčo pėdsakai nupiešiami ant ledo
      world.groundPainters.push((g) => {
        for (const r of ROUTES) {
          let side = 1;
          for (let n = 0; n < r.length - 1; n++) {
            const a = this.cellCenter(r[n][0], r[n][1]);
            const b = this.cellCenter(r[n + 1][0], r[n + 1][1]);
            const ang = Math.atan2(b.y - a.y, b.x - a.x);
            for (const k of [0.15, 0.65]) {
              const x = G.lerp(a.x, b.x, k), y = G.lerp(a.y, b.y, k);
              const ox = Math.cos(ang + Math.PI / 2) * 7 * side;
              const oy = Math.sin(ang + Math.PI / 2) * 7 * side;
              this.footprint(g, x + ox, y + oy, ang);
              side = -side;
            }
          }
        }
      });
    },

    footprint(g, x, y, ang) {
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      g.fillStyle = 'rgba(58,150,48,0.72)'; // žali Grinčo pėdsakai
      g.beginPath();
      g.ellipse(0, 0, 9, 5, 0, 0, TAU);
      g.fill();
      for (const t of [-4, 0, 4]) {
        g.beginPath();
        g.ellipse(11, t * 1.1, 3, 1.8, t * 0.12, 0, TAU);
        g.fill();
      }
      g.restore();
    },

    reset() {
      this.cells.clear();
    },

    update(dt, game) {
      const P = G.player;
      let cur = null;
      if (P.hidden <= 0 && this.onIce(P.x, P.y)) {
        G.once('ice', () => G.toast('Ledas plonas! Eik tik žaliais Grinčo pėdsakais.', 'grinch'));
        const [i, j] = this.cellOf(P.x, P.y);
        const k = this.key(i, j);
        if (!this.safe.has(k)) {
          cur = k;
          let c = this.cells.get(k);
          if (!c) { c = { i, j, crack: 0, broken: 0 }; this.cells.set(k, c); }
          const was = c.crack;
          if (c.broken > 0) c.crack = 1;
          else c.crack += dt / CRACK_TIME;
          if (was < 0.25 && c.crack >= 0.25) G.audio.play('crack');
          if (was < 0.7 && c.crack >= 0.7) G.audio.play('crack');
          if (c.crack >= 1) this.fall(c, game);
        }
      }
      for (const [k, c] of this.cells) {
        if (k !== cur) c.crack = Math.max(0, c.crack - dt * 0.35);
        if (c.broken > 0) c.broken -= dt;
        if (c.crack <= 0 && c.broken <= 0) this.cells.delete(k);
      }
    },

    fall(c, game) {
      const P = G.player;
      c.broken = 7;
      c.crack = 0;
      game.falls++;
      G.audio.play('splash');
      G.fx.burst(P.x, P.y, '#bfe3ff', 26, 140, 0.8);
      P.respawn(SHORE.x, SHORE.y, { kind: 'splash', delay: 0.9 });
      G.addMinutes(3, 'Įlūžo ledas!');
    },

    drawGround(g) {
      for (const c of this.cells.values()) {
        const p = this.cellCenter(c.i, c.j);
        const R = G.rng(c.i * 73 + c.j * 911);
        if (c.broken > 0) {
          // eketė su ledo gabalais
          g.fillStyle = 'rgba(20,50,95,0.92)';
          g.beginPath();
          for (let a = 0; a < 9; a++) {
            const ang = (a / 9) * TAU, r = 17 + R() * 8;
            g.lineTo(p.x + Math.cos(ang) * r, p.y + Math.sin(ang) * r * 0.75);
          }
          g.closePath();
          g.fill();
          g.fillStyle = 'rgba(220,240,255,0.9)';
          for (let a = 0; a < 3; a++) {
            g.beginPath();
            g.ellipse(p.x + (R() - 0.5) * 20, p.y + (R() - 0.5) * 12, 4, 2.5, R() * 3, 0, TAU);
            g.fill();
          }
          continue;
        }
        if (c.crack <= 0.02) continue;
        g.strokeStyle = `rgba(255,255,255,${0.5 + c.crack * 0.5})`;
        g.lineWidth = 1.6;
        for (let a = 0; a < 6; a++) {
          const ang = R() * TAU;
          const len = (8 + R() * 16) * c.crack;
          g.beginPath();
          g.moveTo(p.x, p.y);
          const mx = p.x + Math.cos(ang) * len * 0.5 + (R() - 0.5) * 6;
          const my = p.y + Math.sin(ang) * len * 0.5 * 0.75;
          g.lineTo(mx, my);
          g.lineTo(p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len * 0.75);
          g.stroke();
        }
      }
    }
  };

  G.registerDisruption(d);
})(window.G);
