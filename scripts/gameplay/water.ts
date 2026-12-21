import * as T from "three";
import { sunlight } from "./textures";
import { waveMap } from "./waves";
import { valleyShader } from "../core/valley";
// WHY: users of this must declare vista and include the valley shader first.
export const height = `
float surface(vec2 p) {
  float z=p.y-time*2.;
  return (sin(z*2.+sin(p.x*2.))*.064+sin(z*4.+p.x*2.)*.034+sin(z*8.-p.x*4.)*.012)*(1.+rapids*.7-calm*.88)+rise(-p.y,vista);
}`;
export function bedLight(
  floor: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>,
  water: ReturnType<typeof river>,
  distance: { value: number },
) {
  floor.material.onBeforeCompile = (shader) => {
    shader.uniforms.streamTime = water.uniforms.time;
    shader.uniforms.streamMap = water.uniforms.noiseMap;
    shader.uniforms.distanceUpstream = distance;
    shader.vertexShader =
      "varying vec2 bed;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n bed=(modelMatrix*vec4(position,1.)).xz;",
      );
    shader.fragmentShader =
      `
    varying vec2 bed;
    uniform sampler2D streamMap;
    uniform float streamTime,distanceUpstream;
    float ripple(vec2 p){return texture2D(streamMap,p/256.).r;}
    ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
    #include <map_fragment>
    vec2 p=bed-vec2(0.,distanceUpstream);
    float t=streamTime;
    float lightPool=ripple(p*vec2(.42,.31)+.08*t);
    float drift=ripple(p*.71-.28*t);
    vec2 q=p*vec2(1.35,2.1)+vec2(drift,lightPool)*2.;
    float a=ripple(q+vec2(.42*t,-.3*t));
    float b=ripple(q.yx+vec2(.17*t,.56*t));
    float ray=1.-smoothstep(.0,.075+fwidth(a-b),abs(a-b));
    float shimmer=(.38+.62*drift)*ray;
    float sun=smoothstep(.16,.86,lightPool*.8+drift*.38);
    diffuseColor.rgb*=vec3(.57,.84,.8)*(.72+sun*(1.9+shimmer*2.3));
    `,
      );
  };
}
export const wakeSlots = 8;
export function river(sky: T.Texture) {
  const data = new Uint8Array(256 * 256);
  crypto.getRandomValues(data);
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat);
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.needsUpdate = true;
  const uniforms = {
    sky: { value: sky },
    bank: { value: sky },
    bankSize: { value: 1 },
    bankDepth: { value: 1 },
    noiseMap: { value: noise },
    waves: { value: waveMap() },
    sun: { value: sunlight },
    travel: { value: 0 },
    murk: { value: new T.Color() },
    murkiness: { value: 0.1 },
    mist: { value: new T.Color(0.3, 0.37, 0.4) },
    rocks: {
      value: Array.from({ length: wakeSlots }, () => new T.Vector3(0, 99, 0)),
    },
    burst: { value: new T.Vector4(0, 0, 9, 0) },
    time: { value: 0 },
    vista: { value: 0 },
    calm: { value: 0 },
    rapids: { value: 0 },
  };
  const sheet = new T.PlaneGeometry(54, 100, 168, 300).rotateX(-Math.PI / 2),
    grid = sheet.attributes.position;
  // WHY: cells stay fine near the swimmer and stretch towards the far shores.
  for (let i = 0; i < grid.count; i++) {
    const x = grid.getX(i),
      far = Math.max(0, -grid.getZ(i) - 10) / 40;
    grid.setX(
      i,
      x + Math.sign(x) * Math.max(0, (Math.abs(x) - 9) / 18) ** 3 * 90,
    );
    grid.setZ(i, grid.getZ(i) - far ** 3 * 190);
  }
  const mesh = new T.Mesh(
    sheet,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      vertexShader: `
uniform float time,calm,rapids,vista;
uniform vec4 burst;
varying vec3 p;
${valleyShader}${height}
void main(){
p=(modelMatrix*vec4(position,1.)).xyz;
p.y+=surface(p.xz);
float ring=length(p.xz-burst.xy)-burst.z*6.5;
p.y+=burst.w*.2*exp(-ring*ring*1.6)*exp(-burst.z*2.4);
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
      fragmentShader: `
uniform sampler2D sky,waves,bank;
uniform vec3 sun,murk,mist,rocks[${wakeSlots}];
uniform vec4 burst;
uniform float bankSize,bankDepth,travel,murkiness;
uniform float time,calm,rapids,vista;
varying vec3 p;
${valleyShader}${height}
vec3 panorama(vec3 r,float blur){
float climb=r.y/max(.05,length(r.xz))*mix(1.,1.45,vista);
vec2 st=vec2(.5+.377*atan(r.x,-r.z),.2229+.62*max(climb,.0));
vec3 c=texture2D(sky,vec2(st.x,min(st.y,.995)),blur).rgb;
return mix(c,vec3(.094,.127,.159),smoothstep(.91,1.09,st.y));
}
void main(){
float swell=p.y-rise(-p.z,vista);
vec3 eye=p-cameraPosition;
float dist=length(eye);
vec3 v=eye/dist;
vec2 q=vec2(p.x,p.z-travel-time*1.3);
vec2 swirl=texture2D(waves,q*.027+vec2(.009,.006)*time).rg-.5;
vec4 broad=texture2D(waves,q*vec2(.115,.074)+swirl*.05);
vec4 chop=texture2D(waves,q*vec2(.31,.205)-swirl*.04+vec2(.031,.043)*time);
vec4 fine=texture2D(waves,q*vec2(.94,.66)+vec2(-.052,.071)*time);
vec2 tilt=vec2(surface(p.xz+vec2(.05,0.))-surface(p.xz-vec2(.05,0.)),surface(p.xz+vec2(0.,.05))-surface(p.xz-vec2(0.,.05)))*10.;
vec2 slope=(broad.rg-.5)*.72+(chop.rg-.5)*.52+(fine.rg-.5)*.34*(1.-smoothstep(4.,18.,dist));
slope*=(1.+.45*rapids)*(1.-.86*calm);
float ring=length(p.xz-burst.xy)-burst.z*6.5;
slope+=normalize(p.xz-burst.xy+.001)*burst.w*sin(ring*7.)*exp(-ring*ring*.7)*exp(-burst.z*2.)*.7;
vec3 normal=normalize(vec3(-slope.x-tilt.x,1.,-slope.y-tilt.y));
float churn=0.;
for(int i=0;i<${wakeSlots};i++){
vec2 d=p.xz-rocks[i].xy;
float size=rocks[i].z;
if(size<=0.||abs(d.x)>5.||d.y<-3.||d.y>9.)continue;
float skirt=exp(-pow(max(0.,length(d*vec2(1.,.92))-size)*2.7,2.));
float arm=abs(abs(d.x)-size*.86-max(d.y,0.)*.21);
float tail=smoothstep(-.4,.5,d.y)*exp(-max(d.y,0.)*.3);
churn=max(churn,max(skirt,tail*(exp(-arm*arm*9.)+.5*(1.-smoothstep(0.,size,abs(d.x))))));
}
churn=max(churn,burst.w*exp(-burst.z*.8)*(1.-smoothstep(.4,1.,length(p.xz-burst.xy)/(1.6+burst.z*5.))));
float lace=broad.a*.3+chop.a*.42+fine.a*.36;
float patches=texture2D(waves,q*vec2(.045,.019)+swirl*.09).b;
float crest=smoothstep(.03,.17,swell+(chop.b-.4)*.16);
float cover=smoothstep(.36,.62,patches)*(.26+.5*rapids)+crest*(.2+.42*rapids)+churn*.92;
cover*=1.-calm;
float foam=smoothstep(1.02-cover*.86,1.3-cover*.72,lace+.42*fine.b+.24);
vec3 c;
float alpha=1.;
if(cameraPosition.y>0.){
vec3 r=reflect(v,normal);
r.y=abs(r.y);
vec3 mirror=panorama(r,1.2);
if(r.z<-.01){
vec3 hit=p+r*(-bankDepth-p.z)/r.z;
vec2 uv=hit.xy/(vec2(36.,18.)*bankSize)+vec2(.5,.192);
vec4 tree=texture2D(bank,clamp(uv,0.,1.),3.5);
if(p.z>-bankDepth)mirror=mix(mirror,tree.rgb,tree.a*.75*exp(-pow(atan(v.x,-v.z)*mix(5.5,1.6,calm),2.)));
}
float facing=max(0.,-dot(v,normal));
float f=.025+.975*pow(1.-facing,4.6);
f=min(f,.86);
float back=pow(max(0.,dot(normalize(v.xz),normalize(sun.xz))),3.);
vec3 body=vec3(.012,.047,.05)+vec3(.02,.075,.062)*smoothstep(-.05,.22,swell+chop.b*.12);
body+=vec3(.05,.12,.085)*back*smoothstep(.02,.2,swell+(chop.b-.4)*.2);
c=mix(body,mirror*1.06,f);
vec3 h=normalize(sun-v);
float spark=pow(max(0.,dot(normal,h)),420.);
float sheen=pow(max(0.,dot(r,sun)),46.);
c+=vec3(1.,.83,.6)*(spark*9.+sheen*.55)*(1.-.55*calm);
float lit=.42+.5*max(0.,dot(normal,sun))+.2*fine.b;
c=mix(c,vec3(.68,.78,.82)*lit,foam*(.93-.2*smoothstep(12.,40.,dist)));
alpha=mix(1.,mix(.8,1.,f),1.-smoothstep(3.,9.,dist));
alpha=max(alpha,foam);
alpha=min(alpha,1.-.35*calm);
c=mix(c,mist,smoothstep(mix(14.,30.,vista),mix(62.,250.,vista),dist)*.9*(1.-.6*calm));
}else{
vec3 inward=vec3(normal.x*1.25,-1.,normal.z*1.25);
inward=normalize(inward);
vec3 out0=refract(v,inward,1.333);
float open=dot(out0,out0)<.5?0.:1.;
float facing=abs(dot(v,inward));
float through=open*smoothstep(.62,.78,facing);
vec3 r=reflect(v,inward);
vec3 inside=murk*(.72+.5*max(0.,-r.y))+vec3(.02,.05,.045)*fine.b;
vec3 day=panorama(normalize(out0+vec3(0.,.001,0.)),1.)*vec3(.72,1.,.9)*1.5+vec3(.1,.19,.16);
c=mix(inside,day,through);
c+=vec3(1.,.93,.72)*pow(max(0.,dot(normalize(out0+1e-4),sun)),90.)*through*3.4;
float glint=pow(max(0.,dot(normalize(v+vec3(slope.x,0.,slope.y)*.5),sun)),14.);
c+=vec3(.62,.86,.68)*glint*(.25+.75*chop.b);
c=mix(c,vec3(.42,.62,.58)*(.5+.5*through),foam*.62);
c=mix(murk,c,exp(-murkiness*murkiness*dist*dist));
}
gl_FragColor=vec4(c,alpha);
#include <colorspace_fragment>
}`,
    }),
  );
  return { mesh, uniforms };
}

export function wakes(water: ReturnType<typeof river>, fish: T.InstancedMesh) {
  const m = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 4, 8),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: water.uniforms,
      vertexShader: `
  uniform float time,rapids,calm,vista;
  varying vec2 local;
  varying float strength;
  ${valleyShader}${height}
  void main(){
    vec3 origin=instanceMatrix[3].xyz;
    vec2 axis=normalize(instanceMatrix[2].xz+vec2(.0001));
    float z=uv.y;
    vec2 xz=origin.xz + (z*1.55-.55)*axis+vec2(axis.y,-axis.x)*position.x*1.24;
    local=vec2(position.x,z);
    float line=surface(origin.xz);
    strength=(1.-smoothstep(.085,.34,abs(origin.y-line)))*(1.-calm);
    gl_Position=projectionMatrix*viewMatrix*vec4(xz.x,surface(xz)+.024,xz.y,1.);
  }`,
      fragmentShader: `
  uniform float time;
  uniform sampler2D noiseMap;
  varying vec2 local;
  varying float strength;
  void main(){
    float x=abs(local.x),z=local.y;
    float tide=texture2D(noiseMap,local*vec2(.064,.11)-vec2(.0,time*.15)).r;
    float trail=abs(x-z*.34+.046*(tide-.5));
    float ridge=1.-smoothstep(.002,.07+.08*z,trail);
    float feather=smoothstep(.2,.8,tide)*ridge;
    float mask=smoothstep(0.,.24,z)*(1.-smoothstep(.36,1.,z));
    gl_FragColor=vec4(vec3(.71,.86,.83),strength*mask*feather*.64);
    #include <colorspace_fragment>
  }`,
    }),
    fish.count,
  );
  m.frustumCulled = false;
  m.instanceMatrix = fish.instanceMatrix;
  m.renderOrder = 1;
  return m;
}
