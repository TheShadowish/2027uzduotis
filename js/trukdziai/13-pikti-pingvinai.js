'use strict';
// Grinčo išdaiga Nr. 13 (gruodžio 14 d.): Pikti pingvinai.
// Sąlyga: „Kalėdų Senelis per Kalėdas pamiršo pingvinus. Pingvinai puola veikėją,
// kol šis neatiduoda jiems dovanos – dalies surinktų taškų.“
//
// Prie ežero vakarinio kranto, ten, kur prasideda kelias per ledą, gyvena pingvinų
// kolonija. Užpykę, kad Kalėdų Senelis juos pamiršo, pingvinai puola kiekvieną
// praeivį: kapoja snapais, atstumia ir nugvelbia po 5 taškus. Juos nuramina tik
// dovana – ketvirtadalis surinktų taškų (bent 20). Gavę dovaną, pingvinai užsideda
// raudonas kepurėles ir daugiau nepuola.
(function (G) {
  const TAU = G.TAU;
  const HOME = { x: 1500, y: 1172 };
  const AGGRO = 210, LEASH = 300, SPEED = 118, MIN_GIFT = 20, STEAL = 5;

  const d = {
    nr: 13,
    title: 'Pikti pingvinai',
    about: 'Prie ežero gyvena Kalėdų Senelio pamiršti pingvinai: jie puola elfą, atstumia ir nugvelbia taškų, kol šis neatiduoda dovanos – ketvirtadalio surinktų taškų.',
    practice: { x: 1440, y: 1330 },
    home: HOME,
    pens: [],
    gifted: false,
    pecks: 0,
    nagT: 0,

    setup(world) {
      world.clearAround(HOME.x, HOME.y, 90);
      world.addSign(1592, 1262, 'Pingvinų kolonija', 'Kalėdų Senelis per Kalėdas pamiršo pingvinus, ir jie labai supyko! Puola kiekvieną praeivį... Gal juos nuramintų dovana?');
    },

    reset(game) {
      const R = G.rng(1314);
      this.gifted = !!game.practice && game.practiceNr !== 13;
      this.pecks = 0;
      this.nagT = 0;
      this.pens = [];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU, r = 30 + R() * 50;
        const x = HOME.x + Math.cos(a) * r, y = HOME.y + Math.sin(a) * r * 0.6;
        this.pens.push({ x, y, r: 10, vx: 0, vy: 0, tx: x, ty: y, wait: R() * 2, face: 1, walk: 0, cool: 0, ph: R() * TAU, hop: 0 });
      }
    },

    giftSize() {
      return Math.max(MIN_GIFT, Math.round((G.score.value * 0.25) / 5) * 5);
    },

    give() {
      const n = this.giftSize();
      if (G.score.value < n) {
        G.toast(`Pingvinai nori bent ${MIN_GIFT} taškų dovanos – surink saldainių lazdelių!`, 'bad');
        G.audio.play('locked');
        return;
      }
      G.score.spend(n);
      this.gifted = true;
      G.audio.play('allShards');
      G.fx.burst(HOME.x, HOME.y - 20, '#ff6a8a', 26, 120, 1);
      G.fx.burst(HOME.x, HOME.y - 20, '#ffd76a', 20, 100, 1);
      G.score.floats.push({ x: G.player.x, y: G.player.y - 40, t: 0, text: '−' + n });
      G.toast(`Pingvinai gavo dovaną (${n} tšk.) ir daugiau nebepyksta!`, 'gold');
    },

    pickTarget(p) {
      for (let k = 0; k < 6; k++) {
        const a = Math.random() * TAU, r = Math.random() * 110;
        const x = HOME.x + Math.cos(a) * r, y = HOME.y + Math.sin(a) * r * 0.7;
        if (!G.inEllipse(x, y, G.world.lake, -10)) { p.tx = x; p.ty = y; return; }
      }
      p.tx = HOME.x;
      p.ty = HOME.y;
    },

    update(dt) {
      const P = G.player;
      if (this.nagT > 0) this.nagT -= dt;
      const dHome = G.dist(P.x, P.y, HOME.x, HOME.y);
      const angry = !this.gifted && P.hidden <= 0 && !G.world.inCave(P.x);
      if (angry && dHome < LEASH - 40) {
        const n = this.giftSize();
        G.act.offer(`Dovanoti pingvinams ${n} tšk.`, () => this.give(), 3);
        if (dHome < AGGRO) G.once('penguins', () => G.toast('Pikti pingvinai! Jie puls, kol negaus dovanos (E / mygtukas).', 'grinch'));
      }
      for (const p of this.pens) {
        if (p.cool > 0) p.cool -= dt;
        let tx, ty, spd = SPEED;
        const chase = angry && dHome < AGGRO + 40 && G.dist(p.x, p.y, HOME.x, HOME.y) < LEASH && p.cool <= 0;
        if (chase) {
          tx = P.x;
          ty = P.y;
        } else {
          p.wait -= dt;
          if (p.wait <= 0 && G.dist(p.x, p.y, p.tx, p.ty) < 6) {
            this.pickTarget(p);
            p.wait = 1 + Math.random() * 2.5;
          }
          tx = p.tx;
          ty = p.ty;
          spd = this.gifted ? 50 : 70;
          if (G.dist(p.x, p.y, HOME.x, HOME.y) > LEASH) { tx = HOME.x; ty = HOME.y; spd = SPEED; }
        }
        const dx = tx - p.x, dy = ty - p.y, l = Math.hypot(dx, dy);
        const k = 1 - Math.exp(-dt * 8);
        const want = l > 4 ? spd : 0;
        p.vx += ((l ? dx / l : 0) * want - p.vx) * k;
        p.vy += ((l ? dy / l : 0) * want - p.vy) * k;
        const ox = p.x, oy = p.y;
        G.world.move(p, p.vx * dt, p.vy * dt);
        const moved = Math.hypot(p.x - ox, p.y - oy);
        if (moved > 0.2) {
          p.walk += dt;
          if (Math.abs(p.vx) > 5) p.face = p.vx > 0 ? 1 : -1;
        }
        if (this.gifted) p.hop = Math.max(0, Math.sin(G.game.t * 6 + p.ph)) * 6;

        // kapoja snapu
        if (chase && G.dist(p.x, p.y, P.x, P.y) < 22 && P.vulnerable()) {
          const ax = P.x - p.x, ay = P.y - p.y, al = Math.hypot(ax, ay) || 1;
          P.hit({ stun: 0.4, kx: (ax / al) * 300, ky: (ay / al) * 300 });
          p.cool = 1.2;
          this.pecks++;
          G.audio.play('peck');
          const took = G.score.spend(STEAL);
          if (took) G.score.floats.push({ x: P.x, y: P.y - 40, t: 0, text: '−' + took });
        }
      }
      // pingvinai nesusispaudžia į vieną krūvą
      for (let i = 0; i < this.pens.length; i++) {
        for (let j = i + 1; j < this.pens.length; j++) {
          const a = this.pens[i], b = this.pens[j];
          const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy);
          if (dd > 0 && dd < 20) {
            const push = (20 - dd) / 2;
            a.x -= (dx / dd) * push; a.y -= (dy / dd) * push;
            b.x += (dx / dd) * push; b.y += (dy / dd) * push;
          }
        }
      }
    },

    sprites(list, v) {
      for (const p of this.pens) {
        if (p.x < v.x0 - 30 || p.x > v.x1 + 30 || p.y < v.y0 - 10 || p.y - 40 > v.y1) continue;
        list.push({ y: p.y, draw: (g, t) => this.drawPenguin(g, p, t) });
      }
      if (this.gifted && G.dist(HOME.x, HOME.y, (v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2) < 900) {
        list.push({ y: HOME.y, draw: (g) => this.drawGift(g) });
      }
    },

    drawGift(g) {
      const x = HOME.x, y = HOME.y;
      G.draw.shadow(g, x + 2, y + 1, 14, 4);
      g.fillStyle = '#d8352b';
      g.fillRect(x - 11, y - 18, 22, 18);
      g.fillStyle = '#ffd76a';
      g.fillRect(x - 2, y - 18, 4, 18);
      g.fillRect(x - 11, y - 11, 22, 4);
      g.strokeStyle = '#ffd76a';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x - 4, y - 21, 4, 3, -0.5, 0, TAU);
      g.ellipse(x + 4, y - 21, 4, 3, 0.5, 0, TAU);
      g.stroke();
    },

    drawPenguin(g, p, t) {
      const angry = !this.gifted;
      const step = Math.sin(p.walk * 14);
      g.save();
      g.translate(p.x, p.y);
      G.draw.shadow(g, 0, 1, 10, 3.5);
      g.translate(0, -p.hop);
      g.rotate(step * 0.12);
      g.scale(p.face, 1);
      // kojos
      g.fillStyle = '#ff9a2a';
      g.beginPath();
      g.ellipse(-4, 0, 4, 2, 0, 0, TAU);
      g.ellipse(4, 0, 4, 2, 0, 0, TAU);
      g.fill();
      // kūnas
      g.fillStyle = '#1d2230';
      g.beginPath();
      g.ellipse(0, -13, 10, 14, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#f4f8ff';
      g.beginPath();
      g.ellipse(2, -11, 6.5, 10, 0, 0, TAU);
      g.fill();
      // sparneliai
      g.fillStyle = '#1d2230';
      const flap = angry ? Math.sin(t * 18 + p.ph) * 0.4 : Math.sin(t * 6 + p.ph) * 0.6;
      g.save();
      g.translate(-8, -16);
      g.rotate(0.3 + flap);
      g.beginPath();
      g.ellipse(0, 6, 3, 8, 0, 0, TAU);
      g.fill();
      g.restore();
      // akys ir snapas
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(4, -21, 2.4, 0, TAU);
      g.fill();
      g.fillStyle = '#111';
      g.beginPath();
      g.arc(4.8, -21, 1.2, 0, TAU);
      g.fill();
      if (angry) {
        g.strokeStyle = '#111';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(1, -25.5);
        g.lineTo(7, -23);
        g.stroke();
      }
      g.fillStyle = '#ff9a2a';
      g.beginPath();
      g.moveTo(8, -19.5);
      g.lineTo(14, -18);
      g.lineTo(8, -16.5);
      g.closePath();
      g.fill();
      // laimingi – su Kalėdų kepurėlėmis
      if (!angry) {
        g.fillStyle = '#d8352b';
        g.beginPath();
        g.moveTo(-7, -26);
        g.lineTo(7, -26);
        g.quadraticCurveTo(0, -36, -9, -37);
        g.closePath();
        g.fill();
        g.fillStyle = '#f4f8ff';
        g.fillRect(-7.5, -27.5, 15, 3);
        g.beginPath();
        g.arc(-9, -37, 2.4, 0, TAU);
        g.fill();
      }
      g.restore();
      if (angry && G.dist(G.player.x, G.player.y, HOME.x, HOME.y) < AGGRO + 40 && p.cool <= 0) {
        g.fillStyle = '#ff5a4f';
        g.font = '900 13px Nunito, sans-serif';
        g.textAlign = 'center';
        g.fillText('!', p.x, p.y - 34 - p.hop);
      }
      if (!angry && Math.sin(t * 2 + p.ph) > 0.97) {
        g.fillStyle = '#ff6a8a';
        g.font = '900 12px Nunito, sans-serif';
        g.textAlign = 'center';
        g.fillText('♥', p.x, p.y - 44);
      }
    },

    status(add) {
      if (!this.gifted && G.dist(G.player.x, G.player.y, HOME.x, HOME.y) < LEASH) add(`🐧 Pingvinai nori dovanos: ${this.giftSize()} tšk.`, 'bad');
    },

    minimap(m, k) {
      m.fillStyle = this.gifted ? '#ffffff' : '#1d2230';
      m.beginPath();
      m.arc(HOME.x * k, HOME.y * k, 2.6, 0, TAU);
      m.fill();
    }
  };

  G.registerDisruption(d);
})(window.G);
