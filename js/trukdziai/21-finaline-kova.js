'use strict';
// Grinčo išdaiga Nr. 21 (gruodžio 22 d.): Finalinė kova.
// Sąlyga: „Grinčo oloje veikėjas susiduria su pačiu Grinču, kuris saugo paskutinę,
// dvyliktąją šukę. Grinčas puola naudodamas ankstesnius trukdžius (varveklius, anglis,
// žalią rūką, savo šunį), tačiau jo nugalėti neįmanoma. Kova baigiasi tik tada, kai
// veikėjas paduoda Grinčui rastą seną nuotrauką: Grinčas nuleidžia rankas, ir šalia
// šukės atsiveria dėžutė su jo laišku Kalėdų Seneliui.“
//
// Grinčo guolyje (olos gale) Grinčas stovi už žalio kerų skydo, už kurio guli dvyliktoji
// šukė. Elfui įžengus į guolį, Grinčas ima pulti paeiliui: varvekliais nuo lubų, mėtomomis
// anglimis, žaliu rūku (įtraukęs išmeta prie guolio įėjimo) ir savo šunimi Kudliumi.
// Skydo pramušti neįmanoma. Kova baigiasi tik padavus Grinčui seną nuotrauką iš laikrodžio
// bokšto (Nr. 19): Grinčas nuleidžia rankas, skydas užgęsta, o šalia šukės atsiveria
// dėžutė su jo laišku Kalėdų Seneliui.
(function (G) {
  const TAU = G.TAU;
  const L = { x: 3235, y: 225, r: 185 };
  const GR = { x: 3235, y: 150 }; // Grinčo vieta guolyje (įžangoje jis piešiamas pastūmus)
  const FIELD = { x: 3235, y: 182, r: 64 };
  const ENTRY = { x: 3448, y: 300 };
  const EVERY = 3.1;
  const LETTER = '„Mielas Kalėdų Seneli, šiemet man nereikia jokios dovanos. Noriu tik vėl ateiti į dirbtuves ir padėti tau, kaip anksčiau. Atleisk už žvaigždę. Tu esi mano vienintelis draugas. – G.“';

  const d = {
    nr: 21,
    title: 'Finalinė kova',
    about: 'Grinčo guolyje Grinčas saugo paskutinę šukę ir puola varvekliais, anglimis, žaliu rūku ir savo šunimi. Nugalėti jo neįmanoma – kova baigiasi tik padavus jam seną nuotrauką.',
    practice: { x: 3452, y: 306 },
    state: 'idle', // idle → fight → moved
    shard: null,
    field: null,
    timer: 0,
    next: 0,
    hits: 0,
    icicles: [],
    coal: [],
    fogs: [],
    dog: null,
    fogIn: 0,
    pose: 0,
    home: GR, // įžangos scenai (js/ivadas.js)
    hinted: false,
    fightT: 0,

    setup(world) {
      this.field = { x: FIELD.x, y: FIELD.y, r: FIELD.r, field: true };
      world.circles.push(this.field);
      G.on('shards:reset', (list) => {
        this.shard = list.find((s) => s.real && G.world.inCave(s.x)) || null;
      });
    },

    reset(game) {
      this.state = game.practice && game.practiceNr !== 21 ? 'moved' : 'idle';
      this.field.off = this.state === 'moved';
      if (game.practice && game.practiceNr === 21) game.hasPhoto = true;
      game.hasLetter = false;
      this.icicles = [];
      this.coal = [];
      this.fogs = [];
      this.dog = null;
      this.fogIn = 0;
      this.timer = 0;
      this.next = 0;
      this.hits = 0;
      this.pose = 0;
      this.hinted = false;
      this.fightT = 0;
    },

    inLair() {
      const P = G.player;
      return P.hidden <= 0 && G.dist(P.x, P.y, L.x, L.y) < L.r - 8;
    },

    start() {
      this.state = 'fight';
      this.timer = 1.8;
      this.fightT = 0;
      G.audio.play('laugh');
      G.toast('Grinčas: „Paskutinė šukė – mano! Niekas jos negaus!“', 'grinch');
    },

    // ---------- Puolimai ----------
    attack() {
      const kinds = ['atkIcicles', 'atkCoal', 'atkFog', 'atkDog'];
      const k = kinds[this.next % kinds.length];
      this.next++;
      this.pose = 0.8;
      this[k]();
    },

    atkIcicles() {
      const P = G.player;
      G.audio.play('crack');
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * TAU, r = i === 0 ? 0 : G.rand(35, 95);
        let x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
        if (!G.world.cave.walkable(x, y, 4)) continue;
        this.icicles.push({ x, y, t: -i * 0.12, warn: 1.05 });
      }
    },

    atkCoal() {
      const P = G.player;
      G.audio.play('whoosh');
      for (let i = 0; i < 3; i++) {
        const lead = i * 0.35;
        const tx = P.x + P.vx * (0.8 + lead) + G.rand(-20, 20), ty = P.y + P.vy * (0.8 + lead) + G.rand(-20, 20);
        this.coal.push({ sx: GR.x + 22, sy: GR.y - 30, tx, ty, t: -i * 0.3, flight: 0.85 });
      }
    },

    atkFog() {
      const P = G.player;
      G.audio.play('fog');
      this.fogs.push({ x: P.x, y: P.y, t: 0, grow: 1.1, life: 4.2, max: 78 });
    },

    atkDog() {
      const P = G.player;
      const a = Math.atan2(P.y - L.y, P.x - L.x) + Math.PI + G.rand(-0.7, 0.7);
      const x = L.x + Math.cos(a) * (L.r - 30), y = L.y + Math.sin(a) * (L.r - 30);
      this.dog = { x, y, face: 1, t: 0, walk: 0, back: false };
      G.audio.play('bark');
      G.once('final-dog', () => G.toast('Grinčas: „Kudliau, imk jį!“', 'grinch'));
    },

    // ---------- Pabaiga ----------
    givePhoto(game) {
      this.state = 'moved';
      this.icicles = [];
      this.coal = [];
      this.fogs = [];
      this.dog = null;
      G.audio.play('chime');
      G.dialog.open({
        title: 'Sena nuotrauka',
        text: 'Ištiesi Grinčui seną nuotrauką iš laikrodžio bokšto. Jis ją griebia, nori suplėšyti… ir sustingsta. Ilgai žiūri į jauną Kalėdų Senelį ir mažą žalią pagalbininką prie dirbtuvių. Grinčo rankos nusileidžia, žalias skydas užgęsta, o rūkas išsisklaido. „Iš kur… tu tai gavai?“ – sušnabžda jis.',
        art: (g, w, h) => this.drawArtPhoto(g, w, h),
        choices: [{ label: 'Toliau', fn: () => this.openBox(game) }]
      });
    },

    openBox(game) {
      this.field.off = true;
      G.audio.play('unlock');
      G.fx.burst(this.shard ? this.shard.x : GR.x, (this.shard ? this.shard.y : GR.y) - 10, '#8bd94f', 24, 120, 1);
      G.dialog.open({
        title: 'Dėžutė su laišku',
        text: `Šalia šukės tyliai atsiveria maža medinė dėžutė. Joje – sulankstytas laiškas, rašytas drebančia ranka: ${LETTER} Grinčas nusisuka ir tyliai sako: „Nunešk šukę… ir laišką.“`,
        art: (g, w, h) => this.drawArtLetter(g, w, h),
        choices: [{ label: 'Paimti šukę ir laišką', fn: () => {
          game.hasLetter = true;
          if (this.shard && !this.shard.taken) G.shards.take(this.shard, game);
          G.score.add(200, GR.x, GR.y - 80);
          G.toast('Grinčas nebepuola. Nunešk šukes ir laišką prie didžiosios eglės!', 'gold');
        } }]
      });
    },

    endText(won) {
      if (!won || this.state !== 'moved' || !G.game.hasLetter) return null;
      return {
        title: 'Kelrodė žvaigždė vėl šviečia!',
        text: 'Žiburėlis sudėjo visas dvylika šukių, ir Kalėdų Senelis vėl mato kelią. Po egle jis rado ir Grinčo laišką. Perskaitęs ilgai tylėjo, o kitą rytą dirbtuvėse prie didžiojo darbo stalo atsirado dar viena kėdė – žalia.'
      };
    },

    // ---------- Atnaujinimas ----------
    hurt(fromX, fromY, stun, k) {
      const P = G.player;
      if (!P.vulnerable()) return;
      const a = Math.atan2(P.y - fromY, P.x - fromX);
      P.hit({ stun, kx: Math.cos(a) * k, ky: Math.sin(a) * k });
      this.hits++;
      G.audio.play('hit');
    },

    update(dt, game) {
      const P = G.player;
      if (this.pose > 0) this.pose -= dt;
      if (this.state === 'moved') {
        if (this.shard && !this.shard.taken && this.inLair() && G.dist(P.x, P.y, GR.x, GR.y) < 140) G.act.offer('Pasikalbėti su Grinču', () => G.toast('Grinčas žiūri į nuotrauką ir tyliai šypsosi.', 'ok'), -2);
        return;
      }
      if (this.state === 'idle') {
        if (this.inLair()) this.start();
        return;
      }
      // kova
      const inside = this.inLair();
      if (inside) {
        this.fightT += dt;
        this.timer -= dt;
        if (this.timer <= 0) {
          this.timer = EVERY;
          this.attack();
        }
        if (!game.hasPhoto && this.fightT > 7 && !this.hinted) {
          this.hinted = true;
          G.toast('Grinčo nugalėti neįmanoma… Gal jį sujaudintų kas nors iš praeities? Paieškok laikrodžio bokšte.', 'bad');
        }
        if (game.hasPhoto) {
          if (this.fightT > 3) G.once('final-photo', () => G.toast('Turi seną nuotrauką! Priėjęs paduok ją Grinčui (E).', 'gold'));
          if (G.dist(P.x, P.y, GR.x, GR.y) < 150) G.act.offer('Paduoti nuotrauką', () => this.givePhoto(game), 5);
        }
        // skydo pramušti neįmanoma
        if (G.dist(P.x, P.y, FIELD.x, FIELD.y) < FIELD.r + 14 && P.vulnerable()) {
          this.hurt(FIELD.x, FIELD.y, 0.3, 360);
          G.audio.play('laugh');
          G.once('final-field', () => G.toast('Grinčas: „Cha! Manęs nenugalėsi!“', 'grinch'));
        }
      }
      // varvekliai
      for (let i = this.icicles.length - 1; i >= 0; i--) {
        const c = this.icicles[i];
        c.t += dt;
        if (c.t >= c.warn) {
          this.icicles.splice(i, 1);
          G.fx.burst(c.x, c.y - 6, '#cfe8ff', 10, 90, 0.5);
          G.audio.play('shatter');
          if (P.hidden <= 0 && G.dist(P.x, P.y, c.x, c.y) < 22) this.hurt(c.x, c.y, 0.6, 240);
        }
      }
      // anglys
      for (let i = this.coal.length - 1; i >= 0; i--) {
        const c = this.coal[i];
        c.t += dt;
        if (c.t >= c.flight) {
          this.coal.splice(i, 1);
          G.fx.burst(c.tx, c.ty - 4, '#2b2b2b', 12, 100, 0.6);
          G.fx.puff(c.tx, c.ty, 'rgba(30,30,30,0.6)', 8);
          G.audio.play('thud');
          if (P.hidden <= 0 && G.dist(P.x, P.y, c.tx, c.ty) < 26) this.hurt(c.tx, c.ty, 0.5, 260);
        }
      }
      // žalias rūkas
      let inFog = false;
      for (let i = this.fogs.length - 1; i >= 0; i--) {
        const f = this.fogs[i];
        f.t += dt;
        if (f.t > f.life) {
          this.fogs.splice(i, 1);
          continue;
        }
        const r = f.max * Math.min(1, f.t / f.grow) * (f.t > f.life - 0.8 ? (f.life - f.t) / 0.8 : 1);
        f.r = r;
        if (P.hidden <= 0 && G.dist(P.x, P.y, f.x, f.y) < r - 6) inFog = true;
      }
      this.fogIn = inFog ? this.fogIn + dt : Math.max(0, this.fogIn - dt * 2);
      if (this.fogIn > 0.8) {
        this.fogIn = 0;
        P.respawn(ENTRY.x, ENTRY.y, { kind: 'fog', delay: 0.9 });
        G.audio.play('hiss');
        G.toast('Žalias rūkas išmetė tave prie guolio įėjimo!', 'bad');
      }
      // šuo
      const dg = this.dog;
      if (dg) {
        dg.t += dt;
        const tx = dg.back ? L.x + (dg.x - L.x) * 2 : P.x, ty = dg.back ? L.y + (dg.y - L.y) * 2 : P.y;
        const a = Math.atan2(ty - dg.y, tx - dg.x);
        const sp = dg.back ? 260 : 205;
        dg.x += Math.cos(a) * sp * dt;
        dg.y += Math.sin(a) * sp * dt;
        dg.face = Math.cos(a) >= 0 ? 1 : -1;
        dg.walk += dt * 2;
        if (!dg.back && P.hidden <= 0 && G.dist(P.x, P.y, dg.x, dg.y) < 22) {
          this.hurt(dg.x, dg.y, 0.7, 380);
          G.audio.play('bark');
          dg.back = true;
        }
        if (!dg.back && dg.t > 3) dg.back = true;
        if (dg.back && (G.dist(dg.x, dg.y, L.x, L.y) > L.r - 10 || dg.t > 5)) {
          G.fx.puff(dg.x, dg.y, 'rgba(120,120,120,0.6)', 8);
          this.dog = null;
        }
      }
    },

    // ---------- Piešimas ----------
    drawGrinch(g, t) {
      const x = GR.x, y = GR.y;
      const moved = this.state === 'moved';
      const up = !moved && this.pose > 0;
      const bob = Math.sin(t * (moved ? 1.5 : 3)) * 1.5;
      g.save();
      g.translate(x, y + bob);
      // kojos
      g.fillStyle = '#2c4a1e';
      g.fillRect(-14, -22, 10, 22);
      g.fillRect(4, -22, 10, 22);
      g.fillStyle = '#1b1b1b';
      g.fillRect(-17, -4, 14, 5);
      g.fillRect(3, -4, 14, 5);
      // kūnas – tamsiai žalias apsiaustas
      g.fillStyle = '#3d6a2a';
      g.beginPath();
      g.moveTo(-22, -20);
      g.quadraticCurveTo(-26, -60, -12, -78);
      g.lineTo(12, -78);
      g.quadraticCurveTo(26, -60, 22, -20);
      g.closePath();
      g.fill();
      g.fillStyle = '#56913a';
      g.fillRect(-4, -76, 8, 54);
      // šalikas
      g.fillStyle = '#8e2a2a';
      g.fillRect(-14, -80, 28, 7);
      g.fillRect(6, -76, 7, 20);
      // rankos
      g.strokeStyle = '#6bab3f';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      if (up) {
        g.moveTo(-18, -70);
        g.lineTo(-30, -98);
        g.moveTo(18, -70);
        g.lineTo(30, -98);
      } else if (moved) {
        g.moveTo(-18, -70);
        g.lineTo(-8, -52);
        g.moveTo(18, -70);
        g.lineTo(8, -52);
      } else {
        g.moveTo(-18, -70);
        g.lineTo(-30, -48);
        g.moveTo(18, -70);
        g.lineTo(30, -48);
      }
      g.stroke();
      g.lineCap = 'butt';
      if (moved) {
        // nuotrauka rankose
        g.fillStyle = '#efe4c4';
        g.fillRect(-9, -58, 18, 13);
        g.fillStyle = '#b39a6c';
        g.fillRect(-7, -56, 14, 9);
      }
      // galva
      g.fillStyle = '#6bab3f';
      g.beginPath();
      g.ellipse(0, -94, 15, 17, 0, 0, TAU);
      g.fill();
      // smailios ausys
      g.beginPath();
      g.moveTo(-13, -98);
      g.lineTo(-26, -108);
      g.lineTo(-12, -90);
      g.moveTo(13, -98);
      g.lineTo(26, -108);
      g.lineTo(12, -90);
      g.fill();
      // antakiai ir akys
      g.fillStyle = '#ffd84a';
      g.beginPath();
      g.ellipse(-6, -97, 3.5, 2.6, 0, 0, TAU);
      g.ellipse(6, -97, 3.5, 2.6, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#1b1b1b';
      g.fillRect(-7, -98, 2, 2.5);
      g.fillRect(5, -98, 2, 2.5);
      g.strokeStyle = '#2c4a1e';
      g.lineWidth = 2;
      g.beginPath();
      if (moved) {
        g.moveTo(-10, -103); g.lineTo(-3, -102);
        g.moveTo(10, -103); g.lineTo(3, -102);
      } else {
        g.moveTo(-10, -104); g.lineTo(-2, -100);
        g.moveTo(10, -104); g.lineTo(2, -100);
      }
      g.stroke();
      // burna
      g.beginPath();
      if (moved) g.arc(0, -86, 4, 0.3, Math.PI - 0.3);
      else {
        g.moveTo(-8, -87);
        g.quadraticCurveTo(0, -80, 9, -89);
      }
      g.stroke();
      g.restore();
    },

    drawField(g, t) {
      if (this.field.off) return;
      const a = 0.18 + 0.08 * Math.sin(t * 3);
      g.fillStyle = `rgba(120,230,90,${a})`;
      g.strokeStyle = `rgba(150,255,110,${0.5 + 0.2 * Math.sin(t * 5)})`;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(FIELD.x, FIELD.y, FIELD.r + 6, (FIELD.r + 6) * 0.55, 0, 0, TAU);
      g.fill();
      g.stroke();
      // kupolo lankai
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.ellipse(FIELD.x, FIELD.y, FIELD.r + 6 - k * 14, (FIELD.r + 6) * (0.9 - k * 0.15), 0, Math.PI, TAU);
        g.stroke();
      }
    },

    sprites(list, v) {
      if (v.x1 < 2400) return; // tik oloje
      list.push({ y: GR.y, draw: (g, t) => {
        G.draw.shadow(g, GR.x, GR.y + 1, 26, 7);
        this.drawGrinch(g, t);
      } });
      const s = this.shard;
      if (this.state === 'moved' || (s && G.game.hasLetter)) {
        // atidaryta dėžutė šalia šukės
        list.push({ y: GR.y + 70, draw: (g) => {
          const bx = GR.x + 40, by = GR.y + 70;
          g.fillStyle = '#7a4a26';
          g.fillRect(bx - 12, by - 12, 24, 12);
          g.fillStyle = '#5b3519';
          g.beginPath();
          g.moveTo(bx - 12, by - 12);
          g.lineTo(bx - 8, by - 26);
          g.lineTo(bx + 16, by - 22);
          g.lineTo(bx + 12, by - 12);
          g.closePath();
          g.fill();
          if (!G.game.hasLetter) {
            g.fillStyle = '#f4ecd6';
            g.fillRect(bx - 8, by - 15, 14, 6);
          }
        } });
      }
      if (this.dog && G.D.get(18)) {
        const dg = this.dog;
        list.push({ y: dg.y, draw: (g, t) => {
          G.draw.shadow(g, dg.x + 2, dg.y + 1, 15, 4);
          G.D.get(18).drawDog.call({ dog: dg, state: 'run', walk: dg.walk, boot: true }, g, t);
        } });
      }
    },

    // kovos dalys piešiamos virš tamsos, kad būtų matomos
    drawAfterDark(g, v, t) {
      if (!G.world.inCave(G.player.x)) return;
      this.drawField(g, t);
      for (const c of this.icicles) {
        if (c.t < 0) continue;
        const k = Math.min(1, c.t / c.warn);
        g.strokeStyle = `rgba(255,120,110,${0.3 + 0.5 * k})`;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(c.x, c.y, 22, 9, 0, 0, TAU);
        g.stroke();
        g.fillStyle = `rgba(0,0,0,${0.15 + 0.35 * k})`;
        g.beginPath();
        g.ellipse(c.x, c.y, 6 + 14 * k, 3 + 5 * k, 0, 0, TAU);
        g.fill();
        if (k > 0.55) {
          const fy = c.y - (1 - (k - 0.55) / 0.45) * 260;
          const gr = g.createLinearGradient(c.x, fy - 30, c.x, fy);
          gr.addColorStop(0, '#ffffff');
          gr.addColorStop(1, '#9fd2f5');
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(c.x - 6, fy - 30);
          g.lineTo(c.x + 6, fy - 30);
          g.lineTo(c.x, fy);
          g.closePath();
          g.fill();
        }
      }
      for (const c of this.coal) {
        if (c.t < 0) continue;
        const k = c.t / c.flight;
        g.fillStyle = `rgba(0,0,0,${0.2 + 0.3 * k})`;
        g.beginPath();
        g.ellipse(c.tx, c.ty, 6 + 8 * k, 3 + 3 * k, 0, 0, TAU);
        g.fill();
        const x = G.lerp(c.sx, c.tx, k), y = G.lerp(c.sy, c.ty, k) - Math.sin(k * Math.PI) * 110;
        g.fillStyle = '#1e1e1e';
        g.beginPath();
        g.arc(x, y - 6, 7, 0, TAU);
        g.fill();
        g.fillStyle = '#ff6a2a';
        g.fillRect(x - 2, y - 9, 3, 2);
      }
      for (const f of this.fogs) {
        const r = f.r || 0;
        if (r <= 2) continue;
        for (let k = 0; k < 6; k++) {
          const a = k / 6 * TAU + t * 0.6;
          const gr = g.createRadialGradient(f.x + Math.cos(a) * r * 0.35, f.y + Math.sin(a) * r * 0.2, 2, f.x + Math.cos(a) * r * 0.35, f.y + Math.sin(a) * r * 0.2, r * 0.75);
          gr.addColorStop(0, 'rgba(120,220,80,0.32)');
          gr.addColorStop(1, 'rgba(120,220,80,0)');
          g.fillStyle = gr;
          g.beginPath();
          g.arc(f.x + Math.cos(a) * r * 0.35, f.y + Math.sin(a) * r * 0.2, r * 0.75, 0, TAU);
          g.fill();
        }
      }
    },

    drawArtPhoto(g, w, h) {
      g.fillStyle = '#10140e';
      g.fillRect(0, 0, w, h);
      const lg = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 160);
      lg.addColorStop(0, 'rgba(120,200,90,0.35)');
      lg.addColorStop(1, 'rgba(120,200,90,0)');
      g.fillStyle = lg;
      g.fillRect(0, 0, w, h);
      g.save();
      g.translate(w / 2, h + 60);
      g.scale(1.25, 1.25);
      g.translate(-GR.x, -GR.y);
      const st = this.state;
      this.state = 'moved';
      this.drawGrinch(g, 0);
      this.state = st;
      g.restore();
      // ašara
      g.fillStyle = '#9fd2f5';
      g.beginPath();
      g.ellipse(w / 2 + 11, h + 60 - 1.25 * 92, 2, 3, 0, 0, TAU);
      g.fill();
    },

    drawArtLetter(g, w, h) {
      g.fillStyle = '#1a1410';
      g.fillRect(0, 0, w, h);
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(0.03);
      g.fillStyle = '#f4ecd6';
      g.fillRect(-120, -82, 240, 164);
      g.strokeStyle = 'rgba(120,90,40,0.25)';
      g.lineWidth = 1;
      for (let k = -60; k <= 60; k += 16) {
        g.beginPath();
        g.moveTo(-104, k);
        g.lineTo(104, k);
        g.stroke();
      }
      g.fillStyle = '#3d6a2a';
      g.font = 'italic 15px Nunito, sans-serif';
      g.textAlign = 'left';
      const lines = ['Mielas Kalėdų Seneli,', 'šiemet man nereikia jokios', 'dovanos. Noriu tik vėl ateiti', 'į dirbtuves ir padėti tau…', 'Tu esi mano vienintelis draugas.'];
      lines.forEach((s, i) => g.fillText(s, -104, -58 + i * 22));
      g.textAlign = 'right';
      g.font = '700 italic 17px Nunito, sans-serif';
      g.fillText('– G.', 104, 68);
      g.restore();
    },

    lights(add) {
      if (!G.world.inCave(G.player.x)) return;
      add(GR.x, GR.y - 50, this.state === 'moved' ? 150 : 190, this.state === 'moved' ? 0.75 : 0.85);
      if (this.state === 'fight') add(L.x, L.y + 40, 170, 0.45);
    },

    darkness(v) {
      // guolyje šiek tiek šviesiau, kad kova būtų matoma
      return this.state !== 'idle' && this.inLair() ? Math.min(v, 0.78) : v;
    },

    goals(add) {
      if (G.game.hasLetter) add('Grinčas sutaikytas', true);
      else add(G.game.hasPhoto ? 'Grinčo oloje paduok Grinčui seną nuotrauką' : 'Rask, kaip sutaikyti Grinčą (jis saugo dvyliktąją šukę)', false);
    },

    status(add) {
      if (this.state !== 'fight' || !this.inLair()) return;
      add(G.game.hasPhoto ? '🧌 Grinčo nenugalėsi – paduok jam nuotrauką!' : '🧌 Grinčo nugalėti neįmanoma…', 'grinch');
    },

    minimap(m, k, t) {
      if (!G.world.inCave(G.player.x)) return;
      m.fillStyle = this.state === 'moved' ? '#8bd94f' : Math.sin(t * 5) > 0 ? '#8bd94f' : '#d8352b';
      m.beginPath();
      m.arc(GR.x * k, GR.y * k, 3.5, 0, TAU);
      m.fill();
    }
  };

  G.registerDisruption(d);
})(window.G);
