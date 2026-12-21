import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { stone } from "./textures";
const wood = new T.MeshStandardMaterial({
  color: new T.Color(3.1, 2.35, 1.75),
  map: stone,
  bumpMap: stone,
  bumpScale: 1.6,
  roughness: 0.74,
});
function limb(points: T.Vector3[], thick: number, thin: number, sides = 7) {
  const curve = new T.CatmullRomCurve3(points, false, "catmullrom", 0.16),
    steps = points.length * 4,
    tube = new T.TubeGeometry(curve, steps, 1, sides),
    p = tube.attributes.position,
    uv = tube.attributes.uv,
    centre = new T.Vector3(),
    v = new T.Vector3();
  const long = curve.getLength();
  for (let i = 0; i < p.count; i++) {
    const ring = Math.floor(i / (sides + 1)),
      t = ring / steps,
      seam = i % (sides + 1);
    curve.getPointAt(t, centre);
    v.fromBufferAttribute(p, i).sub(centre);
    const knot =
      1 +
      0.2 *
        Math.sin((seam % sides) * 2.7 + t * long * 3) *
        Math.cos(ring * 1.9);
    v.multiplyScalar((thick + (thin - thick) * t) * knot).add(centre);
    p.setXYZ(i, v.x, v.y, v.z);
    uv.setXY(i, uv.getY(i) * 0.34, uv.getX(i) * long * 0.11);
  }
  tube.computeVertexNormals();
  return tube;
}
const jag = (n: number) => Math.sin(n * 12.9898) * 0.5;
const at = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
function mesh(parts: T.BufferGeometry[]) {
  const m = new T.Mesh(mergeGeometries(parts), wood);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function rootWad() {
  const parts = [
    limb(
      [at(0, 0.02, 0.1), at(0.1, -0.1, -1), at(-0.1, -0.34, -2.3)],
      0.43,
      0.3,
      10,
    ),
  ];
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996 + jag(i) * 0.4,
      r = 0.62 + Math.abs(jag(i * 3.1)) * 1.5,
      x = Math.cos(a),
      y = Math.sin(a),
      z = 0.16 + jag(i * 5.3) * 0.5,
      fork = at(
        x * r * 0.62 - y * jag(i * 7) * 0.36,
        y * r * 0.62 + x * jag(i * 7) * 0.36,
        z * 0.9,
      );
    parts.push(
      limb(
        [
          at(x * 0.12, y * 0.12, 0),
          at(x * r * 0.32, y * r * 0.32, z * 0.4 + 0.1),
          fork,
          at(x * r + jag(i * 11) * 0.3, y * r + jag(i * 13) * 0.3, z + 0.12),
        ],
        0.1 - (i % 5) * 0.012,
        0.008,
        5,
      ),
      limb(
        [
          fork,
          at(
            fork.x * 1.24 + jag(i * 17) * 0.3,
            fork.y * 1.24 + jag(i * 19) * 0.3,
            z - 0.1,
          ),
          at(
            fork.x * 1.42 + jag(i * 23) * 0.5,
            fork.y * 1.42 + jag(i * 29) * 0.5,
            z + jag(i) * 0.4,
          ),
        ],
        0.03,
        0.005,
        4,
      ),
    );
  }
  return mesh(parts);
}
export function log() {
  const parts = [
    limb(
      [
        at(-1.45, 0.02, 0.1),
        at(-0.5, 0.11, 0),
        at(0.6, 0.06, 0.05),
        at(1.5, 0, -0.1),
      ],
      0.31,
      0.23,
      11,
    ),
  ];
  for (let i = 0; i < 6; i++) {
    const x = -1.05 + i * 0.4,
      s = i % 2 ? 1 : -1;
    parts.push(
      limb(
        [
          at(x, 0.12, 0),
          at(x + 0.1, 0.42, 0.13 * s),
          at(x + 0.26 * s, 0.58 + (i % 3) * 0.16, 0.24 * s),
        ],
        0.062,
        0.012,
        6,
      ),
    );
  }
  return mesh(parts);
}
export function snag() {
  const parts: T.BufferGeometry[] = [];
  for (const [y, z, thick, bow] of [
    [0.06, 0, 0.33, 0.16],
    [-0.12, 0.62, 0.24, -0.22],
    [0.34, -0.4, 0.17, 0.3],
  ])
    parts.push(
      limb(
        Array.from({ length: 9 }, (_, i) =>
          at(
            -8.4 + i * 2.1,
            y + Math.sin(i * 1.7 + z * 4) * 0.13,
            z + Math.cos(i * 1.1) * bow,
          ),
        ),
        thick,
        thick * 0.74,
        10,
      ),
    );
  for (let i = 0; i < 74; i++) {
    const x = -7.8 + i * 0.213,
      s = i % 2 ? 1 : -1,
      h = 0.42 + Math.abs(jag(i * 2.3)) * 1.35,
      lean = jag(i * 1.9) * 1.1,
      z = jag(i * 4.1) * 0.7,
      elbow = at(x + lean * 0.52, h * 0.56, z + 0.16 * s);
    parts.push(
      limb(
        [
          at(x, -0.12, z * 0.6),
          at(x + lean * 0.2, h * 0.24, z),
          elbow,
          at(x + lean, h, z - 0.2 * s),
        ],
        0.034 + Math.abs(jag(i * 3.1)) * 0.075,
        0.007,
        5,
      ),
      limb(
        [
          elbow,
          at(elbow.x + 0.17 * s, elbow.y + 0.16, z),
          at(elbow.x + 0.42 * s, elbow.y + 0.2 + jag(i * 7) * 0.5, z + jag(i)),
        ],
        0.022,
        0.005,
        4,
      ),
    );
  }
  return mesh(parts);
}
export function shell() {
  const g = new T.Group(),
    steel = new T.MeshStandardMaterial({
      color: 0x2b2e2c,
      roughness: 0.48,
      metalness: 0.4,
    });
  const outline = [
    [0, -0.42],
    [0.035, -0.39],
    [0.09, -0.27],
    [0.118, -0.12],
    [0.112, 0.02],
    [0.066, 0.2],
    [0.036, 0.29],
    [0.036, 0.46],
    [0, 0.46],
  ].map(([x, y]) => new T.Vector2(x, y));
  g.add(new T.Mesh(new T.LatheGeometry(outline, 18), steel));
  for (let i = 0; i < 6; i++) {
    const fin = new T.Mesh(new T.BoxGeometry(0.1, 0.14, 0.009), steel),
      a = (i * Math.PI) / 3;
    fin.position.set(Math.cos(a) * 0.075, 0.4, Math.sin(a) * 0.075);
    fin.rotation.y = -a;
    g.add(fin);
  }
  g.add(
    new T.Mesh(
      new T.ConeGeometry(0.13, 5.5, 12, 8, true)
        .rotateX(Math.PI)
        .translate(0, 3.1, 0),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `varying vec2 q;varying float rim;
void main(){q=uv;rim=abs(normalize(normalMatrix*normal).z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 q;varying float rim;
void main(){gl_FragColor=vec4(.34,.38,.4,q.y*rim*.5);
#include <colorspace_fragment>
}`,
      }),
    ),
  );
  return g;
}
