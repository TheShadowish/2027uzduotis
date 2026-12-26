'use strict';
// Elfas Žiburėlis: judėjimas, smūgiai, sugrįžimas į tašką ir piešimas.
(function (G) {
  const TAU = G.TAU;
  const SPEED = 175;
  const JUMP = 300, GRAVITY = 1100; // šuolis ~0,55 s, iki ~40 px aukščio

  const P = G.player = {
    x: 0, y: 0, r: 12,
    vx: 0, vy: 0, kx: 0, ky: 0,
    face: 1, walk: 0, moving: false,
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
      if (this.moving) this.walk += dt * (this.speedMul < 0.8 ? 0.6 : 1);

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

      const step = this.moving && this.z <= 0 ? Math.sin(this.walk * 13) : this.z > 0 ? 0.8 : 0;
      g.save();
      g.globalAlpha = alpha;
      g.translate(this.x, this.y);
      const zk = Math.max(0.45, 1 - this.z / 70);
      G.draw.shadow(g, 0, 2, 11 * zk, 4 * zk);
      if (this.z > 0) g.translate(0, -this.z);
      if (sink) {
        g.beginPath();
        g.rect(-30, -60, 60, 60 - sink * 0.2);
        g.clip();
        g.translate(0, sink);
      }
      if (spin) g.rotate(spin);
      if (this.stun > 0) g.rotate(Math.sin(time * 30) * 0.12);
      g.scale(this.face, 1);

      // kojos
      g.fillStyle = '#7a2b22';
      g.fillRect(-6, -8 + Math.max(0, step) * 2, 4, 8);
      g.fillRect(2, -8 + Math.max(0, -step) * 2, 4, 8);
      g.fillStyle = '#3a2414';
      g.fillRect(-7, -1 + Math.max(0, step) * 2, 6, 3);
      g.fillRect(1, -1 + Math.max(0, -step) * 2, 6, 3);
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
      g.fillStyle = '#3a2414';
      g.fillRect(-7, -14, 14, 3);
      g.fillStyle = '#ffcf4a';
      g.fillRect(-2, -14, 4, 3);
      // ranka su žibintu
      g.strokeStyle = '#2f9b57';
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(5, -19);
      g.lineTo(10, -14);
      g.stroke();
      g.fillStyle = '#2b2f3d';
      g.fillRect(8, -14, 6, 2);
      g.fillStyle = '#ffd76a';
      g.fillRect(8.5, -12, 5, 6);
      // galva
      g.fillStyle = '#ffd9b8';
      g.beginPath();
      g.arc(0, -28, 7, 0, TAU);
      g.fill();
      // smailios ausys
      g.beginPath();
      g.moveTo(5, -29);
      g.lineTo(12, -33);
      g.lineTo(6, -25);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(-5, -29);
      g.lineTo(-11, -32);
      g.lineTo(-6, -25);
      g.closePath();
      g.fill();
      // akys ir skruostai
      g.fillStyle = '#2a1a10';
      g.fillRect(2, -30, 2, 2.5);
      g.fillRect(-2.5, -30, 2, 2.5);
      g.fillStyle = 'rgba(255,120,120,0.5)';
      g.beginPath();
      g.arc(4, -26, 1.6, 0, TAU);
      g.fill();
      // kepurė
      const sway = Math.sin(time * 4) * 2 + (this.moving ? -3 : 0);
      g.fillStyle = '#d8352b';
      g.beginPath();
      g.moveTo(-8, -32);
      g.lineTo(8, -32);
      g.quadraticCurveTo(2, -44, -10 + sway, -46);
      g.closePath();
      g.fill();
      g.fillStyle = '#f4f8ff';
      g.fillRect(-8.5, -34, 17, 4);
      g.beginPath();
      g.arc(-10 + sway, -46, 3.2, 0, TAU);
      g.fill();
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
