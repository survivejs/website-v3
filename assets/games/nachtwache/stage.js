import { paintVillage, randomStream } from './village.js';
import { ghosts } from './ghosts.js';

import { phoneStage, placeTarget } from '../shared/touch.js';
export function makeStage() {
  const phone = phoneStage();
  const el = (id) => document.getElementById(id);
  const scene = ghosts(el('ghosts')),
    l = el('lights').getContext('2d'),
    fx = el('effects').getContext('2d');
  let W,
    H,
    t = 0,
    dpr,
    particles = [],
    words = [],
    trails = [];
  const rand = randomStream(277);
  const motes = Array.from({ length: 84 }, () => [
    rand(),
    0.22 + rand() * 0.65,
    rand() * 6.28,
    rand() * 0.00195 + 0.00082,
  ]);
  function resize() {
    W = el('game').clientWidth;
    H = el('game').clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2, 2800 / W, 1800 / H);
    paintVillage(el('village'), W, H, dpr);
    for (let c of [l, fx]) {
      c.canvas.width = W * dpr;
      c.canvas.height = H * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    scene.size(W, H, dpr);
  }
  window.addEventListener('resize', resize);
  resize();
  function halo(c, x, y, rx, ry, col, opacity) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, col);
    g.addColorStop(1, col + '00');
    c.globalAlpha = opacity;
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  const sparkle = new Path2D(
    'M0 -1.32 Q.16 -.11 .86 0 Q.16 .11 0 1.32 Q-.16 .11 -.86 0 Q-.16 -.11 0 -1.32',
  );
  function star(c, x, y, r, color, rot = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(r, r);
    c.fillStyle = color;
    c.fill(sparkle);
    c.restore();
  }
  function burst(o, kind, word) {
    if (!o) return;
    if (kind !== 'hurt')
      trails.push({
        x: o.px + (Math.random() - 0.5) * o.r * 0.83,
        y: o.py + o.r * 0.56,
        mid: W * 0.5 + (o.px - W * 0.5) * 0.51 + H * 0.072 * (Math.random() - 0.5),
        age: 0,
      });
    const many = kind === 'clear' ? 27 : kind === 'hurt' ? 14 : 4;
    for (let i = 0; i < many; i++) {
      const a = (i / many) * 6.283 + Math.random() * 0.25,
        r = o.r * (0.81 + Math.random() * 0.37);
      const dx = Math.cos(a),
        dy = Math.sin(a);
      let color = kind === 'hurt' ? '#ff8b89' : ['#ffda6d', '#fffbd6', '#a2fffe'][i % 3];
      particles.push({
        x: o.px + dx * r,
        y: o.py + dy * r,
        dx: dx * r * 2,
        dy: dy * r * 2,
        r: H * (0.004 + Math.random() * 0.009),
        age: 0,
        lifetime: kind === 'letter' ? 0.29 : 0.5 + Math.random() * 0.35,
        color,
      });
    }
    if (word) words.push({ x: o.px, y: o.py, word, age: 0, bad: kind === 'hurt' });
  }
  function draw(dt, targets, lowMotion, paused) {
    if (!paused) t += dt * (lowMotion ? 0.1 : 1);
    l.clearRect(0, 0, W, H);
    fx.clearRect(0, 0, W, H);
    for (let [x, y, a, s] of motes) {
      let px = x * W + Math.sin(t * 0.73 + a) * H * 0.018,
        py = y * H + Math.sin(a + t * 0.51) * H * 0.023,
        r = s * H;
      let alpha = 0.48 + 0.42 * Math.cos(t * 1.63 + 5 * a);
      halo(l, px, py, r * 6, r * 6, '#ffb52e', alpha * 0.54);
      l.globalAlpha = alpha;
      l.fillStyle = '#ffdd83';
      l.beginPath();
      l.arc(px, py, r, 0, 6.284);
      l.fill();
      l.globalAlpha = 1;
    }
    const box = targets ? phone() : null;
    const phoneHome = !targets && (W <= 600 || (H <= 500 && W <= 1000));
    const tall = phoneHome && H > W;
    const actors = [],
      k = tall ? Math.min(W * 1.005, H * 0.97) : phoneHome ? H * 0.92 : Math.min(H, W * 0.716);
    if (!targets) {
      const size = Math.min(0.59 * W, 0.98 * H);
      for (let [a, b, r] of [
        [-0.502, 0.146, 0.011],
        [-0.452, 0.239, 0.0068],
        [0.499, 0.21, 0.0105],
        [0.454, 0.103, 0.007],
        [-0.208, 0.389, 0.009],
        [0.176, 0.566, 0.01],
        [0.231, 0.438, 0.0057],
        [-0.175, 0.59, 0.006],
      ]) {
        let px = 0.5 * W + size * a,
          py = H * b;
        let s = r * k * (1 + 0.18 * Math.sin(t * 2 + a * 19));
        halo(l, px, py, s * 3, s * 3, '#ffb13e', 0.27);
        star(l, px, py, s, '#ffe390');
      }
      for (let [type, x, y, s, tilt, yaw] of [
        [1, -0.28, 0.505, 0.071, -0.175, 0.17],
        [2, 0.277, 0.486, 0.074, 0.143, -0.205],
        [0, 0, 0.52, 0.109, 0.024, 0.01],
      ]) {
        const phase = t * 1.84 + type * 2.35;
        actors.push({
          type,
          px: W * 0.5 + k * (x + 0.007 * Math.sin(phase * 0.61)),
          py: H * ((phoneHome ? (tall ? 0.45 : 0.477) + (y - 0.51) * 0.65 : y) + 0.011 * Math.sin(phase)),
          r: s * k,
          tilt: tilt + 0.046 * Math.sin(phase * 0.69),
          yaw: yaw + 0.063 * Math.cos(phase * 0.57),
          depth: type === 0 ? 8 : 11,
        });
      }
    } else {
      for (let o of targets) {
        const p = Math.min(1, o.progress),
          d = 10.4 - 6.46 * p;
        let r = (k * 0.653) / d,
          phase = t * 2.45 + o.type * 1.8;
        let px = W * (0.5 + o.lane * (0.233 + 0.037 * p)) + Math.sin(phase * 0.58) * k * 0.007;
        let py = H * (0.443 + 0.134 * p + 0.01 * Math.sin(phase));
        let tagY;
        if (box) {
          ({ px, py, r, tagY } = placeTarget(box, o, o.waveLimit, p, phase, o.type === 0 ? 1.94 : 1.26));
        }
        o.pulse = Math.max(0, (o.pulse || 0) - dt);
        const size = lowMotion
          ? 1
          : Math.min(1, 0.32 + o.age * 3.48) * (1 - 0.044 * Math.sin((o.pulse / 0.165) * Math.PI));
        const actor = {
          type: o.type,
          px,
          py,
          r: r * size,
          depth: d,
          tilt: 0.065 * Math.sin(phase),
          yaw: -o.lane * 0.122 + 0.054 * Math.sin(phase * 0.6),
        };
        o.actor = actor;
        actors.push(actor);
        o.tag.style.left = px - (box?.inset || 0) + 'px';
        o.tag.style.top =
          tagY !== undefined
            ? tagY + 'px'
            : Math.max(0.247 * H, py - r * (o.type === 0 ? 1.99 : 1.24) - 11) + 'px';
      }
    }
    for (let a of actors) {
      const { px, py, r, type } = a;
      const color = ['#a4aaff', '#2cedfa', '#f6a0fa'][type];
      const ground = box
        ? Math.min(box.bottom, py + r * 1.39)
        : phoneHome
          ? py + r * 1.4
          : targets
            ? Math.max(0.617 * H, py + r * 1.42)
            : H * (type ? 0.629 : 0.691);
      halo(l, px, ground, r * 1.5, r * 0.312, '#040622', 0.93);
      halo(l, px, ground - r * 0.11, r * 1.29, r * 0.223, color, 0.3);
      halo(l, px, py, r * 1.95, r * 2, color, 0.61);
      halo(l, px, py, r * 1.43, r * 1.52, color, 0.47);
      for (let i = 0; i < 5; i++) {
        const a = t * 0.2 + i * 1.257 + type * 0.68;
        const x = px + r * 1.52 * Math.cos(a),
          y = py + r * 1.28 * Math.sin(a);
        l.globalAlpha = 0.42 + 0.42 * Math.sin(i * 3.53 + type + t * 2.63);
        star(l, x, y, r * (0.034 + 0.024 * (i % 2)), i % 2 ? '#fffbd9' : color);
        l.globalAlpha = 1;
      }
    }
    scene.draw(actors, t, fx);
    // A small trail of starlight connects each accepted key to its ghost.
    for (let a of trails) {
      a.age += dt;
      for (let j = 0; j <= 10; j++) {
        const f = a.age / 0.139 - j * 0.036;
        if (f <= 0 || f >= 1) continue;
        const x = (1 - f) ** 2 * W * 0.5 + 2 * f * (1 - f) * a.mid + f * f * a.x;
        const y = (box?.line ?? H * 0.833) * (1 - f) + f * a.y;
        const r = (1 - j / 12) * k * 0.012;
        halo(fx, x, y, r * 2.7, r * 2.7, '#ffbd42', 0.58);
        if (!j) star(fx, x, y, r, '#ffffe4');
        else {
          fx.fillStyle = '#ffed9f';
          fx.beginPath();
          fx.arc(x, y, r * 0.33, 0, Math.PI * 2);
          fx.fill();
        }
      }
    }
    trails = trails.filter((a) => a.age < 0.196);
    for (let p of particles) {
      p.age += dt;
      let f = p.age / p.lifetime;
      fx.globalAlpha = Math.max(0, 1 - f);
      star(
        fx,
        p.x + p.dx * p.age,
        p.y + p.dy * p.age + H * 0.28 * p.age * p.age,
        p.r * (1 - f * 0.47),
        p.color,
        p.age * 4,
      );
    }
    fx.globalAlpha = 1;
    particles = particles.filter((p) => p.age < p.lifetime);
    for (let o of words) {
      o.age += dt;
      fx.globalAlpha = Math.min(1, Math.max(0, (1.25 - o.age) * 3.2));
      fx.font = Math.max(20, H * 0.04) + 'px Lilita';
      fx.textAlign = 'center';
      fx.lineWidth = 6;
      fx.lineJoin = 'round';
      fx.strokeStyle = '#25132f';
      fx.fillStyle = o.bad ? '#ffa194' : '#ffe77c';
      fx.strokeText(o.word, o.x, o.y - H * o.age * 0.109);
      fx.fillText(o.word, o.x, o.y - H * o.age * 0.109);
    }
    words = words.filter((o) => o.age < 1.25);
    fx.globalAlpha = 1;
  }
  return {
    draw,
    burst,
    reset() {
      particles = [];
      words = [];
      trails = [];
    },
  };
}
