// The village is a fixed view. Draw its 3D surfaces, atmospheric perspective
// and light passes once per resize, leaving the GPU free for the characters.
import * as THREE from '../vendor/three.js';

const TAU = Math.PI * 2;
export function randomStream(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

export function paintVillage(canvas, width, height, dpr) {
  const rand = randomStream(39081);
  const W = 1600,
    H = 960,
    c = canvas.getContext('2d');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const scaleX = Math.max(canvas.width / W, (canvas.height / H) * 0.78);
  c.setTransform(scaleX, 0, 0, canvas.height / H, (canvas.width - W * scaleX) * 0.5, 0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  function grad(y, h, stops, x = 0, dx = 0) {
    const g = c.createLinearGradient(x, y, x + dx, y + h);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  }
  function poly(p, fill, border, weight = 1) {
    c.beginPath();
    for (const v of p) c.lineTo(v[0], v[1]);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (border) {
      c.strokeStyle = border;
      c.lineWidth = weight;
      c.stroke();
    }
  }
  function line(a, b, color, w) {
    poly([a, b], null, color, w);
  }
  function oval(x, y, rx, ry, col, ang = 0) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, rx, ry, ang, 0, TAU);
    c.fill();
  }
  function glow(x, y, r, col, vy = 1) {
    c.save();
    c.translate(x, y);
    c.scale(1, vy);
    let g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, col);
    g.addColorStop(
      0.24,
      col.slice(0, 7) +
        Math.floor(parseInt(col.slice(-2), 16) * 0.55)
          .toString(16)
          .padStart(2, '0'),
    );
    g.addColorStop(1, col.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
  }
  function star(x, y, r, col) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    c.fillStyle = col;
    c.fill(new Path2D('M0 -1.32 Q .11 -.11 .85 0 Q .11 .11 0 1.32 Q -.11 .11 -.85 0 Q -.11 -.11 0 -1.32'));
    c.restore();
  }
  // Blue hour, wisps of cloud and a luminous, slightly cratered moon.
  c.fillStyle = grad(0, 590, ['#100e36', '#1c2166', '#3e45ac', '#886aca', '#ee8dac']);
  c.fillRect(0, 0, W, H);
  glow(800, 270, 650, '#3173ee50', 0.75);
  for (let i = 0; i < 445; i++) {
    let x = rand() * W,
      y = rand() * 460,
      r = rand() ** 3 * 1.65 + 0.35;
    c.globalAlpha = rand() * 0.65 + 0.26;
    if (i % 13 === 0) {
      glow(x, y, 15, '#99c9ff60');
      star(x, y, 2 + r * 2, '#d7f6ff');
    } else oval(x, y, r, r, '#c6defe');
  }
  c.globalAlpha = 1;
  let mx = 294,
    my = 145,
    mr = 65;
  c.save();
  c.translate(mx, my);
  c.scale(Math.max(0.86, canvas.height / H / scaleX), 1);
  glow(0, 0, mr * 4, '#47aaff87');
  glow(0, 0, mr * 1.68, '#86eaffe4');
  oval(0, 0, mr, mr, grad(-mr, 2 * mr, ['#fffef1', '#d5faff', '#90dcff']));
  for (let [x, y, r] of [
    [-32, -16, 11],
    [-20, 1, 6],
    [-37, 9, 10],
    [34, 22, 18],
    [10, 33, 6],
    [24, 44, 10],
    [37, -29, 6],
    [20, -25, 4],
  ])
    oval(x, y, r, r, '#65b6ed35');
  c.restore();
  function cloud(x, y, s, alpha) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.globalAlpha = alpha;
    c.fillStyle = grad(-41, 62, ['#9fa9ff', '#514eaf', '#424290']);
    c.fill(
      new Path2D(
        'M-174 8 Q-154 -2 -92 -5 Q-66 -22 -39 -16 C-22 -48 32 -56 57 -13 Q97 -23 117 2 Q157 2 194 14 Q13 20 -174 8Z',
      ),
    );
    oval(56, 24, 51, 2, '#8785e0');
    oval(-87, 25, 30, 1.6, '#909ce5');
    c.restore();
  }
  cloud(95, 174, 1.02, 0.52);
  cloud(401, 215, 0.74, 0.66);
  cloud(1201, 262, 1, 0.47);
  cloud(1420, 139, 1.08, 0.32);
  cloud(622, 321, 1.1, 0.38);
  cloud(835, 373, 1.2, 0.33);
  function bat(x, y, s, rot) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, s);
    c.fillStyle = '#111338';
    c.fill(
      new Path2D(
        'M0 10 Q-4 3 -12 7 Q-13 -2 -23 2 Q-24 -6 -37 -11 Q-19 -16 -5 -4 L-4 -9 L-1 -6 L2 -6 L5 -10 L5 -4 Q22 -16 37 -11 Q24 -6 22 2 Q13 -2 12 7 Q5 3 0 10Z',
      ),
    );
    c.restore();
  }
  bat(241, 172, 0.55, -0.24);
  bat(300, 144, 0.36, 0.25);
  bat(1281, 173, 0.88, 0.25);
  bat(1350, 140, 0.51, -0.24);
  bat(1241, 115, 0.42, -0.45);
  // Distant Alps in tiers.
  for (let j = 0; j < 3; j++) {
    const pts = [[0, 590]];
    let base = 312 + j * 67;
    for (let i = 0; i < 52; i++) {
      let x = i * 32;
      let y = base + Math.cos(i * 0.49 + j * 5) * 37 + rand() * 43 + Math.sin(i * 0.22) * 40;
      pts.push([x, y]);
    }
    pts.push([W, 640]);
    poly(
      pts,
      grad(
        280,
        325,
        [
          ['#4d4dae', '#b58ddc'],
          ['#33378a', '#826ccc'],
          ['#242865', '#6b69b4'],
        ][j],
      ),
    );
    if (j === 0)
      for (let i = 2; i < 51; i++) {
        let [x, y] = pts[i],
          a = pts[i - 1],
          b = pts[i + 1];
        if (y < a[1] && y < b[1])
          poly(
            [a, [x, y], b, [x + 10, y + 11], [x + 2, y + 7], [x - 8, y + 18], [x - 12, y + 13]],
            '#f6cdec60',
          );
      }
  }
  function pine(x, y, h, fill, light) {
    let w = h * (0.12 + rand() * 0.08);
    c.fillStyle = fill;
    c.fillRect(x - w * 0.1, y - h * 0.4, w * 0.2, h * 0.4);
    for (let i = 0; i < 4; i++) {
      let t = y - h + i * h * 0.163,
        b = t + h * (0.38 + i * 0.024),
        r = w * (0.46 + i * 0.19);
      poly(
        [
          [x, t],
          [x + r * 0.7, b - h * 0.11],
          [x + r, b],
          [x + r * 0.25, b - h * 0.024],
          [x + r * 0.43, b + h * 0.012],
          [x - r, b],
          [x - r * 0.76, b - h * 0.097],
        ],
        fill,
      );
      if (light)
        poly(
          [
            [x, t],
            [x + r * 0.7, b - h * 0.11],
            [x + r, b],
            [x + r * 0.33, b - h * 0.063],
            [x + r * 0.42, b - h * 0.033],
            [x, b - h * 0.076],
          ],
          light,
        );
    }
  }
  for (let i = 0; i < 120; i++) {
    let x = rand() * 1600;
    pine(x, 555, 35 + rand() * 92 + Math.abs(800 - x) * 0.2, '#33387b88');
  }
  const camera = new THREE.PerspectiveCamera(54, 5 / 3, 0.1, 180);
  camera.position.y = 2.24;
  camera.updateMatrixWorld();
  const v = new THREE.Vector3();
  // Positive depth points into the street. The horizon sits just below center.
  function P(x, y, d) {
    v.set(x, y, -d).project(camera);
    return [(1 + v.x) * 800, 543 - v.y * 480];
  }
  const F = 480 / Math.tan((27 * Math.PI) / 180);
  function local(x, d, fn) {
    let [u, b] = P(x, 0, d),
      k = F / d;
    c.save();
    c.translate(u, b);
    c.scale(k, -k);
    fn(k);
    c.restore();
  }
  // Cobbles staggered in courses, with chipped corners, light rims and mortar.
  c.fillStyle = grad(536, 434, ['#6663af', '#3b3e80', '#21244e', '#111631']);
  c.fillRect(0, 539, W, H);
  const ground = (x, d) => P(x, 0, d);
  for (let row = 0, d = 54; d > 4.5; row++) {
    const D = d;
    d -= 0.29 + rand() * 0.15;
    for (let x = -5 - rand() * 0.52; x < 5; ) {
      const step = 0.48 + rand() * 0.44,
        r = x + step - 0.022;
      let t = 0.052 * rand(),
        s = 0.045 + rand() * 0.04,
        a = 0.03 + rand() * 0.025;
      const pts = [
        [x + s, D - t],
        [r - a, D - t],
        [r, D - t - a],
        [r, d + s],
        [r - s, d + 0.018],
        [x + s, d + 0.018],
        [x, d + s],
        [x, D - a - t],
      ].map((z) => ground(...z));
      const l = rand(),
        far = Math.min((D - 5) / 18, 1);
      const coef = Math.max(0, 1 - Math.abs(x) / 5);
      const lit = Math.round(16 + 6 * coef + 10 * l + 14 * far + 6 * Math.cos(d * 0.8) * coef);
      poly(pts, 'hsl(' + (231 + rand() * 16) + ' 36% ' + lit + '%)');
      poly(pts.slice(0, 3), null, '#b7d5ff3a', Math.max(0.4, 8 / D));
      x += step;
    }
  }
  glow(800, 584, 600, '#7aa6fa64', 0.3);
  for (let side of [-1, 1]) {
    poly(
      [P(side * 3.82, 0.1, 60), P(side * 3.82, 0.1, 4), P(side * 12, 0.1, 4), P(side * 12, 0.1, 60)],
      '#272952',
    );
    for (let i = 40; i > 4; i -= 0.78) {
      const a = i - 0.76;
      const p = [
        P(side * 3.8, 0.14, i),
        P(side * 4.18, 0.14, i),
        P(side * 4.18, 0.14, a),
        P(side * 3.8, 0.14, a),
      ];
      poly([p[0], p[3], P(side * 3.8, 0, a), P(side * 3.8, 0, i)], '#25204a');
      poly(p, rand() > 0.5 ? '#5c5787' : '#4d4d7f', '#191739', 0.9);
      line(p[0], p[3], '#a0a9eb96', Math.max(0.5, 9 / i));
    }
  }
  // Each facade uses a local, meter-sized drawing surface. Receding walls and
  // roof planes connect the front to the back in perspective.
  function rect(x, y, w, h, fill) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  function win(x, y, w, h, on, shutters = false) {
    c.save();
    c.translate(x, y);
    rect(-w * 0.62, -0.09, w * 1.24, h + 0.18, '#151430');
    rect(-w * 0.55, -0.047, w * 1.1, h + 0.094, '#543556');
    rect(
      -w * 0.5,
      0,
      w,
      h,
      on ? grad(0, h, ['#ff8b38', '#ffc35b', '#ffe39b']) : grad(0, h, ['#404381', '#131d45']),
    );
    if (on) glow(0, h * 0.48, h * 1.05, '#ff87377d');
    for (let i = 0; i < 2; i++)
      line([-w * 0.5, i ? h * 0.74 : h * 0.42], [w * 0.5, i ? h * 0.74 : h * 0.42], '#502343', 0.042);
    line([-0.015, 0], [-0.015, h], '#412140', 0.053);
    rect(-w * 0.7, -0.105, w * 1.4, 0.09, '#20162e');
    line([-w * 0.67, -0.022], [w * 0.67, -0.022], '#ab6966', 0.018);
    if (shutters)
      for (let s of [-1, 1]) {
        rect(s * w * 0.87 - 0.155, -0.028, 0.31, h + 0.045, '#2d284e');
        for (let j = 0; j < 6; j++) rect(s * w * 0.87 - 0.134, (j * h) / 6, 0.27, 0.04, '#504170');
      }
    c.restore();
  }
  // A set of gable-fronted houses. Bays, rails, braces and windows share
  // a frame, so the load-bearing members pass beside the openings.
  function home(side, d, inner, w, h, roof, shade, tiles, style) {
    const u = w / 2,
      a = side * inner,
      m = a + side * u,
      dep = d + 5.23;
    const floor = Math.max(2.57, h * 0.52),
      peak = h + roof;
    const dark = '#1c1734',
      timber = style % 2 ? '#392039' : '#291d37';
    const sill = floor + 0.61,
      lightH = Math.min(1.09, h - sill - 0.36);
    // Receding wall on the street side. Windows rest on a common sill.
    poly(
      [P(a, 0, d), P(a, h, d), P(a, h, dep), P(a, 0, dep)],
      grad(P(a, h, d)[1], (h * F) / d, ['#292348', '#675474', '#281f49']),
    );
    for (let i = 0; i < 4; i++) {
      const lo = d + (i * (dep - d)) / 4,
        hi = lo + (dep - d) / 4;
      const mid = (lo + hi) * 0.5;
      line(P(a, 0, lo), P(a, h, lo), dark, (0.1 * F) / lo);
      for (const upper of [false, true]) {
        const y = upper ? sill : 0.86,
          hh = upper ? lightH : 1.04;
        const L = mid - 0.335,
          R = mid + 0.335;
        const corners = [P(a, y, L), P(a, y + hh, L), P(a, y + hh, R), P(a, y, R)];
        const on = (i + style + Number(upper)) % 3 !== 0;
        poly(
          corners,
          on ? grad(corners[1][1], (hh * F) / mid, ['#ffdb93', '#f88845']) : '#342b5a',
          dark,
          (0.07 * F) / mid,
        );
        if (on) {
          const q = P(a, y + hh * 0.52, mid);
          glow(q[0], q[1], (0.76 * F) / mid, '#ff813b70');
        }
        line(P(a, y, mid), P(a, y + hh, mid), dark, (0.037 * F) / mid);
        for (const level of [0.34, 0.68]) {
          const row = y + level * hh;
          line(P(a, row, L), P(a, row, R), dark, (0.036 * F) / mid);
        }
        if (upper)
          line(P(a, floor + 0.09, lo + 0.09), P(a, sill - 0.09, hi - 0.11), timber, (0.076 * F) / mid);
      }
    }
    for (const [y, t] of [
      [0.25, 0.17],
      [floor, 0.21],
      [sill - 0.08, 0.093],
      [h - 0.085, 0.18],
    ])
      line(P(a, y, d), P(a, y, dep), dark, (t * F) / d);
    // The projected rows of clay tiles meet the gable's slope exactly.
    // The fascia extends a little beyond both sides of the plaster.
    const extra = 0.155,
      ridge = peak + 0.115,
      eave = h + 0.115 - (extra * roof) / u;
    function R(t, z) {
      return P(m - side * (u + extra) * (1 - t), eave + (ridge - eave) * t, z);
    }
    if (d > 12 && style % 3 !== 1) {
      local(m + side * 0.54, dep - 1.6, () => {
        rect(-0.21, h + 0.37, 0.42, roof + 0.35, '#38243d');
        rect(-0.26, peak + 0.55, 0.52, 0.133, dark);
        rect(-0.26, peak + 0.67, 0.52, 0.038, '#987590');
      });
    }
    poly(
      [R(0, d), R(1, d), R(1, dep), R(0, dep)],
      grad(R(1, d)[1], R(0, dep)[1] - R(1, d)[1], [tiles, '#312548', '#1f193a']),
    );
    const courses = Math.round(roof / 0.25);
    for (let j = 0; j < courses; j++) {
      const t = j / courses;
      line(R(t, d), R(t, dep), '#0c133f73', (0.036 * F) / d);
      line(R(t + 0.012, d), R(t + 0.012, dep), '#daafdc51', (0.021 * F) / d);
      for (let z = d + (j % 2) * 0.185; z < dep - 0.1; z += 0.37)
        line(R(t, z), R(t + 1 / courses, z), '#160d353d', (0.02 * F) / d);
    }
    line(R(0, d), R(0, dep), dark, (0.153 * F) / d);
    line(R(0.019, d), R(0.019, dep), '#8872a2', (0.025 * F) / d);
    line(R(1, d), R(1, dep), '#1e1636', (0.084 * F) / d);
    line(R(1, d), R(1, dep), '#b2abe5', (0.032 * F) / d);
    local(m, d, () => {
      poly(
        [
          [-u, 0],
          [u, 0],
          [u, h + 0.115],
          [0, ridge],
          [-u, h + 0.115],
        ],
        grad(0, peak, ['#30224c', shade, shade, '#897699']),
      );
      // Raised storey bands, with a shadow under the overhanging beam.
      function band(y, half) {
        rect(-half - 0.055, y - 0.155, 2 * half + 0.11, 0.266, dark);
        rect(-half - 0.043, y - 0.055, 2 * half + 0.086, 0.126, timber);
        rect(-half - 0.066, y + 0.077, 2 * half + 0.132, 0.028, '#af7784');
        for (let i = -3; i <= 3; i++) {
          const x = i * half * 0.313;
          rect(x - 0.065, y - 0.184, 0.13, 0.117, '#51304a');
          rect(x - 0.05, y - 0.118, 0.1, 0.036, '#cb8e75');
        }
      }
      rect(-u, 0.18, w, 0.14, timber);
      for (const s of [-1, 1]) {
        const post = s * u * 0.975;
        rect(post - 0.069, 0.235, 0.138, h - 0.19, timber);
        // Door and ground-floor jambs. Keep the wide lower beams away
        // from the arch and the divided lights.
        for (const f of [0.34, 0.825]) rect(s * u * f - 0.053, 0.3, 0.106, floor - 0.31, timber);
        line([s * 0.35 * u, 0.27], [s * 0.824 * u, 0.745], timber, 0.076);
        win(s * u * 0.58, 0.878, 0.33 * u, 1.035, (style + s) % 5 !== 0);
      }
      band(floor, u);
      const paired = style % 3 === 1;
      const bayWidth = paired ? 0.692 * u : 0.472 * u;
      const bays = paired ? 2 : 3;
      const bound = (bays * bayWidth) / 2;
      for (let i = 0; i <= bays; i++) {
        const x = i * bayWidth - bound;
        rect(x - 0.05, floor + 0.06, 0.1, h - floor - 0.08, timber);
        if (i === bays) continue;
        // The small fields beneath the first-floor windows vary from
        // simple posts to paired diagonal braces.
        if (style % 2 && (paired || i !== 1)) {
          line([x + 0.065, floor + 0.1], [x + bayWidth - 0.065, sill - 0.098], timber, 0.067);
          line([x + bayWidth - 0.065, floor + 0.1], [x + 0.065, sill - 0.098], timber, 0.067);
        } else rect(x + bayWidth / 2 - 0.039, floor + 0.07, 0.078, sill - floor - 0.13, timber);
      }
      for (const s of [-1, 1]) {
        // Knee braces connect to the corner posts in the solid outer bays.
        line([s * bound, floor + 0.1], [s * 0.974 * u, h - 0.39], timber, 0.102);
        line([s * 0.974 * u, h - 0.39], [s * bound, h - 0.048], timber, 0.082);
      }
      for (const y of [sill - 0.099, sill + lightH + 0.067]) rect(-u, y - 0.045, w, 0.09, timber);
      for (let i = 0; i < bays; i++) {
        const x = (i + 0.5) * bayWidth - bound;
        win(x, sill, (paired ? 0.354 : 0.284) * u, lightH, (i + style) % 3 !== 0);
      }
      band(h, u + 0.033);
      // A low attic with framed windows, then a smaller loft. Every
      // vertical ends on a plate, tie beam or the sloping roof.
      const tie = h + 0.471 * roof,
        collar = h + 0.761 * roof;
      for (const [y, half] of [
        [tie, 0.53 * u],
        [collar, 0.24 * u],
      ]) {
        rect(-half, y - 0.051, 2 * half, 0.102, timber);
        rect(-half, y + 0.042, 2 * half, 0.017, '#ac7884');
      }
      const twins = style % 3 !== 0;
      const jamb = (twins ? 0.404 : 0.255) * u;
      for (const s of [-1, 1]) {
        rect(s * jamb - 0.046, h + 0.088, 0.092, tie - h - 0.073, timber);
        const meet = twins ? 0.69 : 0.64;
        line([s * jamb, h + 0.1], [s * meet * u, h + (1 - meet) * roof], timber, 0.092);
        rect(s * 0.193 * u - 0.038, tie, 0.076, collar - tie, timber);
        if (twins) win(s * jamb * 0.5, h + 0.22, jamb * 0.614, 0.471 * roof - 0.373, style % 4 !== 1);
      }
      if (twins) rect(-0.048, h + 0.08, 0.096, tie - h - 0.04, timber);
      else win(0, h + 0.222, 0.31 * u, 0.471 * roof - 0.373, true);
      if (roof > 2.56) {
        win(0, tie + 0.137, 0.179 * u, collar - tie - 0.276, style % 3 === 0);
      } else rect(-0.04, tie, 0.08, collar - tie, timber);
      rect(-0.04, collar, 0.08, peak - collar, timber);
      rect(-0.6, 0.1, 1.2, 2.1, dark);
      oval(0, 2, 0.6, 0.49, dark);
      oval(0, 1.99, 0.48, 0.35, '#f1954b');
      rect(-0.48, 0.1, 0.96, 1.92, '#482541');
      for (let i = 0; i < 6; i++) rect(-0.44 + 0.153 * i, 0.1, 0.018, 1.92, dark);
      rect(-0.54, 1.92, 1.08, 0.1, dark);
      oval(0.3, 0.97, 0.059, 0.059, '#fcaf4d');
      rect(-0.74, 0.06, 1.48, 0.16, '#30243e');
      // Dark projecting verges with a restrained rim of moonlight.
      for (const s of [-1, 1]) {
        const edge = [s * (u + extra), eave],
          tip = [0, ridge];
        line(edge, tip, '#16132e', 0.202);
        line(edge, tip, '#543451', 0.113);
        line([edge[0], eave + 0.08], [0, ridge + 0.08], s === side ? '#756392' : '#beb1de', 0.038);
      }
      if (style % 3 === 0) {
        for (let i = 0; i < 9; i++) {
          let x = -u + 0.24 + (i * (w - 0.48)) / 9,
            n = (w - 0.48) / 9;
          let col = i % 2 ? '#d38369' : '#95374e';
          poly(
            [
              [x, floor - 0.08],
              [x + n, floor - 0.08],
              [x + n + 0.085, floor - 0.6],
              [x - 0.03, floor - 0.6],
            ],
            col,
          );
          oval(x + n * 0.52, floor - 0.6, n * 0.55, 0.107, col);
        }
      }
      // Cool night haze increases with depth.
      if (d > 10) {
        c.globalAlpha = Math.min(0.8, (d - 10) * 0.024);
        poly(
          [
            [-u - 0.13, 0.1],
            [u + 0.13, 0.1],
            [u + 0.13, h],
            [0, peak + 0.22],
            [-u - 0.13, h],
          ],
          '#484b9e',
        );
        c.globalAlpha = 1;
      }
    });
  }
  // Clock tower overlooking the square.
  function tower(x, d, h, r) {
    local(x, d, () => {
      rect(-r, 0, r * 2, h, '#353779');
      rect(0.44 * r, 0, r * 0.56, h, '#232862');
      for (let y of [h - 4, h - 0.25, h - 3.63]) rect(-r - 0.19, y, r * 2 + 0.38, 0.25, '#232558');
      for (let s of [-1, 1]) win(0.69 * s, h - 6.64, 0.52, 1.7, true);
      if (x > 0) {
        let y = h - 1.96;
        oval(0, y, 1.36, 1.36, '#16194c');
        oval(0, y, 1.19, 1.19, '#ffce87');
        glow(0, y, 2.24, '#ffab5c77');
        for (let j = 0; j < 12; j++) {
          let a = (j * TAU) / 12;
          oval(Math.cos(a), y + Math.sin(a), 0.067, 0.067, '#674060');
        }
        line([0, y], [0.16, y + 0.83], '#391d4a', 0.106);
        line([0, y], [-0.58, y + 0.2], '#391d4a', 0.134);
      } else {
        for (let side of [-1, 1]) {
          win(0.53 * side, h - 2.95, 0.49, 1.89, true);
          oval(0.53 * side, h - 1.05, 0.24, 0.31, '#ffb56a');
        }
      }
      poly(
        [
          [-r - 0.57, h],
          [0, h + 6.6],
          [r + 0.57, h],
        ],
        '#28235f',
      );
      poly(
        [
          [-r - 0.57, h],
          [0, h + 6.6],
          [-0.16, h],
        ],
        '#494888',
      );
      rect(-r - 0.5, h - 0.16, 2 * r + 1, 0.21, '#191a4f');
      line([0, h + 6.5], [0, h + 7.18], '#1a1944', 0.124);
      oval(0, h + 6.81, 0.22, 0.22, '#ecc582');
    });
  }
  tower(-5.77, 42, 10.15, 1.43);
  tower(6.96, 41, 11.52, 1.78);
  for (let j = 6; j >= 0; j--)
    for (let s of [-1, 1]) {
      let z = 10.36 + j * 5.18 + (s === 1 ? -0.08 : 0.11);
      let h = [4.61, 5.08, 4.75, 5.42, 4.96, 5.78, 5.24][j] + (s === 1 ? 0.24 : 0);
      if (j === 1 || j === 3 || j === 0) {
        let l = P(5.2 * s, z > 15 ? 0 : 0.1, z + 4.82);
        pine(l[0], l[1], (F / (z + 4.82)) * (j === 1 ? 9.27 : 7.45), '#141943', '#25295b');
      }
      home(
        s,
        z,
        [5.31, 5.12, 5.37, 5.02, 4.72, 4.52, 4.47][j],
        j ? 4.34 : 4.4,
        h,
        [2.7, 2.94, 2.58, 2.95, 2.5, 2.78, 2.56][j],
        ['#997690', '#b28a8e', '#917ca0'][j % 3],
        (j + (s === 1)) % 2 ? '#884464' : '#655085',
        j + (s === 1 ? 3 : 2),
      );
    }
  for (let i = 0; i < 10; i++) {
    let x = 600 + rand() * 415;
    pine(x, 600 - rand() * 12, 42 + rand() * 85, '#343778', '#424687');
  }
  glow(800, 527, 430, '#938bff8a', 0.47);
  function lamp(side, z, x) {
    let [u, v] = P(side * x, 3.11, z),
      k = F / z;
    glow(u, P(0, 0, z)[1], k * 1.96, '#ff824c94', 0.221);
    oval(u, P(0, 0, z)[1], k * 0.43, k * 0.07, '#160d2bbc');
    local(side * x, z, () => {
      const iron = '#131227';
      rect(-0.066, 0.15, 0.132, 2.69, iron);
      rect(-0.043, 0.55, 0.013, 2.1, '#4e4b7f');
      rect(0.057, 0.54, 0.008, 2.07, '#b87250');
      for (let [y, w, h] of [
        [0.06, 0.22, 0.12],
        [0.18, 0.168, 0.32],
        [0.49, 0.136, 0.096],
        [0.6, 0.097, 0.083],
        [2.5, 0.117, 0.086],
        [2.62, 0.166, 0.14],
        [2.745, 0.244, 0.064],
        [3.41, 0.335, 0.06],
      ]) {
        rect(-w, y, w * 2, h, iron);
        rect(-w, y + h - 0.018, w * 2, 0.018, '#65415a');
      }
      poly(
        [
          [-0.177, 2.8],
          [0.177, 2.8],
          [0.274, 3.4],
          [-0.274, 3.4],
        ],
        grad(2.8, 0.6, ['#ffae46', '#fffbc1', '#ffd173']),
        iron,
        0.047,
      );
      for (let s of [-1, 1]) line([s * 0.07, 2.8], [s * 0.115, 3.43], '#623131', 0.024);
      poly(
        [
          [-0.38, 3.46],
          [0, 3.71],
          [0.38, 3.46],
        ],
        iron,
      );
      poly(
        [
          [-0.382, 3.46],
          [0, 3.71],
          [-0.081, 3.46],
        ],
        '#474176',
      );
      oval(0, 3.72, 0.056, 0.084, iron);
    });
    glow(u, v, k * 1.49, '#ff8032bb');
    glow(u, v, k * 0.53, '#ffbb47ba');
    glow(u, v, k * 0.29, '#fff5b4ef');
  }
  function bushes(x, y, r) {
    for (let j = 0; j < 45; j++) {
      let t = rand() * TAU,
        d = rand(),
        a = x + Math.sin(t) * r * d,
        b = y + Math.cos(t) * r * d * 0.49;
      let l = r * (0.089 + rand() * 0.116);
      oval(
        a,
        b,
        l,
        l * 0.81,
        b < y - r * 0.19
          ? ['#235276', '#243f63', '#386087'][j % 3]
          : ['#132444', '#121c3d', '#232555'][j % 3],
      );
      if (j % 4 === 0) oval(a, b - l * 0.71, l * 0.6, l * 0.15, '#4869919d', -0.4);
    }
  }
  for (let s of [-1, 1]) {
    for (let [z, x] of [
      [25, 3.94],
      [16.2, 4.11],
      [10.61, 4.01],
      [5.98, 3.68],
    ]) {
      let [u, v] = P(s * (x + 0.72), 0.4, z + 0.44);
      bushes(u, v, (F / z) * 0.83);
      lamp(s, z, x);
      bushes(u + ((s * F) / z) * 0.77, v + (F / z) * 0.27, (F / z) * 0.91);
    }
    // Festoon lights sweeping in from the eaves.
    let prev = null;
    for (let i = 0; i <= 38; i++) {
      let f = i / 38,
        x = s === 1 ? W - f * 480 : f * 480,
        y = 203 + 99 * f + 74 * Math.sin(f * Math.PI);
      if (prev) line(prev, [x, y], '#15102e', 2.45 - f);
      prev = [x, y];
      if (i % 4 === 1) {
        let size = 7.8 - 4.1 * f;
        rect(x - 2.6, y - 1, 5, 10, '#191638');
        oval(x, y + 11, size * 0.77, size, '#ffe38a');
        glow(x, y + 11, size * 4.3, '#ff892c9b');
        oval(x, y + 10, size * 0.49, size * 0.79, '#fff4bd');
      }
    }
    for (let j = 0; j < 5; j++)
      bushes((s === 1 ? W : 0) - s * rand() * 93, 930 + rand() * 77, 128 + rand() * 56);
    for (let j = 0; j < 66; j++) {
      let x = (s === 1 ? W : 0) - s * rand() * 177,
        y = 932 + rand() * 113;
      let l = rand() * 101;
      poly(
        [
          [x - 8, y],
          [x + (rand() - 0.5) * 68, y - l],
          [x + 7, y],
        ],
        j % 3 ? '#131a3c' : '#15274b',
      );
      if (j % 3 === 0)
        for (let a = 0; a < 6; a++)
          oval(
            x + Math.cos(a * 1.047) * 7,
            y - l * 0.8 + Math.sin(a * 1.047) * 6,
            6,
            3,
            j % 2 ? '#7e59ba' : '#b66592',
            a * 1.047,
          );
    }
  }
  // Moonlit mist and a gentle vignette.
  glow(800, 568, 507, '#6088f451', 0.42);
  let dark = c.createRadialGradient(800, 440, 291, 800, 451, 988);
  dark.addColorStop(0, '#09092700');
  dark.addColorStop(0.77, '#06072422');
  dark.addColorStop(1, '#04062297');
  c.fillStyle = dark;
  c.fillRect(0, 0, W, H);
  c.fillStyle = grad(720, 240, ['#0d0e2a00', '#0a0a2663', '#08091bcc']);
  c.fillRect(0, 720, W, 240);
}
