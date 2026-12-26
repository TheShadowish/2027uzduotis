'use strict';
// Grinčo išdaiga Nr. 7 (gruodžio 8 d.): Netikros šukės.
// Sąlyga: „Grinčas sumaišė šukes. Paimta netikra šukė pavirsta anglimi, o šalia
// pasirodo raštelis su užuomina apie tai, kas nutiko prieš 50 metų.“
//
// Tarp tikrų šukių Grinčas išbarstė užkerėtų anglių, kurios atrodo kaip šukės.
// Jos blyškesnės, nemirksi ir neskamba; tikros kas kelias akimirkas sužiba, o arti
// jų girdisi tylus skambesys. Paimta netikra šukė vėl virsta anglimi (+3 min.),
// o šalia jos ant sniego atsiranda pageltęs raštelis. Kiekvienas raštelis – vis kita
// istorijos dalis, todėl surinkus visus paaiškėja, kodėl Grinčas taip elgiasi.
(function (G) {
  const TAU = G.TAU;
  const FAKES = [[420, 1000], [1000, 1100], [1700, 1380], [850, 300], [1900, 250]];
  const NOTES = [
    '„Prieš 50 metų Kalėdų Senelio dirbtuvėse kas žiemą padėdavo vienas žalias, kampuotas svečias...“',
    '„Elfai jo bijojo: per aštrūs nagai, per keistas veidas. Skundėsi, kad jis gąsdina vaikus.“',
    '„Tą Kūčių vakarą Senelis, nenorėdamas pykčio dirbtuvėse, paprašė jo daugiau nebeateiti.“',
    '„O skubėdamas ir susipainiojęs sąrašuose vietoj dovanos jam atsiuntė... anglį.“',
    '„Žaliojo laiškas Seneliui taip ir liko neatplėštas. Ar kas nors jį dar prisimena?“'
  ];

  const d = {
    nr: 7,
    title: 'Netikros šukės',
    about: 'Tarp šukių – Grinčo užkerėtos anglys. Paimta netikra šukė virsta anglimi (+3 min.), o šalia atsiranda raštelis apie tai, kas nutiko prieš 50 metų.',
    practice: { x: 470, y: 1050 },
    notes: NOTES,
    coals: [],
    papers: [],
    next: 0,
    chimeAcc: 0,

    setup(world) {
      for (const [x, y] of FAKES) world.clearAround(x, y, 55);
      world.clearAround(1450, 1405, 20);
      world.addSign(1450, 1405, 'Netikros šukės',
        'Grinčas sumaišė šukes su užkerėtomis anglimis! Netikros šukės blyškios, nemirksi ir neskamba. ' +
        'Tikra žvaigždės šukė kas kelias akimirkas sužiba, o arti jos girdisi tylus skambesys.');
    },

    reset() {
      this.chimeAcc = 0;
      this.next = 0;
      this.coals = [];
      // seni rašteliai nuimami nuo lentelių sąrašo
      const w = G.world;
      w.signs = w.signs.filter((s) => !s.paper);
      this.papers = [];
    },

    // Netikra šukė virsta anglimi, o šalia atsiranda raštelis.
    turnToCoal(s) {
      const R = G.rng(Math.round(s.x * 7 + s.y));
      this.coals.push({ x: s.x, y: s.y + 2, rot: R() * TAU, bits: [0, 1, 2, 3].map(() => [(R() - 0.5) * 16, (R() - 0.5) * 7, 3 + R() * 3]) });
      const i = this.next % NOTES.length;
      this.next++;
      const paper = { x: s.x + 34, y: s.y + 10, paper: true, title: `Pageltęs raštelis (${i + 1}/${NOTES.length})`, text: NOTES[i], rot: (R() - 0.5) * 0.6 };
      this.papers.push(paper);
      G.world.signs.push(paper);
      G.fx.burst(s.x, s.y - 8, '#2a2a2e', 18, 80, 0.8);
      G.fx.puff(s.x, s.y - 4, 'rgba(60,60,70,0.7)', 8);
    },

    update(dt) {
      // tikros šukės tyliai skamba, kai elfas arti
      this.chimeAcc += dt;
      if (this.chimeAcc < 1.3) return;
      this.chimeAcc = 0;
      const P = G.player;
      let best = 999;
      for (const s of G.shards.list) {
        if (!s.real || s.taken) continue;
        best = Math.min(best, G.dist(P.x, P.y, s.x, s.y));
      }
      if (best < 170) G.audio.play('chime', 0.03 + 0.12 * (1 - best / 170));
    },

    drawGround(g, v) {
      // rašteliai guli ant sniego
      for (const p of this.papers) {
        if (p.x < v.x0 - 30 || p.x > v.x1 + 30 || p.y < v.y0 - 30 || p.y > v.y1 + 30) continue;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.fillStyle = 'rgba(40,60,110,0.2)';
        g.fillRect(-9, -5, 20, 14);
        g.fillStyle = '#f1e2b8';
        g.fillRect(-11, -8, 20, 14);
        g.fillStyle = 'rgba(120,85,40,0.6)';
        for (let k = 0; k < 3; k++) g.fillRect(-8, -5 + k * 4, 14 - k * 3, 1.4);
        g.restore();
      }
    },

    sprites(list, v) {
      for (const c of this.coals) {
        if (c.x < v.x0 - 30 || c.x > v.x1 + 30 || c.y < v.y0 - 30 || c.y > v.y1 + 30) continue;
        list.push({ y: c.y, draw: (g, t) => {
          G.draw.shadow(g, c.x + 2, c.y + 2, 14, 4);
          for (const [bx, by, r] of c.bits) {
            g.fillStyle = '#26262c';
            g.beginPath();
            g.ellipse(c.x + bx, c.y + by - r, r * 1.3, r, c.rot, 0, TAU);
            g.fill();
          }
          g.fillStyle = '#1b1b20';
          g.beginPath();
          g.ellipse(c.x, c.y - 7, 9, 7, c.rot, 0, TAU);
          g.fill();
          g.fillStyle = 'rgba(160,170,190,0.55)';
          g.beginPath();
          g.ellipse(c.x - 3, c.y - 10, 3, 1.6, -0.4, 0, TAU);
          g.fill();
          // dar ruseni ugnelė
          g.fillStyle = `rgba(255,120,60,${0.3 + 0.3 * Math.sin(t * 5 + c.x)})`;
          g.beginPath();
          g.arc(c.x + 4, c.y - 5, 1.6, 0, TAU);
          g.fill();
        } });
      }
    }
  };

  // Netikros šukės įmaišomos kiekvieno žaidimo pradžioje.
  G.on('shards:reset', (list) => {
    FAKES.forEach(([x, y], i) => list.push({ x, y, real: false, taken: false, phase: 3.1 + i * 1.37, look: 'fake' }));
  });

  G.on('fakeShard', (s) => {
    const game = G.game;
    game.fakes++;
    G.audio.play('laugh');
    G.audio.play('crunch');
    d.turnToCoal(s);
    G.addMinutes(3, 'Netikra šukė virto anglimi!');
    G.once('fake-hint', () => setTimeout(() => G.toast('Šalia anglies – raštelis. Prieik ir perskaityk.', 'grinch'), 900));
  });

  G.registerDisruption(d);
})(window.G);
