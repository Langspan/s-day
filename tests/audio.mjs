import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { writeFileSync, readdirSync } from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 960, height: 540 },
    offline: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (/^https?:/i.test(r.url())) errors.push(r.url());
  });
  await p.goto(pathToFileURL("S-DAY.html").href + "#test");
  await p.locator("#begin").click();
  const n = await p.evaluate(async (record) => {
    const { audio: a } = window.probe();
    const meter = a.ctx.createScriptProcessor(2048, 2, 2);
    a.master.connect(meter);
    meter.connect(a.ctx.destination);
    window.tape = [];
    window.warnings = [];
    const warn = a.warn.bind(a);
    a.warn = (kind, bank, d) => {
      window.warnings.push(d);
      warn(kind, bank, d);
    };

    meter.onaudioprocess = (e) => {
      const l = e.inputBuffer.getChannelData(0),
        r = e.inputBuffer.getChannelData(1);
      const pcm = record ? new Int16Array(l.length * 2) : null;
      let sum = 0,
        side = 0,
        peak = 0;
      for (let i = 0; i < l.length; i++) {
        peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
        sum += l[i] ** 2 + r[i] ** 2;
        side += (l[i] - r[i]) ** 2;
        if (pcm) {
          pcm[2 * i] = l[i] * 32767;
          pcm[2 * i + 1] = r[i] * 32767;
        }
      }
      window.tape.push({
        peak,
        rms: Math.sqrt(sum / (l.length * 2)),
        side: Math.sqrt(side / l.length),
        pcm,
      });
    };
    await a.ready;
    return [...a.samples.values()].filter((b) => b.duration > 0.3).length;
  }, !!process.env.AUDIO_OUT);
  assert.equal(
    n,
    readdirSync("assets/audio").filter((x) => x.endsWith(".mp3")).length,
  );
  const wait = (ms) => p.waitForTimeout(ms);
  async function levels(label, ms = 420) {
    await wait(ms);
    const data = await p.evaluate(() =>
      window.tape.slice(-6).map(({ rms, peak, side }) => [rms, peak, side]),
    );
    const rms = data.reduce((v, b) => v + b[0], 0) / data.length;
    console.log(label, 20 * Math.log10(rms));
    return rms;
  }
  assert((await levels("surface", 1300)) > 0.005);
  await p.keyboard.press("m");
  assert.equal(await levels("muted", 600), 0);
  await p.keyboard.press("m");
  assert((await levels("unmuted", 530)) > 0.005);
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => window.probe().audio.ctx.state === "suspended");
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => window.probe().audio.ctx.state === "running");
  async function visit(d) {
    await p.evaluate((d) => {
      const { r, world: w } = window.probe();
      Object.assign(r, {
        index: w.attacks.findIndex((o) => o.d > d),
        x: 0,
        v: 0,
        kick: 0,
        y: d > 601 && d < 764 ? -1.65 : 0.33,
        d,
        dive: 0,
        jump: 0,
      });
      w.timer = 4.8;
      w.range = 45;
    }, d);
  }
  for (const [d, key] of [
    [112, "s"],
    [286, "d"],
    [388, "a"],
    [580, "s"],
    [651, "a"],
    [886, "Space"],
  ]) {
    await visit(d === 580 ? 567 : d - 19);
    await p.waitForFunction(
      (d) => window.probe().r.next?.d === d && !!window.probe().r.q,
      d,
      { timeout: 6000 },
    );
    await wait(360);
    await p.keyboard.press(key);
    assert.equal(await p.evaluate(() => !!window.probe().r.q), false);
    if (d === 112 || d === 651) {
      assert((await levels("underwater", 540)) > 0.002);
      assert(
        await p.evaluate(
          () => window.probe().audio.filter.frequency.value < 500,
        ),
      );
    }
    await wait(1400);
  }
  assert.deepEqual(
    await p.evaluate(() => window.warnings),
    [112, 286, 388, 580, 651, 886],
  );
  await visit(997);
  await p.waitForFunction(() => window.probe().r.finished > 0);
  const calm = await levels("stillness", 1090);
  const strings = await levels("ending", 3850);
  assert(strings > 0.006 && strings > calm);
  const summary = await p.evaluate(() => ({
    peak: Math.max(...window.tape.map((f) => f.peak)),
    stereo: Math.max(...window.tape.map((f) => f.side)),
    rate: window.probe().audio.ctx.sampleRate,
  }));
  console.log(n, "samples", summary);
  assert(summary.peak > 0.11 && summary.peak < 1 && summary.stereo > 0.01);
  if (process.env.AUDIO_OUT) {
    const pcm = await p.evaluate(() =>
      window.tape.map((f) =>
        btoa(String.fromCharCode(...new Uint8Array(f.pcm.buffer))),
      ),
    );
    writeFileSync(
      process.env.AUDIO_OUT,
      Buffer.concat(pcm.map((s) => Buffer.from(s, "base64"))),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
