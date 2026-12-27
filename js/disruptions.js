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
//     goals(add)                    // pauzės ekrano sąrašui „Ką dar reikia padaryti“: add(tekstas, įvykdyta)
//     endText(won, game) -> {title, text} // kitokia pabaigos istorija
//     shake(v) -> skaičius          // ekrano drebėjimas (px)
//     wake: sekundės, wakeText      // išdaiga prasideda tik po tiek sekundžių žaidimo (su užrašu ekrane)
//     sleeps: [...]                 // kurie kabliukai „miega“ iki pabudimo (pagal nutylėjimą – visi žaidimo)
//     onWake() -> false             // pabudimo metu; grąžinus false užrašas nerodomas
//   });
// Veiksmui (E klavišas arba mygtukas) update metu kviečiama G.act.offer(tekstas, fn).
(function (G) {
  // Kalendorius: gruodžio 2–22 d. kasdien po naują išdaigą (oficialūs pavadinimai ir sąlygos iš Discord).
  const known = [
    ['Klampios pusnys', 'Grinčas supustė sniegą ant kelių: zonose veikėjas juda dvigubai lėčiau.'],
    ['Varvekliai', 'Grinčas apkalė uolas varvekliais: veikėjui priartėjus, varveklis sudreba ir po sekundės nukrenta.'],
    ['Anglių lietus', 'Grinčas mėto anglis, keliančias juodus dūmus: anglis sudūžta ir kelias sekundes ekranas aptemsta.'],
    ['Apversti ženklai', 'Grinčas apsuko kelio rodykles: palietus apverstą ženklą, valdymas kelioms sekundėms susikeičia.'],
    ['Užrakinti vartai', 'Grinčas paslėpė tris rakto dalis: vartai atsidaro tik surinkus visas tris.'],
    ['Lūžtantis ledas', 'Grinčas palieka pėdsakus ant ledo: saugu eiti tik žaliais pėdsakais, kitur ledas lūžta.'],
    ['Netikros šukės', 'Grinčas sumaišė šukes: paimta netikra šukė virsta anglimi, o šalia atsiranda raštelis apie tai, kas nutiko prieš 50 metų.'],
    ['Pūga', 'Grinčas sukėlė pūgą: ant kelio atsiranda sniego kauburiai, kuriuos reikia peršokti.'],
    ['Žalias rūkas', 'Grinčas leidžia žalią rūką: patekęs į jį veikėjas grįžta į žaidimo pradžią.'],
    ['Šikšnosparniai', 'Šviesos bijantys šikšnosparniai saugo kelią olose: juos nubaido tik ribotą laiką degantis žibintas.'],
    ['Ledo kerai', 'Grinčas užkerėjo eglių mišką: veikėjui praeinant, eglės sustingsta į ledą ir paleidžia ledo adatas.'],
    ['Sniego seniai sargai', 'Sniego senis užtveria kelią ir užduoda klausimą apie Kalėdas: teisingai atsakius pasitraukia, neteisingai – atgal į pradžią.'],
    ['Pikti pingvinai', 'Pamiršti pingvinai puola veikėją, kol šis neatiduoda jiems dovanos – dalies surinktų taškų.'],
    ['Grinčo juokas', 'Iš dangaus krenta didelės raidės „CHA CHA CHA“ – kliūtys, nuo kurių reikia išsisukti.'],
    ['Užburtos eglės', 'Eglių lemputės sumirksi tam tikra tvarka – reikia paliesti egles ta pačia seka; seka vis ilgėja.'],
    ['Sugadintos dovanos', 'Dovaną reikia nunešti iki lygio pabaigos, bet ji kas kelias sekundes sunkėja.'],
    ['Lavina', 'Nuo kalno rieda dideli eglutės žaisliukai: atšoka nuo kliūčių, o pataikę atima gyvybę.'],
    ['Grinčo šuo', 'Šuo seka pėdsakais: stovint jis prieina, pagriebia batą ir pabėga; be bato eini lėčiau.'],
    ['Pagreitintas laikrodis', 'Laikas bėga dvigubai greičiau: reikia surasti laikrodį ir jį pataisyti; viduje – sena nuotrauka.'],
    ['Pavogta šukė', 'Paslaptingas šešėlis pagriebia šukę ir pabėga – reikia jį pavyti.'],
    ['Finalinė kova', 'Grinčo oloje Grinčas saugo paskutinę šukę; kova baigiasi tik padavus jam seną nuotrauką.']
  ];
  G.calendar = known.map(([title, task], i) => ({ nr: i + 1, day: i + 2, title, task }));

  G.disruptions = [];
  G.registerDisruption = function (d) {
    G.disruptions.push(d);
    G.disruptions.sort((a, b) => a.nr - b.nr);
  };

  // Treniruotėje veikia tik pasirinkta išdaiga (ir sistemos moduliai – ola, taškai).
  // Kitos išdaigos lieka nupieštos, o jų kliūtys jau „įveiktos“ (tai nustato jų reset),
  // bet jos nepuola, nelėtina ir nekeičia laiko ar valdymo.
  const GAMEPLAY = new Set(['update', 'speedFactor', 'timeScale', 'axis', 'winBlock', 'darkness', 'playerLight', 'status', 'shake', 'endText', 'goals']);
  // Grinčas pradeda pamažu: išdaiga su „wake“ (tikromis sekundėmis nuo žaidimo pradžios) iki to laiko „miega“ –
  // jos žaidimo kabliukai (pagal nutylėjimą visi GAMEPLAY, arba tik d.sleeps) nekviečiami.
  // Ramiame režime išdaigos pabunda pusantro karto vėliau. Treniruotėje išdaiga veikia iškart.
  const wakeAt = (d) => d.wake * (G.game && G.game.easy ? 1.5 : 1);
  const asleep = (d, name) => {
    const g = G.game;
    if (!d.wake || !g || g.practice || g.playT >= wakeAt(d)) return false;
    return d.sleeps ? d.sleeps.includes(name) : GAMEPLAY.has(name);
  };
  const live = (d, name) => {
    const g = G.game;
    if (d.system) return true;
    if (asleep(d, name)) return false;
    return !g || !g.practice || d.nr === g.practiceNr || !GAMEPLAY.has(name);
  };
  G.wakeAt = wakeAt;

  G.D = {
    call(name, ...args) {
      for (const d of G.disruptions) {
        if (typeof d[name] === 'function' && live(d, name)) d[name](...args);
      }
    },
    speed(x, y) {
      let m = 1;
      for (const d of G.disruptions) if (d.speedFactor && live(d, 'speedFactor')) m *= d.speedFactor(x, y);
      return m;
    },
    // Reikšmė perduodama per visus trukdžius iš eilės (pvz., laikrodžio greitis).
    reduce(name, v, a, b) {
      for (const d of G.disruptions) if (typeof d[name] === 'function' && live(d, name)) v = d[name](v, a, b);
      return v;
    },
    // Pirmas ne tuščias atsakymas (pvz., kodėl dar negalima laimėti).
    first(name, a, b) {
      for (const d of G.disruptions) {
        if (typeof d[name] !== 'function' || !live(d, name)) continue;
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
