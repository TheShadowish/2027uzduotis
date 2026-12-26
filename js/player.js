'use strict';
// Elfas Žiburėlis: judėjimas, smūgiai, sugrįžimas į tašką ir piešimas.
(function (G) {
  const TAU = G.TAU;
  const SPEED = 175;
  const JUMP = 300, GRAVITY = 1100; // šuolis ~0,55 s, iki ~40 px aukščio

  const P = G.player = {
    x: 0, y: 0, r: 12,
    vx: 0, vy: 0, kx: 0, ky: 0,
    face: 1, walk: 0, moving: false, view: 'front', idleT: 0, landT: 0, lastStep: 0,
    carry: false, bare: false, // nešama dovana (Nr. 16), nusinešto bato vietoje kojinė (Nr. 18)
    stun: 0, blink: 0, hidden: 0, pending: null,
    speedMul: 1, inDrift: false,
    z: 0, vz: 0, // šuolio aukštis ir greitis aukštyn
    prints: [], printAcc: 0,

    reset(x, y) {
      this.x = x; this.y = y;
      this.vx = this.vy = this.kx = this.ky = 0;
      this.stun = this.blink = this.hidden = 0;
      this.z = this.vz = 0;
      this.pending = null;
      this.prints.length = 0;
      this.inDrift = false;
      this.view = 'front';
      this.landT = 0;
      this.carry = this.bare = false;
    },

    // Ar elfą šiuo metu galima sužeisti (ne mirkčioja ir nėra perkeliamas)
    vulnerable() {
      return this.hidden <= 0 && this.blink <= 0;
    },

    hit(opts) {
      if (!this.vulnerable()) return false;
      this.stun = opts.stun || 0.8;
      this.blink = (opts.stun || 0.8) + 1;
      this.kx = opts.kx || 0;
      this.ky = opts.ky || 0;
      return true;
    },

    // Elfas išnyksta ir atsiranda nurodytoje vietoje.
    respawn(x, y, opts = {}) {
      if (this.hidden > 0) return;
      this.pending = { x, y };
      this.hidden = opts.delay || 0.8;
      this.hideKind = opts.kind || 'poof';
      this.vx = this.vy = this.kx = this.ky = 0;
      this.z = this.vz = 0;
    },

    update(dt) {
      if (this.hidden > 0) {
        this.hidden -= dt;
        if (this.hidden <= 0 && this.pending) {
          this.x = this.pending.x;
          this.y = this.pending.y;
          this.pending = null;
          this.blink = 1.4;
          this.prints.length = 0;
        }
        this.moving = false;
        return;
      }
      if (this.stun > 0) this.stun -= dt;
      if (this.blink > 0) this.blink -= dt;

      const a = G.D.reduce('axis', G.input.axis()); // išdaigos gali sukeisti kryptis
      const ctrl = this.stun > 0 ? 0 : 1;

      // šuolis (tarpas arba mygtukas „Šokti“): per žemas kliūtis galima peršokti
      const jump = G.input.took('Space');
      if (jump && ctrl && this.z <= 0) {
        this.vz = JUMP;
        G.audio.play('jump');
      }
      if (this.z > 0 || this.vz > 0) {
        this.vz -= GRAVITY * dt;
        this.z += this.vz * dt;
        if (this.z <= 0) {
          this.z = this.vz = 0;
          this.landT = 0.18;
          G.fx.puff(this.x, this.y, 'rgba(240,246,255,0.9)', 6);
        }
      }
      // ore pusnys ir kitos lėtinančios zonos neveikia
      this.speedMul = this.z > 0 ? Math.max(1, G.D.speed(this.x, this.y)) : G.D.speed(this.x, this.y);
      const spd = SPEED * this.speedMul * ctrl;
      const k = 1 - Math.exp(-dt * 14);
      this.vx += (a.x * spd - this.vx) * k;
      this.vy += (a.y * spd - this.vy) * k;
      const kd = Math.exp(-dt * 6);
      this.kx *= kd;
      this.ky *= kd;

      const ox = this.x, oy = this.y;
      G.world.move(this, (this.vx + this.kx) * dt, (this.vy + this.ky) * dt);
      const moved = Math.hypot(this.x - ox, this.y - oy);
      this.moving = moved > 0.4;
      if (Math.abs(a.x) > 0.1 && ctrl) this.face = a.x > 0 ? 1 : -1;
      if (this.landT > 0) this.landT -= dt;
      // žingsnių fazė priklauso nuo nueito kelio: pusnyje ar su sunkia dovana žingsniai lėtesni
      if (this.moving && this.z <= 0) {
        this.walk += moved * 0.088;
        const n = Math.floor(this.walk / Math.PI);
        if (n !== this.lastStep) {
          this.lastStep = n;
          // koja nusileidžia: sniego dulkės ir tylus žingsnio garsas
          const side = n % 2 ? 1 : -1;
          G.fx.puff(this.x + side * 3 - this.vx * 0.02, this.y + 1, this.inDrift ? 'rgba(240,246,255,0.85)' : 'rgba(235,242,255,0.55)', this.inDrift ? 3 : 1);
          G.audio.play('step', this.inDrift);
        }
      }
      // į kurią pusę žiūri: šonu, į mus ar nugara (einant į viršų)
      if (this.moving && ctrl) {
        this.idleT = 0;
        const ax = Math.abs(this.vx), ay = Math.abs(this.vy);
        if (ay > ax * 1.2 && ay > 30) this.view = this.vy < 0 ? 'back' : 'front';
        else if (ax > 30) this.view = 'side';
      } else {
        this.idleT += dt;
        if (this.idleT > 1.2 && this.view === 'back') this.view = 'front';
      }

      // pėdsakai sniege
      this.printAcc += moved;
      if (this.printAcc > 20 && this.moving && this.z <= 0) {
        this.printAcc = 0;
        const ang = Math.atan2(this.y - oy, this.x - ox);
        this.side = -(this.side || 1);
        this.prints.push({ x: this.x, y: this.y + 2, a: ang, s: this.side, deep: this.inDrift, t: G.game.t });
        if (this.prints.length > 70) this.prints.shift();
      }
    },

    lantern() {
      return { x: this.x + this.face * 10, y: this.y - 16 - this.z };
    },

    drawPrints(g, time) {
      for (const p of this.prints) {
        const age = time - p.t;
        if (age > 14) continue;
        g.fillStyle = `rgba(120,145,190,${0.35 * (1 - age / 14)})`;
        const ox = Math.cos(p.a + Math.PI / 2) * 4 * p.s;
        const oy = Math.sin(p.a + Math.PI / 2) * 4 * p.s;
        g.beginPath();
        g.ellipse(p.x + ox, p.y + oy, p.deep ? 6 : 4, p.deep ? 4 : 2.5, p.a, 0, TAU);
        g.fill();
      }
    },

    // Rankos kampas: einant mojuoja priešingai kojoms, ore – iškeltos, nešant – aukštyn.
    armAngle(s, air, side) {
      if (this.carry) return 2.8;
      if (this.stun > 0) return 0.15;
      if (air) return 2.1;
      return side * s * 0.75;
    },

    // Ranka nuo peties (x, -19); a > 0 – į priekį. Priekinėje rankoje – žibintas.
    drawArm(g, x, a, col, lantern) {
      const len = this.carry ? 13 : 7.5;
      const hx = x + Math.sin(a) * len, hy = -19 + Math.cos(a) * len;
      g.strokeStyle = col;
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x, -19);
      g.lineTo(hx, hy);
      g.stroke();
      g.lineCap = 'butt';
      g.fillStyle = '#ffd9b8';
      g.beginPath();
      g.arc(hx, hy, 1.8, 0, TAU);
      g.fill();
      if (!lantern) return;
      // žibintas kabo nuo rankos ir siūbuoja
      const sw = Math.sin(this.walk) * 0.25 * (this.moving ? 1 : 0) - a * 0.3;
      g.save();
      g.translate(hx, hy);
      g.rotate(sw);
      g.strokeStyle = '#2b2f3d';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, 2.5);
      g.stroke();
      g.fillStyle = '#2b2f3d';
      g.fillRect(-3, 2, 6, 2);
      g.fillStyle = '#ffd76a';
      g.fillRect(-2.5, 4, 5, 6);
      g.fillStyle = '#2b2f3d';
      g.fillRect(-3, 10, 6, 1.5);
      g.restore();
    },

    drawLegs(g, view, s, c, air) {
      const bootCol = '#3a2414';
      if (view === 'side') {
        // šonu: kojos sukasi per klubus, keliama ta, kuri juda į priekį
        const legs = [[-1.5, -s, -c, '#5e2019'], [1.5, s, c, '#7a2b22']];
        legs.forEach(([hx, sw, cw, col], i) => {
          const ang = air ? (i ? 0.55 : -0.35) : sw * 0.62;
          const lift = air ? 2.5 : Math.max(0, cw) * 2.4;
          g.save();
          g.translate(hx, -8 - lift);
          g.rotate(-ang);
          g.fillStyle = col;
          g.fillRect(-2, 0, 4, 7);
          this.drawBoot(g, -2, 6, 6, i === 1);
          g.restore();
        });
        return;
      }
      // iš priekio ar nugaros: kojos kilnojamos pakaitomis
      [[-5.5, s], [1.5, -s]].forEach(([hx, sw], i) => {
        const lift = air ? 3 : Math.max(0, sw) * 3.2;
        g.fillStyle = '#7a2b22';
        g.fillRect(hx, -8 - lift, 4, 8 - lift * 0.25);
        this.drawBoot(g, hx - 1, -1 - lift * 1.1, 6, i === 1);
      });
      void bootCol;
    },

    drawBoot(g, x, y, w, front) {
      if (front && this.bare) {
        // batą nusinešė šuo – matosi raudona dryžuota kojinė
        g.fillStyle = '#ffffff';
        g.fillRect(x, y - 1, w - 1, 4);
        g.fillStyle = '#d8352b';
        g.fillRect(x, y + 1, w - 1, 1.5);
        return;
      }
      g.fillStyle = '#3a2414';
      g.fillRect(x, y, w, 3);
      g.fillStyle = '#ffcf4a';
      g.fillRect(x + w - 1.5, y, 1.5, 1.2); // užriesta bato nosis
    },

    drawHead(g, view, time, s, air) {
      const hy = -28;
      g.fillStyle = '#ffd9b8';
      g.beginPath();
      g.arc(0, hy, 7, 0, TAU);
      g.fill();
      // smailios ausys
      const ear = (dir, big) => {
        g.beginPath();
        g.moveTo(5 * dir, hy - 1);
        g.lineTo((big ? 12 : 10) * dir, hy - (big ? 5 : 4));
        g.lineTo(6 * dir, hy + 3);
        g.closePath();
        g.fill();
      };
      if (view === 'side') ear(-1, true);
      else { ear(1, true); ear(-1, true); }
      const blinkNow = Math.sin(time * 1.3) > 0.992 || Math.sin(time * 0.71 + 1) > 0.995;
      if (view === 'back') {
        // pakaušis: plaukai po kepure, apačioje matosi kaklas
        g.fillStyle = '#8a5a2b';
        g.beginPath();
        g.arc(0, hy, 6.6, 0, TAU);
        g.fill();
        g.fillStyle = '#ffd9b8';
        g.fillRect(-2.5, hy + 5, 5, 2.5);
      } else {
        const ex = view === 'side' ? [1.2, 4.6] : [-3.3, 1.8];
        g.fillStyle = '#2a1a10';
        for (const x of ex) {
          if (blinkNow || this.stun > 0) g.fillRect(x, hy - 1, 2.2, 0.9);
          else g.fillRect(x, hy - 2, 2, 2.5);
        }
        g.fillStyle = 'rgba(255,120,120,0.5)';
        g.beginPath();
        if (view === 'side') g.arc(4.6, hy + 2, 1.6, 0, TAU);
        else {
          g.arc(-3.6, hy + 2, 1.5, 0, TAU);
          g.arc(4.2, hy + 2, 1.5, 0, TAU);
        }
        g.fill();
        if (view === 'side') {
          g.fillStyle = '#f2c09a';
          g.beginPath();
          g.arc(6.8, hy, 1.6, 0, TAU); // nosis
          g.fill();
        }
        // burna: stovint šypsosi, apsvaigus – banguota
        g.strokeStyle = '#8a3a2a';
        g.lineWidth = 1;
        g.beginPath();
        const mx = view === 'side' ? 3.2 : 0;
        if (this.stun > 0) {
          g.moveTo(mx - 2, hy + 4);
          g.quadraticCurveTo(mx - 1, hy + 3, mx, hy + 4);
          g.quadraticCurveTo(mx + 1, hy + 5, mx + 2, hy + 4);
        } else g.arc(mx, hy + 2.6, 1.8, 0.3, Math.PI - 0.3);
        g.stroke();
        if (view === 'side') ear(1, false);
      }
      // kepurė: bumbulas atsilieka nuo judesio
      const lag = (this.moving ? -3.5 - s * 1.2 : 0) + (air ? Math.max(-4, Math.min(4, -this.vz * 0.012)) : 0);
      const sway = Math.sin(time * 4) * 1.5 + lag;
      const tipY = -46 + (air ? Math.min(3, this.vz * -0.01) : 0);
      g.fillStyle = '#d8352b';
      g.beginPath();
      g.moveTo(-8, -32);
      g.lineTo(8, -32);
      g.quadraticCurveTo(2, -44, -10 + sway, tipY);
      g.closePath();
      g.fill();
      g.fillStyle = '#f4f8ff';
      g.fillRect(-8.5, -34, 17, 4);
      g.beginPath();
      g.arc(-10 + sway, tipY, 3.2, 0, TAU);
      g.fill();
    },

    draw(g, time) {
      let alpha = 1, sink = 0, spin = 0;
      if (this.hidden > 0) {
        const t = Math.min(1, this.hidden / 0.8);
        if (this.hideKind === 'splash') sink = (1 - t) * 26;
        if (this.hideKind === 'fog') spin = (1 - t) * 8;
        alpha = t * t;
        if (this.pending === null) alpha = 0;
      } else if (this.blink > 0 && Math.floor(this.blink * 10) % 2) {
        alpha = 0.35;
      }
      if (alpha <= 0.01) return;

      const air = this.z > 0;
      const run = this.moving && !air && this.stun <= 0;
      const s = run ? Math.sin(this.walk) : 0; // žingsnio fazė: -1…1
      const c = run ? Math.cos(this.walk) : 0;
      const view = this.hidden > 0 ? 'front' : this.view;
      // einant kūnas pakyla kiekvieno žingsnio viduryje, stovint – vos juntamai kvėpuoja
      const bob = run ? -Math.abs(s) * 2.4 : air ? 0 : Math.sin(time * 2.4) * 0.45;
      const land = this.landT > 0 ? this.landT / 0.18 : 0;

      g.save();
      g.globalAlpha = alpha;
      g.translate(this.x, this.y);
      const zk = Math.max(0.45, 1 - this.z / 70);
      G.draw.shadow(g, 0, 2, 11 * zk, 4 * zk);
      if (air) g.translate(0, -this.z);
      if (sink) {
        g.beginPath();
        g.rect(-30, -60, 60, 60 - sink * 0.2);
        g.clip();
        g.translate(0, sink);
      }
      if (spin) g.rotate(spin);
      if (this.stun > 0) g.rotate(Math.sin(time * 30) * 0.12);
      g.scale(this.face, 1);
      if (land) g.scale(1 + land * 0.14, 1 - land * 0.14); // pritūpia nusileidęs

      this.drawLegs(g, view, s, c, air);

      g.save();
      g.translate(0, bob);
      if (view === 'side' && run) {
        // šiek tiek pasilenkia į priekį (sukama apie klubus)
        g.translate(0, -8);
        g.rotate(0.06 + 0.05 * Math.min(1, this.speedMul));
        g.translate(0, 8);
      }
      // šonu rankos mojuoja pirmyn ir atgal, iš priekio ar nugaros – vos pakyla į šonus
      const flat = view === 'side' || this.carry || air ? 1 : 0.35;
      const armA = this.armAngle(s, air, 1) * flat + (flat < 1 ? 0.35 : 0);
      const armB = -(this.armAngle(s, air, -1) * flat + (flat < 1 ? 0.35 : 0)) * (view === 'side' ? -1 : 1);
      if (view !== 'front') this.drawArm(g, view === 'back' ? 6 : -4, armB, '#24804a', false); // tolimesnė ranka už kūno
      // tunika
      g.fillStyle = '#2f9b57';
      g.beginPath();
      g.moveTo(-9, -6);
      g.lineTo(9, -6);
      g.lineTo(6, -22);
      g.lineTo(-6, -22);
      g.closePath();
      g.fill();
      g.fillStyle = '#e9f3ff';
      g.fillRect(-9, -8, 18, 3);
      if (view !== 'back') {
        g.fillStyle = '#3a2414';
        g.fillRect(-7, -14, 14, 3);
        g.fillStyle = '#ffcf4a';
        g.fillRect(-2, -14, 4, 3);
      } else {
        g.fillStyle = '#3a2414';
        g.fillRect(-7, -14, 14, 3);
      }
      if (view === 'front') this.drawArm(g, -6, armB, '#2f9b57', false);
      this.drawArm(g, view === 'back' ? -5 : 5, armA, '#2f9b57', !this.carry);
      this.drawHead(g, view, time, s, air);
      g.restore();

      // apsvaigus – aplink galvą sukasi žvaigždutės
      if (this.stun > 0 && this.hidden <= 0) {
        for (let k = 0; k < 3; k++) {
          const a = time * 6 + (k * TAU) / 3;
          const sx = Math.cos(a) * 10, sy = -52 + Math.sin(a) * 3.5;
          g.fillStyle = Math.sin(a) > 0 ? '#ffe27a' : 'rgba(255,226,122,0.55)';
          g.beginPath();
          for (let i = 0; i < 10; i++) {
            const rr = i % 2 ? 1.3 : 3.2, aa = (i * Math.PI) / 5 - Math.PI / 2;
            g.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr);
          }
          g.closePath();
          g.fill();
        }
      }
      g.restore();

      // įklimpusio elfo kojas dengia sniegas
      if (this.inDrift && this.hidden <= 0 && this.z <= 0) {
        g.fillStyle = '#f1f6ff';
        g.beginPath();
        g.ellipse(this.x, this.y - 2, 14, 6, 0, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(150,175,215,0.35)';
        g.beginPath();
        g.ellipse(this.x, this.y, 14, 3, 0, 0, Math.PI);
        g.fill();
      }
    }
  };
})(window.G);
