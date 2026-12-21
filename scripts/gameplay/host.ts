import * as T from "three";
import { fish } from "./salmon";
import { fishMap } from "./textures";
import { height, river } from "./water";
import { channel, openness, valleyShader } from "../core/valley";
import { Run } from "../core/run";
const count = matchMedia("(pointer: coarse)").matches ? 1300 : 2600;
const motion = `
attribute vec4 fate;
uniform float time,rapids,calm,vista,travel,amount;
${valleyShader}${height}
const float leapTime=1.05;
float beat(){float span=4.5+7.*fract(fate.y*7.3);return fract(time/span+fate.w*5.)*span;}
vec3 station(){
float z=21.+mod(fate.x*175.+time*(fate.y-.5)*2.6,175.);
float x=(fate.z*2.-1.)*(${channel}+widening(travel+z)-4.)+.9*sin(time*.47+fate.w*40.);
return vec3(x,surface(vec2(x,-z)),-z);
}
float presence(float z){return smoothstep(21.,29.,-z)*(1.-smoothstep(165.,194.,-z))*(1.-smoothstep(amount-.06,amount,fate.w));}
`;
// WHY: the rest of the run, moved on the GPU, fills the river to the horizon.
export class Host extends T.Group {
  amount = { value: 1 };
  constructor(water: ReturnType<typeof river>["uniforms"]) {
    super();
    const fate = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    for (let i = 0; i < count; i++)
      fate.setXYZW(
        i,
        (i * 0.754877) % 1,
        (i * 0.324717) % 1,
        (i * 0.569841) % 1,
        (i * 0.618034) % 1,
      );
    const shared = {
      time: water.time,
      rapids: water.rapids,
      calm: water.calm,
      vista: water.vista,
      travel: water.travel,
      amount: this.amount,
    };
    const body = new T.MeshStandardMaterial({
      map: fishMap,
      side: T.DoubleSide,
      roughness: 0.42,
    });
    body.customProgramCacheKey = () => "host";
    body.color.setRGB(1.7, 1.25, 1.15);
    body.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared);
      shader.vertexShader = (motion + shader.vertexShader)
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>
vec3 place=station();
float t=beat()/leapTime,air=step(t,1.);
float reach=.7+1.2*fate.x;
float pitch=mix(.05*sin(time*3.+fate.w*50.),1.05*cos(t*3.1416),air);
float yaw=.35*sin(time*.6+fate.w*60.);
mat3 stance=mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw))*mat3(1.,0.,0.,0.,cos(pitch),sin(pitch),0.,-sin(pitch),cos(pitch));
objectNormal=stance*objectNormal;`,
        )
        .replace(
          "#include <begin_vertex>",
          `vec3 transformed=position;
transformed.x+=sin(time*13.+fate.w*70.-position.z*5.)*.15*pow(max(position.z+.22,0.),2.);
transformed=stance*transformed*(1.+.45*fate.y)*presence(place.z);
transformed+=place+vec3(0.,air*4.*reach*t*(1.-t)+.02,0.);`,
        );
    };
    const swimmers = new T.InstancedMesh(fish(5), body, count);
    const spray = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...shared, waves: water.waves },
        vertexShader: `${motion}
varying vec2 q;varying float strength,id;
void main(){
q=uv;id=fate.w;
vec3 place=station();
float t=beat(),out0=t/.55,in0=(t-leapTime+.08)/.8;
float leaving=step(out0,1.),landing=step(0.,in0)*step(in0,1.);
float u=mix(in0,out0,leaving),busy=max(leaving,landing);
strength=mix(.26,.62*(1.-u*u),busy)*smoothstep(0.,.3,presence(place.z));
vec2 size=mix(vec2(.8,.16),vec2(.7+1.5*u,.4+1.1*sqrt(max(u,0.))),busy);
place.z+=.55*(1.-busy);
vec4 eye=viewMatrix*vec4(place+vec3(0.,size.y*.36,0.),1.);
eye.xy+=position.xy*size;
gl_Position=projectionMatrix*eye;
}`,
        fragmentShader: `
varying vec2 q;varying float strength,id;
uniform sampler2D waves;
void main(){
float n=texture2D(waves,q*.31+id*7.).b*.6+texture2D(waves,q*.9+id*3.).a*.5;
float shape=1.-length((q-vec2(.5,.36))*vec2(2.,1.7));
gl_FragColor=vec4(.66,.74,.78,strength*smoothstep(.1,.62,shape*.8+n-.42));
#include <colorspace_fragment>
}`,
      }),
      count,
    );
    for (const m of [swimmers, spray]) {
      m.geometry.setAttribute("fate", fate);
      m.frustumCulled = false;
      for (let i = 0; i < count; i++) m.setMatrixAt(i, new T.Matrix4());
      this.add(m);
    }
    spray.renderOrder = 1;
  }
  update(r: Run) {
    this.visible = !r.submerged && !r.finished && !r.deep;
    this.amount.value = 0.12 + 0.94 * openness(r.d);
  }
}
