'use strict';
// Grinčo ola: atskira požeminė žemėlapio dalis (x 2400–3600, y 0–900).
// Į ją patenkama per angą Grinčo kaminų slėnio uoloje. Olos takai – urvai (kapsulės)
// ir salės (apskritimai); už jų – kieta uola. Oloje labai tamsu ir nesninga.
// Čia gyvena šikšnosparniai (Nr. 10), o Grinčo guolyje vyksta finalinė kova (Nr. 21).
(function (G) {
  const TAU = G.TAU;
  const world = G.world;

  const C = world.cave = {
    x0: 2400, y0: 0, w: 1200, h: 900,
    half: 46, // urvo pusplotis
    mouth: { x: 1825, y: 112 }, // anga lauke (uolos papėdėje)
    out: { x: 1825, y: 168 }, // kur atsiduriama išėjus
    arrive: { x: 2548, y: 790 }, // kur atsiduriama įėjus
    exit: { x: 2468, y: 858 }, // šviesi išėjimo anga
    tunnels: [
      [[2510, 820], [2650, 770], [2720, 640], [2620, 520], [2700, 400], [2880, 370], [3040, 440], [3220, 520], [3400, 470], [3480, 330], [3400, 250]]
    ],
    rooms: [
      { x: 2510, y: 815, r: 88 },
      { x: 2720, y: 640, r: 64 },
      { x: 2880, y: 385, r: 92 },
      { x: 3220, y: 515, r: 74 }
    ],
    lair: { x: 3235, y: 225, r: 185 },
    ground: null,
    map: null,
    deco: []
  };
  C.rooms.push(C.lair);

  world.inCave = (x) => x >= C.x0 - 1;

  // Kurios žemėlapio dalies ribos (kamerai ir susidūrimams).
  world.regionAt = function (x) {
    return x >= C.x0 ? { x0: C.x0, y0: C.y0, x1: C.x0 + C.w, y1: C.y0 + C.h, cave: true } : { x0: 0, y0: 0, x1: world.W, y1: world.H, cave: false };
  };

  C.walkable = function (x, y, r = 0) {
    for (const rm of C.rooms) if (G.dist(x, y, rm.x, rm.y) <= rm.r - r) return true;
    for (const p of C.tunnels) {
      for (let i = 1; i < p.length; i++) {
        if (G.segDist(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) <= C.half - r) return true;
      }
    }
    return false;
  };

  // Oloje už urvo sienų eiti negalima.
  world.blocked = (o) => o.x >= C.x0 && !C.walkable(o.x, o.y, o.r || 0);

  // Stalagmitai (kliūtys) ir kristalai (puošmena, šviečia).
  function addStalagmite(x, y, r) {
    const o = { kind: 'stalagmite', x, y, r };
    world.circles.push(o);
    world.statics.push({ y, x, kind: 'stalagmite', ref: o, w: r * 3, h: r * 5 });
  }

  G.draw.stalagmite = function (g, o) {
    G.draw.shadow(g, o.x + 3, o.y + 2, o.r * 1.3, o.r * 0.5);
    g.fillStyle = '#3b4158';
    g.beginPath();
    g.moveTo(o.x - o.r, o.y);
    g.quadraticCurveTo(o.x - o.r * 0.3, o.y - o.r * 2, o.x, o.y - o.r * 3.6);
    g.quadraticCurveTo(o.x + o.r * 0.4, o.y - o.r * 2, o.x + o.r, o.y);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(160,190,240,0.35)';
    g.beginPath();
    g.moveTo(o.x - o.r * 0.5, o.y - o.r * 0.3);
    g.quadraticCurveTo(o.x - o.r * 0.25, o.y - o.r * 2, o.x - o.r * 0.05, o.y - o.r * 3.3);
    g.lineTo(o.x - o.r * 0.1, o.y - o.r * 0.3);
    g.closePath();
    g.fill();
  };

  G.draw.crystal = function (g, c, time) {
    const k = 0.75 + 0.25 * Math.sin(time * 1.5 + c.x);
    g.save();
    g.translate(c.x, c.y);
    for (let i = 0; i < c.n; i++) {
      const a = -Math.PI / 2 + (i - (c.n - 1) / 2) * 0.45;
      const h = c.s * (14 + ((i * 7) % 3) * 5);
      g.fillStyle = `rgba(150,225,255,${0.55 + 0.3 * k})`;
      g.beginPath();
      g.moveTo(Math.cos(a + 1.4) * 3, Math.sin(a + 1.4) * 3);
      g.lineTo(Math.cos(a) * h, Math.sin(a) * h);
      g.lineTo(Math.cos(a - 1.4) * 3, Math.sin(a - 1.4) * 3);
      g.closePath();
      g.fill();
    }
    g.restore();
  };

  // Olos anga lauke – uolos papėdėje tarp Grinčo kaminų.
  G.draw.caveMouth = function (g, m, time) {
    const x = m.x, y = m.y - 12;
    g.fillStyle = '#2c3348';
    g.beginPath();
    g.ellipse(x, y, 38, 44, 0, Math.PI, 0);
    g.fill();
    const gr = g.createLinearGradient(0, y - 40, 0, y);
    gr.addColorStop(0, '#05070d');
    gr.addColorStop(1, '#141a2a');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, y, 30, 36, 0, Math.PI, 0);
    g.fill();
    // žalsvas švytėjimas iš gilumos
    g.fillStyle = `rgba(110,220,90,${0.18 + 0.08 * Math.sin(time * 2)})`;
    g.beginPath();
    g.ellipse(x, y - 4, 18, 14, 0, Math.PI, 0);
    g.fill();
    // varvekliai virš angos
    g.fillStyle = '#e3f1ff';
    for (let i = -3; i <= 3; i++) {
      const h = 7 + ((i * i * 5) % 7);
      g.beginPath();
      g.moveTo(x + i * 9 - 3, y - 34 + Math.abs(i) * 2);
      g.lineTo(x + i * 9 + 3, y - 34 + Math.abs(i) * 2);
      g.lineTo(x + i * 9, y - 34 + Math.abs(i) * 2 + h);
      g.closePath();
      g.fill();
    }
    g.fillStyle = 'rgba(220,235,255,0.9)';
    g.beginPath();
    g.ellipse(x, y + 2, 34, 6, 0, 0, TAU);
    g.fill();
  };

  function build() {
    // olos anga lauke ir lentelė prie jos
    world.statics.push({ y: 101, x: C.mouth.x, kind: 'caveMouth', ref: C.mouth, w: 90, h: 90 });
    world.addSign(1880, 150, 'Grinčo ola', 'Grinčo ola. Viduje tamsu kaip anglių maiše... Kažkas ten šiugžda ir cypia.');
    // stalagmitai salėse
    const R = G.rng(77);
    const st = [[2470, 760, 11], [2590, 860, 9], [2770, 615, 10], [2830, 330, 12], [2950, 430, 9], [3270, 560, 10],
      [3110, 160, 13], [3360, 300, 12], [3120, 320, 11], [3330, 120, 10]];
    for (const [x, y, r] of st) addStalagmite(x, y, r);
    // kristalai prie sienų
    for (let i = 0; i < 600 && C.deco.length < 46; i++) {
      const x = C.x0 + R() * C.w, y = C.y0 + R() * C.h;
      if (!C.walkable(x, y, 4) || C.walkable(x, y, 26)) continue;
      if (C.deco.some((d) => G.dist(d.x, d.y, x, y) < 60)) continue;
      const c = { x, y, n: 2 + Math.floor(R() * 3), s: 0.7 + R() * 0.6 };
      C.deco.push(c);
      world.statics.push({ y, x, kind: 'crystal', ref: c, w: 40, h: 50 });
    }
  }

  function prerender() {
    const c = document.createElement('canvas');
    c.width = C.w;
    c.height = C.h;
    const g = c.getContext('2d');
    const R = G.rng(19);
    g.translate(-C.x0, -C.y0);
    // kieta uola
    g.fillStyle = '#0d1019';
    g.fillRect(C.x0, C.y0, C.w, C.h);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = R() < 0.5 ? 'rgba(40,46,66,0.5)' : 'rgba(0,0,0,0.4)';
      g.beginPath();
      g.arc(C.x0 + R() * C.w, C.y0 + R() * C.h, 4 + R() * 18, 0, TAU);
      g.fill();
    }
    const shape = (grow) => {
      for (const rm of C.rooms) {
        g.beginPath();
        g.arc(rm.x, rm.y, rm.r + grow, 0, TAU);
        g.fill();
      }
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.lineWidth = (C.half + grow) * 2;
      for (const p of C.tunnels) {
        g.beginPath();
        g.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
        g.stroke();
      }
    };
    // sienų kraštas ir grindys
    g.fillStyle = g.strokeStyle = '#262c40';
    shape(14);
    g.fillStyle = g.strokeStyle = '#3a4057';
    shape(4);
    g.fillStyle = g.strokeStyle = '#4b5068';
    shape(0);
    // akmenukai ir šerkšnas ant grindų
    for (let i = 0; i < 2600; i++) {
      const x = C.x0 + R() * C.w, y = C.y0 + R() * C.h;
      if (!C.walkable(x, y, 2)) continue;
      g.fillStyle = R() < 0.6 ? 'rgba(25,28,42,0.45)' : 'rgba(190,215,255,0.16)';
      g.beginPath();
      g.ellipse(x, y, 1.5 + R() * 4, 1 + R() * 2, R() * 3, 0, TAU);
      g.fill();
    }
    // Grinčo guolio grindys: žalsvos samanos ir senas kilimas
    const L = C.lair;
    const lg = g.createRadialGradient(L.x, L.y, 10, L.x, L.y, L.r);
    lg.addColorStop(0, 'rgba(90,140,70,0.35)');
    lg.addColorStop(1, 'rgba(90,140,70,0)');
    g.fillStyle = lg;
    g.beginPath();
    g.arc(L.x, L.y, L.r, 0, TAU);
    g.fill();
    g.fillStyle = '#6b2f2a';
    g.beginPath();
    g.ellipse(L.x, L.y + 10, 90, 46, 0, 0, TAU);
    g.fill();
    g.strokeStyle = '#c8a24a';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(L.x, L.y + 10, 80, 38, 0, 0, TAU);
    g.stroke();
    // išėjimas: šviesi anga su sniegu
    const E = C.exit;
    const eg = g.createRadialGradient(E.x, E.y, 4, E.x, E.y, 46);
    eg.addColorStop(0, 'rgba(235,245,255,0.95)');
    eg.addColorStop(1, 'rgba(235,245,255,0)');
    g.fillStyle = eg;
    g.beginPath();
    g.arc(E.x, E.y, 46, 0, TAU);
    g.fill();
    C.ground = c;

    // mini žemėlapis (150 × 113, kaip ir lauko)
    const m = document.createElement('canvas');
    m.width = 150;
    m.height = 113;
    const mg = m.getContext('2d');
    const k = 150 / C.w;
    mg.fillStyle = '#151a28';
    mg.fillRect(0, 0, 150, 113);
    mg.setTransform(k, 0, 0, k, -C.x0 * k, -C.y0 * k);
    mg.fillStyle = mg.strokeStyle = '#59607c';
    for (const rm of C.rooms) {
      mg.beginPath();
      mg.arc(rm.x, rm.y, rm.r, 0, TAU);
      mg.fill();
    }
    mg.lineWidth = C.half * 2;
    mg.lineCap = 'round';
    mg.lineJoin = 'round';
    for (const p of C.tunnels) {
      mg.beginPath();
      mg.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) mg.lineTo(p[i][0], p[i][1]);
      mg.stroke();
    }
    mg.fillStyle = '#ffffff';
    mg.beginPath();
    mg.arc(E.x, E.y, 22, 0, TAU);
    mg.fill();
    C.map = m;
  }

  // Ola registruojama kaip sistema (nr 0): naudoja tuos pačius kabliukus, bet ne išdaiga.
  G.registerDisruption({
    nr: 0,
    system: true,
    title: 'Grinčo ola',
    coolT: 0,

    setup() {
      build();
      world.groundPainters.push(() => prerender());
    },

    reset() {
      this.coolT = 0;
    },

    update(dt) {
      const P = G.player;
      if (this.coolT > 0) this.coolT -= dt;
      if (P.hidden > 0 || this.coolT > 0) return;
      if (!world.inCave(P.x) && G.dist(P.x, P.y, C.mouth.x, C.mouth.y) < 30) {
        this.coolT = 1.2;
        P.respawn(C.arrive.x, C.arrive.y, { kind: 'poof', delay: 0.45 });
        G.audio.play('cave');
        G.once('cave-in', () => setTimeout(() => G.toast('Grinčo ola. Čia labai tamsu...', 'grinch'), 600));
      } else if (world.inCave(P.x) && G.dist(P.x, P.y, C.exit.x, C.exit.y) < 26) {
        this.coolT = 1.2;
        P.respawn(C.out.x, C.out.y, { kind: 'poof', delay: 0.45 });
        G.audio.play('cave');
      }
    },

    darkness(a) {
      return world.inCave(G.player.x) ? 0.9 : a;
    },

    playerLight(r) {
      return world.inCave(G.player.x) ? r * 0.55 : r;
    },

    lights(add) {
      if (!world.inCave(G.player.x)) return;
      for (const c of C.deco) add(c.x, c.y - 10, 46 * c.s, 0.45);
      add(C.exit.x, C.exit.y, 120, 0.9);
    },

    minimap(m, k, t) {
      if (world.inCave(G.player.x)) return;
      // olos anga lauko žemėlapyje; jei viduje dar yra šukė – ji mirksi
      m.fillStyle = '#10131d';
      m.beginPath();
      m.arc(C.mouth.x * k, C.mouth.y * k + 1, 3.2, 0, TAU);
      m.fill();
      if (G.shards.list.some((s) => !s.taken && world.inCave(s.x))) {
        m.fillStyle = Math.sin(t * 4) > 0 ? '#ffb820' : '#fff3b0';
        m.fillRect(C.mouth.x * k - 1.5, C.mouth.y * k - 0.5, 3, 3);
      }
    }
  });
})(window.G);
