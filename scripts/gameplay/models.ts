import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const ball = new T.SphereGeometry(1, 16, 10),
  box = new T.BoxGeometry(2, 2, 2),
  tooth = new T.ConeGeometry(1, 1, 8);
export const rock = new T.DodecahedronGeometry(1, 0);
export function part(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  d: number,
  shape: T.BufferGeometry = ball,
) {
  const m = new T.Mesh(
    shape,
    new T.MeshStandardMaterial({ color: c, roughness: 0.72 }),
  );
  m.position.set(x, y, z);
  m.scale.set(a, b, d);
  g.add(m);
  return m;
}
export function fish() {
  const g = new T.Group();
  const fin = 0x392c29;
  part(g, 0xb83824, 0, 0, 0, 0.106, 0.17, 0.62);
  part(g, 0x402f24, 0, 0.088, 0, 0.086, 0.094, 0.5);
  part(g, 0x575643, 0, 0, -0.46, 0.092, 0.113, 0.25);
  part(g, 0xa69b7c, 0, -0.061, -0.51, 0.079, 0.05, 0.21);
  part(g, fin, 0, 0.16, 0.07, 0.018, 0.097, 0.12, rock).rotation.x = 0.6;
  for (const s of [-1, 1]) {
    part(g, fin, 0, 0.071 * s, 0.61, 0.019, 0.069, 0.21, rock).rotation.x =
      -s * 0.52;
    part(
      g,
      fin,
      0.103 * s,
      -0.043,
      -0.15,
      0.031,
      0.042,
      0.118,
      rock,
    ).rotation.y = s * 0.69;
    part(g, 0x090a07, 0.082 * s, 0.03, -0.53, 0.017, 0.017, 0.017);
  }
  return mergeGeometries(
    g.children.map((obj) => {
      if ((obj as T.Mesh).geometry === ball)
        (obj as T.Mesh).geometry = new T.SphereGeometry(1, 9, 6);
      const m = obj as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      m.updateMatrix();
      const geo = (
        m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      ).applyMatrix4(m.matrix);
      const colors = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3)
        m.material.color.toArray(colors, i);
      geo.setAttribute("color", new T.BufferAttribute(colors, 3));
      return geo;
    }),
  );
}
export function predator(kind: string) {
  const g = new T.Group(),
    fur = 0x35251d,
    dark = 0x151414;
  if (kind === "eagle") {
    part(g, dark, 0, 0, 0, 0.27, 0.32, 0.83);
    part(g, 0xf2eee1, 0, 0.08, 0.64, 0.26, 0.24, 0.35);
    part(g, 0xd59b36, 0, 0.02, 0.94, 0.1, 0.1, 0.19);
    for (const s of [-1, 1]) {
      part(g, dark, s * 0.155, 0.12, 0.88, 0.045, 0.045, 0.045);
      const wing = new T.Group();
      wing.name = "wing" + s;
      g.add(wing);
      part(wing, fur, s, 0, 0, 1.25, 0.12, 0.54).rotation.z = s * 0.19;
      for (let j = 0; j < 8; j++)
        part(
          wing,
          dark,
          s * (1.4 + j * 0.16),
          0.23,
          0.23 - j * 0.1,
          0.81,
          0.052,
          0.125,
        ).rotation.y = s * (0.4 - j * 0.1);
      part(g, 0xc29148, s * 0.17, -0.34, 0.29, 0.065, 0.23, 0.07);
      for (let j = -1; j <= 1; j++)
        part(
          g,
          dark,
          s * 0.17 + j * 0.08,
          -0.58,
          0.4,
          0.042,
          0.24,
          0.043,
          tooth,
        ).rotation.x = 2.6;
    }
    return g;
  }
  const pike = kind === "pike",
    c = pike ? 0x28362a : fur;
  part(g, c, 0, -0.44, -1, 0.98, 1.37, pike ? 3 : 1.4);
  part(g, c, 0, 0.29, 0, 0.79, 0.76, 0.81);
  part(g, 0x180a09, 0, -0.07, 0.64, 0.57, 0.51, 0.29);
  part(g, pike ? c : 0x80604a, 0, 0.34, 0.69, 0.58, 0.245, 0.61);
  part(g, c, 0, -0.49, 0.74, 0.51, 0.18, 0.57).rotation.x = 0.23;
  if (!pike) part(g, dark, 0, 0.43, 1.16, 0.29, 0.17, 0.195);
  for (const s of [-1, 1]) {
    part(g, 0xd3a15a, 0.377 * s, 0.53, 0.634, 0.084, 0.065, 0.071);
    part(g, 0x080706, 0.377 * s, 0.53, 0.687, 0.055, 0.051, 0.041);
    part(g, c, 0.41 * s, 0.64, 0.54, 0.3, 0.105, 0.16).rotation.z = 0.32 * s;
    if (!pike) {
      part(g, c, s * 0.53, 0.91, -0.18, 0.193, 0.215, 0.14);
      part(g, c, s * 0.63, -1.7, -1.16, 0.42, 1, 0.51);
      const arm = new T.Group();
      g.add(arm);
      arm.position.set(s * 0.83, -0.25, -0.58);
      arm.name = "arm" + s;
      part(arm, c, 0, 0, 0.66, 0.42, 0.49, 1.12);
      part(arm, dark, 0, 0, 1.56, 0.47, 0.48, 0.33);
      for (let j = -2; j <= 2; j++)
        part(
          arm,
          0xe1c99d,
          j * 0.155,
          -0.06,
          1.94,
          0.059,
          0.45,
          0.067,
          tooth,
        ).rotation.x = 1.97;
    }
    for (let j = 0; j < 6; j++) {
      const x = s * (0.085 + j * 0.067);
      part(
        g,
        0xe8dfc8,
        x,
        0.096,
        1.14 - j * 0.038,
        0.052,
        j === 4 ? 0.32 : 0.14,
        0.048,
        tooth,
      ).rotation.z = Math.PI;
      part(
        g,
        0xeee4cb,
        x,
        -0.35,
        1.06 - j * 0.03,
        0.045,
        j === 4 ? 0.22 : 0.12,
        0.044,
        tooth,
      );
    }
  }
  return g;
}
export function obstacle(kind: string) {
  const g = new T.Group();
  if (kind === "rock")
    part(g, 0x424743, 0, -0.64, 0, 1.28, 1.72, 1.25, rock).rotation.z = 0.32;
  if (kind === "mine") {
    part(g, 0x171e20, 0, 0, 0, 0.78, 0.78, 0.78);
    for (let i = 0; i < 16; i++) {
      const dir = new T.Vector3().setFromSphericalCoords(
        1,
        Math.acos(i / 8 - 1),
        i * 2.4,
      );
      const m = part(
        g,
        0x252a28,
        dir.x * 0.87,
        dir.y * 0.87,
        dir.z * 0.87,
        0.078,
        0.24,
        0.078,
        box,
      );
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    }
    part(g, 0xff4821, 0, 0.32, 0.73, 0.074, 0.074, 0.05).material.emissive.set(
      0xff2700,
    );
  }
  if (kind === "log" || kind === "wire") {
    const w = kind === "wire" ? 14 : 2.6;
    part(
      g,
      0x503729,
      0,
      0.07,
      0,
      0.29,
      w,
      0.29,
      new T.CylinderGeometry(1, 1, 1, 10),
    ).rotation.z = 1.57;
    for (let i = -w / 2; i < w / 2; i += 0.5) {
      part(g, 0x261f1c, i, 0.45, 0, 0.032, 0.48, 0.032, box).rotation.z = 0.6;
      if (kind === "wire")
        part(
          g,
          0x222222,
          i,
          0.55,
          0,
          1,
          1,
          1,
          new T.TorusGeometry(0.46, 0.022, 5, 16),
        ).rotation.y = 0.85;
    }
  }
  if (kind === "depth")
    part(
      g,
      0x272829,
      0,
      0,
      0,
      0.7,
      1.6,
      0.7,
      new T.CylinderGeometry(1, 1, 1, 16),
    );
  if (kind === "mortar") part(g, 0x181818, 0, 0, 0, 0.2, 0.64, 0.2);
  return g;
}
