'use strict';
// Grinčo išdaiga Nr. 14 (gruodžio 15 d.): Grinčo juokas.
// Sąlyga: „Grinčas garsiai juokiasi iš savo olos. Iš dangaus krenta didelės raidės
// „CHA CHA CHA“, kurios yra kliūtys, ir nuo jų reikia išsisukti.“
//
// Kas 22–30 s iš Grinčo olos pasigirsta garsus juokas, o iš dangaus priešais elfą
// krenta devynios didelės žalios raidės C-H-A C-H-A C-H-A. Šešėliai ant sniego
// rodo, kur kris kiekviena raidė. Pataikiusi raidė apsvaigina elfą, o nukritusios
// raidės 8 s guli ant žemės kaip kliūtys, kol subyra.
(function (G) {
  const TAU = G.TAU;
  const FALL = 1.15, LIFE = 8, CRUMBLE = 0.8;
  const TEXT = ['C', 'H', 'A', 'C', 'H', 'A', 'C', 'H', 'A'];

  const d = {
    nr: 14,
    title: 'Grinčo juokas',
    wake: 100, // po 100 s žaidimo – Grinčas pradeda pamažu (žr. js/disruptions.js)
    wakeText: 'Iš dangaus krenta didžiulės raidės CHA CHA CHA! Pamatęs jų šešėlį – trauk į šalį.',
    about: 'Grinčas garsiai juokiasi iš savo olos, o iš dangaus krenta didelės raidės „CHA CHA CHA“. Šešėliai rodo, kur kris; nukritusios raidės kurį laiką užtveria kelią.',
    practice: { x: 1200, y: 1180 },
    letters: [],
    timer: 15,
    shout: 0,
    hits: 0,

    reset() {
      for (const l of this.letters) this.unblock(l);
      this.letters = [];
      this.timer = 15;
      this.shout = 0;
      this.hits = 0;
    },

    free(x, y) {
      const W = G.world;
      if (W.inCave(x) || G.inEllipse(x, y, W.lake, 10)) return false;
      for (const r of W.rects) if (!r.off && x > r.x - 20 && x < r.x + r.w + 20 && y > r.y - 20 && y < r.y + r.h + 20) return false;
      for (const c of W.circles) if (!c.off && !c.letter && c.r > 9 && G.dist(x, y, c.x, c.y) < c.r + 16) return false;
      return x > 40 && x < W.W - 40 && y > 60 && y < W.H - 40;
    },

    // Grinčas nusijuokia: raidės krenta eile skersai elfo kelio.
    laugh() {
      const P = G.player;
      const sp = Math.hypot(P.vx, P.vy);
      const dir = sp > 30 ? Math.atan2(P.vy, P.vx) : Math.random() * TAU;
      const ahead = sp > 30 ? 120 : 0;
      const cx = P.x + Math.cos(dir) * ahead, cy = P.y + Math.sin(dir) * ahead;
      let px = -Math.sin(dir), py = Math.cos(dir); // skersai judėjimo krypties
      if (px < -0.2 || (Math.abs(px) <= 0.2 && py < 0)) { px = -px; py = -py; } // kad skaitytųsi iš kairės į dešinę
      const gap = 40;
      let made = 0;
      TEXT.forEach((ch, i) => {
        const word = Math.floor(i / 3);
        const off = (i - 4) * gap + (word - 1) * 14;
        const wob = Math.sin(i * 1.7) * 26;
        const x = cx + px * off + Math.cos(dir) * wob, y = cy + py * off * 0.75 + Math.sin(dir) * wob;
        if (!this.free(x, y)) return;
        this.letters.push({ ch, x, y, t: -i * 0.09, state: 'fall', life: LIFE, rot: G.rand(-0.25, 0.25), c: null });
        made++;
      });
      this.shout = 2.2;
      G.audio.play('laugh');
      setTimeout(() => G.audio.play('laugh'), 350);
      G.once('cha', () => G.toast('Grinčas juokiasi iš savo olos! Saugokis krentančių raidžių.', 'grinch'));
      return made;
    },

    unblock(l) {
      if (!l.c) return;
      const w = G.world;
      w.circles = w.circles.filter((c) => c !== l.c);
      l.c = null;
    },

    update(dt) {
      const P = G.player;
      if (this.shout > 0) this.shout -= dt;
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = G.rand(22, 30);
        if (P.hidden <= 0 && !G.world.inCave(P.x)) this.laugh();
      }
      for (let i = this.letters.length - 1; i >= 0; i--) {
        const l = this.letters[i];
        l.t += dt;
        if (l.state === 'fall' && l.t >= FALL) {
          l.state = 'down';
          l.t = 0;
          G.audio.play('thud');
          G.fx.puff(l.x, l.y, 'rgba(240,246,255,0.95)', 8);
          // pataikė į elfą?
          if (P.hidden <= 0 && G.dist(P.x, P.y, l.x, l.y) < 26 && P.vulnerable()) {
            const ax = P.x - l.x, ay = P.y - l.y, al = Math.hypot(ax, ay) || 1;
            P.hit({ stun: 0.7, kx: (ax / al) * 260, ky: (ay / al) * 260 + 60 });
            this.hits++;
            G.audio.play('hit');
          }
          l.c = { x: l.x, y: l.y, r: 16, letter: true };
          G.world.circles.push(l.c);
        } else if (l.state === 'down') {
          l.life -= dt;
          if (l.life <= 0) {
            l.state = 'crumble';
            l.t = 0;
            this.unblock(l);
            G.fx.burst(l.x, l.y - 18, '#5aa83c', 10, 70, 0.5);
          }
        } else if (l.state === 'crumble' && l.t > CRUMBLE) {
          this.letters.splice(i, 1);
        }
      }
    },

    drawGround(g, v) {
      for (const l of this.letters) {
        if (l.state !== 'fall' || l.t < 0) continue;
        if (l.x < v.x0 - 40 || l.x > v.x1 + 40 || l.y < v.y0 - 40 || l.y > v.y1 + 40) continue;
        const k = l.t / FALL;
        g.fillStyle = `rgba(30,50,30,${0.15 + 0.35 * k})`;
        g.beginPath();
        g.ellipse(l.x, l.y + 2, 8 + 16 * k, 3 + 6 * k, 0, 0, TAU);
        g.fill();
      }
    },

    drawLetter(g, l, x, y, scale, alpha) {
      g.save();
      g.globalAlpha = alpha;
      g.translate(x, y);
      g.rotate(l.rot);
      g.scale(scale, scale);
      g.font = '900 48px Nunito, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      // tūris
      g.fillStyle = '#2a5a1f';
      for (let k = 6; k > 0; k--) g.fillText(l.ch, k * 0.6, k * 0.9);
      g.fillStyle = '#6cc443';
      g.fillText(l.ch, 0, 0);
      g.strokeStyle = '#1d3d15';
      g.lineWidth = 2;
      g.strokeText(l.ch, 0, 0);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(-12, -30, 6, 6);
      g.restore();
    },

    sprites(list, v) {
      for (const l of this.letters) {
        if (l.state === 'fall') continue;
        if (l.x < v.x0 - 50 || l.x > v.x1 + 50 || l.y < v.y0 - 10 || l.y - 60 > v.y1) continue;
        list.push({ y: l.y, draw: (g) => {
          const squash = l.state === 'down' && l.t < 0.25 ? 1 + Math.sin((l.t / 0.25) * Math.PI) * 0.15 : 1;
          const a = l.state === 'crumble' ? Math.max(0, 1 - l.t / CRUMBLE) : 1;
          const sink = l.state === 'crumble' ? (l.t / CRUMBLE) * 16 : 0;
          G.draw.shadow(g, l.x + 3, l.y + 1, 20, 6);
          this.drawLetter(g, l, l.x, l.y + 4 + sink, squash, a);
        } });
      }
    },

    drawOver(g, v) {
      for (const l of this.letters) {
        if (l.state !== 'fall' || l.t < 0) continue;
        if (l.x < v.x0 - 60 || l.x > v.x1 + 60) continue;
        const k = l.t / FALL;
        const y = l.y + 4 - (1 - k * k) * 420;
        if (y < v.y0 - 80 || y > v.y1 + 60) continue;
        this.drawLetter(g, l, l.x, y, 1.25 - 0.25 * k, 1);
      }
    },

    drawScreen(g, w, h, t) {
      if (this.shout <= 0) return;
      const a = Math.min(1, this.shout / 0.6, (2.2 - this.shout) / 0.2);
      g.save();
      g.globalAlpha = a;
      g.translate(w / 2 + Math.sin(t * 40) * 3, 110 + Math.cos(t * 33) * 2);
      g.font = '900 34px Nunito, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 6;
      g.strokeStyle = 'rgba(11,22,48,0.85)';
      g.strokeText('CHA CHA CHA!', 0, 0);
      g.fillStyle = '#8bd94f';
      g.fillText('CHA CHA CHA!', 0, 0);
      g.restore();
    }
  };

  G.registerDisruption(d);
})(window.G);
