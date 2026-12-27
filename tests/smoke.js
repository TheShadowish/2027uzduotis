// Automatinė žaidimo patikra naršyklėje (Playwright + Chromium).
// Paleidimas:  node tests/smoke.js            (reikia įdiegto paketo „playwright“)
// Neprivaloma: node tests/smoke.js kelias/iki/ekrano_nuotraukų
//
// Patikrina, kad žaidimas pasileidžia be klaidų, kad galima laimėti ir pralaimėti,
// ir kad kiekviena įgyvendinta Grinčo išdaiga veikia taip, kaip aprašyta.
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const shots = process.argv[2] || null;
let failed = 0;
const G_TREE = { x: 1200, y: 1395 };

function check(name, ok, info = '') {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`);
  if (!ok) failed++;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 680 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + path.join(root, 'index.html'));
  await page.waitForTimeout(500);

  const wait = (ms) => page.waitForTimeout(ms);
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const shot = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
  const start = (nr) => ev((n) => G.debug.startGame(n), nr || 0);
  const place = (x, y) => ev(([a, b]) => { G.player.reset(a, b); }, [x, y]);
  const has = (nr) => ev((n) => !!G.D.get(n), nr);
  const G_START = (p) => Math.hypot(p.x - 1200, p.y - 1600) < 5;

  // --- Pradžia ---
  check('meniu rodomas', await ev(() => !document.getElementById('menu').hidden));
  await page.click('#btnPlay');
  await wait(1500);
  check('prieš žaidimą rodoma įžanginė scena', await ev(() => G.game.state === 'intro' && !document.getElementById('intro').hidden && document.getElementById('introText').textContent.length > 20));
  await page.keyboard.press('Space');
  await wait(300);
  check('įžangą galima praleisti klavišu (elfas nepašoka)', await ev(() => G.game.state === 'playing' && document.getElementById('intro').hidden && G.player.z === 0));
  const x0 = await ev(() => G.player.x);
  await page.keyboard.down('ArrowLeft');
  await wait(600);
  await page.keyboard.up('ArrowLeft');
  check('elfas juda klaviatūra', (await ev(() => G.player.x)) < x0 - 40);
  check('einant elfas žingsniuoja ir žiūri į šoną', await ev(() => G.player.walk > 3 && G.player.view === 'side' && G.player.face === -1));
  await page.keyboard.down('ArrowUp');
  await wait(400);
  await page.keyboard.up('ArrowUp');
  check('einant į viršų elfas atsisuka nugara', await ev(() => G.player.view === 'back'));
  check('laikrodis eina', (await ev(() => G.game.minutes)) > 0.5);
  await shot('01-pradzia');
  await page.keyboard.press('KeyP');
  await wait(150);
  check('P klavišas pristabdo žaidimą', await ev(() => G.game.state === 'paused'));
  check('pauzėje rodomas tikslų sąrašas', await ev(() => {
    const li = [...document.querySelectorAll('#goals li')];
    return !document.getElementById('goalsBox').hidden && li.length >= 6 && /šukes \(\d+\/12\)/.test(li[0].textContent) && li.some((x) => /vartus/.test(x.textContent));
  }));
  await page.keyboard.press('KeyP');
  await wait(150);
  check('P klavišas vėl paleidžia', await ev(() => G.game.state === 'playing'));

  // --- Dialogo langas ir veiksmo mygtukas ---
  await ev(() => {
    window.__pick = -1;
    G.dialog.open({ title: 'Testas', text: 'Kuris?', choices: [{ label: 'A', fn: () => (window.__pick = 0) }, { label: 'B', fn: () => (window.__pick = 1) }] });
  });
  const mins = await ev(() => G.game.minutes);
  await wait(300);
  check('dialogo metu laikrodis stovi', (await ev(() => G.game.minutes)) === mins && (await ev(() => G.game.state)) === 'dialog');
  await page.keyboard.press('Digit2');
  await wait(100);
  check('dialoge pasirenkama skaičiumi', await ev(() => window.__pick === 1 && G.game.state === 'playing'));

  // --- Nr. 1 Klampios pusnys ---
  if (await has(1)) {
    await start(1);
    const d = await ev(() => G.D.get(1).drifts[0]);
    check('Nr.1 pusnyje greitis perpus mažesnis', (await ev(([x, y]) => G.D.speed(x, y), [d.x, d.y])) <= 0.5);
    check('Nr.1 už pusnies greitis normalus', (await ev(([x, y]) => G.D.speed(x, y), [d.x, d.y - d.ry - 30])) === 1);
    await place(d.x - d.rx + 10, d.y);
    await page.keyboard.down('ArrowRight');
    await wait(500);
    const inX = await ev(() => G.player.x);
    await page.keyboard.up('ArrowRight');
    await place(d.x - d.rx + 10, d.y - d.ry - 60);
    await page.keyboard.down('ArrowRight');
    await wait(500);
    const outX = await ev(() => G.player.x);
    await page.keyboard.up('ArrowRight');
    const slow = inX - (d.x - d.rx + 10), fast = outX - (d.x - d.rx + 10);
    check('Nr.1 elfas pusnyje nueina mažiau', slow < fast * 0.7, `${slow.toFixed(0)} px pusnyje, ${fast.toFixed(0)} px už jos`);
    await place(d.x, d.y);
    await wait(100);
    check('Nr.1 elfas pažymėtas kaip įklimpęs', await ev(() => G.player.inDrift));
    await shot('02-pusnys');
  }

  // --- Nr. 2 Varvekliai ---
  if (await has(2)) {
    await start(2);
    const ic = await ev(() => { const i = G.D.get(2).icicles[3]; return { x: i.x, gy: i.gy }; });
    const before = await ev(() => G.game.penalty);
    await place(ic.x, ic.gy);
    await wait(700);
    check('Nr.2 varveklis dar dreba (krenta tik po sekundės)', await ev(() => G.D.get(2).icicles[3].state === 'shake'));
    await wait(900);
    const st = await ev(() => ({ pen: G.game.penalty, s: G.D.get(2).icicles[3].state }));
    check('Nr.2 varveklis nukrito ant elfo ir pridėjo baudą', st.pen > before, `bauda ${st.pen} min., būsena ${st.s}`);
    await shot('03-varvekliai');
  }

  // --- Taškai ---
  {
    await start(0);
    const c = await ev(() => { const c = G.score.candies[0]; return { x: c.x, y: c.y, n: G.score.candies.length }; });
    check('taškai: po žemėlapį išbarstyta saldainių lazdelių', c.n >= 30, String(c.n));
    await place(c.x, c.y + 6);
    await wait(150);
    check('taškai: saldainio lazdelė duoda 10 taškų', (await ev(() => G.score.value)) === 10);
    check('taškai: rodomi viršutinėje juostoje', await ev(() => document.getElementById('score').textContent.includes('10')));
  }

  // --- Grinčo ola ---
  {
    await start(5); // treniruotė: vartai uždaryti, bet į slėnį perkeliame tiesiai
    await place(1825, 175);
    await page.keyboard.down('ArrowUp');
    await wait(900);
    await page.keyboard.up('ArrowUp');
    await wait(400);
    const c = await ev(() => ({ x: G.player.x, y: G.player.y, zone: G.world.zoneAt(G.player.x, G.player.y), cam: G.debug.cam.x }));
    check('ola: pro angą elfas patenka į Grinčo olą', c.x > 2400 && c.zone === 'Grinčo ola' && c.cam > 2400, JSON.stringify(c));
    await page.keyboard.down('ArrowDown');
    await wait(700);
    await page.keyboard.up('ArrowDown');
    check('ola: urvo sienos neleidžia išeiti už olos', await ev(() => G.world.cave.walkable(G.player.x, G.player.y, 11)));
    await place(2510, 790);
    await page.keyboard.down('ArrowLeft');
    await page.keyboard.down('ArrowDown');
    await wait(900);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.up('ArrowDown');
    await wait(500);
    const o = await ev(() => ({ x: G.player.x, y: G.player.y }));
    check('ola: pro šviesią angą grįžtama į lauką', o.x < 2400 && o.y > 140, JSON.stringify(o));
    check('ola: dvyliktoji šukė guli Grinčo guolyje', await ev(() => G.shards.list.filter((s) => s.real && G.world.zoneAt(s.x, s.y) === 'Grinčo guolis').length === 1));
  }

  // --- Nr. 3 Anglių lietus ---
  if (await has(3)) {
    await start(3);
    const p3 = await ev(() => ({ x: G.player.x, y: G.player.y }));
    await ev(([x, y]) => G.D.get(3).throwAt(x + 60, y, 0.4), [p3.x, p3.y]);
    await wait(200);
    check('Nr.3 skrendanti anglis meta šešėlį', await ev(() => G.D.get(3).lumps.length === 1 && G.D.get(3).dim <= 0));
    await wait(500);
    const r3 = await ev(() => ({ dim: G.D.get(3).dim, smoke: G.D.get(3).smokes.length }));
    check('Nr.3 anglis sudūžta, kyla dūmai ir ekranas aptemsta', r3.dim > 2 && r3.smoke > 0, JSON.stringify(r3));
    await shot('03b-anglys');
    await wait(3300);
    check('Nr.3 po kelių sekundžių vėl šviesu', await ev(() => G.D.get(3).dim <= 0));
  }

  // --- Nr. 4 Apversti ženklai ---
  if (await has(4)) {
    await start(4);
    const sg = await ev(() => { const s = G.D.get(4).signs[0]; return { x: s.x, y: s.y }; });
    await place(sg.x, sg.y + 60);
    await page.keyboard.down('ArrowRight');
    await wait(400);
    await page.keyboard.up('ArrowRight');
    check('Nr.4 prieš ženklą rodyklė dešinėn veda į dešinę', (await ev(() => G.player.x)) > sg.x + 30);
    await place(sg.x, sg.y + 22);
    await wait(250);
    check('Nr.4 palietus apverstą ženklą valdymas susikeičia', await ev(() => G.D.get(4).flip > 4));
    await place(sg.x, sg.y + 60);
    await page.keyboard.down('ArrowRight');
    await wait(400);
    await page.keyboard.up('ArrowRight');
    check('Nr.4 rodyklė dešinėn dabar veda į kairę', (await ev(() => G.player.x)) < sg.x - 30);
    await shot('04b-zenklai');
    await ev(() => { G.D.get(4).flip = 0.05; });
    await wait(200);
    await place(sg.x, sg.y + 60);
    await page.keyboard.down('ArrowRight');
    await wait(400);
    await page.keyboard.up('ArrowRight');
    check('Nr.4 po kelių sekundžių valdymas vėl teisingas', (await ev(() => G.player.x)) > sg.x + 30);
  }

  // --- Nr. 5 Užrakinti vartai ---
  if (await has(5)) {
    await start(5);
    const tryEnter = async () => {
      await place(1600, 620);
      await page.keyboard.down('ArrowUp');
      await wait(900);
      await page.keyboard.up('ArrowUp');
      return ev(() => G.player.y);
    };
    check('Nr.5 be rakto vartai neįleidžia', (await tryEnter()) > 560);
    const edge = await ev(() => { G.player.reset(2376, 640); return null; });
    await page.keyboard.down('ArrowUp');
    await wait(700);
    await page.keyboard.up('ArrowUp');
    check('Nr.5 vartų neapeisi slėnio pakraščiu', (await ev(() => G.player.y)) > 560);
    const parts = await ev(() => G.D.get(5).parts.map((p) => ({ x: p.x, y: p.y })));
    for (const p of parts.slice(0, 2)) { await place(p.x, p.y + 6); await wait(120); }
    check('Nr.5 su dviem dalimis vartai vis dar užrakinti', (await tryEnter()) > 560 && (await ev(() => G.D.get(5).got)) === 2);
    await place(parts[2].x, parts[2].y + 6);
    await wait(120);
    check('Nr.5 surinktos visos trys rakto dalys', (await ev(() => G.D.get(5).got)) === 3);
    await place(1600, 620);
    await wait(300);
    check('Nr.5 su visomis dalimis vartai atsidaro', await ev(() => G.D.get(5).open));
    await shot('05b-vartai');
    check('Nr.5 pro atidarytus vartus galima įeiti', (await tryEnter()) < 500);
  }

  // --- Nr. 8 Pūga ---
  if (await has(8)) {
    await start(8);
    await ev(() => { G.D.get(8).start(true); });
    await wait(300);
    check('Nr.8 pūga prasidėjo', await ev(() => G.D.get(8).storm));
    // kauburys skersai tako tarp (1200,1250) ir (1150,900)
    await ev(() => { const d = G.D.get(8); for (const m of d.mounds) d.removeMound(m); d.mounds = []; d.spawnT = 99; d.addMound(1179, 1100, Math.atan2(-350, -50)); });
    await place(1186, 1170);
    await page.keyboard.down('ArrowUp');
    await wait(900);
    await page.keyboard.up('ArrowUp');
    check('Nr.8 kauburys užtveria taką', (await ev(() => G.player.y)) > 1115);
    await shot('08b-puga');
    await place(1186, 1170);
    await page.keyboard.down('ArrowUp');
    await wait(160);
    await page.keyboard.press('Space');
    await wait(800);
    await page.keyboard.up('ArrowUp');
    check('Nr.8 per kauburį galima peršokti', (await ev(() => G.player.y)) < 1080, String(await ev(() => G.player.y)));
    await ev(() => { G.D.get(8).spawnT = 0; });
    await wait(1800);
    check('Nr.8 pūgos metu kauburiai atsiranda patys', (await ev(() => G.D.get(8).mounds.length)) >= 2);
    await ev(() => { G.D.get(8).t = 0.05; });
    await wait(5800);
    check('Nr.8 pūgai praėjus kauburiai išnyksta', await ev(() => !G.D.get(8).storm && G.D.get(8).mounds.length === 0 && !G.world.circles.some((c) => c.mound)));
  }

  // --- Nr. 10 Šikšnosparniai ---
  if (await has(10)) {
    await start(10);
    // be žibinto: einant urvu link pirmos kolonijos (2640,528) šikšnosparniai neleidžia praeiti
    const walkUp = async () => {
      await place(2700, 660);
      await page.keyboard.down('ArrowUp');
      await page.keyboard.down('ArrowLeft');
      await wait(450);
      await page.keyboard.up('ArrowLeft');
      await wait(1900);
      await page.keyboard.up('ArrowUp');
      return ev(() => ({ y: G.player.y, hits: G.D.get(10).hits, attack: G.D.get(10).bats.filter((b) => b.state === 'attack').length }));
    };
    const r1 = await walkUp();
    check('Nr.10 be žibinto šikšnosparniai puola ir atstumia', r1.hits > 0 && r1.attack > 0 && r1.y > 500, JSON.stringify(r1));
    await shot('10b-siksnosparniai');
    await place(2490, 790);
    await wait(150);
    check('Nr.10 prie stovo siūloma paimti žibintą', await ev(() => !document.getElementById('btnAct').hidden && /žibint/i.test(document.getElementById('btnAct').textContent)));
    await page.click('#btnAct');
    await wait(100);
    check('Nr.10 žibintas dega', await ev(() => G.D.get(10).burn > 30));
    await ev(() => { const d = G.D.get(10); d.hits = 0; for (const b of d.bats) { b.state = 'roost'; b.x = b.hx; b.y = b.hy; b.cool = 0; } });
    const r2 = await walkUp();
    check('Nr.10 su žibintu šikšnosparniai pabėga ir elfas praeina', r2.hits === 0 && r2.y < 480 && (await ev(() => G.D.get(10).bats.some((b) => b.state === 'flee'))), JSON.stringify(r2));
    await shot('10c-zibintas');
    await ev(() => { G.D.get(10).burn = 0.05; });
    await wait(200);
    check('Nr.10 žibintas dega ribotą laiką', await ev(() => G.D.get(10).burn === 0));
  }

  // --- Nr. 11 Ledo kerai ---
  if (await has(11)) {
    await start(11);
    const n11 = await ev(() => G.D.get(11).trees.length);
    check('Nr.11 miške yra užkerėtų eglių', n11 >= 8, String(n11));
    const e = await ev(() => { const t = G.D.get(11).trees[0]; return { x: t.x, y: t.y }; });
    await place(e.x + 70, e.y + 20);
    await wait(250);
    check('Nr.11 priartėjus eglė stingsta į ledą', await ev(() => G.D.get(11).trees[0].state === 'freezing'));
    await wait(650);
    check('Nr.11 sustingusi eglė paleidžia ledo adatas', await ev(() => G.D.get(11).trees[0].state === 'frozen' && G.D.get(11).needles.length > 0));
    await shot('11b-ledo-kerai');
    const pen0 = await ev(() => G.game.penalty);
    await ev(([x, y]) => { const d = G.D.get(11); d.needles = [{ x: x - 30, y: y - 16, a: 0, dist: 0 }]; G.player.blink = 0; }, [e.x + 70, e.y + 20]);
    await place(e.x + 70, e.y + 20);
    await wait(300);
    check('Nr.11 ledo adata apsvaigina ir atima 2 min.', (await ev(() => G.game.penalty)) === pen0 + 2);
  }

  // --- Nr. 12 Sniego seniai sargai ---
  if (await has(12)) {
    await start(12);
    const walkNorth = async () => {
      await place(1030, 580);
      await page.keyboard.down('ArrowUp');
      await wait(900);
      await page.keyboard.up('ArrowUp');
    };
    await walkNorth();
    const q1 = await ev(() => ({ open: G.dialog.isOpen(), n: document.querySelectorAll('#dlgBtns button').length, cur: G.D.get(12).current && G.D.get(12).current.correct }));
    check('Nr.12 sniego senis užtveria kelią ir užduoda klausimą su 3 atsakymais', q1.open && q1.n === 3, JSON.stringify(q1));
    await shot('12b-sargas');
    await page.keyboard.press('Digit' + (((q1.cur + 1) % 3) + 1)); // neteisingas atsakymas
    await wait(1200);
    const back = await ev(() => ({ x: G.player.x, y: G.player.y, open: G.dialog.isOpen() }));
    check('Nr.12 neteisingai atsakius elfas grąžinamas į pradžią', !back.open && G_START(back), JSON.stringify(back));
    await ev(() => { G.D.get(12).cool = 0; });
    await walkNorth();
    const q2 = await ev(() => G.dialog.isOpen() && G.D.get(12).current.correct);
    await page.keyboard.press('Digit' + (q2 + 1)); // teisingas atsakymas
    await wait(1300);
    await page.keyboard.down('ArrowUp');
    await wait(900);
    await page.keyboard.up('ArrowUp');
    const pass = await ev(() => ({ y: G.player.y, passed: G.D.get(12).guards[0].passed, open: G.dialog.isOpen() }));
    check('Nr.12 teisingai atsakius sargas pasitraukia ir kelias atviras', pass.passed && !pass.open && pass.y < 440, JSON.stringify(pass));
    check('Nr.12 sargų klausimų yra bent 10', (await ev(() => G.D.get(12).questions.length)) >= 10);
  }

  // --- Nr. 13 Pikti pingvinai ---
  if (await has(13)) {
    await start(13);
    await ev(() => G.score.add(100));
    await place(1440, 1250);
    await wait(2500);
    const r13 = await ev(() => ({ pecks: G.D.get(13).pecks, score: G.score.value }));
    check('Nr.13 pikti pingvinai puola ir nugvelbia taškų', r13.pecks > 0 && r13.score < 100, JSON.stringify(r13));
    await shot('13b-pingvinai');
    const label = await ev(() => document.getElementById('btnAct').hidden ? '' : document.getElementById('btnAct').textContent);
    check('Nr.13 siūloma dovanoti pingvinams dalį taškų', /Dovanoti pingvinams \d+ tšk/.test(label), label);
    const before = await ev(() => ({ s: G.score.value, gift: G.D.get(13).giftSize() }));
    await page.keyboard.press('KeyE');
    await wait(150);
    const after = await ev(() => ({ s: G.score.value, gifted: G.D.get(13).gifted, pecks: G.D.get(13).pecks }));
    check('Nr.13 dovana – ketvirtadalis taškų (bent 20), pingvinai nurimsta', after.gifted && after.s === before.s - before.gift && before.gift >= 20, JSON.stringify([before, after]));
    await ev(() => { G.player.blink = 0; });
    await place(1500, 1200);
    await wait(1500);
    check('Nr.13 gavę dovaną pingvinai nebepuola', (await ev(() => G.D.get(13).pecks)) === after.pecks);
    await shot('13c-pingvinai-laimingi');
  }

  // --- Nr. 14 Grinčo juokas ---
  if (await has(14)) {
    await start(14);
    const made = await ev(() => G.D.get(14).laugh());
    check('Nr.14 Grinčas juokiasi – krenta raidės C-H-A', made >= 6 && (await ev(() => G.D.get(14).letters.map((l) => l.ch).join('').includes('CHA'))), String(made));
    await wait(600);
    await shot('14a-krenta');
    await wait(1400);
    const r14 = await ev(() => ({ down: G.D.get(14).letters.filter((l) => l.state === 'down').length, cols: G.world.circles.filter((c) => c.letter).length }));
    check('Nr.14 nukritusios raidės tampa kliūtimis', r14.down >= 6 && r14.cols === r14.down, JSON.stringify(r14));
    await shot('14b-raides');
    // raidė, krentanti tiesiai ant elfo, apsvaigina
    await ev(() => { G.player.blink = 0; const p = G.player; G.D.get(14).letters.push({ ch: 'A', x: p.x, y: p.y, t: 0.9, state: 'fall', life: 8, rot: 0, c: null }); });
    await wait(400);
    check('Nr.14 krentanti raidė apsvaigina elfą', (await ev(() => G.D.get(14).hits)) >= 1);
    await ev(() => { for (const l of G.D.get(14).letters) if (l.state === 'down') l.life = 0.01; });
    await wait(1200);
    check('Nr.14 po kurio laiko raidės subyra', await ev(() => !G.world.circles.some((c) => c.letter)));
  }

  // --- Nr. 15 Užburtos eglės ---
  if (await has(15)) {
    await start(15);
    const tryGate = async () => {
      await place(560, 1362);
      await page.keyboard.down('ArrowLeft');
      await wait(700);
      await page.keyboard.up('ArrowLeft');
      return ev(() => G.player.x);
    };
    check('Nr.15 kelias per mišką užrakintas', (await tryGate()) > 520);
    check('Nr.15 gyvatvorės neapeisi pakraščiu', await ev(async () => {
      for (const [x, y] of [[300, 1300], [540, 1700]]) {
        G.player.reset(x, y);
        for (let i = 0; i < 40; i++) G.world.move(G.player, x < 500 ? 0 : -8, x < 500 ? 8 : 0);
        if (G.player.x < 512 && G.player.y > 1338) return false;
      }
      return true;
    }));
    await place(625, 1445);
    await wait(150);
    const touch = async (i) => {
      const t = await ev((k) => { const t = G.D.get(15).trees[k]; return { x: t.x, y: t.y }; }, i);
      await place(t.x + 30, t.y + 6);
      await wait(120);
      await place(625, 1445);
      await wait(120);
    };
    const waitInput = async () => { for (let k = 0; k < 40 && (await ev(() => G.D.get(15).phase)) !== 'input'; k++) await wait(150); };
    await waitInput();
    await shot('15b-egles');
    check('Nr.15 eglės sumirksi seka iš 2', await ev(() => G.D.get(15).phase === 'input' && G.D.get(15).seq.length === 2));
    // klaida: paliečiama ne ta eglė
    const wrong = await ev(() => (G.D.get(15).seq[0] + 1) % 4);
    await touch(wrong);
    check('Nr.15 suklydus viskas prasideda iš naujo', await ev(() => G.D.get(15).fails === 1 && G.D.get(15).round === 0 && G.D.get(15).phase === 'show'));
    for (let r = 0; r < 3; r++) {
      await waitInput();
      const seq = await ev(() => G.D.get(15).seq.slice(0, [2, 3, 4][G.D.get(15).round]));
      for (const i of seq) await touch(i);
      if (r < 2) check(`Nr.15 seka pailgėja (${seq.length + 1})`, await ev((n) => G.D.get(15).seq.length === n, seq.length + 1));
    }
    check('Nr.15 įveikus visus raundus kelias atsiveria', await ev(() => G.D.get(15).open));
    check('Nr.15 pro atvertą kelią galima praeiti', (await tryGate()) < 500);
  }

  // --- Treniruotėje veikia tik pasirinkta išdaiga ---
  if ((await has(15)) && (await has(17))) {
    await start(15);
    await place(400, 1000);
    await ev(() => { G.D.get(17).timer = 0; G.D.get(17).wave = 0; });
    await wait(400);
    check('treniruotėje kitos išdaigos nepuola (Nr.15 treniruotėje nėra lavinos)', await ev(() => G.D.get(17).balls.length === 0 && !/gyvybės/.test(document.getElementById('status').textContent)));
  }

  // --- Nr. 16 Sugadintos dovanos ---
  if (await has(16)) {
    await start(16);
    await place(260, 345);
    await wait(150);
    check('Nr.16 prie dovanos siūloma ją pakelti', await ev(() => /Pakelti dovaną/.test(document.getElementById('btnAct').textContent) && !document.getElementById('btnAct').hidden));
    await page.keyboard.press('KeyE');
    await wait(100);
    const v0 = await ev(() => ({ c: G.D.get(16).carrying, kg: G.D.get(16).kg, sp: G.D.speed(G.player.x, G.player.y) }));
    await wait(6300);
    const v1 = await ev(() => ({ kg: G.D.get(16).kg, sp: G.D.speed(G.player.x, G.player.y) }));
    check('Nr.16 nešama dovana kas kelias sekundes sunkėja, elfas lėtėja', v0.c && v1.kg >= v0.kg + 2 && v1.sp < v0.sp, JSON.stringify([v0, v1]));
    await shot('16b-dovana');
    await ev(() => { G.player.blink = 0; G.player.hit({ stun: 0.4 }); });
    await wait(100);
    check('Nr.16 smūgis išmuša dovaną iš rankų', await ev(() => !G.D.get(16).carrying && G.D.get(16).kg >= 3));
    await ev(() => { const d = G.D.get(16); d.carrying = true; });
    await place(G_TREE.x + 60, G_TREE.y + 90);
    await wait(200);
    check('Nr.16 dovana nunešta iki eglės', await ev(() => G.D.get(16).delivered && !G.D.first('winBlock', G.game)));
  }

  // --- Nr. 17 Lavina ---
  if (await has(17)) {
    await start(17);
    await ev(() => { const d = G.D.get(17); d.timer = 99; d.wave = 99; });
    check('Nr.17 elfas turi tris gyvybes', await ev(() => G.D.get(17).lives === 3));
    // žaisliukas, riedantis į medį, atšoka
    const bounce = await ev(() => {
      const d = G.D.get(17);
      const t = G.world.circles.find((c) => c.kind === 'tree' && c.x > 200 && c.x < 800 && c.y > 700 && c.y < 1500 && G.dist(c.x, c.y, G.player.x, G.player.y) > 120);
      const b = d.spawn(t.x, t.y - 60, 0, 200, 18);
      return { id: d.balls.indexOf(b), ty: t.y };
    });
    await wait(500);
    check('Nr.17 žaisliukas atšoka nuo medžio', await ev((o) => { const b = G.D.get(17).balls[o.id]; return !!b && b.hops > 0; }, bounce));
    await ev(() => { G.D.get(17).balls.length = 0; });
    // žaisliukas pataiko į elfą
    await ev(() => { G.player.blink = 0; const p = G.player; G.D.get(17).spawn(p.x, p.y - 90, 0, 220, 20); });
    await wait(600);
    check('Nr.17 pataikęs žaisliukas atima gyvybę', await ev(() => G.D.get(17).lives === 2 && G.D.get(17).hits === 1));
    // peršokus – ne
    await wait(1400);
    await ev(() => { const p = G.player; p.blink = 0; p.z = 30; p.vz = 260; G.D.get(17).spawn(p.x, p.y - 12, 0, 300, 16); });
    await wait(500);
    check('Nr.17 per žaisliuką galima peršokti', await ev(() => G.D.get(17).lives === 2));
    // lavina
    await ev(() => G.D.get(17).avalanche());
    await wait(700);
    await shot('17b-lavina');
    check('Nr.17 lavina – daug žaisliukų iškart', await ev(() => G.D.get(17).balls.length >= 5));
    await ev(() => { G.D.get(17).balls.length = 0; });
    // karštas šokoladas
    const c = await ev(() => G.D.get(17).cocoa[0]);
    await place(c.x, c.y);
    await wait(150);
    check('Nr.17 karštas šokoladas grąžina gyvybę', await ev(() => G.D.get(17).lives === 3));
    // netekus visų gyvybių – pabaiga
    await ev(() => { const d = G.D.get(17); d.lives = 1; G.player.blink = 0; const p = G.player; d.spawn(p.x, p.y - 60, 0, 240, 20); });
    await wait(500);
    check('Nr.17 netekus visų gyvybių žaidimas baigiasi', await ev(() => G.game.state === 'lost'));
    await wait(2600);
    check('Nr.17 pabaigos lange – lavinos tekstas', await ev(() => /Lavina/.test(document.getElementById('endTitle').textContent)));
  }

  // --- Nr. 18 Grinčo šuo ---
  if (await has(18)) {
    await start(18);
    await ev(() => { G.D.get(18).timer = 99; });
    // elfas paeina, kad liktų pėdsakai
    await page.keyboard.down('ArrowUp');
    await wait(1400);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.down('ArrowRight');
    await wait(1600);
    await page.keyboard.up('ArrowRight');
    check('Nr.18 šuo užuodžia pėdsakus', await ev(() => G.D.get(18).release() && G.D.get(18).state === 'follow'));
    const gap0 = await ev(() => G.D.get(18).trailLeft());
    // kol elfas juda, šuo neprisiveja
    await page.keyboard.down('ArrowLeft');
    await wait(1200);
    await page.keyboard.up('ArrowLeft');
    const gap1 = await ev(() => G.D.get(18).trailLeft());
    check('Nr.18 šuo eina pėdsakais, o judantis elfas jį lenkia', gap1 >= gap0 - 30, `${Math.round(gap0)} → ${Math.round(gap1)}`);
    // stovint šuo prieina ir pagriebia batą
    const sp0 = await ev(() => G.D.speed(G.player.x, G.player.y));
    for (let k = 0; k < 40 && (await ev(() => G.D.get(18).boot)); k++) await wait(250);
    await shot('18b-suo');
    check('Nr.18 stovint šuo prieina ir pagriebia batą', await ev(() => !G.D.get(18).boot && G.D.get(18).steals === 1));
    check('Nr.18 be bato elfas eina lėčiau', (await ev(() => G.D.speed(G.player.x, G.player.y))) < sp0 * 0.8);
    await wait(2700);
    check('Nr.18 šuo su batu nubėga ir laukia', await ev(() => G.D.get(18).state === 'sit' && G.dist(G.D.get(18).dog.x, G.D.get(18).dog.y, G.player.x, G.player.y) > 200));
    await ev(() => { G.D.get(18).dashes = 2; });
    for (let k = 0; k < 3 && !(await ev(() => G.D.get(18).boot)); k++) {
      await ev(() => { const dg = G.D.get(18).dog; G.player.reset(dg.x + 8, dg.y); });
      await wait(200);
    }
    check('Nr.18 palietus šunį batas atgaunamas', await ev(() => G.D.get(18).boot && G.D.get(18).state === 'away'));
  }

  // --- Nr. 19 Pagreitintas laikrodis ---
  if (await has(19)) {
    await start(19);
    const m0 = await ev(() => G.game.minutes);
    await wait(2000);
    const m1 = await ev(() => G.game.minutes);
    check('Nr.19 laikas bėga dvigubai greičiau', await ev(() => G.D.reduce('timeScale', 1) === 2) && m1 - m0 > 2 * 2 * (await ev(() => G.MIN_PER_SEC)) * 0.75, (m1 - m0).toFixed(2));
    await place(2230, 1690);
    await wait(150);
    check('Nr.19 prie laikrodžio siūloma atidaryti langelį', await ev(() => /langelį/.test(document.getElementById('btnAct').textContent)));
    await page.keyboard.press('KeyE');
    await wait(300);
    check('Nr.19 langelyje – sena nuotrauka', await ev(() => G.dialog.isOpen() && /50 metų/.test(document.getElementById('dlgText').textContent) && G.game.hasPhoto));
    await shot('19b-nuotrauka');
    await page.click('#dlgBtns button');
    await wait(150);
    check('Nr.19 pataisytas laikrodis eina normaliai', await ev(() => G.D.reduce('timeScale', 1) === 1 && G.game.state === 'playing'));
    await wait(300);
    await shot('19c-bokstas');
  }

  // --- Nr. 20 Pavogta šukė ---
  if (await has(20)) {
    await start(20);
    await place(1080, 690);
    await wait(200);
    check('Nr.20 šešėlis pagriebia rastą šukę', await ev(() => G.D.get(20).state === 'flee' && G.D.get(20).shard.taken && G.game.collected === 0));
    await wait(1200);
    await shot('20b-seselis');
    check('Nr.20 šešėlis pabėga', await ev(() => G.dist(G.D.get(20).sh.x, G.D.get(20).sh.y, G.player.x, G.player.y) > 120));
    // pavargęs šešėlis: elfas atsiduria šalia ir eina tiesiai link jo
    check('Nr.20 šešėlis bėgdamas pavargsta', await ev(() => G.D.get(20).stamina < 1));
    await ev(() => { const d = G.D.get(20); d.stamina = 0; const a = d.dir + Math.PI; G.player.reset(d.sh.x + Math.cos(a) * 45, d.sh.y + Math.sin(a) * 45); });
    let caught = false;
    for (let k = 0; k < 60 && !caught; k++) {
      await ev(() => {
        const sh = G.D.get(20).sh, p = G.player;
        const a = Math.atan2(sh.y - p.y, sh.x - p.x);
        G.input.keys.clear && 0;
        G.world.move(p, Math.cos(a) * 175 * 0.1, Math.sin(a) * 175 * 0.1);
      });
      await wait(100);
      caught = await ev(() => G.D.get(20).state === 'caught');
    }
    check('Nr.20 pavargęs šešėlis pasivejamas', caught);
    check('Nr.20 tai elfas, kuris šnabžda', await ev(() => G.dialog.isOpen() && /Kalėdų Senelis liepė jos neatiduoti/.test(document.getElementById('dlgText').textContent)));
    await shot('20c-elfas');
    await page.click('#dlgBtns button');
    await wait(150);
    check('Nr.20 elfas atiduoda šukę', await ev(() => G.game.collected === 1 && G.D.get(20).state === 'done'));
  }

  // --- Nr. 21 Finalinė kova ---
  if (await has(21)) {
    await start(21);
    check('Nr.21 treniruotė prasideda oloje prie guolio', await ev(() => G.world.inCave(G.player.x) && G.D.get(21).state === 'idle'));
    await place(3300, 300);
    await wait(150);
    check('Nr.21 įžengus į guolį Grinčas pradeda kovą', await ev(() => G.D.get(21).state === 'fight'));
    // šikšnosparniai (Nr. 10) šiame bandyme netrukdo
    await ev(() => { G.D.get(21).timer = 99; G.player.blink = 0; if (G.D.get(10)) G.D.get(10).bats = []; });
    await ev(() => G.D.get(21).atkIcicles());
    await wait(1350);
    check('Nr.21 Grinčas puola varvekliais', await ev(() => G.D.get(21).hits >= 1));
    await wait(1500);
    await ev(() => { G.player.blink = 0; const p = G.player; G.D.get(21).coal.push({ sx: 3257, sy: 120, tx: p.x, ty: p.y, t: 0.5, flight: 0.85 }); });
    await wait(500);
    check('Nr.21 Grinčas mėto anglis', await ev(() => G.D.get(21).hits >= 2));
    await wait(1600);
    await ev(() => { G.player.blink = 0; G.D.get(21).atkDog(); });
    for (let k = 0; k < 20 && (await ev(() => G.D.get(21).hits)) < 3; k++) await wait(150);
    check('Nr.21 Grinčas pasiunčia šunį', await ev(() => G.D.get(21).hits >= 3));
    await wait(1500);
    await place(3300, 300);
    await ev(() => { G.D.get(21).dog = null; G.D.get(21).atkFog(); });
    await wait(400);
    await shot('21b-kova');
    await wait(1600);
    check('Nr.21 žalias rūkas išmeta prie guolio įėjimo', await ev(() => G.dist(G.player.x, G.player.y, 3448, 300) < 30));
    await wait(1500);
    await place(3235, 252);
    await wait(250);
    check('Nr.21 Grinčo skydo pramušti neįmanoma', await ev(() => G.dist(G.player.x, G.player.y, 3235, 182) > 70 && G.game.collected === 0));
    await ev(() => { G.D.get(21).fogs = []; G.D.get(21).icicles = []; G.D.get(21).coal = []; });
    await wait(1200);
    await place(3305, 232);
    await wait(150);
    check('Nr.21 turint nuotrauką siūloma ją paduoti', await ev(() => /nuotrauką/.test(document.getElementById('btnAct').textContent)));
    await page.keyboard.press('KeyE');
    await wait(250);
    check('Nr.21 padavus nuotrauką Grinčas nuleidžia rankas', await ev(() => G.dialog.isOpen() && G.D.get(21).state === 'moved' && /nusileidžia/.test(document.getElementById('dlgText').textContent)));
    await page.click('#dlgBtns button');
    await wait(250);
    check('Nr.21 šalia šukės atsiveria dėžutė su laišku', await ev(() => G.dialog.isOpen() && /Mielas Kalėdų Seneli/.test(document.getElementById('dlgText').textContent)));
    await shot('21c-laiskas');
    await page.click('#dlgBtns button');
    await wait(200);
    check('Nr.21 dvyliktoji šukė ir laiškas paimti', await ev(() => G.game.collected === 1 && G.game.hasLetter && G.world.circles.every((c) => !c.field || c.off)));
    await wait(100);
    check('po dialogo neužsilieka senas veiksmo mygtukas', await ev(() => document.getElementById('btnAct').hidden));
    check('Nr.21 pabaigoje – Grinčo laiško istorija', await ev(() => /žalia/.test((G.D.first('endText', true, G.game) || {}).text || '')));
    await wait(600);
    await shot('21d-taika');
    // be nuotraukos – tik užuomina
    await start(21);
    await ev(() => { G.game.hasPhoto = false; });
    await place(3305, 232);
    await wait(200);
    check('Nr.21 be nuotraukos jos paduoti negalima', await ev(() => !/nuotrauką/.test(document.getElementById('btnAct').textContent) || document.getElementById('btnAct').hidden));
  }

  // --- Nr. 6 Lūžtantis ledas ---
  if (await has(6)) {
    await start(6);
    const safe = await ev(() => G.D.get(6).cellCenter(2, 6));
    await place(safe.x, safe.y);
    await wait(900);
    check('Nr.6 ant pėdsakų ledas laiko', await ev(() => G.player.hidden <= 0 && G.game.falls === 0));
    const bad = await ev(() => G.D.get(6).cellCenter(5, 9));
    check('Nr.6 testinis langelis yra ant ledo', await ev(([x, y]) => G.D.get(6).onIce(x, y) && !G.D.get(6).isSafe(x, y), [bad.x, bad.y]));
    await place(bad.x, bad.y);
    await wait(1500);
    check('Nr.6 ant plono ledo elfas įlūžta', await ev(() => G.game.falls === 1));
    await wait(1200);
    const back = await ev(() => ({ x: G.player.x, y: G.player.y, ice: G.D.get(6).onIce(G.player.x, G.player.y) }));
    check('Nr.6 elfas grąžinamas į krantą', !back.ice, JSON.stringify(back));
    await shot('04-ledas');
  }

  // --- Nr. 7 Netikros šukės ---
  if (await has(7)) {
    await start(7);
    const info = await ev(() => ({ fakes: G.shards.list.filter((s) => !s.real).length, real: G.shards.list.filter((s) => s.real).length }));
    check('Nr.7 tarp šukių yra netikrų', info.fakes > 0 && info.real === 12, JSON.stringify(info));
    const fake = await ev(() => { const f = G.shards.list.find((s) => !s.real); return { x: f.x, y: f.y }; });
    await place(fake.x, fake.y + 8);
    await wait(300);
    const r = await ev(() => ({ c: G.game.collected, pen: G.game.penalty, fakes: G.game.fakes }));
    check('Nr.7 netikra šukė neskaičiuojama ir baudžiama', r.c === 0 && r.pen > 0 && r.fakes === 1, JSON.stringify(r));
    const coal = await ev(([x, y]) => {
      const d = G.D.get(7);
      const s = G.world.signNear(x + 34, y + 10);
      return { coals: d.coals.length, note: s ? s.title : null, fifty: !!(s && /50 metų/.test(s.text)) };
    }, [fake.x, fake.y]);
    check('Nr.7 netikra šukė virto anglimi, šalia – raštelis apie prieš 50 metų', coal.coals === 1 && coal.note && coal.fifty, JSON.stringify(coal));
    await wait(200);
    check('Nr.7 raštelis rodomas užrašų lange', await ev(() => !document.getElementById('note').hidden && /raštelis/.test(document.getElementById('noteTitle').textContent)));
    await shot('05-sukes');
  }

  // --- Nr. 9 Žalias rūkas ---
  if (await has(9)) {
    await start(9);
    await ev(() => G.D.get(9).spawnTest(1600, 300));
    await place(1600, 300);
    await wait(1400);
    const p = await ev(() => ({ x: G.player.x, y: G.player.y, s: G.world.start }));
    check('Nr.9 palietus rūką elfas grįžta į pradžią', Math.hypot(p.x - p.s.x, p.y - p.s.y) < 5, JSON.stringify(p));
    await shot('06-rukas');
  }

  // --- Visa naktis be treniruotės: visi tikslai iš eilės, visos išdaigos veikia kartu ---
  {
    await start(0);
    const go = async (x, y, ms = 350) => { await place(x, y); await wait(ms); };
    // atsako į dialogus (sniego seniams – teisingai)
    const solve = async () => {
      for (let k = 0; k < 6 && (await ev(() => G.dialog.isOpen())); k++) {
        const c = await ev(() => { const g = G.D.get(12); return g && g.current ? g.current.correct : 0; });
        await page.click(`#dlgBtns button >> nth=${c}`);
        await wait(200);
      }
    };
    await go(2230, 1690);
    await page.keyboard.press('KeyE');
    await wait(300);
    await solve();
    for (const [x, y] of [[690, 880], [820, 236], [2318, 1236]]) { await go(x, y, 300); await solve(); }
    await go(1600, 600, 300); // prie vartų su visomis trimis rakto dalimis
    check('naktis: laikrodis pataisytas, rasta nuotrauka, vartai atrakinti', await ev(() => G.game.hasPhoto && G.D.reduce('timeScale', 1) === 1 && G.D.get(5).open));
    await ev(() => { const s = G.D.get(15); s.open = true; s.gate.off = true; s.phase = 'open'; }); // užburtos eglės įveiktos (atskirai tikrinta aukščiau)
    const outdoor = await ev(() => G.shards.list.filter((s) => s.real && !G.world.inCave(s.x)).map((s) => [s.x, s.y]));
    for (const [x, y] of outdoor) {
      await go(x, y + 6);
      await solve();
      if (x === 1080 && y === 640) {
        for (let k = 0; k < 40 && (await ev(() => G.D.get(20).state === 'flee')); k++) {
          await ev(() => { const d = G.D.get(20); d.stamina = 0; G.player.reset(d.sh.x + 10, d.sh.y); });
          await wait(120);
        }
        await solve();
      }
    }
    check('naktis: surinktos 11 lauko šukių', (await ev(() => G.game.collected)) === 11);
    await place(1825, 120);
    await wait(1500);
    await solve();
    check('naktis: pro angą – į Grinčo olą', await ev(() => G.world.inCave(G.player.x)));
    await go(3300, 300, 800);
    await solve();
    await go(3305, 232, 300);
    await page.keyboard.press('KeyE');
    await wait(300);
    await solve();
    check('naktis: Grinčas sutaikytas, paimta dvyliktoji šukė ir laiškas', await ev(() => G.game.collected === 12 && G.game.hasLetter));
    await go(250, 345, 300);
    await page.keyboard.press('KeyE');
    await wait(200);
    await go(1260, 1480, 400);
    await go(1200, 1480, 600);
    await wait(2800);
    check('naktis: dovana po egle, žvaigždė sudėta – pergalė', await ev(() => G.game.state === 'won' && G.D.get(16).delivered));
    check('naktis: pabaigoje – Grinčo laiško istorija', await ev(() => /žalia/.test(document.getElementById('endText').textContent)));
    check('naktis: pabaigoje parodyti nauji pasiekimai (Grinčo draugas)', await ev(() => !document.getElementById('endAch').hidden && /Grinčo draugas/.test(document.getElementById('endAch').textContent)));
    check('pasiekimai išsaugoti, treniruotės pažymėtos', await ev(() => G.achievements.earned().includes('friend') && G.achievements.practiced().length >= 15));
    await shot('09-visa-naktis');
  }

  // --- Pergalė ---
  await start(0);
  await ev(() => { for (const s of G.shards.list) if (s.real) G.shards.take(s, G.game); });
  check('surinktos 12 šukių', (await ev(() => G.game.collected)) === 12);
  await place(G_TREE.x, G_TREE.y + 80);
  await wait(400);
  if (await has(16)) {
    check('Nr.16 be dovanos žvaigždės sudėti negalima', await ev(() => G.game.state === 'playing'));
    await ev(() => G.D.get(16).deliver());
    await place(G_TREE.x, G_TREE.y + 120);
    await wait(200);
    await place(G_TREE.x, G_TREE.y + 80);
    await wait(400);
  }
  check('prie eglės žaidimas laimimas', await ev(() => G.game.state === 'won'));
  await wait(2600);
  check('rodomas pabaigos langas', await ev(() => !document.getElementById('end').hidden));
  await shot('07-pergale');

  // --- Grinčas pradeda pamažu ---
  await start(0);
  check('pradžios patarimai rodomi po vieną, ne visi iš karto', await ev(() => ![...document.querySelectorAll('#toasts .toast')].some((x) => /Mini žemėlapyje|netrukus pradės/.test(x.textContent))));
  check('pradžioje ramu: laikrodis dar neužkerėtas, nėra lavinos gyvybių juostos', await ev(() => G.D.reduce('timeScale', 1) === 1 && !/gyvybės/.test(document.getElementById('status').textContent)));
  await ev(() => { G.game.playT = 61; });
  await wait(300);
  check('po minutės laikrodis užkerėtas ir parodomas Grinčo išdaigos užrašas', await ev(() => G.D.reduce('timeScale', 1) === 2 && !document.getElementById('banner').hidden && /laikrodis/i.test(document.getElementById('bannerTitle').textContent)));
  await ev(() => { G.game.playT = 301; });
  await wait(300);
  check('per 5 min. pabunda visos šešios laipsniškos išdaigos', await ev(() => [3, 8, 14, 17, 18, 19].every((n) => G.D.get(n)._woke)));
  check('rodyklė ekrano krašte rodo artimiausią šukę (funkcija veikia be klaidų)', await ev(() => G.game.state === 'playing'));

  // --- Įžanga baigiasi savaime ---
  await ev(() => G.playIntro());
  await wait(200);
  await ev(() => { G.intro.t = 9.1; });
  await wait(300);
  check('įžanga baigiasi savaime ir prasideda žaidimas, žvaigždė užgesusi', await ev(() => G.game.state === 'playing' && !G.world.restored && G.game.collected === 0));

  // --- Ramus režimas ---
  await ev(() => { const c = document.getElementById('chkEasy'); if (!c.checked) c.click(); });
  await start(0);
  check('ramus režimas: 5 gyvybės', await ev(() => G.game.easy && G.D.get(17).lives === 5));
  const em0 = await ev(() => G.game.minutes);
  await ev(() => G.addMinutes(6, 'Bandymas'));
  check('ramus režimas: baudos perpus mažesnės', await ev(() => G.game.penalty === 3));
  await ev(() => { G.D.get(19).fixed = true; G.game.minutes = 10; });
  await wait(1000);
  const erate = (await ev(() => G.game.minutes)) - 10;
  check('ramus režimas: laikas bėga lėčiau (naktis 15 min.)', erate > 0.25 && erate < 0.5, String(erate));
  void em0;
  await ev(() => { const c = document.getElementById('chkEasy'); if (c.checked) c.click(); });
  await start(0);
  check('įprastas režimas: vėl 3 gyvybės', await ev(() => !G.game.easy && G.D.get(17).lives === 3));

  // --- Pralaimėjimas ---
  await start(0);
  await ev(() => { G.game.minutes = 359.8; });
  await wait(500);
  check('vidurnaktį žaidimas pralaimimas', await ev(() => G.game.state === 'lost'));

  // --- Telefonas ---
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  phone.on('pageerror', (e) => errors.push('telefonas: ' + e.message));
  await phone.goto('file://' + path.join(root, 'index.html'));
  await phone.waitForTimeout(400);
  await phone.tap('#btnPlay');
  await phone.waitForTimeout(600);
  await phone.evaluate(() => { G.intro.t = 4.9; }); // įžangos vidurys: šukės lekia
  await phone.waitForTimeout(300);
  if (shots) await phone.screenshot({ path: path.join(shots, '08-ivadas-telefone.png') });
  await phone.tap('#introText');
  await phone.waitForTimeout(300);
  check('telefone įžanga praleidžiama palietimu, žaidimas prasideda', await phone.evaluate(() => G.game.state === 'playing'));
  if (shots) await phone.screenshot({ path: path.join(shots, '08-telefonas.png') });
  check('stačiai laikomame telefone vaizdas priartintas', await phone.evaluate(() => G.debug.view().zoom >= 0.75));

  // --- Žaidimo pultelis (suklastotas Gamepad API) ---
  const padPage = await browser.newPage({ viewport: { width: 1000, height: 680 }, deviceScaleFactor: 1 });
  padPage.on('pageerror', (e) => errors.push('pultelis: ' + e.message));
  await padPage.addInitScript(() => {
    window.__pad = { index: 0, connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [window.__pad];
  });
  await padPage.goto('file://' + path.join(root, 'index.html'));
  await padPage.waitForTimeout(300);
  const btn = async (i) => {
    await padPage.evaluate((k) => (window.__pad.buttons[k].pressed = true), i);
    await padPage.waitForTimeout(80);
    await padPage.evaluate((k) => (window.__pad.buttons[k].pressed = false), i);
    await padPage.waitForTimeout(80);
  };
  await btn(0);
  check('pultelis: A mygtukas meniu paleidžia įžangą', await padPage.evaluate(() => G.game.state === 'intro'));
  await btn(0);
  check('pultelis: A mygtukas praleidžia įžangą', await padPage.evaluate(() => G.game.state === 'playing'));
  const px0 = await padPage.evaluate(() => G.player.x);
  await padPage.evaluate(() => (window.__pad.axes[0] = 1));
  await padPage.waitForTimeout(500);
  await padPage.evaluate(() => (window.__pad.axes[0] = 0));
  check('pultelis: lazdele elfas eina', (await padPage.evaluate(() => G.player.x)) > px0 + 20);
  await btn(9);
  check('pultelis: Start pristabdo', await padPage.evaluate(() => G.game.state === 'paused'));
  await btn(9);
  await padPage.evaluate(() => { window.__c = -1; G.dialog.open({ title: 't', text: 't', choices: [{ label: 'a', fn: () => (window.__c = 0) }, { label: 'b', fn: () => (window.__c = 1) }] }); });
  await padPage.waitForTimeout(100);
  await btn(1);
  check('pultelis: dialoge B renkasi antrą atsakymą', (await padPage.evaluate(() => window.__c)) === 1);

  check('konsolėje nėra klaidų', errors.length === 0, errors.join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} patikr. nepavyko` : '\nVisos patikros pavyko');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

