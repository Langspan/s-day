import assert from "node:assert/strict";
import { Run, events, obstacles, openness } from "../scripts/core/run.ts";
for (let seed = 1; seed <= 5; seed++) {
  let r = new Run(),
    n = seed,
    seen = new Set(),
    deaths = 0;
  for (let i = 0; i < 30000 && !r.finished; i++) {
    n = (n * 16807) % 2147483647;
    const q = r.q;
    if (q && q.elapsed > 0.34 && (deaths > 0 || seed !== 1)) {
      seen.add(q.kind);
      r.press(q.key);
    }
    if (!r.dead && q && q.elapsed === 0) assert.equal(r.press("w"), false);
    let dead = r.dead;
    r.step(1 / 60, Math.sin(i / 80 + seed), (n % 3) - 1);
    if (dead && !r.dead) {
      deaths++;
      assert.equal(r.d, r.checkpoint);
    }
    assert(Number.isFinite(r.y + r.x + r.d) && Math.abs(r.x) <= 14);
  }
  assert(r.finished);
  assert.equal(seen.size, new Set(events.map((e) => e.kind)).size);
  if (seed === 1) assert(deaths);
}
for (const o of obstacles) {
  let r = new Run();
  r.x = o.x;
  r.d = o.d - 0.3;
  r.step(1 / 60, 0, 0);
  assert(r.dead || r.pin);
}
console.log("Five seeded traversals and obstacle checks passed");
for (const direction of ["a", "d"]) {
  const r = new Run();
  let missed = false,
    pins = 0;
  for (let i = 0; i < 2600 && r.d < 152; i++) {
    if (r.dead) missed = true;
    if (r.q && missed && r.q.elapsed > 0.33)
      r.press(r.q.key === "a" ? direction : r.q.key);
    r.step(1 / 60, 0, 0);
    if (r.pin) pins++;
    assert(Math.hypot(r.x - 2, 135 - r.d) > 2.09);
    assert(r.pin < 0.4);
  }
  assert(r.d >= 152);
  console.log(
    direction,
    "no steering through rock approach",
    pins,
    "pinned ticks",
  );
}
for (const kind of ["mine", "rock", "log"]) {
  const o = obstacles.find((v) => v.kind === kind);
  const r = new Run();
  r.d = o.d - 2.7;
  r.index = events.findIndex((e) => e.d > o.d);
  r.x = o.x;
  r.step(1 / 60, 0, 0);
  if (kind !== "mine") {
    assert(!r.dead && r.pin);
    for (let i = 0; i < 21; i++) r.step(1 / 60, 0, 0);
    assert(!r.dead);
    r.step(1 / 60, 0, 0);
  }
  assert.equal(r.dead, 0.5);
  assert.equal(r.checkpoint, o.d - 13);
  while (r.dead) r.step(1 / 60, 0, 0);
  assert.equal(r.d, o.d - 13);
  assert(Math.abs(r.x - o.x) > 2.12);
}
for (const [i, e] of events.entries()) {
  const r = new Run();
  r.d = e.d - 5;
  r.index = i;
  r.step(1 / 60, 0, 0);
  assert.equal(r.checkpoint, Math.max(e.d - 15, (events[i - 1]?.d ?? 0) + 1));
  if (e.kind === "bear") {
    const outside = new Run();
    outside.index = i;
    outside.d = e.d - 5;
    outside.x = -e.bank * 3;
    outside.step(1 / 60, 0, 0);
    assert(!outside.q && outside.index === i + 1);
    assert(!r.press(e.bank < 0 ? "a" : "d"));
    assert(r.press(e.bank < 0 ? "d" : "a"));
  }
}
console.log("Impact delays, checkpoints and bank escapes passed");
{
  assert(openness(0) === 1 && openness(300) === 0);
  const wide = new Run(),
    tight = new Run();
  tight.d = 300;
  assert(wide.width >= 14 && tight.width < 6);
  for (const [kind, least, most] of [
    ["eagle", 1.8, 2],
    ["bear", 0.8, 1],
    ["pike", 0.7, 0.9],
    ["wire", 0.4, 0.6],
  ]) {
    const r = new Run(),
      e = events.find((v) => v.kind === kind);
    r.d = e.d - 5;
    r.index = events.indexOf(e);
    for (let i = 0; i < 200 && !r.dead; i++) r.step(1 / 60, 0, 0);
    assert.equal(r.cause, kind);
    let held = 0;
    while (r.dead) {
      r.step(1 / 60, 0, 0);
      held += 1 / 60;
    }
    assert(held > least && held < most, kind + " held " + held);
    assert.equal(r.d, r.checkpoint);
  }
  const start = new Run();
  start.emerge = 1.15;
  start.y = -1.22;
  let below = 0,
    top = 0;
  for (let i = 0; i < 200; i++) {
    start.step(1 / 60, 0, 0);
    if (start.submerged) below++;
    top = Math.max(top, start.y);
  }
  assert(below > 50 && below < 80 && top > 3);
  console.log("Estuary, grab lengths and opening breach passed");
}
