# Grinčo išdaigų žurnalas

Nuo gruodžio 2 iki 22 dienos TECHIN Discord kanale #grinčo-trukdžiai kas rytą buvo paskelbiama nauja Grinčo išdaiga – naujas reikalavimas žaidimui. Čia surašytos oficialios sąlygos ir aprašyta, kaip kiekviena išdaiga įgyvendinta „Dvylikoje šukių“, kuriame faile ji yra ir kaip ją išbandyti.

Kiekvieną išdaigą galima išbandyti atskirai: pradžios ekrane spausk **Grinčo kalendorius → Išbandyti**. Treniruotėje veikia tik pasirinkta išdaiga. Kitos lieka savo vietose, bet nepuola, o jų kliūtys jau įveiktos. Tikrame žaidime visos išdaigos veikia kartu.

**Grinčas pradeda pamažu.** Šešios išdaigos kartojasi visame žemėlapyje. Jos prasideda po tiek tikro žaidimo laiko: Nr. 19 – po 1 min., Nr. 14 – po 1 min. 40 s, Nr. 3 – po 2 min. 30 s, Nr. 17 – po 3 min. 20 s, Nr. 18 – po 4 min. 10 s, Nr. 8 – po 5 min. Iki tol jos „miega“, o pabudusi kiekviena parodo ekrane užrašą, kas prasidėjo ir ką daryti. Tai aprašyta registre: išdaiga turi laukus `wake` (sekundės nuo žaidimo pradžios), `wakeText`, o kai kurios ir `sleeps` bei `onWake`. Pavyzdžiui, Nr. 19 laikrodį galima atidaryti ir anksčiau, tada jis visai neužkerimas. Ramiame režime šie laikai pusantro karto vėlesni.

Visos išdaigos naudoja bendrus žaidimo modulius:
- **Grinčo ola** ([`js/cave.js`](../js/cave.js)) – antra žemėlapio dalis už Grinčo kaminų;
- **taškai** ([`js/taskai.js`](../js/taskai.js));
- **šuolis** (tarpas) ir **veiksmo mygtukas** (E).

---

## Nr. 1 – Klampios pusnys (gruodžio 2 d.)

> **Sąlyga:** Grinčas supustė sniegą ant kelių. Užduotis: sukurti zonas, kuriose veikėjas juda dvigubai lėčiau.

**Failas:** [`js/trukdziai/01-klampios-pusnys.js`](../js/trukdziai/01-klampios-pusnys.js)

- Grinčas supustė 15 gilių pusnių ant takų, miške ir laukuose.
- Pusnyje elfas klimpsta ir juda **dvigubai lėčiau** (greičio daugiklis 0,5).
- Įklimpus girdisi sniego girgždėjimas, kyla sniego dulkės, elfo kojas dengia sniegas, o pėdsakai būna gilesni.
- Pirmą kartą įklimpus pasirodo pranešimas; prie miško tako stovi įspėjamoji lentelė.
- Pusnis galima apeiti, todėl žaidėjas renkasi: trumpesnis kelias per pusnį ar ilgesnis aplinkui.

## Nr. 2 – Varvekliai (gruodžio 3 d.)

> **Sąlyga:** Grinčas apkalė uolas aštriais varvekliais. Užduotis: veikėjui priartėjus, varveklis sudreba ir po sekundės nukrenta.

**Failas:** [`js/trukdziai/02-varvekliai.js`](../js/trukdziai/02-varvekliai.js)

- Ledo uolų kanjone ant uolos krašto kabo 15 varveklių.
- Kai elfas prieina po varvekliu, šis **sudreba** (traškesys, byrantis sniegas), o ant žemės didėjantis šešėlis rodo, kur jis nukris.
- Lygiai **po sekundės** varveklis krenta. Pataikęs jis apsvaigina elfą, atstumia jį ir prideda **5 minučių baudą**.
- Sudužęs varveklis per 6 s vėl priauga.
- Abi kanjono šukės guli po varvekliais, todėl pro juos reikia prabėgti, o ne stovėti.

## Nr. 3 – Anglių lietus (gruodžio 4 d.)

> **Sąlyga:** Grinčas mėto anglis, kurios kelia juodus dūmus. Užduotis: anglis sudūžta ir kelias sekundes ekranas aptemsta.

**Failas:** [`js/trukdziai/03-angliu-lietus.js`](../js/trukdziai/03-angliu-lietus.js)

- Kas 7–11 s Grinčas nuo savo kaminų (iš šiaurės rytų) sviedžia anglį elfo link. Jis taiko **truputį į priekį** – ten, kur elfas eina, todėl verta pakeisti kryptį.
- Skrendanti anglis matoma ore, o ant sniego didėja **šešėlis su raudonu žiedu** – ten ji nukris (po 1,2 s). Po 22:00 Grinčas meta po dvi anglis.
- Nukritusi anglis **sudūžta** (garsas, juodos skeveldros) ir pakelia **juodų dūmų** debesį, kuris matomas ir tamsoje. Ant sniego lieka anglies likučiai.
- Jei elfas buvo arčiau nei 130 px, **ekranas ~3 s aptemsta**: matosi tik maža aplinka aplink elfą, aplink sukasi dūmai, o viršuje rodomas ženkliukas „Juodi dūmai“.
- Tiesiai pataikiusi anglis dar ir apsvaigina elfą bei jį atstumia.
- Oloje Grinčas anglių nemėto.

## Nr. 4 – Apversti ženklai (gruodžio 5 d.)

> **Sąlyga:** Grinčas apsuko kelio rodykles į priešingą pusę. Užduotis: veikėjui palietus apverstą ženklą, valdymas kelioms sekundėms susikeičia: kairė tampa dešine, o dešinė – kaire.

**Failas:** [`js/trukdziai/04-apversti-zenklai.js`](../js/trukdziai/04-apversti-zenklai.js)

- Penkiose takų sankryžose stovi kelio rodyklės („Kaimelis“, „Ežeras“, „Ledo uolos“, „Eglė“). Grinčas jas **apsuko** – kiekviena rodo priešingai, nei yra vieta, o ant stulpo matyti žalias Grinčo įbrėžimas.
- Palietus rodyklę, ji apsisuka aplink stulpą, o elfo **valdymas 5 sekundėms susikeičia: kairė tampa dešine, dešinė – kaire**. Tai veikia ir klaviatūra, ir pirštu valdant telefone.
- Kol valdymas sukeistas, viršuje rodomas ženkliukas „⇄ Kairė ↔ dešinė“ su likusiomis sekundėmis; pasibaigus pasigirsta garsas ir pranešimas.
- Tas pats ženklas dar 4 s po to nesuveikia, kad elfas nebūtų įkalintas.
- Rodyklės pažymėtos mini žemėlapyje rudais taškeliais.

## Nr. 5 – Užrakinti vartai (gruodžio 6 d.)

> **Sąlyga:** Grinčas paslėpė tris rakto dalis. Užduotis: vartai atsidaro tik surinkus visas tris dalis.

**Failas:** [`js/trukdziai/05-uzrakinti-vartai.js`](../js/trukdziai/05-uzrakinti-vartai.js)

- Į **Grinčo kaminų slėnį** (ten dvi šukės, o vėliau ir įėjimas į Grinčo olą) veda vieninteliai vartai su žalia Grinčo spyna. Slėnio rytinis pakraštys uždarytas, todėl vartų apeiti neįmanoma.
- Grinčas paslėpė tris aukso rakto dalis:
  - **galvutę** – miške;
  - **kotą** – Ledo uolose, po varvekliais;
  - **barzdelę** – už ežero, rytiniame krante.
- Dalys mini žemėlapyje nerodomos; jas išduoda tik silpnas švytėjimas tamsoje ir retas žybtelėjimas.
- Prie užrakintų vartų elfas sužino, kiek dalių jau turi ir kur ieškoti likusių. Ant spynos šviečia tiek aukso lizdelių, kiek dalių surinkta.
- Priėjus su **visomis trimis dalimis**, raktas susideda, pasigirsta skambesys, ir vartų grotos pakyla.
- Mini žemėlapyje vartai rodomi raudonai, kol užrakinti, ir žaliai, kai atidaryti. Treniruojant kitas išdaigas vartai jau atidaryti.

## Nr. 6 – Lūžtantis ledas (gruodžio 7 d.)

> **Sąlyga:** Grinčas palieka pėdsakus ant ledo. Užduotis: saugu eiti tik žaliais Grinčo pėdsakais, o kitur ledas lūžta.

**Failas:** [`js/trukdziai/06-luztantis-ledas.js`](../js/trukdziai/06-luztantis-ledas.js)

- Užšalusio ežero ledas suplonėjo. Grinčas perėjo ežerą ir paliko **žalius pėdsakus** nuo vakarų kranto iki didžiosios salelės ir toliau iki mažosios. Ant abiejų salelių guli šukės.
- Ežeras padalytas į 44 px langelius. Ant pėdsakų ledas laiko, o kitur per 0,55 s **sutraška** (matomi įtrūkimai, girdisi traškesys) ir **lūžta**.
- Įlūžęs elfas nugrimzta, atsiduria vakarų krante, o laikrodis peršoka **3 minutes**.
- Pramušta eketė po 7 s vėl užšąla. Grįžus ant pėdsakų laiku, įtrūkimai pamažu užsitraukia.

## Nr. 7 – Netikros šukės (gruodžio 8 d.)

> **Sąlyga:** Grinčas sumaišė šukes. Užduotis: paimta netikra šukė pavirsta anglimi, o šalia pasirodo raštelis su užuomina apie tai, kas nutiko prieš 50 metų.

**Failas:** [`js/trukdziai/07-netikros-sukes.js`](../js/trukdziai/07-netikros-sukes.js)

- Tarp 12 tikrų šukių Grinčas išbarstė penkias **užkerėtas anglis**, kurios atrodo kaip šukės.
- Kaip atskirti:
  - netikros šukės blyškesnės, šaltesnės žalsvai sidabrinės spalvos, **nemirksi ir neskamba**;
  - tikros kas kelias akimirkas **sužiba** keturkampe žvaigždute, o arti jų girdisi tylus skambesys.
- Paėmus netikrą šukę, Grinčas nusijuokia, ji **virsta anglimi** (juoda, dar ruseni), neįskaičiuojama, o laikrodis peršoka **3 minutes**.
- Šalia anglies ant sniego atsiranda **pageltęs raštelis**. Priėjus jo tekstas parodomas užrašų lange. Penki rašteliai – vis kita istorijos apie tai, **kas nutiko prieš 50 metų**, dalis: kodėl Grinčas nebeateina į Kalėdų Senelio dirbtuves ir kodėl vietoj dovanos gavo anglį. Taip žaidimas palaipsniui atskleidžia Grinčo paslaptį, kuri baigiasi Nr. 19 nuotrauka ir Nr. 21 laišku.
- Kaimelyje, prie mėlynstogio namo, stovi lentelė su patarimu, kaip atskirti tikras šukes.
- Mini žemėlapyje rodomos visos šukės, todėl ir ten tikrų nuo netikrų neatskirsi.

## Nr. 8 – Pūga (gruodžio 9 d.)

> **Sąlyga:** Grinčas sukėlė pūgą, kuri užpusto kelią. Užduotis: pūgos metu ant kelio atsiranda sniego kauburiai, kuriuos reikia peršokti.

**Failas:** [`js/trukdziai/08-puga.js`](../js/trukdziai/08-puga.js) (šuolis – [`js/player.js`](../js/player.js))

- Šiai išdaigai elfas išmoko **šokti**: tarpo klavišas, o telefone – mygtukas **„Šokti“**. Šuolis trunka ~0,55 s, o ore elfas neklimpsta ir praskrenda pro žemas kliūtis.
- Kas 42–58 s Grinčas sukelia **pūgą**. Prieš ją 3 s stiprėja vėjas (garsas, migla, ženkliukas „Artėja pūga“). Pati pūga trunka 18 s: ekraną dengia skersai lekiantis sniegas ir balta migla, o elfo žibintas šviečia silpniau.
- Pūgos metu kas 1,6 s ant **tako priešais elfą** (ten, kur jis eina) iškyla **sniego kauburys** – penkių sniego kuprų volas skersai viso tako. Kauburio neperžengsi, jį reikia **peršokti**. Vienu metu jų būna iki 9.
- Apeiti sunku: pūgos metu šalia takų sniegas gilus, ir elfas ten juda lėčiau (×0,6).
- Kauburiai matomi ir mini žemėlapyje. Pūgai nurimus, jie per 5 s sulyginami.

## Nr. 9 – Žalias rūkas (gruodžio 10 d.)

> **Sąlyga:** Grinčas leidžia žalią rūką. Užduotis: jei veikėjas patenka į rūką, jis teleportuojamas į žaidimo pradžią.

**Failas:** [`js/trukdziai/09-zalias-rukas.js`](../js/trukdziai/09-zalias-rukas.js)

- Keturi Grinčo kaminai slėnyje kas 4,4 s išpučia žalio rūko debesį, kuris lėtai slenka per slėnį ir plečiasi. Dar vienas debesis klaidžioja skersai slėnio.
- Prieš pūsdamas kaminas sekundę **dreba, šnypščia ir spjaudo žalias kibirkštis** – tai įspėjimas.
- Palietęs rūką elfas **pasiklysta**: ekranas sužaliuoja, ir elfas atsiduria **pradžioje** – kaimelyje.
- Rūkas švyti tamsoje ir matomas mini žemėlapyje.

## Nr. 10 – Šikšnosparniai (gruodžio 11 d.)

> **Sąlyga:** Šviesos bijantys šikšnosparniai saugo kelią olose. Užduotis: juos galima nubaidyti tik paėmus žibintą, kuris dega ribotą laiką.

**Failai:** [`js/trukdziai/10-siksnosparniai.js`](../js/trukdziai/10-siksnosparniai.js), olos žemėlapis – [`js/cave.js`](../js/cave.js)

- Šiai išdaigai atsirado **Grinčo ola** – nauja požeminė žemėlapio dalis. Į ją patenkama pro angą Grinčo kaminų slėnio uoloje (už užrakintų vartų, Nr. 5). Olą sudaro urvai, salės, stalagmitai ir šviečiantys ledo kristalai. Oloje labai tamsu ir nesninga, o olos gilumoje, **Grinčo guolyje**, guli dvyliktoji šukė.
- Urvuose kabo **keturios šikšnosparnių kolonijos** (po 6). Tamsoje matosi tik jų raudonos akys, o mini žemėlapyje kolonijos pažymėtos raudonai.
- Prisiartinus **be šviesos**, šikšnosparniai pakyla ir puola: įkandę apsvaigina elfą ir **stumia jį atgal**, todėl pro koloniją nepraeisi.
- Prie olos įėjimo stovi **žibintų stovas**. Paspaudus „Paimti žibintą“ (E arba mygtukas), žibintas **dega 40 sekundžių**:
  - elfo šviesa oloje sustiprėja;
  - šviesos bijantys šikšnosparniai **išsilaksto** į tamsius kampus ir ten tūno, kol šviesa nutolsta.
- Kai lieka 8 s, pasirodo įspėjimas, o paskutines sekundes liepsna mirgėja. Užgesus naują žibintą galima pasiimti prie stovo. Viršuje rodomas likęs degimo laikas.

## Nr. 11 – Ledo kerai (gruodžio 12 d.)

> **Sąlyga:** Grinčas užkerėjo eglių mišką. Užduotis: veikėjui praeinant, eglės sustingsta į ledą ir paleidžia aštrias ledo adatas.

**Failas:** [`js/trukdziai/11-ledo-kerai.js`](../js/trukdziai/11-ledo-kerai.js)

- Eglių miške prie takų Grinčas užkerėjo iki 14 eglių. Jas išduoda melsvi žiburėliai šakose – atidus žaidėjas jas pastebi iš anksto.
- Elfui priartėjus (~90 px), eglė per 0,7 s **sustingsta į ledą**: ją apgaubia permatomas ledo apvalkalas su spygliais, pasigirsta ledo traškesys.
- Tada eglė į visas puses paleidžia **10 aštrių ledo adatų**. Jos skrieja iki 270 px ir šviečia tamsoje.
- Pataikiusi adata apsvaigina elfą, atstumia jį skrydžio kryptimi ir atima **2 minutes**.
- Sustingusi eglė po 6 s pradeda tirpti, o po 10 s vėl laukia praeivio. Taip pat galima prabėgti greitai arba eglę apeiti kitu taku.

## Nr. 12 – Sniego seniai sargai (gruodžio 13 d.)

> **Sąlyga:** Sargas su mįsle. Sniego senis užtveria kelią ir užduoda klausimą apie Kalėdas. Užduotis: teisingai atsakius jis pasitraukia, o neteisingai atsakius veikėjas grąžinamas atgal į žaidimo pradžią.

**Failas:** [`js/trukdziai/12-sniego-seniai-sargai.js`](../js/trukdziai/12-sniego-seniai-sargai.js)

- Grinčas pastatė du sniego senius sargus su žaliais šalikais:
  - **kanjono sargą** – Ledo uolų angoje, tarp dviejų sniego plytų sienų;
  - **olos sargą** – milžiną, užtveriantį siaurą Grinčo olos urvą.
- Kol sargas laukia, virš jo mirksi klaustukas, o mini žemėlapyje jis pažymėtas balta žalio kontūro dėmele.
- Priėjus prie sargo atsidaro langas su jo piešiniu, **klausimu apie Kalėdas** ir **trimis atsakymais** (pele, pirštu arba klavišais 1–3). Atsakymų tvarka kaskart kita.
- 12 klausimų apie lietuviškas Kūčių ir Kalėdų tradicijas: dvylika patiekalų, šienas po staltiese, kūčiukai su aguonų pienu, šiaudo traukimas, Trys Karaliai, Kelrodė žvaigždė ir kt.
- **Teisingai** atsakius, sargas nuslenka į šalį ir kelias atsiveria.
- **Neteisingai** atsakius, Grinčas nusijuokia, o elfas **grąžinamas į žaidimo pradžią** – kaimelį. Kitą kartą tas pats sargas užduos kitą klausimą.
- Pasaulio šiaurinis ir vakarinis pakraščiai uždaryti, kad sargų nebūtų galima apeiti palei kraštą.

## Nr. 13 – Pikti pingvinai (gruodžio 14 d.)

> **Sąlyga:** Kalėdų Senelis per Kalėdas pamiršo pingvinus. Užduotis: pingvinai puola veikėją, kol šis neatiduoda jiems dovanos – dalies surinktų taškų.

**Failai:** [`js/trukdziai/13-pikti-pingvinai.js`](../js/trukdziai/13-pikti-pingvinai.js), taškų sistema – [`js/taskai.js`](../js/taskai.js)

- Šiai išdaigai žaidime atsirado **taškai**:
  - šukė – +100;
  - įveiktas sniego senis – +50;
  - rakto dalis – +25;
  - po visą žemėlapį ir olą išbarstytos **saldainių lazdelės** – po +10.

  Taškai rodomi viršutinėje juostoje ir pabaigos lange.
- Prie ežero vakarinio kranto, ten, kur prasideda kelias per ledą, gyvena **septynių pingvinų kolonija**. Jie supykę, kad Kalėdų Senelis juos pamiršo.
- Elfui priartėjus, pikti pingvinai (su raudonais šauktukais) krypuoja jo link ir **kapoja snapais**: atstumia, apsvaigina ir nugvelbia po 5 taškus. Toli nuo kolonijos jie nesivaiko.
- Jie nesiliauja, kol elfas **neatiduoda dovanos**. Mygtukas „Dovanoti pingvinams N tšk.“ (E) atiduoda **ketvirtadalį surinktų taškų**, bet ne mažiau kaip 20. Jei taškų trūksta, pingvinai pasiunčia rinkti saldainių lazdelių.
- Gavę dovaną, pingvinai užsideda **raudonas Kalėdų kepurėles**, šokinėja iš džiaugsmo, šalia jų atsiranda dovanų dėžutė, ir jie daugiau nepuola.

## Nr. 14 – Grinčo juokas (gruodžio 15 d.)

> **Sąlyga:** Grinčas garsiai juokiasi iš savo olos. Užduotis: iš dangaus krenta didelės raidės „CHA CHA CHA“, kurios yra kliūtys, ir nuo jų reikia išsisukti.

**Failas:** [`js/trukdziai/14-grinco-juokas.js`](../js/trukdziai/14-grinco-juokas.js)

- Kas 22–30 s iš Grinčo olos pasigirsta garsus **juokas**, o ekrano viršuje sudreba užrašas „CHA CHA CHA!“.
- Iš dangaus krenta **devynios didelės žalios raidės** C-H-A C-H-A C-H-A. Jos išsirikiuoja eile skersai elfo kelio, šiek tiek priešais jį, ir skaitosi iš kairės į dešinę.
- Kiekviena raidė krenta 1,15 s, o didėjantis **šešėlis** ant sniego rodo, kur ji nukris. Raidės krenta viena po kitos, todėl reikia greitai išsisukti.
- Pataikiusi raidė **apsvaigina** elfą ir jį atstumia.
- Nukritusios raidės 8 s guli ant žemės kaip **kliūtys** ir užtveria kelią, paskui subyra į žalias skeveldras. Raidės nekrenta ant medžių, namų, uolų ir ežero.
- Oloje Grinčo juoko negirdėti.

## Nr. 15 – Užburtos eglės (gruodžio 16 d.)

> **Sąlyga:** Grinčas užbūrė eglutes ir užrakino kelią per mišką. Užduotis: eglių lemputės sumirksi tam tikra tvarka, o veikėjas turi tą tvarką atsiminti ir paliesti egles ta pačia seka. Kiekvieną kartą seka pailgėja viena egle, o suklydus viskas prasideda iš naujo.

**Failas:** [`js/trukdziai/15-uzburtos-egles.js`](../js/trukdziai/15-uzburtos-egles.js)

- Pietvakarių miško kampą, kuriame guli šukė, Grinčas aptvėrė **užburta eglaičių gyvatvore**, o kelią per ją užrakino violetiniu **magišku skydu**. Gyvatvorė siekia pasaulio kraštus, todėl jos neapeisi.
- Šalia, miško aikštelėje, stovi **keturios užburtos eglės** su raudonomis, geltonomis, mėlynomis ir rožinėmis lemputėmis. Po kiekviena eglė yra tos pačios spalvos ratas – ten egles ir reikia paliesti.
- Priėjus eglės **sumirksi tam tikra tvarka**: kiekviena užsidega ryškiai, nušviečia aplinką ir suskamba savo nata. Tada egles reikia **paliesti ta pačia seka** – įeiti į spalvotą ratą po egle.
- **Kas raundą seka pailgėja viena egle**: 2 → 3 → 4. Pradžia lieka ta pati, prie jos prisideda nauja eglė.
- **Suklydus** Grinčas nusijuokia, o **viskas prasideda iš naujo** – nuo naujos 2 eglių sekos.
- Įveikus visus tris raundus skydas dingsta, kelias per mišką atsiveria, o elfas gauna +50 taškų.
- Viršuje rodoma, ar dabar reikia įsiminti seką, ar ją kartoti, ir kiek eglių jau paliesta.
- Ledo kerų (Nr. 11) eglės prie šios aikštelės neparenkamos, kad išdaigos viena kitai netrukdytų.

## Nr. 16 – Sugadintos dovanos (gruodžio 17 d.)

> **Sąlyga:** Veikėjas turi nunešti dovaną iki lygio pabaigos. Užduotis: kas kelias sekundes dovana sunkėja, todėl veikėjas juda vis sunkiau.

**Failas:** [`js/trukdziai/16-sugadintos-dovanos.js`](../js/trukdziai/16-sugadintos-dovanos.js)

- Grinčas pagrobė Kalėdų Senelio **dovaną didžiajai eglei**, apšlakstė ją žaliais kerais ir numetė **Ledo uolų kanjono gale**. Žemėlapyje ji mirksi raudonai ir geltonai.
- **Be dovanos po egle žvaigždės sudėti negalima.** Dovana turi būti nunešta iki eglės aikštėje (lygio pabaigos), net jei visos 12 šukių jau surinktos.
- „Pakelti dovaną“ (E) – elfas iškelia ją virš galvos. **Kas 3 sekundes dovana sunkėja 1 kg**, ir elfas juda vis lėčiau: kiekvienas kilogramas atima 6,5 % greičio, iki 40 %.
  - Sunkėjant dovana didėja ir smenga žemyn, o elfas pradeda prakaituoti.
  - Viršuje rodomas dovanos svoris ir elfo greitis.
- Dovaną galima **padėti** (E) – padėta ji nebesunkėja, bet ir nelengvėja. Tai pravartu, kai reikia, pavyzdžiui, nubėgti iki šukės.
- **Smūgis** (varveklis, anglis, pingvinas…) **išmuša dovaną iš rankų**. Jei elfą kur nors perkelia (rūkas, sargas, lūžęs ledas), dovana lieka gulėti ten, kur jis buvo.
- Atnešus dovaną iki eglės, ji padedama po šakomis, o elfas gauna +50 taškų.

## Nr. 17 – Lavina (gruodžio 18 d.)

> **Sąlyga:** Nuo kalno ima riedėti dideli eglutės žaisliukai. Užduotis: jie atšoka nuo kliūčių, o pataikę į veikėją atima jam gyvybę.

**Failas:** [`js/trukdziai/17-lavina.js`](../js/trukdziai/17-lavina.js)

- Šiai išdaigai elfas gauna **tris gyvybes** – jos rodomos širdelėmis viršutinėje juostoje.
- Kai elfas yra Eglių miške, nuo **Ledo uolų skardžio** (kalno) į pietus ima riedėti **dideli stikliniai eglutės žaisliukai** įvairiomis spalvomis, su auksinėmis kepurėlėmis ir juostelėmis. Kas 2–4 s nurieda vienas, o kas 32–40 s – visa **lavina**: dunda žemė, sudreba vaizdas ir iškart pajuda septyni žaisliukai.
- Žaisliukai riedėdami greitėja ir **atšoka nuo medžių, uolų ir namų**, apsukdami juos iš šono, o atsitrenkę skambteli. Jų kontūrai matomi ir pro eglių šakas.
- Pataikęs žaisliukas sudūžta, nustumia elfą ir **atima vieną gyvybę**; ekranas trumpam paraudonuoja. Per žaisliuką galima **peršokti** (tarpas).
- **Karštas šokoladas** – keturi garuojantys puodeliai miške – grąžina vieną gyvybę. Visi keturi pasiekiami einant nuo pradžios (tai patikrinta paieška žemėlapio tinklelyje su tikrais susidūrimais). Išgertas puodelis vėl prisipildo po minutės.
- **Netekus visų gyvybių žaidimas baigiasi** („Lavina nušlavė Žiburėlį!“).

## Nr. 18 – Grinčo šuo (gruodžio 19 d.)

> **Sąlyga:** Šuo eina veikėjo pėdsakais. Užduotis: kuo ilgiau veikėjas stovi vietoje, tuo arčiau prieina šuo, todėl reikia nuolat judėti. Priėjęs šuo pagriebia veikėjo batą ir nubėga. Be bato veikėjas eina lėčiau, kol jo neatgauna.

**Failas:** [`js/trukdziai/18-grinco-suo.js`](../js/trukdziai/18-grinco-suo.js)

- Praėjus kiek laiko nuo žaidimo pradžios, Grinčo šuo **Kudlius** (kudlotas, su žaliu antkakliu) užuodžia elfo pėdsakus ir pasirodo jais už ~560 px.
- Šuo eina **tiksliai elfo pėdsakais**: visais vingiais ir ratais, o ne tiesiai. Žalsvi taškeliai ant sniego rodo, kuriuos pėdsakus jis uosto.
  - Šuo eina 100 px/s greičiu, o elfas bėga 175 px/s. Todėl **kol elfas juda, šuo atsilieka, o kai stovi (ar klampoja pusnimis), vis artėja**.
  - Viršuje rodomas atstumas iki šuns pėdsakais (metrais).
- Priėjęs šuo **pagriebia batą** ir nubėga į šalį. Be bato (su raudona kojine) elfas **eina 35 % lėčiau**.
- Batą atgauti galima **paliečiant šunį**. Pirmus du kartus jis pabėga – mano, kad žaidžiat. Atgavęs batą elfas gauna +25 taškų, o šuo nubėga pas Grinčą ir po 30–40 s vėl užuodžia pėdsakus.
- Jei elfą kas nors perkelia (rūkas, ledas, sargas) arba jis įeina į olą, pėdsakai nutrūksta: šuo pasimeta ir turi juos užuosti iš naujo.

## Nr. 19 – Pagreitintas laikrodis (gruodžio 20 d.)

> **Sąlyga:** Grinčas užbūrė laikrodį, ir šis ėmė skubėti, todėl žaidimo laikas bėga dvigubai greičiau. Užduotis: veikėjas turi surasti laikrodį ir atidaryti jo langelį, kad jį pataisytų, o viduje randa nuotrauką su Kalėdų Seneliu ir Grinču, darytą prieš 50 metų.

**Failas:** [`js/trukdziai/19-pagreitintas-laikrodis.js`](../js/trukdziai/19-pagreitintas-laikrodis.js)

- Sniego laukų pietryčiuose stovi senas kaimelio **laikrodžio bokštas**. Grinčas jį užbūrė: ciferblatas švyti žaliai, rodyklės sukasi kaip pašėlusios, švytuoklė mosuoja, o **žaidimo laikas iki vidurnakčio bėga dvigubai greičiau**.
- Bokštą reikia **surasti pačiam**:
  - jį išduoda skubus **tiksėjimas** – kuo arčiau, tuo garsiau;
  - žaidžiantiems be garso po minutės bokštas ima mirksėti žemėlapyje.
- Priėjus siūloma **„Atidaryti laikrodžio langelį“** (E). Kerai nutrūksta, laikas vėl bėga įprastai, o pataisytos rodyklės rodo žaidimo laiką. Elfas gauna +50 taškų.
- **Langelio viduje** – sena, pageltusi **nuotrauka**: jaunas Kalėdų Senelis ir mažas Grinčas apsikabinę prie dirbtuvių, o kitoje pusėje užrašyta: „Dirbtuvėse. Prieš 50 metų.“ Nuotrauka nupiešta dialogo lange.
- Elfas nuotrauką pasiima (viršuje rodoma „📷 Sena nuotrauka“) – jos prireiks **finalinėje kovoje (Nr. 21)**.

## Nr. 20 – Pavogta šukė (gruodžio 21 d.)

> **Sąlyga:** Veikėjui radus šukę, ją pagriebia paslaptingas šešėlis ir pabėga. Užduotis: veikėjas turi vytis šešėlį, o pasivijęs pamato, kad tai ne Grinčas, o elfas, kuris šnabžda: „Kalėdų Senelis liepė jos neatiduoti.“

**Failas:** [`js/trukdziai/20-pavogta-suke.js`](../js/trukdziai/20-pavogta-suke.js)

- Kai elfas prieina prie šukės Sniego laukuose (prie kelio į Ledo uolas), iš priešingos pusės iššoka **paslaptingas šešėlis** – tamsi figūra su gobtuvu ir šviečiančiomis akimis. Jis **pagriebia šukę** ir su sukikenimu leidžiasi bėgti.
- Šešėlis bėga nuo elfo, vingiuodamas ir apeidamas medžius, uolas ir namus.
  - Iš pradžių jis **greitesnis už elfą** (250 px/s), bet bėgdamas **pavargsta** iki 105 px/s. Viršuje rodoma, kiek jam liko jėgų.
  - Jei elfas atsilieka per toli, šešėlis sustoja pailsėti ir laukia – jėgos pamažu grįžta.
  - Šukė šviečia jo rankose, o žemėlapyje šešėlis mirksi geltonai.
- **Pasivijus** paaiškėja, kad tai **ne Grinčas, o mažas elfas** tamsiu apsiaustu (nupieštas dialogo lange su pirštu prie lūpų). Jis šnabžda: **„Kalėdų Senelis liepė jos neatiduoti.“**
- Paklaustas kodėl, elfas paaiškina, kad, anot Senelio, šukes surinks tik tas, kuris nepasiduos. Tada **atiduoda šukę** ir perspėja saugotis Grinčo olos (užuomina apie finalinę kovą). Elfas gauna šukę ir +50 taškų.

## Nr. 21 – Finalinė kova (gruodžio 22 d.)

> **Sąlyga:** Grinčo oloje veikėjas susiduria su pačiu Grinču, kuris saugo paskutinę, dvyliktąją šukę. Užduotis: Grinčas puola naudodamas ankstesnius trukdžius (varveklius, anglis, žalią rūką, savo šunį), tačiau jo nugalėti neįmanoma. Kova baigiasi tik tada, kai veikėjas paduoda Grinčui rastą seną nuotrauką: Grinčas nuleidžia rankas, ir šalia šukės atsiveria dėžutė su jo laišku Kalėdų Seneliui.

**Failas:** [`js/trukdziai/21-finaline-kova.js`](../js/trukdziai/21-finaline-kova.js)

- **Grinčo guolyje** (Grinčo olos gale) stovi pats **Grinčas**. Prieš jį, po **žaliu kerų kupolu**, guli dvyliktoji šukė.
- Elfui įžengus į guolį, Grinčas sušunka „Paskutinė šukė – mano!“ ir ima **pulti paeiliui** (kas ~3 s), naudodamas ankstesnes išdaigas:
  1. **varvekliai** krenta nuo lubų aplink elfą – raudoni ratai ir šešėliai rodo, kur kris;
  2. **anglys** – Grinčas meta tris anglis su taikymu į priekį, kur elfas bėga;
  3. **žalias rūkas** išsiplečia ten, kur stovi elfas. Neišbėgus laiku, rūkas jį **išmeta prie guolio įėjimo**;
  4. **šuo Kudlius** (iš Nr. 18) išbėga iš guolio krašto ir puola elfą.
- **Grinčo nugalėti neįmanoma.** Bandant prasibrauti pro kupolą, elfą atmeta („Cha! Manęs nenugalėsi!“). Kova guolyje šiek tiek apšviesta, kad puolimai būtų matomi tamsoje.
- Be nuotraukos po kelių sekundžių pasirodo užuomina: „Gal jį sujaudintų kas nors iš praeities? Paieškok laikrodžio bokšte.“
- Turint **seną nuotrauką** iš laikrodžio bokšto (Nr. 19), priėjus siūloma **„Paduoti nuotrauką“** (E):
  1. Grinčas žiūri į nuotrauką, **nuleidžia rankas**, skydas užgęsta, o rūkas išsisklaido.
  2. Šalia šukės **atsiveria medinė dėžutė su jo laišku Kalėdų Seneliui**. Laiškas nupieštas dialogo lange.
  3. Elfas paima šukę ir laišką (+200 taškų). Grinčas lieka ramiai stovėti su nuotrauka rankose.
- Sudėjus visas šukes, pabaigos lange papasakojama, kad Kalėdų Senelis po egle rado Grinčo laišką, o kitą rytą dirbtuvėse atsirado dar viena kėdė – žalia.
- Treniruotėje nuotrauka duodama iš karto. Kitų išdaigų treniruotėse Grinčas jau taikus, kad netrukdytų.
