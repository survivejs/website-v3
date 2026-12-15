import * as T from '../vendor/three.js';
import { makeSoftwareRenderer } from '../shared/software.js';

const sides = [-1, 1],
  ink = '#25182b',
  cream = '#fff0c9',
  gold = '#ffc347',
  teal = '#00716b';
const ball = new T.SphereGeometry(1, 16, 10),
  bead = new T.SphereGeometry(1, 10, 7);
const materials = new Map();
function material(color) {
  if (!materials.has(color))
    materials.set(
      color,
      color.startsWith('!')
        ? new T.MeshBasicMaterial({ color: color.slice(1) })
        : new T.MeshStandardMaterial({ color, roughness: 0.89, emissive: color, emissiveIntensity: 0.055 })
    );
  return materials.get(color);
}
function joint(parent, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}
function mesh(p, geo, color, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  const m = new T.Mesh(geo, material(color));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  p.add(m);
  return m;
}
function oval(p, c, x, y, z, w, h = w, d = w, roll = 0) {
  const shape = mesh(p, Math.max(w, h, d) < 0.18 ? bead : ball, c, x, y, z, w, h, d);
  shape.rotation.z = roll;
  return shape;
}
function line(p, c, r, ...points) {
  const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
  return mesh(p, new T.TubeGeometry(path, Math.max(10, (points.length - 1) * 4), r, 6), c);
}
// Taper, offset and slant horizontal rings from the crown downwards.
function carve(parent, c, rows, n = 16) {
  const a = [],
    idx = [];
  rows.forEach(([height, width, depth, x = 0, z = 0, slope = 0], j) => {
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 * i) / n,
        s = Math.sin(angle);
      a.push(x + width * s, height + slope * s, z + depth * Math.cos(angle));
      if (j) {
        const u = j * n + i,
          v = j * n + ((i + 1) % n);
        idx.push(u, v, u - n, v, v - n, u - n);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(parent, g, c);
}
function puppet(y, z = 0) {
  const group = new T.Group();
  const head = joint(group, 0, y, z);
  const eyes = [],
    motion = [];
  return { group, head, eyes, motion };
}
function gaze(m, x, y, z, r, c = '#763625', brow = ink) {
  for (const s of sides) {
    const e = joint(m.head, s * x, y, z);
    m.eyes.push(e);
    e.rotation.y = s * 0.34;
    oval(e, ink, 0, 0, 0, r, r * 1.22, r * 0.65);
    oval(e, c, 0, -r * 0.12, r * 0.26, r * 0.89, r * 0.98, r * 0.51);
    oval(e, '!#1b1424', 0, r * 0.13, r * 0.42, r * 0.76, r * 0.92, r * 0.46);
    oval(e, '!#fffef3', -0.27 * r, 0.48 * r, 0.83 * r, r * 0.29, r * 0.3, r * 0.11);
    oval(e, '!#ffdfb6', 0.35 * r, -0.32 * r, 0.82 * r, r * 0.117);
    if (brow)
      oval(
        m.head,
        brow,
        s * (x + 0.013),
        y + r * 1.86,
        z - 0.035,
        r * 0.79,
        r * 0.216,
        r * 0.34,
        -s * 0.2
      ).rotation.y = s * 0.45;
  }
}
function muzzle(head, c, y, z, r, nose = ink) {
  const g = joint(head, 0, y, z);
  g.scale.setScalar(r);
  oval(g, c, 0, -0.015, 0, 0.313, 0.2, 0.168);
  for (const s of sides) {
    oval(g, c, 0.113 * s, 0, 0.042, 0.16, 0.13, 0.138);
    line(g, ink, 0.014, [0, -0.015, 0.168], [0.068 * s, -0.073, 0.164], [0.135 * s, -0.045, 0.171]);
  }
  oval(g, nose, 0, 0.062, 0.174, 0.11, 0.08, 0.07);
  oval(g, '!#ffe2bf', -0.029, 0.086, 0.238, 0.027, 0.014, 0.013);
}
function jacket(m, c, lapel, feet) {
  const { group: g, motion } = m;
  oval(g, c, 0, -0.535, 0, 0.463, 0.514, 0.38);
  oval(g, lapel, 0, -0.485, 0.277, 0.253, 0.393, 0.145);
  for (const s of sides) {
    const arm = joint(g, s * 0.365, -0.31, 0.026);
    oval(arm, c, s * 0.093, -0.159, 0, 0.138, 0.268, 0.147, s * 0.45);
    oval(arm, feet, s * 0.203, -0.365, 0.037, 0.139, 0.166, 0.142, s * 0.45);
    const leg = joint(g, s * 0.223, -0.864, 0);
    oval(leg, feet, 0, -0.115, 0.051, 0.157, 0.21, 0.157);
    oval(leg, feet, 0, -0.248, 0.128, 0.187, 0.117, 0.259);
    motion.push((t) => {
      arm.rotation.x = s * 0.51 * Math.sin(t);
      arm.rotation.z = s * (0.143 + 0.1 * Math.cos(t));
      leg.rotation.x = -s * 0.58 * Math.sin(t);
      leg.position.y = -0.864 + 0.04 * (1 + s * Math.cos(t));
    });
  }
}
function bow(g, c, y, z) {
  for (const s of sides) oval(g, c, 0.154 * s, y, z - 0.048, 0.167, 0.112, 0.085, s * 0.23);
  oval(g, gold, 0, y, z + 0.006, 0.085);
  oval(g, '!#ffee92', -0.028, y + 0.031, z + 0.072, 0.026);
}
function fox() {
  const m = puppet(0.294),
    { group: g, head: h, motion } = m;
  const ginger = '#eb5919',
    burnt = '#88311e',
    boots = '#402236';
  const tail = joint(g, 0, -0.55, -0.39);
  carve(tail, ginger, [
    [0.655, 0.04, 0.032, 1.04],
    [0.61, 0.298, 0.253, 1.04, 0, 0.067],
    [0.512, 0.35, 0.302, 1.012],
    [0.153, 0.409, 0.333, 0.884],
    [-0.17, 0.411, 0.28, 0.698],
    [-0.37, 0.337, 0.22, 0.48],
    [-0.438, 0.021, 0.036, 0.114],
  ]);
  carve(tail, cream, [
    [1.247, 0.001, 0.001, 0.84],
    [1.055, 0.128, 0.13, 1.013],
    [0.81, 0.247, 0.201, 1.084],
    [0.574, 0.339, 0.298, 1.034, 0, 0.071],
    [0.54, 0.214, 0.16, 1.03],
  ]);
  motion.push((t) => {
    tail.rotation.z = 0.165 * Math.sin(0.53 * t);
    tail.rotation.y = 0.126 * Math.cos(0.58 * t);
  });
  jacket(m, teal, cream, boots);
  bow(g, '#ae1f27', -0.398, 0.464);
  for (let i = 0; i < 2; i++) oval(g, gold, 0, -0.604 - i * 0.147, 0.415 - i * 0.029, 0.043);
  for (const s of sides) {
    const ear = joint(h, s * 0.458, 0.343, -0.108);
    carve(ear, boots, [
      [0.709, 0.008, 0.01, s * 0.275],
      [0.64, 0.093, 0.092, s * 0.275],
      [0.295, 0.246, 0.159, s * 0.17],
      [-0.164, 0.319, 0.192],
    ]);
    carve(ear, ginger, [
      [0.602, 0.015, 0.013, s * 0.239, 0.1],
      [0.388, 0.16, 0.102, s * 0.182, 0.117],
      [0.118, 0.311, 0.136, s * 0.099, 0.146],
      [-0.163, 0.223, 0.126, 0, 0.103],
    ]);
    carve(ear, '#ffb485', [
      [0.464, 0.013, 0.008, s * 0.212, 0.205],
      [0.197, 0.168, 0.061, s * 0.138, 0.219],
      [-0.034, 0.174, 0.057, s * 0.016, 0.213],
    ]);
    motion.push(
      (t) => (ear.rotation.z = 0.045 * Math.cos(t * 0.62 + s) + s * 0.115 * Math.sin(t * 0.85 + s) ** 14)
    );
  }
  carve(
    h,
    '#fa7823',
    [
      [0.652, 0.003, 0.003],
      [0.626, 0.233, 0.195],
      [0.488, 0.492, 0.411],
      [0.31, 0.661, 0.55],
      [0.051, 0.755, 0.618],
      [-0.158, 0.822, 0.615],
      [-0.346, 0.687, 0.53],
      [-0.594, 0.185, 0.294],
      [-0.6, 0.001, 0.004],
    ],
    24
  );
  for (const s of sides) {
    carve(h, cream, [
      [0.041, 0.002, 0.001, s * 0.922, 0.158],
      [-0.124, 0.225, 0.173, s * 0.621, 0.299, s * 0.092],
      [-0.242, 0.427, 0.25, s * 0.412, 0.345, s * 0.113],
      [-0.385, 0.419, 0.247, s * 0.334, 0.328, s * 0.1],
      [-0.546, 0.257, 0.16, s * 0.229, 0.303],
      [-0.612, 0.006, 0.003, 0, 0.298],
    ]);
    oval(h, '#ff9375', s * 0.477, -0.184, 0.593, 0.098, 0.047, 0.03).rotation.y = s * 0.41;
  }
  gaze(m, 0.319, 0.042, 0.561, 0.124, '#7c3825', burnt);
  muzzle(h, cream, -0.323, 0.568, 1.19);
  return m;
}
function crow() {
  const m = puppet(0.357),
    { group: g, head: h, motion } = m;
  const night = '#172036',
    plumes = ['#24233f', '#263a58', '#2a4765', '#39597a', '#31516a'];
  oval(g, night, 0, -0.443, 0, 0.493, 0.607, 0.417);
  oval(g, '#304363', 0, -0.495, 0.216, 0.397, 0.418, 0.235);
  oval(h, night, 0, 0.006, 0, 0.644, 0.603, 0.567);
  for (let j = 0; j < 3; j++)
    oval(
      h,
      plumes[j + 1],
      -0.071 + j * 0.11,
      0.534,
      0.029,
      0.094,
      0.279 - 0.047 * j,
      0.134,
      0.645 - j * 0.167
    );
  for (const s of sides) {
    const wing = joint(g, s * 0.364, -0.301, 0.011);
    for (let i = 0; i < 5; i++) {
      oval(
        wing,
        plumes[i],
        s * (0.563 - 0.067 * i),
        0.31 - 0.148 * i,
        i * 0.041,
        0.564 - 0.053 * i,
        0.136,
        0.096,
        s * (0.527 - 0.264 * i)
      );
    }
    oval(wing, '#2c3f59', s * 0.237, 0.026, 0.153, 0.391, 0.297, 0.148, s * 0.447);
    for (let j = 0; j < 3; j++)
      oval(
        wing,
        '#537699',
        s * (0.314 + 0.106 * j),
        -0.105 + j * 0.063,
        0.304 - 0.042 * j,
        0.063,
        0.029,
        0.023,
        s * 0.47
      );
    motion.push((t) => (wing.rotation.z = s * (0.155 + 0.42 * Math.sin(t * 1.4))));
    for (let j = -1; j < 2; j++)
      oval(g, '#ce6c22', s * (0.217 + 0.082 * j), -0.992, 0.203, 0.064, 0.125, 0.11, j * 0.087);
    oval(h, '#394d6b', s * 0.259, 0.014, 0.372, 0.272, 0.269, 0.151);
    oval(h, '#fb8875', s * 0.409, -0.132, 0.416, 0.074, 0.035, 0.021).rotation.y = s * 0.66;
  }
  gaze(m, 0.244, 0.041, 0.495, 0.133, '#a85c21', '#6784a4');
  // The cheese is bitten between the tapered halves of the bill.
  const cheese = joint(h, 0, -0.464, 0.707);
  cheese.rotation.z = -0.131;
  const shape = new T.Shape();
  shape.moveTo(-0.356, 0);
  shape.lineTo(0.352, -0.143);
  shape.quadraticCurveTo(0.443, 0, 0.352, 0.143);
  shape.closePath();
  const wedge = new T.ExtrudeGeometry(shape, {
    depth: 0.227,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 1,
    curveSegments: 5,
  });
  mesh(cheese, wedge, '#ffd54c', 0, 0.106, 0).rotation.x = Math.PI / 2;
  for (const [x, y, z, r] of [
    [0.217, 0.028, 0.115, 0.056],
    [0.033, -0.059, 0.082, 0.038],
    [-0.173, 0.01, 0.043, 0.045],
    [0.345, -0.062, 0.142, 0.03],
  ])
    oval(cheese, '#ce751c', x, y, z, r, r, 0.021).rotation.y = -0.19;
  carve(h, '#ff9b1d', [
    [-0.104, 0.056, 0.084, 0, 0.508],
    [-0.188, 0.221, 0.209, 0, 0.572],
    [-0.294, 0.232, 0.261, 0, 0.596],
    [-0.377, 0.053, 0.043, 0, 0.792],
  ]);
  oval(h, '#da6214', 0, -0.435, 0.538, 0.13, 0.184, 0.131);
  return m;
}
function tortoise() {
  const m = puppet(-0.066, 0.35),
    { group: g, head: h, motion } = m;
  const leaf = '#95c64d',
    olive = '#336344',
    shell = '#2b7561';
  oval(g, olive, 0, -0.134, -0.46, 0.969, 1.054, 0.594);
  oval(g, '#e2af45', 0, -0.144, -0.371, 0.92, 0.995, 0.615);
  oval(g, shell, 0, -0.183, -0.31, 0.863, 0.963, 0.629);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.633;
    oval(g, '#559951', 0.68 * Math.sin(a), -0.13 + 0.81 * Math.cos(a), 0.038, 0.171, 0.133, 0.094, -a);
  }
  oval(g, '#f4cb64', 0, -0.633, 0.06, 0.648, 0.47, 0.47);
  for (const s of sides) {
    const foot = joint(g, s * 0.464, -0.796, -0.026);
    oval(foot, olive, 0, -0.086, 0, 0.204, 0.257, 0.223);
    oval(foot, leaf, 0, -0.249, 0.106, 0.23, 0.157, 0.252);
    const arm = joint(g, s * 0.508, -0.554, 0.144);
    oval(arm, leaf, s * 0.175, -0.123, 0.042, 0.19, 0.373, 0.196, -s * 0.91);
    motion.push((t) => {
      foot.rotation.x = 0.481 * s * Math.sin(t * 0.573);
      arm.rotation.z = 0.271 * s * Math.cos(t * 0.573);
    });
  }
  oval(h, leaf, 0, 0.012, 0, 0.659, 0.554, 0.508);
  oval(h, '#daeb84', 0, -0.154, 0.286, 0.586, 0.32, 0.231);
  gaze(m, 0.246, 0.088, 0.47, 0.105, '#67352b', null);
  line(h, ink, 0.018, [-0.136, -0.143, 0.515], [0, -0.197, 0.531], [0.136, -0.143, 0.515]);
  const rim = new T.TorusGeometry(0.221, 0.022, 6, 24);
  for (const s of sides) {
    const ring = mesh(h, rim, '#914725', s * 0.263, 0.065, 0.586);
    ring.rotation.y = 0.285 * s;
    oval(h, '#ff9d67', s * 0.45, -0.192, 0.435, 0.087, 0.044, 0.023).rotation.y = 0.522 * s;
    for (let j = 0; j < 3; j++)
      oval(h, '#6e9a47', s * (0.15 + j * 0.084), 0.372 - 0.04 * j, 0.352, 0.042 - 0.006 * j);
  }
  line(h, '#914725', 0.023, [-0.056, 0.107, 0.641], [0, 0.128, 0.65], [0.056, 0.107, 0.641]);
  bow(g, '#ce3432', -0.746, 0.547);
  return m;
}
function hare() {
  const m = puppet(0.099),
    { group: g, head: h, motion } = m;
  const fur = '#ae9086',
    velvet = '#f58c83';
  jacket(m, '#1f6890', cream, fur);
  oval(g, '#ec4744', 0, -0.418, 0, 0.515, 0.132, 0.48);
  const tie = joint(g, -0.353, -0.417, 0.224);
  oval(tie, '#ed352a', 0, 0, 0.03, 0.125, 0.116, 0.119);
  for (const s of sides)
    oval(tie, s === 1 ? '#bd1c31' : '#fa5434', -0.37, 0.061 * s, 0, 0.446, 0.09, 0.07, s * -0.168);
  motion.push((t) => (tie.rotation.z = 0.14 * Math.sin(t * 1.35)));
  oval(h, fur, 0, 0.038, 0, 0.631, 0.572, 0.518);
  for (const s of sides) {
    const ear = joint(h, s * 0.223, 0.415, -0.04);
    oval(ear, fur, 0, 0.467, 0, 0.177, 0.538, 0.121);
    oval(ear, velvet, 0, 0.487, 0.065, 0.115, 0.427, 0.071);
    motion.push((t) => (ear.rotation.z = -s * (0.295 + s * 0.086 + 0.14 * Math.sin(t + s * 0.72))));
    oval(h, cream, s * 0.2, -0.219, 0.17, 0.369, 0.254, 0.306);
    oval(h, '#fa9c8b', s * 0.392, -0.148, 0.431, 0.091, 0.041, 0.03).rotation.y = s * 0.357;
    for (const j of [0, 1])
      line(
        h,
        '#704339',
        0.009,
        [s * 0.312, -0.205 - j * 0.042, 0.472],
        [s * 0.541, -0.19 - j * 0.086, 0.382],
        [s * 0.714, -0.176 - j * 0.135, 0.297]
      );
  }
  gaze(m, 0.243, 0.054, 0.478, 0.104, '#614133', '#533037');
  muzzle(h, cream, -0.194, 0.452, 0.89, '#a13d44');
  return m;
}
function ant() {
  const m = puppet(0.258),
    { group: g, head: h, motion } = m;
  const bright = '#ed482d',
    red = '#af2332',
    dark = '#621b2b';
  oval(g, red, 0, -0.467, 0, 0.319, 0.417, 0.297);
  oval(g, dark, 0.31, -0.686, -0.342, 0.464, 0.415, 0.44);
  oval(g, red, 0.36, -0.616, -0.327, 0.426, 0.365, 0.435);
  oval(h, bright, 0, 0, 0, 0.658, 0.577, 0.523);
  for (const s of sides) {
    const stem = joint(h, s * 0.243, 0.391, -0.055);
    line(
      stem,
      dark,
      0.035,
      [0, 0, 0],
      [0.105 * s, 0.348, 0],
      [0.295 * s, 0.551, 0.072],
      [0.417 * s, 0.511, 0.172]
    );
    oval(stem, red, 0.417 * s, 0.511, 0.172, 0.095);
    motion.push((t) => (stem.rotation.z = s * 0.123 * Math.sin(t + s)));
    oval(h, '#ff8368', s * 0.375, -0.154, 0.419, 0.101, 0.046, 0.023).rotation.y = s * 0.653;
    // Two pairs of arms and one pair of marching legs.
    for (let i = 0; i < 3; i++) {
      const leg = joint(g, s * 0.173, -0.377 - i * 0.198, 0.03);
      const endX = s * [0.432, 0.469, 0.165][i],
        endY = [0.034, -0.248, -0.346][i];
      line(leg, dark, 0.048, [0, 0, 0], [s * (i === 2 ? 0.091 : 0.282), -0.077, 0.065], [endX, endY, 0.194]);
      oval(
        leg,
        i === 2 ? dark : bright,
        endX,
        endY,
        0.194,
        i === 2 ? 0.154 : 0.095,
        0.086,
        i === 2 ? 0.174 : 0.093
      );
      motion.push((t) => (leg.rotation.x = 0.542 * s * Math.sin(t * 1.53 + Math.PI * i)));
    }
  }
  gaze(m, 0.264, 0.05, 0.472, 0.119, '#703223', '#7f1b1c');
  line(h, ink, 0.017, [-0.115, -0.129, 0.508], [0, -0.185, 0.514], [0.115, -0.129, 0.508]);
  // One ear of wheat, La Fourmi's winter provisions.
  const wheat = joint(g, -0.595, -0.352, 0.201);
  wheat.rotation.z = 0.343;
  line(wheat, '#a26c20', 0.024, [0, -0.445, 0], [0, 0.376, 0], [0, 0.853, 0]);
  for (let j = 0; j < 4; j++)
    for (const s of sides)
      oval(wheat, j % 2 ? '#efa827' : gold, s * 0.058, 0.306 + j * 0.127, 0, 0.061, 0.14, 0.08, -s * 0.56);
  oval(wheat, gold, 0, 0.841, 0, 0.069, 0.154, 0.064);
  motion.push((t) => (wheat.rotation.z = 0.367 + 0.097 * Math.cos(t)));
  bow(g, teal, -0.407, 0.303);
  return m;
}
function lion() {
  const m = puppet(0.195),
    { group: g, head: h, motion } = m;
  const fur = '#f7a22a',
    umber = '#9a361b',
    copper = '#c04e22';
  const tail = joint(g, 0.385, -0.773, -0.213);
  line(tail, fur, 0.057, [0, 0, 0], [0.523, -0.093, -0.035], [0.758, 0.128, 0], [0.804, 0.425, 0.04]);
  oval(tail, copper, 0.808, 0.462, 0.035, 0.126, 0.214, 0.119, -0.312);
  motion.push((t) => (tail.rotation.z = 0.198 * Math.sin(t * 0.483)));
  jacket(m, fur, '#ffdb85', fur);
  oval(h, umber, 0, 0, -0.114, 0.962, 0.94, 0.503);
  for (let i = 0; i < 14; i++) {
    const a = (2 * Math.PI * i) / 14;
    oval(
      h,
      i % 2 ? copper : umber,
      0.712 * Math.sin(a),
      0.713 * Math.cos(a),
      0.018,
      0.233,
      0.324,
      0.256,
      -a + 0.214
    );
  }
  oval(h, fur, 0, 0.018, 0.27, 0.68, 0.641, 0.394);
  for (const s of sides) {
    oval(h, fur, 0.563 * s, 0.443, 0.273, 0.219, 0.227, 0.14);
    oval(h, umber, 0.563 * s, 0.443, 0.352, 0.143, 0.151, 0.093);
    oval(h, '#ff9063', 0.438 * s, -0.131, 0.559, 0.095, 0.051, 0.035).rotation.y = 0.52 * s;
    oval(h, '#fff0c9', 0.225 * s, -0.197, 0.509, 0.257, 0.231, 0.175);
    for (let i = 0; i < 3; i++)
      oval(h, '#814621', s * (0.261 + 0.05 * i), -0.191 + 0.026 * (i % 2), 0.691 - 0.016 * i, 0.014);
  }
  gaze(m, 0.261, 0.075, 0.622, 0.12, '#8e491c', umber);
  muzzle(h, cream, -0.205, 0.601, 1.14, '#5b2225');
  const crown = joint(h, 0, 0.639, 0.325);
  crown.rotation.z = -0.109;
  carve(
    crown,
    '#fdb731',
    [
      [0.314, 0.381, 0.269],
      [0.077, 0.29, 0.198],
      [0.011, 0.292, 0.205],
    ],
    10
  );
  for (let i = -1; i <= 1; i++) {
    const tooth = joint(crown, i * 0.237, 0.275, 0.127 - Math.abs(i) * 0.055);
    tooth.rotation.z = -i * 0.324;
    mesh(tooth, new T.ConeGeometry(0.152, 0.233, 6), gold, 0, 0.091, 0);
    oval(tooth, gold, 0, 0.213, 0, 0.055);
    oval(
      crown,
      i ? '#c73a23' : teal,
      i * 0.197,
      0.164,
      0.254 - 0.052 * Math.abs(i),
      i ? 0.043 : 0.069,
      i ? 0.046 : 0.088,
      0.043
    );
  }
  return m;
}

function rat() {
  const m = puppet(0.269),
    { group: g, head: h, motion } = m;
  const fur = '#838499',
    pink = '#ed8490',
    cuffs = '#625f77';
  const tail = joint(g, 0.214, -0.791, -0.271);
  const curl = [
    [0, 0, 0],
    [0.328, -0.127, 0.035],
    [0.702, -0.115, 0.058],
    [1.046, 0.078, 0.106],
    [1.086, 0.42, 0.129],
    [0.914, 0.549, 0.154],
    [0.754, 0.451, 0.164],
    [0.785, 0.296, 0.182],
    [0.885, 0.279, 0.191],
  ];
  line(tail, pink, 0.045, ...curl);
  oval(tail, pink, ...curl.at(-1), 0.045);
  motion.push((t) => (tail.rotation.z = 0.142 * Math.sin(t * 0.6)));

  jacket(m, '#eba02c', '#ffc846', cuffs);
  bow(g, '#166275', -0.413, 0.471);
  for (const y of [-0.613, -0.756]) oval(g, '#87442c', 0, y, 0.415 + (y + 0.613) * 0.218, 0.034);
  oval(h, fur, 0, 0.018, 0, 0.685, 0.653, 0.537);
  for (const s of sides) {
    const ear = joint(h, s * 0.416, 0.296, -0.069);
    oval(ear, fur, s * 0.217, 0.197, 0, 0.395, 0.425, 0.187);
    oval(ear, pink, s * 0.235, 0.216, 0.083, 0.301, 0.321, 0.129);
    motion.push((t) => (ear.rotation.z = s * 0.233 * Math.sin(t * 0.721 + s) ** 14));
    oval(h, '#f8e6d1', s * 0.206, -0.238, 0.259, 0.346, 0.293, 0.245);
    oval(h, '#f68d85', s * 0.428, -0.145, 0.449, 0.103, 0.045, 0.031).rotation.y = s * 0.464;
    for (const j of [-1, 0, 1]) {
      line(
        h,
        cuffs,
        0.009,
        [s * 0.227, -0.268 + j * 0.039, 0.593],
        [s * 0.471, -0.262 + j * 0.115, 0.498],
        [s * (0.781 - 0.082 * Math.abs(j)), -0.283 + j * 0.177, 0.392]
      );
    }
  }
  gaze(m, 0.284, 0.044, 0.497, 0.116, '#60422c', '#484259');
  muzzle(h, cream, -0.269, 0.543, 1.105, '#c7526e');
  return m;
}

const cast = [fox, crow, tortoise, hare, ant, lion, rat];
export function animals(canvas) {
  let renderer;
  try {
    const options = { alpha: true, antialias: true, powerPreference: 'low-power' };
    const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
    if (context) renderer = new T.WebGLRenderer({ ...options, context, canvas });
  } catch (e) {
    console.warn('Using software 3D rendering', e);
  }
  const software = makeSoftwareRenderer();
  const camera = new T.PerspectiveCamera(48, 1, 0.1, 80);
  const world = new T.Scene();
  const sky = new T.HemisphereLight('#fffadf', '#bec5ed', 1.96);
  const sun = new T.DirectionalLight('#ffedc5', 2.45);
  sun.position.set(-4, 6, 5);
  const rim = new T.DirectionalLight('#ffe295', 3.31);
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
  // Allocate just the puppets in use. Reuse an idle one if a second animal
  // of the same kind joins a wave.
  const models = cast.map(() => []);
  function draw(actors, time, ctx) {
    for (const list of models) for (const m of list) m.group.visible = false;
    for (const actor of actors) {
      const { type, r, px, py, depth, yaw = 0, tilt = 0 } = actor;
      if (r < 0.01) continue;
      const list = models[type];
      let m = list.find((o) => !o.group.visible);
      if (!m) {
        m = cast[type]();
        list.push(m);
        world.add(m.group);
      }
      const g = m.group;
      const phase = type * 1.64 + list.indexOf(m) * 1.78;
      const t = time * 4.32 + phase;
      g.visible = true;
      g.position.set(((px - W * 0.5) * depth) / focal, ((H * 0.5 - py) * depth) / focal, -depth);
      g.scale.setScalar((r * depth) / focal);
      g.lookAt(camera.position);
      g.rotateY(yaw);
      g.rotateZ(tilt);
      g.rotateX(0.046 + 0.043 * Math.sin(t * 0.48));
      for (const eye of m.eyes) eye.scale.y = (time + phase) % 4.8 > 4.67 ? 0.091 : 1;
      m.head.rotation.z = 0.061 * Math.sin(t * 0.377);
      m.head.rotation.y = 0.102 * Math.sin(t * 0.267) - yaw * 0.23;
      for (const animate of m.motion) animate(t);
    }
    if (renderer && !renderer.getContext().isContextLost()) renderer.render(world, camera);
    else software(world, camera, ctx, W, H, actors);
  }
  return { draw, size };
}
