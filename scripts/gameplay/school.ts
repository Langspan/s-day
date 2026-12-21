import * as T from "three";
import { fish, rock } from "./models";
import { Run, clamp } from "../core/run";
const obj = new T.Object3D();
export class SchoolSystem {
  shoal = new T.InstancedMesh(
    fish(),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.26 }),
    150,
  );
  spray = new T.InstancedMesh(
    rock,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
    1400,
  );
  bodies = Array.from({ length: 150 }, (_, i) => ({
    x: Math.sin(i * 49) * 7,
    y: 0,
    z: 2 + i * 0.126,
    vy: 0,
    vx: 0,
    air: 0,
  }));
  drops = Array.from({ length: 1400 }, () => ({
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    size: 0,
  }));
  aspect = 1;
  cursor = 0;
  launched = 0;
  constructor(s: T.Scene) {
    s.add(this.shoal, this.spray);
    this.shoal.frustumCulled = this.spray.frustumCulled = false;
    this.shoal.material.onBeforeCompile = (shader) => {
      shader.uniforms.identify = { value: false };
      this.shoal.userData.ids = shader.uniforms.identify;
      shader.fragmentShader =
        "flat varying float fid;uniform bool identify;\n" +
        shader.fragmentShader.replace(
          "#include <dithering_fragment>",
          "#include <dithering_fragment>\n if(identify)gl_FragColor=vec4(fid/255.,1.,0.,1.);",
        );
      shader.uniforms.clock = { value: 0 };
      this.shoal.userData.clock = shader.uniforms.clock;
      shader.vertexShader =
        "flat varying float fid;uniform float clock;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n fid=float(gl_InstanceID)+1.;transformed.x+=sin(clock*14.+float(gl_InstanceID)+position.z*5.)*.19*pow(max(position.z+.18,0.),2.);",
        );
    };
  }
  burst(x: number, z: number, force = 1, y = 0) {
    const rand = Math.random;
    for (let i = 0; i < force * 850; i++) {
      const p = this.drops[this.cursor++ % 1400];
      Object.assign(p, {
        x: x + rand() - 0.5,
        y,
        z: z + rand() - 0.5,
        vx: (rand() - 0.5) * 7,
        vy: rand() * 17 * force + 2,
        vz: (rand() - 0.5) * 6,
        life: 1.55,
        size: (0.004 + rand() ** 4 * 0.042) * force,
      });
    }
    let budget = 30;
    if (force >= 0.7)
      for (const b of this.bodies)
        if (!b.air && Math.hypot(b.x - x, b.z - z) < 5.6 && budget-- > 0) {
          b.air = 1.6;
          b.vy = 6 + rand() * 11;
          b.vx = (b.x - x) * 1.35;
          this.launched++;
        }
  }
  update(r: Run, dt: number, speed: number) {
    const t = r.clock;
    if (this.shoal.userData.clock) this.shoal.userData.clock.value = t;
    this.bodies.forEach((b, i) => {
      let tilt = 0,
        yaw = 0;
      if (b.air > 0 && !r.finished) {
        b.air -= dt;
        b.x += dt * b.vx;
        b.y += dt * b.vy;
        b.vy -= dt * 21;
        b.z -= speed * dt * 0.75;
        tilt = b.air * 9;
        yaw = b.vx * b.air;
        if (b.y < -0.5 || b.z < 0.4 || b.air <= 0) {
          b.air = 0;
          b.x = clamp(b.x, r.width);
          b.z = 4 + ((i * 37) % 15);
        }
      } else {
        const spread = Math.min(r.width * 0.98, b.z * this.aspect * 0.46),
          lane = Math.sin(i * 49) * spread,
          goal = clamp(
            r.x * 0.89 + lane + Math.sin(i + t * 1.3) * 0.58,
            r.width,
          );
        b.x += clamp(goal - b.x, 5) * dt * 2.9;
        b.z += dt * (Math.cos(i * 0.7 + t * 0.8) * 1.2 - 0.13);
        if (b.z < 1.55) b.z += 17;
        if (b.z > 21) b.z -= 17;
        const leap = Math.sin(t * 2.8 + i * 2.39996);
        b.y = r.finished
          ? -0.46
          : r.submerged
            ? Math.min(-0.27, r.y + Math.sin(t + i) * 1.04)
            : 0.085 +
              0.075 * Math.sin(t * 5 + i) +
              Math.max(0, leap - 0.38) * (1.1 + (i % 6) * 0.29);
        if (!r.deep && !r.finished && leap > 0.38)
          tilt = Math.cos(t * 2.8 + i * 31.2) * 0.83;
        yaw = clamp(b.x - goal) * 0.82 + 0.082 * Math.sin(t * 10 + i);
      }
      obj.position.set(b.x, b.y, -b.z);
      obj.rotation.set(tilt, yaw, 0.1 * Math.sin(i + t));
      obj.scale.setScalar(0.63 + (i % 5) * 0.082);
      obj.updateMatrix();
      this.shoal.setMatrixAt(i, obj.matrix);
    });
    this.shoal.instanceMatrix.needsUpdate = true;
    let count = 0;
    const white = new T.Color(0xe5f4f4),
      mud = new T.Color(0x554837);
    for (const p of this.drops) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 21 * dt;
      p.z += (p.vz - speed) * dt;
      if (p.y < -0.4 || p.z < 1.8) {
        p.life = 0;
        continue;
      }
      obj.position.set(p.x, p.y, -p.z);
      obj.rotation.set(p.life, p.vz, p.vx * 0.08);
      obj.scale.set(p.size, p.size * (1 + Math.abs(p.vy) * 0.14), p.size);
      obj.updateMatrix();
      this.spray.setColorAt(count, p.vx > 2.9 ? mud : white);
      this.spray.setMatrixAt(count++, obj.matrix);
    }
    this.spray.count = count;
    this.spray.instanceMatrix.needsUpdate = true;
    if (this.spray.instanceColor) this.spray.instanceColor.needsUpdate = true;
  }
}
