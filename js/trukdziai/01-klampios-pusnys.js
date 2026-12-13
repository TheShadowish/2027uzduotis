'use strict';
// Grinčo išdaiga Nr. 1 (gruodžio 2 d.): Klampios pusnys.
// Grinčas supustė gilias pusnis ant takų ir miške. Pusnyje elfas klimpsta
// ir juda dvigubai lėčiau, todėl verta jas apeiti.
(function (G) {
  const TAU = G.TAU;

  // [x, y, rx, ry]
  const DRIFTS = [
    [1180, 1120, 150, 55], [720, 1370, 110, 50], [430, 1080, 120, 55],
    [1110, 790, 130, 50], [300, 720, 100, 45], [1480, 690, 120, 48],
    [1660, 1480, 130, 55], [290, 1480, 110, 48], [980, 590, 110, 45],
    [1460, 1205, 90, 42], [650, 960, 100, 45], [2000, 1520, 150, 60],
    [760, 1610, 100, 45], [1350, 900, 110, 45], [2150, 1420, 120, 50]
  ];

  const d = {
    nr: 1,
    title: 'Klampios pusnys',
    about: 'Grinčas supustė gilias pusnis. Jose elfas klimpsta ir juda dvigubai lėčiau.',
    practice: { x: 760, y: 1300 },
    drifts: [],
    acc: 0,

    setup(world) {
      this.drifts = DRIFTS.map(([x, y, rx, ry]) => ({ x, y, rx, ry }));
      world.clearAround(800, 1470, 30);
      world.addSign(800, 1470, 'Klampios pusnys', 'Grinčas supustė pusnis iki kelių! Brendant per jas eini dvigubai lėčiau – geriau apeik.');
      world.groundPainters.push((g) => {
        for (const p of this.drifts) {
          // šešėlis apačioje
          g.fillStyle = 'rgba(120,145,195,0.35)';
          g.beginPath();
          g.ellipse(p.x + 6, p.y + p.ry * 0.35, p.rx, p.ry * 0.8, 0, 0, TAU);
          g.fill();
          const gr = g.createRadialGradient(p.x - p.rx * 0.3, p.y - p.ry * 0.4, 4, p.x, p.y, p.rx);
          gr.addColorStop(0, '#ffffff');
          gr.addColorStop(0.7, '#eef4fd');
          gr.addColorStop(1, '#cddbf0');
          g.fillStyle = gr;
          g.beginPath();
          g.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
          g.fill();
          // vėjo išpūstos bangelės
          g.strokeStyle = 'rgba(160,185,225,0.6)';
          g.lineWidth = 2;
          for (let i = -1; i <= 1; i++) {
            g.beginPath();
            g.ellipse(p.x + i * p.rx * 0.3, p.y + i * 4, p.rx * 0.35, p.ry * 0.25, 0, Math.PI * 1.1, Math.PI * 1.9);
            g.stroke();
          }
        }
      });
    },

    inDrift(x, y) {
      for (const p of this.drifts) if (G.inEllipse(x, y, p)) return true;
      return false;
    },

    speedFactor(x, y) {
      return this.inDrift(x, y) ? 0.5 : 1;
    },

    reset() {
      this.acc = 0;
    },

    update(dt) {
      const P = G.player;
      P.inDrift = P.hidden <= 0 && this.inDrift(P.x, P.y);
      if (!P.inDrift) return;
      G.once('drift', () => G.toast('Klampu! Pusnyje elfas juda dvigubai lėčiau.', 'grinch'));
      if (!P.moving) return;
      this.acc += dt;
      if (this.acc > 0.3) {
        this.acc = 0;
        G.audio.play('crunch');
        G.fx.puff(P.x, P.y - 2);
      }
    }
  };

  G.registerDisruption(d);
})(window.G);
