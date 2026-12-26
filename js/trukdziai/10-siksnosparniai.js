'use strict';
// Grinčo išdaiga Nr. 10 (gruodžio 11 d.): Šikšnosparniai.
// Sąlyga: „Šviesos bijantys šikšnosparniai saugo kelią olose. Juos galima nubaidyti
// tik paėmus žibintą, kuris dega ribotą laiką.“
//
// Grinčo olos urvuose kabo keturios šikšnosparnių kolonijos. Prisiartinus be žibinto,
// jie pakyla ir puola elfą – atstumia jį atgal, todėl pro juos nepraeisi. Prie olos
// įėjimo stovi žibintų stovas: paėmus žibintą (E / mygtukas), jis dega 40 sekundžių.
// Šviesos bijantys šikšnosparniai išsiskirsto ir tūno tamsiuose kampuose, kol šviesa
// nutolsta. Žibintui užgesus, naują galima pasiimti prie stovo.
(function (G) {
  const TAU = G.TAU;
  const BURN = 40;
  const STAND = { x: 2470, y: 772 };
  const COLONIES = [[2640, 528], [2880, 382], [3220, 512], [3462, 352]];
  const WAKE = 150, FEAR = 210;

  const d = {
    nr: 10,
    title: 'Šikšnosparniai',
    about: 'Olos urvus saugo šviesos bijantys šikšnosparniai: be šviesos jie puola ir atstumia elfą. Prie įėjimo pasiimk žibintą – jis dega 40 sekundžių.',
    practice: { x: 2548, y: 790 },
    bats: [],
    burn: 0,
    hits: 0,
    warned: false,

    setup(world) {
      world.circles.push({ x: STAND.x, y: STAND.y, r: 8 });
      world.addSign(2562, 850, 'Žibintų stovas', 'Olos urvuose tūno šikšnosparniai. Jie bijo šviesos! Pasiimk žibintą – jis dega 40 sekundžių. Užgesus grįžk čia ir pasiimk naują.');
    },

    reset() {
      this.burn = 0;
      this.hits = 0;
      this.warned = false;
      const R = G.rng(1010);
      this.bats = [];
      COLONIES.forEach(([cx, cy], ci) => {
        for (let i = 0; i < 6; i++) {
          const hx = cx + (R() - 0.5) * 60, hy = cy + (R() - 0.5) * 40;
          this.bats.push({ ci, cx, cy, hx, hy, x: hx, y: hy, vx: 0, vy: 0, state: 'roost', ph: R() * TAU, cool: 0, tx: hx, ty: hy });
        }
      });
    },

    get lit() {
      return this.burn > 0;
    },

    takeLantern() {
      this.burn = BURN;
      this.warned = false;
      G.audio.play('lantern');
      G.fx.burst(STAND.x, STAND.y - 40, '#ffd76a', 14, 70, 0.6);
      G.toast(`Žibintas uždegtas! Dega ${BURN} s – šikšnosparniai bijo šviesos.`, 'gold');
    },

    update(dt, game) {
      const P = G.player;
      const cave = G.world.inCave(P.x);

      // žibintas
      if (this.burn > 0) {
        this.burn -= dt;
        if (this.burn < 8 && !this.warned) {
          this.warned = true;
          G.toast('Žibintas tuoj užges!', 'bad');
        }
        if (this.burn <= 0) {
          this.burn = 0;
          G.audio.play('hiss');
          G.toast('Žibintas užgeso. Naują pasiimk prie olos įėjimo.', 'bad');
        }
      }
      if (cave && P.hidden <= 0 && G.dist(P.x, P.y, STAND.x, STAND.y) < 56 && this.burn < BURN - 2) {
        G.act.offer(this.lit ? 'Pakeisti žibintą' : 'Paimti žibintą', () => this.takeLantern(), 2);
      }

      // šikšnosparniai
      const by = P.y - 18; // elfo kūno vidurys
      const woke = new Set();
      for (const b of this.bats) {
        const dP = G.dist(b.x, b.y, P.x, by);
        const dC = G.dist(P.x, P.y, b.cx, b.cy);
        if (b.cool > 0) b.cool -= dt;
        if (!cave || P.hidden > 0) {
          if (b.state !== 'roost') b.state = 'return';
        } else if (this.lit && dP < FEAR) {
          if (b.state !== 'flee') {
            // skrenda tolyn nuo šviesos į tamsų kampą
            const a = Math.atan2(b.y - by, b.x - P.x) + G.rand(-0.5, 0.5);
            b.tx = b.x + Math.cos(a) * 260;
            b.ty = b.y + Math.sin(a) * 200;
            b.state = 'flee';
          }
        } else if (!this.lit && dC < WAKE && b.cool <= 0) {
          if (b.state !== 'attack') woke.add(b.ci);
          b.state = 'attack';
        } else if (b.state === 'flee' && dP > FEAR + 60) {
          b.state = 'return';
        } else if (b.state === 'attack' && dC > WAKE + 110) {
          b.state = 'return';
        }

        let tx = b.hx, ty = b.hy, spd = 120;
        if (b.state === 'attack') {
          tx = P.x + Math.cos(game.t * 6 + b.ph) * 20;
          ty = by + Math.sin(game.t * 7 + b.ph) * 12;
          spd = 250;
          if (b.cool > 0) { tx = b.hx; ty = b.hy; spd = 200; }
        } else if (b.state === 'flee') {
          tx = b.tx; ty = b.ty; spd = 280;
        } else if (b.state === 'roost') {
          tx = b.hx + Math.sin(game.t * 1.3 + b.ph) * 2;
          ty = b.hy;
        }
        const dx = tx - b.x, dy = ty - b.y, dl = Math.hypot(dx, dy) || 1;
        const k = 1 - Math.exp(-dt * 5);
        b.vx += ((dx / dl) * Math.min(spd, dl * 4) - b.vx) * k;
        b.vy += ((dy / dl) * Math.min(spd, dl * 4) - b.vy) * k;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.state === 'return' && G.dist(b.x, b.y, b.hx, b.hy) < 6) b.state = 'roost';

        // įkando – elfas atstumiamas atgal
        // (be mirksėjimo apsaugos: spiečius stumia elfą tol, kol jis pasitraukia)
        if (b.state === 'attack' && b.cool <= 0 && dP < 16 && P.hidden <= 0) {
          let ax = P.x - b.cx, ay = P.y - b.cy;
          const al = Math.hypot(ax, ay);
          if (al < 20) { ax = G.world.cave.arrive.x - P.x; ay = G.world.cave.arrive.y - P.y; }
          const l = Math.hypot(ax, ay) || 1;
          P.stun = Math.max(P.stun, 0.25);
          P.kx = (ax / l) * 420;
          P.ky = (ay / l) * 420;
          b.cool = 0.7;
          this.hits++;
          G.audio.play('squeak');
          G.once('bats-hit', () => G.toast('Šikšnosparniai neleidžia praeiti! Jie bijo šviesos – prie įėjimo yra žibintų.', 'bad'));
        }
      }
      if (woke.size) G.audio.play('squeak');
    },

    // Su žibintu oloje šviesu kur kas toliau.
    playerLight(r) {
      return this.lit ? Math.max(r, 230 * (this.burn < 5 ? 0.7 + 0.3 * Math.abs(Math.sin(this.burn * 9)) : 1)) : r;
    },

    lights(add) {
      add(STAND.x, STAND.y - 44, 90, 0.85);
    },

    sprites(list, v) {
      if (STAND.x > v.x0 - 40 && STAND.x < v.x1 + 40 && STAND.y > v.y0 - 80 && STAND.y < v.y1 + 40) {
        list.push({ y: STAND.y, draw: (g, t) => this.drawStand(g, t) });
      }
    },

    drawLantern(g, x, y, t, flame = 1) {
      g.fillStyle = '#2b2f3d';
      g.fillRect(x - 6, y - 14, 12, 3);
      g.fillRect(x - 1, y - 18, 2, 4);
      g.fillStyle = `rgba(255,200,90,${0.85 * flame + 0.1})`;
      g.fillRect(x - 5, y - 11, 10, 11);
      g.fillStyle = '#fff3c0';
      g.beginPath();
      g.ellipse(x, y - 4, 2 * flame + 0.5, (3.5 + Math.sin(t * 20) * 0.6) * flame + 0.5, 0, 0, TAU);
      g.fill();
      g.strokeStyle = '#2b2f3d';
      g.lineWidth = 1.5;
      g.strokeRect(x - 5, y - 11, 10, 11);
      g.fillStyle = '#2b2f3d';
      g.fillRect(x - 6, y, 12, 2.5);
    },

    drawStand(g, t) {
      const { x, y } = STAND;
      G.draw.shadow(g, x + 3, y + 2, 14, 5);
      g.fillStyle = '#6b4426';
      g.fillRect(x - 3, y - 56, 6, 58);
      g.fillRect(x - 3, y - 56, 22, 4);
      g.strokeStyle = '#2b2f3d';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x + 16, y - 52);
      g.lineTo(x + 16, y - 44);
      g.stroke();
      this.drawLantern(g, x + 16, y - 26, t);
      // dėžė su atsarginiais žibintais
      g.fillStyle = '#8a5a33';
      g.fillRect(x - 22, y - 10, 18, 12);
      g.fillStyle = '#5a3518';
      g.fillRect(x - 22, y - 10, 18, 2);
    },

    drawBat(g, b, t) {
      const fly = b.state !== 'roost';
      g.save();
      g.translate(b.x, b.y);
      g.fillStyle = '#1b1522';
      if (fly) {
        const f = Math.sin(t * 28 + b.ph);
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(-7, -6 - f * 6, -14, -2 - f * 8);
        g.quadraticCurveTo(-9, 1, -6, 3);
        g.quadraticCurveTo(-3, 1, 0, 3);
        g.quadraticCurveTo(3, 1, 6, 3);
        g.quadraticCurveTo(9, 1, 14, -2 - f * 8);
        g.quadraticCurveTo(7, -6 - f * 6, 0, 0);
        g.fill();
        g.beginPath();
        g.ellipse(0, 1, 3.5, 4.5, 0, 0, TAU);
        g.fill();
      } else {
        // kabo aukštyn kojomis, susisupęs į sparnus
        g.beginPath();
        g.ellipse(0, 0, 4.5, 7, 0, 0, TAU);
        g.fill();
        g.fillRect(-1.5, -10, 1, 4);
        g.fillRect(0.5, -10, 1, 4);
      }
      g.restore();
    },

    drawOver(g, v, t) {
      if (!G.world.inCave(G.player.x)) return;
      for (const b of this.bats) {
        if (b.x < v.x0 - 20 || b.x > v.x1 + 20 || b.y < v.y0 - 20 || b.y > v.y1 + 20) continue;
        this.drawBat(g, b, t);
      }
      // nešamas žibintas
      const P = G.player;
      if (this.lit && P.hidden <= 0) {
        const l = P.lantern();
        const flame = this.burn < 5 ? 0.5 + 0.5 * Math.abs(Math.sin(this.burn * 9)) : 1;
        this.drawLantern(g, l.x + P.face * 2, l.y + 8, t, flame);
      }
    },

    // Raudonos akys matosi ir tamsoje.
    drawAfterDark(g, v, t) {
      if (!G.world.inCave(G.player.x)) return;
      for (const b of this.bats) {
        if (b.x < v.x0 - 20 || b.x > v.x1 + 20 || b.y < v.y0 - 20 || b.y > v.y1 + 20) continue;
        const blink = Math.sin(t * 2 + b.ph * 3) > 0.96;
        if (blink) continue;
        g.fillStyle = b.state === 'attack' ? 'rgba(255,60,50,0.95)' : 'rgba(255,90,70,0.6)';
        const ey = b.state === 'roost' ? 2 : 0;
        g.fillRect(b.x - 2.6, b.y + ey - 1, 1.8, 1.8);
        g.fillRect(b.x + 0.8, b.y + ey - 1, 1.8, 1.8);
      }
    },

    status(add) {
      if (this.lit) add(`🏮 Žibintas ${Math.ceil(this.burn)} s`, this.burn < 8 ? 'bad' : 'ok');
    },

    minimap(m, k) {
      if (!G.world.inCave(G.player.x)) return;
      m.fillStyle = '#ffd76a';
      m.fillRect(STAND.x * k - 1.5, STAND.y * k - 1.5, 3, 3);
      m.fillStyle = 'rgba(220,60,60,0.85)';
      for (const [x, y] of COLONIES) m.fillRect(x * k - 1.5, y * k - 1.5, 3, 3);
    }
  };

  G.registerDisruption(d);
})(window.G);
