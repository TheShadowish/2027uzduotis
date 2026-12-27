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
| Šuolis | tarpas | mygtukas „Šuolis“ |
| Veiksmas (paimti, atidaryti, paduoti…) | E | mygtukas dešinėje apačioje |
| Pauzė | P arba Esc | mygtukas ❚❚ |
| Garsas | M | mygtukas ♪ |
| Pradėti | Enter arba „Žaisti“ | „Žaisti“ |

Galima žaisti ir **žaidimo pulteliu**: kairė lazdelė arba kryžmė – eiti, A – šuolis (meniu – pradėti), X arba B – veiksmas, Start – pauzė. Dialoguose mygtukai A, B, X, Y pasirenka 1–4 atsakymą.

- **Tikslas:** surinkti 12 tikrų žvaigždės šukių ir ateiti su jomis prie didžiosios eglės aikštėje. Po egle turi būti ir Grinčo pavogta Kalėdų Senelio dovana.
- **Įžanga:** paspaudus „Žaisti“, rodoma trumpa scena. Grinčas numeta Kelrodę žvaigždę nuo eglės, ji sudūžta, o dvylika šukių išlekia po visą šiaurę. Sceną galima praleisti bet kuriuo klavišu ar palietimu.
- **Grinčas pradeda pamažu:** pirmoji žaidimo minutė rami, o išdaigos, kurios kartojasi visame žemėlapyje, prasideda po vieną. Laikas skaičiuojamas tikromis sekundėmis nuo žaidimo pradžios, be pauzių. Kiekvieną kartą ekrane pasirodo užrašas, kas prasidėjo ir ką daryti:

  | Po kiek laiko | Išdaiga |
  |---|---|
  | 1 min. | Nr. 19 Pagreitintas laikrodis (laikas ×2) |
  | 1 min. 40 s | Nr. 14 Grinčo juokas (krentančios raidės) |
  | 2 min. 30 s | Nr. 3 Anglių lietus |
  | 3 min. 20 s | Nr. 17 Lavina (miške) |
  | 4 min. 10 s | Nr. 18 Grinčo šuo |
  | 5 min. | Nr. 8 Pūga |

  Ramiame režime šie laikai pusantro karto vėlesni. Vietinės išdaigos (vartai, ledas, sargai, pingvinai ir kt.) veikia nuo pradžios, nes su jomis susiduriama tik nuėjus į jų vietą.
- **Ramus režimas** (jungiklis meniu): naktis trunka 15 min., elfas turi 5 gyvybes, o Grinčo baudos perpus mažesnės. Rekordas saugomas atskirai.
- **Laikas:** nuo 18:00 iki 24:00 – visa naktis trunka 10 minučių. Kol Grinčas laiko užkerėjęs kaimelio laikrodį, laikas bėga dvigubai greičiau. Kai lieka mažiau nei 30 min., laikrodis parausta.
- **Baudos:** kai kurios Grinčo išdaigos prideda minučių – laikrodis peršoka į priekį.
- **Gyvybės:** elfas turi tris širdeles. Jas atima lavinos žaisliukai, o karštas šokoladas grąžina. Netekus visų, žaidimas baigiasi.
- **Taškai:** už šukes, įveiktus sargus, išspręstas užduotis ir po visą žemėlapį išbarstytas saldainių lazdeles. Dalies taškų pareikalaus pikti pingvinai.
- **Pagalba:**
  - mini žemėlapis dešinėje apačioje rodo, kur žiba šukės;
  - prie lentelių pasirodo patarimai;
  - viršuje rodomos aktyvių išdaigų būsenos;
  - rodyklė ekrano krašte rodo artimiausią šukę ir atstumą iki jos, o surinkus visas – kelią į eglę;
  - pirmą minutę pateikiami keli patarimai, kaip žaisti;
  - pranešimai rodomi tiek, kad spėtum perskaityti (ilgesni – ilgiau);
  - pauzės ekrane rodomas sąrašas „Ką dar reikia padaryti“: šukės, rakto dalys, sargai, laikrodis, dovana, Grinčas.
- **Elfas Žiburėlis:** žingsniuoja, mojuoja rankomis ir siūbuoja žibintu. Jis atsisuka ta kryptimi, kuria eina (šonu, į mus ar nugara). Pusnyse ir su sunkia dovana žingsniai sulėtėja, o kiekvienas žingsnis sniege pakelia dulkių ir tyliai girgžteli. Ore elfas iškelia rankas, nusileidęs pritūpia, o apsvaigus aplink galvą sukasi žvaigždutės.
- **Rekordas:** greičiausias laikas išsaugomas naršyklėje.
- **Pasiekimai** (9, mygtukas meniu): Kelrodė žvaigždė, Grinčo draugas, Žaibas (pergalė iki 22:00), Be baudų, Atsargus elfas (nė vienos prarastos gyvybės), Sausos kojos (neįlūžus į ledą), Neapgautas (be netikrų šukių), Smaližius (visos saldainių lazdelės) ir Visas kalendorius (išbandytos visos 21 išdaigos). Nauji pasiekimai parodomi pabaigos ekrane, o kalendoriuje išbandytos išdaigos pažymimos ✓.
- **Pergalė:** laimėjus virš kaimelio šaudomi fejerverkai.
- **Mažiau judesio:** jei operacinėje sistemoje įjungta „mažinti judesį“, ekranas per laviną nedreba.
- **Grinčo kalendorius** (pradžios ekrane): visos išdaigos (21). Kiekvieną galima išbandyti atskirai treniruotės režimu: jame veikia tik pasirinkta išdaiga, o kitų išdaigų kliūtys jau įveiktos (vartai atrakinti, sargai pasitraukę ir pan.).

### Pasaulis

- **Kaimelis** – pradžia ir didžioji eglė. Šalia ežero gyvena pingvinų kolonija.
- **Eglių miškas** – vakaruose, tankus ir klampus. Jame stovi ir užburtos eglės, kurios saugo kelią į pietvakarių kampą.
- **Sniego laukai** – tarp visų zonų. Pietryčiuose stovi kaimelio laikrodžio bokštas.
- **Užšalęs ežeras** – rytuose, su dviem salelėmis.
- **Ledo uolos** – šiaurės vakarų kanjonas. Įėjimą saugo sniego senis sargas.
- **Grinčo kaminai** – šiaurės rytų slėnis už užrakintų vartų. Jame yra anga į Grinčo olą.
- **Grinčo ola** – tamsūs urvai su šikšnosparniais ir kristalais. Gale yra Grinčo guolis, kuriame laukia finalinė kova.

## Grinčo išdaigos

Kiekviena išdaiga – atskiras failas aplanke [`js/trukdziai/`](js/trukdziai) ir atskiras commit'as. Išsamus aprašas su oficialiomis sąlygomis: [`docs/TRUKDZIAI.md`](docs/TRUKDZIAI.md).

| Nr. | Data | Išdaiga | Kaip veikia žaidime |
|---|---|---|---|
| 1 | gruodžio 2 d. | Klampios pusnys | Pusnyse ant takų ir miške elfas juda dvigubai lėčiau |
| 2 | gruodžio 3 d. | Varvekliai | Ledo uolose varvekliai 1 s sudreba ir nukrenta; pataikęs apsvaigina ir prideda minučių |
| 3 | gruodžio 4 d. | Anglių lietus | Grinčas meta anglis su taikymu; šešėlis rodo, kur kris, o sudužusi anglis aptemdo ekraną |
| 4 | gruodžio 5 d. | Apversti ženklai | Kryžkelių rodyklės rodo ne ten; palietus apverstą ženklą valdymas 5 s apsiverčia |
| 5 | gruodžio 6 d. | Užrakinti vartai | Vartus į Grinčo kaminus atrakina trys rakto dalys iš skirtingų žemėlapio kampų |
| 6 | gruodžio 7 d. | Lūžtantis ledas | Per ežerą saugu eiti tik žaliais Grinčo pėdsakais; kitur ledas įlūžta |
| 7 | gruodžio 8 d. | Netikros šukės | Kai kurios šukės virsta anglimi su raštelių nuotrupomis apie tai, kas nutiko prieš 50 metų |
| 8 | gruodžio 9 d. | Pūga | Kas ~50 s užeina pūga: blogai matyti, o ant takų išauga pusnys, per kurias reikia peršokti |
| 9 | gruodžio 10 d. | Žalias rūkas | Kaminai pučia žalią rūką; jame elfas pasiklysta ir atsiduria pradžioje |
| 10 | gruodžio 11 d. | Šikšnosparniai | Oloje šikšnosparnių būriai puola tamsoje; nuo jų apsaugo tik žibintas |
| 11 | gruodžio 12 d. | Ledo kerai | Užkerėtos eglės sustingsta į ledą ir paleidžia ledo adatas |
| 12 | gruodžio 13 d. | Sniego seniai sargai | Sargai prie kanjono ir oloje praleidžia tik atsakius į kalėdinę mįslę |
| 13 | gruodžio 14 d. | Pikti pingvinai | Pamiršti pingvinai kapoja ir vagia taškus, kol negauna dovanos |
| 14 | gruodžio 15 d. | Grinčo juokas | Iš dangaus krenta didelės raidės „CHA CHA CHA“ ir kurį laiką užtveria kelią |
| 15 | gruodžio 16 d. | Užburtos eglės | Keturios eglės sumirksi seka, kurią reikia pakartoti; seka kaskart ilgėja |
| 16 | gruodžio 17 d. | Sugadintos dovanos | Dovaną reikia nunešti iki eglės, bet ji kas 3 s sunkėja ir elfas lėtėja |
| 17 | gruodžio 18 d. | Lavina | Nuo skardžio rieda eglutės žaisliukai, atšoka nuo medžių ir atima gyvybes |
| 18 | gruodžio 19 d. | Grinčo šuo | Šuo eina elfo pėdsakais; stovint prieina, pagriebia batą, ir elfas eina lėčiau |
| 19 | gruodžio 20 d. | Pagreitintas laikrodis | Laikas bėga dvigubai greičiau, kol nesurandamas laikrodis; viduje – sena nuotrauka |
| 20 | gruodžio 21 d. | Pavogta šukė | Šešėlis pagriebia šukę ir pabėga; pasivijus paaiškėja, kad tai elfas |
| 21 | gruodžio 22 d. | Finalinė kova | Grinčas puola visomis išdaigomis, bet kova baigiasi tik padavus jam seną nuotrauką |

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
js/cave.js                 Grinčo ola (antra žemėlapio dalis)
js/taskai.js               taškai ir saldainių lazdelės
js/pasiekimai.js           pasiekimai (tikrinami pabaigoje, saugomi naršyklėje)
js/ivadas.js               įžanginė scena (žvaigždė sudūžta į 12 šukių)
js/trukdziai/NN-*.js       po vieną failą kiekvienai išdaigai
js/game.js                 žaidimo ciklas, kamera, naktinė šviesa, HUD
tests/smoke.js             automatinė patikra naršyklėje
docs/TRUKDZIAI.md          išdaigų žurnalas
```

Visa grafika piešiama kodu (Canvas 2D), visi garsai generuojami naršyklėje – paveikslėlių ir garso failų nėra.

Kad žaidimas sklandžiai veiktų ir telefone, nakties sluoksnis (tamsa su šviesų perėjimais) piešiamas trečdalio raiška ir ištempiamas per visą ekraną. Akimi skirtumo nesimato, o šis sluoksnis užima maždaug 5 kartus mažiau procesoriaus laiko.

### Kaip pridėti naują išdaigą

1. Sukurk failą `js/trukdziai/NN-pavadinimas.js` ir jame iškviesk `G.registerDisruption({ nr, title, about, practice, setup, reset, update, ... })` (galimi metodai aprašyti `js/disruptions.js` pradžioje).
2. Įtrauk failą į `index.html` po ankstesnių išdaigų ir prieš `js/game.js`.
3. `js/disruptions.js` kalendoriuje įrašyk pavadinimą, o `tests/smoke.js` pridėk patikrą.
4. Atnaujink lentelę šiame faile ir `docs/TRUKDZIAI.md`.

## Testai

Automatinė patikra paleidžia žaidimą tikroje naršyklėje (Chromium per Playwright). Ji patikrina pradžią, judėjimą, šuolį, Grinčo olą, taškus, pergalę, pralaimėjimą, telefono režimą ir kiekvieną iš 21 išdaigos, elfo ėjimo animaciją, pauzės tikslų sąrašą, įžangą, laipsnišką Grinčo pradžią, ramų režimą, žaidimo pultelį, pasiekimus, o pabaigoje sužaidžia visą naktį nuo pradžios iki pergalės (daugiau nei 130 patikrų). Patikra trunka apie dvi minutes.

```bash
npm install
npx playwright install chromium
npm test
```

## Kaip sukurta

Žaidimas sukurtas „vibe coding“ būdu – aprašant norimą rezultatą dirbtinio intelekto įrankiui **Claude** (Anthropic), kuris rašė kodą, jį tikrino naršyklėje ir taisė.
