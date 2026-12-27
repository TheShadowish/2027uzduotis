'use strict';
// Įžanginė scena (~9 s): Kelrodė žvaigždė šviečia ant eglės, pasirodo Grinčas,
// žvaigždė nukrenta, sudūžta, o dvylika šukių išlekia po visą šiaurę.
// Bet kuris klavišas, palietimas ar pultelio mygtukas sceną praleidžia.
(function (G) {
  const TAU = G.TAU;
  const LEN = 9.2;
  const STEPS = [
    [0, 'Kūčių vakaras. Ant didžiosios eglės šviečia Kelrodė žvaigždė – ji rodo kelią Kalėdų Seneliui.'],
    [2.3, 'Bet Grinčas turi kitų planų…'],
    [4.8, 'Žvaigždė sudužo į dvylika šukių, kurios išlėkė po visą šiaurę!'],
    [7.0, 'Tu – elfas Žiburėlis. Surink šukes ir sugrąžink jas ant eglės iki vidurnakčio!']
  ];
  const T_GRINCH = 2.3, T_PUSH = 3.4, T_FALL = 4.0, T_HIT = 4.7, T_GONE = 6.4, T_ELF = 7.0;

  const I = G.intro = {
    on: false,
    t: 0,
    done: null,
    shards: [],
    step: -1,
    fired: {},

    start(done) {
      this.on = true;
      this.t = 0;
      this.step = -1;
      this.fired = {};
      this.done = done;
      this.shards = [];
      G.world.restored = true; // žvaigždė dar šviečia
      const box = document.getElementById('intro');
      box.hidden = false;
      document.getElementById('introText').textContent = '';
    },

    finish() {
      if (!this.on) return;
      this.on = false;
      document.getElementById('intro').hidden = true;
      G.world.restored = false;
      const cb = this.done;
      this.done = null;
      if (cb) cb();
    },

    once(key, fn) {
      if (this.fired[key] || this.t < key) return;
      this.fired[key] = true;
      fn();
    },

    update(dt) {
      if (!this.on) return;
      this.t += dt;
      const tr = G.world.tree;
      // užrašai
      let k = -1;
      for (let i = 0; i < STEPS.length; i++) if (this.t >= STEPS[i][0]) k = i;
      if (k !== this.step) {
        this.step = k;
        const el = document.getElementById('introText');
        el.textContent = STEPS[k][1];
        el.classList.remove('show');
        void el.offsetWidth; // iš naujo paleidžia įsiliejimo animaciją
        el.classList.add('show');
      }
      this.once(T_GRINCH, () => {
        G.fx.puff(tr.x - 95, tr.y + 30, 'rgba(120,210,90,0.9)', 14);
        G.audio.play('hiss');
      });
      this.once(T_PUSH, () => G.audio.play('laugh'));
      this.once(T_HIT, () => {
        G.world.restored = false;
        G.audio.play('crack');
        G.audio.play('heavy');
        G.fx.burst(tr.x, tr.y + 20, '#ffe27a', 50, 240, 1.2);
        G.fx.burst(tr.x, tr.y + 20, '#ffffff', 20, 160, 0.8);
        // šukės skrenda link savo tikrųjų vietų (viena – į Grinčo olą)
        const real = G.shards.list.filter((s) => s.real);
        this.shards = real.slice(0, 12).map((s, i) => {
          const tx = G.world.inCave(s.x) ? 1825 : s.x, ty = G.world.inCave(s.x) ? 120 : s.y;
          const a = Math.atan2(ty - tr.y, tx - tr.x);
          return { x: tr.x, y: tr.y + 10, z: 0, vx: Math.cos(a) * 520, vy: Math.sin(a) * 300, vz: 420 + (i % 4) * 60, spin: Math.random() * TAU, trail: [] };
        });
      });
      this.once(T_GONE, () => {
        G.fx.puff(tr.x - 95, tr.y + 30, 'rgba(120,210,90,0.9)', 18);
        G.audio.play('laugh');
      });
      this.once(T_ELF, () => G.audio.play('chime'));
      for (const s of this.shards) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vz -= 520 * dt;
        s.z = Math.max(0, s.z + s.vz * dt);
        s.spin += dt * 9;
        s.trail.push({ x: s.x, y: s.y - s.z });
        if (s.trail.length > 10) s.trail.shift();
      }
      if (this.t >= LEN) this.finish();
    },

    // kamera žiūri į eglę, o pabaigoje nusileidžia prie elfo
    focus() { return { x: G.world.tree.x, y: G.world.tree.y + (this.t >= T_ELF ? 60 : -110) }; },

    shake() {
      const d = this.t - T_HIT;
      return d > 0 && d < 0.45 ? (1 - d / 0.45) * 7 : 0;
    },

    showPlayer() { return this.t >= T_ELF; },

    // piešiama pasaulio koordinatėmis, virš nakties tamsos
    draw(g, time) {
      if (!this.on) return;
      const tr = G.world.tree, sy = tr.y - 190;
      // krentanti žvaigždė
      if (this.t >= T_FALL - 0.6 && this.t < T_HIT) {
        let x = tr.x, y = sy, rot = 0;
        if (this.t < T_FALL) {
          rot = Math.sin(this.t * 40) * 0.25 * ((this.t - (T_FALL - 0.6)) / 0.6); // sudreba
        } else {
          const f = (this.t - T_FALL) / (T_HIT - T_FALL);
          y = sy + (tr.y + 20 - sy) * f * f;
          x = tr.x + Math.sin(f * 3) * 18;
          rot = f * 5;
        }
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        G.draw.star(g, 0, 0, 18, true);
        g.restore();
      }
      // skraidančios šukės su šviesos uodega
      for (const s of this.shards) {
        g.strokeStyle = 'rgba(255,226,122,0.45)';
        g.lineWidth = 3;
        g.beginPath();
        s.trail.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
        g.stroke();
        g.save();
        g.translate(s.x, s.y - s.z);
        g.rotate(s.spin);
        g.fillStyle = '#ffe27a';
        g.beginPath();
        g.moveTo(0, -7);
        g.lineTo(5, 0);
        g.lineTo(0, 7);
        g.lineTo(-5, 0);
        g.closePath();
        g.fill();
        g.restore();
      }
      // Grinčas šalia eglės
      const d21 = G.D.get(21);
      if (d21 && d21.home && this.t >= T_GRINCH && this.t < T_GONE) {
        const fade = Math.min(1, (this.t - T_GRINCH) / 0.4) * Math.min(1, (T_GONE - this.t) / 0.3);
        const gx = tr.x - 95, gy = tr.y + 34;
        g.save();
        g.globalAlpha = fade;
        G.draw.shadow(g, gx, gy + 1, 26, 7);
        g.translate(gx - d21.home.x, gy - d21.home.y);
        const pose = d21.pose;
        d21.pose = this.t >= T_PUSH && this.t < T_HIT + 0.6 ? 1 : 0; // rankos aukštyn – kratė eglę
        d21.drawGrinch(g, time);
        d21.pose = pose;
        g.restore();
      }
    }
  };

  // praleidimas: klavišas, pelė, palietimas
  const skip = (e) => {
    if (!I.on) return;
    if (e && e.type === 'keydown' && (e.repeat || e.code === 'Tab')) return;
    if (e) e.preventDefault();
    I.finish();
    G.input.endFrame(); // praleidimo klavišas neturi iškart, pvz., pašokdinti elfo
  };
  window.addEventListener('keydown', skip);
  document.getElementById('intro').addEventListener('pointerdown', skip);
  I.skip = () => skip(null);
})(window.G);
