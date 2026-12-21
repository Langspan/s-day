import * as T from "three";
function random(seed: number) {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}
const size = 512;
function gradientNoise(cells: number, seed: number) {
  const rand = random(seed),
    gx = new Float32Array(cells * cells),
    gy = new Float32Array(cells * cells),
    out = new Float32Array(size * size);
  for (let i = 0; i < gx.length; i++) {
    const a = rand() * Math.PI * 2;
    gx[i] = Math.cos(a);
    gy[i] = Math.sin(a);
  }
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  for (let y = 0; y < size; y++) {
    const v = (y * cells) / size,
      j = Math.floor(v),
      fy = v - j,
      wy = fade(fy);
    for (let x = 0; x < size; x++) {
      const u = (x * cells) / size,
        i = Math.floor(u),
        fx = u - i,
        wx = fade(fx);
      const corner = (a: number, b: number) => {
        const k = ((j + b) % cells) * cells + ((i + a) % cells);
        return gx[k] * (fx - a) + gy[k] * (fy - b);
      };
      const top = corner(0, 0) * (1 - wx) + corner(1, 0) * wx,
        bottom = corner(0, 1) * (1 - wx) + corner(1, 1) * wx;
      out[y * size + x] = top * (1 - wy) + bottom * wy;
    }
  }
  return out;
}
function cellEdges(cells: number, seed: number) {
  const rand = random(seed),
    px = Float32Array.from({ length: cells * cells }, rand),
    py = Float32Array.from({ length: cells * cells }, rand),
    out = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x * cells) / size,
        v = (y * cells) / size,
        i = Math.floor(u),
        j = Math.floor(v);
      let near = 9,
        second = 9;
      for (let b = -1; b < 2; b++)
        for (let a = -1; a < 2; a++) {
          const k =
            ((j + b + cells) % cells) * cells + ((i + a + cells) % cells);
          const d = Math.hypot(i + a + px[k] - u, j + b + py[k] - v);
          if (d < near) {
            second = near;
            near = d;
          } else if (d < second) second = d;
        }
      out[y * size + x] = Math.max(0, 1 - (second - near) * 3.2);
    }
  return out;
}
// WHY: stored slopes avoid the contour bands of differencing 8-bit heights.
export function waveMap() {
  const height = new Float32Array(size * size);
  for (const [cells, amount] of [
    [5, 0.5],
    [11, 0.34],
    [23, 0.2],
    [47, 0.11],
    [96, 0.055],
  ]) {
    const n = gradientNoise(cells, cells * 131 + 7);
    for (let i = 0; i < n.length; i++)
      height[i] += amount * (n[i] * 0.55 + 0.42 - Math.abs(n[i]) * 0.9);
  }
  const lace = cellEdges(13, 91),
    fine = cellEdges(37, 17),
    data = new Uint8Array(size * size * 4),
    byte = (v: number) => Math.max(0, Math.min(255, v * 255));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x,
        at = (a: number, b: number) =>
          height[((y + b + size) % size) * size + ((x + a + size) % size)];
      data[i * 4] = byte(0.5 + (at(1, 0) - at(-1, 0)) * 7);
      data[i * 4 + 1] = byte(0.5 + (at(0, 1) - at(0, -1)) * 7);
      data[i * 4 + 2] = byte(height[i] * 1.15 - 0.02);
      data[i * 4 + 3] = byte(lace[i] * 0.62 + fine[i] * 0.38);
    }
  const map = new T.DataTexture(data, size, size, T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}
