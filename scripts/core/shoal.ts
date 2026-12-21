import { clamp, obstacles } from "./run";
import { openness } from "./valley";
export const initialSchool = 150;
export function remainingSchool(distance: number) {
  return Math.max(
    30,
    initialSchool - Math.max(0, Math.floor((distance - 24) / 8)),
  );
}
export function swimmer(id: number) {
  return {
    id,
    x: Math.sin(id * 49) * 5,
    y: 0,
    z: 3 + ((id * 37) % 149) * 0.111,
    vy: 0,
    vx: 0,
    air: 0,
    hit: 0,
    held: 0,
    tilt: 0,
    yaw: 0,
  };
}
export function swim(
  b: ReturnType<typeof swimmer>,
  t: number,
  d: number,
  dt: number,
  aspect: number,
) {
  const i = b.id,
    phase = i * 2.39996,
    rate = 0.55 + (i % 11) * 0.092;
  const open = openness(d + b.z),
    width = 5.6 + 16 * open;
  const spread = Math.min(
    width - 0.6,
    b.z * Math.min(1.23, aspect) * (0.51 + 0.27 * open),
  );
  const lane = Math.sin(i * 49) * spread;
  const sweep = Math.sin(t * rate + phase);
  let goal =
    lane + sweep * (i % 4 === 0 ? 1.84 : 0.65) + 0.36 * Math.sin(i + t * 0.39);
  b.z +=
    dt *
    (Math.sin(t * 0.53 + phase) * (i % 5 === 0 ? 2.23 : 0.86) +
      0.25 * Math.cos(i * 4 + t * 1.21));
  b.z = clamp(b.z - 11 - 5 * open, 9.15 + 3 * open) + 11 + 5 * open;
  const ahead = d + b.z;
  for (const o of obstacles) {
    const gap = o.d - ahead;
    if (gap < -2 || gap > 6 || Math.abs(goal - o.x) > 2.2) continue;
    const sign = lane > o.x ? 1 : -1;
    goal +=
      sign *
      (2.2 - Math.abs(goal - o.x)) *
      Math.min(1, (6 - gap) / 4, (gap + 2) / 2);
  }
  const vx = clamp((clamp(goal, width) - b.x) * 2.5, 2.7);
  b.x += vx * dt;
  const deep = Math.min(
    1,
    Math.max(0, Math.min((ahead - 600) / 14, (775 - ahead) / 12)),
  );
  const dive = Math.max(0, Math.sin(t * rate * 0.8 + i) - 0.91) * 5.3;
  const arc = t * (2.1 + 0.44 * Math.sin(i)) + phase;
  const leap =
    Math.max(0, Math.sin(arc) - 0.71) *
    Math.max(0.16, Math.sin(t * 0.78 + phase));
  const z = -b.z - t * 2;
  const wave =
    (0.064 * Math.sin(z * 2 + Math.sin(b.x * 2)) +
      0.034 * Math.sin(z * 4 + b.x * 2) +
      0.012 * Math.sin(z * 8 - b.x * 4)) *
    (d > 250 ? 1.7 : 1);
  const surface =
    wave * 0.86 +
    0.022 +
    0.041 * Math.sin(t * 4 + i) -
    dive +
    leap * (1.58 + (i % 6) * 0.32);
  b.y = surface * (1 - deep) + deep * (-1.48 + Math.sin(t * rate + i) * 1.09);
  b.tilt =
    leap > 0.025 && !dive
      ? Math.atan(Math.cos(arc) * (0.8 + (i % 6) * 0.16)) * (1 - deep)
      : 0.06 * Math.cos(i + t * 3);
  b.yaw = -Math.atan(vx * 0.32) + 0.065 * Math.sin(t * 10 + i);
}
