import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 960, height: 540 },
      hasTouch: mobile,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("GL_INVALID"))
        errors.push(m.text());
    });
    await p.goto(pathToFileURL("S-DAY.html").href + "#test");
    await p.waitForTimeout(600);
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + "/" + name + ".jpg" });
    };
    await shot(mobile ? "phone" : "entry");
    assert.deepEqual(errors, []);
    assert.equal(await p.evaluate(() => window.probe().world.sharpness), 1);
    await p.locator("#begin")[mobile ? "tap" : "click"]();
    await p.evaluate(() => {
      window.requestAnimationFrame = () => 0;
    });
    await p.waitForTimeout(200);
    const wildlife = await p.evaluate(() => {
      const { world: w, r } = window.probe();
      const s = w.school;
      function trace(dir) {
        s.reset();
        for (let i = 0; i < 60; i++)
          s.update(
            {
              clock: i / 60,
              d: i / 6,
              x: (dir * i) / 12,
              y: dir < 0 ? -1 : 0.35,
              width: r.width,
            },
            1 / 60,
            10,
          );
        return s.bodies.map((b) => [b.x, b.y, b.z, b.yaw]);
      }
      const left = trace(-1),
        right = trace(1);
      s.reset();
      for (const b of s.bodies) b.z = 18;
      const [center, rim] = s.bodies;
      Object.assign(center, { x: 0, z: 10 });
      Object.assign(rim, { x: 4, z: 10 });
      s.burst(0, 10);
      for (let i = 0; i < 30; i++)
        s.update({ clock: i / 60, d: i / 6, width: r.width }, 1 / 60, 10);
      const heights = [center.y, rim.y];
      s.reset();
      const models = w.attacks
        .filter((o) => o.bank || ["eagle", "pike"].includes(o.kind))
        .map((o) => {
          let triangles = 0,
            skinned = false;
          o.g.getObjectByName("animal")?.traverse((m) => {
            if (!m.isMesh) return;
            triangles +=
              (m.geometry.index?.count ??
                m.geometry.attributes.position.count) / 3;
            if (m.isSkinnedMesh) skinned = true;
          });
          return (
            o.g.userData.ready &&
            triangles > 10000 &&
            (o.bank ? skinned : !!o.g.userData.joint)
          );
        });
      return { left, right, heights, models };
    });
    assert.deepEqual(wildlife.left, wildlife.right);
    assert(new Set(wildlife.left.map((b) => b[3])).size > 100);
    assert(
      wildlife.heights[0] > 6 &&
        wildlife.heights[1] > 1 &&
        wildlife.heights[0] > wildlife.heights[1],
    );
    assert(wildlife.models.length >= 6 && wildlife.models.every(Boolean));
    const hunt = await p.evaluate(() => {
      const { world: w, r } = window.probe(),
        s = w.school;
      s.reset();
      w.flock.reset();
      let highest = 0,
        carried = 0,
        taken = 0;
      const still = {
        clock: 0,
        d: 60,
        x: 0,
        y: 0.33,
        width: r.width,
        next: undefined,
      };
      for (let i = 0; i < 1500; i++) {
        still.clock = i / 60;
        s.update(still, 1 / 60, 7);
        w.flock.update(still, 1 / 60, s);
        const held = s.bodies.filter((b) => b.held);
        if (held.length) taken++;
        carried = Math.max(carried, held.length);
        for (const b of held) highest = Math.max(highest, b.y);
      }
      const population = s.bodies.length;
      w.flock.reset();
      s.reset();
      return { highest, carried, taken, population };
    });
    assert(hunt.highest > 3 && hunt.taken > 60 && hunt.carried <= 3);
    assert.equal(hunt.population, 146);
    const seized = await p.evaluate(() => {
      const { world: w, r, step, draw } = window.probe();
      const saved = { d: r.d, index: r.index, x: r.x };
      const i = w.attacks.findIndex((o) => o.kind === "eagle");
      Object.assign(r, {
        d: w.attacks[i].d - 12,
        index: i,
        emerge: 0,
        jump: 0,
      });
      let near = Infinity,
        parted = 0;
      for (let n = 0; n < 600 && !r.dead; n++) {
        step(1 / 60);
        draw();
        if (r.q) {
          near = Math.min(
            near,
            w.attacks[i].g.position.distanceTo(w.cam.position),
          );
          parted = Math.max(parted, w.school.scare.force);
        }
      }
      const cause = r.cause;
      let high = 0;
      while (r.dead) {
        step(1 / 60);
        draw();
        high = Math.max(high, w.cam.position.y);
      }
      Object.assign(r, saved, { y: 0.33, cause: "" });
      w.flock.reset();
      w.school.reset();
      return { near, parted, cause, high, crowd: w.host.children[0].count };
    });
    assert.equal(seized.cause, "eagle");
    assert(seized.near < 2.2 && seized.parted > 0.8, JSON.stringify(seized));
    assert(seized.high > 12 && seized.crowd >= 1300, JSON.stringify(seized));
    const adapted = await p.evaluate(() => {
      const w = window.probe().world,
        run = (ms, n) => {
          for (let i = 0; i < n; i++) w.adapt(ms);
          return w.sharpness;
        };
      const slow = run(40, 200),
        fast = run(16, 20000);
      return { slow, fast };
    });
    assert(adapted.slow < 1 && adapted.slow >= 0.55 && adapted.fast === 1);
    const advance = async (n) =>
      p.evaluate((n) => {
        const { r, world, audio, step, draw } = window.probe();
        for (let i = 0; i < n; i++) {
          step(1 / 60);
          if (n > 180 && (r.q || r.finished || r.dead)) break;
        }
        draw();
        return {
          d: r.d,
          school: world.school.bodies.length,
          drawn: world.school.shoal.count,
          kind: r.q?.kind,
          key: r.q?.key,
          dead: r.dead,
          finished: r.finished,
          y: r.y,
          launched: world.school.launched,
          frequency: audio.filter.frequency.value,
          state: audio.ctx.state,
          cam: world.cam.position.toArray(),
          finite: world.school.bodies.every((b) =>
            Number.isFinite(b.x + b.y + b.z),
          ),
        };
      }, n);
    const groundView = async () =>
      p.evaluate(() => {
        const { world: w } = window.probe(),
          bank = w.grounds.island;
        const gl = w.renderer.getContext();
        const frame = () => {
          w.renderer.render(w.scene, w.cam);
          const buf = new Uint8Array(
            gl.drawingBufferWidth * gl.drawingBufferHeight * 4,
          );
          gl.readPixels(
            0,
            0,
            gl.drawingBufferWidth,
            gl.drawingBufferHeight,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            buf,
          );
          return buf;
        };
        const on = frame();
        bank.visible = false;
        const off = frame();
        bank.visible = true;
        w.renderer.render(w.scene, w.cam);
        let pixels = 0;
        for (let i = 0; i < on.length; i += 4)
          if (Math.abs(on[i] - off[i]) > 15) pixels++;
        assertVisible();
        function assertVisible() {
          if (pixels < 100)
            throw Error(
              "Obscured grounds " +
                w.grounds.remaining +
                "m left, pixels " +
                pixels,
            );
        }
        const project = (y) =>
          bank.localToWorld(bank.position.clone().set(0, y, 0)).project(w.cam)
            .y;
        return {
          pixels,
          size: project(8) - project(-5.5),
          distance: w.grounds.remaining,
          visible: bank.visible,
        };
      });
    const views = [];
    let state = await advance(180);
    views.push(await groundView());
    assert(
      state.finite &&
        state.cam.every(Number.isFinite) &&
        state.launched > 0 &&
        state.state === "running",
    );
    const count = async () =>
      p.evaluate(() => {
        const { world, draw } = window.probe(),
          flag = world.school.shoal.userData.ids;
        flag.value = true;
        draw();
        const gl = world.renderer.getContext(),
          w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight,
          buf = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        const counts = new Uint32Array(151);
        for (let i = 0; i < buf.length; i += 4)
          if (buf[i + 1] === 255 && !buf[i + 2]) counts[buf[i]]++;
        flag.value = false;
        draw();
        return counts.filter((n) => n >= 4).length;
      });
    const samples = [await count()];
    const population = [state.school];
    assert.equal(state.school, 150);
    assert.equal(state.drawn, state.school);
    assert.equal(await p.locator("#prompt").isVisible(), false);
    assert(Math.abs(state.y - 0.33) > 0.001);
    await p.keyboard.press("m");
    assert.equal(
      await p.evaluate(() => window.probe().audio.master.gain.value),
      0,
    );
    await p.keyboard.press("m");
    await shot(mobile ? "touchrun" : "run");
    await p.keyboard.down("a");
    state = await advance(600);
    assert.equal(state.kind, "mortar");
    await p.keyboard.down("a");
    assert((await advance(5)).kind);
    await p.keyboard.up("a");
    state = await advance(81);
    assert(state.dead);
    const beforeCut = state.school;
    await shot(mobile ? "touchdead" : "dead");
    let ticks = 0;
    while (state.dead && ticks < 31) {
      state = await advance(1);
      ticks++;
    }
    assert(ticks >= 23 && ticks <= 31 && state.d < 36 && !state.dead);
    assert.equal(
      await p.locator("article").evaluate((e) => e.style.opacity),
      "0",
    );
    assert.equal(beforeCut, state.school);
    assert(state.d >= 31 && state.d < 32);
    assert(
      await p.evaluate(() => {
        const { lens } = window.probe().world;
        return lens.wet + lens.drain + lens.concussion < 0.05;
      }),
    );
    if (mobile) {
      const session = await p.context().newCDPSession(p);
      for (const [type, x, y] of [
        ["touchStart", 150, 420],
        ["touchMove", 220, 510],
      ]) {
        await session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: [{ x, y }],
        });
      }
      await advance(18);
      assert(
        await p.evaluate(
          () => window.probe().r.x > 1 && window.probe().r.y < 0,
        ),
      );
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await advance(28);
    }
    samples.push(await count());
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
      state = await advance(1200);
      if (state.finished) break;
      if (state.dead) {
        await advance(32);
        continue;
      }
      assert(state.key, JSON.stringify(state));
      const q = await advance(27);
      assert.equal(q.school, q.drawn);
      assert(q.school <= population.at(-1));
      assert.equal(q.school, Math.max(30, 150 - Math.floor((q.d - 24) / 8)));
      population.push(q.school);
      if (q.kind === "bear" || q.kind === "crest") {
        const bank = await p.evaluate(() => {
          const { world, r } = window.probe();
          const o = world.attacks[r.index];
          return {
            side: o.bank,
            x: o.g.position.x,
            view: o.aim,
            ledge: world.ledge.position.x,
          };
        });
        assert.equal(bank.ledge, bank.side * 7.65);
        assert(Math.abs(bank.x - bank.view) < 2.6);
        assert(q.kind === "crest" || (bank.x - bank.view) * bank.side > 0);
        if (q.kind === "bear") assert.equal(q.key, bank.side < 0 ? "d" : "a");
      }
      if (q.kind === "pike") {
        await p.waitForFunction(
          () => window.probe().audio.filter.frequency.value < 500,
          undefined,
          { timeout: 3000, polling: 30 },
        );
        const low = await p.evaluate(
          () => window.probe().audio.filter.frequency.value,
        );
        assert(low < 500);
      }
      if ([174, 332, 566, 838].some((d) => Math.abs(q.d - d) < 6)) {
        views.push(await groundView());
        await shot((mobile ? "m" : "") + "approach" + Math.round(q.d));
      }
      if (!seen.has(q.kind)) {
        await shot((mobile ? "m" : "") + q.kind);
        seen.add(q.kind);
      }
      if (mobile) await p.touchscreen.tap(90, 550);
      else await p.keyboard.press(q.key === " " ? "Space" : q.key);
      assert(!(await advance(1)).kind);
      if (q.kind === "falls" && q.d < 910) {
        await advance(137);
        views.push(await groundView());
        await shot(mobile ? "mshore" : "shore");
      }
      if (["eagle", "bear", "pike"].includes(q.kind)) {
        await advance(80);
        samples.push(await count());
        if (samples.at(-1) < 80)
          await shot((mobile ? "phone" : "wide") + Math.round(q.d));
      }
    }
    {
      console.log("Sampled fish counts", samples);
      assert(samples[0] >= 80);
      assert(samples.every((n) => n > 0));
      assert(state.school === 30 && state.drawn === 30);
      console.log("Companions", population, state.school);
      assert.equal(seen.size, 8);
      assert(state.finished);
      assert.equal(state.d, 1000);
      const phase = async () =>
        p.evaluate(() => {
          const { world: w, r } = window.probe();
          const m = w.school.shoal.instanceMatrix.array;
          return {
            eggs: w.grounds.eggs.count,
            up: m[5] / Math.hypot(m[4], m[5], m[6]),
            tree: w.grounds.island.visible,
            remaining: w.grounds.remaining,
            y: r.y,
          };
        });
      assert.equal((await phase()).remaining, 0);
      assert.equal((await phase()).eggs, 0);
      await advance(180);
      const spawning = await phase();
      assert(spawning.eggs > 0 && spawning.y < 0 && spawning.up > 0.8);
      await shot(mobile ? "mspawn" : "spawn");
      await advance(180);
      await advance(150);
      const rest = await phase();
      views.push(await groundView());
      console.log("Landmark", views);
      assert(views.length >= 7);
      for (let i = 1; i < views.length; i++)
        assert(
          views[i].visible &&
            views[i].distance < views[i - 1].distance &&
            views[i].size > views[i - 1].size,
        );
      assert(rest.eggs === 240 && rest.up < -0.98 && rest.tree);
      await shot(mobile ? "mrest" : "rest");
      await advance(120);
      await p.waitForTimeout(3100);
      await shot(mobile ? "mend" : "end");
      assert.equal(await p.locator("h1").evaluate((e) => e.style.opacity), "1");
      if (mobile) await p.touchscreen.tap(120, 400);
      else await p.keyboard.press("Enter");
      const replay = await advance(2);
      assert(replay.d < 1 && replay.school === 150 && replay.drawn === 150);
      assert.equal((await phase()).eggs, 0);
      assert(replay.y < 0, "every run opens below the surface");
      const breach = await advance(100);
      assert(breach.y > 1 && (await groundView()).distance > 980);
    }
    assert.deepEqual(errors, []);
    console.log(mobile ? "touch" : "desktop", [...seen]);
    await p.close();
  }
} finally {
  await browser.close();
}
