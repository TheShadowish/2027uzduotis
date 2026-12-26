'use strict';
// Grinčo išdaiga Nr. 16 (gruodžio 17 d.): Sugadintos dovanos.
// Sąlyga: „Veikėjas turi nunešti dovaną iki lygio pabaigos. Kas kelias sekundes
// dovana sunkėja, todėl veikėjas juda vis sunkiau.“
//
// Grinčas pagrobė Kalėdų Senelio dovaną didžiajai eglei, apšlakstė ją žaliais kerais
// ir numetė Ledo uolų kanjono gale. Be jos žvaigždės sudėti negalima: dovaną reikia
// nunešti iki eglės aikštėje (lygio pabaigos). Nešama dovana kas 3 sekundes sunkėja
// (+1 kg), ir elfas juda vis lėčiau. Smūgis išmuša dovaną iš rankų, o perkeltas
// elfas (rūkas, ledas, sargas) jos su savimi nepasiima. Padėta dovana nebesunkėja,
// bet ir nelengvėja.
(function (G) {
  const TAU = G.TAU;
  const SPOT = { x: 240, y: 340 };
  const EVERY = 3, PER_KG = 0.065, MIN_SPEED = 0.4;

  const d = {
    nr: 16,
    title: 'Sugadintos dovanos',
    about: 'Grinčas užkerėjo Kalėdų Senelio dovaną ir numetė ją Ledo uolose. Ją reikia nunešti iki eglės, bet nešama dovana kas 3 s sunkėja – elfas juda vis lėčiau.',
    practice: { x: 300, y: 330 },
    gift: null,
    carrying: false,
    delivered: false,
    kg: 1,
    acc: 0,
    wasStun: false,
    last: { x: 0, y: 0 },

    setup(world) {
      world.clearAround(SPOT.x, SPOT.y, 40);
    },

    reset(game) {
      this.delivered = !!game.practice && game.practiceNr !== 16;
      this.carrying = false;
      this.kg = 1;
      this.acc = 0;
      this.wasStun = false;
      const tr = G.world.tree;
      this.gift = this.delivered ? { x: tr.x + 46, y: tr.y + 34 } : { x: SPOT.x, y: SPOT.y };
    },

    get speedMul() {
      return Math.max(MIN_SPEED, 1 - (this.kg - 1) * PER_KG);
    },

    pick() {
      this.carrying = true;
      G.audio.play('lift');
      G.once('gift-pick', () => G.toast('Nešk dovaną prie didžiosios eglės! Ji užkerėta – kas kelias sekundes sunkėja.', 'grinch'));
    },

    drop(x, y, why) {
      this.carrying = false;
      this.gift = { x, y };
      G.audio.play('thud');
      G.fx.puff(x, y, 'rgba(240,246,255,0.95)', 8);
      if (why) G.toast(why, 'bad');
    },

    deliver() {
      const tr = G.world.tree;
      this.carrying = false;
      this.delivered = true;
      this.gift = { x: tr.x + 46, y: tr.y + 34 };
      G.audio.play('allShards');
      G.fx.burst(this.gift.x, this.gift.y - 20, '#ffd76a', 30, 140, 1);
      G.score.add(50, this.gift.x, this.gift.y - 50);
      G.toast(`Dovana po egle! Ji svėrė net ${this.kg} kg.`, 'gold');
    },

    update(dt) {
      const P = G.player;
      P.carry = this.carrying && !this.delivered; // elfas laiko dovaną iškėlęs abiem rankom
      if (this.delivered) return;
      if (this.carrying) {
        // perkeltas elfas dovanos nepasiima
        if (P.hidden > 0) {
          this.drop(this.last.x, this.last.y, 'Dovana liko gulėti ten, kur buvai.');
          return;
        }
        this.last.x = P.x;
        this.last.y = P.y;
        // smūgis išmuša dovaną iš rankų
        const stun = P.stun > 0;
        if (stun && !this.wasStun) {
          this.wasStun = true;
          this.drop(P.x + 18 * P.face, P.y + 6, 'Dovana iškrito iš rankų!');
          return;
        }
        this.wasStun = stun;
        this.acc += dt;
        if (this.acc >= EVERY) {
          this.acc -= EVERY;
          this.kg++;
          G.audio.play('heavy');
          if (this.kg === 4) G.toast('Dovana vis sunkėja...', 'grinch');
        }
        if (G.dist(P.x, P.y, G.world.tree.x, G.world.tree.y) < 118) this.deliver();
        else G.act.offer('Padėti dovaną', () => this.drop(P.x + 16 * P.face, P.y + 4), -1);
      } else {
        this.wasStun = P.stun > 0;
        if (P.hidden <= 0 && G.dist(P.x, P.y, this.gift.x, this.gift.y) < 42) G.act.offer('Pakelti dovaną', () => this.pick(), 1);
      }
    },

    speedFactor() {
      return this.carrying ? this.speedMul : 1;
    },

    winBlock() {
      return this.delivered ? null : 'Po egle trūksta Kalėdų Senelio dovanos! Grinčas ją numetė Ledo uolų kanjono gale.';
    },

    drawGift(g, x, y, k, t) {
      const s = 20 * k;
      g.save();
      g.translate(x, y);
      g.fillStyle = '#b32f2a';
      g.fillRect(-s / 2, -s, s, s);
      g.fillStyle = '#8f2420';
      g.fillRect(s * 0.2, -s, s * 0.3, s);
      g.fillStyle = '#ffd76a';
      g.fillRect(-s * 0.08, -s, s * 0.16, s);
      g.fillRect(-s / 2, -s * 0.58, s, s * 0.16);
      // atsirišęs kaspinas
      g.strokeStyle = '#ffd76a';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(-s * 0.18, -s - 3, s * 0.2, s * 0.12, -0.6, 0, TAU);
      g.moveTo(0, -s);
      g.quadraticCurveTo(s * 0.3, -s - 8, s * 0.5, -s - 2 + Math.sin(t * 3) * 2);
      g.stroke();
      // žalios Grinčo kerų dėmės
      g.fillStyle = 'rgba(110,210,80,0.85)';
      g.beginPath();
      g.arc(-s * 0.3, -s * 0.3, s * 0.12, 0, TAU);
      g.arc(s * 0.32, -s * 0.78, s * 0.09, 0, TAU);
      g.arc(s * 0.15, -s * 0.15, s * 0.07, 0, TAU);
      g.fill();
      g.restore();
    },

    sprites(list, v) {
      if (this.carrying || !this.gift) return;
      const gf = this.gift;
      if (gf.x < v.x0 - 30 || gf.x > v.x1 + 30 || gf.y < v.y0 - 10 || gf.y - 40 > v.y1) return;
      list.push({ y: gf.y, draw: (g, t) => {
        G.draw.shadow(g, gf.x + 2, gf.y + 1, 14, 4);
        this.drawGift(g, gf.x, gf.y + 1, 1 + Math.min(0.5, (this.kg - 1) * 0.04), t);
        if (!this.delivered) {
          // žalsvas kerų švytėjimas
          g.fillStyle = `rgba(140,230,100,${0.35 + 0.25 * Math.sin(t * 3)})`;
          g.fillRect(gf.x - 1, gf.y - 34 - Math.sin(t * 2) * 3, 2, 2);
          g.fillRect(gf.x + 8, gf.y - 28 - Math.cos(t * 2) * 3, 2, 2);
        }
      } });
    },

    drawOver(g, v, t) {
      if (!this.carrying) return;
      const P = G.player;
      if (P.hidden > 0) return;
      const k = 1 + Math.min(0.6, (this.kg - 1) * 0.05);
      const sag = Math.min(8, this.kg - 1) * 0.8;
      const bob = P.moving ? Math.abs(Math.sin(P.walk)) * 2.4 : 0;
      this.drawGift(g, P.x, P.y - 42 + sag - bob - (P.z || 0), k, t);
      if (this.kg >= 4) {
        g.fillStyle = 'rgba(140,200,255,0.9)';
        const ph = (t * 1.5) % 1;
        g.beginPath();
        g.ellipse(P.x - 9 * P.face, P.y - 30 + ph * 10 - (P.z || 0), 1.6, 2.4, 0, 0, TAU);
        g.fill();
      }
    },

    lights(add) {
      if (!this.delivered && !this.carrying && this.gift) add(this.gift.x, this.gift.y - 14, 60, 0.6);
    },

    goals(add) {
      add(this.delivered ? 'Dovana po didžiąja egle' : 'Nunešk dovaną po didžiąja egle', this.delivered);
    },

    status(add) {
      if (this.carrying) {
        const pct = Math.round(this.speedMul * 100);
        add(`🎁 Dovana ${this.kg} kg · greitis ${pct}%`, this.kg >= 6 ? 'bad' : 'grinch');
      }
    },

    minimap(m, k, t) {
      if (this.delivered || this.carrying || !this.gift) return;
      m.fillStyle = Math.sin(t * 5) > 0 ? '#d8352b' : '#ffd76a';
      m.fillRect(this.gift.x * k - 2, this.gift.y * k - 2, 4, 4);
    }
  };

  G.registerDisruption(d);
})(window.G);
