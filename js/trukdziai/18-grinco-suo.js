'use strict';
// Grinčo išdaiga Nr. 18 (gruodžio 19 d.): Grinčo šuo.
// Sąlyga: „Šuo eina veikėjo pėdsakais. Kuo ilgiau veikėjas stovi vietoje, tuo arčiau
// prieina šuo, todėl reikia nuolat judėti. Priėjęs šuo pagriebia veikėjo batą ir
// nubėga. Be bato veikėjas eina lėčiau, kol jo neatgauna.“
//
// Grinčo šuo Kudlius uosto elfo pėdsakus ir eina tiksliai jais (ne tiesiai), pastoviu
// greičiu, lėtesniu už elfą. Kol elfas juda, šuo atsilieka, o kai stovi – vis
// artėja. Priėjęs pagriebia batą ir nubėga į šalį; be bato elfas eina 35 % lėčiau.
// Batą atgauti galima paliečiant šunį (jis porą kartų pabėga, nes mano, kad žaidžiat).
// Atgavus batą šuo pasišalina ir po kurio laiko vėl užuodžia pėdsakus.
// Perkeltas elfas (rūkas, ledas, ola) pėdsakus nutraukia – šuo turi ieškoti iš naujo.
(function (G) {
  const TAU = G.TAU;
  const SPEED = 100, RUN = 235, STEP = 7, BEHIND = 560, SLOW = 0.65;

  const d = {
    nr: 18,
    title: 'Grinčo šuo',
    wake: 250, // po 250 s žaidimo – Grinčas pradeda pamažu (žr. js/disruptions.js)
    wakeText: 'Grinčo šuo užuodė tavo pėdsakus! Nestovėk vietoje, kitaip jis pagriebs batą.',
    onWake() { this.timer = 6; },
    about: 'Grinčo šuo eina tavo pėdsakais. Kol judi – atsilieka, kai stovi – artėja. Priėjęs pagriebia batą ir nubėga; be bato eini lėčiau, kol jo neatgausi.',
    practice: { x: 1200, y: 1240 },
    dog: null,
    trail: [],
    state: 'away', // away → follow → run (su batu) → sit (su batu) → away
    timer: 0,
    boot: true,
    steals: 0,
    dashes: 0,
    walk: 0,
    lastP: null,

    reset(game) {
      this.trail = [];
      this.boot = true;
      this.steals = 0;
      this.state = 'away';
      this.timer = game.practice && game.practiceNr === 18 ? 3 : 45;
      this.dog = { x: 0, y: 0, r: 9, face: 1, i: 0, vx: 0, vy: 0 };
      this.lastP = null;
    },

    // pėdsakai: elfo kelias taškais kas STEP px
    track() {
      const P = G.player;
      if (P.hidden > 0) return;
      if (this.lastP && G.dist(P.x, P.y, this.lastP.x, this.lastP.y) > 60) {
        // elfas perkeltas – pėdsakai nutrūko
        this.trail = [];
        if (this.state === 'follow') this.lose();
      }
      this.lastP = { x: P.x, y: P.y };
      const last = this.trail[this.trail.length - 1];
      if (!last || G.dist(last.x, last.y, P.x, P.y) >= STEP) this.trail.push({ x: P.x, y: P.y });
      if (this.trail.length > 1500) {
        this.trail.splice(0, 300);
        this.dog.i = Math.max(0, this.dog.i - 300);
      }
    },

    // šuo užuodžia pėdsakus ir pasirodo jais BEHIND px už elfo
    release() {
      const tr = this.trail;
      if (tr.length < 2) return false;
      let k = tr.length - 1, run = 0;
      while (k > 0 && run < BEHIND) {
        run += G.dist(tr[k].x, tr[k].y, tr[k - 1].x, tr[k - 1].y);
        k--;
      }
      this.dog.x = tr[k].x;
      this.dog.y = tr[k].y;
      this.dog.i = k;
      this.state = 'follow';
      G.fx.puff(this.dog.x, this.dog.y, 'rgba(240,246,255,0.9)', 8);
      G.audio.play('bark');
      G.toast('Grinčo šuo užuodė tavo pėdsakus! Nestovėk vietoje.', 'grinch');
      return true;
    },

    lose() {
      this.state = 'away';
      this.timer = 12;
      G.fx.puff(this.dog.x, this.dog.y, 'rgba(240,246,255,0.9)', 8);
    },

    trailLeft() {
      const tr = this.trail, dg = this.dog;
      if (!tr.length) return 0;
      let s = G.dist(dg.x, dg.y, tr[Math.min(dg.i, tr.length - 1)].x, tr[Math.min(dg.i, tr.length - 1)].y);
      for (let k = dg.i; k < tr.length - 1; k++) s += G.dist(tr[k].x, tr[k].y, tr[k + 1].x, tr[k + 1].y);
      return s + G.dist(tr[tr.length - 1].x, tr[tr.length - 1].y, G.player.x, G.player.y);
    },

    steal() {
      const P = G.player, dg = this.dog;
      this.boot = false;
      this.steals++;
      this.state = 'run';
      this.timer = 2.4;
      this.dashes = 0;
      const a = Math.atan2(dg.y - P.y, dg.x - P.x) + G.rand(-0.6, 0.6);
      dg.vx = Math.cos(a) * RUN;
      dg.vy = Math.sin(a) * RUN;
      P.hit({ stun: 0.35 });
      G.audio.play('bark');
      G.audio.play('pickup');
      G.toast('Šuo pagriebė tavo batą ir nubėgo! Be bato eini lėčiau.', 'bad');
    },

    recover() {
      this.boot = true;
      this.state = 'away';
      this.timer = G.rand(30, 40);
      this.trail = [];
      G.audio.play('squeak');
      G.fx.burst(this.dog.x, this.dog.y - 10, '#ffd76a', 14, 90, 0.6);
      G.fx.puff(this.dog.x, this.dog.y, 'rgba(240,246,255,0.9)', 10);
      G.score.add(25, this.dog.x, this.dog.y - 30);
      G.toast('Batas vėl ant kojos! Šuo nubėgo pas Grinčą.', 'gold');
    },

    dash() {
      const P = G.player, dg = this.dog;
      this.dashes++;
      this.state = 'run';
      this.timer = 0.9;
      const a = Math.atan2(dg.y - P.y, dg.x - P.x) + G.rand(-0.9, 0.9);
      dg.vx = Math.cos(a) * RUN;
      dg.vy = Math.sin(a) * RUN;
      G.audio.play('bark');
    },

    update(dt) {
      const P = G.player, dg = this.dog;
      P.bare = !this.boot; // vietoje bato – kojinė (piešia player.js)
      this.track();
      if (G.world.inCave(P.x) && this.state === 'follow') this.lose();

      if (this.state === 'away') {
        this.timer -= dt;
        if (this.timer <= 0 && !G.world.inCave(P.x) && P.hidden <= 0) {
          if (!this.release()) this.timer = 2;
        }
        return;
      }

      if (this.state === 'follow') {
        let move = SPEED * dt;
        const tr = this.trail;
        while (move > 0 && dg.i < tr.length) {
          const t = tr[dg.i];
          const dd = G.dist(dg.x, dg.y, t.x, t.y);
          if (dd <= move) {
            dg.x = t.x;
            dg.y = t.y;
            move -= dd;
            dg.i++;
          } else {
            dg.face = t.x >= dg.x ? 1 : -1;
            dg.x += ((t.x - dg.x) / dd) * move;
            dg.y += ((t.y - dg.y) / dd) * move;
            move = 0;
          }
        }
        if (move > 0) {
          // pėdsakai baigėsi – eina tiesiai prie elfo
          const dd = G.dist(dg.x, dg.y, P.x, P.y);
          if (dd > 1) {
            dg.face = P.x >= dg.x ? 1 : -1;
            dg.x += ((P.x - dg.x) / dd) * Math.min(dd, move);
            dg.y += ((P.y - dg.y) / dd) * Math.min(dd, move);
          }
        }
        this.walk += dt;
        const near = G.dist(dg.x, dg.y, P.x, P.y);
        if (near < 120) G.once('dog-near', () => G.toast('Šuo jau visai šalia – judėk!', 'bad'));
        if (near < 22 && P.hidden <= 0) {
          if (this.boot) this.steal();
          else this.lose();
        }
        return;
      }

      if (this.state === 'run') {
        this.timer -= dt;
        dg.face = dg.vx >= 0 ? 1 : -1;
        const ox = dg.x, oy = dg.y;
        G.world.move(dg, dg.vx * dt, dg.vy * dt);
        // atsitrenkęs pasuka
        if (G.dist(ox, oy, dg.x, dg.y) < RUN * dt * 0.4) {
          const a = Math.atan2(dg.vy, dg.vx) + (Math.random() < 0.5 ? 1 : -1) * G.rand(0.8, 1.6);
          dg.vx = Math.cos(a) * RUN;
          dg.vy = Math.sin(a) * RUN;
        }
        this.walk += dt * 2;
        if (this.timer <= 0) this.state = 'sit';
      } else if (this.state === 'sit') {
        dg.face = P.x >= dg.x ? 1 : -1;
        const near = G.dist(dg.x, dg.y, P.x, P.y);
        if (near < 70 && this.dashes < 2 && P.hidden <= 0) this.dash();
        else if (near < 26 && P.hidden <= 0) this.recover();
      }
    },

    speedFactor() {
      return this.boot ? 1 : SLOW;
    },

    drawDog(g, t) {
      const dg = this.dog;
      const moving = this.state === 'follow' || this.state === 'run';
      const leg = moving ? Math.sin(this.walk * (this.state === 'run' ? 22 : 14)) * 3 : 0;
      const wag = Math.sin(t * (this.state === 'sit' ? 14 : 8)) * 0.5;
      g.save();
      g.translate(dg.x, dg.y);
      g.scale(dg.face * 1.3, 1.3);
      // kojos
      g.fillStyle = '#4a3b30';
      g.fillRect(-9 + leg, -6, 3, 7);
      g.fillRect(-4 - leg, -6, 3, 7);
      g.fillRect(5 + leg, -6, 3, 7);
      g.fillRect(9 - leg, -6, 3, 7);
      // uodega
      g.strokeStyle = '#5b4a3c';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-11, -12);
      g.quadraticCurveTo(-17, -18 - wag * 6, -15 + wag * 4, -24);
      g.stroke();
      // kūnas (kudlotas)
      g.fillStyle = '#6b5848';
      g.beginPath();
      g.ellipse(0, -11, 13, 7, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#7d6957';
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        g.arc(k * 5, -16, 3.2, 0, TAU);
        g.fill();
      }
      // galva
      const hy = this.state === 'sit' ? -20 : -17;
      g.fillStyle = '#6b5848';
      g.beginPath();
      g.arc(13, hy, 6.5, 0, TAU);
      g.fill();
      g.fillStyle = '#3a2d24';
      g.beginPath();
      g.ellipse(9, hy - 5, 2.5, 5, -0.5, 0, TAU); // ausis
      g.fill();
      g.fillStyle = '#7d6957';
      g.beginPath();
      g.ellipse(18, hy + 1.5, 4, 3, 0, 0, TAU); // snukis
      g.fill();
      g.fillStyle = '#1b1410';
      g.beginPath();
      g.arc(21.5, hy + 0.5, 1.6, 0, TAU); // nosis
      g.arc(14.5, hy - 2, 1.1, 0, TAU); // akis
      g.fill();
      // žalias Grinčo antkaklis
      g.fillStyle = '#5aa83c';
      g.fillRect(8, hy + 3, 7, 2.5);
      // batas dantyse
      if (!this.boot) {
        g.fillStyle = '#7a4a26';
        g.fillRect(17, hy + 3, 9, 5);
        g.fillRect(23, hy - 2, 3.5, 7);
        g.fillStyle = '#d8352b';
        g.fillRect(22.5, hy - 3, 4.5, 2);
      }
      g.restore();
    },

    sprites(list, v) {
      if (this.state === 'away') return;
      const dg = this.dog;
      if (dg.x < v.x0 - 40 || dg.x > v.x1 + 40 || dg.y < v.y0 - 10 || dg.y - 40 > v.y1) return;
      list.push({ y: dg.y, draw: (g, t) => {
        G.draw.shadow(g, dg.x + 2, dg.y + 1, 15, 4);
        this.drawDog(g, t);
      } });
    },

    drawGround(g, v) {
      // šuns uostomi pėdsakai šiek tiek žalsvi
      if (this.state !== 'follow') return;
      const tr = this.trail;
      g.fillStyle = 'rgba(110,170,90,0.22)';
      for (let k = Math.max(this.dog.i, tr.length - 160); k < tr.length; k += 3) {
        const p = tr[k];
        if (p.x < v.x0 || p.x > v.x1 || p.y < v.y0 || p.y > v.y1) continue;
        g.fillRect(p.x - 1.5, p.y, 3, 2);
      }
    },

    goals(add) {
      if (!this.boot) add('Atgauk batą iš Grinčo šuns', false);
    },

    status(add) {
      if (!this.boot) add('🧦 Šuo nusinešė batą – eini lėčiau!', 'bad');
      else if (this.state === 'follow') {
        const m = Math.round(this.trailLeft() / 30);
        add(`🐕 Šuo tavo pėdsakais: ${m} m`, m < 6 ? 'bad' : 'grinch');
      }
    },

    minimap(m, k, t) {
      if (this.state === 'away') return;
      m.fillStyle = this.boot ? '#6b5848' : Math.sin(t * 6) > 0 ? '#d8352b' : '#7a4a26';
      m.beginPath();
      m.arc(this.dog.x * k, this.dog.y * k, 2.5, 0, TAU);
      m.fill();
    }
  };

  G.registerDisruption(d);
})(window.G);
