import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { fishMap } from "./textures";
import { fish } from "./salmon";

const loader = new GLTFLoader();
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
      if (type === "bear") return;
      const joint = { value: 0 };
      g.userData.joint = joint;
      mat.customProgramCacheKey = () => type;
      mat.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
        shader.uniforms.joint = joint;
        shader.vertexShader =
          "uniform float joint;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
    ${
      type === "eagle"
        ? `
    float side=sign(position.x);
    float angle=joint*side*smoothstep(.09,.46,abs(position.x));
    vec2 v=position.xy-vec2(side*.136,.11);
    transformed.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v+vec2(side*.136,.11);
    transformed.z-=abs(position.x)*.11*sin(angle*side);
    `
        : `
    float rear=1.-smoothstep(-.85,.2,position.z);
    transformed.x+=sin(joint*8.+position.z*5.)*.17*rear*rear;
    `
    }`,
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
