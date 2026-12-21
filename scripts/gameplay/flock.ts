import * as T from "three";
import { Run } from "../core/run";
import { openness, rise } from "../core/valley";
import { SchoolSystem } from "./school";
import { beat, predator } from "./predators";
import { fish } from "./salmon";
import { fishMap } from "./textures";
const smooth = T.MathUtils.smoothstep;
const strike = 2.1,
  escape = 5.6,
  hunters = 3,
  near = 6;
// WHY: these eagles take other salmon only. Player attacks need a prompt.
export class Flock extends T.Group {
  birds = Array.from({ length: 17 }, (_, i) => {
    const g = predator("eagle");
    g.rotation.order = "YXZ";
    g.scale.setScalar(1.5);
    const load = new T.Mesh(
      fish(8),
      new T.MeshStandardMaterial({ map: fishMap, side: T.DoubleSide }),
    );
    load.scale.setScalar(0.5);
    load.position.set(0, -0.34, 0.1);
    load.rotation.y = Math.PI;
    load.visible = false;
    g.add(load);
    this.add(g);
    const seed = i * 2.39996;
    const home = this.home(i, seed, 0, new T.Vector3());
    g.position.copy(home).add(new T.Vector3(Math.cos(seed) * 9, 0, 0));
    return {
      g,
      load,
      seed,
      clock: i < near ? i * 1.31 : -((i * 3.7) % 13),
      prey: -1,
      phase: seed,
      power: 0,
      fold: 0,
      talon: 0,
      flare: 0,
      speed: 8,
      turn: 0,
      velocity: new T.Vector3(Math.sin(seed), 0, Math.cos(seed)).setLength(8),
      from: new T.Vector3(),
      leave: new T.Vector3(),
      mark: new T.Vector3(),
      exit: new T.Vector3(),
    };
  });
  private last = new T.Vector3();
  private aim = new T.Vector3();
  private want = new T.Vector3();
  private home(i: number, t: number, open: number, out: T.Vector3) {
    if (i < near)
      return out.set(
        Math.sin(i * 2.1) * (5 + 9 * open),
        8 + (i % 4) * 1.9,
        -24 - (i % 3) * 6,
      );
    const k = (i - near) / 10;
    return out.set(
      Math.sin(i * 2.7) * (9 + 52 * open) + 5 * Math.sin(t * 0.07),
      12 + ((i * 3.1) % 9) * (1 + open),
      -42 - k * (20 + 85 * open),
    );
  }
  update(r: Run, dt: number, school: SchoolSystem) {
    if (!dt) return;
    const hunting = !r.submerged && !r.deep && !r.finished;
    const quiet = !r.q && (!r.next || r.next.d - r.d > 24);
    const open = openness(r.d);
    for (const [i, bird] of this.birds.entries()) {
      const { g, seed, velocity } = bird,
        p = g.position;
      this.last.copy(p);
      bird.clock += dt;
      const age = bird.clock - 5;
      const local = i < hunters;
      const held = local
        ? school.bodies.find((b) => b.id === bird.prey)
        : undefined;
      let fold = 0,
        talon = 0,
        flare = 0,
        power = 0;
      if (age > 0 && (local || i % 2) && bird.prey < 0) {
        const found = !local
          ? { id: 999, x: p.x * 0.7, z: -p.z - 6 }
          : quiet && hunting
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
        if (found) {
          bird.prey = found.id;
          bird.from.copy(p);
          bird.leave.copy(velocity);
          bird.mark.set(found.x, 0.75 + rise(found.z, r.d), -found.z);
          const away = Math.sign(found.x) || 1;
          bird.exit.set(
            found.x + away * (local ? 13 : 24),
            local ? 11 : 16,
            -found.z - (local ? 17 : 12),
          );
        }
      }
      if (bird.prey >= 0 && age >= 0 && age < escape) {
        if (held && age < strike)
          bird.mark.set(held.x, 0.75 + rise(held.z, r.d), -Math.max(8, held.z));
        const rush = this.aim.subVectors(bird.mark, bird.from).setY(0);
        rush.setLength(local ? 12 : 17);
        if (age < strike)
          this.curve(p, bird.from, bird.leave, bird.mark, rush, age, strike);
        else
          this.curve(
            p,
            bird.mark,
            rush,
            bird.exit,
            this.want.subVectors(bird.exit, bird.mark).setLength(8),
            age - strike,
            escape - strike,
          );
        const braking = smooth(age, strike - 0.55, strike - 0.1);
        const climbing = smooth(age, strike, strike + 0.5);
        fold = 0.82 * smooth(age, 0.25, 0.9) * (1 - braking);
        talon = braking * (1 - 0.35 * climbing);
        flare = braking * (1 - climbing) * 0.85;
        power = climbing * (1.12 - 0.3 * smooth(age, 3.6, escape));
        if (local && held && age > strike) {
          if (!held.held) school.burst(held.x, held.z, 0.16);
          held.held = 1;
          held.x = p.x;
          held.y = p.y - 0.5;
          held.z = -p.z;
        }
        bird.load.visible = !local && age > strike;
      } else {
        if (bird.prey >= 0) {
          if (held?.held) this.release(held);
          bird.load.visible = false;
          bird.prey = -1;
          bird.clock = local ? -2 - i * 2.2 : -4 - ((i * 5.3) % 9);
        }
        const centre = this.home(i, r.clock + seed * 9, open, this.aim),
          radius = (i < near ? 9 : 13) + (i % 3) * 2.5,
          way = i % 2 ? 1 : -1,
          cruise = 7.4 + (i % 4) * 0.7;
        const dx = p.x - centre.x,
          dz = p.z - centre.z,
          gap = Math.hypot(dx, dz) + 0.01;
        const pull = T.MathUtils.clamp((radius - gap) / 7, -1.4, 0.8);
        this.want
          .set(
            (-dz * way) / gap + (dx / gap) * pull,
            0,
            (dx * way) / gap + (dz / gap) * pull,
          )
          .setLength(cruise);
        const altitude = centre.y + 1.4 * Math.sin(r.clock * 0.31 + seed);
        this.want.y = T.MathUtils.clamp((altitude - p.y) * 0.5, -3, 2.2);
        this.want.sub(velocity);
        const effort = this.want.length();
        velocity.add(this.want.setLength(Math.min(effort, 7.5 * dt)));
        p.addScaledVector(velocity, dt);
        const bout = smooth(
          Math.sin(r.clock * 0.62 + seed * 3) +
            0.4 * Math.sin(r.clock * 0.23 + seed),
          0.32,
          0.6,
        );
        power = Math.max(bout * 0.72, smooth(velocity.y, 0.5, 1.8) * 0.85);
        fold = 0.12 * (1 - bout);
      }
      this.want.subVectors(p, this.last).divideScalar(dt);
      if (bird.prey >= 0) velocity.lerp(this.want, 1 - Math.exp(-dt * 14));
      const level = Math.hypot(velocity.x, velocity.z);
      const heading = Math.atan2(velocity.x, velocity.z) - g.rotation.y,
        off = Math.atan2(Math.sin(heading), Math.cos(heading)),
        yaw = off * (1 - Math.exp(-dt * 7)),
        ease = 1 - Math.exp(-dt * 4.2);
      g.rotation.y += yaw;
      bird.turn += (yaw / dt - bird.turn) * ease;
      const bank = Math.atan((bird.turn * Math.max(level, 5)) / 9.8);
      g.rotation.z +=
        (T.MathUtils.clamp(-bank * 1.15, -1.2, 1.2) - g.rotation.z) * ease;
      const dive = -Math.atan2(velocity.y, Math.max(level, 2));
      g.rotation.x +=
        (T.MathUtils.clamp(dive * (dive > 0 ? 1 : 0.6), -0.55, 1.15) -
          0.06 -
          g.rotation.x) *
        (1 - Math.exp(-dt * 6));
      const settle = 1 - Math.exp(-dt * 5);
      bird.power += (power - bird.power) * settle;
      bird.fold += (fold - bird.fold) * settle;
      bird.talon += (talon - bird.talon) * settle * 1.6;
      bird.flare += (flare - bird.flare) * settle * 1.6;
      bird.phase += dt * (12.5 + bird.power * 5 + (i % 3));
      beat(g, bird.phase, bird.power, {
        fold: bird.fold,
        talon: bird.talon,
        flare: bird.flare,
        nod: 0.25 * bird.flare,
      });
      if (g.userData.ready && !g.userData.backlit) {
        g.userData.backlit = true;
        g.getObjectByName("animal")!.traverse((m) => {
          if (!(m instanceof T.Mesh)) return;
          m.material.fog = i >= near;
          m.material.color.multiplyScalar(0.5);
        });
      }
    }
  }
  private curve(
    out: T.Vector3,
    a: T.Vector3,
    va: T.Vector3,
    b: T.Vector3,
    vb: T.Vector3,
    age: number,
    span: number,
  ) {
    const t = Math.min(1, age / span),
      t2 = t * t,
      t3 = t2 * t;
    out
      .set(0, 0, 0)
      .addScaledVector(a, 2 * t3 - 3 * t2 + 1)
      .addScaledVector(va, (t3 - 2 * t2 + t) * span)
      .addScaledVector(b, 3 * t2 - 2 * t3)
      .addScaledVector(vb, (t3 - t2) * span);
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
      b.load.visible = false;
      b.clock = i < near ? i * 1.31 : -((i * 3.7) % 13);
    }
  }
}
