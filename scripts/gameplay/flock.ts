import * as T from "three";
import { Run } from "../core/run";
import { SchoolSystem } from "./school";
import { predator } from "./predators";
const smooth = T.MathUtils.smoothstep;
const strike = 1.7,
  escape = 5.4,
  period = 7.4;
// WHY: these eagles take other salmon only. Player attacks need a prompt.
export class Flock extends T.Group {
  birds = Array.from({ length: 6 }, (_, i) => {
    const g = predator("eagle");
    g.rotation.order = "YXZ";
    g.scale.setScalar(1.5);
    this.add(g);
    return { g, seed: i * 2.39996, clock: i * 1.31, prey: -1, x: 0, z: 0 };
  });
  private last = new T.Vector3();
  private next = new T.Vector3();
  private aim = new T.Vector3();
  update(r: Run, dt: number, school: SchoolSystem) {
    const hunting = !r.submerged && !r.deep && !r.finished;
    const quiet = !r.q && (!r.next || r.next.d - r.d > 24);
    for (const [i, bird] of this.birds.entries()) {
      const { g, seed } = bird;
      this.last.copy(g.position);
      const t = r.clock * (0.3 + i * 0.021) + seed,
        ring = 10 + (i % 3) * 4.5;
      this.next.set(
        Math.cos(t) * ring,
        7.6 + (i % 4) * 1.7 + Math.sin(t * 1.7) * 0.9,
        -25 - (i % 3) * 5 + Math.sin(t) * ring * 0.55,
      );
      let flap = 0.24 + 0.2 * Math.sin(r.clock * 5 + seed);
      bird.clock += dt;
      const age = bird.clock - 5;
      if (i < 3 && age > 0) {
        const prey = school.bodies.find((b) => b.id === bird.prey);
        if (bird.prey < 0) {
          const found =
            quiet && hunting
              ? school.bodies.find(
                  (b) =>
                    !b.air &&
                    !b.held &&
                    b.z > 11 &&
                    b.z < 19 &&
                    Math.abs(b.x) > 1.6,
                )
              : undefined;
          bird.clock = found ? 5 : 4;
          if (found) bird.prey = found.id;
        } else if (age < period) {
          if (prey && age < strike) {
            bird.x = prey.x;
            bird.z = Math.max(8, prey.z);
          }
          const climb = smooth(age, strike, escape);
          this.next.lerp(
            this.aim.set(bird.x, 0.62, -bird.z),
            smooth(age, 0, strike) * (1 - climb),
          );
          flap = age < 1.5 ? 0.62 : 0.52 * Math.sin(r.clock * 13);
          if (prey && age > strike && age < escape) {
            if (!prey.held) school.burst(prey.x, prey.z, 0.16);
            prey.held = 1;
            prey.x = g.position.x;
            prey.y = g.position.y - 0.44;
            prey.z = -g.position.z;
          } else if (prey?.held) this.release(prey);
        } else {
          if (prey?.held) this.release(prey);
          bird.prey = -1;
          bird.clock = -2 - i * 2.2;
        }
      }
      g.position.lerp(this.next, dt ? 1 - Math.exp(-dt * 7) : 1);
      const vx = g.position.x - this.last.x,
        vy = g.position.y - this.last.y,
        vz = g.position.z - this.last.z;
      if (dt && Math.hypot(vx, vz) > 1e-4) {
        const heading = Math.atan2(vx, vz) - g.rotation.y,
          turn = Math.atan2(Math.sin(heading), Math.cos(heading)),
          pitch = -Math.atan2(vy, Math.hypot(vx, vz));
        g.rotation.y += turn * (1 - Math.exp(-dt * 5));
        g.rotation.z += (-turn * 0.8 - g.rotation.z) * 0.08;
        g.rotation.x +=
          (T.MathUtils.clamp(pitch, -0.6, 0.9) - g.rotation.x) * 0.1;
      }
      if (g.userData.joint) g.userData.joint.value = flap;
      if (g.userData.ready && !g.userData.backlit) {
        g.userData.backlit = true;
        g.traverse((m) => {
          if (!(m instanceof T.Mesh)) return;
          m.material.fog = false;
          m.material.color.multiplyScalar(0.42);
        });
      }
    }
  }
  private release(b: SchoolSystem["bodies"][number]) {
    b.held = 0;
    b.y = -0.45;
    b.z = 19;
    b.x = Math.sin(b.id * 49) * 4;
  }
  reset() {
    for (const [i, b] of this.birds.entries()) {
      b.prey = -1;
      b.clock = i * 1.31;
    }
  }
}
