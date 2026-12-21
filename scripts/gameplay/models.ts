import * as T from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { stone } from "./textures";
import { log, rootWad, shell, snag } from "./driftwood";

const ball = new T.SphereGeometry(1, 16, 10);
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
export { fish } from "./salmon";
export { predator } from "./predators";
// WHY: flattened facets with softened ridges read as split river basalt.
export function boulder(detail: number) {
  const base = new T.IcosahedronGeometry(1, detail);
  base.deleteAttribute("normal").deleteAttribute("uv");
  const shape = mergeVertices(base, 0.0001),
    p = shape.attributes.position,
    v = new T.Vector3(),
    uv: number[] = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let cut = 1.12;
    for (let k = 0; k < 13; k++) {
      const y = 1 - (k * 2) / 12.5,
        a = k * 2.39996,
        ring = Math.sqrt(Math.max(0, 1 - y * y)),
        facing = v.x * Math.cos(a) * ring + v.y * y + v.z * Math.sin(a) * ring;
      if (facing > 0.1)
        cut = Math.min(cut, (0.83 + 0.13 * Math.sin(k * 4.7)) / facing);
    }
    const grain =
      0.034 * Math.sin(v.x * 9 + v.y * 4) * Math.cos(v.z * 8 - v.y * 5) +
      0.016 * Math.sin(v.x * 23 - v.z * 17) * Math.sin(v.y * 21);
    v.multiplyScalar(cut + grain);
    p.setXYZ(i, v.x, v.y, v.z);
    uv.push(v.x * 0.42 + v.z * 0.31, v.y * 0.46 + v.z * 0.19);
  }
  shape.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  shape.computeVertexNormals();
  return shape;
}
export function obstacle(kind: string) {
  const g = new T.Group();
  if (kind === "rock" || kind === "depth") {
    const m = part(g, 0xffffff, 0, 0, 0, 1.25, 1.5, 1.2, boulder(9));
    if (kind === "depth") m.material.fog = false;
    else {
      m.position.y = -0.52;
      m.scale.set(1.5, 1.86, 1.42);
      m.rotation.set(0.2, g.id * 1.7, 0.32);
    }
    m.material.color.setRGB(2.5, 2.5, 2.3);
    m.material.map = m.material.bumpMap = stone;
    m.material.bumpScale = 2.6;
    m.material.roughness = 0.46;
    m.castShadow = m.receiveShadow = true;
  }
  if (kind === "mine") g.add(rootWad());
  if (kind === "log") g.add(log());
  if (kind === "wire") g.add(snag());
  if (kind === "mortar") g.add(shell());
  return g;
}
