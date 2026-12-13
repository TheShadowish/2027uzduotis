# Grinčo išdaigų žurnalas

Nuo gruodžio 2 iki 22 dienos TECHIN Discord serveryje kas rytą paskelbiama nauja Grinčo išdaiga – naujas reikalavimas žaidimui. Čia aprašyta, kaip kiekviena išdaiga įgyvendinta „Dvylikoje šukių“, kuriame faile ji yra ir kaip ją išbandyti.

Kiekvieną išdaigą galima išbandyti atskirai: pradžios ekrane spausk **Grinčo kalendorius → Išbandyti**.

---

## Nr. 1 – Klampios pusnys (gruodžio 2 d.)

**Failas:** [`js/trukdziai/01-klampios-pusnys.js`](../js/trukdziai/01-klampios-pusnys.js)

- Grinčas supustė 15 gilių pusnių ant takų, miške ir laukuose.
- Pusnyje elfas klimpsta ir juda **dvigubai lėčiau** (greičio daugiklis 0,5).
- Įklimpus girdisi sniego girgždėjimas, kyla sniego dulkės, elfo kojas dengia sniegas, o pėdsakai būna gilesni.
- Pirmą kartą įklimpus pasirodo pranešimas; prie miško tako stovi įspėjamoji lentelė.
- Pusnis galima apeiti, todėl žaidėjas renkasi: trumpesnis kelias per pusnį ar ilgesnis aplinkui.

## Nr. 2 – Varvekliai (gruodžio 3 d.)

**Failas:** [`js/trukdziai/02-varvekliai.js`](../js/trukdziai/02-varvekliai.js)

- Ledo uolų kanjone ant uolos krašto kabo 15 varveklių.
- Kai elfas prieina po varvekliu, šis **sudreba** (traškesys, byrantis sniegas), o ant žemės didėjantis šešėlis rodo, kur jis nukris.
- Po 0,6 s varveklis krenta. Pataikęs jis apsvaigina elfą, atstumia jį ir prideda **5 minučių baudą**.
- Sudužęs varveklis per 6 s vėl priauga.
- Abi kanjono šukės guli po varvekliais, todėl pro juos reikia prabėgti, o ne stovėti.

## Nr. 3–5 (gruodžio 4–6 d.)

Dar neįgyvendinta.

## Nr. 6 – Pėdsakai ant ledo (gruodžio 7 d.)

**Failas:** [`js/trukdziai/06-pedsakai-ant-ledo.js`](../js/trukdziai/06-pedsakai-ant-ledo.js)

- Užšalusio ežero ledas suplonėjo. Grinčas perėjo ežerą ir paliko **žalsvus pėdsakus** nuo vakarų kranto iki didžiosios salelės ir toliau iki mažosios. Ant abiejų salelių guli šukės.
- Ežeras padalytas į 44 px langelius. Ant pėdsakų ledas laiko, o kitur per 0,55 s **sutraška** (matomi įtrūkimai, girdisi traškesys) ir **įlūžta**.
- Įlūžęs elfas nugrimzta, atsiduria vakarų krante, o laikrodis peršoka **3 minutes**.
- Pramušta eketė po 7 s vėl užšąla. Grįžus ant pėdsakų laiku, įtrūkimai pamažu užsitraukia.

## Nr. 7 – Sumaišytos šukės (gruodžio 8 d.)

**Failas:** [`js/trukdziai/07-sumaisytos-sukes.js`](../js/trukdziai/07-sumaisytos-sukes.js)

- Grinčas rado senelio Jono saldainių dėžutę su **1976 m. sudužusio stiklinio burbulo šukėmis** ir išbarstė penkias jų tarp tikrųjų žvaigždės šukių.
- Kaip atskirti:
  - netikros šukės blyškesnės, šaltesnės žalsvai sidabrinės spalvos, **nemirksi ir neskamba**;
  - tikros kas kelias akimirkas **sužiba** keturkampe žvaigždute, o arti jų girdisi tylus skambesys.
- Paėmus netikrą šukę, Grinčas nusijuokia, šukė subyra, ji neįskaičiuojama, o laikrodis peršoka **5 minutes**.
- Prie senelio Jono namo yra jo raštelis su užuomina.
- Mini žemėlapyje rodomos visos šukės, todėl ir ten tikrų nuo netikrų neatskirsi.

## Nr. 8 (gruodžio 9 d.)

Dar neįgyvendinta.

## Nr. 9 – Žalias rūkas (gruodžio 10 d.)

**Failas:** [`js/trukdziai/09-zalias-rukas.js`](../js/trukdziai/09-zalias-rukas.js)

- Keturi Grinčo kaminai slėnyje kas 4,4 s išpučia žalio rūko debesį, kuris lėtai slenka per slėnį ir plečiasi. Dar vienas debesis klaidžioja skersai slėnio.
- Prieš pūsdamas kaminas sekundę **dreba, šnypščia ir spjaudo žalias kibirkštis** – tai įspėjimas.
- Palietęs rūką elfas **pasiklysta**: ekranas sužaliuoja, ir elfas atsiduria **pradžioje** – kaimelyje.
- Rūkas švyti tamsoje ir matomas mini žemėlapyje.

## Nr. 10–21 (gruodžio 11–22 d.)

Dar neįgyvendinta.
