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
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(pathToFileURL("S-DAY.html").href + "#test");
    await p.waitForTimeout(600);
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + "/" + name + ".jpg" });
    };
    await shot(mobile ? "phone" : "entry");
    assert.deepEqual(errors, []);
    await p.locator("#begin")[mobile ? "tap" : "click"]();
    await p.evaluate(() => {
      window.requestAnimationFrame = () => 0;
    });
    await p.waitForTimeout(200);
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
    let state = await advance(180);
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
      if (q.kind === "pike") {
        await p.waitForTimeout(230);
        const low = await p.evaluate(
          () => window.probe().audio.filter.frequency.value,
        );
        assert(low < 500);
      }
      if (!seen.has(q.kind)) {
        await shot((mobile ? "m" : "") + q.kind);
        seen.add(q.kind);
      }
      if (mobile) await p.touchscreen.tap(90, 550);
      else await p.keyboard.press(q.key === " " ? "Space" : q.key);
      assert(!(await advance(1)).kind);
      if (["eagle", "bear", "pike"].includes(q.kind)) {
        const after = await advance(80);
        samples.push(await count());
        if (samples.at(-1) < 90) {
          console.log("sparse", after.d, after.y);
          await shot("sparse" + Math.floor(after.d));
        }
      }
    }
    {
      console.log("Sampled fish counts", samples);
      assert(samples[0] >= 80 && samples.every((n) => n >= 80));
      assert.equal(seen.size, 8);
      assert(state.finished);
      await advance(180);
      await advance(180);
      await advance(180);
      await p.waitForTimeout(3100);
      await shot(mobile ? "mend" : "end");
      assert.equal(await p.locator("h1").evaluate((e) => e.style.opacity), "1");
      if (mobile) await p.touchscreen.tap(120, 400);
      else await p.keyboard.press("Enter");
      assert((await advance(2)).d < 1);
    }
    assert.deepEqual(errors, []);
    console.log(mobile ? "touch" : "desktop", [...seen]);
    await p.close();
  }
} finally {
  await browser.close();
}
