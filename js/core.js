'use strict';
// Bendri pagalbiniai įrankiai, įvykių sistema ir valdymas.
window.G = window.G || {};

(function (G) {
  G.TAU = Math.PI * 2;
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  G.rand = (a, b) => a + Math.random() * (b - a);

  // Atkartojamas atsitiktinių skaičių generatorius (mulberry32), kad pasaulis visada būtų toks pat.
  G.rng = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  G.inEllipse = (x, y, e, grow = 0) => {
    const dx = (x - e.x) / (e.rx + grow);
    const dy = (y - e.y) / (e.ry + grow);
    return dx * dx + dy * dy <= 1;
  };

  // Atstumas nuo taško iki atkarpos.
  G.segDist = (px, py, ax, ay, bx, by) => {
    const vx = bx - ax, vy = by - ay;
    const l2 = vx * vx + vy * vy || 1;
    const t = G.clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1);
    return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
  };

  G.store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) { /* privatus režimas ar uždrausta saugykla */ }
    }
  };

  // Laikas skaičiuojamas minutėmis nuo 18:00.
  G.fmtClock = (min) => {
    const m = G.clamp(Math.floor(min), 0, 360);
    const h = 18 + Math.floor(m / 60);
    return h + ':' + String(m % 60).padStart(2, '0');
  };

  // Paprasta įvykių sistema, per kurią Grinčo trukdžiai jungiasi prie žaidimo.
  const handlers = {};
  G.on = (ev, fn) => (handlers[ev] = handlers[ev] || []).push(fn);
  G.emit = (ev, data) => (handlers[ev] || []).forEach((fn) => fn(data));

  // ---------- Valdymas ----------
  G.input = (function () {
    const keys = new Set();
    const pressed = new Set();
    const joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };

    window.addEventListener('keydown', (e) => {
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (!keys.has(e.code)) pressed.add(e.code);
      keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => keys.delete(e.code));
    window.addEventListener('blur', () => keys.clear());

    // Žaidimo pultelis (Gamepad API): kairė lazdelė arba kryžmė – judėjimas,
    // A – šuolis, X arba B – veiksmas, Start – pauzė.
    // Dialoge mygtukai A, B, X, Y renkasi 1–4 atsakymą (PadN).
    const PAD = [[0, 'Space'], [0, 'Enter'], [1, 'KeyE'], [2, 'KeyE'], [9, 'KeyP'], [0, 'Pad0'], [1, 'Pad1'], [2, 'Pad2'], [3, 'Pad3']];
    const padWas = {};
    function pad() {
      const list = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const gp of list) {
        if (!gp || !gp.connected) continue;
        for (const [i, code] of PAD) {
          const on = !!(gp.buttons[i] && gp.buttons[i].pressed);
          const k = gp.index + ':' + i + code;
          if (on && !padWas[k]) pressed.add(code);
          padWas[k] = on;
        }
        let x = gp.axes[0] || 0, y = gp.axes[1] || 0;
        if (Math.hypot(x, y) < 0.22) x = y = 0; // negyvoji zona
        const b = gp.buttons;
        if (b[14] && b[14].pressed) x = -1;
        if (b[15] && b[15].pressed) x = 1;
        if (b[12] && b[12].pressed) y = -1;
        if (b[13] && b[13].pressed) y = 1;
        if (x || y) return { x, y };
      }
      return null;
    }

    function axis() {
      let x = 0, y = 0;
      const p = pad();
      if (p) { x += p.x; y += p.y; }
      if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
      if (joy.active) { x += joy.x; y += joy.y; }
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      return { x, y };
    }

    function took(code) {
      const had = pressed.has(code);
      pressed.delete(code);
      return had;
    }

    // Ekrano mygtukai (telefone) „paspaudžia“ klavišą.
    function press(code) {
      pressed.add(code);
    }

    // Virtuali vairalazdė: atsiranda ten, kur pirštas palietė ekraną.
    function bindJoystick(surface, base, knob, isActive) {
      const R = 52;
      surface.addEventListener('pointerdown', (e) => {
        if (!isActive() || joy.active) return;
        joy.active = true;
        joy.id = e.pointerId;
        joy.ox = e.clientX;
        joy.oy = e.clientY;
        joy.x = joy.y = 0;
        base.style.left = e.clientX + 'px';
        base.style.top = e.clientY + 'px';
        knob.style.transform = '';
        base.hidden = false;
        try { surface.setPointerCapture(e.pointerId); } catch (err) { /* nebūtina */ }
      });
      surface.addEventListener('pointermove', (e) => {
        if (!joy.active || e.pointerId !== joy.id) return;
        let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
        const l = Math.hypot(dx, dy);
        if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R; }
        joy.x = dx / R;
        joy.y = dy / R;
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      const end = (e) => {
        if (e.pointerId !== joy.id) return;
        release();
      };
      surface.addEventListener('pointerup', end);
      surface.addEventListener('pointercancel', end);
      function release() {
        joy.active = false;
        joy.id = null;
        joy.x = joy.y = 0;
        base.hidden = true;
      }
      return release;
    }

    return { axis, took, press, poll: pad, endFrame: () => pressed.clear(), bindJoystick, joy, keys };
  })();
})(window.G);
