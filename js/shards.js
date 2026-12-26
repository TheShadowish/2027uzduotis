'use strict';
// Kelrodės žvaigždės šukės: išdėstymas, rinkimas ir piešimas.
(function (G) {
  const TAU = G.TAU;

  const S = G.shards = {
    // 12 tikrų šukių vietos [x, y]
    base: [
      [250, 820], [610, 1140], [170, 1560], // Eglių miškas
      [960, 1720], [1560, 1700], // kaimelio pakraščiai
      [1080, 640], // sniego laukai
      [1840, 1060], [2152, 934], // ežero salelės
      [160, 215], [640, 205], // Ledo uolos
      [1560, 215], // Grinčo kaminai
      [3235, 205] // Grinčo guolis oloje (dvyliktoji)
    ],
    list: [],

    reset() {
      this.list = this.base.map(([x, y], i) => ({ x, y, real: true, taken: false, phase: i * 0.83, look: 'real' }));
      G.emit('shards:reset', this.list);
    },

    remaining() {
      return this.list.filter((s) => s.real && !s.taken);
    },

    update(dt, game) {
      const P = G.player;
      if (P.hidden > 0) return;
      for (const s of this.list) {
        if (s.taken) continue;
        if (G.dist(P.x, P.y - 8, s.x, s.y) < 24) this.take(s, game);
      }
    },

    take(s, game) {
      s.taken = true;
      if (s.real) {
        game.collected++;
        G.audio.play(game.collected === 12 ? 'allShards' : 'pickup');
        G.fx.burst(s.x, s.y - 10, '#ffd76a', 26);
        if (game.collected === 12) {
          G.toast('Visos 12 šukių! Nešk jas prie didžiosios eglės aikštėje.', 'gold');
        } else {
          G.toast(`Šukė rasta! ${game.collected}/12`, 'gold');
        }
        G.emit('shard', s);
      } else {
        G.emit('fakeShard', s);
      }
    },

    draw(g, s, time) {
      if (s.taken) return;
      const bob = Math.sin(time * 2.2 + s.phase) * 3;
      const fake = s.look === 'fake';
      g.save();
      g.translate(s.x, s.y);
      G.draw.shadow(g, 0, 4, 9, 3);
      g.translate(0, -12 + bob);
      g.rotate(Math.sin(time * 0.9 + s.phase) * 0.25);
      const gr = g.createLinearGradient(-8, -10, 8, 10);
      if (fake) {
        // Grinčo užkerėta anglis, apsimetusi šuke: blyškesnė, šaltesnė, nemirksi
        gr.addColorStop(0, '#f6f7e6');
        gr.addColorStop(0.5, '#dfe2b8');
        gr.addColorStop(1, '#a9b884');
      } else {
        gr.addColorStop(0, '#fff6c8');
        gr.addColorStop(0.5, '#ffd25a');
        gr.addColorStop(1, '#f0a020');
      }
      g.fillStyle = gr;
      g.strokeStyle = fake ? '#eef2d8' : '#fff3b0';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(0, -11);
      g.lineTo(7, -2);
      g.lineTo(4, 9);
      g.lineTo(-5, 6);
      g.lineTo(-7, -4);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.beginPath();
      g.moveTo(-1, -8);
      g.lineTo(3, -2);
      g.lineTo(-3, 0);
      g.closePath();
      g.fill();
      // tikros šukės kas kelias sekundes sužiba
      if (!fake) {
        const tw = Math.max(0, Math.sin(time * 3.4 + s.phase * 2));
        if (tw > 0.75) {
          const r = (tw - 0.75) * 60;
          g.strokeStyle = 'rgba(255,250,220,0.95)';
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(-r, -2); g.lineTo(r, -2);
          g.moveTo(0, -2 - r); g.lineTo(0, -2 + r);
          g.stroke();
        }
      }
      g.restore();
    }
  };
})(window.G);
