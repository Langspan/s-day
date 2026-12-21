import * as T from "three";
import { fish, rock } from "./models";
import { Run, clamp } from "../core/run";
import { nestSite } from "./grounds";
import { rise } from "../core/valley";
import { swimmer, initialSchool, remainingSchool, swim } from "../core/shoal";
import { fishMap } from "./textures";
const obj = new T.Object3D();
export class SchoolSystem {
  shoal = new T.InstancedMesh(
    fish(),
    new T.MeshStandardMaterial({
      map: fishMap,
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.44,
    }),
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
  bodies = Array.from({ length: initialSchool }, (_, i) => swimmer(i));
  reset() {
    this.bodies = Array.from({ length: initialSchool }, (_, i) => swimmer(i));
    this.shoal.count = initialSchool;
    this.launched = 0;
    for (const drop of this.drops) drop.life = 0;
  }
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
  ids = new T.InstancedBufferAttribute(new Float32Array(initialSchool), 1);
  aspect = 1;
  scare = { x: 0, force: 0 };
  cursor = 0;
  launched = 0;
  constructor(s: T.Scene) {
    this.shoal.geometry.setAttribute("swimmerID", this.ids);
    s.add(this.shoal, this.spray);
    this.shoal.frustumCulled = this.spray.frustumCulled = false;
    this.shoal.castShadow = this.shoal.receiveShadow = true;
    // WHY: the shader compiles once per output format, so both must share these.
    const shared = {
      identify: { value: false },
      activity: { value: 1 },
      clock: { value: 0 },
    };
    Object.assign(this.shoal.userData, {
      ids: shared.identify,
      activity: shared.activity,
      clock: shared.clock,
    });
    this.shoal.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared);
      shader.fragmentShader =
        "flat varying float fid;varying vec3 skin;uniform bool identify;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `diffuseColor.rgb*=mix(vec3(1.12),vColor.rgb,step(0.001,abs(skin.x))*(1.-smoothstep(.014,.022,length(skin.zy-vec2(-.532,.04)))));
        vec2 cell=skin.zy*vec2(79.,104.);
        cell.x+=mod(floor(cell.y),2.)*.5;
        float scale=sin(fract(cell.x)*6.283+pow(fract(cell.y)-.5,2.)*7.);
        float detail=1.-smoothstep(.25,1.2,length(fwidth(cell)));
        float mottling=fract(sin(dot(floor(cell),vec2(35.76,9.23)))*8451.);
        float gill=abs(skin.z+.39+skin.y*skin.y*3.8);
        diffuseColor.rgb*=1.-.53*(1.-smoothstep(.001,.008,gill));
        diffuseColor.rgb*=1.+detail*((mottling-.5)*.28+.12*sin(skin.y*150.+skin.z*6.));
        if(skin.z>.5)diffuseColor.rgb*=.9+.31*sin(atan(skin.y,skin.z-.43)*91.);
        diffuseColor.rgb*=vec3(.91+.09*sin(fid),.93+.12*cos(fid),.95+.09*cos(fid))*(1.+.15*scale*detail);
        `,
          )
          .replace(
            "#include <dithering_fragment>",
            "#include <dithering_fragment>\n if(identify)gl_FragColor=vec4(fid/255.,1.,0.,1.);",
          );
      shader.vertexShader =
        "attribute float swimmerID;flat varying float fid;varying vec3 skin;uniform float clock,activity;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n skin=position;fid=swimmerID+1.;transformed.x+=activity*sin(clock*(12.+1.6*sin(fid))+fid-position.z*5.)*.137*pow(max(position.z+.22,0.),2.);",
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
    if (force < 0.7) return;
    const near = this.bodies.filter(
      (b) => !b.air && !b.held && Math.hypot(b.x - x, b.z - z) < 5.6,
    );
    near.sort(
      (a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z),
    );
    let budget =
      Math.min(26, Math.ceil(this.bodies.length * 0.24)) -
      this.bodies.filter((b) => b.air > 0).length;
    for (const b of near) {
      const dist = Math.hypot(b.x - x, b.z - z);
      if (dist > 1.45 && budget <= 0) break;
      budget--;
      b.air = 2.3;
      b.hit = Math.max(b.hit, 1 - dist / 5.6);
      b.vy = 6 + 13 * (1 - dist / 5.6) + rand();
      b.vx = (Math.sign(b.x - x) || 1) * (1.6 + rand() * 3.3);
      this.launched++;
    }
  }
  // WHY: neighbours clear a lane, so a strike is aimed at nobody else.
  private flinch(x: number) {
    const off = x - this.scare.x;
    return (
      Math.tanh(off * 3) * this.scare.force * Math.max(0, 3.4 - Math.abs(off))
    );
  }
  leap(z: number) {
    for (const b of this.bodies) {
      if (b.air || b.held || Math.abs(b.z - z) > 0.9 || Math.random() > 0.2)
        continue;
      b.air = 1.5;
      b.vy = 6.4 + Math.random() * 3;
      b.vx = Math.random() - 0.5;
    }
  }
  update(r: Run, dt: number, speed: number) {
    const t = r.clock;
    if (this.shoal.userData.clock) this.shoal.userData.clock.value = t;
    const end = r.finished,
      smooth = T.MathUtils.smoothstep;
    if (this.shoal.userData.activity)
      this.shoal.userData.activity.value = end
        ? (0.36 + 0.64 * Math.sin(smooth(end, 1, 5) * Math.PI)) *
          (1 - smooth(end, 5, 7))
        : 1;
    const target = remainingSchool(r.d);
    while (this.bodies.length > target) {
      let victim = 0,
        priority = -Infinity;
      this.bodies.forEach((b, j) => {
        const score =
          b.air > 0
            ? -100
            : b.hit * 15 - b.y + b.z * 0.16 + Math.abs(b.x) * 0.1;
        if (score > priority) {
          victim = j;
          priority = score;
        }
      });
      this.bodies.splice(victim, 1);
    }
    this.shoal.count = this.bodies.length;
    this.bodies.forEach((b, i) => {
      let tilt = 0,
        yaw = 0;
      let roll = 0.1 * Math.sin(b.id + t);
      if (end) {
        const nest = Math.floor(i / 2),
          side = i % 2 ? 1 : -1;
        const age = end - (nest % 7) * 0.15;
        const turn = smooth(age, 5.1, 6.9),
          rise = smooth(age, 5.5, 7.8),
          pair = smooth(end, 0, 1.65);
        const quiver = smooth(age, 1.35, 2.2) * (1 - smooth(age, 3.7, 4.7));
        const { x, depth } = nestSite(nest);
        yaw =
          (nest % 2 ? -1 : 1) *
          (1.19 +
            0.19 * side +
            0.6 * rise * Math.sin(i * 78) +
            0.05 * Math.sin(age * 24) * quiver);
        roll = turn * Math.PI + side * 0.21 * quiver * Math.sin(age * 21);
        b.air = 0;
        b.x = T.MathUtils.lerp(
          b.x,
          r.x + x + side * (0.24 + 0.34 * rise) + Math.sin(i) * rise * 0.31,
          pair,
        );
        b.z = T.MathUtils.lerp(
          b.z,
          depth + side * (0.23 + 0.23 * rise) + 1.1 * rise,
          pair,
        );
        b.y = T.MathUtils.lerp(
          b.y,
          -0.71 +
            rise * 0.74 +
            0.017 * Math.sin(age * 3 + i) +
            0.025 * quiver * Math.sin(age * 18),
          pair,
        );
      } else if (b.held) {
        tilt = 0.5 + 0.3 * Math.sin(t * 17 + b.id);
        yaw = 1.2;
        roll = 0.4 * Math.sin(t * 21);
      } else if (b.air > 0) {
        b.air -= dt;
        b.x += dt * b.vx;
        b.y += dt * b.vy;
        b.vy -= 21 * dt;
        b.z -= speed * dt * 0.63;
        tilt = b.air * (5 + b.hit * 4);
        roll = b.air * b.vx * 1.5;
        yaw = b.vx * 0.63;
        if (b.y < -0.6 || b.z < 1.25 || b.air <= 0) {
          b.air = 0;
          b.x = clamp(b.x, r.width);
          b.z = 4 + ((b.id * 37) % 15);
          b.y = -0.45;
        }
      } else {
        swim(b, t, r.d, dt, this.aspect);
        tilt = b.tilt;
        yaw = b.yaw;
      }
      obj.position.set(
        b.x + (b.air || b.held ? 0 : this.flinch(b.x)),
        b.y + (b.held ? 0 : rise(b.z, r.d)),
        -b.z,
      );
      obj.rotation.set(tilt, yaw, roll, "YXZ");
      obj.scale.setScalar(
        end && i < 10
          ? this.aspect < 0.75
            ? 0.68
            : 0.93
          : 0.63 + (b.id % 5) * 0.082,
      );
      obj.updateMatrix();
      this.ids.setX(i, b.id);
      this.shoal.setMatrixAt(i, obj.matrix);
    });
    this.ids.needsUpdate = true;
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
      const size = p.size * T.MathUtils.smoothstep(p.z, 1.8, 4);
      obj.scale.set(size, size * (1 + Math.abs(p.vy) * 0.14), size);
      obj.updateMatrix();
      this.spray.setColorAt(count, p.vx > 2.9 ? mud : white);
      this.spray.setMatrixAt(count++, obj.matrix);
    }
    this.spray.count = count;
    this.spray.instanceMatrix.needsUpdate = true;
    if (this.spray.instanceColor) this.spray.instanceColor.needsUpdate = true;
  }
}
