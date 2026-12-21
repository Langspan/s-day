import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await p.goto(pathToFileURL("S-DAY.html").href + "#test");
  await p.locator("#begin").click();
  await p.evaluate(() => {
    const { audio } = window.probe();
    const warn = audio.warn.bind(audio);
    audio.warn = (kind, bank, d) => {
      window.stats.warnings.push(d);
      warn(kind, bank, d);
    };
    window.stats = {
      warnings: [],
      frames: 0,
      start: performance.now(),
      min: Infinity,
      pin: 0,
    };
    function frame() {
      const { r, world } = window.probe(),
        s = window.stats;
      s.frames++;
      if (r.d > 110 && r.d < 155) {
        s.min = Math.min(
          s.min,
          Math.hypot(world.cam.position.x - 2, 135 - r.d),
        );
        s.pin = Math.max(s.pin, r.pin);
      }
      if (r.dead && !s.deadAt) s.deadAt = performance.now();
      if (s.deadAt && !r.dead && !s.cut) s.cut = performance.now() - s.deadAt;
      requestAnimationFrame(frame);
    }
    frame();
  });
  await p.waitForFunction(() => window.stats.cut > 0);
  for (const key of ["d", "s"]) {
    await p.waitForFunction(() => window.probe().r.q);
    await p.keyboard.press(key);
  }
  await p.waitForFunction(() => window.probe().r.d >= 151);
  const stats = await p.evaluate(() => ({
    ...window.stats,
    fps:
      (window.stats.frames * 1000) / (performance.now() - window.stats.start),
  }));
  console.log("Real-time smoke", stats);
  assert.deepEqual(
    stats.warnings.filter((d) => d <= 112),
    [46, 46, 112],
  );
  assert(
    stats.min > 1.9 && stats.pin < 0.41 && stats.cut >= 350 && stats.cut < 700,
  );
} finally {
  await browser.close();
}
