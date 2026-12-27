'use strict';
// Grinčo išdaiga Nr. 19 (gruodžio 20 d.): Pagreitintas laikrodis.
// Sąlyga: „Grinčas užbūrė laikrodį, ir šis ėmė skubėti, todėl žaidimo laikas bėga
// dvigubai greičiau. Veikėjas turi surasti laikrodį ir atidaryti jo langelį, kad jį
// pataisytų, o viduje randa nuotrauką su Kalėdų Seneliu ir Grinču, darytą prieš 50 metų.“
//
// Sniego laukų pietryčiuose stovi senas kaimelio laikrodžio bokštas. Grinčas jį užbūrė:
// rodyklės sukasi kaip pašėlusios, o žaidimo laikas (iki vidurnakčio) bėga dvigubai
// greičiau. Bokštą išduoda skubus tiksėjimas – kuo arčiau, tuo garsiau; po minutės jis
// ima mirksėti ir žemėlapyje. Atidarius laikrodžio langelį (E), kerai nutrūksta, o
// viduje elfas randa seną nuotrauką (game.hasPhoto) – ji pravers finalinėje kovoje.
(function (G) {
  const TAU = G.TAU;
  const TOWER = { x: 2230, y: 1640 };
  const HINT = 60; // po kiek sekundžių bokštas parodomas žemėlapyje

  const d = {
    nr: 19,
    title: 'Pagreitintas laikrodis',
    wake: 60, // po 60 s žaidimo – Grinčas pradeda pamažu (žr. js/disruptions.js)
    wakeText: 'Grinčas užbūrė kaimelio laikrodį – laikas bėga dvigubai greičiau! Surask laikrodį: klausyk tiksėjimo.',
    sleeps: ['timeScale', 'status', 'goals'], // laikrodį atidaryti galima ir anksčiau
    onWake() { return !this.fixed; },
    about: 'Grinčas užbūrė laikrodį – laikas iki vidurnakčio bėga dvigubai greičiau. Surask laikrodžio bokštą (klausyk tiksėjimo) ir atidaryk jo langelį. Viduje laukia sena nuotrauka.',
    practice: { x: 2060, y: 1560 },
    fixed: false,
    spin: 0,
    tickAcc: 0,
    since: 0,

    setup(world) {
      world.clearAround(TOWER.x, TOWER.y, 70);
      world.rects.push({ x: TOWER.x - 26, y: TOWER.y - 22, w: 52, h: 24 });
      world.statics.push({ y: TOWER.y, x: TOWER.x, kind: 'clockTower', w: 70, h: 190, draw: (g, t) => this.drawTower(g, t) });
      world.addSign(TOWER.x - 70, TOWER.y + 30, 'Laikrodžio bokštas', 'Kaimelio laikrodis jau šimtą metų skaičiuoja laiką iki Kalėdų. Langelis atsidaro iš priekio.');
      world.groundPainters.push((g) => {
        g.fillStyle = 'rgba(120,110,100,0.25)';
        g.beginPath();
        g.ellipse(TOWER.x, TOWER.y + 2, 56, 22, 0, 0, TAU);
        g.fill();
      });
    },

    reset(game) {
      this.fixed = !!game.practice && game.practiceNr !== 19;
      game.hasPhoto = false;
      this.since = 0;
      this.spin = 0;
      this.tickAcc = 0;
      // apie užkerėtą laikrodį pranešama, kai išdaiga pabunda (wake)
    },

    timeScale(v) {
      return this.fixed ? v : v * 2;
    },

    open(game) {
      this.fixed = true;
      game.hasPhoto = true;
      G.audio.play('unlock');
      G.audio.play('chime');
      G.fx.burst(TOWER.x, TOWER.y - 140, '#ffd76a', 30, 140, 1);
      G.score.add(50, TOWER.x, TOWER.y - 170);
      G.emit('photo');
      G.dialog.open({
        title: 'Laikrodžio langelis',
        text: 'Atidarei laikrodžio langelį – Grinčo kerai nutrūko, ir laikrodis vėl eina ramiai. Ant krumpliaračių gulėjo sena, pageltusi nuotrauka: jaunas Kalėdų Senelis ir mažas žalias Grinčas stovi apsikabinę prie dirbtuvių ir abu šypsosi. Kitoje pusėje užrašyta: „Dirbtuvėse. Prieš 50 metų.“ Pasiimi ją su savimi.',
        art: (g, w, h) => this.drawPhoto(g, w, h),
        choices: [{ label: 'Pasiimti nuotrauką', fn: () => {} }]
      });
    },

    update(dt, game) {
      const P = G.player;
      this.spin += dt * (this.fixed ? 0 : 1);
      if (this.fixed) {
        if (G.dist(P.x, P.y, TOWER.x, TOWER.y) < 80 && P.hidden <= 0) G.act.offer('Pažiūrėti į laikrodį', () => G.toast(`Laikrodis rodo ${G.fmtClock(game.minutes)}. Viskas tvarkoje.`, 'ok'), -2);
        return;
      }
      this.since += dt;
      // skubus tiksėjimas: girdisi iš toli, kuo arčiau – tuo garsiau
      const dd = G.dist(P.x, P.y, TOWER.x, TOWER.y);
      this.tickAcc += dt;
      if (this.tickAcc >= 0.25 && !G.world.inCave(P.x)) {
        this.tickAcc = 0;
        const vol = Math.max(0, 1 - dd / 1100);
        if (vol > 0.04) G.audio.play('tickAt', vol);
      }
      if (dd < 70 && P.hidden <= 0) G.act.offer('Atidaryti laikrodžio langelį', () => this.open(game), 2);
    },

    drawTower(g, t) {
      const x = TOWER.x, y = TOWER.y;
      // pamatas ir bokštas
      g.fillStyle = '#6d6a72';
      g.fillRect(x - 28, y - 26, 56, 26);
      g.fillStyle = '#8a7058';
      g.fillRect(x - 22, y - 150, 44, 126);
      g.fillStyle = '#76604b';
      for (let k = 0; k < 6; k++) g.fillRect(x - 22, y - 140 + k * 20, 44, 2);
      g.fillStyle = '#5b4a3a';
      g.fillRect(x + 12, y - 150, 10, 126);
      // stogas su sniegu
      g.fillStyle = '#7a2f2a';
      g.beginPath();
      g.moveTo(x - 30, y - 150);
      g.lineTo(x, y - 190);
      g.lineTo(x + 30, y - 150);
      g.closePath();
      g.fill();
      g.fillStyle = '#f2f6ff';
      g.beginPath();
      g.moveTo(x - 30, y - 150);
      g.lineTo(x - 14, y - 170);
      g.lineTo(x - 2, y - 162);
      g.lineTo(x + 12, y - 172);
      g.lineTo(x + 30, y - 150);
      g.lineTo(x + 30, y - 146);
      g.lineTo(x - 30, y - 146);
      g.closePath();
      g.fill();
      // laikrodžio ciferblatas
      const cx = x, cy = y - 118;
      if (!this.fixed) {
        const gr = g.createRadialGradient(cx, cy, 4, cx, cy, 34);
        gr.addColorStop(0, `rgba(120,220,90,${0.45 + 0.2 * Math.sin(t * 9)})`);
        gr.addColorStop(1, 'rgba(120,220,90,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(cx, cy, 34, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#f7f0d8';
      g.strokeStyle = '#3a2d24';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(cx, cy, 16, 0, TAU);
      g.fill();
      g.stroke();
      g.fillStyle = '#3a2d24';
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU;
        g.fillRect(cx + Math.cos(a) * 13 - 0.8, cy + Math.sin(a) * 13 - 0.8, 1.6, 1.6);
      }
      // rodyklės: užkerėtos sukasi pašėlusiai, pataisytos rodo žaidimo laiką
      const m = G.game.minutes + 18 * 60;
      const hA = this.fixed ? ((m / 60) % 12) / 12 * TAU - Math.PI / 2 : this.spin * 9;
      const mA = this.fixed ? (m % 60) / 60 * TAU - Math.PI / 2 : this.spin * 31;
      g.strokeStyle = '#3a2d24';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(hA) * 8, cy + Math.sin(hA) * 8);
      g.stroke();
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(mA) * 12, cy + Math.sin(mA) * 12);
      g.stroke();
      // langelis su švytuokle
      g.fillStyle = '#2b2220';
      g.fillRect(x - 10, y - 92, 20, 40);
      g.strokeStyle = '#c9a24a';
      g.lineWidth = 2;
      g.strokeRect(x - 10, y - 92, 20, 40);
      const sw = Math.sin(t * (this.fixed ? 3 : 12)) * (this.fixed ? 0.35 : 0.6);
      g.beginPath();
      g.moveTo(x, y - 90);
      g.lineTo(x + Math.sin(sw) * 26, y - 90 + Math.cos(sw) * 26);
      g.stroke();
      g.fillStyle = '#e0b54a';
      g.beginPath();
      g.arc(x + Math.sin(sw) * 26, y - 90 + Math.cos(sw) * 26, 4, 0, TAU);
      g.fill();
      if (this.fixed) {
        // atidarytas langelis
        g.fillStyle = '#8a7058';
        g.fillRect(x - 24, y - 92, 13, 40);
      }
      // durys
      g.fillStyle = '#4a3527';
      g.fillRect(x - 9, y - 44, 18, 20);
    },

    drawPhoto(g, w, h) {
      g.fillStyle = '#2a2018';
      g.fillRect(0, 0, w, h);
      const px = w / 2 - 110, py = 14, pw = 220, ph = h - 28;
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(-0.04);
      g.translate(-w / 2, -h / 2);
      g.fillStyle = '#efe4c4';
      g.fillRect(px, py, pw, ph);
      // sepija
      g.fillStyle = '#c9b48a';
      g.fillRect(px + 10, py + 10, pw - 20, ph - 34);
      g.fillStyle = '#b39a6c';
      g.fillRect(px + 10, py + 10, pw - 20, 50);
      // dirbtuvės fone
      g.fillStyle = '#8f7650';
      g.fillRect(px + 120, py + 34, 80, 60);
      g.beginPath();
      g.moveTo(px + 114, py + 36);
      g.lineTo(px + 160, py + 16);
      g.lineTo(px + 206, py + 36);
      g.fill();
      g.fillStyle = '#d9c79c';
      g.fillRect(px + 150, py + 60, 14, 34);
      // jaunas Kalėdų Senelis
      const sx = px + 72, sy = py + 132;
      g.fillStyle = '#6e5636';
      g.fillRect(sx - 16, sy - 56, 32, 50);
      g.fillStyle = '#e3d3ae';
      g.beginPath();
      g.arc(sx, sy - 66, 11, 0, TAU);
      g.fill();
      g.fillStyle = '#f6eed8';
      g.beginPath();
      g.ellipse(sx, sy - 58, 10, 7, 0, 0, Math.PI);
      g.fill();
      g.fillStyle = '#6e5636';
      g.beginPath();
      g.moveTo(sx - 12, sy - 72);
      g.lineTo(sx + 4, sy - 92);
      g.lineTo(sx + 12, sy - 72);
      g.fill();
      g.fillStyle = '#4a3a24';
      g.fillRect(sx - 3, sy - 68, 2, 2);
      g.fillRect(sx + 3, sy - 68, 2, 2);
      // mažas Grinčas
      const gx = px + 122, gy = py + 132;
      g.fillStyle = '#8c9a64';
      g.fillRect(gx - 9, gy - 34, 18, 30);
      g.beginPath();
      g.arc(gx, gy - 42, 9, 0, TAU);
      g.fill();
      g.fillStyle = '#6e7a48';
      g.fillRect(gx - 3, gy - 40, 2, 2);
      g.fillRect(gx + 3, gy - 40, 2, 2);
      g.strokeStyle = '#4a3a24';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(gx, gy - 38, 4, 0.2, Math.PI - 0.2);
      g.stroke();
      // apsikabinę
      g.strokeStyle = '#6e5636';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(sx + 14, sy - 46);
      g.quadraticCurveTo(gx - 6, gy - 48, gx + 8, gy - 30);
      g.stroke();
      // užrašas
      g.fillStyle = '#5a4630';
      g.font = 'italic 13px Nunito, sans-serif';
      g.textAlign = 'center';
      g.fillText('Dirbtuvėse. Prieš 50 metų.', w / 2, py + ph - 9);
      // pageltę kraštai
      g.strokeStyle = 'rgba(120,90,40,0.35)';
      g.lineWidth = 6;
      g.strokeRect(px + 3, py + 3, pw - 6, ph - 6);
      g.restore();
    },

    lights(add) {
      add(TOWER.x, TOWER.y - 118, this.fixed ? 70 : 110, this.fixed ? 0.5 : 0.8);
    },

    status(add, game) {
      if (!this.fixed) add('⏩ Laikas ×2 – surask laikrodį', 'grinch');
      else if (G.game.hasPhoto) add('📷 Sena nuotrauka', 'ok');
    },

    goals(add) {
      add(this.fixed ? 'Laikrodis pataisytas, laikas bėga įprastai' : 'Surask užkerėtą laikrodį (klausyk tiksėjimo)', this.fixed);
    },

    minimap(m, k, t) {
      if (this.fixed || this.since < HINT) return;
      if (Math.sin(t * 5) < 0) return;
      m.fillStyle = '#8bd94f';
      m.beginPath();
      m.arc(TOWER.x * k, TOWER.y * k, 3.5, 0, TAU);
      m.fill();
    }
  };

  G.registerDisruption(d);
})(window.G);
