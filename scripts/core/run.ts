// WHY: the river mouth is vast, then closes on the bear rapids.
export const narrows = [130, 258];
export function openness(d: number) {
  const t = Math.min(
    1,
    Math.max(0, (d - narrows[0]) / (narrows[1] - narrows[0])),
  );
  return 1 - t * t * (3 - 2 * t);
}
export const finishDistance = 1000;
// WHY: a grab is felt from inside it, so predators hold longer than shells.
export const hold = (cause: string) =>
  ({ eagle: 1.9, bear: 0.95, crest: 0.95, pike: 0.8 })[cause] ?? 0.5;
export const tune = {
  speed: 7.2,
  response: 12,
  sway: 0.024,
  reactionTime: 1.22,
};
export const clamp = (v: number, m = 1) => Math.min(m, Math.max(-m, v));
export const events = [
  "46 mortar",
  "112 eagle",
  "174 mortar",
  "224 eagle",
  "286 bear",
  "332 wire",
  "388 bear",
  "439 eagle",
  "504 bear",
  "566 wire",
  "580 depth",
  "651 pike",
  "728 pike",
  "784 depth",
  "838 mortar",
  "886 falls",
  "942 falls",
  "989 crest",
].map((line) => {
  const [d, kind] = line.split(" ");
  return {
    d: +d,
    kind,
    bank:
      kind === "bear" || kind === "crest"
        ? +d === 286 || +d === 504
          ? -1
          : 1
        : 0,
    key:
      kind === "bear"
        ? +d === 388
          ? "a"
          : "d"
        : ["falls", "crest", "wire"].includes(kind)
          ? " "
          : ["eagle", "depth"].includes(kind)
            ? "s"
            : "a",
  };
});
const lanes = Array.from({ length: 37 }, (_, i) => ({
  d: 25 + i * 22,
  x: [-3, 3, 0, -5, 4, 2, -2][i % 7],
  kind: ["mine", "rock", "log", "rock"][i % 4],
}));
const flanks = Array.from({ length: 14 }, (_, i) => ({
  d: 22 + i * 13,
  x: (i % 2 ? 1 : -1) * (9.4 + ((i * 1.7) % 3.4)),
  kind: ["rock", "log", "rock", "mine", "rock"][i % 5],
}));
export const obstacles = [...lanes, ...flanks].filter((o) =>
  events.every((e) => Math.abs(e.d - o.d) > 16),
);
export class QTESystem {
  elapsed = 0;
  duration = tune.reactionTime;
  kind: string;
  key: string;
  constructor(e: (typeof events)[number]) {
    this.kind = e.kind;
    this.key = e.key;
    this.duration -= e.d * 0.00025;
  }
  get fraction() {
    return this.elapsed / this.duration;
  }
}
class CheckpointManager {
  d = 0;
  checkpoint = 0;
  dead = 0;
  finished = 0;
  cause = "";
}
class FirstPersonSalmonController extends CheckpointManager {
  x = 0;
  y = 0.33;
  v = 0;
  kick = 0;
  dive = 0;
  jump = 0;
  pin = 0;
  surge = 0;
  emerge = 0;
  shake = 0;
  phase = 0;
  get submerged() {
    return this.y < 0;
  }
  get deep() {
    return this.d > 601 && this.d < 764;
  }
  get width() {
    return 5.6 + 8.4 * openness(this.d);
  }
}
export class Run extends FirstPersonSalmonController {
  index = 0;
  q?: QTESystem;
  perfect = 0;
  success = "";
  clock = 0;
  get next() {
    return events[this.index];
  }
  fail(kind: string) {
    this.q = undefined;
    this.dead = hold(kind);
    if (kind === "eagle") this.y = Math.max(this.y, 0.35);
    this.cause = kind;
    this.shake = 1;
  }
  press(key: string) {
    const q = this.q;
    if (
      !q ||
      !(key === q.key || (q.kind !== "bear" && q.key === "a" && key === "d"))
    )
      return false;
    if (q.fraction > 0.48 && q.fraction < 0.78) {
      this.perfect++;
      this.surge = 0.7;
    }
    this.success = q.kind;
    if (key === " ") this.jump = 1.32;
    else if (key === "s") this.dive = 0.91;
    else this.kick = key === "a" ? -10 : 10;
    this.shake = 0.42;
    this.index++;
    this.q = undefined;
    return true;
  }
  step(dt: number, h: number, u: number) {
    this.success = "";
    if (this.dead) {
      this.dead = Math.max(0, this.dead - dt);
      this.clock += dt;
      if (!this.dead) {
        this.d = this.checkpoint;
        this.v =
          this.jump =
          this.dive =
          this.kick =
          this.shake =
          this.pin =
          this.surge =
            0;
        const near = obstacles.find(
          (o) => o.d >= this.d - 2 && o.d - this.d <= 15,
        );
        this.x = near ? (near.x >= 0 ? -3.35 : 3.35) : 0;
        this.y = this.deep ? -1.5 : 0.3;
        this.index = events.findIndex((e) => e.d > this.d);
      }
      return;
    }
    if (this.finished) {
      this.finished += dt;
      const surface = Math.min(1, Math.max(0, (this.finished - 6.3) / 2.1));
      this.y =
        -0.42 +
        0.79 * surface * surface * (3 - 2 * surface) +
        0.028 * Math.sin(this.clock);
      this.clock += dt;
      return;
    }
    const e = this.next;
    if (e && !this.q && e.d - this.d <= 5) {
      if (e.kind === "bear" && this.x * e.bank < -1.5) this.index++;
      else {
        this.q = new QTESystem(e);
        this.checkpoint = Math.max(
          e.d - 15,
          (events[this.index - 1]?.d ?? 0) + 1,
        );
      }
    }
    if (this.q) {
      this.q.elapsed += dt;
      if (this.q.elapsed > this.q.duration + 0.12) {
        this.fail(e.kind);
        return;
      }
      dt *= 0.26 + 0.74 * Math.exp(-this.q.elapsed * 22);
    }
    this.clock += dt;
    this.phase += dt * (this.submerged ? 3 : 8 + u * 2);
    this.shake = Math.max(0, this.shake - dt * 1.9);
    this.dive = Math.max(0, this.dive - dt);
    this.surge = Math.max(0, this.surge - dt);
    this.v += (6 * h - this.v) * (1 - Math.exp(-tune.response * dt));
    const previousX = this.x;
    this.x = clamp(
      this.x + dt * (this.v + this.kick + Math.sin(this.d * 0.13) * 0.42),
      this.width,
    );
    this.kick *= Math.exp(-dt * 4);
    const open = openness(this.d);
    if (this.emerge) {
      this.emerge = Math.max(0, this.emerge - dt);
      if (!this.emerge) this.jump = 1.32;
    }
    this.jump = Math.max(0, this.jump - dt * (this.d < 20 ? 0.62 : 1));
    const target = this.deep
      ? -1.65 + 0.45 * u
      : this.dive || this.emerge || u < -0.35
        ? -1.22 + Math.max(0, 0.4 - this.emerge) * Math.sign(this.emerge)
        : 0.32 +
          0.18 * u +
          0.075 * Math.sin(this.phase * 2) +
          open * (0.72 + 0.2 * Math.sin(this.d * 0.17));
    this.y += (target - this.y) * (1 - Math.exp(-dt * 8));
    if (Math.abs(this.y) < 0.15 && !this.finished)
      this.y = target < 0 ? -0.19 : 0.19;
    if (this.jump)
      this.y =
        0.35 +
        Math.sin((Math.PI * this.jump) / 1.32) *
          (this.d > 850 ? 6 : this.d < 20 ? 3.6 : 2.5);
    let blocked = false;
    for (const o of obstacles) {
      const gap = o.d - this.d,
        clearance = o.kind === "rock" ? 2.12 : o.kind === "log" ? 1.65 : 1.35;
      if (gap > 2.72 || gap < -1.8 || Math.abs(o.x - this.x) > clearance)
        continue;
      if (gap < 2.48 && Math.abs(previousX - o.x) >= clearance) {
        this.x = previousX;
        continue;
      }
      if (o.kind === "mine") {
        this.checkpoint = o.d - 13;
        this.fail("mine");
        return;
      }
      if (o.kind === "log" && this.y < -0.7) {
        if (gap < 2.48) this.dive = 0.62;
        continue;
      }
      blocked = true;
      this.pin += dt;
      if (this.pin > 0.38) {
        this.checkpoint = o.d - 13;
        this.fail(o.kind);
        return;
      }
    }
    if (!blocked) {
      this.pin = 0;
      this.d +=
        dt * (tune.speed + (this.q ? 0 : u * 1.4 + Number(this.surge > 0) * 3));
    }
    if (this.d >= finishDistance) {
      this.finished = 0.001;
      this.y = -0.42;
      this.d = finishDistance;
    }
  }
}
