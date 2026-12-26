'use strict';
// Grinčo išdaiga Nr. 11 (gruodžio 12 d.): Ledo kerai.
// Sąlyga: „Grinčas užkerėjo eglių mišką. Veikėjui praeinant, eglės sustingsta į ledą
// ir paleidžia aštrias ledo adatas.“
//
// Eglių miške prie takų stovi užkerėtos eglės (jas išduoda melsvi žiburėliai). Elfui
// priartėjus, eglė per akimirką sustingsta į ledą ir į visas puses paleidžia aštrias
// ledo adatas. Pataikiusi adata apsvaigina elfą ir atima 2 minutes. Po kurio laiko
// eglė atitirpsta ir vėl laukia praeivio.
(function (G) {
  const TAU = G.TAU;
  const NEAR = 88, FREEZE = 0.7, NEEDLES = 10, SPEED = 290, RANGE = 270, THAW = 6, REARM = 10;

  const d = {
    nr: 11,
    title: 'Ledo kerai',
    about: 'Miške prie takų stovi užkerėtos eglės (melsvi žiburėliai). Elfui priartėjus eglė sustingsta į ledą ir paleidžia ledo adatas – pataikiusi apsvaigina ir atima 2 minutes.',
    practice: { x: 440, y: 1150 },
    trees: [],
    needles: [],

    // Užkerėtos eglės parenkamos pirmo žaidimo pradžioje, kai jau sustatytos visų
    // išdaigų kliūtys (kad kitos išdaigos jų nepašalintų).
    pick() {
      const world = G.world;
      // miške, netoli takų, ne per arti viena kitos
      const forest = (x, y) => x < 840 && y > 600;
      const cand = world.statics.filter((s) => s.kind === 'tree' && !s.draw && !s.ref.hedge && !s.ref.magic && forest(s.ref.x, s.ref.y));
      cand.sort((a, b) => (a.ref.x * 7 + a.ref.y * 13) % 97 - (b.ref.x * 7 + b.ref.y * 13) % 97);
      for (const st of cand) {
        const t = st.ref;
        if (!world.onPath(t.x, t.y, 95) || world.onPath(t.x, t.y, 48)) continue;
        const simon = G.D.get(15); // ne prie užburtų eglių aikštelės (Nr. 15)
        if (simon && simon.trees.some((m) => G.dist(m.x, m.y, t.x, t.y) < 200)) continue;
        if (this.trees.some((e) => G.dist(e.x, e.y, t.x, t.y) < 150)) continue;
        if (this.trees.length >= 14) break;
        const e = { x: t.x, y: t.y, t, freeze: 0, state: 'idle', timer: 0, seed: Math.floor(t.x * 31 + t.y) };
        this.trees.push(e);
        st.draw = (g, time) => this.drawTree(g, e, time);
      }
    },

    reset() {
      if (!this.picked) {
        this.picked = true;
        this.pick();
      }
      this.needles = [];
      for (const e of this.trees) {
        e.state = 'idle';
        e.freeze = 0;
        e.timer = 0;
      }
    },

    fire(e) {
      const off = Math.random() * TAU;
      for (let i = 0; i < NEEDLES; i++) {
        const a = off + (i / NEEDLES) * TAU;
        this.needles.push({ x: e.x + Math.cos(a) * 18, y: e.y - 30 + Math.sin(a) * 10, a, dist: 0 });
      }
      G.audio.play('needles');
      G.fx.burst(e.x, e.y - 40, 'rgba(200,240,255,0.95)', 16, 90, 0.5);
    },

    update(dt) {
      const P = G.player;
      for (const e of this.trees) {
        if (e.state === 'idle') {
          e.freeze = Math.max(0, e.freeze - dt);
          if (P.hidden <= 0 && G.dist(P.x, P.y, e.x, e.y) < NEAR) {
            e.state = 'freezing';
            e.timer = FREEZE;
            G.audio.play('freeze');
            G.once('icetree', () => G.toast('Užkerėta eglė sustingsta į ledą – saugokis adatų!', 'grinch'));
          }
        } else if (e.state === 'freezing') {
          e.timer -= dt;
          e.freeze = Math.min(1, 1 - e.timer / FREEZE);
          if (e.timer <= 0) {
            this.fire(e);
            e.state = 'frozen';
            e.timer = THAW;
          }
        } else if (e.state === 'frozen') {
          e.timer -= dt;
          if (e.timer <= 0) {
            e.state = 'thawing';
            e.timer = REARM - THAW;
          }
        } else if (e.state === 'thawing') {
          e.timer -= dt;
          e.freeze = Math.max(0, e.timer / (REARM - THAW));
          if (e.timer <= 0) e.state = 'idle';
        }
      }

      const by = P.y - 16;
      for (let i = this.needles.length - 1; i >= 0; i--) {
        const n = this.needles[i];
        const step = SPEED * dt;
        n.x += Math.cos(n.a) * step;
        n.y += Math.sin(n.a) * step * 0.7;
        n.dist += step;
        if (n.dist > RANGE) {
          this.needles.splice(i, 1);
          continue;
        }
        if (P.vulnerable() && G.dist(n.x, n.y, P.x, by) < 13) {
          this.needles.splice(i, 1);
          P.hit({ stun: 0.5, kx: Math.cos(n.a) * 230, ky: Math.sin(n.a) * 230 });
          G.audio.play('hit');
          G.fx.burst(P.x, by, 'rgba(210,245,255,0.95)', 12, 80, 0.4);
          G.addMinutes(2, 'Ledo adata!');
        }
      }
    },

    drawTree(g, e, time) {
      G.draw.tree(g, e.t, time, false);
      const s = e.t.s || 1;
      const f = e.freeze;
      if (f <= 0.01) {
        // užkerėjimo žiburėliai – užuomina
        const R = G.rng(e.seed);
        for (let k = 0; k < 4; k++) {
          const ph = R() * TAU, rx = (R() - 0.5) * 36 * s, ry = -18 - R() * 48 * s;
          const a = 0.35 + 0.45 * Math.sin(time * 2.5 + ph);
          if (a <= 0) continue;
          g.fillStyle = `rgba(160,200,255,${a})`;
          g.beginPath();
          g.arc(e.x + rx, e.y + ry, 1.8, 0, TAU);
          g.fill();
        }
        return;
      }
      // ledo apvalkalas
      g.save();
      g.translate(e.x, e.y);
      g.scale(s, s);
      g.globalAlpha = f;
      const tiers = [[-10, 32, 30], [-30, 26, 28], [-50, 19, 26]];
      for (const [by, hw, h] of tiers) {
        g.fillStyle = 'rgba(190,230,255,0.82)';
        g.beginPath();
        g.moveTo(0, by - h - 2);
        g.lineTo(hw, by + 1);
        g.lineTo(-hw, by + 1);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.9)';
        g.lineWidth = 1.5;
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.7)';
        g.beginPath();
        g.moveTo(-2, by - h + 4);
        g.lineTo(-hw * 0.5, by - 2);
        g.lineTo(-hw * 0.3, by - 2);
        g.closePath();
        g.fill();
        // ledo spygliai iš šonų
        g.fillStyle = 'rgba(220,245,255,0.95)';
        for (const sd of [-1, 1]) {
          g.beginPath();
          g.moveTo(sd * hw * 0.85, by - 2);
          g.lineTo(sd * (hw + 9 * f), by - 4);
          g.lineTo(sd * hw * 0.85, by - 6);
          g.closePath();
          g.fill();
        }
      }
      g.restore();
    },

    drawOver(g, v) {
      for (const n of this.needles) {
        if (n.x < v.x0 - 20 || n.x > v.x1 + 20 || n.y < v.y0 - 20 || n.y > v.y1 + 20) continue;
        g.save();
        g.translate(n.x, n.y);
        g.rotate(Math.atan2(Math.sin(n.a) * 0.7, Math.cos(n.a)));
        g.fillStyle = 'rgba(200,240,255,0.95)';
        g.beginPath();
        g.moveTo(11, 0);
        g.lineTo(-7, -2.6);
        g.lineTo(-9, 0);
        g.lineTo(-7, 2.6);
        g.closePath();
        g.fill();
        g.fillStyle = '#ffffff';
        g.fillRect(-4, -0.6, 12, 1.2);
        g.restore();
      }
    },

    lights(add) {
      for (const e of this.trees) if (e.freeze > 0.2) add(e.x, e.y - 40, 90 * e.freeze, 0.5);
    },

    drawAfterDark(g) {
      g.globalCompositeOperation = 'lighter';
      for (const n of this.needles) {
        g.fillStyle = 'rgba(120,200,255,0.25)';
        g.beginPath();
        g.arc(n.x, n.y, 7, 0, TAU);
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
  };

  G.registerDisruption(d);
})(window.G);
