'use strict';
// Pasiekimai: įvertinami žaidimo pabaigoje ir išsaugomi naršyklėje.
// Kiekvienas pasiekimas turi sąlygą test(game, won), kuri tikrinama tik tikrame žaidime (ne treniruotėje).
(function (G) {
  const KEY = 'dvs-ach', PRACTICE = 'dvs-practiced';
  const candiesAll = () => G.score.candies.length > 0 && G.score.candies.every((c) => c.taken);
  const d = (nr) => G.D.get(nr) || {};

  const LIST = [
    { id: 'star', icon: '⭐', title: 'Kelrodė žvaigždė', text: 'Sudėk visas dvylika šukių ant eglės.', test: (g, won) => won },
    { id: 'friend', icon: '💚', title: 'Grinčo draugas', text: 'Sutaikyk Grinčą ir laimėk.', test: (g, won) => won && !!g.hasLetter },
    { id: 'fast', icon: '⚡', title: 'Žaibas', text: 'Laimėk įprastame režime iki 22:00.', test: (g, won) => won && !g.easy && g.minutes < 240 },
    { id: 'clean', icon: '🕊️', title: 'Be baudų', text: 'Laimėk negavęs nė vienos Grinčo baudos.', test: (g, won) => won && g.penalty === 0 },
    { id: 'careful', icon: '❤️', title: 'Atsargus elfas', text: 'Laimėk nepraradęs nė vienos gyvybės.', test: (g, won) => won && (d(17).lost || 0) === 0 },
    { id: 'dry', icon: '🧊', title: 'Sausos kojos', text: 'Laimėk neįlūžęs į ledą.', test: (g, won) => won && g.falls === 0 },
    { id: 'sharp', icon: '🔍', title: 'Neapgautas', text: 'Laimėk nepaėmęs nė vienos netikros šukės.', test: (g, won) => won && g.fakes === 0 },
    { id: 'sweet', icon: '🍬', title: 'Smaližius', text: 'Per vieną naktį surink visas saldainių lazdeles.', test: () => candiesAll() },
    { id: 'calendar', icon: '📅', title: 'Visas kalendorius', text: 'Išbandyk visas 21 išdaigą treniruotėje.', test: () => practiced().length >= 21 }
  ];

  function earned() { return G.store.get(KEY, []); }
  function practiced() { return G.store.get(PRACTICE, []); }

  G.achievements = {
    list: LIST,
    earned,
    // Grąžina naujai gautus pasiekimus ir juos išsaugo.
    check(game, won) {
      if (game.practice) return [];
      const have = new Set(earned());
      const fresh = LIST.filter((a) => !have.has(a.id) && a.test(game, won));
      if (fresh.length) G.store.set(KEY, [...have, ...fresh.map((a) => a.id)]);
      return fresh;
    },
    // Pažymi išbandytą treniruotę; jei tai paskutinė iš 21 – grąžina kalendoriaus pasiekimą.
    practice(nr) {
      const p = new Set(practiced());
      p.add(nr);
      G.store.set(PRACTICE, [...p]);
      const have = new Set(earned());
      if (!have.has('calendar') && p.size >= 21) {
        G.store.set(KEY, [...have, 'calendar']);
        return [LIST.find((a) => a.id === 'calendar')];
      }
      return [];
    },
    practiced
  };
})(window.G);
