import * as T from "three";
import { Run } from "../core/run";
import { sunlight } from "./textures";
const vertexShader = `varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const plane = new T.PlaneGeometry(2, 2);
function pass(fragmentShader: string, uniforms: Record<string, T.IUniform>) {
  const mesh = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
const target = () =>
  new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false });
export class Lens {
  scene = new T.WebGLRenderTarget(4, 4, {
    type: T.HalfFloatType,
    samples: 4,
    depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
  });
  glow = Array.from({ length: 5 }, target);
  shafts = target();
  wet = 0;
  drain = 0;
  shock = 9;
  force = 0;
  concussion = 0;
  under = false;
  private eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private down = pass(
    `varying vec2 uv0;uniform sampler2D map;uniform vec2 px;uniform float first;
void main(){
vec3 c=texture2D(map,uv0).rgb*.5;
for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);c+=min(texture2D(map,uv0+o*px).rgb,vec3(9.))*.125;}
if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.62,1.5,l);}
gl_FragColor=vec4(c,1.);}`,
    {
      map: { value: null },
      px: { value: new T.Vector2() },
      first: { value: 0 },
    },
  );
  private up = pass(
    `varying vec2 uv0;uniform sampler2D map;uniform vec2 px;
void main(){vec3 c=vec3(0.);
for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture2D(map,uv0+vec2(cos(a),sin(a))*px*1.4).rgb;}
gl_FragColor=vec4(c*.105,1.);}`,
    { map: { value: null }, px: { value: new T.Vector2() } },
  );
  private plain = pass(
    `varying vec2 uv0;uniform sampler2D map;
void main(){gl_FragColor=texture2D(map,uv0);}`,
    { map: { value: this.scene.texture } },
  );
  private rays: ReturnType<typeof pass>;
  private final: ReturnType<typeof pass>;
  constructor(waves: T.Texture) {
    this.up.material.blending = T.AdditiveBlending;
    this.up.material.transparent = true;
    const shared = {
      depth: { value: this.scene.depthTexture },
      unproject: { value: new T.Matrix4() },
      aspect: { value: 1 },
      time: { value: 0 },
    };
    this.rays = pass(
      `varying vec2 uv0;
uniform sampler2D depth,waves;
uniform mat4 unproject,placement;
uniform vec3 sun;
uniform float time,travel;
void main(){
vec4 h=unproject*vec4(uv0*2.-1.,texture2D(depth,uv0).r*2.-1.,1.);
vec3 view=h.xyz/h.w;
float reach=min(length(view),15.);
vec3 dir=mat3(placement)*normalize(view),eye=placement[3].xyz;
float jitter=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
float light=0.;
for(int i=0;i<26;i++){
float s=(float(i)+jitter)*reach/26.;
vec3 w=eye+dir*s;
if(w.y>0.)break;
vec2 g=w.xz-sun.xz/sun.y*w.y;
g.y-=travel;
float a=texture2D(waves,g*vec2(.071,.052)+time*vec2(.011,.017)).b;
float b=texture2D(waves,g*vec2(.19,.13)-time*vec2(.021,.013)).b;
light+=smoothstep(.27,.62,a*.72+b*.4)*exp(-.13*s+.24*w.y);
}
light*=reach/26.;
float forward=.42+1.5*pow(max(0.,dot(dir,sun)),2.);
gl_FragColor=vec4(vec3(light*forward),1.);}`,
      {
        ...shared,
        waves: { value: waves },
        placement: { value: new T.Matrix4() },
        sun: { value: sunlight },
        travel: { value: 0 },
      },
    );
    this.final = pass(
      `varying vec2 uv0;
uniform sampler2D map,depth,bloom,soft,shafts,waves;
uniform mat4 unproject;
uniform vec2 px;
uniform float time,aspect,wet,drain,shock,force,concussion,under,warmth;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float metres(vec2 st){vec4 h=unproject*vec4(0.,0.,texture2D(depth,st).r*2.-1.,1.);return -h.z/h.w;}
vec4 beads(vec2 st,float scale,float seed){
vec2 g=st*vec2(aspect,1.)*scale;
g.y+=time*.05*hash(vec2(floor(g.x),seed));
vec2 id=floor(g),f=fract(g)-.5;
float a=hash(id+seed),b=hash(id*1.7+seed+9.),c=hash(id+seed*3.+4.);
vec2 o=(vec2(a,b)-.5)*.52;
float size=(.07+.2*c*c)*step(hash(id+31.+seed)+.05,wet*.6);
if(size<=0.)return vec4(0.);
vec2 d=(f-o)*vec2(1.,.82+.3*a);
float r=length(d)/size;
float m=1.-smoothstep(.78,1.,r);
return vec4(d/size*m,m,m*smoothstep(.35,1.,r));
}
void main(){
vec2 uv=uv0,mid=uv0-.5;
vec2 wide=mid*vec2(aspect,1.);
float kick=force*exp(-shock*6.);
float wave=length(wide)-shock*2.3;
uv-=normalize(wide+1e-4)*force*.022*exp(-wave*wave*60.)*exp(-shock*3.);
float film=0.,rim=0.;
if(drain>0.){
float sag=texture2D(waves,vec2(uv0.x*.23,.1)).b*.7+texture2D(waves,vec2(uv0.x*.9,.4)).b*.22;
float edge=uv0.y+sag-1.55*drain;
film=(1.-smoothstep(-.02,.24,edge))*smoothstep(0.,.25,drain);
rim=exp(-abs(edge-.05)*26.)*smoothstep(0.,.2,drain);
vec2 curl=texture2D(waves,uv0*vec2(.55,.22)+vec2(0.,time*.35)).rg-.5;
uv+=curl*(film*.085+rim*.05);
}
vec4 bead=vec4(0.);
if(wet>.01){bead=beads(uv0,7.,1.);vec4 tiny=beads(uv0,13.,5.)*step(.5,wet);bead=mix(tiny,bead,bead.z);
uv-=bead.xy*(.045+.03*bead.z);}
uv=clamp(uv,px,1.-px);
float z=metres(uv);
// WHY: only the nearest water loses focus, so the lane and threats stay sharp.
float blur=(1.-smoothstep(.28,1.05,z))*2.6+film*2.6+kick*4.+concussion*5.;
vec3 c=texture2D(map,uv).rgb;
float shade=0.,weight=1.;
float turn=hash(gl_FragCoord.xy)*6.283;
vec2 dir=vec2(cos(turn),sin(turn));
for(int i=0;i<8;i++){
dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
float r=sqrt((float(i)+.5)/8.);
vec3 s=min(texture2D(map,uv+dir*r*px*blur).rgb,vec3(6.));
c+=s;weight+=1.;
float gap=z-metres(uv+dir*r*px*clamp(70./z,3.,26.));
shade+=smoothstep(.02,.12,gap/z*6.)*(1.-smoothstep(.12,.7,gap));
}
c/=weight;
c*=1.-shade*.045*(1.-smoothstep(9.,20.,z));
vec3 halo=texture2D(bloom,uv).rgb;
c+=halo*(.24+.5*kick);
if(under>.5){
float light=texture2D(shafts,uv).r;
c=c*.9+vec3(.24,.5,.45)*(1.-exp(-light*light*.3))*.42;
}
vec3 smear=texture2D(soft,uv+vec2(.012*concussion,0.)).rgb;
c=mix(c,smear,clamp(concussion*.55,0.,.55));
c+=vec3(.75,.86,.9)*(rim*.1+bead.w*.035)*(.3+dot(halo,vec3(.4)));
c*=1.-bead.w*.14;
c+=vec3(.5,.3,.14)*kick*exp(-shock*20.);
float grey=dot(c,vec3(.25,.65,.1));
c=mix(vec3(grey),c,mix(.94,1.04,warmth)-.35*concussion);
c=mix(c*vec3(.97,1.,1.035),c*vec3(1.05,1.,.93),max(warmth,smoothstep(.25,.95,grey)*.8));
c*=1.13;
c=mix(c,.58+.42*(1.-exp(-(c-.58)/.42)),step(.58,c));
c=pow(max(c,0.),vec3(1.06));
c*=1.-dot(mid,mid)*(.62+.8*concussion);
c+=(hash(gl_FragCoord.xy+floor(time*24.)*7.)-.5)*.011*(.4+grey);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
      {
        ...shared,
        map: { value: this.scene.texture },
        bloom: { value: this.glow[0].texture },
        soft: { value: this.glow[1].texture },
        shafts: { value: this.shafts.texture },
        waves: { value: waves },
        px: { value: new T.Vector2() },
        wet: { value: 0 },
        drain: { value: 0 },
        shock: { value: 9 },
        force: { value: 0 },
        concussion: { value: 0 },
        under: { value: 0 },
        warmth: { value: 0 },
      },
    );
  }
  resize(width: number, height: number) {
    this.scene.setSize(width, height);
    this.glow.forEach((g, i) =>
      g.setSize(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))),
    );
    this.shafts.setSize(Math.max(2, width >> 1), Math.max(2, height >> 1));
  }
  splash(amount: number) {
    this.wet = Math.min(1, this.wet + amount);
  }
  impact(strength: number) {
    this.shock = 0;
    this.force = Math.min(1, strength);
    this.concussion = Math.max(this.concussion, strength * strength * 0.42);
  }
  clear() {
    this.wet = this.drain = this.force = this.concussion = 0;
    this.shock = 9;
  }
  step(dt: number, r: Run) {
    if (this.under && !r.submerged) {
      this.drain = 1;
      this.splash(0.42);
    }
    if (r.submerged) this.wet = this.drain = 0;
    this.under = r.submerged;
    this.drain = Math.max(0, this.drain - dt * (r.finished ? 0.55 : 1.5));
    this.wet *= Math.exp(-dt * 0.75);
    this.shock += dt;
    this.concussion *= Math.exp(-dt * 2.4);
  }
  private blit(
    renderer: T.WebGLRenderer,
    mesh: T.Mesh,
    to: T.WebGLRenderTarget | null,
  ) {
    renderer.setRenderTarget(to);
    renderer.render(mesh, this.eye);
  }
  render(
    renderer: T.WebGLRenderer,
    world: T.Scene,
    cam: T.PerspectiveCamera,
    r: Run,
    graded: boolean,
  ) {
    renderer.setRenderTarget(this.scene);
    renderer.render(world, cam);
    if (!graded) {
      this.blit(renderer, this.plain, null);
      return;
    }
    const auto = renderer.autoClear,
      shadows = renderer.shadowMap.autoUpdate;
    renderer.autoClear = renderer.shadowMap.autoUpdate = false;
    const down = this.down.material.uniforms,
      up = this.up.material.uniforms;
    let from = this.scene;
    for (const [i, g] of this.glow.entries()) {
      down.map.value = from.texture;
      down.first.value = +!i;
      down.px.value.set(1 / from.width, 1 / from.height);
      this.blit(renderer, this.down, g);
      from = g;
    }
    for (let i = this.glow.length - 1; i > 0; i--) {
      const g = this.glow[i];
      up.map.value = g.texture;
      up.px.value.set(1 / g.width, 1 / g.height);
      this.blit(renderer, this.up, this.glow[i - 1]);
    }
    const rays = this.rays.material.uniforms,
      u = this.final.material.uniforms;
    u.unproject.value.copy(cam.projectionMatrixInverse);
    u.time.value = rays.time.value = r.clock;
    u.aspect.value = cam.aspect;
    u.px.value.set(1 / this.scene.width, 1 / this.scene.height);
    u.wet.value = this.wet;
    u.drain.value = this.drain;
    u.shock.value = this.shock;
    u.force.value = this.force;
    u.concussion.value = this.concussion;
    u.under.value = +r.submerged;
    u.warmth.value = +(!!r.finished && !r.submerged);
    if (r.submerged) {
      rays.placement.value.copy(cam.matrixWorld);
      rays.travel.value = r.d;
      this.blit(renderer, this.rays, this.shafts);
    }
    this.blit(renderer, this.final, null);
    renderer.autoClear = auto;
    renderer.shadowMap.autoUpdate = shadows;
  }
}
