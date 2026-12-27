'use strict';
// Grinčo išdaiga Nr. 17 (gruodžio 18 d.): Lavina.
// Sąlyga: „Nuo kalno ima riedėti dideli eglutės žaisliukai. Jie atšoka nuo kliūčių,
// o pataikę į veikėją atima jam gyvybę.“
//
// Šiai išdaigai elfas gauna tris gyvybes (širdeles). Kai elfas yra miške, nuo Ledo
// uolų skardžio (kalno) į pietus ima riedėti dideli stikliniai eglutės žaisliukai:
// pavieniui, o kas ~35 s – visa lavina su dundesiu. Riedėdami jie greitėja, atšoka
// nuo medžių, uolų ir namų, o pataikę į elfą sudūžta ir atima vieną gyvybę. Per
// žaisliuką galima peršokti (tarpas). Netekus visų gyvybių žaidimas baigiasi.
// Karštas šokoladas (puodeliai miške ir kaimelyje) grąžina vieną gyvybę.
(function (G) {
  const TAU = G.TAU;
  const LIVES = 3, EASY_LIVES = 5; // ramiame režime – 5 gyvybės
  const maxLives = () => (G.game.easy ? EASY_LIVES : LIVES);
  const TOP = 552, X0 = 80, X1 = 860; // skardžio papėdė
  const ACC = 130, MAX_V = 310, BOUNCE = 0.5;
  const COLORS = ['#d8352b', '#2f7fd8', '#e6b422', '#8e44c9', '#2fa86a', '#e0559a', '#c0c8d8'];
  const COCOA = [[520, 960], [300, 1270], [740, 1180], [900, 1260]]; // visi pasiekiami einant (patikrinta paieška tinklelyje)

  const d = {
    nr: 17,
    title: 'Lavina',
    wake: 200, // po 200 s žaidimo – Grinčas pradeda pamažu (žr. js/disruptions.js)
    wakeText: 'Miške nuo kalno rieda eglutės žaisliukai! Peršok juos (tarpas) arba išsisuk. Karštas šokoladas grąžina gyvybę.',
    about: 'Nuo Ledo uolų skardžio per mišką rieda dideli eglutės žaisliukai. Jie atšoka nuo medžių, o pataikę atima gyvybę (yra trys). Per juos galima peršokti; karštas šokoladas grąžina gyvybę.',
    practice: { x: 380, y: 1040 },
    balls: [],
    lives: LIVES,
    cocoa: [],
    timer: 2,
    wave: 22,
    rumble: 0,
    hits: 0,
    flash: 0,

    setup(world) {
      for (const [x, y] of COCOA) world.clearAround(x, y, 26);
    },

    reset() {
      this.balls = [];
      this.lives = maxLives();
      this.lost = 0; // kiek gyvybių prarasta (pasiekimui „Atsargus elfas“)
      this.cocoa = COCOA.map(([x, y]) => ({ x, y, back: 0 }));
      this.timer = 2;
      this.wave = 22;
      this.rumble = 0;
      this.hits = 0;
      this.flash = 0;
    },

    // ar elfas yra po kalnu (miške ar prie jo)
    active() {
      const P = G.player;
      return P.hidden <= 0 && !G.world.inCave(P.x) && P.x < 940 && P.y > 500 && P.y < 1780;
    },

    spawn(x, y = TOP, vx = G.rand(-50, 50), vy = G.rand(120, 180), r = G.rand(18, 27), wait = 0) {
      const b = { x, y, vx, vy, r, col: COLORS[Math.floor(Math.random() * COLORS.length)], roll: 0, life: 22, hops: 0, wait };
      this.balls.push(b);
      return b;
    },

    avalanche() {
      const P = G.player;
      this.rumble = 1.6;
      G.audio.play('rumble');
      G.toast('Lavina! Nuo kalno rieda eglutės žaisliukai!', 'grinch');
      for (let i = 0; i < 7; i++) {
        const x = Math.min(X1, Math.max(X0, P.x + (i - 3) * 70 + G.rand(-20, 20)));
        this.spawn(x, TOP, undefined, undefined, undefined, Math.abs(i - 3) * 0.25 + G.rand(0, 0.2));
      }
    },

    collide(b) {
      const W = G.world;
      for (const c of W.circles) {
        if (c.off || c.letter) continue;
        const dx = b.x - c.x, dy = b.y - c.y;
        const rr = c.r + b.r * 0.8;
        if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
        const dd = Math.hypot(dx, dy);
        if (dd >= rr || dd === 0) continue;
        const nx = dx / dd, ny = dy / dd;
        b.x = c.x + nx * rr;
        b.y = c.y + ny * rr;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          // atšoka, bet kalnas tempia žemyn – žaisliukas apsuka medį iš šono
          b.vx -= (1 + BOUNCE) * vn * nx;
          b.vy -= (1 + BOUNCE) * vn * ny;
          // liestinė kryptis, kuri veda pakalnėn (ar į tą pusę, kur žaisliukas jau pasislinkęs)
          let tx = -ny, ty = nx;
          if (ty < 0 || (Math.abs(ty) < 0.15 && tx * nx < 0)) { tx = -tx; ty = -ty; }
          if (Math.abs(nx) < 0.08 && Math.abs(ty) < 0.15 && Math.random() < 0.5) { tx = -tx; ty = -ty; }
          b.vx += tx * -vn * 0.7;
          b.vy += ty * -vn * 0.7;
          if (b.vy < -70) b.vy = -70;
          this.bonk(b, -vn);
        }
      }
      for (const r of W.rects) {
        if (r.off) continue;
        const cx = Math.max(r.x, Math.min(b.x, r.x + r.w)), cy = Math.max(r.y, Math.min(b.y, r.y + r.h));
        const dx = b.x - cx, dy = b.y - cy;
        const dd = Math.hypot(dx, dy);
        if (dd >= b.r * 0.8) continue;
        let nx, ny;
        if (dd > 0) { nx = dx / dd; ny = dy / dd; } else { nx = 0; ny = 1; }
        b.x = cx + nx * b.r * 0.8;
        b.y = cy + ny * b.r * 0.8;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= (1 + BOUNCE) * vn * nx;
          b.vy -= (1 + BOUNCE) * vn * ny;
          this.bonk(b, -vn);
        }
      }
    },

    bonk(b, v) {
      b.hops++;
      if (v > 60 && G.dist(b.x, b.y, G.player.x, G.player.y) < 420) G.audio.play('bonk');
    },

    pop(b, i) {
      this.balls.splice(i, 1);
      G.fx.burst(b.x, b.y - b.r, b.col, 16, 120, 0.7);
      G.fx.burst(b.x, b.y - b.r, '#ffffff', 6, 90, 0.5);
      if (G.dist(b.x, b.y, G.player.x, G.player.y) < 500) G.audio.play('shatter');
    },

    update(dt, game) {
      const P = G.player;
      if (this.rumble > 0) this.rumble -= dt;
      if (this.flash > 0) this.flash -= dt;
      if (this.active()) {
        this.timer -= dt;
        this.wave -= dt;
        if (this.wave <= 0) {
          this.wave = G.rand(32, 40);
          this.avalanche();
        } else if (this.timer <= 0 && this.balls.length < 12) {
          this.timer = G.rand(2.2, 3.6);
          this.spawn(Math.min(X1, Math.max(X0, P.x + G.rand(-280, 280))));
        }
      }
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (b.wait > 0) {
          b.wait -= dt;
          continue;
        }
        b.life -= dt;
        b.vy += ACC * dt;
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > MAX_V) {
          b.vx *= MAX_V / sp;
          b.vy *= MAX_V / sp;
        }
        b.vx *= 1 - 0.25 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.roll += (sp * dt) / b.r;
        this.collide(b);
        if (b.life <= 0 || b.y > 1790 || b.x < 30 || b.x > 1000 || G.world.inCave(b.x)) {
          this.pop(b, i);
          continue;
        }
        // pataikė į elfą? (peršokus – ne)
        if (P.hidden <= 0 && (P.z || 0) < b.r * 1.3 && G.dist(P.x, P.y - 8, b.x, b.y - b.r * 0.6) < b.r + 11 && P.vulnerable()) {
          const l = Math.hypot(b.vx, b.vy) || 1;
          P.hit({ stun: 0.6, kx: (b.vx / l) * 300, ky: (b.vy / l) * 300 });
          this.hits++;
          this.lives--;
          this.lost++;
          this.flash = 0.5;
          this.pop(b, i);
          G.audio.play('hit');
          if (this.lives <= 0) {
            G.lose('Lavina nušlavė Žiburėlį!', 'Eglutės žaisliukai atėmė visas tris gyvybes, o Grinčas kvatoja savo oloje. Bandyk dar kartą – ir nepamiršk, kad per žaisliukus galima peršokti!');
            return;
          }
          G.toast(this.lives === 1 ? 'Liko paskutinė gyvybė! Ieškok karšto šokolado.' : `Žaisliukas pataikė! Liko gyvybių: ${this.lives}.`, 'bad');
        }
      }
      // karštas šokoladas
      for (const c of this.cocoa) {
        if (c.back > 0) {
          c.back -= dt;
          continue;
        }
        if (P.hidden <= 0 && G.dist(P.x, P.y, c.x, c.y) < 26) {
          if (this.lives >= maxLives()) {
            G.once('cocoa-full', () => G.toast('Karštas šokoladas grąžina gyvybę, kai jos pritrūksta.', 'ok'));
            continue;
          }
          this.lives++;
          c.back = 60;
          G.audio.play('pickup');
          G.fx.burst(c.x, c.y - 16, '#ff8c9a', 14, 90, 0.7);
          G.toast(`Karštas šokoladas! Gyvybių: ${this.lives}.`, 'gold');
        }
      }
    },

    drawBall(g, b, t) {
      const r = b.r, x = b.x, y = b.y - r * 0.9;
      const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(0.25, b.col);
      gr.addColorStop(1, shade(b.col));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
      // juosta ir kepurėlė sukasi riedant
      const l = Math.hypot(b.vx, b.vy) || 1;
      const ux = b.vx / l, uy = b.vy / l;
      const s = Math.sin(b.roll), c = Math.cos(b.roll);
      g.save();
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.clip();
      g.strokeStyle = 'rgba(255,240,190,0.85)';
      g.lineWidth = r * 0.22;
      g.beginPath();
      const bx = x + ux * s * r * 0.7, by = y + uy * s * r * 0.7;
      g.ellipse(bx, by, r * 1.05, r * 0.32 * Math.abs(c) + 1, Math.atan2(uy, ux) + Math.PI / 2, 0, TAU);
      g.stroke();
      g.restore();
      if (c > -0.2) {
        const cx = x - ux * s * r * 0.85, cy = y - uy * s * r * 0.85 - c * r * 0.15;
        g.fillStyle = '#d9b44a';
        g.fillRect(cx - r * 0.22, cy - r * 0.2, r * 0.44, r * 0.3);
        g.strokeStyle = '#d9b44a';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(cx, cy - r * 0.32, r * 0.14, 0, TAU);
        g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.beginPath();
      g.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.13, -0.6, 0, TAU);
      g.fill();
    },

    sprites(list, v) {
      for (const b of this.balls) {
        if (b.wait > 0) continue;
        if (b.x < v.x0 - 40 || b.x > v.x1 + 40 || b.y < v.y0 - 10 || b.y - 50 > v.y1) continue;
        list.push({ y: b.y, draw: (g, t) => {
          G.draw.shadow(g, b.x + 3, b.y + 1, b.r * 0.95, b.r * 0.32);
          this.drawBall(g, b, t);
        } });
      }
      for (const c of this.cocoa) {
        if (c.back > 0) continue;
        if (c.x < v.x0 - 30 || c.x > v.x1 + 30 || c.y < v.y0 - 10 || c.y - 40 > v.y1) continue;
        list.push({ y: c.y, draw: (g, t) => {
          G.draw.shadow(g, c.x, c.y + 1, 11, 4);
          // puodelis
          g.fillStyle = '#c0392b';
          g.fillRect(c.x - 8, c.y - 18, 16, 17);
          g.fillStyle = '#ffffff';
          g.fillRect(c.x - 8, c.y - 12, 16, 3);
          g.strokeStyle = '#c0392b';
          g.lineWidth = 3;
          g.beginPath();
          g.arc(c.x + 9, c.y - 10, 4, -1.4, 1.4);
          g.stroke();
          g.fillStyle = '#6b3a1f';
          g.fillRect(c.x - 7, c.y - 18, 14, 3);
          // garai
          g.strokeStyle = 'rgba(255,255,255,0.7)';
          g.lineWidth = 2;
          for (let k = 0; k < 2; k++) {
            const ph = (t * 0.8 + k * 0.5) % 1;
            g.globalAlpha = 1 - ph;
            g.beginPath();
            g.moveTo(c.x - 3 + k * 6, c.y - 21 - ph * 12);
            g.quadraticCurveTo(c.x + 2 + k * 6, c.y - 26 - ph * 12, c.x - 2 + k * 6, c.y - 31 - ph * 12);
            g.stroke();
          }
          g.globalAlpha = 1;
        } });
      }
    },

    // Žaisliukų kontūrai matomi ir pro medžių šakas.
    drawOver(g, v) {
      for (const b of this.balls) {
        if (b.wait > 0 || b.x < v.x0 - 40 || b.x > v.x1 + 40 || b.y < v.y0 - 10 || b.y - 50 > v.y1) continue;
        g.strokeStyle = b.col;
        g.globalAlpha = 0.55;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(b.x, b.y - b.r * 0.9, b.r, 0, TAU);
        g.stroke();
        g.globalAlpha = 1;
      }
    },

    lights(add) {
      for (const c of this.cocoa) if (c.back <= 0) add(c.x, c.y - 10, 46, 0.5);
    },

    drawScreen(g, w, h, t) {
      if (this.rumble > 0) {
        // dulkių ir sniego debesis viršuje
        const a = Math.min(1, this.rumble) * 0.35;
        const gr = g.createLinearGradient(0, 0, 0, h * 0.3);
        gr.addColorStop(0, `rgba(240,246,255,${a})`);
        gr.addColorStop(1, 'rgba(240,246,255,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h * 0.3);
      }
      if (this.flash > 0) {
        g.fillStyle = `rgba(216,53,43,${this.flash * 0.4})`;
        g.fillRect(0, 0, w, h);
      }
    },

    shake(v) {
      return Math.max(v, this.rumble > 0 ? 5 * Math.min(1, this.rumble) : 0);
    },

    status(add) {
      add('❤️'.repeat(Math.max(0, this.lives)) + '🤍'.repeat(Math.max(0, maxLives() - this.lives)) + ' gyvybės', this.lives <= 1 ? 'bad' : 'ok');
    },

    minimap(m, k) {
      for (const b of this.balls) {
        if (b.wait > 0) continue;
        m.fillStyle = b.col;
        m.fillRect(b.x * k - 1.5, b.y * k - 1.5, 3, 3);
      }
      m.fillStyle = '#ff8c9a';
      for (const c of this.cocoa) if (c.back <= 0) m.fillRect(c.x * k - 1.5, c.y * k - 1.5, 3, 3);
    }
  };

  function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
    return `rgb(${Math.round(r * 0.45)},${Math.round(gg * 0.45)},${Math.round(b * 0.45)})`;
  }

  G.registerDisruption(d);
})(window.G);
