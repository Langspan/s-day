import * as T from "three";
import { Run, events, obstacles, tune, clamp } from "../core/run";
import { river } from "./water";
import { SchoolSystem } from "./school";
import { part, rock, predator, obstacle } from "./models";
import { AudioEngine } from "./audio";
export class HazardDirector {
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(68, 1, 0.035, 170);
  renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  school = new SchoolSystem(this.scene);
  sky = new T.TextureLoader().load("RIVER_URL");
  water = river(this.sky);
  fog = new T.FogExp2(0xaebfc1, 0.039);
  back = new T.Mesh(
    new T.PlaneGeometry(244, 137),
    new T.MeshBasicMaterial({ map: this.sky, fog: false }),
  );
  terrain = new T.InstancedMesh(
    rock,
    new T.MeshStandardMaterial({ flatShading: true }),
    1700,
  );
  objects = obstacles.map((o) => ({ ...o, g: obstacle(o.kind) }));
  attacks = events.map((e) => ({
    ...e,
    g: ["bear", "crest", "eagle", "pike"].includes(e.kind)
      ? predator(e.kind)
      : obstacle(e.kind),
    warn: false,
    hit: false,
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
    new T.MeshBasicMaterial({ color: 0xffc1a2, side: T.DoubleSide }),
  );
  fall = new T.Mesh(
    new T.PlaneGeometry(22, 6, 100, 20),
    new T.ShaderMaterial({
      uniforms: {
        noiseMap: this.water.uniforms.noiseMap,
        time: this.water.uniforms.time,
      },
      vertexShader: `varying vec2 q;uniform float time;
void main(){q=uv;vec3 p=position;p.z+=.24*sin(p.x*6.+time)*sin(uv.y*3.)+.7*pow(1.-uv.y,4.);p.y+=.12*sin(13.*p.x+time);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 q;uniform sampler2D noiseMap;uniform float time;
void main(){
vec2 p=vec2(q.x*2.,q.y*.14+time*.24);
float n=texture2D(noiseMap,p*.15).r*.45+texture2D(noiseMap,p).r*.3+texture2D(noiseMap,p*3.).r*.15+texture2D(noiseMap,p*12.).r*.1;
float f=smoothstep(.19,.83,n+.27*pow(abs(q.y-.5)*2.,4.));
gl_FragColor=vec4(mix(vec3(.15,.26,.29),vec3(.91,.96,1.),f),1.);
#include <colorspace_fragment>
}`,
    }),
  );
  ledge = new T.Group();
  obj = new T.Object3D();
  timer = 0.5;
  target = 3;
  range = 14;
  flash = new T.PointLight(0xff9c4d, 0, 16);
  constructor() {
    const s = this.scene;
    this.sky.colorSpace = T.SRGBColorSpace;
    s.fog = this.fog;
    part(s, 0x353631, 0, -3.73, -28, 22, 0.1, 50, new T.BoxGeometry(2, 2, 2));
    s.add(
      this.water.mesh,
      this.back,
      this.terrain,
      this.fall,
      this.shadow,
      this.ring,
      this.flash,
    );
    part(this.ledge, 0x393831, 0, 1, 0, 1.68, 2.6, 1.03, rock);
    s.add(this.ledge);
    this.terrain.material.onBeforeCompile = (shader) => {
      shader.uniforms.grain = this.water.uniforms.noiseMap;
      shader.vertexShader =
        "varying vec3 stone;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n stone=(instanceMatrix*vec4(position,1.)).xyz;",
        );
      shader.fragmentShader =
        "uniform sampler2D grain; varying vec3 stone;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n vec2 st=stone.xy+stone.z*vec2(.3,.8); diffuseColor.rgb*=.19+.56*texture2D(grain,st*.025).r+.42*texture2D(grain,st*.13).r+.53*texture2D(grain,st*.67).r;",
        );
    };
    this.terrain.frustumCulled = this.fall.frustumCulled = false;
    this.shadow.rotation.x = this.ring.rotation.x = -Math.PI / 2;
    this.shadow.scale.set(2.3, 0.68, 1);
    const sun = new T.DirectionalLight(0xffe6c4, 2.3);
    sun.position.set(6, 9, -4);
    s.add(sun, new T.HemisphereLight(0xd3e6fa, 0x526367, 1.66));
    for (const o of [...this.objects, ...this.attacks]) s.add(o.g);
    for (let i = 0; i < 1700; i++) {
      const a = this.obj,
        bed = i >= 300,
        k = bed ? 0.09 + Math.random() * 0.44 : 1.1 + Math.random() * 3;
      a.position.set(
        bed
          ? Math.random() * 24 - 12
          : (i % 2 ? 1 : -1) * (14 + Math.random() * 4),
        bed ? -3.5 : -2.3,
        -Math.random() * 64,
      );
      a.scale.set(k, k * (bed ? 0.6 : Math.random() * 1.3), k * 1.12);
      a.rotation.set(i, i * 4, i * 0.37);
      a.updateMatrix();
      this.terrain.setMatrixAt(i, a.matrix);
      this.terrain.setColorAt(
        i,
        new T.Color().setHSL(
          0.09 + Math.random() * 0.06,
          0.1,
          0.09 + Math.random() * 0.17,
        ),
      );
    }
    document.body.prepend(this.renderer.domElement);
    onresize = () => {
      this.cam.aspect = innerWidth / innerHeight;
      this.renderer.setPixelRatio(
        Math.min(
          devicePixelRatio,
          1.45,
          Math.sqrt(2100000 / innerWidth / innerHeight),
        ),
      );
      this.renderer.setSize(innerWidth, innerHeight);
    };
    window.dispatchEvent(new Event("resize"));
  }
  advance(r: Run, dt: number, speed: number, a?: AudioEngine) {
    this.flash.intensity *= Math.exp(-dt * 9);
    if (!r.finished && !r.deep) {
      this.timer -= dt;
      this.range -= dt * speed;
      if (this.timer > 1.08 && this.timer - dt <= 1.08)
        a?.sound(1780, 460, 1.09, 0.046, "sine", 0, 0.23);
      if (this.timer <= 0) {
        this.school.burst(this.target, this.range);
        a?.blast();
        this.flash.position.set(this.target, 1, -this.range);
        this.flash.intensity = 240;
        r.shake = 0.26;
        this.timer = 1.5 + Math.random() * 1.3;
        this.range = 9 + Math.random() * 6 + this.timer * speed;
        this.target = clamp(r.x + (Math.random() - 0.5) * 10, 7);
      }
    }
    for (const o of this.attacks) {
      const z = o.d - r.d;
      if (z > 21) {
        o.warn = o.hit = false;
      }
      if (z < 0 && !o.hit && z > -1) {
        o.hit = true;
        if (!r.deep)
          this.school.burst(o.g.position.x, 1, o.kind === "eagle" ? 0.45 : 1);
        if (o.kind === "eagle" || o.kind === "pike")
          a?.sound(2200, 250, 0.6, 0.5, "noise");
        else a?.blast();
      }
      if (!o.warn && z < 18 && z > 0 && a) {
        o.warn = true;
        if (o.kind === "eagle")
          for (let i = 0; i < 3; i++)
            a.sound(2100, 820, 0.92, 0.047, "sawtooth", i * 0.22, 0.11);
        if (o.kind === "mortar" || o.kind === "depth")
          a.sound(1950, 280, 2.6, 0.1, "sine", 0, 0.4);
      }
    }
    this.school.aspect = this.cam.aspect;
    this.school.update(r, dt, speed);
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
    cam.rotation.order = "YXZ";
    cam.rotation.set(
      (end ? 0.065 : start ? 0.085 : under ? 0.01 : -0.048) +
        Math.cos(r.phase * 2) * 0.009 +
        noise() * 0.12 +
        (r.jump ? -0.32 * Math.cos(r.jump * 2.38) : 0) +
        (r.q?.kind === "crest" || r.q?.kind === "falls"
          ? 0.56
          : r.q?.kind === "bear" || r.q?.kind === "eagle"
            ? 0.23
            : 0),
      sway - r.v * 0.019 + noise() * 0.09,
      -sway - r.v * 0.014 - r.kick * 0.026 + noise() * 0.12,
    );
    cam.fov = (cam.aspect < 1 ? 83 : 64) + (r.surge ? 7 : 0);
    cam.updateProjectionMatrix();
    this.fog.color.set(under ? 0x174351 : end ? 0xfbd99b : 0xa6b7be);
    this.fog.density = under ? 0.1 : end ? 0.028 : 0.045;
    this.back.visible = !under;
    this.scene.background = this.fog.color;
    this.back.position.set(r.x, 38, -84);
    this.back.scale.y = cam.aspect < 1 ? 1.3 : 1;
    this.back.position.y *= this.back.scale.y;
    this.back.scale.x = Math.max(1, cam.aspect * 0.55);
    this.back.material.color.set(end ? 0xffdb99 : 0xd5e5fc);
    const w = this.water;
    w.mesh.position.z = -33 + (r.d % 1);
    w.uniforms.time.value = t;
    w.uniforms.calm.value = +end;
    w.uniforms.rapids.value = +rapids;
    this.terrain.position.set(0, end ? 1.61 : 0, r.d % 12);
    this.terrain.scale.y = end ? 0.55 : 1;
    this.terrain.scale.x = rapids ? 0.78 : end ? 1.75 : 1;
    for (const o of this.objects) {
      o.g.position.set(o.x, 0, r.d - o.d);
      o.g.visible = Math.abs(r.d - o.d) < 42;
    }
    this.ring.visible = this.shadow.visible = false;
    let wall = Infinity;
    this.ledge.visible = false;
    for (const o of this.attacks) {
      const z = o.d - r.d,
        g = o.g,
        k = o.kind;
      g.visible = z < 43 && z > -0.6 && !end;
      if (!g.visible) continue;
      const f =
        r.q?.kind === k ? clamp(r.q.fraction) : r.dead && r.cause === k ? 1 : 0;
      if (z > 5 || f || r.dead) g.position.x = r.x;
      g.position.z = -z + f * 0.58;
      if (k === "falls" || k === "crest") {
        wall = Math.min(wall, z);
        if (k === "falls") continue;
        this.ledge.visible = true;
        this.ledge.position.set(g.position.x, 0, -z + 0.12);
      }
      if (k === "bear" || k === "crest") {
        g.position.y =
          (k === "crest" ? 3.9 : 1.23) + Math.sin(t * 4) * 0.22 - f * 0.55;
        g.scale.setScalar(1.23);
        for (const j of [-1, 1]) {
          const arm = g.getObjectByName("arm" + j)!;
          arm.rotation.x = -0.75 + f * 1.23;
          arm.rotation.y = -j * (0.22 + f * 0.37);
        }
      } else if (k === "pike") {
        g.position.y = -1.82;
        g.position.z = -z * 1.45 + f * 2.15;
        g.rotation.y = Math.sin(t * 6) * 0.14;
        g.scale.setScalar(1.38);
      } else if (k === "eagle") {
        g.position.y = 0.51 + z * 0.36 - f * 0.75;
        for (const j of [-1, 1])
          g.getObjectByName("wing" + j)!.rotation.z =
            j * Math.sin(t * 8) * 0.42;
        this.shadow.visible = true;
        this.shadow.position.set(g.position.x, 0.137, -z);
      } else if (k === "mortar" || k === "depth") {
        g.position.y =
          k === "depth"
            ? Math.min(9, z - 6)
            : Math.max(0, z * 1.42 - 2 - f * 2);
        this.ring.visible = true;
        this.ring.position.set(g.position.x, 0.14, -z);
        this.ring.scale.setScalar(1.4 + 0.52 * Math.sin(t * 7));
      } else g.position.x = 0;
    }
    this.fall.visible = wall < 42;
    if (this.fall.visible) this.fall.position.set(0, 2.46, -wall);
    if (r.dead) {
      cam.rotateZ((0.5 - r.dead) * 1.6);
      cam.position.z = -Math.min(1.1, (0.5 - r.dead) * 4);
    }
    this.renderer.render(this.scene, cam);
  }
}
