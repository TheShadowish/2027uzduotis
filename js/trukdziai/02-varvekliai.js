'use strict';
// Grinčo išdaiga Nr. 2 (gruodžio 3 d.): Varvekliai.
// Sąlyga: „Grinčas apkalė uolas aštriais varvekliais. Veikėjui priartėjus,
// varveklis sudreba ir po sekundės nukrenta.“
// Pataikęs varveklis apsvaigina elfą ir atima 5 minutes. Po kurio laiko varveklis vėl priauga.
(function (G) {
  const TAU = G.TAU;
  const HANG_Y = 160; // viršutinės uolos apatinis kraštas
  const SHAKE = 1.0, FALL = 0.25, REGROW = 6; // dreba 1 s, tada krenta

  const d = {
    nr: 2,
    title: 'Varvekliai',
    about: 'Ledo uolose kabo varvekliai. Elfui priartėjus varveklis sudreba ir po sekundės nukrenta – pataikęs apsvaigina ir atima 5 minutes.',
    practice: { x: 1000, y: 480 },
    icicles: [],

    setup(world) {
      const R = G.rng(203);
      this.icicles = [];
      for (let x = 100; x <= 1070; x += 68) {
        this.icicles.push({
          x: x + (R() - 0.5) * 16,
          len: 26 + R() * 18,
          gy: HANG_Y + 32 + R() * 22,
          state: 'idle', t: 0, grow: 1
        });
      }
      world.clearAround(1060, 395, 24);
      world.addSign(1060, 395, 'Varvekliai', 'Grinčas apkalė uolas varvekliais. Sudrebėjęs varveklis po sekundės nukrenta – nestovėk po juo!');
    },

    reset() {
      for (const i of this.icicles) { i.state = 'idle'; i.t = 0; i.grow = 1; }
    },

    update(dt, game) {
      const P = G.player;
      for (const i of this.icicles) {
        i.t += dt;
        if (i.state === 'idle') {
          if (P.hidden <= 0 && Math.abs(P.x - i.x) < 42 && P.y > HANG_Y && P.y < HANG_Y + 120) {
            i.state = 'shake';
            i.t = 0;
            G.audio.play('crack');
            G.once('icicle', () => G.toast('Varveklis sudrebėjo – bėk!', 'grinch'));
          }
        } else if (i.state === 'shake') {
          if (Math.random() < dt * 12) G.fx.puff(i.x, HANG_Y + 4, 'rgba(235,245,255,0.9)', 1);
          if (i.t >= SHAKE) { i.state = 'fall'; i.t = 0; }
        } else if (i.state === 'fall') {
          if (i.t >= FALL) {
            i.state = 'broken';
            i.t = 0;
            G.audio.play('shatter');
            G.fx.burst(i.x, i.gy - 4, '#dff1ff', 18, 110, 0.6);
            if (G.dist(P.x, P.y, i.x, i.gy) < 30 && P.vulnerable()) {
              P.hit({ stun: 0.9, kx: (P.x - i.x) * 4, ky: 260 });
              G.audio.play('hit');
              G.addMinutes(5, 'Varveklis pataikė!');
            }
          }
        } else if (i.state === 'broken') {
          if (i.t >= 0.4) { i.state = 'regrow'; i.t = 0; i.grow = 0; }
        } else if (i.state === 'regrow') {
          i.grow = Math.min(1, i.t / REGROW);
          if (i.t >= REGROW) { i.state = 'idle'; i.t = 0; i.grow = 1; }
        }
      }
    },

    drawIcicle(g, x, top, len, alpha = 1) {
      g.globalAlpha = alpha;
      const gr = g.createLinearGradient(x, top, x, top + len);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(1, '#9fd2f5');
      g.fillStyle = gr;
      g.strokeStyle = 'rgba(90,140,200,0.6)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x - 6, top);
      g.lineTo(x + 6, top);
      g.lineTo(x + 1, top + len);
      g.lineTo(x - 1, top + len);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.fillRect(x - 3, top + 2, 2, len * 0.5);
      g.globalAlpha = 1;
    },

    sprites(list, v) {
      for (const i of this.icicles) {
        if (i.x < v.x0 - 30 || i.x > v.x1 + 30 || HANG_Y < v.y0 - 60 || HANG_Y > v.y1 + 60) continue;
        if (i.state === 'fall') {
          const k = i.t / FALL;
          const top = G.lerp(HANG_Y - 4, i.gy - i.len, k * k);
          list.push({ y: i.gy, draw: (g) => this.drawIcicle(g, i.x, top, i.len) });
        } else if (i.state !== 'broken') {
          const shake = i.state === 'shake' ? Math.sin(i.t * 70) * 1.8 : 0;
          list.push({ y: HANG_Y + 0.5, draw: (g) => this.drawIcicle(g, i.x + shake, HANG_Y - 4, i.len * (i.state === 'regrow' ? i.grow : 1), i.state === 'regrow' ? 0.85 : 1) });
        }
      }
    },

    // Šešėlis ant žemės įspėja, kur nukris varveklis.
    drawGround(g) {
      for (const i of this.icicles) {
        if (i.state !== 'shake' && i.state !== 'fall') continue;
        const k = i.state === 'shake' ? i.t / SHAKE : 1;
        g.fillStyle = `rgba(40,70,140,${0.15 + 0.3 * k})`;
        g.beginPath();
        g.ellipse(i.x, i.gy, 8 + 14 * k, 4 + 5 * k, 0, 0, TAU);
        g.fill();
      }
    }
  };

  G.registerDisruption(d);
})(window.G);
