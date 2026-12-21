import * as T from "three";

type Point = [number, number, number];
export function fish(ring = 20) {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function point(x: number, y: number, z: number, color: T.Color) {
    vertices.push(x, y, z);
    colors.push(color.r, color.g, color.b);
    return vertices.length / 3 - 1;
  }
  const profile = [
    [-0.677, 0.009, 0.041, 0.01],
    [-0.65, 0.029, 0.028, 0.028],
    [-0.6, 0.049, 0.023, 0.051],
    [-0.535, 0.068, 0.017, 0.075],
    [-0.458, 0.082, 0.007, 0.101],
    [-0.391, 0.09, 0.008, 0.115],
    [-0.378, 0.096, 0.009, 0.123],
    [-0.29, 0.103, 0.026, 0.15],
    [-0.17, 0.11, 0.038, 0.172],
    [-0.056, 0.104, 0.04, 0.168],
    [0.085, 0.089, 0.027, 0.148],
    [0.24, 0.065, 0.012, 0.11],
    [0.37, 0.038, 0.003, 0.064],
    [0.455, 0.024, 0.002, 0.045],
    [0.506, 0.019, 0.002, 0.055],
  ];
  const uv: number[] = [];
  const sections = [
    [19, 202, 238],
    [54, 182, 291],
    [114, 176, 316],
    [212, 163, 345],
    [305, 140, 356],
    [392, 118, 366],
    [422, 117, 367],
    [540, 100, 383],
    [673, 85, 393],
    [830, 78, 385],
    [987, 96, 361],
    [1170, 126, 352],
    [1350, 151, 286],
    [1470, 169, 274],
    [1530, 158, 287],
  ];
  for (const [i, [z, w, mid, h]] of profile.entries()) {
    for (let j = 0; j < ring; j++) {
      const angle = (j * 2 * Math.PI) / ring,
        l = Math.cos(angle);
      const color = new T.Color(z < -0.38 ? 0x62674a : 0xd34930);
      color.lerp(
        new T.Color(z < -0.38 ? 0x172627 : 0x37262a),
        Math.max(0, l) ** 3,
      );
      color.lerp(new T.Color(0xf9ebce), Math.max(0, -l) ** 4 * 0.96);
      if (i === 5) color.multiplyScalar(0.44);
      if (i >= 11) color.multiplyScalar(1 - (i - 11) * 0.19);
      const a = point(w * Math.sin(angle), mid + h * l, z, color);
      const [u, top, bottom] = sections[i];
      uv.push(u / 1774, 1 - (top + (bottom - top) * (1 - l) * 0.5) / 887);
      if (i) {
        const b = i * ring + ((j + 1) % ring);
        indices.push(a - ring, a, b, b, b - ring, a - ring);
      }
    }
  }
  function fin(points: Point[], base = 0x422f28, edge = 0x201e1c) {
    const origin = vertices.length / 3;
    points.forEach(([x, y, z], i) => {
      point(x, y, z, new T.Color(i === 0 ? base : edge));
      const tail = z > 0.43;
      const u = tail
        ? 1510 + (z - 0.506) * 1030
        : Math.min(1030, Math.max(18, (z + 0.677) * 1245));
      const v = tail
        ? 222 - y * 1090
        : z < -0.5
          ? 234 - y * 520
          : Math.max(24, Math.min(381, 232 - y * 780));
      uv.push(u / 1774, 1 - v / 887);
      if (i > 1) indices.push(origin, origin + i - 1, origin + i);
    });
  }
  for (const side of [-1, 1]) {
    const s = side;
    fin(
      [
        [0, 0, 0.44],
        [0, 0.05 * s, 0.48],
        [0, 0.148 * s, 0.639],
        [0, 0.157 * s, 0.718],
        [0, 0.085 * s, 0.677],
        [0, 0, 0.65],
      ],
      0x73392c,
    );
    fin(
      [
        [0.08 * s, -0.03, -0.367],
        [0.091 * s, -0.009, -0.32],
        [0.164 * s, -0.089, -0.153],
        [0.13 * s, -0.098, -0.218],
      ],
      0xa05b3b,
    );
    fin([
      [0.041 * s, -0.092, 0.079],
      [0.046 * s, -0.087, 0.15],
      [0.087 * s, -0.143, 0.215],
      [0.067 * s, -0.144, 0.154],
    ]);
    fin(
      [
        [0.023 * s, 0.019, -0.664],
        [0.054 * s, -0.003, -0.6],
        [0.073 * s, -0.02, -0.53],
        [0.081 * s, -0.018, -0.49],
        [0.072 * s, -0.032, -0.54],
        [0.053 * s, -0.012, -0.6],
      ],
      0x171514,
      0x191612,
    );
    fin(
      [
        [0, -0.023, -0.531],
        [0.03 * s, -0.04, -0.6],
        [0.01 * s, 0.006, -0.681],
        [0.012 * s, -0.025, -0.642],
        [0.035 * s, -0.05, -0.57],
      ],
      0x706b4c,
      0x91866c,
    );
    // WHY: distant salmon use a coarse ring and need no eyes.
    for (const [x, r, c] of ring < 12
      ? []
      : [
          [0.071, 0.021, 0xe1b879],
          [0.072, 0.014, 0x070b0a],
          [0.073, 0.004, 0xfafafa],
        ]) {
      for (let k = 0; k < 12; k++) uv.push(212 / 1774, 1 - 215 / 887);
      const center = point(x * s, 0.04, -0.532, new T.Color(c));
      for (let i = 0; i <= 10; i++) {
        const a = (i * Math.PI) / 5;
        point(
          x * s,
          0.04 + r * Math.sin(a),
          -0.532 + r * Math.cos(a),
          new T.Color(c),
        );
        if (i) indices.push(center, center + i, center + i + 1);
      }
    }
  }
  fin(
    [
      [0, 0.18, -0.15],
      [0, 0.3, -0.048],
      [0, 0.27, -0.018],
      [0, 0.176, 0.113],
      [0, 0.134, 0.082],
    ],
    0x864933,
  );
  fin([
    [0, 0.058, 0.32],
    [0, 0.105, 0.382],
    [0, 0.083, 0.392],
    [0, 0.047, 0.375],
  ]);
  fin([
    [0, -0.082, 0.19],
    [0, -0.141, 0.31],
    [0, -0.111, 0.321],
    [0, -0.045, 0.36],
  ]);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
