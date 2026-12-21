import * as T from "three";
import { Run, events, obstacles, tune } from "../core/run";
import { river, wakes, bedLight, wakeSlots } from "./water";
import { SchoolSystem } from "./school";
import { part, boulder, predator, obstacle } from "./models";
import { AudioEngine } from "./audio";
import { SpawningGrounds } from "./grounds";
import { finishDistance } from "../core/run";
import { poseBear } from "./predators";
import { stone, gravelBed, sunlight } from "./textures";
import { Blast } from "./blast";
import { Falls } from "./falls";
import { Flock } from "./flock";
import { Lens } from "./lens";
import { forest, scrolling, wrap } from "./forest";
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
  stoneFace = new T.MeshStandardMaterial({ roughness: 0.62 });
  terrain = new T.InstancedMesh(boulder(2), this.stoneFace, 1500);
  banks = new T.InstancedMesh(boulder(7), this.stoneFace, 230);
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
      this.trees,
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
    this.stoneFace.onBeforeCompile = (shader) => {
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
    scrolling(this.stoneFace, this.scroll, "banks");
    this.terrain.frustumCulled = this.banks.frustumCulled = false;
    for (const m of [this.terrain, this.banks, this.floor])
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
        -rand() * wrap,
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
  advance(r: Run, dt: number, speed: number, a?: AudioEngine) {
    this.blast.step(dt, speed);
    this.lens.step(dt, r);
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
      cam = this.cam,
      under = r.submerged,
      end = !!r.finished,
      rapids = r.d > 250 && !r.deep && !end;
    const sway = Math.sin(r.phase) * tune.sway * (under ? 0.24 : 1);
    const noise = () => r.shake * (Math.random() - 0.5);
    cam.position.set(r.x + sway * 3 + noise() * 0.1, r.y + noise() * 0.08, 0);
    const bankThreat = this.attacks.find(
      (o) => o.bank && o.d - r.d > 0 && o.d - r.d < 14,
    );
    const bankGap = bankThreat ? bankThreat.d - r.d : 0;
    const focus = bankThreat
      ? T.MathUtils.smoothstep(bankGap, 0, 3) *
        (1 - T.MathUtils.smoothstep(bankGap, 5, 14))
      : 0;
    const glance = bankThreat
      ? Math.atan2(bankThreat.bank * 6.4 - r.x, bankGap) *
        focus *
        (cam.aspect < 1 ? 0.94 : 0.76)
      : 0;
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
        (r.q?.kind === "crest" || r.q?.kind === "falls"
          ? 0.56
          : r.q?.kind === "bear" || r.q?.kind === "eagle"
            ? 0.23
            : 0),
      sway - glance - r.v * 0.019 + noise() * 0.09,
      -sway +
        (under && !end ? 0.028 * Math.sin(t * 2.16) : 0) -
        r.v * 0.014 -
        r.kick * 0.026 +
        noise() * 0.12,
    );
    cam.fov = (cam.aspect < 1 ? 83 : 64) + (r.surge ? 7 : 0);
    cam.updateProjectionMatrix();
    this.fog.color.set(
      end && under ? 0x4b7c74 : under ? 0x0d3a45 : end ? 0xfbd99b : 0x72828b,
    );
    this.fog.density = end && under ? 0.135 : under ? 0.1 : end ? 0.028 : 0.045;
    this.back.visible = !under;
    this.grounds.update(r);
    this.scene.background = this.fog.color;
    this.back.position.set(r.x, 38, 0);
    this.back.scale.y = cam.aspect < 1 ? 1.3 : 1;
    this.back.position.y *= this.back.scale.y;
    this.back.scale.x = 1;
    this.back.material.color.set(end ? 0xffdb99 : 0xd5e5fc);
    const w = this.water;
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
      o.g.position.set(o.x, 0, r.d - o.d);
      o.g.visible = Math.abs(r.d - o.d) < 42;
      if (o.d - r.d > -2 && o.d - r.d < 40 && slot < wakeSlots)
        w.uniforms.rocks.value[slot++].set(
          o.x,
          r.d - o.d,
          o.kind === "log" ? 1.5 : o.kind === "mine" ? 0.8 : 1.35,
        );
    }
    this.ring.visible = this.shadow.visible = false;
    let wall = Infinity;
    this.ledge.visible = false;
    for (const o of this.attacks) {
      const z = o.d - r.d,
        g = o.g,
        k = o.kind;
      g.visible = z < 43 && z > -0.6 && !end;
      if (k === "mortar" && (o.hit || (r.dead && r.cause === "mortar")))
        g.visible = false;
      if (!g.visible) continue;
      const f = r.dead && r.cause === k ? 1 : o.progress;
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
        g.position.y = height - 0.04;
        g.rotation.y = -o.bank * (1.42 - 0.32 * focus);
        poseBear(g, t, focus, T.MathUtils.smoothstep(f, 0.42, 0.96));
      } else if (k === "pike") {
        const approach = T.MathUtils.smoothstep(z, 4, 14);
        const side = o.d === 651 ? 1 : -1;
        g.position.y = -1.74 - 0.65 * approach;
        g.position.z = -z * 1.16 + 0.17 * f;
        g.scale.setScalar(1.67);
        g.rotation.y = side * (1.19 - 0.79 * f + 0.07 * Math.sin(t * 4));
        g.rotation.z = 0.07 * Math.cos(t * 4);
        g.position.x = o.aim - side * (1.23 * (1 - f) + 0.28 + 3.5 * approach);
        if (g.userData.joint) g.userData.joint.value = t;
      } else if (k === "eagle") {
        const approach = T.MathUtils.smoothstep(z, 4, 17);
        const side = o.d === 224 ? -1 : 1;
        g.position.x = o.aim + side * approach * 5.5;
        g.position.y = 0.68 + z * 0.32 - f * 0.49;
        g.position.z = -z - 0.42;
        g.scale.setScalar(1.86);
        g.rotation.z = side * (0.48 * approach + 0.105 * Math.sin(t * 3));
        g.rotation.x = 0.42;
        if (g.userData.joint) g.userData.joint.value = Math.sin(t * 7.3) * 0.43;
        this.shadow.visible = true;
        this.shadow.position.set(g.position.x, 0.137, -z);
      } else if (k === "mortar" || k === "depth") {
        g.position.y =
          k === "depth"
            ? Math.min(9, z - 6)
            : Math.max(0, z * 1.42 - 2 - f * 2);
        if (k === "depth") g.rotation.set(t * 1.3, t * 0.7, t * 0.9);
        this.ring.visible = true;
        this.ring.position.set(g.position.x, 0.14, -z);
        this.ring.scale.setScalar(1.4 + 0.52 * Math.sin(t * 7));
      } else g.position.x = 0;
    }
    this.fall.visible = wall < 42;
    if (this.fall.visible) this.fall.position.set(0, 2.5, -wall);
    if (r.dead) {
      cam.rotateZ((0.5 - r.dead) * 1.6);
      cam.position.z = -Math.min(1.1, (0.5 - r.dead) * 4);
    }
    // WHY: the visibility test reads raw fish IDs, which grading would alter.
    const graded = !this.school.shoal.userData.ids.value;
    this.lens.render(this.renderer, this.scene, cam, r, graded);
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
