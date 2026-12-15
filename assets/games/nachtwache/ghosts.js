import { makeSoftwareRenderer } from '../shared/software.js';
import * as T from '../vendor/three.js';
const TAU = Math.PI * 2;
const palette = [
  ['#fffefa', '#eceaff', '#b5bbff', '#8885ee', '#a5baff'],
  ['#fbffff', '#bdfafa', '#6bd7f2', '#5190db', '#50faff'],
  ['#fffcfa', '#ffe1fa', '#edadf3', '#b576de', '#ff8cf4'],
];

// A surface of revolution whose rings can also curl and undulate.
function surface(rings, segments = 64, tint = null) {
  const pos = [],
    colors = [],
    idx = [];
  rings.forEach((ring, j) => {
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * TAU;
      let [r, y, z = 1, col] = ring(a);
      pos.push(r * Math.sin(a), y, r * z * Math.cos(a));
      if (tint) colors.push(...tint(a, y, col).toArray());
      if (j === 0) continue;
      let u = j * segments + i,
        v = j * segments + ((i + 1) % segments);
      idx.push(u, v, u - segments, v, v - segments, u - segments);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  if (tint) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function bodyGeometry(n) {
  const colors = palette[n].slice(0, 4).map((v) => new T.Color(v));
  const rows = [];
  for (let j = 0; j <= 19; j++) {
    const t = (j / 19) * Math.PI * 0.5;
    rows.push(() => [Math.max(0.001, 0.909 * Math.sin(t)), 0.055 + 0.938 * Math.cos(t), 0.95]);
  }
  for (let j = 1; j <= 16; j++) {
    const t = j / 16;
    rows.push((a) => {
      let p = Math.cos(a * 7 + n * 0.74),
        wave = t ** 3;
      return [0.909 + 0.073 * t * t + 0.06 * p * wave, 0.055 - 1.026 * t - 0.123 * p * wave, 0.95];
    });
  }
  for (let j = 1; j <= 7; j++) {
    const t = j / 7;
    rows.push((a) => {
      let p = Math.cos(a * 7 + n * 0.74);
      return [
        0.982 + 0.06 * p - 0.16 * t * t,
        -0.971 - 0.123 * p - 0.066 * Math.sin(t * 3.14) + 0.058 * t,
        0.95,
        0.7 + t * 0.3,
      ];
    });
  }
  rows.push(() => [0.001, -0.81, 0.95, 1]);
  return surface(rows, 98, (a, y, override) => {
    const rim = Math.max(0, 1 - Math.cos(a));
    const k =
      override ??
      Math.min(
        1,
        Math.max(
          0,
          0.29 -
            y * 0.31 +
            0.21 * rim -
            0.066 * Math.sin(-a) +
            0.17 * Math.max(0, -y) +
            0.09 * Math.cos(7 * a + n * 0.74) * Math.min(0, y),
        ),
      );
    const f = Math.min(2.999, k * 3);
    return colors[Math.floor(f)].clone().lerp(colors[Math.ceil(f)], f % 1);
  });
}
const ball = new T.SphereGeometry(1, 32, 22);
function mat(color, bright = false) {
  if (bright) return new T.MeshBasicMaterial({ color });
  return new T.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.015 });
}
function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function egg(p, m, x, y, z, w, h, d) {
  const o = mesh(p, ball, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function curve(p, m, points, r) {
  const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
  return mesh(p, new T.TubeGeometry(path, 16, r, 8), m);
}
function alpineHat(root) {
  const hat = new T.Group();
  root.add(hat);
  hat.position.set(-0.092, 0.747, -0.027);
  hat.rotation.set(0.061, -0.12, 0.154);
  function brim(r, y, s) {
    return (a) => [r, y + s * Math.sin(a) ** 4, 0.944];
  }
  const felt = mat('#28906e'),
    dark = mat('#105144'),
    coffee = mat('#893b28'),
    honey = mat('#ffb338');
  mesh(
    hat,
    surface([
      () => [0.001, 0.56],
      (a) => [0.32, 0.622 + 0.08 * Math.sin(a)],
      (a) => [0.47, 0.601 + 0.084 * Math.sin(a)],
      (a) => [0.536, 0.548 + 0.077 * Math.sin(a)],
      () => [0.634, 0.247],
      () => [0.724, 0.048],
      () => [0.71, 0],
    ]),
    felt,
  );
  mesh(
    hat,
    surface([
      brim(0.52, 0.086, 0),
      brim(0.74, 0.055, 0.01),
      brim(0.95, 0.021, 0.129),
      brim(1, 0.025, 0.165),
      brim(0.996, -0.022, 0.162),
      brim(0.946, -0.048, 0.13),
      brim(0.66, -0.042, 0),
      brim(0.005, -0.05, 0),
    ]),
    felt,
  );
  mesh(
    hat,
    surface([brim(0.997, 0.028, 0.163), brim(1.011, 0.008, 0.163), brim(0.997, -0.027, 0.163)]),
    dark,
  );
  mesh(
    hat,
    surface([() => [0.639, 0.265], () => [0.658, 0.241], () => [0.72, 0.085], () => [0.714, 0.054]]),
    coffee,
  );
  mesh(hat, surface([() => [0.69, 0.176], () => [0.702, 0.145]]), honey);
  // Fine quill and a ruby fastening pin.
  const feather = new T.Group();
  feather.position.set(0.56, 0.17, 0.368);
  feather.rotation.set(-0.24, 0, -0.57);
  hat.add(feather);
  egg(feather, mat('#fff2ba'), 0.015, 0.509, 0, 0.135, 0.44, 0.037);
  curve(
    feather,
    mat('#e6aa56'),
    [
      [0, 0, 0.015],
      [-0.016, 0.36, 0.04],
      [0.003, 0.646, 0.04],
      [0.019, 0.94, 0],
    ],
    0.013,
  );
  for (let i = 0; i < 4; i++)
    curve(
      feather,
      mat('#e5b469'),
      [
        [0, 0.271 + i * 0.114, 0.039],
        [0.094, 0.38 + i * 0.114, 0.021],
      ],
      0.008,
    );
  egg(hat, honey, 0.567, 0.17, 0.41, 0.13, 0.13, 0.059);
  egg(hat, mat('#df433a'), 0.558, 0.174, 0.449, 0.088, 0.088, 0.056);
}
function character(type) {
  let group = new T.Group(),
    shell = bodyGeometry(type);
  mesh(group, shell, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  const solid = mat('#211735', true),
    shine = mat('#ffffff', true);
  let eyes = [],
    arms = [];
  for (let side of [-1, 1]) {
    let eye = new T.Group();
    group.add(eye);
    eye.position.set(side * 0.322, 0.135, 0.806);
    eye.rotation.y = side * 0.33;
    if (type !== 1) {
      egg(eye, solid, 0, 0, 0, 0.101, 0.153, 0.046);
      egg(eye, shine, -0.025, 0.069, 0.043, 0.027, 0.035, 0.01);
    } else {
      curve(
        eye,
        solid,
        [
          [-0.107, 0.011, 0.01],
          [-0.072, 0.08, 0.019],
          [0, 0.117, 0.028],
          [0.072, 0.081, 0.019],
          [0.107, 0.011, 0.01],
        ],
        0.035,
      );
      for (let x of [-0.107, 0.107]) egg(eye, solid, x, 0.011, 0.01, 0.035, 0.035, 0.035);
    }
    eyes.push(eye);
    let cheek = egg(
      group,
      mat(type === 1 ? '#ff8e9d' : '#ff9aaa', true),
      side * 0.518,
      -0.079,
      0.717,
      0.138,
      0.059,
      0.023,
    );
    cheek.rotation.y = side * 0.64;
    let arm = new T.Group();
    arm.position.set(0.79 * side, -0.21, 0.17);
    group.add(arm);
    const handMat = new T.MeshStandardMaterial({
      color: palette[type][1],
      emissive: palette[type][1],
      emissiveIntensity: 0.39,
      roughness: 0.78,
    });
    egg(arm, handMat, 0.222 * side, 0.06, 0.076, 0.404, 0.18, 0.19).rotation.z = side * 0.41;
    arms.push(arm);
    if (type === 2) {
      const brass = mat('#92472a');
      mesh(group, new T.TorusGeometry(0.244, 0.027, 12, 52), brass, side * 0.33, 0.123, 0.928).rotation.y =
        side * 0.24;
      curve(
        group,
        brass,
        [
          [side * 0.56, 0.13, 0.873],
          [side * 0.799, 0.18, 0.59],
          [side * 0.891, 0.182, 0.098],
        ],
        0.019,
      );
      curve(
        group,
        mat('#fff7ca', true),
        [
          [side * 0.346, 0.341, 0.933],
          [side * 0.39, 0.336, 0.924],
          [side * 0.459, 0.296, 0.917],
        ],
        0.014,
      );
    }
  }
  if (type === 2)
    curve(
      group,
      mat('#9a4830'),
      [
        [-0.096, 0.113, 0.973],
        [0, 0.153, 0.998],
        [0.096, 0.113, 0.973],
      ],
      0.022,
    );
  if (type === 0 || type === 1) {
    const smile = new T.Shape();
    smile.moveTo(-0.154, -0.035);
    smile.bezierCurveTo(-0.148, -0.249, 0.134, -0.283, 0.161, -0.035);
    smile.bezierCurveTo(0.156, 0.021, 0.093, -0.012, 0, -0.018);
    smile.bezierCurveTo(-0.094, -0.014, -0.156, 0.017, -0.154, -0.035);
    const happy = mesh(group, new T.ShapeGeometry(smile), solid, 0, -0.018, 0.88);
    happy.scale.setScalar(type === 1 ? 1.18 : 1);
    egg(group, mat('#f9728d', true), 0, -0.172, 0.886, 0.081, 0.032, 0.009);
  } else {
    egg(group, solid, 0, -0.172, 0.873, 0.071, 0.087, 0.027);
  }
  if (type === 0) alpineHat(group);
  if (type === 1) {
    for (let s of [-1, 1])
      egg(group, mat('#e7424c'), s * 0.142, -0.417, 0.88, 0.17, 0.115, 0.076).rotation.z = s * 0.27;
    egg(group, mat('#ff9a45'), 0, -0.421, 0.962, 0.081, 0.083, 0.061);
  }
  return {
    group,
    arms,
    eyes,
    original: shell.attributes.position.array.slice(),
    points: shell.attributes.position,
  };
}

export function ghosts(canvas) {
  let renderer;
  try {
    const options = { alpha: true, antialias: true, powerPreference: 'low-power' };
    const ctx = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
    if (ctx) renderer = new T.WebGLRenderer({ ...options, context: ctx, canvas });
  } catch (e) {
    console.warn('Using software 3D rendering', e);
  }
  const software = makeSoftwareRenderer();
  const camera = new T.PerspectiveCamera(48, 1, 0.1, 80),
    world = new T.Scene();
  const models = [0, 1, 2].map((n) => character(n));
  models.forEach((m) => world.add(m.group));
  const sky = new T.HemisphereLight('#fff8ff', '#bcb7ff', 1.64);
  const sun = new T.DirectionalLight('#fff0bc', 2.24);
  sun.position.set(-3, 6, 4);
  const rim = new T.DirectionalLight('#94ddff', 2.45);
  rim.position.set(1, 3, -4);
  world.add(sky, sun, rim);
  let W, H, focal;
  function size(w, h, dpr) {
    W = w;
    H = h;
    focal = (0.5 * h) / Math.tan((24 * Math.PI) / 180);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (renderer) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    }
  }
  function draw(actors, time, ctx) {
    for (let model of models) model.group.visible = false;
    for (let a of actors) {
      if (a.r < 0.01) continue;
      const model = models[a.type],
        p = model.group;
      p.visible = true;
      const d = a.depth;
      p.position.set(((a.px - W * 0.5) * d) / focal, ((H * 0.5 - a.py) * d) / focal, -d);
      p.scale.setScalar((a.r * d) / focal);
      p.lookAt(camera.position);
      p.rotateY(a.yaw);
      p.rotateZ(a.tilt);
      p.rotateX(0.038 * Math.sin(time + a.type));
      const t = time * 2.15 + a.type * 1.6;
      model.eyes.forEach((o) => (o.scale.y = (time + a.type * 1.54) % 5 > 4.85 ? 0.105 : 1));
      model.arms.forEach((o, j) => (o.rotation.z = (j ? 1 : -1) * (0.18 * Math.sin(t + j * 0.45) + 0.09)));
      const array = model.points.array;
      for (let j = 1; j < array.length; j += 3) {
        const y = model.original[j];
        if (y < -0.22) array[j] = y + 0.059 * Math.sin(t + model.original[j - 1] * 5.7) * (-y - 0.22);
      }
      model.points.needsUpdate = true;
    }
    if (renderer && !renderer.getContext().isContextLost()) renderer.render(world, camera);
    else software(world, camera, ctx, W, H, actors);
  }
  return { draw, size };
}
