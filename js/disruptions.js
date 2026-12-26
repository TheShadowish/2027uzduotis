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
//     drawScreen(g, w, h, time)     // ekrano koordinatėmis, virš visko (pvz., aptemimas)
//     status(add)                   // būsenos ženkliukai viršutinėje juostoje: add(tekstas, rūšis)
//     axis(a) -> {x, y}             // gali pakeisti valdymo kryptį
//     timeScale(v) -> skaičius      // gali pagreitinti ar sulėtinti laikrodį
//     darkness(a) -> skaičius       // nakties tamsumas (0–1)
//     playerLight(r) -> skaičius    // elfo žibintėlio šviesos spindulys
//     winBlock(game) -> tekstas     // jei grąžina tekstą, žvaigždės sudėti dar negalima
//   });
// Veiksmui (E klavišas arba mygtukas) update metu kviečiama G.act.offer(tekstas, fn).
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
    // Reikšmė perduodama per visus trukdžius iš eilės (pvz., laikrodžio greitis).
    reduce(name, v, a, b) {
      for (const d of G.disruptions) if (typeof d[name] === 'function') v = d[name](v, a, b);
      return v;
    },
    // Pirmas ne tuščias atsakymas (pvz., kodėl dar negalima laimėti).
    first(name, a, b) {
      for (const d of G.disruptions) {
        if (typeof d[name] !== 'function') continue;
        const r = d[name](a, b);
        if (r !== null && r !== undefined && r !== false) return r;
      }
      return null;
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
