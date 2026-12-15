import { animals } from './animals.js';
import { phoneStage, placeTarget } from '../shared/touch.js';

export function makeStage() {
  const el = (id) => document.getElementById(id);
  const scene = animals(el('cast'));
  const paper = el('lights').getContext('2d');
  const ink = el('effects').getContext('2d');
  const viewport = phoneStage();
  let width,
    height,
    time = 0;
  let flecks = [],
    letters = [],
    scores = [];
  function resize() {
    width = el('game').clientWidth;
    height = el('game').clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2, 2600 / width, 1800 / height);
    for (const ctx of [paper, ink]) {
      ctx.canvas.width = width * dpr;
      ctx.canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    scene.size(width, height, dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function shadow(actor, ground) {
    const { px, r } = actor;
    paper.save();
    paper.translate(px + r * 0.1, ground);
    paper.scale(r * 1.24, r * 0.24);
    const color = paper.createRadialGradient(0, 0, 0, 0, 0, 1);
    color.addColorStop(0, actor.type === 1 ? '#47230e48' : '#58281099');
    color.addColorStop(1, '#5e361000');
    paper.fillStyle = color;
    paper.fillRect(-1, -1, 2, 2);
    paper.restore();
  }

  function menu(scale, still) {
    const short = height <= 500 && width > height;
    const floor = height * (short ? 0.61 : 0.705);
    return [
      [0, -0.319, 0.139, 0.2],
      [2, 0.318, 0.125, -0.26],
      [1, 0, 0.114, -0.07],
    ].map(([type, x, size, yaw]) => {
      const r = scale * size * (short ? 0.84 : 1);
      const phase = time * 2.45 + type;
      const bob = still ? 0 : Math.sin(phase);
      const actor = {
        type,
        r,
        depth: 8 + type,
        px: width / 2 + scale * x,
        py: floor - r * (type === 1 ? 1.54 + 0.12 * bob : 1.08 + 0.013 * bob),
        tilt: 0.03 * bob,
        yaw,
      };
      shadow(actor, floor);
      return actor;
    });
  }

  function approach(target, dt, scale, box, still) {
    const p = Math.min(1, target.progress);
    const type = target.type;
    const head = type === 1 || type === 2 ? 1.34 : 1.62;
    const phase = time * 2.5 + type * 1.23;
    const depth = 9.5 - 4.65 * p;
    const bob = still ? 0 : Math.sin(phase);
    let r = (scale * (type === 5 ? 1.04 : 0.83)) / depth;
    let px = width * (0.5 + target.lane * (target.waveLimit === 3 ? 0.304 : 0.197));
    let py = height * (0.526 + 0.047 * p);
    let tagY, tagX;
    // A short phone has room beside the animal even with the keypad open.
    if (box && height <= 500 && width > height && target.waveLimit === 1) {
      const centre = box.top + box.height * 0.5;
      r = Math.min(box.height * (0.25 + 0.09 * p), width * 0.095);
      const label = target.tag.offsetWidth;
      px = width / 2 - label / 2 - 12;
      py = centre + r * 0.14;
      tagY = centre + target.tag.offsetHeight / 2;
      tagX = width / 2 + r * 1.28 + 12;
    } else if (box) {
      ({ px, py, r, tagY } = placeTarget(box, target, target.waveLimit, p, phase, head));
    } else {
      px += scale * (type === 0 ? 0.026 : 0.006) * bob;
      py += scale * (type === 1 ? 0.017 : 0.004) * bob;
      tagY = Math.max(0.275 * height, py - r * head - 12);
    }
    target.pulse = Math.max(0, (target.pulse || 0) - dt);
    const enter = still ? 1 : Math.min(1, 0.32 + target.age * 3.8);
    const actor = {
      type,
      px,
      py,
      depth,
      r: r * enter * (1 - 0.045 * Math.sin((Math.PI * target.pulse) / 0.165)),
      yaw: -target.lane * 0.22 + 0.08 * bob,
      tilt: bob * 0.032,
    };
    target.actor = actor;
    target.tag.style.left = (tagX ?? px) - (box?.inset || 0) + 'px';
    target.tag.style.top = tagY + 'px';
    shadow(actor, Math.min(box?.bottom || height * 0.73, py + actor.r * (type === 1 ? 1.52 : 1.12)));
    return actor;
  }

  function burst(actor, kind, score) {
    if (!actor) return;
    const { px, py, r } = actor;
    const count = kind === 'letter' ? 4 : 27;
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * i) / count + Math.random();
      const dx = Math.cos(angle) * r;
      const dy = Math.sin(angle) * r;
      flecks.push({
        x: px + dx * 0.92,
        y: py + dy * 0.92,
        vx: dx * 1.6,
        vy: dy * 1.5 - r,
        color: kind === 'hurt' ? '#9a2028' : ['#164852', '#ffb227', '#fff8d5'][i % 3],
        size: height * (0.004 + Math.random() * 0.009),
        age: 0,
        duration: kind === 'letter' ? 0.26 : 0.48 + Math.random() * 0.32,
      });
    }
    if (score) scores.push({ x: px, y: py, score, age: 0 });
  }
  function collect(actor) {
    if (!actor) return;
    const mark = el('tale-mark');
    const box = (mark.offsetWidth ? mark : el('wave')).getBoundingClientRect();
    letters.push({
      x: actor.px,
      y: actor.py,
      endX: box.left + box.width / 2,
      endY: box.top + box.height / 2,
      age: 0,
    });
  }
  function draw(dt, targets, still) {
    time += still ? 0 : dt;
    paper.clearRect(0, 0, width, height);
    ink.clearRect(0, 0, width, height);
    const scale = Math.min(height, width * 0.85);
    const box = targets && viewport();
    const actors = targets
      ? targets.map((o) => approach(o, dt, scale, box, still))
      : menu(scale, still);
    scene.draw(actors, time, ink);
    for (const dot of flecks) {
      dot.age += dt;
      const t = dot.age;
      ink.save();
      ink.translate(dot.x + t * dot.vx, dot.y + t * dot.vy + height * 0.39 * t * t);
      ink.rotate(6 * t);
      ink.fillStyle = dot.color;
      ink.globalAlpha = Math.max(0, 1 - t / dot.duration);
      const s = dot.size;
      ink.fillRect(-s * 0.5, -s, s, s * 2);
      ink.restore();
    }
    // A handwritten letter floats back into the chapter heading.
    for (const letter of letters) {
      const t = Math.min(1, (letter.age += dt) / 0.63);
      ink.save();
      ink.translate(
        letter.x + t * (letter.endX - letter.x) + 0.15 * scale * Math.sin(t * Math.PI),
        letter.y + t * (letter.endY - letter.y),
      );
      ink.rotate(-t * Math.PI * 2);
      ink.font = 'italic bold ' + scale * 0.052 + 'px Georgia, serif';
      ink.fillStyle = '#ffcb59';
      ink.strokeStyle = '#153343';
      ink.lineWidth = 3;
      ink.strokeText('ƒ', 0, 0);
      ink.fillText('ƒ', 0, 0);
      ink.restore();
    }
    for (const score of scores) {
      score.age += dt;
      ink.save();
      ink.globalAlpha = Math.max(0, Math.min(1, (1.05 - score.age) * 3));
      ink.font = Math.max(20, height * 0.04) + 'px Lilita';
      ink.textAlign = 'center';
      ink.strokeStyle = '#173844';
      ink.lineWidth = 6;
      ink.lineJoin = 'round';
      ink.fillStyle = '#fff2a7';
      const y = score.y - score.age * height * 0.13;
      ink.strokeText(score.score, score.x, y);
      ink.fillText(score.score, score.x, y);
      ink.restore();
    }
    scores = scores.filter((o) => o.age < 1.05);
    letters = letters.filter((o) => o.age < 0.63);
    flecks = flecks.filter((o) => o.age < o.duration);
  }
  return {
    draw,
    burst,
    collect,
    reset() {
      flecks = [];
      letters = [];
      scores = [];
    },
  };
}
