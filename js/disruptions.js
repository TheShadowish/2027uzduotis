'use strict';
// Grinčo trukdžių (išdaigų) registras. Kiekvienas trukdis – atskiras failas aplanke js/trukdziai/.
//
// Trukdis registruojamas taip:
//   G.registerDisruption({
//     nr, title, about,             // numeris, pavadinimas, trumpas aprašymas
//     practice: { x, y },           // kur pradėti treniruotę iš kalendoriaus
//     setup(world)                  // kartą kuriant pasaulį (kliūtys, lentelės, žemės piešimas)
//     reset(game)                   // kiekvieno naujo žaidimo pradžioje
//     update(dt, game)              // kiekvieną kadrą
//     speedFactor(x, y) -> skaičius // elfo greičio daugiklis
//     sprites(list, view, time)     // objektai, rikiuojami pagal y
//     drawGround(g, view, time)     // virš žemės, po objektais
//     drawOver(g, view, time)       // virš visų objektų
//     drawAfterDark(g, view, time)  // virš nakties šešėlio (švytintys dalykai)
//     lights(add, time)             // šviesos šaltiniai
//   });
(function (G) {
  // Kalendorius: gruodžio 2–22 d. kasdien po naują išdaigą.
  const known = {
    1: 'Klampios pusnys',
    2: 'Varvekliai',
    6: 'Pėdsakai ant ledo',
    7: 'Sumaišytos šukės',
    9: 'Žalias rūkas'
  };
  G.calendar = [];
  for (let nr = 1; nr <= 21; nr++) {
    G.calendar.push({ nr, day: nr + 1, title: known[nr] || null });
  }

  G.disruptions = [];
  G.registerDisruption = function (d) {
    G.disruptions.push(d);
    G.disruptions.sort((a, b) => a.nr - b.nr);
  };

  G.D = {
    call(name, a, b, c) {
      for (const d of G.disruptions) {
        if (typeof d[name] === 'function') d[name](a, b, c);
      }
    },
    speed(x, y) {
      let m = 1;
      for (const d of G.disruptions) if (d.speedFactor) m *= d.speedFactor(x, y);
      return m;
    },
    get(nr) {
      return G.disruptions.find((d) => d.nr === nr);
    }
  };

  // Pranešimas „vieną kartą per žaidimą“ (pvz., pirmą kartą įklimpus).
  const shown = new Set();
  G.on('game:reset', () => shown.clear());
  G.once = function (key, fn) {
    if (shown.has(key)) return;
    shown.add(key);
    fn();
  };
})(window.G);
