import * as T from "three";
import { Run, events, obstacles, tune } from "../core/run";
import { river, wakes, bedLight, wakeSlots } from "./water";
import { SchoolSystem } from "./school";
import { part, boulder, predator, obstacle } from "./models";
import { AudioEngine } from "./audio";
import { SpawningGrounds } from "./grounds";
import { finishDistance, hold } from "../core/run";
import { beat, poseBear } from "./predators";
import { stone, gravelBed, sunlight } from "./textures";
import { Blast } from "./blast";
import { Falls } from "./falls";
import { Flock } from "./flock";
import { Lens } from "./lens";
import { forest, scrolling, wrap, vista, ashore } from "./forest";
import { Host } from "./host";
import { channel, openness, rise, shore } from "../core/valley";
export class HazardDirector {
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(68, 1, 0.035, finishDistance + 100);
  renderer = new T.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  floor = gravelBed(46, 96);
  grounds = new SpawningGrounds();
  school = new SchoolSystem(this.scene);
  sky = new T.TextureLoader().load("RIVER_URL");
  water = river(this.sky);
  trails = wakes(this.water, this.school.shoal);
  blast = new Blast(this.water.uniforms.noiseMap.value);
  scroll = { value: 0 };
  lens = new Lens(this.water.uniforms.waves.value);
  trees = forest(this.scroll);
  host = new Host(this.water.uniforms);
  barrage = Array.from(
    { length: 5 },
    () => new Blast(this.water.uniforms.noiseMap.value),
  );
  creep = Array.from(
    { length: 3 },
    () => new Blast(this.water.uniforms.noiseMap.value),
  );
  dread = 0;
  private gaze = 0;
  private salvo = 0.2;
  flock = new Flock();
  sun = new T.DirectionalLight(0xffe3bd, 3.1);
  sharpness = 1;
  private pace = 16;
  private settle = 0;
  fog = new T.FogExp2(0xaebfc1, 0.039);
  back = new T.Mesh(
    new T.CylinderGeometry(85, 85, 510, 128, 1, true),
    new T.MeshBasicMaterial({ map: this.sky, fog: false }),
  );
  haze = { value: new T.Color() };
  dry = { value: 1 };
  terrain = new T.InstancedMesh(boulder(2), this.basalt("bed"), 1500);
  banks = new T.InstancedMesh(
    boulder(5),
    this.basalt("banks", wrap * 3, ashore),
    690,
  );
  skerries = new T.InstancedMesh(
    boulder(5),
    this.basalt(
      "skerries",
      wrap * 3,
      `instanceMatrix[3].x*widening(offset+away)/${channel}`,
      "-7.*(1.-openness(offset+away))",
    ),
    54,
  );
  objects = obstacles.map((o) => ({ ...o, g: obstacle(o.kind) }));
  attacks = events.map((e) => ({
    ...e,
    g: ["bear", "crest", "eagle", "pike"].includes(e.kind)
      ? predator(e.kind)
      : obstacle(e.kind),
    warn: false,
    hit: false,
    aim: 0,
    progress: 0,
    past: 0,
    beats: 0,
  }));
  shadow = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.53,
      color: 0x071112,
    }),
  );
  ring = new T.Mesh(
    new T.RingGeometry(0.94, 1, 64),
    new T.MeshBasicMaterial({
      color: 0xdbe9ea,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  fall = new Falls(this.water.uniforms);
  ledge = new T.Group();
  obj = new T.Object3D();
  timer = 0.5;
  target = 3;
  range = 14;
  flash = new T.PointLight(0xff9c4d, 0, 16);
  constructor() {
    const s = this.scene;
    const panorama = this.back.geometry.attributes.uv;
    for (let i = 0; i < panorama.count; i++)
      panorama.setXY(
        i,
        0.5 - (panorama.getX(i) - 0.5) * 2.37,
        panorama.getY(i) * 3.72 - 1.36,
      );
    this.sky.wrapS = T.MirroredRepeatWrapping;
    this.back.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.094,.127,.159),smoothstep(.91,1.09,vMapUv.y));",
      );
    };
    this.back.material.side = T.BackSide;
    this.sky.colorSpace = T.SRGBColorSpace;
    s.fog = this.fog;
    this.back.material.depthWrite = false;
    this.back.renderOrder = -5;
    s.add(this.grounds, this.blast);
    s.add(this.floor, this.trails);
    bedLight(this.floor, this.water, this.scroll);
    s.add(
      this.water.mesh,
      this.back,
      this.terrain,
      this.banks,
      this.skerries,
      this.trees,
      this.host,
      ...this.barrage,
      ...this.creep,
      this.flock,
      this.fall,
      this.shadow,
      this.ring,
      this.flash,
    );
    const ledgeRock = boulder(5);
    for (let i = 0; i < 20; i++) {
      const shelf = part(
        this.ledge,
        0x44453e,
        1.1 + (i % 5) * 1.24,
        -1.62,
        Math.floor(i / 5) * 1.6 - 2.3,
        1.64,
        1.74,
        1.85,
        ledgeRock,
      );
      shelf.rotation.y = i * 31;
      shelf.material.map = stone;
      shelf.material.color.set(0xa3a9a8);
      shelf.castShadow = shelf.receiveShadow = true;
    }
    for (let i = 0; i < 8; i++) {
      const slab = part(
        this.ledge,
        0xc9c6b8,
        0.7 + (i % 4) * 1.1,
        -0.89,
        Math.floor(i / 4) * 2 - 1,
        1.64,
        0.93,
        1.84,
        ledgeRock,
      );
      slab.rotation.y = i * 1.7;
      slab.material.map = stone;
      slab.material.bumpMap = stone;
      slab.material.bumpScale = 2;
      slab.castShadow = slab.receiveShadow = true;
    }
    s.add(this.ledge);
    for (const m of [this.terrain, this.banks, this.skerries])
      m.frustumCulled = false;
    for (const m of [this.terrain, this.banks, this.skerries, this.floor])
      m.receiveShadow = true;
    this.shadow.rotation.x = this.ring.rotation.x = -Math.PI / 2;
    this.shadow.scale.set(2.3, 0.68, 1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.normalBias = 0.035;
    sun.shadow.bias = -0.0006;
    Object.assign(sun.shadow.camera, {
      left: -13,
      right: 13,
      top: 13,
      bottom: -13,
      near: 1,
      far: 60,
    });
    s.add(sun, sun.target, new T.HemisphereLight(0xcfe2f2, 0x46565a, 1.75));
    for (const o of [...this.objects, ...this.attacks]) s.add(o.g);
    this.scatter(this.terrain, false);
    this.scatter(this.banks, true);
    this.strew();
    document.body.prepend(this.renderer.domElement);
    onresize = () => {
      this.cam.aspect = innerWidth / innerHeight;
      this.renderer.setPixelRatio(
        Math.min(
          devicePixelRatio,
          1.45,
          Math.sqrt(2100000 / innerWidth / innerHeight),
        ) * this.sharpness,
      );
      this.renderer.setSize(innerWidth, innerHeight);
      const size = this.renderer.getDrawingBufferSize(new T.Vector2());
      this.lens.resize(size.x, size.y);
    };
    window.dispatchEvent(new Event("resize"));
  }
  private basalt(key: string, length = wrap, stay?: string, sink?: string) {
    const material = new T.MeshStandardMaterial({ roughness: 0.62 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.rockFace = { value: stone };
      shader.uniforms.haze = this.haze;
      shader.uniforms.dry = this.dry;
      shader.uniforms.waves = this.water.uniforms.waves;
      shader.vertexShader =
        "varying vec3 facet,grit;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n grit=(instanceMatrix*vec4(transformed,1.)).xyz; facet=mat3(instanceMatrix)*normal;",
        );
      shader.fragmentShader =
        "uniform float dry;uniform vec3 haze;uniform sampler2D waves,rockFace;varying vec3 facet,grit;\n" +
        shader.fragmentShader
          .replace(
            "#include <fog_fragment>",
            "gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.05,.125,.115),dry*.86*(1.-smoothstep(-1.5,.04,grit.y)));gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.62));",
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
vec3 up=normalize(facet),side=pow(abs(up),vec3(4.));side/=side.x+side.y+side.z;
vec3 face=texture2D(rockFace,grit.zy*.27).rgb*side.x+texture2D(rockFace,grit.xz*.27).rgb*side.y+texture2D(rockFace,grit.xy*.27).rgb*side.z;
float dapple=texture2D(waves,grit.xz*.09+grit.y*.07).b;
float moss=smoothstep(.5,.92,up.y+dapple*.5-.2)*smoothstep(.34,.9,grit.y);
float damp=1.-smoothstep(.12,.5,grit.y+dapple*.3);
diffuseColor.rgb*=.12+7.4*face*(.55+.8*dapple);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.072,.025)*(.5+dapple*1.4),moss*.85);
diffuseColor.rgb*=1.-.52*damp;`,
          );
    };
    scrolling(material, this.scroll, key, length, stay, sink);
    return material;
  }
  private scatter(mesh: T.InstancedMesh, bank: boolean) {
    const a = this.obj,
      tone = new T.Color(),
      rand = Math.random;
    for (let i = 0; i < mesh.count; i++) {
      const k = bank ? 0.8 + rand() ** 1.6 * 2.7 : 0.07 + rand() ** 2.4 * 0.52;
      a.position.set(
        bank
          ? (i % 2 ? 1 : -1) * (12.3 + rand() ** 1.3 * 7 + k * 0.6)
          : rand() * 24 - 12,
        bank ? -1.7 + rand() * 0.6 : -3.58,
        -rand() * wrap * (bank ? 3 : 1),
      );
      a.scale.set(k * 1.25, k * (bank ? 0.7 + rand() * 0.5 : 0.62), k * 1.12);
      a.rotation.set(i, i * 4, i * 0.37);
      a.updateMatrix();
      mesh.setMatrixAt(i, a.matrix);
      mesh.setColorAt(
        i,
        tone.setHSL(0.08 + rand() * 0.06, 0.1, 0.13 + rand() * 0.17),
      );
    }
  }
  private strew() {
    const a = this.obj,
      tone = new T.Color();
    for (let i = 0; i < this.skerries.count; i++) {
      const k = 1.1 + ((i * 0.618) % 1) ** 2 * 3.2;
      a.position.set(
        (i % 2 ? 1 : -1) * channel * (0.32 + 0.62 * ((i * 0.7549) % 1)),
        -0.55 * k,
        (-i * wrap * 3) / this.skerries.count,
      );
      a.scale.set(k * 1.5, k, k * 1.2);
      a.rotation.set(i, i * 4, i * 0.37);
      a.updateMatrix();
      this.skerries.setMatrixAt(i, a.matrix);
      this.skerries.setColorAt(i, tone.setHSL(0.1, 0.1, 0.2));
    }
  }
  private bombard(r: Run, dt: number, speed: number, a?: AudioEngine) {
    const open = openness(r.d);
    for (const b of this.barrage) b.step(dt, speed);
    this.salvo -= dt;
    if (this.salvo > 0 || open < 0.35 || r.submerged || this.dread > 0.02)
      return;
    const spare = this.barrage.find((b) => b.age > 1.64);
    if (!spare) return;
    const z = 38 + Math.random() * 115,
      x = (Math.random() * 2 - 1) * (shore(r.d + z) - 8);
    spare.fire(x, z, 1.3 + z / 75);
    spare.position.y = rise(z, r.d);
    a?.distant(T.MathUtils.clamp(x / z, -1, 1), z);
    this.salvo = 0.28 + Math.random() ** 2 * 1.5;
  }
  // WHY: every threat is seen taking someone else before it turns to you.
  private foreshadow(r: Run, dt: number, speed: number, a?: AudioEngine) {
    for (const b of this.creep) b.step(dt, speed);
    const e = r.finished ? undefined : r.next,
      z = e ? e.d - r.d : 99;
    this.dread = e
      ? T.MathUtils.smoothstep(18 - z, 2, 12) * (r.dead ? 0 : 1)
      : 0;
    if (a) a.dread = this.dread;
    const o = this.attacks.find((o) => o.d === e?.d),
      aimed = ["eagle", "bear", "pike", "mortar"].includes(e?.kind ?? "");
    this.school.scare.x = o?.bank ? r.x + o.bank * 0.8 : r.x;
    this.school.scare.force +=
      ((aimed ? this.dread : 0) - this.school.scare.force) *
      (1 - Math.exp(-dt * 5));
    if (!o || r.dead) return;
    if (z > 34) o.beats = 0;
    const cues = o.kind === "mortar" ? [31, 24, 17.5] : [27, 19.5];
    if (o.beats < cues.length && z < cues[o.beats]) {
      const n = o.beats++;
      if (z < cues[n] - 3) return;
      if (o.kind === "mortar") {
        const x = r.x + [4.6, -3.4, 2.7][n],
          range = [25, 18, 11.5][n];
        this.creep[n].fire(x, range, 1.25 - n * 0.1);
        this.creep[n].position.y = rise(range, r.d);
        this.school.burst(x, range, 0.74);
        this.flash.position.set(x, 1, -range);
        this.flash.intensity = 90;
        r.shake = Math.max(r.shake, 0.12 + n * 0.08);
        this.lens.impact(0.14 + n * 0.12);
        a?.blast((x - r.x) * 0.1);
      } else if (o.kind === "bear" && z > 12) {
        this.school.burst(o.bank * 4.6, z, 0.72);
        a?.distant(o.bank * 0.6, 70);
      }
    }
    if (["wire", "falls", "crest"].includes(o.kind) && z > 4)
      if (Math.floor(z * 1.5) !== Math.floor((z + dt * speed) * 1.5))
        this.school.leap(z - 1.4);
  }
  advance(r: Run, dt: number, speed: number, a?: AudioEngine) {
    this.blast.step(dt, speed);
    this.lens.step(dt, r);
    this.bombard(r, dt, speed, a);
    this.foreshadow(r, dt, speed, a);
    this.flash.intensity *= Math.exp(-dt * 9);
    if (!r.finished && !r.deep) {
      this.timer -= dt;
      this.range -= dt * speed;
      if (
        this.timer + dt > 1.08 &&
        this.timer <= 1.08 &&
        (!r.next || r.next.d - r.d > 26)
      )
        a?.incoming((this.target - r.x) * 0.12);
      if (
        this.timer <= 0 &&
        r.next &&
        r.next.d - r.d < 17 &&
        r.next.kind !== "mortar"
      ) {
        this.timer = 2.7;
        this.range = 11 + speed * 2.7;
      }
      if (this.timer <= 0) {
        this.school.burst(this.target, this.range);
        this.blast.fire(this.target, this.range, 1);
        a?.blast((this.target - r.x) * 0.12);
        this.flash.position.set(this.target, 1, -this.range);
        this.flash.intensity = 130;
        r.shake = 0.26;
        const near = T.MathUtils.clamp(
          1.15 - Math.hypot(this.target - r.x, this.range) / 15,
          0,
          1,
        );
        if (!r.submerged) this.lens.splash(near * 0.8);
        this.lens.impact(near);
        this.timer =
          r.d < 9 ? 3.38 : (r.d > 790 ? 1.32 : 1.6) + Math.random() ** 2 * 2.65;
        this.range = 9 + Math.random() * 6 + this.timer * speed;
        this.target = (Math.random() - 0.5) * 10;
      }
    }
    for (const o of this.attacks) {
      const z = o.d - r.d;
      if (z > 10) {
        o.hit = false;
        if (z >= 18) o.warn = false;
        o.progress = 0;
      }
      if (z > 5 || r.q?.kind === o.kind) o.aim = r.x;
      if (z <= 5 && z > 0)
        o.progress =
          r.q?.kind === o.kind
            ? Math.min(1, r.q.fraction)
            : Math.min(1, o.progress + dt * 3.5);
      if (o.kind === "mortar" && !r.q && z > 0 && z < 2.6 && !o.hit) {
        o.hit = true;
        this.blast.fire(o.g.position.x, 3.2, 1);
        this.school.burst(o.g.position.x, 3.2, 1.14);
        a?.blast((o.aim - r.x) * 0.32, true);
        this.lens.impact(0.95);
        this.lens.splash(0.8);
        r.shake = 0.34;
      }
      o.past = z < 5 && !r.q && !r.dead ? o.past + dt : 0;
      if (z < 0 && !o.hit && z > -1) {
        o.hit = true;
        if (!r.deep) {
          const x = o.bank ? o.bank * 4.45 : o.g.position.x;
          this.school.burst(x, 2, o.kind === "eagle" ? 0.45 : 0.9);
          if (o.bank) this.blast.fire(x, 2.3, 0.48);
        }
        a?.pass(
          o.kind,
          o.bank
            ? o.bank * 0.8
            : o.kind === "pike"
              ? o.d === 651
                ? -0.7
                : 0.7
              : (o.aim - r.x) * 0.28,
        );
      }
      if (!o.warn && z < 18 && z > 0 && a) {
        o.warn = true;
        a.warn(o.kind, o.bank, o.d);
      }
    }
    this.school.aspect = this.cam.aspect;
    this.school.update(r, dt, speed);
    this.flock.update(r, dt, this.school);
  }
  draw(r: Run, start: boolean) {
    const t = r.clock,
      w = this.water,
      cam = this.cam,
      under = r.submerged,
      end = !!r.finished,
      rapids = r.d > 250 && !r.deep && !end;
    const sway = Math.sin(r.phase) * tune.sway * (under ? 0.24 : 1);
    const noise = () => r.shake * (Math.random() - 0.5);
    const open = openness(r.d);
    const seized = r.dead ? 1 - r.dead / hold(r.cause) : 0,
      hoist = r.cause === "eagle" ? seized : 0;
    cam.position.set(
      r.x + sway * 3 + noise() * 0.1,
      r.y + noise() * 0.08 + (start ? 1.1 : 0),
      0,
    );
    const bankThreat = this.attacks.find(
      (o) => o.bank && o.d - r.d > 0 && o.d - r.d < 14,
    );
    const bankGap = bankThreat ? bankThreat.d - r.d : 0;
    const focus = bankThreat
      ? T.MathUtils.smoothstep(bankGap, 0, 3) *
        (1 - T.MathUtils.smoothstep(bankGap, 5, 14))
      : 0;
    const glance = bankThreat
      ? Math.atan2(bankThreat.g.position.x - r.x, Math.max(2.4, bankGap)) *
        focus *
        (cam.aspect < 1 ? 0.94 : 0.76)
      : 0;
    const threat = r.next?.kind ?? "",
      look = r.q
        ? ({ crest: 0.72, falls: 0.56, bear: 0.2, eagle: 0.13, mortar: 0.2 }[
            threat
          ] ?? 0)
        : ({ mortar: 0.24, eagle: 0.1, depth: 0.12, crest: 0.42 }[threat] ??
            0) * this.dread;
    this.gaze += (look - this.gaze) * 0.16;
    cam.rotation.order = "YXZ";
    cam.rotation.set(
      (end
        ? -0.18 + 0.26 * T.MathUtils.smoothstep(r.finished, 5, 8.5)
        : start
          ? 0.085
          : under
            ? 0.01 + Math.sin(t * 1.61) * 0.026
            : -0.048) +
        Math.cos(r.phase * 2) * 0.009 +
        noise() * 0.12 +
        (r.jump ? -0.32 * Math.cos(r.jump * 2.38) : 0) +
        this.gaze,
      sway - glance - r.v * 0.019 + noise() * 0.09,
      -sway +
        (under && !end ? 0.028 * Math.sin(t * 2.16) : 0) -
        r.v * 0.014 -
        r.kick * 0.026 +
        noise() * 0.12,
    );
    cam.fov =
      (cam.aspect < 1 ? 83 : 64 + 6 * open) +
      (r.surge ? 7 : 0) -
      8 * this.dread;
    cam.updateProjectionMatrix();
    this.fog.color.set(
      end && under ? 0x4b7c74 : under ? 0x0d3a45 : end ? 0xfbd99b : 0x72828b,
    );
    this.fog.density =
      end && under ? 0.135 : under ? 0.1 : end ? 0.028 : 0.045 - 0.034 * open;
    this.back.visible = !under;
    this.grounds.update(r);
    // WHY: the tree is the progress cue, so lens zoom must not resize it.
    const steady =
      Math.tan((cam.fov * Math.PI) / 360) /
      Math.tan(((cam.aspect < 1 ? 83 : 64) * Math.PI) / 360);
    this.grounds.island.scale.multiplyScalar(steady);
    this.grounds.island.position.y *= steady;
    this.host.update(r);
    vista.value = w.uniforms.vista.value = under || end ? 0 : open;
    const horizon = under || end ? 0 : rise(140, r.d) / 140;
    this.grounds.island.position.y += horizon * (this.grounds.remaining + 23);
    this.scene.background = this.fog.color;
    this.back.position.set(r.x, 38, 0);
    this.back.scale.y =
      (cam.aspect < 1 ? 1.3 : 1) * (under || end ? 1 : 1 - 0.31 * open);
    this.back.position.y *= this.back.scale.y;
    this.back.position.y += 85 * horizon;
    this.back.scale.x = 1;
    this.back.material.color.set(end ? 0xffdb99 : 0xd5e5fc);
    this.trails.visible = !under && !end;
    this.trails.count = this.school.shoal.count;
    w.uniforms.bank.value = this.grounds.island.material.map!;
    w.uniforms.bankSize.value = this.grounds.island.scale.x;
    w.uniforms.bankDepth.value = this.grounds.remaining + 23;
    w.mesh.position.z = -33 + (r.d % 1);
    w.uniforms.time.value = t;
    w.uniforms.calm.value = +end;
    w.uniforms.rapids.value = +rapids;
    this.floor.position.set(0, -3.47, -28 + (r.d % 2.8));
    this.scroll.value = r.d;
    this.dry.value = +(!under && !end);
    if (under || end) this.haze.value.copy(this.fog.color);
    else this.haze.value.setRGB(0.082, 0.116, 0.142);
    this.terrain.visible = !end;
    this.banks.scale.set(rapids ? 0.86 : end ? 1.75 : 1, end ? 0.55 : 1, 1);
    this.trees.visible = !end;
    this.skerries.visible = !end && !under && open > 0.02;
    if (under) for (const b of this.barrage) b.visible = false;
    this.flock.visible = !under && !end;
    this.sun.target.position.set(r.x * 0.6, -1, -10.5);
    this.sun.position
      .copy(sunlight)
      .setY(under ? 1.35 : 0.78)
      .setLength(30)
      .add(this.sun.target.position);
    w.uniforms.travel.value = r.d;
    w.uniforms.murk.value.copy(this.fog.color);
    w.uniforms.murkiness.value = this.fog.density;
    w.uniforms.burst.value.set(
      this.blast.position.x,
      this.blast.position.z,
      this.blast.age,
      this.blast.age < 3 ? this.blast.scale.x : 0,
    );
    let slot = 0;
    for (const v of w.uniforms.rocks.value) v.z = 0;
    for (const o of this.objects) {
      o.g.position.set(o.x, under ? 0 : rise(o.d - r.d, r.d), r.d - o.d);
      o.g.visible = o.d - r.d > -42 && o.d - r.d < 42 + 80 * open;
      if (o.d - r.d > -2 && o.d - r.d < 40 && slot < wakeSlots)
        w.uniforms.rocks.value[slot++].set(
          o.x,
          r.d - o.d,
          o.kind === "log" ? 1.5 : o.kind === "mine" ? 0.8 : 1.35,
        );
    }
    this.ring.visible = this.shadow.visible = false;
    let wall = Infinity;
    const eye = Math.max(r.y, 0.33);
    this.ledge.visible = false;
    for (const o of this.attacks) {
      const z = o.d - r.d,
        g = o.g,
        k = o.kind;
      g.visible = z < 43 && z > -0.6 && !end;
      if (k === "mortar" && (o.hit || (r.dead && r.cause === "mortar")))
        g.visible = false;
      if (!g.visible) continue;
      const f = r.dead && r.cause === k && z < 6 ? 1 : o.progress;
      if (o.bank) g.position.x = o.bank * 7.65;
      else g.position.x = o.aim;
      g.position.z = -z + (k === "crest" ? 1.2 : o.bank ? 0 : f * 0.58);
      if (k === "falls" || k === "crest") {
        wall = Math.min(wall, z);
        if (k === "falls") continue;
      }
      if (o.bank) {
        const height = k === "crest" ? 5.18 : 0.42;
        this.ledge.visible = true;
        this.ledge.scale.x = o.bank;
        this.ledge.scale.y = k === "crest" ? 3.7 : 1;
        this.ledge.position.set(g.position.x, height, g.position.z);
        const wade = T.MathUtils.smoothstep(14 - z, 0, 8.5),
          lunge = f ** 1.5,
          swat = Math.max(
            1 - Math.abs(z - 26) / 1.6,
            1 - Math.abs(z - 18.6) / 1.6,
            0,
          );
        if (k === "bear") {
          const reach = o.aim + o.bank * (1.7 - 1.45 * lunge);
          g.position.set(
            T.MathUtils.lerp(g.position.x, reach, wade),
            T.MathUtils.lerp(height - 0.04, eye - 1.62 - 0.14 * lunge, wade),
            T.MathUtils.lerp(-z - 0.4 * wade, -2.42, lunge) + o.past * 6,
          );
          g.position.y += 0.09 * Math.sin(t * 9) * wade * (1 - lunge);
          g.rotation.y = -o.bank * (1.42 - 0.3 * swat) * (1 - wade * 0.88);
          g.rotation.z = o.bank * 0.1 * lunge;
        } else {
          g.position.set(
            T.MathUtils.lerp(
              g.position.x,
              o.aim + o.bank * (1.6 - 1.4 * lunge),
              wade,
            ),
            T.MathUtils.lerp(height - 0.04 - 0.7 * wade, eye - 1.3, f ** 0.4),
            T.MathUtils.lerp(-z + 1.2 - 1.5 * wade, -2.65, lunge) + o.past * 5,
          );
          g.position.x += o.bank * o.past * 11;
          g.position.y -= o.past * 3;
          g.rotation.y = -o.bank * (1.42 - 1.25 * wade);
          g.rotation.x = 0.42 * wade - 0.3 * lunge;
        }
        poseBear(
          g,
          t,
          Math.max(focus, wade, swat),
          Math.max(T.MathUtils.smoothstep(f, 0.42, 0.96), swat * 0.9),
        );
      } else if (k === "pike") {
        const side = o.d === 651 ? 1 : -1,
          bite = f ** 1.6;
        g.scale.setScalar(2.1);
        if (z > 13) {
          const pass = (25 - z) / 10;
          g.visible = pass > 0 && pass < 1.1;
          g.position.set(
            o.aim + side * (9 - 18 * pass),
            -1.9 + 0.3 * Math.sin(pass * 5),
            -7.6,
          );
          g.rotation.set(0, -side * 1.5, 0);
        } else {
          const lock = T.MathUtils.smoothstep(13.5 - z, 0, 8);
          g.position.set(
            o.aim + side * 2.4 * (1 - lock),
            r.y - 0.42 * (1 - lock) - 0.24 + 0.2 * bite,
            -2.25 - 9 * (1 - lock) - 2.5 * (1 - bite) + o.past * 7,
          );
          g.rotation.set(
            -0.1 * (1 - bite),
            -0.17 + side * 0.5 * (1 - lock) + 0.09 * Math.sin(t * 5),
            0.16 * bite * side,
          );
        }
        if (g.userData.joint) g.userData.joint.value = t;
      } else if (k === "eagle") {
        const lock = 1 - T.MathUtils.smoothstep(z, 7, 30),
          close = T.MathUtils.smoothstep(z, 4.6, 11),
          side = o.d === 224 ? -1 : 1,
          bite = f ** 1.7;
        g.scale.setScalar(1.86);
        g.position.x = o.aim + side * (1 - lock) * 7;
        g.position.y = eye + 0.6 + close * 2.6 + (1 - lock) * 5 - bite * 0.3;
        g.position.z = -1.05 - Math.max(0, z - 5) * 1.25 - 3.4 * (1 - bite);
        g.position.z += o.past * 7;
        g.position.y += o.past * 1.4;
        g.rotation.set(
          0.16 + 0.1 * close,
          -side * (1 - lock) * 0.5,
          side * 0.5 * lock * (1 - lock) * 4 * 0.6,
        );
        beat(g, t * 9, 0.18 + 0.5 * (1 - close) * (1 - bite), {
          fold: 0.35 * lock * close,
          talon: 1 - close,
          flare: 0.42 * (1 - close),
          nod: 0.5 * bite,
        });
        this.shadow.visible = true;
        this.shadow.position.set(g.position.x, 0.137, -z);
      } else if (k === "mortar" || k === "depth") {
        const drop = T.MathUtils.smoothstep(12 - z, 0, 7),
          bite = f ** 1.5;
        g.visible = z < 12;
        const from = k === "depth" ? 9 : 19,
          near = k === "depth" ? 2.1 : 1;
        g.position.set(
          o.aim + (1 - drop) * 3.5,
          eye + 0.2 + (1 - bite) * 2.6 + (1 - drop) * from,
          -near - (1 - bite) * 5.6 - (1 - drop) * 15 + o.past * 5,
        );
        if (k === "depth") g.rotation.set(t * 1.3, t * 0.7, t * 0.9);
        else {
          g.scale.setScalar(1.7);
          g.rotation.set(-0.72 - 0.4 * bite, 0, 0.42 * (1 - bite) + 0.1);
        }
        if (!g.visible) continue;
        this.ring.visible = true;
        this.ring.position.set(g.position.x, 0.14, -z);
        this.ring.scale.setScalar(1.4 + 0.52 * Math.sin(t * 7));
      } else g.position.x = 0;
    }
    this.fall.visible = wall < 42;
    if (this.fall.visible) this.fall.position.set(0, 2.5, -wall);
    if (hoist) this.lift(r, hoist);
    else if (r.dead) {
      const hauled = r.cause === "bear" || r.cause === "crest",
        shake = Math.sin(seized * (hauled ? 21 : 15)) * (1 - seized * 0.4);
      if (hauled || r.cause === "pike") {
        cam.position.x += shake * 0.2;
        cam.position.y += hauled ? seized * 0.9 : 0;
        cam.rotateZ(shake * 0.34);
        cam.rotateY(shake * 0.13);
      } else {
        cam.rotateZ((0.5 - r.dead) * 1.6);
        cam.position.z = -Math.min(1.1, (0.5 - r.dead) * 4);
      }
    }
    // WHY: the visibility test reads raw fish IDs, which grading would alter.
    const graded = !this.school.shoal.userData.ids.value;
    this.lens.render(this.renderer, this.scene, cam, r, graded);
  }
  private lift(r: Run, hoist: number) {
    const climb = hoist * hoist * (2.2 - 1.2 * hoist),
      swing = Math.sin(hoist * 7) * (1 - hoist * 0.5);
    this.cam.position.y += climb * 19;
    this.cam.position.z -= climb * 5;
    this.cam.rotation.set(
      0.16 - 0.62 * T.MathUtils.smoothstep(hoist, 0.05, 0.6),
      0.22 * swing,
      0.34 * swing,
    );
    const grip = this.attacks.find(
      (o) => o.kind === "eagle" && Math.abs(o.d - r.d) < 6,
    )?.g;
    if (!grip) return;
    this.cam.updateMatrixWorld();
    grip.position.set(0, 1.02, -0.62).applyMatrix4(this.cam.matrixWorld);
    grip.rotation.set(-0.25, 0.22 * swing + 0.3, 0.2 * swing);
    beat(grip, hoist * 34, 1.05, { talon: 1, flare: 0.3 });
  }
  adapt(ms: number) {
    if (ms > 120) return;
    this.pace += (ms - this.pace) * 0.04;
    if (++this.settle < 90) return;
    const old = this.sharpness;
    if (this.pace > 21) this.sharpness = Math.max(0.55, old - 0.12);
    else if (this.pace < 17.4 && this.settle > 900)
      this.sharpness = Math.min(1, old + 0.06);
    if (old === this.sharpness) return;
    this.settle = 0;
    window.dispatchEvent(new Event("resize"));
  }
}
