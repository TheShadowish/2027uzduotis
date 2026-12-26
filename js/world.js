'use strict';
// Pasaulio žemėlapis: zonos, kliūtys, keliai, piešimas ir susidūrimai.
(function (G) {
  const W = 2400, H = 1800;
  const TAU = G.TAU;

  const world = G.world = {
    W, H,
    start: { x: 1200, y: 1600 },
    tree: { x: 1200, y: 1395 },
    lake: { x: 1880, y: 1050, rx: 410, ry: 270 },
    island: { x: 1840, y: 1060, rx: 82, ry: 58 },
    islet: { x: 2152, y: 934, rx: 42, ry: 32 },
    zones: [
      { id: 'village', name: 'Kaimelis', x: 860, y: 1250, w: 700, h: 530, tint: 'rgba(255,226,180,0.18)', map: '#d9b98a' },
      { id: 'forest', name: 'Eglių miškas', x: 40, y: 600, w: 800, h: 1160, tint: 'rgba(120,170,130,0.12)', map: '#3f7d5a' },
      { id: 'canyon', name: 'Ledo uolos', x: 40, y: 40, w: 1120, h: 500, tint: 'rgba(140,180,240,0.18)', map: '#7f9cc9' },
      { id: 'fog', name: 'Grinčo kaminai', x: 1300, y: 40, w: 1060, h: 520, tint: 'rgba(150,200,120,0.14)', map: '#6f8f5a' }
    ],
    // Pramintos takų atkarpos (padeda orientuotis)
    paths: [
      [[1200, 1500], [1200, 1250], [1150, 900], [1080, 650], [1000, 480]],
      [[1000, 1450], [820, 1420], [600, 1300], [420, 1100], [260, 860], [300, 660]],
      [[600, 1300], [400, 1450], [200, 1560]],
      [[1400, 1450], [1470, 1250], [1430, 1066]],
      [[1150, 900], [1400, 720], [1600, 600], [1600, 520]],
      [[1060, 1560], [960, 1720]],
      [[1340, 1560], [1560, 1700]]
    ],
    circles: [],
    rects: [],
    statics: [],
    lamps: [],
    signs: [],
    chimneys: [],
    groundPainters: [],
    restored: false,
    ground: null,
    minimap: null
  };

  world.zoneAt = function (x, y) {
    if (world.cave && x >= world.cave.x0) return G.dist(x, y, world.cave.lair.x, world.cave.lair.y) < world.cave.lair.r ? 'Grinčo guolis' : 'Grinčo ola';
    if (G.inEllipse(x, y, world.lake, 30)) return 'Užšalęs ežeras';
    for (const z of world.zones) {
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z.name;
    }
    return 'Sniego laukai';
  };

  function nearPath(x, y, d) {
    for (const p of world.paths) {
      for (let i = 1; i < p.length; i++) {
        if (G.segDist(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) < d) return true;
      }
    }
    return false;
  }
  world.onPath = nearPath;

  function addTree(x, y, s) {
    const t = { kind: 'tree', x, y, s, r: 12 * s };
    world.circles.push(t);
    world.statics.push({ y, x, kind: 'tree', ref: t, w: 40 * s, h: 80 * s });
    return t;
  }

  function addRock(x, y, r) {
    const o = { kind: 'rock', x, y, r };
    world.circles.push(o);
    world.statics.push({ y: y + r * 0.3, x, kind: 'rock', ref: o, w: r * 2, h: r * 2 });
  }

  function addHouse(x, y, w, h, roof) {
    const o = { kind: 'house', x, y, w, h, roof };
    world.rects.push(o);
    world.statics.push({ y: y + h, x: x + w / 2, kind: 'house', ref: o, w: w + 30, h: h + 120 });
    return o;
  }

  function addCliff(x, y, w, h) {
    const o = { kind: 'cliff', x, y, w, h };
    world.rects.push(o);
    world.statics.push({ y: y + h, x: x + w / 2, kind: 'cliff', ref: o, w: w + 20, h: h + 80 });
  }

  world.addSign = function (x, y, title, text) {
    const o = { x, y, title, text };
    world.signs.push(o);
    world.circles.push({ x, y, r: 6 });
    world.statics.push({ y, x, kind: 'sign', ref: o, w: 40, h: 60 });
    return o;
  };

  // Pašalina medžius ir akmenis aplink tašką (kad trukdžio objektai neužliptų ant medžių).
  world.clearAround = function (x, y, r) {
    const far = (o) => !((o.kind === 'tree' || o.kind === 'rock') && G.dist(o.x, o.y, x, y) < r);
    world.circles = world.circles.filter(far);
    world.statics = world.statics.filter((s) => !(s.ref && (s.kind === 'tree' || s.kind === 'rock') && G.dist(s.ref.x, s.ref.y, x, y) < r));
  };

  // Atsiduria šalia lentelės – parodomas jos tekstas.
  world.signNear = function (x, y) {
    let best = null, bd = 70;
    for (const s of world.signs) {
      const d = G.dist(x, y, s.x, s.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };

  world.build = function () {
    const R = G.rng(2026);

    // pasaulio šiaurinis ir vakarinis kraštai uždaryti, kad pakraščiu neapeitum uolų
    world.rects.push({ x: 0, y: 0, w: W, h: 40 }, { x: 0, y: 0, w: 40, h: 600 });

    // --- Ledo uolų kanjonas (šiaurės vakarai) ---
    addCliff(40, 40, 1120, 120);
    addCliff(40, 420, 860, 120);
    addCliff(1100, 160, 60, 260);
    addRock(380, 250, 34);
    addRock(720, 310, 38);
    addRock(520, 370, 26);

    // --- Grinčo kaminų slėnis (šiaurės rytai) ---
    addCliff(1160, 40, 140, 480);
    addCliff(1300, 40, 1060, 60);
    addCliff(1300, 520, 200, 50);
    addCliff(1700, 520, 660, 50);
    [1450, 1700, 1950, 2200].forEach((x, i) => {
      const c = { x, y: 118, i };
      world.chimneys.push(c);
      world.rects.push({ x: x - 28, y: 92, w: 56, h: 34 });
      world.statics.push({ y: 126, x, kind: 'chimney', ref: c, w: 70, h: 140 });
    });

    // --- Kaimelis ---
    addHouse(905, 1285, 130, 90, '#a9473c');
    world.jonas = addHouse(1365, 1285, 140, 95, '#3f6d8f');
    addHouse(900, 1540, 120, 85, '#7d5a8c');
    addHouse(1395, 1540, 125, 85, '#a9473c');
    addHouse(1150, 1690, 110, 70, '#4f7d52');
    world.circles.push({ x: world.tree.x, y: world.tree.y, r: 56 });
    world.statics.push({ y: world.tree.y, x: world.tree.x, kind: 'bigtree', ref: world.tree, w: 220, h: 300 });
    [[1080, 1460], [1320, 1460], [1080, 1330], [1320, 1330], [1200, 1250]].forEach(([x, y]) => {
      const l = { x, y };
      world.lamps.push(l);
      world.circles.push({ x, y, r: 6 });
      world.statics.push({ y, x, kind: 'lamp', ref: l, w: 30, h: 80 });
    });

    // --- Salelės ežere ---
    addTree(1815, 1040, 0.8);
    addTree(1868, 1052, 0.65);

    // --- Medžiai ---
    const keep = (x, y) => {
      if (nearPath(x, y, 44)) return false;
      for (const s of G.shards.base) if (G.dist(x, y, s[0], s[1]) < 75) return false;
      for (const c of world.circles) if (G.dist(x, y, c.x, c.y) < c.r + 30) return false;
      for (const r of world.rects) {
        if (x > r.x - 40 && x < r.x + r.w + 40 && y > r.y - 40 && y < r.y + r.h + 60) return false;
      }
      if (G.inEllipse(x, y, world.lake, 60)) return false;
      if (G.dist(x, y, world.start.x, world.start.y) < 90) return false;
      return true;
    };
    // tankus miškas
    for (let i = 0; i < 900; i++) {
      const x = 60 + R() * 770, y = 620 + R() * 1130;
      if (keep(x, y)) addTree(x, y, 0.8 + R() * 0.55);
    }
    // pavieniai medžiai laukuose
    for (let i = 0; i < 260; i++) {
      const x = 40 + R() * (W - 80), y = 560 + R() * (H - 600);
      const inVillage = x > 840 && x < 1580 && y > 1230 && y < 1790;
      const inForest = x < 850 && y > 590;
      if (inVillage || inForest) continue;
      if (R() < 0.6 && keep(x, y)) addTree(x, y, 0.7 + R() * 0.5);
    }
    // kraštai – tankus miškas aplink pasaulį
    for (let x = 20; x < W; x += 60) {
      for (const y of [H - 25]) if (keep(x, y)) addTree(x + R() * 20, y, 1 + R() * 0.3);
    }
    for (let y = 600; y < H; y += 60) {
      for (const x of [W - 25]) if (keep(x, y)) addTree(x, y + R() * 20, 1 + R() * 0.3);
    }
    // akmenys
    for (let i = 0; i < 40; i++) {
      const x = 80 + R() * (W - 160), y = 580 + R() * (H - 640);
      if (x > 840 && x < 1580 && y > 1230) continue;
      if (keep(x, y) && R() < 0.5) addRock(x, y, 14 + R() * 12);
    }

    // Lentelės
    world.addSign(1250, 1600, 'Kaimelis', 'Didžioji eglė aikštėje laukia Kelrodės žvaigždės. Surink visas 12 šukių ir atnešk jas čia iki vidurnakčio!');
    world.addSign(1050, 560, 'Ledo uolos', 'Šiaurės vakaruose – ledinis kanjonas. Ten nukrito dvi žvaigždės šukės.');
    world.addSign(1650, 600, 'Grinčo kaminai', 'Grinčo valda. Nekviestiems svečiams įeiti draudžiama!');
    world.addSign(1420, 1140, 'Užšalęs ežeras', 'Ant salelių ežero viduryje kažkas žiba.');
  };

  // ---------- Susidūrimai ----------
  // Kliūtis su off: true laikinai išjungta, su low: true – žema (ją galima peršokti).
  world.resolve = function (o) {
    const air = (o.z || 0) > 10;
    for (const c of world.circles) {
      if (c.off || (c.low && air)) continue;
      const dx = o.x - c.x, dy = o.y - c.y;
      const min = o.r + c.r;
      if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
      const d = Math.hypot(dx, dy);
      if (d < min) {
        if (d < 0.001) { o.x += min; continue; }
        o.x = c.x + (dx / d) * min;
        o.y = c.y + (dy / d) * min;
      }
    }
    for (const r of world.rects) {
      if (r.off || (r.low && air)) continue;
      const cx = G.clamp(o.x, r.x, r.x + r.w);
      const cy = G.clamp(o.y, r.y, r.y + r.h);
      const dx = o.x - cx, dy = o.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < o.r) {
        if (d > 0.001) {
          o.x = cx + (dx / d) * o.r;
          o.y = cy + (dy / d) * o.r;
        } else {
          // centras stačiakampio viduje – stumiame trumpiausia kryptimi
          const l = o.x - r.x, rr = r.x + r.w - o.x, t = o.y - r.y, b = r.y + r.h - o.y;
          const m = Math.min(l, rr, t, b);
          if (m === l) o.x = r.x - o.r;
          else if (m === rr) o.x = r.x + r.w + o.r;
          else if (m === t) o.y = r.y - o.r;
          else o.y = r.y + r.h + o.r;
        }
      }
    }
    // ribos priklauso nuo žemėlapio dalies (lauke ar Grinčo oloje)
    const R = world.regionAt ? world.regionAt(o.x) : { x0: 0, y0: 0, x1: W, y1: H };
    o.x = G.clamp(o.x, R.x0 + 20, R.x1 - 20);
    o.y = G.clamp(o.y, R.y0 + 20, R.y1 - 20);
  };

  world.move = function (o, dx, dy) {
    // smulkiais žingsniais, kad greitai judant nepraslystų pro kliūtis
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
    for (let i = 0; i < steps; i++) {
      let px = o.x, py = o.y;
      o.x += dx / steps;
      world.resolve(o);
      if (world.blocked && world.blocked(o)) { o.x = px; o.y = py; } // olos siena
      px = o.x; py = o.y;
      o.y += dy / steps;
      world.resolve(o);
      if (world.blocked && world.blocked(o)) { o.x = px; o.y = py; }
    }
  };

  // ---------- Statinės žemės piešimas ----------
  world.prerender = function () {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const R = G.rng(7);

    // sniegas
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#dbe6f6');
    bg.addColorStop(1, '#eaf1fb');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.7)' : 'rgba(150,175,215,0.18)';
      const r = 1 + R() * 2.5;
      g.beginPath();
      g.ellipse(R() * W, R() * H, r * 2, r, 0, 0, TAU);
      g.fill();
    }
    // zonų atspalviai
    for (const z of world.zones) {
      g.fillStyle = z.tint;
      g.beginPath();
      g.roundRect ? g.roundRect(z.x, z.y, z.w, z.h, 60) : g.rect(z.x, z.y, z.w, z.h);
      g.fill();
    }
    // kanjono ir slėnio dugnas
    g.fillStyle = 'rgba(160,190,235,0.35)';
    g.fillRect(40, 160, 1060, 260);
    g.fillStyle = 'rgba(150,180,140,0.22)';
    g.fillRect(1300, 100, 1060, 420);

    // kaimelio aikštė
    g.fillStyle = 'rgba(255,240,215,0.75)';
    g.beginPath();
    g.ellipse(1200, 1420, 230, 150, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(170,140,100,0.35)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(1200, 1420, 230, 150, 0, 0, TAU);
    g.stroke();

    // takai
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const [w, col] of [[54, 'rgba(170,190,225,0.35)'], [40, 'rgba(235,242,252,0.9)']]) {
      g.lineWidth = w;
      g.strokeStyle = col;
      for (const p of world.paths) {
        g.beginPath();
        g.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
        g.stroke();
      }
    }

    // ežeras
    const L = world.lake;
    const ice = g.createRadialGradient(L.x - 80, L.y - 60, 40, L.x, L.y, L.rx);
    ice.addColorStop(0, '#cfe8fb');
    ice.addColorStop(0.7, '#a9cfee');
    ice.addColorStop(1, '#8ab8e0');
    g.fillStyle = ice;
    g.beginPath();
    g.ellipse(L.x, L.y, L.rx, L.ry, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 8;
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const a = R() * TAU, rr = R() * 0.8;
      let x = L.x + Math.cos(a) * L.rx * rr, y = L.y + Math.sin(a) * L.ry * rr;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += (R() - 0.5) * 70;
        y += (R() - 0.5) * 40;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    for (const isl of [world.island, world.islet]) {
      g.fillStyle = '#f4f8ff';
      g.beginPath();
      g.ellipse(isl.x, isl.y, isl.rx, isl.ry, 0, 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(120,150,200,0.5)';
      g.lineWidth = 3;
      g.stroke();
    }

    // pasaulio kraštas
    const edge = 50;
    const eg = g.createLinearGradient(0, 0, edge, 0);
    eg.addColorStop(0, 'rgba(60,80,120,0.5)');
    eg.addColorStop(1, 'rgba(60,80,120,0)');
    g.fillStyle = eg;
    g.fillRect(0, 0, edge, H);

    for (const p of world.groundPainters) p(g);

    world.ground = c;

    // mini žemėlapis
    const m = document.createElement('canvas');
    m.width = 150;
    m.height = 113;
    const mg = m.getContext('2d');
    const k = 150 / W;
    mg.fillStyle = '#e9f0fa';
    mg.fillRect(0, 0, 150, 113);
    for (const z of world.zones) {
      mg.fillStyle = z.map;
      mg.globalAlpha = 0.55;
      mg.fillRect(z.x * k, z.y * k, z.w * k, z.h * k);
    }
    mg.globalAlpha = 1;
    mg.fillStyle = '#8ab8e0';
    mg.beginPath();
    mg.ellipse(L.x * k, L.y * k, L.rx * k, L.ry * k, 0, 0, TAU);
    mg.fill();
    mg.strokeStyle = '#ffffff';
    mg.lineWidth = 2;
    for (const p of world.paths) {
      mg.beginPath();
      mg.moveTo(p[0][0] * k, p[0][1] * k);
      for (let i = 1; i < p.length; i++) mg.lineTo(p[i][0] * k, p[i][1] * k);
      mg.stroke();
    }
    mg.fillStyle = '#2f5d3f';
    mg.beginPath();
    mg.arc(world.tree.x * k, world.tree.y * k, 3, 0, TAU);
    mg.fill();
    world.minimap = m;
  };

  // ---------- Objektų piešimas ----------
  const D = G.draw = {};

  D.shadow = function (g, x, y, rx, ry) {
    g.fillStyle = 'rgba(40,60,110,0.22)';
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.fill();
  };

  D.tree = function (g, t, time, big) {
    const s = t.s || 1;
    g.save();
    g.translate(t.x, t.y);
    g.scale(s, s);
    D.shadow(g, 6, 2, 26, 9);
    g.fillStyle = '#5b3a24';
    g.fillRect(-4, -14, 8, 16);
    const tiers = [[-10, 30, 28], [-30, 24, 26], [-50, 17, 24]];
    for (const [by, hw, h] of tiers) {
      g.fillStyle = '#1f5a3d';
      g.beginPath();
      g.moveTo(0, by - h);
      g.lineTo(hw, by);
      g.lineTo(-hw, by);
      g.closePath();
      g.fill();
      g.fillStyle = '#174731';
      g.beginPath();
      g.moveTo(0, by - h);
      g.lineTo(hw, by);
      g.lineTo(hw * 0.2, by);
      g.closePath();
      g.fill();
      g.fillStyle = '#f2f7ff';
      g.beginPath();
      g.moveTo(0, by - h);
      g.lineTo(hw * 0.5, by - h * 0.48);
      g.quadraticCurveTo(0, by - h * 0.62, -hw * 0.5, by - h * 0.48);
      g.closePath();
      g.fill();
      g.beginPath();
      g.ellipse(-hw * 0.55, by - 2, hw * 0.35, 3, 0, 0, TAU);
      g.fill();
    }
    if (big) {
      const cols = ['#ff5a4f', '#ffd25a', '#5ab4ff', '#ff8be0'];
      const pts = [[-14, -16], [12, -22], [-4, -30], [9, -40], [-9, -44], [4, -58], [-16, -36], [16, -14]];
      pts.forEach(([x, y], i) => {
        const on = Math.sin(time * 3 + i * 1.7) > -0.2;
        g.fillStyle = on ? cols[i % 4] : 'rgba(80,80,100,0.6)';
        g.beginPath();
        g.arc(x, y, 2.6, 0, TAU);
        g.fill();
      });
    }
    g.restore();
  };

  D.rock = function (g, o) {
    D.shadow(g, o.x + 4, o.y + o.r * 0.4, o.r * 1.1, o.r * 0.45);
    g.fillStyle = '#7d8ba6';
    g.beginPath();
    g.ellipse(o.x, o.y - o.r * 0.2, o.r, o.r * 0.8, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#66738d';
    g.beginPath();
    g.ellipse(o.x + o.r * 0.3, o.y - o.r * 0.05, o.r * 0.6, o.r * 0.55, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#f2f7ff';
    g.beginPath();
    g.ellipse(o.x - o.r * 0.15, o.y - o.r * 0.6, o.r * 0.7, o.r * 0.32, 0, 0, TAU);
    g.fill();
  };

  D.house = function (g, o) {
    const fh = 46; // priekinės sienos aukštis
    const fy = o.y + o.h - fh;
    D.shadow(g, o.x + o.w / 2 + 8, o.y + o.h, o.w * 0.6, 10);
    // siena
    g.fillStyle = '#8a5a33';
    g.fillRect(o.x, fy, o.w, fh);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = fy + 8; y < o.y + o.h; y += 9) g.fillRect(o.x, y, o.w, 2);
    // durys ir langai
    g.fillStyle = '#4a2c18';
    g.fillRect(o.x + o.w / 2 - 9, o.y + o.h - 30, 18, 30);
    g.fillStyle = '#ffd76a';
    g.fillRect(o.x + 14, fy + 12, 18, 16);
    g.fillRect(o.x + o.w - 32, fy + 12, 18, 16);
    g.fillStyle = '#4a2c18';
    g.fillRect(o.x + 22, fy + 12, 2, 16);
    g.fillRect(o.x + o.w - 24, fy + 12, 2, 16);
    // stogas
    g.fillStyle = o.roof;
    g.beginPath();
    g.moveTo(o.x - 10, fy + 2);
    g.lineTo(o.x + o.w + 10, fy + 2);
    g.lineTo(o.x + o.w - 6, o.y - 34);
    g.lineTo(o.x + 6, o.y - 34);
    g.closePath();
    g.fill();
    // sniegas ant stogo
    g.fillStyle = '#f4f8ff';
    g.beginPath();
    g.moveTo(o.x - 6, fy - 6);
    for (let x = o.x - 6; x <= o.x + o.w + 6; x += 12) g.quadraticCurveTo(x + 6, fy + 4, x + 12, fy - 6);
    g.lineTo(o.x + o.w - 4, o.y - 34);
    g.lineTo(o.x + 4, o.y - 34);
    g.closePath();
    g.fill();
    // kaminas
    g.fillStyle = '#7a3b2e';
    g.fillRect(o.x + o.w - 34, o.y - 52, 14, 26);
    g.fillStyle = '#f4f8ff';
    g.fillRect(o.x + o.w - 36, o.y - 56, 18, 6);
  };

  D.cliff = function (g, o) {
    const face = 38;
    g.fillStyle = '#6f84a8';
    g.fillRect(o.x, o.y, o.w, o.h);
    // viršus apsnigtas
    g.fillStyle = '#eef4fc';
    g.fillRect(o.x, o.y, o.w, Math.max(0, o.h - face));
    g.fillStyle = 'rgba(150,170,210,0.4)';
    for (let x = o.x + 10; x < o.x + o.w; x += 36) {
      g.beginPath();
      g.ellipse(x, o.y + (o.h - face) * 0.5, 14, 5, 0, 0, TAU);
      g.fill();
    }
    // priekinė uolos siena
    const fg = g.createLinearGradient(0, o.y + o.h - face, 0, o.y + o.h);
    fg.addColorStop(0, '#7187ab');
    fg.addColorStop(1, '#4b5d80');
    g.fillStyle = fg;
    g.fillRect(o.x, o.y + o.h - face, o.w, face);
    g.strokeStyle = 'rgba(30,40,70,0.35)';
    g.lineWidth = 2;
    for (let x = o.x + 18; x < o.x + o.w; x += 46) {
      g.beginPath();
      g.moveTo(x, o.y + o.h - face + 4);
      g.lineTo(x - 6, o.y + o.h - 4);
      g.stroke();
    }
    g.fillStyle = '#f4f8ff';
    g.beginPath();
    g.moveTo(o.x, o.y + o.h - face);
    for (let x = o.x; x < o.x + o.w; x += 16) g.quadraticCurveTo(x + 8, o.y + o.h - face + 7, x + 16, o.y + o.h - face);
    g.lineTo(o.x + o.w, o.y + o.h - face - 4);
    g.lineTo(o.x, o.y + o.h - face - 4);
    g.closePath();
    g.fill();
  };

  D.chimney = function (g, c, time, shake) {
    const dx = shake ? Math.sin(time * 60) * 2 : 0;
    g.save();
    g.translate(c.x + dx, c.y);
    D.shadow(g, 6, 6, 34, 10);
    g.fillStyle = '#4d3b3b';
    g.fillRect(-24, -100, 48, 106);
    g.fillStyle = '#5e4747';
    for (let y = -96; y < 4; y += 12) {
      for (let x = -24 + ((y / 12) % 2 ? 0 : 8); x < 22; x += 16) g.fillRect(x, y, 13, 9);
    }
    g.fillStyle = '#2e3b25';
    g.fillRect(-30, -110, 60, 14);
    g.fillStyle = '#f4f8ff';
    g.fillRect(-30, -116, 60, 7);
    g.restore();
  };

  D.lamp = function (g, l, time) {
    D.shadow(g, l.x + 4, l.y + 2, 10, 4);
    g.fillStyle = '#2b2f3d';
    g.fillRect(l.x - 2, l.y - 56, 4, 58);
    g.fillStyle = '#ffd76a';
    g.beginPath();
    g.arc(l.x, l.y - 60, 6 + Math.sin(time * 5 + l.x) * 0.4, 0, TAU);
    g.fill();
    g.fillStyle = '#2b2f3d';
    g.fillRect(l.x - 7, l.y - 68, 14, 3);
  };

  D.sign = function (g, s) {
    D.shadow(g, s.x + 3, s.y + 2, 12, 4);
    g.fillStyle = '#6b4426';
    g.fillRect(s.x - 2, s.y - 30, 4, 32);
    g.fillStyle = '#a8763f';
    g.fillRect(s.x - 18, s.y - 44, 36, 20);
    g.fillStyle = '#f4f8ff';
    g.fillRect(s.x - 18, s.y - 47, 36, 4);
    g.fillStyle = '#5a3518';
    g.fillRect(s.x - 12, s.y - 38, 24, 2);
    g.fillRect(s.x - 12, s.y - 33, 16, 2);
  };

  D.star = function (g, x, y, r, glow) {
    g.save();
    g.translate(x, y);
    if (glow) {
      const gr = g.createRadialGradient(0, 0, 2, 0, 0, r * 3);
      gr.addColorStop(0, 'rgba(255,230,140,0.9)');
      gr.addColorStop(1, 'rgba(255,200,80,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, r * 3, 0, TAU);
      g.fill();
    }
    g.fillStyle = glow ? '#ffe27a' : 'rgba(200,190,150,0.6)';
    g.strokeStyle = glow ? '#fff6c8' : 'rgba(120,110,80,0.8)';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  };

  D.bigTree = function (g, t, time) {
    // tvorelė
    g.strokeStyle = '#8a5a33';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(t.x, t.y + 6, 60, 22, 0, 0, TAU);
    g.stroke();
    D.tree(g, { x: t.x, y: t.y, s: 2.5 }, time, true);
    const sy = t.y - 2.5 * 76;
    D.star(g, t.x, sy, world.restored ? 18 : 12, world.restored);
    if (!world.restored) {
      g.fillStyle = 'rgba(11,22,48,0.6)';
      g.font = '700 13px Nunito, sans-serif';
      g.textAlign = 'center';
      g.fillText(G.game ? G.game.collected + '/12' : '', t.x, sy - 20);
    }
  };

  D.static = function (g, s, time) {
    switch (s.kind) {
      case 'tree': return D.tree(g, s.ref, time, false);
      case 'rock': return D.rock(g, s.ref);
      case 'house': return D.house(g, s.ref);
      case 'cliff': return D.cliff(g, s.ref);
      case 'chimney': return D.chimney(g, s.ref, time, s.ref.shake);
      case 'lamp': return D.lamp(g, s.ref, time);
      case 'sign': return D.sign(g, s.ref);
      case 'bigtree': return D.bigTree(g, s.ref, time);
      case 'stalagmite': return D.stalagmite(g, s.ref);
      case 'crystal': return D.crystal(g, s.ref, time);
      case 'caveMouth': return D.caveMouth(g, s.ref, time);
    }
  };
})(window.G);
