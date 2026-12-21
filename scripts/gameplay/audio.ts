import type { Run } from "../core/run";

declare const S_DAY_AUDIO: Record<string, string>;
const jitter = (min: number, max: number) => min + Math.random() * (max - min);
const limit = (x: number) => Math.max(-1, Math.min(1, x));
type Voice = {
  pan?: number;
  to?: number;
  delay?: number;
  rate?: number;
  offset?: number;
  duration?: number;
  attack?: number;
  release?: number;
  cutoff?: number;
  band?: [number, number, number];
  direct?: boolean;
  dry?: boolean;
};

export class AudioEngine {
  ctx = new AudioContext();
  master = this.ctx.createGain();
  filter = this.ctx.createBiquadFilter();
  private mix = this.ctx.createGain();
  private canyon = this.ctx.createConvolver();
  private samples = new Map<string, AudioBuffer>();
  private voices = new Map<AudioBufferSourceNode, GainNode>();
  private layers = new Map<string, GainNode>();
  private underwater = false;
  private airborne = false;
  private ending = false;
  private breath = 0;
  private wake = 0;
  private reprise = 0;
  private lastBreath = 0;
  private lastWarning = 0;
  private concussion = 0;
  dread = 0;
  private climax = false;
  private loaded = false;
  readonly ready: Promise<void>;
  constructor() {
    const c = this.ctx;
    this.master.gain.value = 0.66;
    this.master.connect(c.destination);
    const limiter = c.createWaveShaper();
    limiter.curve = Float32Array.from({ length: 4097 }, (_, i) =>
      Math.tanh((i / 2048 - 1) * 2.1),
    );
    this.mix.gain.value = 0.5;
    this.mix.connect(limiter).connect(this.master);
    this.filter.frequency.value = 15400;
    this.filter.Q.value = -4;
    this.filter.connect(this.mix);
    const tail = c.createBuffer(
      2,
      Math.floor(c.sampleRate * 1.64),
      c.sampleRate,
    );
    for (let ear = 0; ear < 2; ear++) {
      const y = tail.getChannelData(ear);
      let low = 0;
      for (let i = 0; i < y.length; i++) {
        const t = i / c.sampleRate;
        low = 0.72 * low + 0.28 * jitter(-1, 1);
        y[i] =
          low * Math.exp(-4.8 * t) * Math.min(1, Math.max(0, (t - 0.055) * 14));
      }
    }
    this.canyon.buffer = tail;
    const wet = c.createGain();
    wet.gain.value = 0.23;
    this.canyon.connect(wet).connect(this.filter);
    this.ready = Promise.all(
      Object.entries(S_DAY_AUDIO).map(async ([name, data]) => {
        const raw = Uint8Array.from(atob(data), (s) => s.charCodeAt(0));
        this.samples.set(name, await c.decodeAudioData(raw.buffer));
      }),
    ).then(() => {
      this.loaded = true;
      this.loop("river", 0.87, -0.29);
      this.loop("whitewater", 0.97, 0.34);
      this.loop("shallows", 1.09, -0.12);
      this.loop("deep", 0.76, 0.06, true);
      this.loop("swell", 0.56, -0.14, true);
      if (!this.ending) this.opening();
    });
  }

  private loop(name: string, rate: number, pan: number, direct = false) {
    const src = this.ctx.createBufferSource(),
      gain = this.ctx.createGain(),
      p = this.ctx.createStereoPanner();
    src.buffer = this.samples.get(name)!;
    src.loop = true;
    src.playbackRate.value = rate;
    p.pan.value = pan;
    gain.gain.value = 0;
    src
      .connect(gain)
      .connect(p)
      .connect(direct ? this.mix : this.filter);
    src.start();
    this.layers.set(name, gain);
  }

  private level(name: string, level: number, fade: number) {
    const g = this.layers.get(name);
    if (g) g.gain.setTargetAtTime(level, this.ctx.currentTime, fade);
  }

  private play(name: string, level: number, o: Voice = {}) {
    const buffer = this.samples.get(name);
    if (!buffer) return;
    if (this.master.gain.value === 0) return;
    const c = this.ctx,
      t = c.currentTime + (o.delay ?? 0),
      rate = o.rate ?? 1,
      offset = o.offset ?? 0;
    const duration = Math.min(
      o.duration ?? Infinity,
      (buffer.duration - offset) / rate,
    );
    const s = c.createBufferSource(),
      g = c.createGain(),
      p = c.createStereoPanner();
    s.buffer = buffer;
    s.playbackRate.value = rate;
    const attack = Math.min(o.attack ?? 0.006, duration * 0.48);
    const release = Math.min(o.release ?? 0.065, duration - attack);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.setValueAtTime(level, t + duration - release);
    g.gain.linearRampToValueAtTime(0, t + duration);
    let node: AudioNode = s;
    if (o.band || o.cutoff) {
      const f = c.createBiquadFilter();
      if (o.band) {
        f.type = "bandpass";
        f.Q.value = o.band[2];
        f.frequency.setValueAtTime(o.band[0], t);
        f.frequency.exponentialRampToValueAtTime(o.band[1], t + duration);
      } else {
        f.frequency.value = o.cutoff!;
        f.Q.value = -4;
      }
      node = node.connect(f);
    }
    p.pan.setValueAtTime(limit(o.pan ?? 0), t);
    if (o.to !== undefined)
      p.pan.linearRampToValueAtTime(limit(o.to), t + duration);
    node
      .connect(g)
      .connect(p)
      .connect(o.direct ? this.mix : this.filter);
    if (!o.direct && !o.dry) p.connect(this.canyon);
    this.voices.set(s, g);
    s.onended = () => {
      this.voices.delete(s);
    };
    s.start(t, offset);
    s.stop(t + duration);
  }

  private hush() {
    const now = this.ctx.currentTime;
    for (const [s, g] of this.voices) {
      g.gain.cancelAndHoldAtTime(now);
      g.gain.linearRampToValueAtTime(0, now + 0.024);
      s.stop(now + 0.025);
    }
    this.voices.clear();
  }

  private opening() {
    this.play("foam", 0.57, { rate: 0.84, pan: -0.4, to: 0.22 });
    this.play("brass", 0.16, {
      rate: 0.5,
      attack: 1.25,
      duration: 8,
      release: 4,
    });
    this.play("tremolo", 0.115, { delay: 2.5, rate: 0.75, release: 2 });
    this.incoming(0.32, 0.4);
  }

  reset() {
    this.hush();
    this.ending = this.airborne = this.underwater = false;
    this.breath = 1.65;
    this.wake = 0.7;
    this.reprise = 15;
    this.climax = false;
    this.concussion = this.dread = 0;
    this.lastWarning = 0;
    if (this.loaded) this.opening();
  }

  private spray(pan: number, level: number, delay = 0) {
    const slap = Math.random() < 0.5;
    this.play(slap ? "slap" : "splash", level, {
      pan,
      delay,
      offset: slap ? 0.408 : 0.35,
      rate: jitter(0.68, 1.12),
    });
  }

  private gasp(strong: boolean) {
    const index = (this.lastBreath + Math.floor(jitter(1, 4))) % 4;
    this.lastBreath = index;
    this.play(
      ["gasp", "pant", "inhale", "breath"][index],
      strong ? 0.48 : 0.245,
      { rate: jitter(1.01, 1.28), pan: jitter(-0.09, 0.09), dry: true },
    );
    this.breath = strong ? jitter(1.65, 3.1) : jitter(3.4, 6.1);
  }

  incoming(pan: number, duration = 1.08) {
    const pitch = jitter(920, 1470);
    this.play("whitewater", 3.1, {
      offset: jitter(1, 9),
      duration,
      attack: duration * 0.46,
      release: duration * 0.48,
      pan: -pan,
      to: pan,
      band: [pitch * 1.22, pitch * 0.51, 12],
    });
    this.play("foam", 0.65, {
      rate: 1.05,
      pan: -pan,
      to: pan,
      attack: duration * 0.46,
      duration,
      release: duration * 0.4,
      band: [3500, 400, 1.2],
    });
  }

  distant(pan: number, range: number) {
    this.play("cannon", 0.3 * (1 - range / 260), {
      pan,
      offset: 0.041,
      delay: range / 240,
      rate: jitter(0.55, 0.8),
      cutoff: jitter(420, 900),
    });
  }

  blast(pan: number, close = false) {
    const weight = close ? 1 : jitter(0.49, 0.86);
    this.concussion = weight;
    this.play("cannon", weight * 1.32, {
      pan,
      offset: 0.041,
      rate: close ? 0.82 : jitter(0.73, 1.25),
      cutoff: close ? 12500 : jitter(1900, 7800),
    });
    this.play("thunder", weight * 0.84, {
      pan: pan * 0.67,
      offset: 0.39,
      rate: jitter(0.58, 0.96),
      delay: 0.053,
      duration: 3.9,
      release: 2.6,
    });
    this.play("foam", weight * 0.76, {
      pan,
      rate: jitter(0.89, 1.27),
      delay: 0.13,
      attack: 0.13,
      release: 0.87,
    });
    this.spray(pan, weight * 0.5, 0.27);
  }

  warn(kind: string, bank: number, d: number) {
    if (kind === "eagle") {
      const side = d === 224 ? -1 : 1;
      this.play("eagle", 0.39, {
        pan: side * 0.76,
        to: side * 0.14,
        rate: jitter(0.88, 1.07),
        offset: d === 439 ? 0.71 : 0,
      });
    } else if (bank) {
      this.play(d === 388 ? "growl" : "roar", 0.72, {
        pan: bank * 0.78,
        to: bank * 0.47,
        rate: jitter(0.84, 1.04),
      });
    } else if (kind === "mortar") this.incoming(jitter(-0.42, 0.42), 2.12);
    else if (kind === "depth")
      this.play("swell", 0.66, {
        rate: 1.22,
        attack: 1.02,
        duration: 2.5,
        release: 0.68,
      });
    else if (kind === "pike")
      this.play("rumble", 0.36, {
        offset: 0.74,
        duration: 1.75,
        rate: 0.64,
        pan: d === 651 ? -0.6 : 0.6,
        attack: 0.49,
        release: 0.95,
        direct: true,
        cutoff: 245,
      });
  }

  private approach(kind: string, d: number, bank: number) {
    if (kind === "eagle") {
      const side = d === 224 ? -1 : 1;
      for (let i = 0; i < 2; i++)
        this.play("whitewater", 0.89, {
          offset: 4 + i,
          delay: i * 0.32,
          pan: side * 0.42,
          to: -side * 0.53,
          band: [1600, 185, 1.2],
          attack: 0.11,
          duration: 0.36,
          release: 0.24,
        });
    } else if (kind === "pike")
      this.play("plunge", 0.27, {
        offset: 1,
        rate: 0.54,
        attack: 0.29,
        release: 0.4,
        direct: true,
        pan: d < 700 ? -0.69 : 0.69,
        to: 0,
        duration: 0.88,
      });
    else if (kind === "depth") this.spray(0.09, 0.76);
    else if (kind === "bear" || kind === "crest")
      this.play("huff", 0.39, {
        pan: bank * 0.64,
        offset: jitter(0.21, 0.52),
        rate: jitter(0.72, 0.88),
        cutoff: 2200,
      });
  }

  pass(kind: string, pan: number) {
    if (kind === "depth") {
      this.play("cannon", 1.25, {
        rate: 0.51,
        offset: 0.038,
        cutoff: 340,
        direct: true,
      });
      this.play("deep", 1.03, {
        offset: jitter(0.1, 1),
        duration: 2.3,
        release: 1.27,
        rate: 0.54,
        direct: true,
      });
    } else if (kind === "pike") {
      this.play("swell", 1.04, {
        offset: 1,
        pan,
        to: -pan,
        rate: 1.55,
        duration: 0.98,
        release: 0.49,
        direct: true,
      });
      this.play("plunge", 0.45, {
        offset: 0.88,
        pan,
        to: -pan,
        rate: 1.15,
        cutoff: 1700,
        direct: true,
      });
    } else if (kind === "wire" || kind === "falls")
      this.play("foam", 0.58, { rate: 0.87, pan });
    else this.spray(pan, 0.87);
  }

  evade(key: string) {
    if (key === "s") return;
    this.spray(key === "a" ? 0.51 : key === "d" ? -0.51 : 0, 0.48);
  }

  hit(cause: string) {
    this.hush();
    if (["mine", "mortar", "depth"].includes(cause)) this.blast(0, true);
    else {
      this.play("swell", 1.2, {
        offset: 1.2,
        rate: 0.83,
        duration: 0.53,
        release: 0.18,
        direct: true,
        cutoff: 290,
      });
      this.spray(0.1, 0.91);
    }
    this.play("plunge", 0.69, {
      offset: 1.01,
      duration: 0.52,
      release: 0.24,
      rate: 0.71,
      direct: true,
    });
  }

  rewind(deep: boolean) {
    this.hush();
    this.lastWarning = 0;
    this.airborne = false;
    this.underwater = deep;
    if (!deep) this.gasp(true);
  }

  private score(d: number) {
    const climax = d > 800;
    const rate = climax ? 0.75 : 0.5;
    this.play("brass", climax ? 0.2 : 0.095, {
      rate,
      duration: 7.8,
      attack: 2.1,
      release: 3.8,
    });
    this.play("tremolo", climax ? 0.21 : 0.1, {
      rate: 0.75,
      delay: 1.5,
      attack: 1.45,
      release: 2.1,
    });
    if (climax) {
      for (let i = 0; i < 10; i++) {
        this.play(i % 2 ? "snare2" : "snare3", 0.035 + 0.006 * i, {
          delay: 3.2 + i * 0.14 + jitter(0, 0.014),
          rate: jitter(0.81, 0.92),
          pan: -0.24,
        });
      }
    }
    this.reprise = climax ? 8.8 : jitter(17, 27);
  }

  update(dt: number, r: Run, hard: boolean) {
    const end = !!r.finished,
      deep = r.submerged,
      now = this.ctx.currentTime;
    const danger = !!r.q,
      falls = r.d > 800,
      rapids = r.d > 232 && r.d < 580;
    this.concussion *= Math.exp(-dt * 3.5);
    const quiet =
      (r.dead ? 0.12 : danger ? 0.47 : deep ? 0.34 : 1) *
      (1 - this.concussion * 0.89) *
      (1 - this.dread * (danger ? 0 : 0.62));
    this.filter.frequency.setTargetAtTime(
      r.dead ? 285 : deep ? 315 : danger ? 4600 : 15500 - 10500 * this.dread,
      now,
      0.042,
    );
    this.level("river", end ? 0.036 : quiet * (hard ? 0.41 : 0.286), 0.1);
    this.level(
      "whitewater",
      end ? 0 : quiet * (falls ? 0.63 : rapids ? 0.47 : 0.295),
      0.19,
    );
    this.level(
      "shallows",
      end ? (r.finished > 6 ? 0.21 : 0.025) : quiet * 0.16,
      0.17,
    );
    this.level(
      "deep",
      end ? 0.026 : deep && !r.dead ? (danger ? 0.31 : 0.65) : 0,
      0.08,
    );
    this.level(
      "swell",
      deep && !end && !r.dead ? (danger ? 0.126 : 0.21) : 0,
      0.115,
    );
    if (end) {
      if (!this.ending) {
        this.ending = true;
        this.hush();
        this.play("strings", 0.24, {
          delay: 1.51,
          rate: 0.75,
          direct: true,
          attack: 2,
          release: 4,
        });
        this.play("violin", 0.14, {
          delay: 3.52,
          rate: 2 / 3,
          direct: true,
          attack: 3,
          release: 5.1,
        });
        this.play("strings", 0.14, {
          delay: 7.22,
          rate: 0.5,
          direct: true,
          attack: 2.8,
          release: 7,
        });
      }
      return;
    }
    if (r.dead) return;
    if (danger && this.lastWarning !== r.next.d) {
      this.lastWarning = r.next.d;
      this.approach(r.next.kind, r.next.d, r.next.bank);
    }
    if (deep !== this.underwater) {
      this.underwater = deep;
      if (deep)
        this.play("plunge", 0.63, {
          offset: jitter(0, 0.86),
          cutoff: 1750,
          direct: true,
          rate: jitter(0.52, 0.91),
          duration: 1.74,
          release: 1.06,
        });
      else {
        this.play("foam", 0.62, { rate: 1.28, release: 1.1 });
        this.gasp(true);
      }
    }
    if (this.airborne && !r.jump && !deep) this.spray(0.12, 0.69);
    if (!this.airborne && r.jump && !deep) this.gasp(true);
    this.airborne = !!r.jump;
    if (deep || danger) return;
    if ((this.reprise -= dt) <= 0 || (falls && !this.climax)) this.score(r.d);
    this.climax = falls;
    if ((this.breath -= dt) <= 0) this.gasp(hard || rapids);
    if ((this.wake -= dt) <= 0) {
      const pan = jitter(-0.89, 0.89);
      this.play("shallows", jitter(0.21, 0.43), {
        offset: jitter(0.3, 9),
        rate: jitter(0.84, 1.31),
        duration: 0.83,
        attack: 0.13,
        release: 0.45,
        pan,
        to: pan * 0.4,
      });
      this.wake = jitter(0.53, 1.8);
    }
  }
}
