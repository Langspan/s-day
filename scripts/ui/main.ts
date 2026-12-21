import { Run, tune, clamp, hold } from "../core/run";
import { HazardDirector } from "../gameplay/world";
import { AudioEngine } from "../gameplay/audio";
const el = (s: string) => document.querySelector<HTMLElement>(s)!;
const world = new HazardDirector(),
  keys = new Set<string>(),
  touch = navigator.maxTouchPoints > 0;
let r = new Run(),
  audio: AudioEngine | undefined,
  paused = false,
  drag: number[] | undefined,
  h = 0,
  u = 0,
  muted = false;
const begin = el("#begin"),
  prompt = el("#prompt"),
  form = el("form");
if (touch) begin.textContent = "Tap to Begin";
function pause(value: boolean) {
  paused = value;
  document.body.classList.toggle("paused", paused);
  keys.clear();
  drag = undefined;
  h = u = 0;
  if (paused) audio?.ctx.suspend();
  else audio?.ctx.resume();
  begin.hidden = !paused;
  begin.textContent = "Resume";
  form.hidden = true;
}
function start() {
  if (paused) {
    pause(false);
    return;
  }
  if (audio && r.finished < 9.5) return;
  audio ??= new AudioEngine();
  audio.ctx.resume();
  audio.master.gain.value = muted ? 0 : 0.66;
  begin.hidden = true;
  r = new Run();
  r.emerge = 1.15;
  r.y = -1.22;
  world.school.reset();
  world.flock.reset();
  world.lens.clear();
  world.lens.splash(0.9);
  world.timer = 1.3;
  world.blast.visible = false;
  world.blast.age = 3;
  world.target = 2.6;
  world.range = 11;
  el("h1").style.opacity = "0";
  audio.reset();
}
function press(k: string) {
  if (!audio || paused || r.finished) {
    start();
    return;
  }
  if (r.press(k)) {
    world.lens.splash(0.55);
    audio.evade(k);
    prompt.hidden = true;
  }
}
const alias: Record<string, string> = {
  arrowup: "w",
  arrowdown: "s",
  arrowleft: "a",
  arrowright: "d",
};
function key(e: KeyboardEvent) {
  const k = e.key.toLowerCase();
  return alias[k] || k;
}
onkeydown = (e) => {
  if (e.repeat) {
    e.preventDefault();
    return;
  }
  const k = key(e);
  if (k === "f1") {
    e.preventDefault();
    form.hidden = !form.hidden;
    return;
  }
  if (k === "escape" && audio) {
    pause(!paused);
    return;
  }
  if (k === "m") {
    el("#mute").click();
    return;
  }
  if (["w", "s", "a", "d", " "].includes(k)) e.preventDefault();
  if (!keys.has(k)) press(k);
  keys.add(k);
};
onkeyup = (e) => {
  keys.delete(key(e));
};
onblur = () => {
  if (audio && !r.finished) pause(true);
};
el("#mute").onclick = () => {
  muted = !muted;
  if (audio) audio.master.gain.value = muted ? 0 : 0.66;
  el("#sound").setAttribute(
    "d",
    muted ? "M16 9L22 15M22 9L16 15" : "M16 8Q20 12 16 16M19 5Q26 12 19 19",
  );
  el("#mute").setAttribute("aria-label", muted ? "Unmute audio" : "Mute audio");
};
begin.onclick = start;
onpointerdown = (e) => {
  if ((e.target as Element).closest("form,#mute,#begin")) return;
  if (!audio || paused || r.finished) {
    start();
    return;
  }
  if (r.q) {
    press(
      r.q.kind !== "bear" && r.q.key === "a" && e.clientX > innerWidth / 2
        ? "d"
        : r.q.key,
    );
    return;
  }
  drag = [e.clientX, e.clientY];
};
onpointermove = (e) => {
  if (drag) {
    h = clamp((e.clientX - drag[0]) / 56);
    u = clamp((drag[1] - e.clientY) / 56);
  }
};
onpointerup = onpointercancel = () => {
  drag = undefined;
  h = u = 0;
};
for (const k of Object.keys(tune) as (keyof typeof tune)[]) {
  const label = document.createElement("label"),
    input = document.createElement("input");
  label.textContent = k;
  input.type = "range";
  input.min = String(tune[k] * 0.7);
  input.max = String(tune[k] * 1.3);
  input.step = "any";
  input.value = String(tune[k]);
  input.oninput = () => (tune[k] = +input.value);
  label.append(input);
  form.append(label);
}
function step(dt: number) {
  const old = r.d,
    t = r.clock,
    dead = r.dead;
  if (!audio) {
    r.clock += dt * 0.42;
    r.phase += dt * 0.5;
  } else {
    r.step(
      dt,
      clamp(h + Number(keys.has("d")) - Number(keys.has("a"))),
      clamp(u + Number(keys.has("w")) - Number(keys.has("s"))),
    );
    if (!dead && r.dead) {
      audio.hit(r.cause);
      world.lens.splash(0.7);
      world.lens.impact(1);
      if (r.cause !== "eagle") {
        world.school.burst(r.x, 2, 1.2);
        world.blast.fire(r.x, 2, 1.1);
      }
    }
    if (dead && r.dead && r.cause !== "eagle") r.phase += dt * 19;
    if (dead && !r.dead) {
      audio.rewind(r.submerged);
      for (const attack of world.attacks)
        if (attack.d > r.d) attack.warn = false;
      for (const p of world.school.drops) p.life = 0;
      for (const b of world.school.bodies) {
        b.air = 0;
        b.x = clamp(b.x, r.width);
      }
      world.school.update(r, 0, 0);
      world.lens.clear();
      world.flock.reset();
      for (const b of world.school.bodies) b.held = 0;
      world.blast.age = 3;
      world.blast.visible = false;
      world.timer = 1.3;
      world.range = 20;
    }
    audio.update(dt, r, r.d > 800 || u > 0 || keys.has("w"));
  }
  const delta = r.clock - t;
  if (delta > 0) world.advance(r, delta, Math.max(0, r.d - old) / delta, audio);
}
function draw() {
  world.draw(r, !audio);
  const death = el("article");
  death.style.opacity = r.dead
    ? String(
        Math.min(
          0.76,
          Math.max(0, (hold(r.cause) > 0.5 ? 0.3 : 0.51) - r.dead) * 7,
        ),
      )
    : "0";
  death.style.backgroundColor = ["pike", "bear", "crest", "eagle"].includes(
    r.cause,
  )
    ? "#100807"
    : "#afced8";
  death.style.backgroundBlendMode = "multiply";
  el("h1").style.opacity = r.finished > 9 ? "1" : "0";
  prompt.hidden = !r.q || paused;
  if (r.q) {
    const k = r.q.key;
    el("span").textContent =
      r.q.kind === "bear"
        ? touch
          ? "Tap to bank " + (k === "a" ? "left" : "right")
          : k.toUpperCase() + "　 Bank " + (k === "a" ? "left" : "right")
        : k === "a"
          ? touch
            ? "Tap left or right to bank"
            : "A　 Bank aside　 D"
          : k === "s"
            ? touch
              ? "Tap to dive"
              : "S　 Dive"
            : touch
              ? "Tap to breach"
              : "SPACE　 Breach";
    prompt.style.setProperty(
      "--left",
      Math.max(0, 1 - r.q.fraction) * 100 + "%",
    );
  }
}
let last = performance.now(),
  acc = 0;
function loop(now: number) {
  if (audio && !paused) world.adapt(now - last);
  acc += Math.min(0.55, (now - last) * 0.001);
  last = now;
  while (acc >= 1 / 60) {
    if (!paused) step(1 / 60);
    acc -= 1 / 60;
  }
  if (!paused) draw();
  else prompt.hidden = true;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
if (location.hash === "#test")
  Object.assign(window, { probe: () => ({ r, world, audio, step, draw }) });
