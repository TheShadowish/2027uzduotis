'use strict';
// Grinčo išdaiga Nr. 15 (gruodžio 16 d.): Užburtos eglės.
// Sąlyga: „Grinčas užbūrė eglutes ir užrakino kelią per mišką. Eglių lemputės sumirksi
// tam tikra tvarka, o veikėjas turi tą tvarką atsiminti ir paliesti egles ta pačia
// seka. Kiekvieną kartą seka pailgėja viena egle, o suklydus viskas prasideda iš naujo.“
//
// Pietvakarių miško kampą (ten guli šukė) Grinčas aptvėrė užburta eglaičių gyvatvore,
// o kelią per ją užrakino magišku skydu. Šalia, miško aikštelėje, stovi keturios
// užburtos eglės su skirtingų spalvų lemputėmis. Priėjus jos sumirksi tam tikra tvarka
// (kiekviena su savo garsu); tada egles reikia paliesti ta pačia seka. Kas raundą seka
// pailgėja viena egle (2 → 3 → 4); suklydus viskas prasideda iš naujo. Įveikus visus
// tris raundus, skydas dingsta ir kelias per mišką atsiveria.
(function (G) {
  const TAU = G.TAU;
  const CENTER = { x: 625, y: 1445 };
  const TREES = [
    { x: 560, y: 1425, col: '#ff5a4f', glow: 'rgba(255,90,79,', note: 0 },
    { x: 632, y: 1385, col: '#ffd25a', glow: 'rgba(255,210,90,', note: 1 },
    { x: 692, y: 1452, col: '#5ab4ff', glow: 'rgba(90,180,255,', note: 2 },
    { x: 622, y: 1505, col: '#ff8be0', glow: 'rgba(255,139,224,', note: 3 }
  ];
  const ROUNDS = [2, 3, 4];
  const GATE = { x: 510, y: 1335, w: 20, h: 62 };
  const ON = 0.55, GAP = 0.22, NEAR = 190, TOUCH = 34;

  const d = {
    nr: 15,
    title: 'Užburtos eglės',
    about: 'Kelią per mišką saugo užburtas skydas. Keturių eglių lemputės sumirksi tam tikra tvarka – paliesk egles ta pačia seka. Kas kartą seka ilgėja, suklydus – iš naujo.',
    practice: { x: 640, y: 1330 },
    trees: [],
    seq: [],
    round: 0,
    phase: 'idle', // idle → show → input → (kitas raundas) … → open
    t: 0,
    step: 0,
    lit: -1,
    litT: 0,
    open: false,
    inside: -1,
    fails: 0,

    setup(world) {
      // aikštelė užburtoms eglėms
      world.clearAround(CENTER.x, CENTER.y, 150);
      world.groundPainters.push((g) => {
        g.fillStyle = 'rgba(245,248,255,0.8)';
        g.beginPath();
        g.ellipse(CENTER.x, CENTER.y, 118, 92, 0, 0, TAU);
        g.fill();
      });
      this.trees = TREES.map((t, i) => {
        const ref = { x: t.x, y: t.y, s: 1.15, r: 13, magic: true };
        world.circles.push(ref);
        const tree = Object.assign({ i, ref }, t);
        world.statics.push({ y: t.y, x: t.x, kind: 'tree', ref, w: 50, h: 90, draw: (g, time) => this.drawTree(g, tree, time) });
        return tree;
      });
      // užburta eglaičių gyvatvorė aplink pietvakarių kampą
      const hedge = [];
      for (let y = 1330; y < 1800; y += 24) if (y < GATE.y - 4 || y > GATE.y + GATE.h + 4) hedge.push([520, y]);
      for (let x = 20; x < 520; x += 24) hedge.push([x, 1330]);
      for (const [x, y] of hedge) world.clearAround(x, y, 30);
      world.clearAround(GATE.x + 10, GATE.y + 30, 50);
      for (const [x, y] of hedge) {
        const ref = { x, y: y + 8, s: 0.58 + ((x * 7 + y * 3) % 5) * 0.03, hedge: true };
        world.statics.push({ y: y + 8, x, kind: 'tree', ref, w: 34, h: 60 });
      }
      world.rects.push({ x: 512, y: 1322, w: 16, h: GATE.y - 1322 });
      world.rects.push({ x: 512, y: GATE.y + GATE.h, w: 16, h: 1800 - GATE.y - GATE.h });
      world.rects.push({ x: 0, y: 1322, w: 528, h: 16 });
      this.gate = Object.assign({}, GATE);
      world.rects.push(this.gate);
      world.addSign(700, 1372, 'Užburtos eglės', 'Grinčas užbūrė egles ir užrakino kelią per mišką. Įsimink, kuria tvarka sumirksi eglių lemputės, ir paliesk egles ta pačia seka! Kaskart seka pailgės.');
      // gyvatvorės šešėlis ant sniego
      world.groundPainters.push((g) => {
        g.fillStyle = 'rgba(40,70,60,0.18)';
        g.fillRect(500, 1322, 40, 480);
        g.fillRect(0, 1316, 540, 30);
      });
    },

    reset(game) {
      this.open = !!game.practice && game.practiceNr !== 15;
      this.gate.off = this.open;
      this.phase = this.open ? 'open' : 'idle';
      this.seq = [];
      this.round = 0;
      this.lit = -1;
      this.inside = -1;
      this.fails = 0;
    },

    newSeq() {
      this.seq = [];
      for (let i = 0; i < ROUNDS[0]; i++) this.seq.push(Math.floor(Math.random() * 4));
      this.round = 0;
    },

    startShow(delay = 0.9) {
      this.phase = 'show';
      this.step = 0;
      this.t = -delay;
      this.lit = -1;
    },

    flash(i, dur = ON) {
      this.lit = i;
      this.litT = dur;
      G.audio.play('treeNote', TREES[i].note);
    },

    update(dt) {
      const P = G.player;
      if (this.litT > 0) {
        this.litT -= dt;
        if (this.litT <= 0) this.lit = -1;
      }
      if (this.phase === 'open') return;
      const dC = G.dist(P.x, P.y, CENTER.x, CENTER.y);

      if (this.phase === 'idle') {
        if (P.hidden <= 0 && dC < NEAR) {
          this.newSeq();
          this.startShow();
          G.once('simon', () => G.toast('Užburtos eglės! Įsimink, kuria tvarka sumirksės lemputės.', 'grinch'));
        }
        return;
      }
      // nuėjus toli – žaidimas nutraukiamas
      if (dC > NEAR + 260) {
        this.phase = 'idle';
        return;
      }

      if (this.phase === 'show') {
        this.t += dt;
        const n = ROUNDS[this.round];
        while (this.t >= 0 && this.step < n && this.t >= this.step * (ON + GAP)) {
          this.flash(this.seq[this.step]);
          this.step++;
        }
        if (this.step >= n && this.t >= n * (ON + GAP)) {
          this.phase = 'input';
          this.step = 0;
          this.inside = this.touching();
        }
        return;
      }

      if (this.phase === 'input') {
        const tt = this.touching();
        if (tt !== this.inside && tt >= 0) {
          if (tt === this.seq[this.step]) {
            this.flash(tt, 0.35);
            this.step++;
            if (this.step >= ROUNDS[this.round]) this.roundDone();
          } else {
            this.mistake(tt);
          }
        }
        this.inside = tt;
      }
    },

    touching() {
      const P = G.player;
      for (const t of this.trees) if (G.dist(P.x, P.y, t.x, t.y) < TOUCH) return t.i;
      return -1;
    },

    roundDone() {
      if (this.round + 1 >= ROUNDS.length) {
        this.phase = 'open';
        this.open = true;
        this.gate.off = true;
        G.audio.play('unlock');
        G.fx.burst(GATE.x + 10, GATE.y + 30, '#b98cff', 30, 140, 1);
        G.fx.burst(CENTER.x, CENTER.y - 40, '#ffd76a', 24, 120, 1);
        G.score.add(50, CENTER.x, CENTER.y - 70);
        G.toast('Kerai nutraukti – kelias per mišką atsivėrė!', 'gold');
        return;
      }
      this.round++;
      while (this.seq.length < ROUNDS[this.round]) this.seq.push(Math.floor(Math.random() * 4));
      G.audio.play('pickup');
      G.toast(`Teisingai! Dabar seka ilgesnė – ${ROUNDS[this.round]} eglės.`, 'gold');
      this.startShow(1.1);
    },

    mistake(i) {
      this.fails++;
      this.lit = i;
      this.litT = 0.3;
      G.audio.play('locked');
      G.audio.play('laugh');
      G.toast('Suklydai! Grinčo kerai prasideda iš naujo.', 'bad');
      this.newSeq();
      this.startShow(1.4);
    },

    drawTree(g, tr, time) {
      const on = this.lit === tr.i;
      if (on) {
        const gr = g.createRadialGradient(tr.x, tr.y - 40, 4, tr.x, tr.y - 40, 70);
        gr.addColorStop(0, tr.glow + '0.55)');
        gr.addColorStop(1, tr.glow + '0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(tr.x, tr.y - 40, 70, 0, TAU);
        g.fill();
      }
      G.draw.tree(g, tr.ref, time, false);
      // lemputės
      const s = tr.ref.s;
      const pts = [[-14, -16], [12, -22], [-4, -30], [9, -40], [-9, -44], [4, -56], [-15, -34], [15, -13]];
      for (const [x, y] of pts) {
        g.fillStyle = on ? '#ffffff' : tr.col;
        g.globalAlpha = on ? 1 : 0.85;
        g.beginPath();
        g.arc(tr.x + x * s, tr.y + y * s, on ? 3.6 : 2.6, 0, TAU);
        g.fill();
        if (on) {
          g.fillStyle = tr.col;
          g.beginPath();
          g.arc(tr.x + x * s, tr.y + y * s, 2.2, 0, TAU);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    },

    drawGround(g, v, t) {
      if (CENTER.x < v.x0 - 200 || CENTER.x > v.x1 + 200 || CENTER.y < v.y0 - 200 || CENTER.y > v.y1 + 200) return;
      for (const tr of this.trees) {
        const on = this.lit === tr.i;
        g.strokeStyle = tr.glow + (on ? '0.95)' : '0.55)');
        g.lineWidth = on ? 5 : 3;
        g.beginPath();
        g.ellipse(tr.x, tr.y + 2, TOUCH, TOUCH * 0.45, 0, 0, TAU);
        g.stroke();
        if (on) {
          g.fillStyle = tr.glow + '0.25)';
          g.fill();
        }
      }
    },

    sprites(list, v) {
      if (this.open && this.phase === 'open' && this.gate.off) return;
      const x = GATE.x + 10, y = GATE.y + GATE.h;
      if (x < v.x0 - 60 || x > v.x1 + 60 || y < v.y0 - 20 || y - 120 > v.y1) return;
      list.push({ y, draw: (g, t) => {
        // magiškas skydas tarp gyvatvorės eglaičių
        for (let k = 0; k < 6; k++) {
          const yy = GATE.y + 4 + k * 10;
          const a = 0.35 + 0.25 * Math.sin(t * 4 + k);
          g.fillStyle = `rgba(185,140,255,${a})`;
          g.fillRect(GATE.x + 4, yy - 40, 12, 10);
        }
        const gr = g.createLinearGradient(0, GATE.y - 50, 0, GATE.y + GATE.h);
        gr.addColorStop(0, 'rgba(160,110,255,0)');
        gr.addColorStop(0.5, `rgba(160,110,255,${0.35 + 0.15 * Math.sin(t * 3)})`);
        gr.addColorStop(1, 'rgba(160,110,255,0.1)');
        g.fillStyle = gr;
        g.fillRect(GATE.x - 4, GATE.y - 50, 28, GATE.h + 50);
        g.fillStyle = 'rgba(255,255,255,0.8)';
        for (let k = 0; k < 5; k++) {
          const yy = GATE.y - 40 + ((t * 30 + k * 23) % (GATE.h + 40));
          g.fillRect(GATE.x + 2 + ((k * 7) % 16), yy, 2, 2);
        }
      } });
    },

    lights(add) {
      if (this.lit >= 0) {
        const tr = this.trees[this.lit];
        add(tr.x, tr.y - 40, 150, 0.9);
      }
      if (!this.open) add(GATE.x + 10, GATE.y + 10, 70, 0.6);
      for (const tr of this.trees) add(tr.x, tr.y - 30, 50, 0.4);
    },

    goals(add) {
      add(this.open ? 'Užburtos eglės atvėrė kelią' : 'Pakartok užburtų eglių melodiją (pietvakariai)', this.open);
    },

    status(add) {
      if (this.phase === 'show') add(`👀 Įsimink seką: ${ROUNDS[this.round]} eglės (raundas ${this.round + 1}/${ROUNDS.length})`, 'grinch');
      else if (this.phase === 'input') add(`🌲 Paliesk egles: ${this.step}/${ROUNDS[this.round]}`, 'ok');
    },

    minimap(m, k) {
      m.fillStyle = this.open ? '#8bd94f' : '#b98cff';
      m.fillRect(GATE.x * k - 0.5, GATE.y * k, 2.5, GATE.h * k);
    }
  };

  G.registerDisruption(d);
})(window.G);
