'use strict';
// Grinčo išdaiga Nr. 20 (gruodžio 21 d.): Pavogta šukė.
// Sąlyga: „Veikėjui radus šukę, ją pagriebia paslaptingas šešėlis ir pabėga. Veikėjas
// turi vytis šešėlį, o pasivijęs pamato, kad tai ne Grinčas, o elfas, kuris šnabžda:
// „Kalėdų Senelis liepė jos neatiduoti.“
//
// Kai elfas prieina prie šukės Sniego laukuose, iš už eglės iššoka paslaptingas
// šešėlis, pagriebia šukę ir leidžiasi bėgti. Iš pradžių jis greitesnis už elfą, bet
// pamažu pavargsta; nutolęs pasilsi ir erzina. Pasivijus paaiškėja, kad tai ne Grinčas,
// o mažas elfas tamsiu apsiaustu, kuris šnabžda: „Kalėdų Senelis liepė jos neatiduoti.“
// Po trumpo pokalbio jis šukę vis dėlto atiduoda.
(function (G) {
  const TAU = G.TAU;
  const SHARD = { x: 1080, y: 640 };
  const FAST = 250, SLOW = 105, TIRE = 9, CATCH = 26;

  const d = {
    nr: 20,
    title: 'Pavogta šukė',
    about: 'Vos radus šukę Sniego laukuose, ją pagriebia paslaptingas šešėlis ir pabėga. Vykis jį – iš pradžių jis greitesnis, bet pavargsta. Kas gi slepiasi po apsiaustu?',
    practice: { x: 1100, y: 760 },
    shard: null,
    state: 'wait', // wait → flee → caught
    sh: null,
    stamina: 1,
    dir: 0,
    walk: 0,
    turnT: 0,

    setup() {
      G.on('shards:reset', (list) => {
        this.shard = list.find((s) => s.real && s.x === SHARD.x && s.y === SHARD.y) || null;
      });
    },

    reset(game) {
      this.state = game.practice && game.practiceNr !== 20 ? 'done' : 'wait';
      this.sh = { x: 0, y: 0, r: 9, face: 1 };
      this.stamina = 1;
      this.walk = 0;
    },

    snatch() {
      const P = G.player, s = this.shard;
      // šešėlis iššoka iš priešingos pusės nei elfas
      const a = Math.atan2(s.y - P.y, s.x - P.x);
      this.sh.x = s.x + Math.cos(a) * 30;
      this.sh.y = s.y + Math.sin(a) * 30;
      s.taken = true;
      s.stolen = true;
      this.state = 'flee';
      this.stamina = 1;
      this.dir = a;
      this.turnT = 0;
      G.audio.play('whoosh');
      G.audio.play('laugh');
      G.fx.puff(this.sh.x, this.sh.y, 'rgba(40,30,60,0.8)', 12);
      G.toast('Paslaptingas šešėlis pagriebė šukę! Vykis jį!', 'grinch');
    },

    catchIt(game) {
      const s = this.shard;
      this.state = 'caught';
      G.audio.play('squeak');
      G.dialog.open({
        title: 'Tai ne Grinčas!',
        text: 'Pasivijęs šešėlį, nutrauki jam gobtuvą – ir pamatai ne Grinčą, o mažą elfą tamsiu apsiaustu. Jis apsidairo ir šnabžda: „Kalėdų Senelis liepė jos neatiduoti.“ Paklaustas kodėl, elfas tik gūžteli pečiais: „Senelis sakė, kad šukes surinks tik tas, kuris nepasiduos. O tu nepasidavei. Imk – ir saugokis Grinčo olos.“',
        art: (g, w, h) => this.drawArt(g, w, h),
        choices: [{ label: 'Paimti šukę', fn: () => {
          this.state = 'done';
          s.taken = false;
          s.stolen = false;
          s.x = this.sh.x;
          s.y = this.sh.y;
          G.shards.take(s, game);
          G.score.add(50, this.sh.x, this.sh.y - 40);
          G.fx.puff(this.sh.x, this.sh.y, 'rgba(240,246,255,0.9)', 12);
        } }]
      });
    },

    // ar šešėlis gali čia būti (lauke, ne kliūtyje)
    canGo(x, y) {
      const W = G.world;
      if (x < 70 || y < 70 || x > W.W - 70 || y > W.H - 70 || W.inCave(x)) return false;
      const o = { x, y, r: 10 };
      const ox = o.x, oy = o.y;
      W.resolve(o);
      return Math.abs(o.x - ox) < 1 && Math.abs(o.y - oy) < 1;
    },

    update(dt, game) {
      const P = G.player, s = this.shard;
      if (!s || this.state === 'done' || this.state === 'caught') return;
      if (this.state === 'wait') {
        if (!s.taken && P.hidden <= 0 && G.dist(P.x, P.y, s.x, s.y) < 60) this.snatch();
        return;
      }
      // bėga
      const sh = this.sh;
      const dd = G.dist(P.x, P.y, sh.x, sh.y);
      if (dd < CATCH && P.hidden <= 0) {
        this.catchIt(game);
        return;
      }
      let speed;
      if (dd > 380) {
        // nutolęs pailsi ir laukia
        this.stamina = Math.min(1, this.stamina + dt * 0.04);
        speed = 0;
      } else {
        this.stamina = Math.max(0, this.stamina - dt / TIRE);
        speed = SLOW + (FAST - SLOW) * this.stamina;
      }
      if (speed > 0) {
        // kryptis – nuo elfo, šiek tiek vingiuojant; kliūtis apeina
        const away = Math.atan2(sh.y - P.y, sh.x - P.x);
        this.turnT -= dt;
        let diff = ((away - this.dir + Math.PI * 3) % TAU) - Math.PI;
        this.dir += diff * Math.min(1, dt * 3) + Math.sin(game.t * 2.3) * dt * 0.8;
        const step = speed * dt;
        let ok = false;
        for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
          const a = this.dir + off;
          const nx = sh.x + Math.cos(a) * step, ny = sh.y + Math.sin(a) * step;
          if (this.canGo(nx, ny) && this.canGo(sh.x + Math.cos(a) * 24, sh.y + Math.sin(a) * 24)) {
            sh.x = nx;
            sh.y = ny;
            this.dir = a;
            ok = true;
            break;
          }
        }
        if (!ok) this.dir += Math.PI / 2;
        sh.face = Math.cos(this.dir) >= 0 ? 1 : -1;
        this.walk += dt * speed / 100;
      } else {
        sh.face = P.x >= sh.x ? 1 : -1;
      }
    },

    drawShadow(g, t) {
      const sh = this.sh;
      const run = this.state === 'flee';
      const leg = run ? Math.sin(this.walk * 9) * 4 : 0;
      g.save();
      g.translate(sh.x, sh.y);
      g.scale(sh.face, 1);
      g.globalAlpha = 0.92;
      // kojos
      g.fillStyle = '#120d1e';
      g.fillRect(-5 + leg, -9, 4, 9);
      g.fillRect(1 - leg, -9, 4, 9);
      // apsiaustas
      g.fillStyle = '#1c1530';
      g.beginPath();
      g.moveTo(-11, -6);
      g.quadraticCurveTo(-13 - Math.sin(t * 8) * 3, -20, -6, -34);
      g.lineTo(7, -34);
      g.quadraticCurveTo(12, -20, 10, -6);
      g.closePath();
      g.fill();
      // gobtuvas
      g.beginPath();
      g.moveTo(-8, -30);
      g.quadraticCurveTo(0, -50, 10, -44);
      g.quadraticCurveTo(9, -34, 7, -30);
      g.closePath();
      g.fill();
      // šviečiančios akys
      g.fillStyle = '#e8f4ff';
      g.fillRect(2, -38, 2, 2);
      g.fillRect(6, -38, 2, 2);
      g.globalAlpha = 1;
      g.restore();
      // šukė rankose
      if (this.state === 'flee') {
        const sx = sh.x + sh.face * 9, sy = sh.y - 22;
        g.fillStyle = '#ffe27a';
        g.beginPath();
        g.moveTo(sx, sy - 6);
        g.lineTo(sx + 4, sy);
        g.lineTo(sx, sy + 6);
        g.lineTo(sx - 4, sy);
        g.closePath();
        g.fill();
      }
    },

    drawArt(g, w, h) {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#16224a');
      gr.addColorStop(1, '#2a3a6a');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8eef8';
      g.fillRect(0, h - 40, w, 40);
      const x = w / 2, y = h - 30;
      // nusmukęs apsiaustas
      g.fillStyle = '#1c1530';
      g.beginPath();
      g.moveTo(x - 40, y);
      g.quadraticCurveTo(x - 46, y - 60, x - 10, y - 88);
      g.lineTo(x + 30, y - 70);
      g.quadraticCurveTo(x + 44, y - 30, x + 40, y);
      g.closePath();
      g.fill();
      // elfas
      g.fillStyle = '#3f8f3a';
      g.fillRect(x - 16, y - 70, 32, 46);
      g.fillStyle = '#f2c9a0';
      g.beginPath();
      g.arc(x, y - 86, 16, 0, TAU);
      g.fill();
      // ausys
      g.beginPath();
      g.moveTo(x - 15, y - 90);
      g.lineTo(x - 28, y - 98);
      g.lineTo(x - 14, y - 82);
      g.moveTo(x + 15, y - 90);
      g.lineTo(x + 28, y - 98);
      g.lineTo(x + 14, y - 82);
      g.fill();
      // kepurė
      g.fillStyle = '#d8352b';
      g.beginPath();
      g.moveTo(x - 17, y - 96);
      g.quadraticCurveTo(x + 6, y - 132, x + 30, y - 118);
      g.lineTo(x + 17, y - 96);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffffff';
      g.fillRect(x - 18, y - 99, 36, 6);
      g.beginPath();
      g.arc(x + 31, y - 118, 5, 0, TAU);
      g.fill();
      // veidas: pirštas prie lūpų
      g.fillStyle = '#2b2b2b';
      g.fillRect(x - 7, y - 90, 3, 3);
      g.fillRect(x + 5, y - 90, 3, 3);
      g.fillStyle = '#f2c9a0';
      g.fillRect(x - 2, y - 82, 4, 12);
      g.fillStyle = '#3f8f3a';
      g.fillRect(x - 3, y - 70, 6, 10);
      // šukė
      g.fillStyle = '#ffe27a';
      g.beginPath();
      g.moveTo(x + 30, y - 58);
      g.lineTo(x + 38, y - 46);
      g.lineTo(x + 30, y - 34);
      g.lineTo(x + 22, y - 46);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(255,226,122,0.3)';
      g.beginPath();
      g.arc(x + 30, y - 46, 18, 0, TAU);
      g.fill();
      // šnabždesys
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.font = 'italic 14px Nunito, sans-serif';
      g.textAlign = 'left';
      g.fillText('ššš...', x + 40, y - 96);
    },

    sprites(list, v) {
      if (this.state !== 'flee') return;
      const sh = this.sh;
      if (sh.x < v.x0 - 40 || sh.x > v.x1 + 40 || sh.y < v.y0 - 10 || sh.y - 60 > v.y1) return;
      list.push({ y: sh.y, draw: (g, t) => {
        g.fillStyle = 'rgba(10,6,20,0.35)';
        g.beginPath();
        g.ellipse(sh.x, sh.y + 1, 12, 4, 0, 0, TAU);
        g.fill();
        this.drawShadow(g, t);
      } });
    },

    lights(add) {
      if (this.state === 'flee') add(this.sh.x, this.sh.y - 22, 70, 0.7);
    },

    goals(add) {
      if (this.state === 'flee' || this.state === 'caught') add('Pasivyk šešėlį, nusinešusį šukę', false);
    },

    status(add) {
      if (this.state === 'flee') {
        const pct = Math.round(this.stamina * 100);
        add(`👤 Vykis šešėlį su šuke! Jo jėgos: ${pct}%`, 'grinch');
      }
    },

    minimap(m, k, t) {
      if (this.state !== 'flee' || Math.sin(t * 6) < 0) return;
      m.fillStyle = '#ffe27a';
      m.beginPath();
      m.arc(this.sh.x * k, this.sh.y * k, 3, 0, TAU);
      m.fill();
    }
  };

  G.registerDisruption(d);
})(window.G);
