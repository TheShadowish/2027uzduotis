'use strict';
// Taškai: renkami už šukes, rakto dalis, įveiktus sargus ir po žemėlapį išbarstytas
// saldainių lazdeles. Taškų prireikia, pavyzdžiui, pikčiems pingvinams (Nr. 13)
// atsipirkti. Rodomi viršutinėje juostoje ir pabaigos lange.
(function (G) {
  const TAU = G.TAU;
  const CANDY = 10;

  const S = G.score = {
    value: 0,
    candies: [],
    floats: [],

    add(n, x, y) {
      this.value = Math.max(0, this.value + n);
      if (x !== undefined) this.floats.push({ x, y, t: 0, text: (n > 0 ? '+' : '') + n });
    },

    spend(n) {
      const k = Math.min(n, this.value);
      this.value -= k;
      return k;
    }
  };

  // Saldainių lazdelių vietos: palei takus, laukuose ir oloje.
  function place() {
    const W = G.world, R = G.rng(1225), out = [];
    const free = (x, y) => {
      for (const c of W.circles) if (G.dist(x, y, c.x, c.y) < c.r + 18) return false;
      for (const r of W.rects) if (x > r.x - 18 && x < r.x + r.w + 18 && y > r.y - 18 && y < r.y + r.h + 18) return false;
      if (G.inEllipse(x, y, W.lake, 20)) return false;
      if (W.inCave(x) && !W.cave.walkable(x, y, 14)) return false;
      if (out.some((c) => G.dist(c.x, c.y, x, y) < 120)) return false;
      if (G.shards.base.some(([sx, sy]) => G.dist(sx, sy, x, y) < 60)) return false;
      return true;
    };
    // palei lauko takus
    for (const p of W.paths) {
      for (let i = 1; i < p.length; i++) {
        const [ax, ay] = p[i - 1], [bx, by] = p[i];
        const len = Math.hypot(bx - ax, by - ay);
        for (let s = 60; s < len; s += 150) {
          const k = s / len, ox = (R() - 0.5) * 50, oy = (R() - 0.5) * 50;
          const x = ax + (bx - ax) * k + ox, y = ay + (by - ay) * k + oy;
          if (free(x, y)) out.push({ x, y });
        }
      }
    }
    // pavieniai laukuose ir zonose
    for (let i = 0; i < 400 && out.length < 44; i++) {
      const x = 80 + R() * 2240, y = 80 + R() * 1640;
      if (free(x, y)) out.push({ x, y });
    }
    // oloje palei urvą
    for (const p of W.cave.tunnels) {
      for (let i = 1; i < p.length; i++) {
        const [ax, ay] = p[i - 1], [bx, by] = p[i];
        const x = (ax + bx) / 2 + (R() - 0.5) * 30, y = (ay + by) / 2 + (R() - 0.5) * 30;
        if (free(x, y)) out.push({ x, y });
      }
    }
    return out;
  }

  let spots = [];

  G.registerDisruption({
    nr: -1,
    system: true,
    title: 'Taškai',

    setup() {
      // po visų išdaigų kliūčių (paleidžiama pirmo žaidimo metu)
      spots = null;
    },

    reset() {
      if (!spots) spots = place();
      S.value = 0;
      S.floats = [];
      S.candies = spots.map((p, i) => ({ x: p.x, y: p.y, taken: false, ph: i * 0.7 }));
    },

    update(dt) {
      const P = G.player;
      for (const f of S.floats) f.t += dt;
      S.floats = S.floats.filter((f) => f.t < 1.2);
      if (P.hidden > 0) return;
      for (const c of S.candies) {
        if (c.taken || Math.abs(P.x - c.x) > 24 || G.dist(P.x, P.y - 6, c.x, c.y) > 22) continue;
        c.taken = true;
        S.add(CANDY, c.x, c.y - 20);
        G.audio.play('candy');
        G.fx.burst(c.x, c.y - 8, '#ff6a6a', 8, 60, 0.4);
      }
    },

    sprites(list, v) {
      for (const c of S.candies) {
        if (c.taken || c.x < v.x0 - 20 || c.x > v.x1 + 20 || c.y < v.y0 - 20 || c.y > v.y1 + 30) continue;
        list.push({ y: c.y, draw: (g, t) => drawCandy(g, c, t) });
      }
    },

    drawAfterDark(g) {
      g.font = '900 15px Nunito, sans-serif';
      g.textAlign = 'center';
      for (const f of S.floats) {
        const a = Math.max(0, 1 - f.t / 1.2);
        g.fillStyle = `rgba(255,226,122,${a})`;
        g.strokeStyle = `rgba(11,22,48,${a * 0.8})`;
        g.lineWidth = 3;
        g.strokeText(f.text, f.x, f.y - f.t * 30);
        g.fillText(f.text, f.x, f.y - f.t * 30);
      }
    }
  });

  function drawCandy(g, c, t) {
    const bob = Math.sin(t * 2 + c.ph) * 1.5;
    G.draw.shadow(g, c.x, c.y + 1, 6, 2.5);
    g.save();
    g.translate(c.x, c.y - 12 + bob);
    g.rotate(0.3);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 10);
    g.lineTo(0, -5);
    g.arc(-5, -5, 5, 0, Math.PI, true);
    g.lineWidth = 7.5;
    g.strokeStyle = 'rgba(90,20,30,0.55)';
    g.stroke();
    g.lineWidth = 5.5;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.strokeStyle = '#e0302a';
    g.lineCap = 'butt';
    g.setLineDash([3, 3.5]);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.fillRect(-1.6, -3, 1.2, 10);
    g.restore();
  }

  // Taškai už žaidimo laimėjimus.
  G.on('shard', (s) => S.add(100, s.x, s.y - 30));
  G.on('guard:passed', (s) => S.add(50, s.c.x, s.c.y - 120));
  G.on('keypart', (p) => S.add(25, p.x, p.y - 24));
})(window.G);
