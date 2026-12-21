export class AudioEngine {
  ctx = new AudioContext();
  master = this.ctx.createGain();
  filter = this.ctx.createBiquadFilter();
  bed = this.ctx.createGain();
  noise = this.ctx.createBuffer(
    1,
    this.ctx.sampleRate * 3,
    this.ctx.sampleRate,
  );
  beat = 0;
  breath = 0;
  tick = 0;
  quiet = false;
  end = false;
  constructor() {
    const c = this.ctx;
    this.master.gain.value = 0.66;
    this.master.connect(c.destination);
    this.filter.connect(this.master);
    this.bed.connect(this.filter);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    for (const f of [180, 1700, 5500]) {
      const b = c.createBufferSource(),
        lp = c.createBiquadFilter(),
        g = c.createGain();
      b.buffer = this.noise;
      b.loop = true;
      lp.frequency.value = f;
      g.gain.value = f === 180 ? 0.64 : f === 1700 ? 0.12 : 0.035;
      b.connect(lp).connect(g).connect(this.bed);
      b.start(0, Math.random());
    }
  }
  sound(
    hz: number,
    to: number,
    duration: number,
    level: number,
    type: OscillatorType | "noise" = "sine",
    delay = 0,
    attack = 0.015,
    bypass = false,
  ) {
    const c = this.ctx,
      t = c.currentTime + delay,
      g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    g.connect(bypass ? this.master : this.filter);
    if (type === "noise") {
      const s = c.createBufferSource(),
        f = c.createBiquadFilter();
      s.buffer = this.noise;
      f.type = "bandpass";
      f.Q.value = 1.2;
      f.frequency.setValueAtTime(hz, t);
      f.frequency.exponentialRampToValueAtTime(to, t + duration);
      s.connect(f).connect(g);
      s.start(t);
      s.stop(t + duration);
    } else {
      const s = c.createOscillator();
      s.type = type;
      s.frequency.setValueAtTime(hz, t);
      s.frequency.exponentialRampToValueAtTime(to, t + duration);
      s.connect(g);
      s.start(t);
      s.stop(t + duration);
    }
  }
  blast() {
    this.sound(134, 26, 1.6, 0.93);
    this.sound(440, 60, 1.3, 1.5, "noise");
    this.sound(4400, 750, 2, 0.46, "noise", 0.12, 0.16);
  }
  pant() {
    this.sound(680, 2100, 0.49, 0.29, "noise", 0, 0.18);
    this.sound(1400, 420, 0.74, 0.34, "noise", 0.34, 0.075);
    this.sound(156, 85, 0.55, 0.045, "triangle", 0.36);
  }
  update(
    dt: number,
    deep: boolean,
    slow: boolean,
    end: boolean,
    hard: boolean,
  ) {
    const t = this.ctx.currentTime;
    if (this.quiet && !deep && !end) this.pant();
    this.quiet = deep;
    this.filter.frequency.setTargetAtTime(
      end ? 60 : deep ? 245 : slow ? 660 : 14600,
      t,
      0.045,
    );
    this.bed.gain.setTargetAtTime(end ? 0.015 : hard ? 1.65 : 1, t, 0.1);
    if (end && !this.end) {
      for (const f of [110, 164.8, 220, 261.63, 329.63, 493.88])
        for (const a of [1, 1.004])
          this.sound(f * a, f * a, 19, 0.032, "triangle", 1.4, 3, true);
    }
    this.end = end;
    if (end) return;
    if ((this.breath -= dt) < 0 && !deep) {
      this.pant();
      this.breath = hard ? 1.14 : 2.36;
    }
    if ((this.beat -= dt) > 0) return;
    this.beat = 0.216;
    const i = this.tick++,
      root = [73.42, 58.27, 65.41, 55][(i >> 4) % 4];
    if (deep) {
      this.sound(49, 45, 1.7, 0.085, "sine", 0, 0.35);
      return;
    }
    if (slow) this.sound(88, 40, 0.36, 0.31);
    const f = root * [4, 3, 4, 6, 4, 3, 4, 4.75][i % 8];
    for (const a of [1, 1.008])
      this.sound(f * a, f * a, 0.42, 0.023, "sawtooth", 0, 0.05);
    if (i % 4 === 0) {
      this.sound(98, 36, 0.54, 0.36);
      for (const a of [1, 1.5, 2, 3])
        this.sound(root * a, root * a, 1.65, 0.045, "sawtooth", 0, 0.24);
    }
    if (i % 4 === 2 || i % 16 > 12)
      for (let j = 0; j < 3; j++)
        this.sound(3100, 580, 0.19, 0.1, "noise", j * 0.04);
  }
}
