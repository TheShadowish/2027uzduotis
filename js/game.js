'use strict';
// Žaidimo ciklas: būsenos, kamera, piešimas, naktinė šviesa, HUD ir ekranai.
(function (G) {
  const TAU = G.TAU;
  const TOTAL = 360; // minutės nuo 18:00 iki 24:00
  // Per 1 realią sekundę praeina 0,6 žaidimo minutės: visa naktis trunka 10 min., o kol
  // laikrodis užkerėtas (Nr. 19), laikas bėga dvigubai greičiau.
  const MIN_PER_SEC = 0.6;
  G.MIN_PER_SEC = MIN_PER_SEC;
  const EASY_TIME = 2 / 3; // ramiame režime laikas bėga lėčiau: naktis trunka 15 min.
  const bestKey = () => (game.easy ? 'dvs-best-easy' : 'dvs-best');

  const $ = (id) => document.getElementById(id);
  const cvs = $('game');
  const ctx = cvs.getContext('2d');
  const dark = document.createElement('canvas');
  const dctx = dark.getContext('2d');
  const DK = 1 / 3; // nakties sluoksnio raiška, palyginti su ekranu
  const REDUCED = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const mm = $('minimap');
  const mctx = mm.getContext('2d');

  let vw = 1, vh = 1, dpr = 1, zoom = 1, releaseJoy = null;
  const cam = { x: 1200, y: 1300 };

  const game = G.game = {
    state: 'menu',
    minutes: 0,
    penalty: 0,
    collected: 0,
    fakes: 0,
    falls: 0,
    practice: false,
    playT: 0, // tikros žaidimo sekundės nuo šio žaidimo pradžios (be pauzių ir dialogų)
    easy: false, // ramus režimas: naktis 15 min., 5 gyvybės, baudos perpus
    t: 0,
    endAt: 0
  };

  // ---------- Pranešimai ----------
  G.toast = function (text, kind = '') {
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = text;
    // kad spėtum perskaityti: ~4 s trumpam, iki 8 s ilgam pranešimui
    const sec = Math.min(8, 3.8 + text.length * 0.035);
    el.style.animationDuration = sec + 's';
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.remove(), sec * 1000 + 100);
  };

  // Grinčo bauda – laikrodis peršoka į priekį.
  G.addMinutes = function (m, why) {
    if (game.easy) m = Math.ceil(m / 2);
    game.minutes += m;
    game.penalty += m;
    G.toast(`${why} +${m} min.`, 'bad');
  };

  // ---------- Pirmų minučių patarimai (realiomis sekundėmis nuo pradžios) ----------
  const TUTORIAL = [
    [2, 'Šukės žiba geltonai. Rodyklė ekrano krašte rodo artimiausią.'],
    [10, 'Mini žemėlapyje (apačioje dešinėje) matosi visos šukės ir tu.'],
    [18, 'Prie lentelių pasirodo patarimai. Nežinai, ką daryti? Spausk P – pauzėje yra tikslų sąrašas.'],
    [27, 'Kol kas ramu, bet Grinčas netrukus pradės savo išdaigas…']
  ];
  let tutorial = [];
  function updateTutorial() {
    while (tutorial.length && game.playT >= tutorial[0][0]) G.toast(tutorial.shift()[1], 'ok');
  }

  // ---------- Grinčo išdaigos pabunda pamažu ----------
  // Didelis užrašas ekrano viršuje: kas ką tik prasidėjo ir ką daryti.
  let bannerTimer = 0;
  function banner(title, text) {
    $('bannerTitle').textContent = title;
    $('bannerText').textContent = text;
    const b = $('banner');
    b.hidden = false;
    b.classList.remove('show');
    void b.offsetWidth;
    b.classList.add('show');
    // pranešimai nusileidžia po užrašu (jo aukštis priklauso nuo ekrano pločio)
    $('toasts').style.top = (b.offsetTop + b.offsetHeight + 10) + 'px';
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(hideBanner, 7000);
  }
  function hideBanner() {
    clearTimeout(bannerTimer);
    $('banner').hidden = true;
    $('toasts').style.top = '';
  }
  G.banner = banner;
  function checkWakes() {
    if (game.practice) return;
    for (const d of G.disruptions) {
      if (!d.wake || d._woke || game.playT < G.wakeAt(d)) continue;
      d._woke = true;
      const show = d.onWake ? d.onWake() !== false : true;
      if (!show) continue;
      banner(`🧌 Grinčo išdaiga: ${d.title}`, d.wakeText || d.about);
      G.audio.play('laugh');
    }
  }

  // ---------- Veiksmas (E klavišas arba mygtukas ekrane) ----------
  // Trukdžiai update metu pasiūlo veiksmą; įvykdomas svarbiausias.
  const act = G.act = {
    list: [],
    shown: null,
    offer(label, fn, prio = 0) { this.list.push({ label, fn, prio }); },
    best() {
      let b = null;
      for (const o of this.list) if (!b || o.prio > b.prio) b = o;
      return b;
    }
  };

  // ---------- Dialogo langas ----------
  // G.dialog.open({ title, text, art(g, w, h), choices: [{ label, fn }], onClose })
  // Kol langas atidarytas, žaidimas (ir laikrodis) sustoja.
  let dlg = null;
  G.dialog = {
    open(o) {
      if (game.state !== 'playing') return false;
      dlg = o;
      game.state = 'dialog';
      if (releaseJoy) releaseJoy();
      $('dlgTitle').textContent = o.title || '';
      $('dlgText').textContent = o.text || '';
      const art = $('dlgArt');
      art.hidden = !o.art;
      if (o.art) {
        const g = art.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, art.width, art.height);
        o.art(g, art.width, art.height);
      }
      const box = $('dlgBtns');
      box.textContent = '';
      const choices = o.choices && o.choices.length ? o.choices : [{ label: o.ok || 'Toliau' }];
      dlg.choices = choices;
      box.classList.toggle('col', choices.length > 1);
      choices.forEach((c, i) => {
        const b = document.createElement('button');
        b.textContent = (choices.length > 1 ? `${i + 1}. ` : '') + c.label;
        if (choices.length === 1) b.className = 'primary';
        b.addEventListener('click', () => G.dialog.choose(i));
        box.appendChild(b);
      });
      showScreen('dlg');
      return true;
    },
    choose(i) {
      if (!dlg || game.state !== 'dialog') return;
      const c = dlg.choices[i];
      if (!c) return;
      const d = dlg;
      dlg = null;
      game.state = 'playing';
      showScreen(null);
      if (c.fn) c.fn();
      if (d.onClose) d.onClose(i);
    },
    isOpen: () => game.state === 'dialog'
  };

  // ---------- Dalelės ----------
  const parts = [];
  G.fx = {
    burst(x, y, color, n = 16, speed = 120, life = 0.9) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = speed * (0.3 + Math.random());
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life, max: life, color, r: 1.5 + Math.random() * 2.5 });
      }
    },
    puff(x, y, color = 'rgba(245,250,255,0.9)', n = 6) {
      for (let i = 0; i < n; i++) {
        parts.push({ x: x + G.rand(-8, 8), y, vx: G.rand(-30, 30), vy: G.rand(-50, -15), life: 0.5, max: 0.5, color, r: 2 + Math.random() * 3 });
      }
    }
  };
  // ---------- Fejerverkai po pergalės (piešiami virš nakties tamsos) ----------
  const rockets = [], sparks = [];
  let nextRocket = 0;
  const FW_COLORS = ['#ffe27a', '#ff6a6a', '#8bd94f', '#7ad3ff', '#ff8be0', '#ffffff'];
  function updateFireworks(dt) {
    const tr = G.world.tree;
    nextRocket -= dt;
    if (nextRocket <= 0 && rockets.length < 4) {
      nextRocket = G.rand(0.45, 1.1);
      const x = tr.x + G.rand(-380, 380), top = tr.y - G.rand(230, 380);
      const vy = -G.rand(420, 520);
      rockets.push({ x, y: tr.y + 40, vx: G.rand(-30, 30), vy, top, col: FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)] });
      G.audio.play('firework', (tr.y + 40 - top) / -vy);
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      if (Math.random() < 0.7) sparks.push({ x: r.x, y: r.y, vx: G.rand(-12, 12), vy: G.rand(10, 40), life: 0.35, max: 0.35, col: '#ffd9a0', r: 1.4 });
      if (r.y <= r.top) {
        rockets.splice(i, 1);
        const n = 54, sp = G.rand(140, 200);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU + G.rand(-0.05, 0.05), v = sp * G.rand(0.75, 1.05);
          sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.5, max: 1.5, col: k % 5 ? r.col : '#ffffff', r: 2.8 });
        }
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.vx *= Math.exp(-dt * 1.6);
      s.vy = s.vy * Math.exp(-dt * 1.6) + 90 * dt; // lėtėja ir krinta
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
  }
  function drawFireworks() {
    if (!rockets.length && !sparks.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of sparks) {
      ctx.globalAlpha = Math.min(1, (s.life / s.max) * 1.4);
      ctx.fillStyle = s.col;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff3c4';
    for (const r of rockets) {
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function updateParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      p.vx *= 0.98;
    }
  }
  function drawParts(g) {
    for (const p of parts) {
      g.globalAlpha = Math.max(0, p.life / p.max);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  // ---------- Snaigės ekrane ----------
  const flakes = [];
  function makeFlakes() {
    flakes.length = 0;
    const n = Math.min(170, Math.round((vw * vh) / 8000));
    for (let i = 0; i < n; i++) {
      flakes.push({ x: Math.random() * vw, y: Math.random() * vh, r: 0.8 + Math.random() * 2.2, v: 20 + Math.random() * 45, ph: Math.random() * TAU });
    }
  }
  function updateFlakes(dt, t) {
    for (const f of flakes) {
      f.y += f.v * dt;
      f.x += Math.sin(t * 0.8 + f.ph) * 14 * dt - 8 * dt;
      if (f.y > vh + 4) { f.y = -4; f.x = Math.random() * vw; }
      if (f.x < -4) f.x = vw + 4;
    }
  }

  // ---------- Ekrano dydis ----------
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth;
    vh = window.innerHeight;
    cvs.width = Math.round(vw * dpr);
    cvs.height = Math.round(vh * dpr);
    cvs.style.width = vw + 'px';
    cvs.style.height = vh + 'px';
    // nakties sluoksnis – tik švelnūs perėjimai, todėl piešiamas mažesne raiška ir ištempiamas (daug greičiau)
    dark.width = Math.ceil(cvs.width * DK);
    dark.height = Math.ceil(cvs.height * DK);
    // stačiai laikomame telefone rodoma ~500 px pločio pasaulio juosta, kad elfas nebūtų per mažas
    zoom = vh > vw ? G.clamp(vw / 500, 0.62, 1.35) : G.clamp(vh / 620, 0.62, 1.35);
    makeFlakes();
  }
  window.addEventListener('resize', resize);

  function updateCamera(dt, tx, ty, snap) {
    const hw = vw / 2 / zoom, hh = vh / 2 / zoom;
    const R = G.world.regionAt(tx); // lauke ar Grinčo oloje
    const W = R.x1 - R.x0, H = R.y1 - R.y0;
    const M = R.cave ? 0 : 40; // lauke kamera gali vos išeiti už krašto (toliau – tuščia tamsa)
    const cx = hw * 2 >= W + 2 * M ? R.x0 + W / 2 : G.clamp(tx, R.x0 + hw - M, R.x1 - hw + M);
    const cy = hh * 2 >= H + 2 * M ? R.y0 + H / 2 : G.clamp(ty, R.y0 + hh - M, R.y1 - hh + M);
    const k = snap ? 1 : 1 - Math.exp(-dt * 6);
    cam.x += (cx - cam.x) * k;
    cam.y += (cy - cam.y) * k;
  }

  // ---------- Būsenos ----------
  function showScreen(id) {
    for (const s of ['menu', 'pause', 'end', 'cal', 'dlg', 'ach']) $(s).hidden = s !== id;
    const playing = id === null;
    $('hud').hidden = !playing && game.state !== 'paused' && game.state !== 'dialog';
    $('minimap').hidden = !playing;
    if (!playing) {
      $('note').hidden = true;
      $('actions').hidden = true;
      $('btnAct').hidden = true; // kitaip po dialogo liktų senas veiksmo užrašas
      lastHud.sign = null;
      lastHud.act = null;
    }
  }

  // Įžanginė scena prieš tikrą žaidimą (iš meniu); praleidžiama bet kuriuo klavišu
  function playIntro() {
    if (!G.intro) return startGame();
    G.audio.init();
    showScreen(null);
    $('hud').hidden = true;
    $('minimap').hidden = true;
    game.state = 'intro';
    G.player.reset(G.world.start.x, G.world.start.y);
    G.intro.start(() => startGame());
  }
  G.playIntro = playIntro;

  function startGame(practiceNr) {
    G.audio.init();
    G.audio.startMusic();
    game.minutes = 0;
    game.playT = 0;
    game.penalty = 0;
    game.collected = 0;
    game.fakes = 0;
    game.falls = 0;
    game.practice = !!practiceNr;
    game.practiceNr = practiceNr || 0;
    game.easy = !!G.store.get('dvs-easy', false);
    game.state = 'playing';
    G.world.restored = false;
    parts.length = 0;
    rockets.length = sparks.length = 0;
    for (const d of G.disruptions) d._woke = false;
    hideBanner();
    tutorial = game.practice ? [] : TUTORIAL.slice();
    G.emit('game:reset', game);
    G.player.reset(G.world.start.x, G.world.start.y);
    G.shards.reset();
    G.D.call('reset', game);
    if (practiceNr) {
      const got = G.achievements ? G.achievements.practice(practiceNr) : [];
      if (got.length) setTimeout(() => G.toast(`🏅 Pasiekimas: ${got[0].title}!`, 'gold'), 1400);
      const d = G.D.get(practiceNr);
      if (d && d.practice) G.player.reset(d.practice.x, d.practice.y);
      G.toast(`Treniruotė: Grinčo išdaiga Nr. ${practiceNr}`, 'grinch');
    }
    updateCamera(0, G.player.x, G.player.y, true);
    showScreen(null);
    lastHud = {};
  }

  function pause() {
    if (game.state !== 'playing') return;
    game.state = 'paused';
    $('pauseInfo').textContent = `Laikas ${G.fmtClock(game.minutes)}, surinkta ${game.collected}/12 šukių.`;
    renderGoals();
    showScreen('pause');
    $('hud').hidden = false;
    G.audio.stopMusic();
  }

  // Ką dar reikia padaryti: šukės ir kiekvienos išdaigos tikslai (hook'as goals)
  function goalList() {
    const list = [];
    const add = (text, done) => list.push({ text, done: !!done });
    if (!game.practice) add(`Surink visas šukes (${game.collected}/12)`, game.collected >= 12);
    G.D.call('goals', add);
    // pirmiausia – neįvykdyti
    return list.filter((g) => !g.done).concat(list.filter((g) => g.done));
  }
  G.goalList = goalList;

  function renderGoals() {
    const ul = $('goals');
    ul.textContent = '';
    for (const g of goalList()) {
      const li = document.createElement('li');
      li.className = g.done ? 'done' : '';
      li.textContent = g.text;
      ul.appendChild(li);
    }
    $('goalsBox').hidden = !ul.children.length;
  }

  function resume() {
    if (game.state !== 'paused') return;
    game.state = 'playing';
    showScreen(null);
    G.audio.init();
    G.audio.startMusic();
  }

  function toMenu() {
    game.state = 'menu';
    G.audio.stopMusic();
    updateBest();
    showScreen('menu');
  }

  // how – nebūtina pabaigos priežastis {title, text}; išdaigos gali pasiūlyti savo
  // pabaigos tekstą per endText(won, game).
  function finish(won, how) {
    if (game.state === 'won' || game.state === 'lost') return;
    game.state = won ? 'won' : 'lost';
    const custom = how || G.D.first('endText', won, game);
    game.endAt = game.t;
    G.audio.stopMusic();
    G.audio.play(won ? 'win' : 'lose');
    if (won) {
      G.world.restored = true;
      G.fx.burst(G.world.tree.x, G.world.tree.y - 190, '#ffe27a', 60, 220, 1.6);
      G.fx.burst(G.world.tree.x, G.world.tree.y - 190, '#ffffff', 30, 160, 1.4);
    }
    const fresh = G.achievements ? G.achievements.check(game, won) : [];
    let bestNote = '';
    if (won && !game.practice) {
      const best = G.store.get(bestKey(), null);
      if (best === null || game.minutes < best) {
        G.store.set(bestKey(), Math.floor(game.minutes));
        bestNote = 'Naujas rekordas!';
      }
    }
    const endedAt = game.endAt;
    setTimeout(() => {
      if (game.endAt !== endedAt || (game.state !== 'won' && game.state !== 'lost')) return; // jau prasidėjo naujas žaidimas
      $('endTitle').textContent = custom && custom.title ? custom.title : won ? 'Kelrodė žvaigždė vėl šviečia!' : 'Išmušė vidurnaktis...';
      $('endText').textContent = custom && custom.text ? custom.text : won
        ? 'Žiburėlis sudėjo visas dvylika šukių, ir Kalėdų Senelis vėl mato kelią. Grinčo išdaigos šįkart nepavyko!'
        : 'Žvaigždė liko nesudėta, o Grinčas trina rankas. Bandyk dar kartą – šukės laukia.';
      const rows = [
        ['Šukės', `${game.collected}/12`],
        ['Taškai', String(G.score.value)],
        ['Laikas', won || game.minutes < TOTAL ? G.fmtClock(game.minutes) : '24:00'],
        ['Grinčo baudos', `${Math.round(game.penalty)} min.`]
      ];
      if (game.easy) rows.push(['Režimas', 'ramus']);
      if (game.fakes) rows.push(['Netikrų šukių paimta', String(game.fakes)]);
      if (game.falls) rows.push(['Įlūžta ledo', String(game.falls)]);
      if (bestNote) rows.push(['', bestNote]);
      if (game.practice) rows.push(['', 'Treniruotės rezultatas nesaugomas']);
      const ul = $('endStats');
      ul.textContent = '';
      for (const [a, b] of rows) {
        const li = document.createElement('li');
        const s1 = document.createElement('span');
        s1.textContent = a;
        const s2 = document.createElement('b');
        s2.textContent = b;
        li.append(s1, s2);
        ul.appendChild(li);
      }
      renderAch($('endAch'), fresh, 'Nauji pasiekimai');
      showScreen('end');
      if (fresh.length) G.audio.play('chime');
    }, won ? 2200 : 1200);
  }

  // Pasiekimų ženkliukai (pabaigos ekrane – tik nauji)
  function renderAch(box, list, heading) {
    box.textContent = '';
    box.hidden = !list.length;
    if (!list.length) return;
    const h = document.createElement('h3');
    h.textContent = heading;
    box.appendChild(h);
    for (const a of list) {
      const p = document.createElement('div');
      p.className = 'badge';
      p.textContent = `${a.icon} ${a.title}`;
      p.title = a.text;
      box.appendChild(p);
    }
  }

  function openAchievements() {
    const have = new Set(G.achievements.earned());
    const ul = $('achList');
    ul.textContent = '';
    for (const a of G.achievements.list) {
      const li = document.createElement('li');
      li.className = have.has(a.id) ? 'got' : '';
      const ic = document.createElement('span');
      ic.className = 'ic';
      ic.textContent = have.has(a.id) ? a.icon : '🔒';
      const body = document.createElement('div');
      const t = document.createElement('b');
      t.textContent = a.title;
      const d = document.createElement('span');
      d.textContent = a.text;
      body.append(t, d);
      li.append(ic, body);
      ul.appendChild(li);
    }
    const n = G.achievements.practiced().length;
    $('achInfo').textContent = `Gauta ${have.size} iš ${G.achievements.list.length}. Treniruotėje išbandyta išdaigų: ${n}/21.`;
    showScreen('ach');
  }

  function updateBest() {
    const best = G.store.get('dvs-best', null), easy = G.store.get('dvs-best-easy', null);
    const bits = [];
    if (best !== null) bits.push(`žvaigždė sudėta ${G.fmtClock(best)}`);
    if (easy !== null) bits.push(`ramiame režime ${G.fmtClock(easy)}`);
    $('best').textContent = bits.length ? `Geriausias rezultatas: ${bits.join(', ')}.` : '';
    $('chkEasy').checked = !!G.store.get('dvs-easy', false);
    if (G.achievements) $('btnAch').textContent = `Pasiekimai ${G.achievements.earned().length}/${G.achievements.list.length}`;
  }

  // ---------- Atnaujinimas ----------
  let tickAcc = 0, winBlocked = false, lastCave = false;
  function update(dt) {
    game.t += dt;
    game.playT += dt;
    game.minutes += dt * MIN_PER_SEC * (game.easy ? EASY_TIME : 1) * G.D.reduce('timeScale', 1);
    act.list.length = 0;
    G.player.update(dt);
    G.shards.update(dt, game);
    checkWakes();
    updateTutorial();
    G.D.call('update', dt, game);
    if (game.state !== 'playing') return; // trukdis atidarė dialogą arba baigė žaidimą
    act.shown = act.best();
    if (act.shown && G.input.took('KeyE')) act.shown.fn();
    if (game.state !== 'playing') return;
    updateParts(dt);
    // perėjus į olą ar iš jos kamera iškart peršoka
    const cave = G.world.inCave(G.player.x);
    updateCamera(dt, G.player.x, G.player.y - 10, cave !== lastCave);
    lastCave = cave;

    const left = TOTAL - game.minutes;
    G.audio.setTempo(left < 60 ? 1.25 : 1);
    if (left < 30) {
      tickAcc += dt;
      if (tickAcc > 1) { tickAcc = 0; G.audio.play('tick'); }
    }
    if (left < 60) G.once('late', () => G.toast('Liko mažiau nei valanda iki vidurnakčio!', 'bad'));

    if (game.collected >= 12 && G.dist(G.player.x, G.player.y, G.world.tree.x, G.world.tree.y) < 90) {
      const why = G.D.first('winBlock', game);
      if (!why) {
        finish(true);
        return;
      }
      if (!winBlocked) G.toast(why, 'bad');
      winBlocked = true;
    } else {
      winBlocked = false;
    }
    if (game.minutes >= TOTAL) {
      game.minutes = TOTAL;
      finish(false);
    }
  }

  // ---------- Piešimas ----------
  function view() {
    const hw = vw / 2 / zoom, hh = vh / 2 / zoom;
    return { x0: cam.x - hw, y0: cam.y - hh, x1: cam.x + hw, y1: cam.y + hh, zoom };
  }

  function inView(v, x, y, w, h) {
    return x + w / 2 > v.x0 && x - w / 2 < v.x1 && y > v.y0 - 20 && y - h < v.y1 + 20;
  }

  function render(dt) {
    const t = game.t;
    const s = dpr * zoom;
    const R = G.world.regionAt(cam.x);
    const inCave = R.cave;
    // žemės drebėjimas (pvz., lavina); jei sistemoje pasirinkta mažiau judesio – nedreba
    const quake = REDUCED.matches ? 0 : game.state === 'intro' ? G.intro.shake() : G.D.reduce('shake', 0);
    const qx = quake ? Math.sin(t * 53) * quake : 0, qy = quake ? Math.cos(t * 47) * quake : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = inCave ? '#05070c' : '#0b1630';
    ctx.fillRect(0, 0, cvs.width, cvs.height);
    ctx.setTransform(s, 0, 0, s, (vw / 2 - cam.x * zoom + qx) * dpr, (vh / 2 - cam.y * zoom + qy) * dpr);
    const v = view();

    // žemė (lauko arba olos); kitos dalies objektai nukerpami
    ctx.save();
    ctx.beginPath();
    ctx.rect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0);
    ctx.clip();
    const img = inCave ? G.world.cave.ground : G.world.ground;
    const x0 = Math.max(R.x0, Math.floor(v.x0)), y0 = Math.max(R.y0, Math.floor(v.y0));
    const x1 = Math.min(R.x1, Math.ceil(v.x1)), y1 = Math.min(R.y1, Math.ceil(v.y1));
    if (x1 > x0 && y1 > y0) ctx.drawImage(img, x0 - R.x0, y0 - R.y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);

    G.D.call('drawGround', ctx, v, t);
    G.player.drawPrints(ctx, t);

    // objektai, surikiuoti pagal y
    const list = [];
    for (const st of G.world.statics) {
      if (G.world.inCave(st.x) !== inCave) continue; // kitos žemėlapio dalies objektai
      if (inView(v, st.x, st.y, st.w, st.h)) list.push(st);
    }
    for (const sh of G.shards.list) {
      if (!sh.taken && inView(v, sh.x, sh.y, 40, 40)) list.push({ y: sh.y, kind: 'shard', ref: sh });
    }
    if (game.state !== 'menu' && (game.state !== 'intro' || G.intro.showPlayer())) list.push({ y: G.player.y, kind: 'player' });
    G.D.call('sprites', list, v, t);
    list.sort((a, b) => a.y - b.y);
    for (const it of list) {
      if (it.kind === 'player') G.player.draw(ctx, t);
      else if (it.kind === 'shard') G.shards.draw(ctx, it.ref, t);
      else if (it.draw) it.draw(ctx, t);
      else G.draw.static(ctx, it, t);
    }

    G.D.call('drawOver', ctx, v, t);
    drawParts(ctx);
    ctx.restore();

    // naktis ir šviesos
    drawDarkness(v, t, s);

    ctx.setTransform(s, 0, 0, s, (vw / 2 - cam.x * zoom + qx) * dpr, (vh / 2 - cam.y * zoom + qy) * dpr);
    ctx.save();
    ctx.beginPath();
    ctx.rect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0);
    ctx.clip();
    G.D.call('drawAfterDark', ctx, v, t);
    drawGlows(v, t);
    drawFireworks();
    if (game.state === 'intro') G.intro.draw(ctx, t);
    ctx.restore();

    // snaigės (oloje nesninga)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    if (!inCave) for (const f of flakes) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
    }

    if (game.state !== 'menu' && game.state !== 'intro') G.D.call('drawScreen', ctx, vw, vh, t);
    if (game.state === 'playing' && game.collected >= 12 && !inCave) drawArrowToTree();
    else if (game.state === 'playing') drawArrowToShard();
    drawMinimap(t);
  }

  function lightsList(t) {
    const L = [];
    const add = (x, y, r, a = 1) => L.push({ x, y, r, a });
    if (game.state !== 'menu' && (game.state !== 'intro' || G.intro.showPlayer()) && G.player.hidden <= 0) {
      const l = G.player.lantern();
      add(l.x, l.y, G.D.reduce('playerLight', 250) + Math.sin(t * 7) * 6, 1);
    }
    for (const l of G.world.lamps) add(l.x, l.y - 60, 170, 0.9);
    for (const h of G.world.rects) if (h.roof) add(h.x + h.w / 2, h.y + h.h - 25, 110, 0.6);
    for (const sh of G.shards.list) if (!sh.taken) add(sh.x, sh.y - 12, 70, 0.75);
    const tr = G.world.tree;
    add(tr.x, tr.y - 90, G.world.restored ? 420 : 160, G.world.restored ? 1 : 0.7);
    G.D.call('lights', add, t);
    return L;
  }

  function drawDarkness(v, t, s) {
    const late = G.clamp(game.minutes / TOTAL, 0, 1);
    const a = game.state === 'menu' ? 0.5 : G.D.reduce('darkness', 0.52 + late * 0.16);
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, dark.width, dark.height);
    dctx.fillStyle = `rgba(6,12,34,${a})`;
    dctx.fillRect(0, 0, dark.width, dark.height);
    dctx.globalCompositeOperation = 'destination-out';
    for (const l of lightsList(t)) {
      if (l.x + l.r < v.x0 || l.x - l.r > v.x1 || l.y + l.r < v.y0 || l.y - l.r > v.y1) continue;
      const sx = ((l.x - cam.x) * zoom + vw / 2) * dpr * DK;
      const sy = ((l.y - cam.y) * zoom + vh / 2) * dpr * DK;
      const r = l.r * s * DK;
      const gr = dctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      gr.addColorStop(0, `rgba(0,0,0,${l.a})`);
      gr.addColorStop(0.5, `rgba(0,0,0,${l.a * 0.6})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = gr;
      dctx.beginPath();
      dctx.arc(sx, sy, r, 0, TAU);
      dctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(dark, 0, 0, cvs.width, cvs.height);
  }

  function glow(x, y, r, col) {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function drawGlows(v, t) {
    ctx.globalCompositeOperation = 'lighter';
    for (const sh of G.shards.list) {
      if (sh.taken || sh.x < v.x0 - 60 || sh.x > v.x1 + 60 || sh.y < v.y0 - 60 || sh.y > v.y1 + 60) continue;
      const fake = sh.look === 'fake';
      glow(sh.x, sh.y - 12, 34 + Math.sin(t * 3 + sh.phase) * 4, fake ? 'rgba(170,190,150,0.28)' : 'rgba(255,190,60,0.38)');
    }
    for (const l of G.world.lamps) glow(l.x, l.y - 60, 40, 'rgba(255,200,90,0.3)');
    if (game.state !== 'menu' && (game.state !== 'intro' || G.intro.showPlayer()) && G.player.hidden <= 0) {
      const l = G.player.lantern();
      glow(l.x, l.y, 26, 'rgba(255,210,110,0.4)');
    }
    if (G.world.restored) glow(G.world.tree.x, G.world.tree.y - 190, 160 + Math.sin(t * 2) * 10, 'rgba(255,220,120,0.45)');
    ctx.globalCompositeOperation = 'source-over';
  }

  // Artimiausia nepaimta šukė (tikra ar netikra – rodyklė Grinčo apgaulės neišduoda) toje pačioje žemėlapio dalyje
  function drawArrowToShard() {
    const P = G.player, cave = G.world.inCave(P.x);
    let best = null, bd = Infinity;
    for (const s of G.shards.list) {
      if (s.taken || G.world.inCave(s.x) !== cave) continue;
      const d = G.dist(P.x, P.y, s.x, s.y);
      if (d < bd) { bd = d; best = s; }
    }
    if (best) drawEdgeArrow(best.x, best.y - 10, 'rgba(255,226,122,0.8)', Math.round(bd / 10) + ' m');
  }

  function drawArrowToTree() {
    const tr = G.world.tree;
    drawEdgeArrow(tr.x, tr.y - 90, 'rgba(255,201,74,0.95)', 'Į eglę');
  }

  // Rodyklė ekrano krašte, kai tikslas už ekrano ribų
  function drawEdgeArrow(wx, wy, color, label) {
    const sx = (wx - cam.x) * zoom + vw / 2;
    const sy = (wy - cam.y) * zoom + vh / 2;
    const m = 50;
    if (sx > m && sx < vw - m && sy > m && sy < vh - m) return;
    const cx = vw / 2, cy = vh / 2;
    const a = Math.atan2(sy - cy, sx - cx);
    const k = Math.min((vw / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (vh / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
    const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k;
    ctx.save();
    ctx.translate(x, y);
    if (label) {
      ctx.font = '800 12px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(11,22,48,0.85)';
      const lx = -Math.cos(a) * 30, ly = -Math.sin(a) * 30 + 4;
      ctx.strokeText(label, lx, ly);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, lx, ly);
    }
    ctx.rotate(a);
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(11,22,48,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -13);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-10, 13);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  function drawMinimap(t) {
    if (mm.hidden) return;
    const R = G.world.regionAt(G.player.x);
    const k = 150 / (R.x1 - R.x0);
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.drawImage(R.cave ? G.world.cave.map : G.world.minimap, 0, 0);
    mctx.setTransform(1, 0, 0, 1, -R.x0 * k, -R.y0 * k);
    for (const sh of G.shards.list) {
      if (sh.taken) continue;
      mctx.fillStyle = Math.sin(t * 4 + sh.phase) > 0 ? '#ffb820' : '#fff3b0';
      mctx.fillRect(sh.x * k - 1.5, sh.y * k - 1.5, 3, 3);
    }
    G.D.call('minimap', mctx, k, t);
    mctx.fillStyle = '#d8352b';
    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = 1.5;
    mctx.beginPath();
    mctx.arc(G.player.x * k, G.player.y * k, 3.5, 0, TAU);
    mctx.fill();
    mctx.stroke();
  }

  // ---------- HUD ----------
  let lastHud = {};
  function hud() {
    const clock = G.fmtClock(game.minutes);
    if (lastHud.clock !== clock) {
      $('clock').textContent = clock;
      $('clock').classList.toggle('late', TOTAL - game.minutes < 30);
      lastHud.clock = clock;
    }
    const cnt = `${game.collected}/12`;
    if (lastHud.cnt !== cnt) { $('count').textContent = 'Šukės ' + cnt; lastHud.cnt = cnt; }
    const sc = '⭐ ' + G.score.value;
    if (lastHud.sc !== sc) { $('score').textContent = sc; lastHud.sc = sc; }
    const zone = (game.practice ? 'Treniruotė · ' : '') + G.world.zoneAt(G.player.x, G.player.y);
    if (lastHud.zone !== zone) { $('zone').textContent = zone; lastHud.zone = zone; }

    // būsenos ženkliukai (pvz., sukeistas valdymas, sunki dovana)
    const st = [];
    G.D.call('status', (text, kind = '') => st.push([text, kind]));
    const stKey = st.map((x) => x.join('|')).join('#');
    if (lastHud.st !== stKey) {
      lastHud.st = stKey;
      const box = $('status');
      box.textContent = '';
      for (const [text, kind] of st) {
        const el = document.createElement('div');
        el.className = 'pill small ' + kind;
        el.textContent = text;
        box.appendChild(el);
      }
    }

    // veiksmo mygtukas
    const a = game.state === 'playing' ? act.shown : null;
    const aKey = a ? a.label : null;
    if (lastHud.act !== aKey) {
      lastHud.act = aKey;
      $('btnAct').hidden = !a;
      if (a) $('btnAct').textContent = a.label;
    }
    $('actions').hidden = game.state !== 'playing' || ($('btnAct').hidden && $('btnJump').hidden);

    const sign = game.state === 'playing' ? G.world.signNear(G.player.x, G.player.y) : null;
    if (sign !== lastHud.sign) {
      lastHud.sign = sign;
      $('note').hidden = !sign;
      if (sign) {
        $('noteTitle').textContent = sign.title;
        $('noteText').textContent = sign.text;
      }
    }
  }

  // ---------- Kalendorius ----------
  let calReturn = 'menu';
  function openCalendar(from) {
    calReturn = from;
    const ol = $('calList');
    ol.textContent = '';
    for (const c of G.calendar) {
      const d = G.D.get(c.nr);
      const li = document.createElement('li');
      if (d) li.className = 'done';
      const day = document.createElement('span');
      day.className = 'day';
      day.textContent = `Gr. ${c.day} d.`;
      const body = document.createElement('div');
      const title = document.createElement('span');
      title.className = 't';
      title.textContent = `Nr. ${c.nr}` + (c.title ? ` · ${c.title}` : '');
      const desc = document.createElement('span');
      desc.className = d ? 'd' : 'd todo';
      desc.textContent = d ? d.about : `${c.task} (dar neįgyvendinta)`;
      body.append(title, desc);
      li.append(day, body);
      if (d && d.practice) {
        const b = document.createElement('button');
        const tried = G.achievements && G.achievements.practiced().includes(c.nr);
        b.textContent = tried ? '✓ Dar kartą' : 'Išbandyti';
        b.addEventListener('click', () => startGame(c.nr));
        li.appendChild(b);
      } else {
        li.appendChild(document.createElement('span'));
      }
      ol.appendChild(li);
    }
    showScreen('cal');
  }

  // ---------- Ciklas ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try {
      if (game.state === 'playing') {
        update(dt);
        if (game.state === 'playing' || game.state === 'dialog') hud();
      } else if (game.state === 'menu') {
        game.t += dt;
        const a = game.t * 0.06;
        updateCamera(dt, 1200 + Math.cos(a) * 700, 950 + Math.sin(a * 1.3) * 500);
      } else if (game.state === 'intro') {
        game.t += dt;
        G.intro.update(dt);
        updateParts(dt);
        if (game.state === 'intro') {
          const f = G.intro.focus();
          updateCamera(dt, f.x, f.y);
        }
      } else if (game.state === 'won' || game.state === 'lost') {
        game.t += dt;
        updateParts(dt);
        if (game.state === 'won') {
          updateCamera(dt, G.world.tree.x, G.world.tree.y - 80);
          if (Math.random() < dt * 6) G.fx.burst(G.world.tree.x + G.rand(-60, 60), G.world.tree.y - 190 + G.rand(-40, 40), Math.random() < 0.5 ? '#ffe27a' : '#ff8be0', 10, 140, 1.1);
          if (game.t - game.endAt > 1.2) updateFireworks(dt); // fejerverkai po trumpos pauzės
        }
      }
      if (game.state !== 'paused') updateFlakes(dt, game.t);
      render(dt);
    } catch (err) {
      // klaida neturi sustabdyti viso žaidimo – parašome į konsolę ir tęsiame
      console.error(err);
    }
    keys(); // spartieji klavišai tikrinami prieš išvalant šio kadro paspaudimus
    G.input.endFrame();
    requestAnimationFrame(frame);
  }

  function keys() {
    const I = G.input;
    if (game.state !== 'playing') I.poll(); // pultelis meniu, pauzėje ir dialoguose
    if (I.took('KeyP') || I.took('Escape')) {
      if (game.state === 'playing') pause();
      else if (game.state === 'paused') resume();
    }
    if (I.took('KeyM')) toggleSound();
    if (I.took('Enter') && game.state === 'menu' && !$('menu').hidden) { playIntro(); I.endFrame(); return; } // tas pats paspaudimas nepraleidžia įžangos
    if (game.state === 'intro' && (I.took('Enter') || I.took('Space') || I.took('KeyE') || I.took('Pad0'))) G.intro.skip();
    if (game.state === 'dialog' && dlg) {
      const n = dlg.choices.length;
      for (let i = 0; i < Math.min(n, 4); i++) {
        if (I.took('Digit' + (i + 1)) || I.took('Numpad' + (i + 1)) || I.took('Pad' + i)) { G.dialog.choose(i); return; }
      }
      if (n === 1 && (I.took('Enter') || I.took('Space') || I.took('KeyE'))) G.dialog.choose(0);
    }
  }

  function toggleSound() {
    G.audio.init();
    G.audio.setMuted(!G.audio.isMuted());
    $('btnSound').textContent = G.audio.isMuted() ? '✕' : '♪';
    $('btnSound').setAttribute('aria-label', G.audio.isMuted() ? 'Įjungti garsą' : 'Išjungti garsą');
  }

  function bindUI() {
    $('btnPlay').addEventListener('click', () => playIntro());
    $('chkEasy').addEventListener('change', (e) => G.store.set('dvs-easy', e.target.checked));
    $('btnAch').addEventListener('click', openAchievements);
    $('btnAchBack').addEventListener('click', () => { showScreen('menu'); updateBest(); });
    $('btnAgain').addEventListener('click', () => startGame(game.practiceNr));
    $('btnEndMenu').addEventListener('click', toMenu);
    $('btnCal').addEventListener('click', () => openCalendar('menu'));
    $('btnPauseCal').addEventListener('click', () => openCalendar('pause'));
    $('btnCalBack').addEventListener('click', () => {
      if (calReturn === 'pause' && game.state === 'paused') showScreen('pause');
      else showScreen('menu');
    });
    $('btnPause').addEventListener('click', () => (game.state === 'playing' ? pause() : resume()));
    $('btnResume').addEventListener('click', resume);
    $('btnQuit').addEventListener('click', toMenu);
    $('btnSound').addEventListener('click', toggleSound);
    $('btnSound').textContent = G.audio.isMuted() ? '✕' : '♪';
    releaseJoy = G.input.bindJoystick(cvs, $('joy'), $('knob'), () => game.state === 'playing');
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { releaseJoy(); pause(); }
    });
    // telefono mygtukai „paspaudžia“ klavišus
    for (const [id, code] of [['btnAct', 'KeyE'], ['btnJump', 'Space']]) {
      $(id).addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        G.input.press(code);
      });
    }
    // jutikliniame ekrane šuolio mygtukas rodomas visada, o palietus ekraną – ir kitur
    const showJump = () => { $('btnJump').hidden = false; };
    if (window.matchMedia && matchMedia('(hover: none)').matches) showJump();
    window.addEventListener('touchstart', showJump, { once: true, passive: true });
  }

  function boot() {
    G.world.build();
    G.D.call('setup', G.world);
    G.world.prerender();
    resize();
    bindUI();
    updateBest();
    G.player.reset(G.world.start.x, G.world.start.y);
    G.shards.reset();
    updateCamera(0, 1200, 1300, true);
    showScreen('menu');
    requestAnimationFrame((n) => { last = n; frame(n); });
  }

  // Testams ir derinimui
  G.lose = (title, text) => finish(false, { title, text });
  G.debug = { startGame: (nr) => startGame(nr), finish, cam, view, pause, resume };

  boot();
})(window.G);
