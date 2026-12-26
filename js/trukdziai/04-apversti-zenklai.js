'use strict';
// Grinčo išdaiga Nr. 4 (gruodžio 5 d.): Apversti ženklai.
// Sąlyga: „Grinčas apsuko kelio rodykles į priešingą pusę. Veikėjui palietus
// apverstą ženklą, valdymas kelioms sekundėms susikeičia: kairė tampa dešine,
// o dešinė – kaire.“
//
// Takų sankryžose stovi rodyklės, kurias Grinčas apsuko – jos rodo priešingai, nei
// reikia. Palietus tokią rodyklę, ji apsisuka, o elfo valdymas 5 sekundėms
// susikeičia: kairė tampa dešine, dešinė – kaire (ir klaviatūra, ir pirštu).
(function (G) {
  const TAU = G.TAU;
  const FLIP = 5; // kiek sekundžių valdymas sukeistas
  const TOUCH = 26;

  // [x, y, užrašas, tikroji kryptis (kur iš tikrųjų yra vieta)]
  const SIGNS = [
    [1150, 900, 'Kaimelis', [1200, 1450]],
    [600, 1300, 'Kaimelis', [1200, 1450]],
    [1470, 1250, 'Ežeras', [1880, 1050]],
    [262, 905, 'Ledo uolos', [600, 300]],
    [1062, 1580, 'Eglė', [1200, 1395]]
  ];

  const d = {
    nr: 4,
    title: 'Apversti ženklai',
    about: 'Grinčas apsuko kelio rodykles. Palietus apverstą rodyklę, valdymas 5 sekundėms susikeičia: kairė tampa dešine, o dešinė – kaire.',
    practice: { x: 1150, y: 990 },
    signs: [],
    flip: 0,

    setup(world) {
      this.signs = SIGNS.map(([x, y, label, [tx, ty]]) => {
        world.clearAround(x, y, 26);
        world.circles.push({ x, y, r: 7 });
        // Grinčas rodyklę pasuko priešinga kryptimi
        const real = Math.atan2(ty - y, tx - x);
        return { x, y, label, ang: real + Math.PI, spin: 0, cool: 0 };
      });
    },

    reset() {
      this.flip = 0;
      for (const s of this.signs) {
        s.spin = 0;
        s.cool = 0;
      }
    },

    // Sukeistas valdymas: kairė ↔ dešinė.
    axis(a) {
      return this.flip > 0 ? { x: -a.x, y: a.y } : a;
    },

    update(dt) {
      const P = G.player;
      if (this.flip > 0) {
        this.flip -= dt;
        if (this.flip <= 0) {
          G.toast('Valdymas vėl teisingas.', 'gold');
          G.audio.play('swap', 1);
        }
      }
      for (const s of this.signs) {
        if (s.spin > 0) s.spin = Math.max(0, s.spin - dt);
        if (s.cool > 0) s.cool -= dt;
        if (P.hidden > 0 || s.cool > 0 || this.flip > 0) continue;
        if (G.dist(P.x, P.y, s.x, s.y) < TOUCH) {
          this.flip = FLIP;
          s.spin = 0.8;
          s.cool = FLIP + 4;
          G.audio.play('swap', 0);
          G.fx.burst(s.x, s.y - 40, 'rgba(140,230,100,0.9)', 12, 80, 0.6);
          G.toast('Apverstas ženklas! Kairė ir dešinė susikeitė.', 'grinch');
        }
      }
    },

    sprites(list, v) {
      for (const s of this.signs) {
        if (s.x < v.x0 - 60 || s.x > v.x1 + 60 || s.y < v.y0 - 20 || s.y - 80 > v.y1) continue;
        list.push({ y: s.y, draw: (g, t) => this.drawSign(g, s, t) });
      }
    },

    drawSign(g, s, t) {
      G.draw.shadow(g, s.x + 3, s.y + 2, 13, 4);
      g.fillStyle = '#6b4426';
      g.fillRect(s.x - 2.5, s.y - 46, 5, 48);
      // rodyklė sukasi, kai ją paliečia
      const turn = s.spin > 0 ? (1 - s.spin / 0.8) * Math.PI * 2 : 0;
      const dir = Math.cos(s.ang) >= 0 ? 1 : -1; // vaizdas iš šono: rodyklė į kairę ar dešinę
      const tilt = Math.sin(s.ang) * 0.35;
      g.save();
      g.translate(s.x, s.y - 40);
      g.scale(Math.cos(turn), 1);
      g.rotate(tilt * dir);
      g.scale(dir, 1);
      // lenta-rodyklė
      g.fillStyle = '#b07d43';
      g.strokeStyle = '#5a3518';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-26, -9);
      g.lineTo(16, -9);
      g.lineTo(28, 0);
      g.lineTo(16, 9);
      g.lineTo(-26, 9);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = '#f4f8ff';
      g.fillRect(-26, -12, 42, 4);
      g.restore();
      // užrašas (visada skaitomas)
      g.fillStyle = '#3a2414';
      g.font = '800 9px Nunito, sans-serif';
      g.textAlign = 'center';
      g.fillText(s.label, s.x + (s.spin > 0 ? 0 : dir * 1), s.y - 37);
      // Grinčo žalias įbrėžimas – ženklas apverstas
      g.strokeStyle = 'rgba(90,180,60,0.9)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(s.x, s.y - 22, 5, 0.3, Math.PI * 1.6);
      g.stroke();
      g.beginPath();
      g.moveTo(s.x - 5, s.y - 27);
      g.lineTo(s.x - 1, s.y - 24);
      g.stroke();
    },

    status(add) {
      if (this.flip > 0) add(`⇄ Kairė ↔ dešinė ${Math.ceil(this.flip)} s`, 'grinch');
    },

    minimap(m, k) {
      m.fillStyle = '#b07d43';
      for (const s of this.signs) m.fillRect(s.x * k - 1, s.y * k - 1, 2.5, 2.5);
    }
  };

  G.registerDisruption(d);
})(window.G);
