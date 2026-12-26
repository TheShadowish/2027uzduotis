'use strict';
// Grinčo išdaiga Nr. 12 (gruodžio 13 d.): Sniego seniai sargai.
// Sąlyga: „Sargas su mįsle. Sniego senis užtveria kelią ir užduoda klausimą apie
// Kalėdas. Teisingai atsakius jis pasitraukia, o neteisingai atsakius veikėjas
// grąžinamas atgal į žaidimo pradžią.“
//
// Grinčas pastatė du sniego senius sargus: vieną Ledo uolų kanjono angoje (tarp
// sniego sienų), kitą siaurame Grinčo olos urve. Priėjus sargas užduoda klausimą
// apie Kalėdų tradicijas ir siūlo tris atsakymus. Teisingai atsakius jis pasitraukia
// į šalį, o suklydus elfas grąžinamas į žaidimo pradžią – kitą kartą sargas paklaus
// ko nors kito.
(function (G) {
  const TAU = G.TAU;

  // [klausimas, teisingas atsakymas, neteisingas, neteisingas]
  const QUESTIONS = [
    ['Kurį vakarą lietuviai susėda prie Kūčių stalo?', 'Gruodžio 24-osios', 'Gruodžio 25-osios', 'Sausio 6-osios'],
    ['Kiek patiekalų pagal tradiciją būna ant Kūčių stalo?', 'Dvylika', 'Septyni', 'Dvidešimt keturi'],
    ['Kas pagal tradiciją pakišama po Kūčių staltiese?', 'Šienas', 'Eglės šakelės', 'Monetos'],
    ['Kuo užpilami Kūčių kūčiukai (šližikai)?', 'Aguonų pienu', 'Spanguolių kisieliumi', 'Grietine'],
    ['Ką Kūčių vakarą traukia iš po staltiesės, norėdami sužinoti ateitį?', 'Šiaudą', 'Žvakę', 'Riešutą'],
    ['Kas, anot senų tikėjimų, Kūčių naktį prabyla žmonių balsu?', 'Gyvuliai', 'Medžiai', 'Žvaigždės'],
    ['Kiek išminčių (karalių) atkeliavo pas Kūdikėlį Jėzų?', 'Trys', 'Du', 'Dvylika'],
    ['Kuri žvaigždė, anot Biblijos, nuvedė išminčius į Betliejų?', 'Kelrodė (Betliejaus) žvaigždė', 'Šiaurinė žvaigždė', 'Vakarinė žvaigždė'],
    ['Kaip vadinamas Kalėdų laukimo laikotarpis?', 'Adventas', 'Gavėnia', 'Užgavėnės'],
    ['Kurią dieną švenčiami Trys Karaliai?', 'Sausio 6-ąją', 'Sausio 1-ąją', 'Gruodžio 31-ąją'],
    ['Kas traukia Kalėdų Senelio roges?', 'Šiaurės elniai', 'Arkliai', 'Pingvinai'],
    ['Kokį medį per Kalėdas puošiame žaisliukais?', 'Eglę', 'Ąžuolą', 'Beržą']
  ];

  // Sargų vietos: kanjono angoje ir olos urve.
  const GUARDS = [
    { x: 1030, y: 482, r: 28, to: { x: 1102, y: 530 }, name: 'Kanjono sargas' },
    { x: 2690, y: 700, r: 44, to: { x: 2768, y: 650 }, name: 'Olos sargas' }
  ];

  const d = {
    nr: 12,
    title: 'Sniego seniai sargai',
    about: 'Sniego seniai užtveria kelią į Ledo uolas ir olos urvą. Jie klausia apie Kalėdas: teisingai atsakius pasitraukia, suklydus – grįžti į pradžią.',
    practice: { x: 1030, y: 590 },
    questions: QUESTIONS,
    guards: [],
    current: null,
    cool: 0,

    setup(world) {
      // sniego sienos kanjono angoje abipus sargo
      for (const r of [{ x: 900, y: 462, w: 100, h: 36 }, { x: 1060, y: 462, w: 100, h: 36 }]) {
        const o = Object.assign({ kind: 'snowwall' }, r);
        world.rects.push(o);
        world.statics.push({ y: o.y + o.h, x: o.x + o.w / 2, kind: 'snowwall', ref: o, w: o.w + 10, h: o.h + 30, draw: (g) => this.drawWall(g, o) });
      }
      this.guards = GUARDS.map((s) => {
        const c = { x: s.x, y: s.y, r: s.r };
        world.circles.push(c);
        world.clearAround(s.x, s.y, 50);
        return Object.assign({}, s, { c, hx: s.x, hy: s.y, passed: false, slide: 0, asked: [] });
      });
    },

    reset(game) {
      this.current = null;
      this.cool = 0;
      // treniruojant kitas išdaigas sargai jau pasitraukę
      const away = !!game.practice && game.practiceNr !== 12;
      for (const s of this.guards) {
        s.passed = away;
        s.slide = away ? 1 : 0;
        s.asked = [];
        s.c.x = away ? s.to.x : s.hx;
        s.c.y = away ? s.to.y : s.hy;
      }
    },

    pickQuestion(s) {
      let pool = QUESTIONS.map((q, i) => i).filter((i) => !s.asked.includes(i));
      if (!pool.length) { s.asked = []; pool = QUESTIONS.map((q, i) => i); }
      const qi = pool[Math.floor(Math.random() * pool.length)];
      s.asked.push(qi);
      return qi;
    },

    ask(s) {
      const qi = this.pickQuestion(s);
      const [q, right, ...wrong] = QUESTIONS[qi];
      const opts = [right, ...wrong].map((t, i) => ({ t, ok: i === 0 }));
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      this.current = { s, qi, correct: opts.findIndex((o) => o.ok) };
      G.audio.play('chime', 0.15);
      G.dialog.open({
        title: s.name,
        text: `„Stok! Praeisi tik atsakęs į mano klausimą.“\n\n${q}`,
        art: (g, w, h) => this.drawArt(g, w, h),
        choices: opts.map((o) => ({ label: o.t, fn: () => this.answer(s, o.ok) }))
      });
    },

    answer(s, ok) {
      this.current = null;
      if (ok) {
        s.passed = true;
        G.audio.play('pickup');
        G.fx.burst(s.x, s.y - 50, '#ffd76a', 20, 100, 0.8);
        G.toast('Teisingai! Sniego senis pasitraukia iš kelio.', 'gold');
        G.emit('guard:passed', s);
      } else {
        this.cool = 2;
        G.audio.play('laugh');
        G.toast('Neteisingai! Sniego senis grąžina tave į pradžią.', 'bad');
        G.player.respawn(G.world.start.x, G.world.start.y, { kind: 'poof', delay: 0.8 });
      }
    },

    update(dt) {
      const P = G.player;
      if (this.cool > 0) this.cool -= dt;
      for (const s of this.guards) {
        if (s.passed && s.slide < 1) {
          s.slide = Math.min(1, s.slide + dt / 1.1);
          const k = s.slide * s.slide * (3 - 2 * s.slide);
          s.c.x = G.lerp(s.hx, s.to.x, k);
          s.c.y = G.lerp(s.hy, s.to.y, k);
        }
        if (s.passed || this.cool > 0 || P.hidden > 0) continue;
        if (G.dist(P.x, P.y, s.c.x, s.c.y) < s.r + 40) {
          this.ask(s);
          return;
        }
      }
    },

    sprites(list, v) {
      for (const s of this.guards) {
        const x = s.c.x, y = s.c.y;
        if (x < v.x0 - 80 || x > v.x1 + 80 || y < v.y0 - 20 || y - 140 > v.y1) continue;
        list.push({ y, draw: (g, t) => this.drawSnowman(g, x, y, s.r / 28, t, s) });
      }
    },

    drawWall(g, o) {
      G.draw.shadow(g, o.x + o.w / 2 + 4, o.y + o.h, o.w * 0.55, 8);
      g.fillStyle = '#dfe9f8';
      g.fillRect(o.x, o.y - 14, o.w, o.h + 14);
      g.strokeStyle = 'rgba(120,145,195,0.55)';
      g.lineWidth = 1.5;
      for (let row = 0; row < 3; row++) {
        const y = o.y - 14 + row * 16;
        g.strokeRect(o.x, y, o.w, 16);
        for (let x = o.x + (row % 2 ? 14 : 0); x < o.x + o.w; x += 28) {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x, y + 16);
          g.stroke();
        }
      }
      g.fillStyle = '#f6f9ff';
      g.fillRect(o.x - 2, o.y - 18, o.w + 4, 6);
    },

    drawSnowman(g, x, y, k, t, s) {
      g.save();
      g.translate(x, y);
      g.scale(k, k);
      G.draw.shadow(g, 4, 2, 30, 9);
      const sway = s && !s.passed ? Math.sin(t * 1.6 + x) * 0.03 : Math.sin(t * 8) * 0.06 * (s && s.slide < 1 ? 1 : 0);
      g.rotate(sway);
      const ball = (cy, r) => {
        g.fillStyle = '#f4f8ff';
        g.beginPath();
        g.arc(0, cy, r, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(150,175,220,0.45)';
        g.beginPath();
        g.arc(4, cy + 2, r * 0.9, -0.4, Math.PI * 0.9);
        g.fill();
      };
      ball(-24, 26);
      ball(-62, 19);
      ball(-92, 14);
      // šalikas (žalias – Grinčo sargas)
      g.fillStyle = '#3e9a3a';
      g.fillRect(-14, -80, 28, 7);
      g.fillRect(6, -78, 7, 18);
      // akys, nosis, šypsena
      g.fillStyle = '#1b1b22';
      g.beginPath();
      g.arc(-5, -96, 2.2, 0, TAU);
      g.arc(5, -96, 2.2, 0, TAU);
      g.fill();
      g.fillStyle = '#ff8a2a';
      g.beginPath();
      g.moveTo(0, -92);
      g.lineTo(13, -89);
      g.lineTo(0, -88);
      g.closePath();
      g.fill();
      g.fillStyle = '#1b1b22';
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.arc(i * 3.2, -84 + Math.abs(i) * -0.8, 1.2, 0, TAU);
        g.fill();
      }
      // sagos
      for (const by of [-68, -56, -36, -22]) {
        g.beginPath();
        g.arc(0, by, 2, 0, TAU);
        g.fill();
      }
      // rankos-šakos
      g.strokeStyle = '#5b3a24';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-17, -64);
      g.lineTo(-36, -78);
      g.moveTo(-30, -74);
      g.lineTo(-34, -84);
      g.moveTo(17, -64);
      g.lineTo(36, -74);
      g.moveTo(31, -71);
      g.lineTo(38, -64);
      g.stroke();
      // kibiras ant galvos
      g.fillStyle = '#5e6b85';
      g.beginPath();
      g.moveTo(-11, -104);
      g.lineTo(11, -104);
      g.lineTo(8, -120);
      g.lineTo(-8, -120);
      g.closePath();
      g.fill();
      g.fillStyle = '#76839e';
      g.fillRect(-12, -106, 24, 3);
      g.restore();
      // klaustukas virš galvos, kol sargas laukia
      if (s && !s.passed) {
        g.fillStyle = `rgba(255,215,106,${0.6 + 0.4 * Math.sin(t * 4)})`;
        g.font = '900 20px Nunito, sans-serif';
        g.textAlign = 'center';
        g.fillText('?', x, y - 130 * k - 4);
      }
    },

    drawArt(g, w, h) {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#13244a');
      bg.addColorStop(1, '#3b5a8f');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#eaf1fb';
      g.beginPath();
      g.ellipse(w / 2, h + 20, w * 0.7, 60, 0, 0, TAU);
      g.fill();
      const R = G.rng(12);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 40; i++) {
        g.beginPath();
        g.arc(R() * w, R() * h * 0.8, 1 + R() * 1.5, 0, TAU);
        g.fill();
      }
      this.drawSnowman(g, w / 2, h - 18, 1.35, 0, null);
      g.fillStyle = '#ffd76a';
      g.font = '900 46px Nunito, sans-serif';
      g.textAlign = 'center';
      g.fillText('?', w / 2 + 92, 74);
    },

    goals(add) {
      for (const s of this.guards) add(s.passed ? `${s.name} praleido` : `Teisingai atsakyk ${s.name.replace('sargas', 'sargui').toLowerCase()}`, !!s.passed);
    },

    minimap(m, k) {
      m.fillStyle = '#ffffff';
      m.strokeStyle = '#3e9a3a';
      m.lineWidth = 1;
      for (const s of this.guards) {
        if (s.passed) continue;
        m.beginPath();
        m.arc(s.c.x * k, s.c.y * k, 2.5, 0, TAU);
        m.fill();
        m.stroke();
      }
    }
  };

  G.registerDisruption(d);
})(window.G);
