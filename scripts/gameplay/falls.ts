import * as T from "three";
import { boulder } from "./models";
import { stone } from "./textures";
import { river } from "./water";
const smooth = T.MathUtils.smoothstep;
type Uniforms = ReturnType<typeof river>["uniforms"];
function sheet(
  uniforms: Uniforms,
  depth: number,
  density: number,
  seed: number,
) {
  const plane = new T.PlaneGeometry(25, 6.7, 120, 36),
    p = plane.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      t = 0.5 - p.getY(i) / 6.7;
    const lip =
      Math.sin(x * 0.9 + seed) * 0.26 +
      Math.sin(x * 2.3 + seed * 2) * 0.13 +
      Math.sin(x * 5.1) * 0.05;
    const bulge = Math.sin(x * 1.4 + seed * 3) * 0.3;
    p.setY(i, p.getY(i) + lip * (1 - t));
    p.setZ(
      i,
      depth +
        1.15 * t * t +
        bulge * smooth(t, 0.05, 0.5) +
        Math.abs(x * 0.09) ** 2,
    );
  }
  plane.computeVertexNormals();
  const m = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      uniforms: {
        ...uniforms,
        density: { value: density },
        seed: { value: seed },
      },
      vertexShader: `varying vec2 q;varying vec3 w,n;
void main(){q=uv;w=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec2 q;varying vec3 w,n;
uniform sampler2D waves;
uniform float time,density,seed;
uniform vec3 sun,mist;
void main(){
float drop=1.-q.y,x=w.x;
float fall=sqrt(drop+.05)*1.5-time*.62;
float bend=texture2D(waves,vec2(x*.07+seed,fall*.11)).r-.5;
x+=bend*.2*drop;
float ribbon=texture2D(waves,vec2(x*.055+seed*.3,fall*.045)).b;
float strand=texture2D(waves,vec2(x*.23+seed*.7,fall*.16)).b;
float thread=texture2D(waves,vec2(x*.71,fall*.36+seed)).b;
float bead=texture2D(waves,vec2(x*1.6,fall*1.05-time*.2)).a;
float water=ribbon*.52+strand*.38+thread*.24;
float cover=smoothstep(.62-density*.36,.86-density*.36,water+drop*.12+.13*exp(-drop*9.));
float white=smoothstep(.36,.74,water+.18*bead+drop*.17);
float light=.36+.5*max(0.,dot(n,sun))+.34*thread+.18*strand;
vec3 c=mix(vec3(.05,.12,.13),vec3(.78,.88,.92),white)*light;
c+=vec3(.07,.16,.13)*(1.-smoothstep(0.,.16,drop))*(1.-white);
float dist=length(w-cameraPosition);
c=mix(c,mist*1.25,max(smoothstep(12.,60.,dist)*.9,smoothstep(.66,1.,drop)*.45));
float sides=smoothstep(0.,.05,q.x)*smoothstep(1.,.95,q.x);
gl_FragColor=vec4(c,clamp(cover*1.2,0.,1.)*sides);
#include <colorspace_fragment>
}`,
    }),
  );
  m.renderOrder = density > 0.8 ? 1 : 2;
  m.frustumCulled = false;
  return m;
}
function cliff() {
  const rocks = new T.InstancedMesh(
      boulder(8),
      new T.MeshStandardMaterial({
        map: stone,
        bumpMap: stone,
        bumpScale: 2.4,
        color: new T.Color(1.9, 2, 1.95),
        roughness: 0.5,
      }),
      96,
    ),
    o = new T.Object3D();
  for (let i = 0; i < rocks.count; i++) {
    const face = i < 60,
      side = i % 2 ? 1 : -1,
      s = face ? 1.2 + ((i * 0.37) % 1) * 0.6 : 1.6 + ((i * 0.61) % 1) * 2;
    o.position.set(
      face
        ? -12.5 + (i % 15) * 1.8 + Math.sin(i * 7) * 0.5
        : side * (11.8 + ((i * 0.43) % 1) * 9),
      face
        ? -2.9 + Math.floor(i / 15) * 1.5 + Math.sin(i * 3) * 0.24
        : -3.4 + ((i * 0.77) % 1) * 7.6,
      face
        ? -2.75 + Math.sin(i * 5) * 0.4 + (3 - Math.floor(i / 15)) * 0.3
        : -1 + Math.sin(i * 11) * 1.7,
    );
    o.scale.set(s * 1.2, s, s);
    o.rotation.set(i, i * 2.3, i * 0.7);
    o.updateMatrix();
    rocks.setMatrixAt(i, o.matrix);
  }
  rocks.castShadow = rocks.receiveShadow = true;
  rocks.frustumCulled = false;
  return rocks;
}
function vapour(uniforms: Uniforms) {
  const m = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec2 q;varying float id,fade;uniform float time;
float rand(float n){return fract(sin(n*73.738)*894.222);}
void main(){
id=float(gl_InstanceID);
float a=rand(id),b=rand(id+40.),life=fract(time*(.16+.12*b)+a);
vec3 centre=vec3((rand(id+9.)-.5)*25.,-3.+life*(1.2+3.4*b*b),1.2+life*2.3+b*.6);
vec4 e=modelViewMatrix*vec4(centre,1.);
fade=sin(life*3.1416)*smoothstep(1.2,5.,-e.z);
e.xy+=position.xy*(1.8+life*3.3)*(.7+.6*a);
q=uv;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `varying vec2 q;varying float id,fade;
uniform sampler2D waves;uniform float time;
void main(){
float n=texture2D(waves,q*.21+vec2(id*.137,id*.073-time*.02)).b*.7+texture2D(waves,q*.6+id*.31).b*.4;
float a=smoothstep(.1,.75,n+.42-length(q-.5)*1.75)*fade*.42;
gl_FragColor=vec4(vec3(.62,.72,.76),a);
#include <colorspace_fragment>
}`,
    }),
    46,
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
}
export class Falls extends T.Group {
  constructor(uniforms: Uniforms) {
    super();
    this.add(
      cliff(),
      sheet(uniforms, -0.55, 1, 1.7),
      sheet(uniforms, 0, 0.52, 4.1),
      vapour(uniforms),
    );
  }
}
