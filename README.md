# Dvylika šukių

Kalėdinis naršyklės žaidimas, sukurtas **TECHIN Kalėdų „vibe coding“ iššūkiui 2026**.

Kūčių vakaras, 18:00. Grinčas numetė Kelrodę žvaigždę nuo didžiosios kaimelio eglės, ir ji sudužo į dvylika šukių, kurios išsibarstė po visą šiaurę. Tu – elfas **Žiburėlis**. Surink visas šukes ir sunešk jas prie eglės iki vidurnakčio, kad Kalėdų Senelis vėl matytų kelią. Bet Grinčas nesnaudžia: kas rytą jis sugalvoja naują išdaigą.

## Kaip paleisti

Žaidimui nereikia jokio diegimo, serverio ar interneto (išskyrus šriftus, kurie be interneto pakeičiami įprastais).

1. Atsisiųsk repozitoriją (**Code → Download ZIP**) arba ją nusiklonuok:
   ```bash
   git clone https://github.com/TheShadowish/2027uzduotis.git
   ```
2. Atidaryk failą `index.html` naršyklėje (Chrome, Firefox, Edge ar Safari) – užtenka dukart spustelėti.

Jei nori paleisti per vietinį serverį (pvz., kad atidarytum telefone tame pačiame tinkle):

```bash
python3 -m http.server 8000
```

Tada naršyklėje atidaryk `http://localhost:8000`.

## Kaip žaisti

| Veiksmas | Kompiuteris | Telefonas |
|---|---|---|
| Eiti | rodyklės arba W A S D | vilk pirštu bet kurioje ekrano vietoje |
| Pauzė | P arba Esc | mygtukas ❚❚ |
| Garsas | M | mygtukas ♪ |
| Pradėti | Enter arba „Žaisti“ | „Žaisti“ |

- **Tikslas:** surinkti 12 tikrų žvaigždės šukių ir ateiti su jomis prie didžiosios eglės aikštėje.
- **Laikas:** nuo 18:00 iki 24:00 (visa naktis trunka 4 minutes). Kai lieka mažiau nei 30 min., laikrodis parausta ir pradeda tiksėti.
- **Baudos:** kai kurios Grinčo išdaigos prideda minučių – laikrodis peršoka į priekį.
- **Pagalba:** mini žemėlapis dešinėje apačioje rodo, kur žiba šukės; prie lentelių pasirodo patarimai. Surinkus visas šukes, rodyklė ekrano krašte nurodo kelią į eglę.
- **Rekordas:** greičiausias laikas išsaugomas naršyklėje.
- **Grinčo kalendorius** (pradžios ekrane): visų išdaigų sąrašas; įgyvendintas galima išbandyti atskirai.

### Pasaulis

- **Kaimelis** – pradžia, didžioji eglė ir senelio Jono namas.
- **Eglių miškas** – vakaruose, tankus ir klampus.
- **Sniego laukai** – tarp visų zonų.
- **Užšalęs ežeras** – rytuose, su dviem salelėmis.
- **Ledo uolos** – šiaurės vakarų kanjonas.
- **Grinčo kaminai** – šiaurės rytų slėnis.

## Grinčo išdaigos

Kiekviena išdaiga – atskiras failas aplanke [`js/trukdziai/`](js/trukdziai) ir atskiras commit'as. Išsamus aprašas: [`docs/TRUKDZIAI.md`](docs/TRUKDZIAI.md).

| Nr. | Data | Išdaiga | Kaip veikia žaidime | Būsena |
|---|---|---|---|---|
| 1 | gruodžio 2 d. | Klampios pusnys | 15 pusnių ant takų ir miške; jose elfas juda dvigubai lėčiau | ✅ |
| 2 | gruodžio 3 d. | Varvekliai | Ledo uolose varvekliai sudreba ir nukrenta; pataikęs apsvaigina ir prideda 5 min. | ✅ |
| 3 | gruodžio 4 d. | – | | ⏳ |
| 4 | gruodžio 5 d. | – | | ⏳ |
| 5 | gruodžio 6 d. | – | | ⏳ |
| 6 | gruodžio 7 d. | Pėdsakai ant ledo | Per ežerą saugu eiti tik Grinčo pėdsakais; kitur ledas įlūžta (+3 min., grįžti į krantą) | ✅ |
| 7 | gruodžio 8 d. | Sumaišytos šukės | Tarp tikrų šukių – senelio Jono 1976 m. burbulo stiklas; netikra šukė +5 min. | ✅ |
| 8 | gruodžio 9 d. | – | | ⏳ |
| 9 | gruodžio 10 d. | Žalias rūkas | Kaminai pučia žalią rūką; palietęs grįžti į pradžią | ✅ |
| 10 | gruodžio 11 d. | – | | ⏳ |
| 11 | gruodžio 12 d. | – | | ⏳ |
| 12–21 | gruodžio 13–22 d. | – | | ⏳ |

## Projekto sandara

```
index.html                 puslapis ir ekranai (meniu, pauzė, pabaiga, kalendorius)
css/style.css              išvaizda
js/core.js                 pagalbinės funkcijos, įvykiai, valdymas (klaviatūra ir lietimas)
js/audio.js                muzika ir garsai (Web Audio API, be garso failų)
js/world.js                žemėlapis, kliūtys, susidūrimai ir objektų piešimas
js/player.js               elfas Žiburėlis
js/shards.js               žvaigždės šukės
js/disruptions.js          Grinčo išdaigų registras ir kalendorius
js/trukdziai/NN-*.js       po vieną failą kiekvienai išdaigai
js/game.js                 žaidimo ciklas, kamera, naktinė šviesa, HUD
tests/smoke.js             automatinė patikra naršyklėje
docs/TRUKDZIAI.md          išdaigų žurnalas
```

Visa grafika piešiama kodu (Canvas 2D), visi garsai generuojami naršyklėje – paveikslėlių ir garso failų nėra.

### Kaip pridėti naują išdaigą

1. Sukurk failą `js/trukdziai/NN-pavadinimas.js` ir jame iškviesk `G.registerDisruption({ nr, title, about, practice, setup, reset, update, ... })` (galimi metodai aprašyti `js/disruptions.js` pradžioje).
2. Įtrauk failą į `index.html` prieš `js/game.js`.
3. `js/disruptions.js` kalendoriuje įrašyk pavadinimą, o `tests/smoke.js` pridėk patikrą.
4. Atnaujink lentelę šiame faile ir `docs/TRUKDZIAI.md`.

## Testai

Automatinė patikra paleidžia žaidimą tikroje naršyklėje (Chromium per Playwright) ir patikrina pradžią, judėjimą, pergalę, pralaimėjimą, telefono režimą ir kiekvieną įgyvendintą išdaigą.

```bash
npm install
npx playwright install chromium
npm test
```

## Kaip sukurta

Žaidimas sukurtas „vibe coding“ būdu – aprašant norimą rezultatą dirbtinio intelekto įrankiui **Claude** (Anthropic), kuris rašė kodą, jį tikrino naršyklėje ir taisė.
