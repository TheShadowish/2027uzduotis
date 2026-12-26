'use strict';
// Grinčo išdaiga Nr. 5 (gruodžio 6 d.): Užrakinti vartai.
// Sąlyga: „Grinčas paslėpė tris rakto dalis. Vartai atsidaro tik surinkus visas tris dalis.“
//
// Į Grinčo kaminų slėnį (ten šukė ir įėjimas į Grinčo olą) veda vieni vartai su
// žaliąja Grinčo spyna. Trys rakto dalys – galvutė, kotas ir barzdelė – paslėptos
// miške, Ledo uolose ir už ežero. Jos nešviečia mini žemėlapyje, tik tyliai
// sužiba arti. Su visomis trimis dalimis priėjus prie vartų, raktas susideda ir
// vartai atsidaro.
(function (G) {
  const TAU = G.TAU;
  const GATE = { x: 1500, y: 524, w: 200, h: 42 };
  const PARTS = [
    { x: 690, y: 880, name: 'galvutė', where: 'miške' },
    { x: 820, y: 236, name: 'kotas', where: 'Ledo uolose' },
    { x: 2318, y: 1236, name: 'barzdelė', where: 'už ežero' }
  ];

  const d = {
    nr: 5,
    title: 'Užrakinti vartai',
    about: 'Į Grinčo kaminų slėnį veda užrakinti vartai. Grinčas paslėpė tris rakto dalis – vartai atsidaro tik surinkus visas tris.',
    practice: { x: 1600, y: 640 },
    gate: null,
    parts: [],
    got: 0,
    open: false,
    openT: 0,
    nagT: 0,

    setup(world) {
      this.gate = Object.assign({ gate: true }, GATE);
      world.rects.push(this.gate);
      // slėnio rytinis kraštas uždaromas, kad vartų nebūtų galima apeiti pakraščiu
      world.rects.push({ x: 2360, y: 40, w: 40, h: 530 });
      for (const p of PARTS) world.clearAround(p.x, p.y, 40);
      world.clearAround(1600, 610, 30);
    },

    reset(game) {
      this.parts = PARTS.map((p, i) => Object.assign({ i, taken: false }, p));
      this.got = 0;
      // treniruojant kitas išdaigas vartai atidaryti
      this.open = !!game.practice && game.practiceNr !== 5;
      this.openT = this.open ? 1 : 0;
      this.gate.off = this.open;
      this.nagT = 0;
    },

    unlock() {
      this.open = true;
      this.openT = 0;
      this.gate.off = true;
      G.audio.play('unlock');
      G.fx.burst(GATE.x + GATE.w / 2, GATE.y - 10, '#ffd76a', 30, 140, 1);
      G.fx.burst(GATE.x + GATE.w / 2, GATE.y - 10, 'rgba(140,230,100,0.9)', 16, 100, 0.8);
      G.toast('Raktas susidėjo – vartai atsidarė!', 'gold');
    },

    update(dt) {
      const P = G.player;
      if (this.open && this.openT < 1) this.openT = Math.min(1, this.openT + dt / 1.2);
      if (this.nagT > 0) this.nagT -= dt;
      if (P.hidden > 0) return;
      for (const p of this.parts) {
        if (p.taken || G.dist(P.x, P.y - 6, p.x, p.y) > 22) continue;
        p.taken = true;
        this.got++;
        G.audio.play('pickup');
        G.fx.burst(p.x, p.y - 8, '#ffe9a0', 18, 100, 0.7);
        G.toast(`Rakto dalis (${p.name}) rasta! ${this.got}/3`, 'gold');
        G.emit('keypart', p);
      }
      if (this.open) return;
      const gx = GATE.x + GATE.w / 2, gy = GATE.y + GATE.h;
      if (G.dist(P.x, P.y, gx, gy) < 90) {
        if (this.got >= 3) this.unlock();
        else if (this.nagT <= 0) {
          this.nagT = 4;
          const left = PARTS.filter((p, i) => !this.parts[i].taken).map((p) => p.where).join(', ');
          G.toast(`Vartai užrakinti: rakto dalys ${this.got}/3. Ieškok ${left}.`, 'bad');
          G.audio.play('locked');
        }
      }
    },

    drawPart(g, p, t) {
      const bob = Math.sin(t * 2.5 + p.i) * 2;
      g.save();
      g.translate(p.x, p.y);
      G.draw.shadow(g, 0, 3, 8, 3);
      g.translate(0, -10 + bob);
      g.rotate(-0.5 + p.i * 0.3);
      g.fillStyle = '#e8b53a';
      g.strokeStyle = '#7a5410';
      g.lineWidth = 1.5;
      if (p.i === 0) {
        // galvutė (žiedas)
        g.beginPath();
        g.arc(0, 0, 7, 0, TAU);
        g.arc(0, 0, 3, 0, TAU, true);
        g.fill('evenodd');
        g.stroke();
      } else if (p.i === 1) {
        // kotas
        g.fillRect(-9, -2, 18, 4);
        g.strokeRect(-9, -2, 18, 4);
      } else {
        // barzdelė
        g.beginPath();
        g.moveTo(-6, -2); g.lineTo(6, -2); g.lineTo(6, 6); g.lineTo(3, 6); g.lineTo(3, 3); g.lineTo(0, 3); g.lineTo(0, 6); g.lineTo(-6, 6);
        g.closePath();
        g.fill();
        g.stroke();
      }
      g.restore();
      // retas žybtelėjimas
      const tw = Math.sin(t * 2 + p.i * 2.1);
      if (tw > 0.93) {
        const r = (tw - 0.93) * 120;
        g.strokeStyle = 'rgba(255,250,220,0.9)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(p.x - r, p.y - 12); g.lineTo(p.x + r, p.y - 12);
        g.moveTo(p.x, p.y - 12 - r); g.lineTo(p.x, p.y - 12 + r);
        g.stroke();
      }
    },

    drawGate(g, t) {
      const x0 = GATE.x, x1 = GATE.x + GATE.w, base = GATE.y + GATE.h;
      const lift = this.openT * 74; // grotos pakyla į viršų
      // grotos
      if (lift < 74) {
        g.save();
        g.beginPath();
        g.rect(x0 + 10, base - 92, GATE.w - 20, 92);
        g.clip();
        g.translate(0, -lift);
        g.fillStyle = '#3c4a3a';
        for (let x = x0 + 18; x < x1 - 10; x += 16) g.fillRect(x, base - 86, 5, 84);
        g.fillRect(x0 + 10, base - 70, GATE.w - 20, 6);
        g.fillRect(x0 + 10, base - 30, GATE.w - 20, 6);
        g.fillStyle = 'rgba(200,230,255,0.25)';
        for (let x = x0 + 18; x < x1 - 10; x += 16) g.fillRect(x, base - 86, 1.5, 84);
        g.restore();
      }
      // stulpai
      for (const px of [x0 + 2, x1 - 18]) {
        g.fillStyle = '#5b6a85';
        g.fillRect(px, base - 104, 16, 104);
        g.fillStyle = '#f4f8ff';
        g.fillRect(px - 2, base - 110, 20, 8);
      }
      // sąrama su Grinčo ženklu
      g.fillStyle = '#4b5d80';
      g.fillRect(x0, base - 112, GATE.w, 14);
      g.fillStyle = '#f4f8ff';
      g.fillRect(x0, base - 116, GATE.w, 5);
      // spyna su trimis lizdais
      if (!this.open || this.openT < 1) {
        const cx = (x0 + x1) / 2, cy = base - 46 - lift;
        g.fillStyle = '#5aa83c';
        g.strokeStyle = '#2e5c1f';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(cx, cy - 12, 9, Math.PI, 0);
        g.stroke();
        g.fillRect(cx - 14, cy - 12, 28, 24);
        g.strokeRect(cx - 14, cy - 12, 28, 24);
        for (let k = 0; k < 3; k++) {
          g.fillStyle = k < this.got ? '#ffd76a' : '#1c2e14';
          g.beginPath();
          g.arc(cx - 8 + k * 8, cy, 3, 0, TAU);
          g.fill();
        }
      }
    },

    sprites(list, v) {
      for (const p of this.parts) {
        if (p.taken || p.x < v.x0 - 30 || p.x > v.x1 + 30 || p.y < v.y0 - 30 || p.y > v.y1 + 30) continue;
        list.push({ y: p.y, draw: (g, t) => this.drawPart(g, p, t) });
      }
      if (GATE.x + GATE.w > v.x0 && GATE.x < v.x1 && GATE.y - 120 < v.y1 && GATE.y + 60 > v.y0) {
        list.push({ y: GATE.y + GATE.h, draw: (g, t) => this.drawGate(g, t) });
      }
    },

    lights(add) {
      for (const p of this.parts) if (!p.taken) add(p.x, p.y - 10, 34, 0.5);
    },

    goals(add) {
      add(this.open ? 'Šiaurės vartai atrakinti' : `Surink rakto dalis ir atrakink šiaurės vartus (${this.got}/3)`, this.open);
    },

    status(add) {
      if (!this.open && this.got > 0) add(`🔑 Rakto dalys ${this.got}/3`, 'ok');
    },

    minimap(m, k) {
      m.fillStyle = this.open ? '#8bd94f' : '#d8352b';
      m.fillRect(GATE.x * k, GATE.y * k, GATE.w * k, 2.5);
    }
  };

  G.registerDisruption(d);
})(window.G);
