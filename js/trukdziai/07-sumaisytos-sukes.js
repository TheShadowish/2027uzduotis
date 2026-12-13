'use strict';
// Grinčo išdaiga Nr. 7 (gruodžio 8 d.): Sumaišytos šukės.
// Grinčas rado senelio Jono saldainių dėžutę su 1976 m. sudužusio stiklinio
// burbulo šukėmis ir išbarstė jas tarp tikrųjų žvaigždės šukių.
// Netikros šukės blyškesnės, šaltesnės spalvos, nemirksi ir neskamba.
// Tikros kas kelias akimirkas sužiba, o arti jų girdisi tylus skambesys.
// Paėmus netikrą šukę, ji subyra, o laikrodis peršoka 5 minutes į priekį.
(function (G) {
  const FAKES = [[420, 1000], [1000, 1100], [1700, 1380], [850, 300], [1900, 250]];

  const d = {
    nr: 7,
    title: 'Sumaišytos šukės',
    about: 'Tarp tikrų šukių – senelio Jono 1976 m. sudužusio stiklinio burbulo šukės. Jos nemirksi ir neskamba; paėmus netikrą, prarandi 5 minutes.',
    practice: { x: 470, y: 1050 },
    chimeAcc: 0,

    setup(world) {
      for (const [x, y] of FAKES) world.clearAround(x, y, 55);
      world.clearAround(1450, 1405, 20);
      world.addSign(1450, 1405, 'Senelio Jono raštelis',
        '„Grinčas rado mano saldainių dėžutę su 1976-ųjų sudužusio stiklinio burbulo šukėmis ir sumaišė jas su žvaigždės šukėmis! ' +
        'Mano stiklas šaltas ir tylus – nemirksi ir neskamba. Tikra žvaigždės šukė kas kelias akimirkas sužiba ir tyliai skamba.“');
    },

    reset() {
      this.chimeAcc = 0;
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
    G.audio.play('shatter');
    G.fx.burst(s.x, s.y - 10, '#c9cdb0', 20, 90, 0.7);
    G.addMinutes(5, 'Netikra šukė – senelio Jono burbulo stiklas!');
    G.once('fake-hint', () => setTimeout(() => G.toast('Tikros šukės sužiba ir skamba. Netikros – blyškios ir tylios.', 'grinch'), 900));
  });

  G.registerDisruption(d);
})(window.G);
