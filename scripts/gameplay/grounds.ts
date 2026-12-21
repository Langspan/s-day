import * as T from "three";
import { gravelBed, stone } from "./textures";
import { finishDistance, Run } from "../core/run";
const smooth = T.MathUtils.smoothstep;

export function nestSite(nest: number) {
  return {
    x: nest < 5 ? [0, -1.73, 1.73, -0.84, 0.84][nest] : Math.sin(nest * 21) * 7,
    depth: nest < 5 ? 1.34 + nest * 0.55 : 4.4 + (nest - 5) * 0.212,
  };
}
export class SpawningGrounds extends T.Group {
  island = new T.Mesh(
    new T.PlaneGeometry(36, 18),
    new T.MeshBasicMaterial({
      map: new T.TextureLoader().load("GROUNDS_URL"),
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  bed = new T.Group();
  eggs = new T.InstancedMesh(
    new T.SphereGeometry(0.014, 7, 5),
    new T.MeshStandardMaterial({
      color: 0xff801e,
      emissive: 0x883107,
      roughness: 0.24,
    }),
    240,
  );
  remaining = finishDistance;
  constructor() {
    super();
    this.island.material.map!.colorSpace = T.SRGBColorSpace;
    this.island.renderOrder = -2;
    this.add(this.island, this.bed);
    const base = gravelBed(40, 34);
    base.position.set(0, -1.14, -11);
    const gravel = new T.InstancedMesh(
      new T.DodecahedronGeometry(1, 1),
      new T.MeshStandardMaterial({ map: stone }),
      1250,
    );
    const o = new T.Object3D();
    for (let i = 0; i < gravel.count; i++) {
      const size = 0.03 + Math.random() ** 2 * 0.066;
      o.position.set((Math.random() - 0.5) * 10, -1.14, -Math.random() * 7);
      o.scale.set(size * 1.36, size * 0.6, size);
      o.rotation.y = i * 1.76;
      o.updateMatrix();
      gravel.setMatrixAt(i, o.matrix);
      gravel.setColorAt(
        i,
        new T.Color().setHSL(
          0.055 + 0.07 * Math.random(),
          0.1 + 0.22 * Math.random(),
          0.71 + 0.29 * Math.random(),
        ),
      );
    }
    this.bed.add(base, gravel, this.eggs);
    this.eggs.frustumCulled = false;
  }
  update(r: Run) {
    this.remaining = finishDistance - r.d;
    this.position.z = -this.remaining;
    const scale =
      (1 + this.remaining / 90) ** 0.91 *
      (1 + 0.36 * Math.sin((Math.PI * this.remaining) / finishDistance));
    this.island.scale.setScalar(scale);
    this.island.position.set(0, 5.55 * scale, -23);
    this.island.material.opacity = 1 - (0.24 * this.remaining) / finishDistance;
    this.island.visible = !r.submerged;
    this.bed.visible = this.remaining < 34;
    this.bed.position.x = r.x;
    const t = r.finished;
    this.eggs.count = 0;
    if (t < 2) return;
    const m = new T.Matrix4();
    for (let i = 0; i < 240; i++) {
      const nest = i % 5,
        age = t - 2 - (i % 48) * 0.034 - 0.14 * nest;
      if (age <= 0) continue;
      const f = smooth(age, 0, 0.77);
      const site = nestSite(nest);
      const x = site.x + Math.sin(i * 35.14) * (0.07 + f * 0.12);
      const z = site.depth + Math.cos(i * 37.12) * (0.08 + f * 0.07) - 0.07 * f;
      m.makeTranslation(x, -0.824 - f * (0.217 + 0.027 * Math.sin(i * 71)), -z);
      this.eggs.setMatrixAt(this.eggs.count++, m);
    }
    this.eggs.instanceMatrix.needsUpdate = true;
  }
}
