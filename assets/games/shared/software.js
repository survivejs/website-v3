// WebGL fallback for the opaque Three.js meshes. Project animated vertices into
// a cropped viewport and depth-test them together, including the face details.
import * as T from '../vendor/three.js';

export function makeSoftwareRenderer() {
  const tile = document.createElement('canvas');
  const paint = tile.getContext('2d');
  const view = new T.Matrix4(),
    clip = new T.Matrix4(),
    normal = new T.Matrix3();
  const ambient = new T.Color(),
    up = new T.Color(),
    temp = new T.Color();
  const keys = [],
    lookup = new Uint8Array(4097);
  for (let i = 0; i <= 4096; i++) {
    const f = i / 4096;
    lookup[i] = Math.round(255 * (f <= 0.0031308 ? 12.92 * f : 1.055 * f ** (1 / 2.4) - 0.055));
  }
  const srgb = (x) => lookup[Math.max(0, Math.min(4096, (4096 * x + 0.5) | 0))];
  let image, pixels, depth, width, height, stride, sx, sy, cx, cy;
  let points = new Float32Array(0);

  function lightScene(world) {
    ambient.setRGB(0, 0, 0);
    up.setRGB(0, 0, 0);
    let count = 0;
    for (const light of world.children) {
      if (!light.visible) continue;
      const weight = light.intensity / Math.PI;
      if (light.isHemisphereLight) {
        ambient.add(
          temp
            .copy(light.color)
            .add(light.groundColor)
            .multiplyScalar(weight * 0.5),
        );
        up.add(
          temp
            .copy(light.color)
            .sub(light.groundColor)
            .multiplyScalar(weight * 0.5),
        );
      } else if (light.isDirectionalLight) {
        const key = (keys[count] ||= { dir: new T.Vector3(), color: new T.Color() });
        key.dir.copy(light.position).sub(light.target.position).normalize();
        key.color.copy(light.color).multiplyScalar(weight);
        count++;
      }
    }
    keys.length = count;
  }

  // Six components per vertex: pixel x, y, reciprocal depth, display RGB.
  function project(mesh) {
    const { geometry: g, material: m } = mesh;
    const pos = g.attributes.position.array;
    if (points.length < pos.length * 2) points = new Float32Array(pos.length * 2);
    const v = points,
      p = clip.multiplyMatrices(view, mesh.matrixWorld).elements;
    const col = m.vertexColors && g.attributes.color?.array,
      rgb = m.color;
    const nr = m.isMeshStandardMaterial && g.attributes.normal?.array;
    const n = nr && normal.getNormalMatrix(mesh.matrixWorld).elements;
    const red = srgb(rgb.r),
      green = srgb(rgb.g),
      blue = srgb(rgb.b);
    for (let j = 0; j < pos.length; j += 3) {
      const i = j * 2,
        x = pos[j],
        y = pos[j + 1],
        z = pos[j + 2];
      const q = 1 / (p[3] * x + p[7] * y + p[11] * z + p[15]);
      v[i] = cx + sx * q * (p[0] * x + p[4] * y + p[8] * z + p[12]);
      v[i + 1] = cy - sy * q * (p[1] * x + p[5] * y + p[9] * z + p[13]);
      v[i + 2] = q;
      if (nr) {
        const a = nr[j],
          b = nr[j + 1],
          c = nr[j + 2];
        const nx = n[0] * a + n[3] * b + n[6] * c,
          ny = n[1] * a + n[4] * b + n[7] * c,
          nz = n[2] * a + n[5] * b + n[8] * c;
        const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz || 1),
          h = ny * inv;
        let r = ambient.r + h * up.r,
          g = ambient.g + h * up.g,
          bLight = ambient.b + h * up.b;
        for (let k = 0; k < keys.length; k++) {
          const { dir, color } = keys[k];
          const light = Math.max(0, (nx * dir.x + ny * dir.y + nz * dir.z) * inv);
          r += light * color.r;
          g += light * color.g;
          bLight += light * color.b;
        }
        v[i + 3] = srgb(rgb.r * r + m.emissive.r * m.emissiveIntensity);
        v[i + 4] = srgb(rgb.g * g + m.emissive.g * m.emissiveIntensity);
        v[i + 5] = srgb(rgb.b * bLight + m.emissive.b * m.emissiveIntensity);
      } else if (col) {
        v[i + 3] = srgb(rgb.r * col[j]);
        v[i + 4] = srgb(rgb.g * col[j + 1]);
        v[i + 5] = srgb(rgb.b * col[j + 2]);
      } else {
        v[i + 3] = red;
        v[i + 4] = green;
        v[i + 5] = blue;
      }
    }
  }

  // Linear edge functions in screen space. A small edge tolerance covers
  // shared vertices of the separate faces without admitting visible halos.
  function raster(mesh) {
    if (!mesh.isMesh || !mesh.material.visible) return;
    project(mesh);
    const g = mesh.geometry,
      side = mesh.material.side,
      v = points;
    const idx = g.index?.array,
      count = idx ? idx.length : g.attributes.position.count;
    for (let i = 0; i < count; i += 3) {
      const a = (idx ? idx[i] : i) * 6,
        b = idx ? idx[i + 1] * 6 : a + 6,
        c = idx ? idx[i + 2] * 6 : a + 12;
      const x0 = v[a],
        y0 = v[a + 1],
        x1 = v[b],
        y1 = v[b + 1],
        x2 = v[c],
        y2 = v[c + 1];
      const dx1 = x1 - x0,
        dy1 = y1 - y0,
        dx2 = x2 - x0,
        dy2 = y2 - y0;
      const area = dx1 * dy2 - dx2 * dy1;
      // The models are opaque closed surfaces, so even the fabric can cull
      // interior triangles. The downward screen y axis reverses front winding.
      if (side === T.BackSide ? area < 1e-7 : area > -1e-7) continue;
      const left = Math.max(0, Math.ceil(Math.min(x0, x1, x2))),
        right = Math.min(width - 1, Math.floor(Math.max(x0, x1, x2)));
      const top = Math.max(0, Math.ceil(Math.min(y0, y1, y2))),
        bottom = Math.min(height - 1, Math.floor(Math.max(y0, y1, y2)));
      if (left > right || top > bottom) continue;
      const uStep = dy2 / area,
        vStep = -dy1 / area;
      const q0 = v[a + 2],
        q1 = v[b + 2] - q0,
        q2 = v[c + 2] - q0;
      for (let y = top; y <= bottom; y++) {
        let u = ((left - x0) * dy2 - (y - y0) * dx2) / area;
        let w = ((y - y0) * dx1 - (left - x0) * dy1) / area;
        let k = y * stride + left;
        for (let x = left; x <= right; x++, k++, u += uStep, w += vStep) {
          const t = 1 - u - w;
          if (t < -1e-5 || u < -1e-5 || w < -1e-5) continue;
          const q = q0 + u * q1 + w * q2;
          if (q <= depth[k]) continue;
          depth[k] = q;
          const p = k * 4;
          pixels[p] = t * v[a + 3] + u * v[b + 3] + w * v[c + 3];
          pixels[p + 1] = t * v[a + 4] + u * v[b + 4] + w * v[c + 4];
          pixels[p + 2] = t * v[a + 5] + u * v[b + 5] + w * v[c + 5];
          pixels[p + 3] = 255;
        }
      }
    }
  }

  return function render(world, camera, ctx, W, H, actors) {
    if (!actors.length) return;
    let left = W,
      top = H,
      right = 0,
      bottom = 0;
    for (const { px, py, r } of actors) {
      left = Math.min(left, px - 2 * r);
      top = Math.min(top, py - 2.27 * r);
      right = Math.max(right, px + 2 * r);
      bottom = Math.max(bottom, py + 1.53 * r);
    }
    left = Math.max(0, Math.floor(left) - 2);
    top = Math.max(0, Math.floor(top) - 2);
    const w = Math.min(W, Math.ceil(right) + 2) - left,
      h = Math.min(H, Math.ceil(bottom) + 2) - top;
    if (w <= 0 || h <= 0) return;
    // Supersample normal play and bound the work as characters approach.
    const scale = Math.min(2, Math.sqrt(675000 / (w * h)));
    width = Math.ceil(w * scale);
    height = Math.ceil(h * scale);
    if (!image || width > tile.width || height > tile.height) {
      tile.width = Math.max(tile.width, Math.ceil(width / 128) * 128);
      tile.height = Math.max(tile.height, Math.ceil(height / 128) * 128);
      image = paint.createImageData(tile.width, tile.height);
      pixels = image.data;
      depth = new Float32Array(tile.width * tile.height);
    }
    const sw = width / w,
      sh = height / h;
    sx = W * sw * 0.5;
    sy = H * sh * 0.5;
    cx = sx - left * sw - 0.5;
    cy = sy - top * sh - 0.5;
    stride = tile.width;
    pixels.fill(0, 0, stride * height * 4);
    depth.fill(0, 0, stride * height);
    world.updateMatrixWorld();
    camera.updateMatrixWorld();
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    lightScene(world);
    world.traverseVisible(raster);
    paint.putImageData(image, 0, 0, 0, 0, width, height);
    ctx.drawImage(tile, 0, 0, width, height, left, top, w, h);
  };
}
