import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { fishMap } from "./textures";
import { fish } from "./salmon";

const loader = new GLTFLoader();
// WHY: the mesh was sculpted flaring to land, so cruising must unbend it.
const flight = `
uniform vec4 joint,body;
vec3 posedNormal;
vec3 pose(vec3 p,vec3 n){
float side=p.x<0.?-1.:1.,r=abs(p.x);
float feet=smoothstep(-.21,-.27,p.y)*step(-.2,p.z);
vec3 hip=vec3(side*.1,-.2,.02);
float tuck=(1.-joint.w)*1.75;
vec3 leg=p-hip;
leg.yz=mat2(cos(tuck),-sin(tuck),sin(tuck),cos(tuck))*leg.yz*mix(.62,1.,joint.w);
p=mix(p,hip+leg,feet);
float head=smoothstep(.24,.4,p.z)*(1.-smoothstep(.13,.2,r));
vec3 neck=p-vec3(0.,.13,.26);
float nod=body.y*head;
neck.yz=mat2(cos(nod),-sin(nod),sin(nod),cos(nod))*neck.yz;
p=mix(p,neck+vec3(0.,.13,.26),step(.001,head));
float wing=smoothstep(.1,.24,r)*(1.-feet)*smoothstep(-.36,-.2,p.z);
float level=(1.-body.x)*.6;
mat2 pitch=mat2(cos(level),sin(level),-sin(level),cos(level));
p.yz=pitch*p.yz;n.yz=pitch*n.yz;
float sweep=(1.-body.x)*.52;
p.z-=wing*max(0.,r-.14)*sweep;
p.x*=1.+(1.-wing)*step(.25,-p.z)*body.z;
float tip=max(0.,r-.36);
float reach=r-tip*joint.z*.5;
p.z-=wing*tip*joint.z*1.15;
p.z+=wing*smoothstep(.13,.42,r)*(1.-smoothstep(.42,.6,r))*joint.z*.1;
float chord=p.z-.1;
vec2 along=vec2(min(reach,.1),0.);
float angle=0.,span=max(0.,reach-.1)/9.;
for(int i=0;i<9;i++){
float at=.1+span*(float(i)+.5);
angle=joint.x*smoothstep(.08,.24,at)+joint.y*smoothstep(.36,.72,at);
along+=span*vec2(cos(angle),sin(angle));
}
float lift=p.y+chord*body.w*smoothstep(.2,.9,r);
vec3 flown=vec3(side*(along.x-sin(angle)*lift),along.y+cos(angle)*lift,p.z);
n.x*=side;
vec3 turned=vec3(side*(cos(angle)*n.x-sin(angle)*n.y),sin(angle)*n.x+cos(angle)*n.y,n.z);
n.x*=side;
posedNormal=normalize(mix(n,turned,wing));
return mix(p,flown,wing);
}
`;
export function beat(
  g: T.Group,
  phase: number,
  power: number,
  pose: { fold?: number; talon?: number; flare?: number; nod?: number } = {},
) {
  const { joint, body } = g.userData;
  if (!joint) return;
  const down = Math.sin(phase),
    fold = pose.fold ?? 0;
  joint.value.set(
    0.1 + power * (Math.cos(phase) * 0.62 + 0.12) + fold * 0.16,
    power * (down * 0.52 - 0.1) - 0.1 - fold * 0.34,
    Math.min(1, fold + power * 0.55 * Math.max(0, -down)),
    pose.talon ?? 0,
  );
  body.value.set(
    pose.flare ?? 0,
    pose.nod ?? 0,
    0.28 * (pose.flare ?? 0),
    power * down * 0.34,
  );
  const model = g.getObjectByName("animal");
  if (model) model.position.y = -0.075 * power * Math.cos(phase - 0.35);
}
function decode(base: string) {
  const raw = atob(base),
    bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return loader.parseAsync(bytes.buffer, "");
}
const files = {
  bear: decode("GRIZZLY_GLB"),
  eagle: decode("EAGLE_GLB"),
  pike: decode("PIKE_GLB"),
};
export const wildlifeReady = Promise.all(Object.values(files));

export function predator(kind: string) {
  const g = new T.Group();
  const type = kind === "eagle" ? "eagle" : kind === "pike" ? "pike" : "bear";
  files[type].then((asset) => {
    const model = clone(asset.scene);
    model.name = "animal";
    g.add(model);
    model.traverse((m) => {
      if (!(m instanceof T.Mesh)) return;
      m.frustumCulled = false;
      const mat = (m.material = m.material.clone());
      mat.metalness = 0;
      mat.roughness = type === "pike" ? 0.42 : 0.89;
      if (type === "bear") {
        mat.fog = false;
        // WHY: gaps between fur tufts would show the bright falls behind.
        mat.side = T.DoubleSide;
        return;
      }
      const joint = { value: type === "eagle" ? new T.Vector4() : 0 },
        body = { value: new T.Vector4() };
      Object.assign(g.userData, { joint, body });
      mat.customProgramCacheKey = () => type;
      mat.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
        shader.uniforms.joint = joint;
        shader.uniforms.body = body;
        if (type === "eagle") {
          shader.vertexShader = (flight + shader.vertexShader)
            .replace(
              "#include <beginnormal_vertex>",
              "#include <beginnormal_vertex>\nvec3 posed=pose(position,objectNormal);objectNormal=posedNormal;",
            )
            .replace("#include <begin_vertex>", "vec3 transformed=posed;");
          return;
        }
        shader.vertexShader =
          "uniform float joint;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
    float rear=1.-smoothstep(-.85,.2,position.z);
    transformed.x+=sin(joint*8.+position.z*5.)*.17*rear*rear;
    `,
          );
      };
    });
    if (type === "bear") {
      model.scale.setScalar(1.87);
      const mixer = new T.AnimationMixer(model);
      const idle = mixer
        .clipAction(T.AnimationClip.findByName(asset.animations, "idle")!)
        .play();
      const roar = mixer
        .clipAction(T.AnimationClip.findByName(asset.animations, "roar")!)
        .play();
      const catchFish = new T.Mesh(
        fish(),
        new T.MeshStandardMaterial({ map: fishMap, side: T.DoubleSide }),
      );
      catchFish.scale.setScalar(0.49);
      catchFish.rotation.y = Math.PI * 0.5;
      model.getObjectByName("jaw")?.add(catchFish);
      catchFish.position.set(0, -0.02, 0.178);
      Object.assign(g.userData, {
        mixer,
        idle,
        roar,
        catchFish,
        arm: model.getObjectByName("clavicleL"),
      });
    }
    g.userData.ready = true;
  });
  return g;
}
export function poseBear(g: T.Group, t: number, focus: number, swipe: number) {
  const { mixer, idle, roar, arm, catchFish } = g.userData;
  if (!mixer) return;
  const strike = Math.min(1, focus);
  idle.weight = 1 - 0.1 * strike;
  roar.weight = 0.1 * strike;
  idle.time = t % idle.getClip().duration;
  roar.time = (0.12 + 0.48 * strike + 0.32 * swipe) * roar.getClip().duration;
  mixer.update(0);
  arm.rotateX(-strike * (1.23 - 1.17 * swipe));
  const head = g.getObjectByName("head")!;
  head.rotateX(0.42 + 0.39 * swipe);
  head.rotateY(-Math.sign(g.position.x) * 0.24);
  g.getObjectByName("jaw")!.rotateX(0.26 + strike * 0.32);
  catchFish.visible = focus < 0.25;
}
