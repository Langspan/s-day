import * as T from "three";
import { valleyShader } from "../core/valley";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
function needles() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d")!;
  g.lineCap = "round";
  g.fillStyle = "#6b5b4c";
  g.fillRect(246, 0, 10, 10);
  const twig = (x: number, y: number, a: number, length: number) => {
    const ex = x + Math.cos(a) * length,
      ey = y + Math.sin(a) * length;
    g.strokeStyle = "#5b4a38";
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(ex, ey);
    g.stroke();
    for (let t = 0; t < 1; t += 4.4 / length)
      for (const side of [-1, 1]) {
        const reach = (6 + Math.random() * 8) * (1 - t * 0.45),
          b = a + side * (0.75 + Math.random() * 0.4),
          tone = 58 + Math.random() * 70;
        g.strokeStyle = `rgb(${tone * 0.62},${tone},${tone * 0.66})`;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x + (ex - x) * t, y + (ey - y) * t);
        g.lineTo(
          x + (ex - x) * t + Math.cos(b) * reach,
          y + (ey - y) * t + Math.sin(b) * reach,
        );
        g.stroke();
      }
  };
  for (let i = 0; i < 7; i++) {
    const t = i / 7;
    for (const side of [-1, 1])
      twig(18 + t * 190, 128, side * (0.95 - t * 0.35), 104 * (1 - t * 0.72));
  }
  twig(4, 128, 0, 240);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function conifer() {
  const parts: T.BufferGeometry[] = [];
  const trunk = new T.CylinderGeometry(0.0008, 0.015, 0.97, 6, 1, true);
  trunk.translate(0, 0.485, 0);
  const uv = trunk.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.985, 0.985);
  parts.push(trunk);
  for (let i = 0; i < 84; i++) {
    const t = (i / 84) ** 0.86,
      reach = (0.2 * (1 - t) + 0.034) * (0.76 + 0.42 * ((i * 0.618) % 1));
    const branch = new T.PlaneGeometry(reach, reach * 0.8, 2, 1);
    branch.translate(reach / 2, 0, 0);
    branch.rotateX(-Math.PI / 2 + Math.sin(i * 7) * 0.5);
    const p = branch.attributes.position;
    for (let k = 0; k < p.count; k++)
      p.setY(k, p.getY(k) - (p.getX(k) / reach) ** 2 * reach * 0.42);
    branch.rotateZ(0.12 - 0.3 * (1 - t));
    branch.rotateY(i * 2.39996);
    branch.translate(0, 0.11 + t * 0.86, 0);
    const n = branch.attributes.normal;
    for (let k = 0; k < n.count; k++) {
      const x = p.getX(k),
        z = p.getZ(k),
        l = Math.hypot(x, z, 0.06);
      n.setXYZ(k, x / l, 0.06 / l + 0.35, z / l);
    }
    parts.push(branch);
  }
  return mergeGeometries(parts);
}
export const wrap = 72;
export const vista = { value: 1 };
export const ashore = "sign(instanceMatrix[3].x)*widening(offset+away)";
export function scrolling(
  material: T.Material,
  scroll: { value: number },
  key: string,
  length = wrap,
  stay = "0.",
  sink = "0.",
) {
  const before = material.onBeforeCompile;
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.offset = scroll;
    shader.uniforms.vista = vista;
    const shift = `instanceMatrix[3].z+offset-floor((instanceMatrix[3].z+offset+${length - 8}.)/${length}.)*${length}.-instanceMatrix[3].z`;
    shader.vertexShader =
      "uniform float offset,vista;varying float away;\n" +
      valleyShader +
      shader.vertexShader
        .replace(
          "#include <project_vertex>",
          `vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
mvPosition.z+=${shift};
away=-(instanceMatrix[3].z+${shift});
vec2 settle=vec2(${stay},rise(away,vista)+${sink});
mvPosition.xy+=settle;
mvPosition=modelViewMatrix*mvPosition;
gl_Position=projectionMatrix*mvPosition;`,
        )
        .replace(
          "#include <worldpos_vertex>",
          `vec4 worldPosition=instanceMatrix*vec4(transformed,1.);
worldPosition.z+=${shift};
worldPosition.xy+=settle;
worldPosition=modelMatrix*worldPosition;`,
        );
  };
}
export function forest(scroll: { value: number }) {
  const material = new T.MeshStandardMaterial({
    map: needles(),
    alphaTest: 0.46,
    side: T.DoubleSide,
    roughness: 0.95,
  });
  material.onBeforeCompile = (shader) => {
    // WHY: distant trees dissolve so they never pop when the bank wraps.
    shader.fragmentShader =
      "varying float away;uniform float vista;\n" +
      shader.fragmentShader
        .replace(
          "#include <fog_fragment>",
          "gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(.05,.078,.105),vec3(.085,.125,.155),vista*smoothstep(40.,190.,away)),smoothstep(12.,mix(64.,120.,vista),away)*.9);",
        )
        .replace(
          "#include <alphatest_fragment>",
          `float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
diffuseColor.a*=1.+.42*max(0.,log2(max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*256.));
if(grain<smoothstep(mix(85.,150.,vista),mix(135.,205.,vista),away))discard;
#include <alphatest_fragment>`,
        );
  };
  scrolling(material, scroll, "forest", wrap * 3, ashore);
  const trees = new T.InstancedMesh(conifer(), material, 450),
    o = new T.Object3D(),
    tint = new T.Color();
  for (let i = 0; i < trees.count; i++) {
    const side = i % 2 ? 1 : -1,
      back = ((i * 0.618) % 1) ** 0.8,
      tall = 8 + ((i * 0.37) % 1) * 9 + back * 4;
    o.position.set(
      side * (16.4 + back * 15),
      -0.4 + back * 2.4,
      -((i * wrap * 3) / trees.count + Math.sin(i * 5) * 1.4),
    );
    o.rotation.set(Math.sin(i * 3) * 0.045, i * 2.1, Math.sin(i * 8) * 0.05);
    o.scale.set(tall * 0.92, tall, tall * 0.92);
    o.updateMatrix();
    trees.setMatrixAt(i, o.matrix);
    trees.setColorAt(
      i,
      tint.setHSL(
        0.36 + Math.sin(i * 4) * 0.05,
        0.2,
        0.17 + ((i * 0.27) % 1) * 0.17,
      ),
    );
  }
  trees.frustumCulled = false;
  return trees;
}
