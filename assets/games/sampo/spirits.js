import { makeSoftwareRenderer } from '../shared/software.js';
import * as T from '../vendor/three.js';

const tau = Math.PI * 2;
const materials = new Map();
const sphere = new T.SphereGeometry(1, 24, 16);
const gem = new T.OctahedronGeometry(1);
const white = '#fff4d9',
  ink = '#221a29',
  gold = '#ffc152',
  tip = '#392035';
function material(c) {
  if (typeof c !== 'string') return c;
  if (!materials.has(c)) {
    const flat = c.startsWith('!');
    materials.set(
      c,
      flat
        ? new T.MeshBasicMaterial({ color: c.slice(1) })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.74, emissive: c, emissiveIntensity: 0.065 }),
    );
  }
  return materials.get(c);
}
function part(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function mesh(parent, geo, c, x, y, z, w = 1, h = 1, d = 1) {
  const m = new T.Mesh(geo, material(c));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
function oval(p, c, ...args) {
  return mesh(p, sphere, c, ...args);
}
function diamond(p, c, ...args) {
  return mesh(p, gem, c, ...args);
}
function curve(p, c, points, r) {
  const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
  const o = mesh(p, new T.TubeGeometry(path, 10, r, 7), c, 0, 0, 0);
  for (let end of [points[0], points.at(-1)]) oval(p, c, ...end, r, r, r);
  return o;
}
// Vary the width, center, depth and slope of each ring to sculpt a silhouette.
function loft(p, c, rows, segments = 32) {
  let positions = [],
    indices = [];
  for (let j = 0; j < rows.length; j++) {
    const [y, rx, rz, x = 0, z = 0, tilt = 0] = rows[j];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * tau;
      positions.push(x + Math.sin(a) * rx, y + Math.sin(a) * tilt, z + Math.cos(a) * rz);
      if (!j) continue;
      let u = j * segments + i,
        v = j * segments + ((i + 1) % segments);
      indices.push(u, v, u - segments, v, v - segments, u - segments);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(p, geo, c, 0, 0, 0);
}
function eye(p, x, y, z, r, iris = '#543133') {
  const e = part(p, x, y, z);
  e.rotation.y = Math.sign(x) * 0.255;
  oval(e, ink, 0, 0, 0, r, r * 1.18, r * 0.56);
  oval(e, iris, 0, -r * 0.09, r * 0.245, r * 0.88, r, r * 0.44);
  oval(e, '!#1b1422', 0, r * 0.08, r * 0.428, r * 0.75, r * 0.888, r * 0.34);
  oval(e, '!#fffdf3', -r * 0.256, r * 0.43, r * 0.76, r * 0.253, r * 0.28, r * 0.094);
  oval(e, '!#ffeed0', r * 0.353, -r * 0.28, r * 0.755, r * 0.097, r * 0.1, r * 0.057);
  return e;
}
// Each spirit carries a piece of the Sampo in a woven collar.
function fragment(p, y, z, r) {
  const brooch = part(p, 0, y, z);
  brooch.scale.setScalar(r);
  diamond(brooch, '#884721', 0, -0.076, 0, 1.08, 1.22, 0.47);
  diamond(brooch, '#ffb43c', 0, 0, 0.138, 1, 1.145, 0.414);
  diamond(brooch, '!#ffe678', 0, 0, 0.31, 0.78, 0.966, 0.349);
  diamond(brooch, '!#fffbd7', 0, 0, 0.51, 0.47, 0.675, 0.24);
  for (const s of [-1, 1]) diamond(brooch, gold, s * 1.21, 0.04, 0.05, 0.22, 0.37, 0.2);
  return brooch;
}
function scarf(p, c, border, y, r, z) {
  const collar = part(p, 0, y, 0);
  oval(collar, c, 0, 0.04, 0, r, 0.183, z);
  const band = mesh(collar, new T.TorusGeometry(r * 0.827, 0.092, 10, 40), c, 0, -0.072, 0);
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.04, (z / r) * 1.026, 1);
  for (let s of [-1, 1]) {
    for (let j = 1; j < 4; j++) {
      const a = j * 0.293;
      const m = diamond(
        collar,
        j === 2 ? border : gold,
        s * r * 0.938 * Math.sin(a),
        -0.02,
        z * 0.967 * Math.cos(a),
        0.045,
        0.068,
        0.025,
      );
      m.rotation.y = s * a;
    }
  }
  return fragment(collar, -0.061, z + 0.022, 0.148);
}
function smile(p, y, z, scale = 1) {
  const g = part(p, 0, y, z);
  g.scale.setScalar(scale);
  curve(
    g,
    ink,
    [
      [0, 0.054, 0],
      [0, 0.002, 0.001],
    ],
    0.014,
  );
  for (let s of [-1, 1])
    curve(
      g,
      ink,
      [
        [0, 0, 0],
        [s * 0.066, -0.03, -0.003],
        [s * 0.131, 0.011, -0.014],
      ],
      0.014,
    );
}
function fox() {
  const group = new T.Group(),
    head = part(group, 0, 0.341, 0),
    eyes = [],
    arms = [];
  const flame = '#ed6520',
    orange = '#ff812b',
    chest = '#fff1cb';
  const tail = part(group, 0, -0.28, -0.35);
  loft(tail, flame, [
    [0.49, 0.14, 0.105, 1.042, 0, 0.006],
    [0.334, 0.236, 0.195, 1.06, 0, 0.065],
    [0.155, 0.31, 0.271, 1.03, 0, 0.047],
    [-0.046, 0.37, 0.31, 0.958],
    [-0.31, 0.397, 0.326, 0.818],
    [-0.501, 0.382, 0.292, 0.63],
    [-0.62, 0.29, 0.223, 0.48],
    [-0.711, 0.015, 0.013, 0.28],
  ]);
  loft(tail, chest, [
    [0.996, 0.002, 0.003, 0.79],
    [0.854, 0.084, 0.085, 0.859],
    [0.721, 0.145, 0.14, 0.971],
    [0.592, 0.201, 0.19, 1.052],
    [0.409, 0.263, 0.226, 1.083, 0, 0.036],
    [0.246, 0.252, 0.248, 1.055, 0, 0.095],
    [0.158, 0.183, 0.194, 1.028],
  ]);
  oval(group, flame, 0, -0.612, 0, 0.492, 0.572, 0.435);
  oval(group, chest, 0, -0.712, 0.289, 0.333, 0.39, 0.188);
  for (const s of [-1, 1]) {
    const arm = part(group, s * 0.39, -0.456, 0.091);
    arms.push(arm);
    oval(arm, flame, s * 0.105, -0.117, 0.076, 0.152, 0.246, 0.178).rotation.z = s * 0.51;
    oval(arm, tip, s * 0.196, -0.289, 0.115, 0.143, 0.174, 0.165).rotation.z = s * 0.54;
    oval(group, tip, s * 0.254, -1.06, 0.139, 0.189, 0.154, 0.219);
    const ear = part(head, s * 0.512, 0.306, -0.076);
    loft(ear, tip, [
      [0.824, 0.007, 0.006, s * 0.28],
      [0.716, 0.095, 0.075, s * 0.276],
      [0.52, 0.194, 0.134, s * 0.229],
      [0.18, 0.276, 0.165, s * 0.131],
      [-0.019, 0.254, 0.155, s * 0.066],
      [-0.19, 0.128, 0.134, s * 0.023],
    ]);
    loft(ear, flame, [
      [0.691, 0.044, 0.036, s * 0.266, 0.043],
      [0.482, 0.178, 0.117, s * 0.222, 0.075],
      [0.221, 0.298, 0.157, s * 0.128, 0.084],
      [0.04, 0.319, 0.176, s * 0.076, 0.065],
      [-0.13, 0.196, 0.153, 0, 0.03],
      [-0.195, 0.044, 0.095, 0, 0.03],
    ]);
    loft(ear, '#ffd397', [
      [0.525, 0.01, 0.01, s * 0.242, 0.188],
      [0.387, 0.101, 0.052, s * 0.215, 0.188],
      [0.104, 0.219, 0.079, s * 0.135, 0.198],
      [-0.042, 0.144, 0.077, s * 0.083, 0.166],
      [-0.108, 0.063, 0.047, s * 0.046, 0.141],
    ]);
    loft(ear, '#c45746', [
      [0.463, 0.006, 0.003, s * 0.223, 0.215],
      [0.273, 0.094, 0.049, s * 0.187, 0.215],
      [0.11, 0.143, 0.059, s * 0.141, 0.237],
      [0.051, 0.115, 0.046, s * 0.108, 0.231],
      [-0.008, 0.064, 0.025, s * 0.072, 0.211],
    ]);
  }
  loft(
    head,
    orange,
    [
      [0.701, 0.001, 0.001],
      [0.688, 0.188, 0.169],
      [0.612, 0.425, 0.364],
      [0.489, 0.591, 0.488],
      [0.296, 0.725, 0.593],
      [0.089, 0.794, 0.65],
      [-0.065, 0.843, 0.668],
      [-0.234, 0.867, 0.633],
      [-0.417, 0.63, 0.509],
      [-0.58, 0.294, 0.311],
      [-0.607, 0.001, 0.003],
    ],
    48,
  );
  for (let s of [-1, 1]) {
    // Swept white cheek tufts and a short tapered muzzle.
    loft(head, chest, [
      [0.026, 0.005, 0.006, s * 0.97, 0.093],
      [-0.11, 0.232, 0.182, s * 0.655, 0.308, s * 0.112],
      [-0.199, 0.415, 0.253, s * 0.451, 0.384, s * 0.113],
      [-0.312, 0.475, 0.264, s * 0.364, 0.372, s * 0.081],
      [-0.477, 0.353, 0.225, s * 0.262, 0.309, s * 0.041],
      [-0.579, 0.168, 0.135, s * 0.126, 0.217],
      [-0.602, 0.005, 0.004, 0, 0.202],
    ]);
    eyes.push(eye(head, s * 0.32, 0.022, 0.604, 0.112));
    const brow = oval(head, '#87301b', s * 0.348, 0.231, 0.57, 0.086, 0.022, 0.029);
    brow.rotation.set(0.16, s * 0.403, s * 0.133);
    oval(head, '#fc9078', s * 0.492, -0.181, 0.647, 0.096, 0.033, 0.026).rotation.y = s * 0.28;
  }
  oval(head, chest, 0, -0.31, 0.526, 0.365, 0.238, 0.255);
  oval(head, chest, 0, -0.246, 0.659, 0.233, 0.153, 0.144);
  oval(head, ink, 0, -0.205, 0.784, 0.115, 0.076, 0.075);
  oval(head, '!#ffefa8', -0.031, -0.186, 0.852, 0.026, 0.012, 0.008);
  smile(head, -0.333, 0.788, 0.837);
  diamond(head, '!#fff1c1', 0, 0.368, 0.574, 0.051, 0.098, 0.026);
  for (let s of [-1, 1]) diamond(head, '!#fff1c1', s * 0.098, 0.337, 0.582, 0.023, 0.047, 0.015);
  const clasp = scarf(group, '#007472', '#fff6c9', -0.309, 0.579, 0.501);
  const ribbon = part(group, -0.32, -0.416, 0.22);
  for (let j = 0; j < 2; j++) {
    let strip = oval(
      ribbon,
      j ? '#065c63' : '#028882',
      -0.307 - j * 0.061,
      0.018 - j * 0.125,
      -0.075,
      0.375,
      0.094,
      0.07,
    );
    strip.rotation.z = 0.32 - j * 0.33;
  }
  return {
    group,
    head,
    eyes,
    animate: (t) => {
      tail.rotation.z = 0.18 * Math.sin(t * 0.81) - 0.09;
      tail.rotation.y = 0.116 * Math.sin(t);
      ribbon.rotation.z = 0.199 * Math.sin(t);
      arms.forEach((p, i) => (p.rotation.z = (i ? 1 : -1) * (0.304 + 0.227 * Math.sin(t + i * 0.77))));
      clasp.rotation.y = 0.185 * Math.sin(t * 1.4);
    },
  };
}
function bear() {
  const group = new T.Group(),
    head = part(group, 0, 0.34, 0),
    eyes = [],
    arms = [];
  const cocoa = '#934324',
    honey = '#b86231',
    cream = '#ffca88';
  oval(group, cocoa, 0, -0.551, 0, 0.708, 0.65, 0.56);
  oval(group, '#c2733f', 0, -0.638, 0.386, 0.468, 0.444, 0.228);
  for (const s of [-1, 1]) {
    oval(head, cocoa, s * 0.651, 0.481, -0.042, 0.305, 0.317, 0.188);
    oval(head, '#59252a', s * 0.651, 0.483, 0.064, 0.209, 0.211, 0.109);
    oval(group, '#71351d', s * 0.409, -1, 0.176, 0.262, 0.256, 0.256);
    oval(group, '#b66a40', s * 0.419, -1.027, 0.36, 0.179, 0.146, 0.1);
    const arm = part(group, s * 0.547, -0.408, 0);
    arms.push(arm);
    oval(arm, cocoa, 0.171 * s, -0.141, 0.088, 0.231, 0.412, 0.267).rotation.z = s * 0.69;
    oval(arm, '#783823', s * 0.361, -0.302, 0.152, 0.215, 0.228, 0.234);
    oval(arm, '#c47540', s * 0.373, -0.304, 0.32, 0.115, 0.116, 0.075);
    for (let i = -1; i < 2; i++)
      oval(arm, '#efad72', s * (0.37 + i * 0.07), -0.204, 0.335, 0.027, 0.039, 0.037);
  }
  loft(head, honey, [
    [0.746, 0.004, 0.004],
    [0.716, 0.261, 0.232],
    [0.626, 0.508, 0.419],
    [0.461, 0.695, 0.559],
    [0.216, 0.826, 0.653],
    [-0.055, 0.905, 0.706],
    [-0.262, 0.931, 0.696],
    [-0.441, 0.804, 0.588],
    [-0.585, 0.546, 0.423],
    [-0.657, 0.008, 0.006],
  ]);
  for (let s of [-1, 1]) {
    eyes.push(eye(head, s * 0.387, 0.008, 0.649, 0.119, '#703720'));
    const brow = oval(head, '#6d311e', s * 0.409, 0.239, 0.552, 0.115, 0.04, 0.055);
    brow.rotation.set(0.22, s * 0.41, -s * 0.2);
    oval(head, '#ef8461', s * 0.61, -0.181, 0.541, 0.116, 0.06, 0.044).rotation.y = s * 0.63;
  }
  oval(head, cream, 0, -0.229, 0.633, 0.374, 0.276, 0.201);
  oval(head, ink, 0, -0.159, 0.814, 0.171, 0.112, 0.104);
  oval(head, '!#fbdfbf', -0.052, -0.121, 0.91, 0.039, 0.021, 0.015);
  smile(head, -0.311, 0.838);
  const clasp = scarf(group, '#b52632', '#fff9da', -0.355, 0.754, 0.648);
  const twig = part(head, 0.371, 0.584, 0.288);
  twig.rotation.z = -0.49;
  curve(
    twig,
    '#775026',
    [
      [0, 0, 0],
      [0.02, 0.244, 0],
      [0.071, 0.404, 0],
    ],
    0.017,
  );
  for (let s of [-1, 1])
    oval(twig, '#81a337', s * 0.109, 0.254, 0.014, 0.078, 0.166, 0.054).rotation.z = -s * 0.85;
  for (let [x, y] of [
    [-0.048, 0.12],
    [0.095, 0.108],
    [0.012, 0.203],
  ])
    oval(twig, '#ee3429', x, y, 0.089, 0.092, 0.092, 0.088);
  return {
    group,
    head,
    eyes,
    animate: (t) => {
      arms.forEach((p, j) => (p.rotation.z = (j ? 1 : -1) * (1.36 + 0.31 * Math.sin(t + 0.82 * j))));
      clasp.rotation.y = 0.186 * Math.sin(t);
    },
  };
}
function owl() {
  const group = new T.Group(),
    head = part(group, 0, 0.259, 0),
    eyes = [],
    wings = [];
  const ivory = '#fff4dc',
    gray = '#75879e',
    blue = '#304360';
  oval(group, '#d7e5df', 0, -0.474, 0, 0.636, 0.724, 0.511);
  for (let j = 0; j < 2; j++)
    for (let i = -1; i <= 1; i++) {
      let x = i * 0.223,
        y = -0.724 - 0.166 * j,
        z = 0.485 - Math.abs(i) * 0.041 - j * 0.07;
      curve(
        group,
        gray,
        [
          [x - 0.069, y + 0.045, z],
          [x, y, z + 0.012],
          [x + 0.069, y + 0.045, z],
        ],
        0.019,
      );
    }
  for (const s of [-1, 1]) {
    const wing = part(group, s * 0.522, -0.254, 0);
    wings.push(wing);
    for (let j = 0; j < 5; j++) {
      const feather = oval(
        wing,
        [blue, '#607890', '#bac8d1', '#f5eede', '#f9f4dc'][j],
        s * (0.525 - 0.072 * j),
        0.206 - j * 0.143,
        j * 0.044,
        0.564 - j * 0.052,
        0.137,
        0.157,
      );
      feather.rotation.z = s * (0.47 - 0.288 * j);
    }
    oval(wing, '#ced4d9', s * 0.156, -0.02, 0.159, 0.372, 0.3, 0.17);
    for (let j = 0; j < 3; j++)
      oval(group, '#ffab3a', s * (0.145 + j * 0.096), -1.071, 0.177, 0.066, 0.115, 0.106);
  }
  oval(head, '#ccdad7', 0, 0, 0, 0.929, 0.812, 0.633);
  for (let s of [-1, 1]) {
    oval(head, '#697c97', s * 0.587, 0.4, 0.019, 0.212, 0.554, 0.123).rotation.z = -s * 0.624;
    oval(head, ivory, s * 0.54, 0.423, 0.127, 0.144, 0.483, 0.106).rotation.z = -s * 0.651;
    oval(head, ivory, s * 0.364, 0.04, 0.336, 0.507, 0.547, 0.313);
    oval(head, blue, s * 0.358, 0.02, 0.568, 0.324, 0.343, 0.124);
    oval(head, '#ffaf35', s * 0.358, 0.019, 0.622, 0.264, 0.291, 0.129);
    eyes.push(eye(head, s * 0.341, 0.044, 0.723, 0.181, '#632d21'));
    oval(head, '#f8ada0', s * 0.512, -0.295, 0.54, 0.106, 0.039, 0.044);
    oval(head, '#eddfb9', s * 0.268, 0.311, 0.634, 0.32, 0.071, 0.061).rotation.z = s * 0.311;
  }
  diamond(head, '#f79826', 0, -0.135, 0.638, 0.127, 0.183, 0.187);
  diamond(head, gold, 0, 0.58, 0.452, 0.089, 0.125, 0.043);
  const clasp = fragment(group, -0.497, 0.543, 0.154);
  return {
    group,
    head,
    eyes,
    animate: (t) => {
      wings.forEach((o, j) => (o.rotation.z = (j ? 1 : -1) * (0.28 + 0.426 * Math.sin(t * 1.58))));
      clasp.rotation.y = 0.159 * Math.sin(t);
    },
  };
}
export function spirits(canvas) {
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
  const models = [0, 1, 2].map((n) => [fox, bear, owl][n]());
  models.forEach((m) => world.add(m.group));
  const sky = new T.HemisphereLight('#fffde5', '#bbd6ff', 1.96);
  const sun = new T.DirectionalLight('#ffe8b7', 2.15);
  sun.position.set(-3, 6, 4);
  const rim = new T.DirectionalLight('#7cffff', 3.15);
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
      model.animate(t);
      model.head.rotation.z = 0.049 * Math.sin(t * 0.63 + a.type * 1.6);
      model.head.rotation.y = 0.083 * Math.sin(t * 0.47);
    }
    if (renderer && !renderer.getContext().isContextLost()) renderer.render(world, camera);
    else software(world, camera, ctx, W, H, actors);
  }
  return { draw, size };
}
