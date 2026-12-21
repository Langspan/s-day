import * as T from "three";
export function river(sky: T.Texture) {
  const data = new Uint8Array(256 * 256);
  crypto.getRandomValues(data);
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat);
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.needsUpdate = true;
  const uniforms = {
    sky: { value: sky },
    noiseMap: { value: noise },
    time: { value: 0 },
    calm: { value: 0 },
    rapids: { value: 0 },
  };
  const mesh = new T.Mesh(
    new T.PlaneGeometry(54, 100, 144, 300).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      vertexShader: `
uniform float time,calm,rapids;
varying vec3 p;
void main(){
p=(modelMatrix*vec4(position,1.)).xyz;
float z=p.z-time*2.;
p.y+=(sin(z*2.+sin(p.x*2.))*0.064+sin(z*4.+p.x*2.)*.034+sin(z*8.-p.x*4.)*.012)*(1.+rapids*.7-calm*.88);
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
      fragmentShader: `
uniform sampler2D sky,noiseMap;
uniform float time,calm,rapids;
varying vec3 p;
float n(vec2 q){return texture2D(noiseMap,q/256.).r;}
float wave(vec2 q){
return n(q)*.56+n(q*2.3+time)*.26+n(q*5.7-time)*.12+n(q*15.)*.06;}
void main(){
vec3 v=normalize(p-cameraPosition);
vec2 q=p.xz*vec2(1.6,3.4)-vec2(.3,4.)*time;
float h=wave(q);
vec3 normal=normalize(vec3((wave(q+vec2(.12,0))-h)*2.,.55+calm,(wave(q+vec2(0,.12))-h)*3.));
vec3 r=reflect(v,normal);
vec3 c=texture2D(sky,clamp(vec2(.5+r.x*.46,.22+abs(r.y)*.85),.0,1.)).rgb;
float f=pow(1.-abs(dot(v,normal)),3.);
c=mix(vec3(.009,.044,.052)+h*.028,c,.18+.77*f);
c+=pow(max(0.,dot(r,normalize(vec3(.51,.32,-1.)))),170.)*vec3(2.,1.6,1.15);
float foam=smoothstep(.71,.86,h+p.y*.8+rapids*.1+n(q*27.)*.09);
c=mix(c,vec3(.79,.9,.96),foam*(1.-calm));
if(cameraPosition.y<0.)c=mix(vec3(.018,.11,.14),vec3(.52,.91,.96),h*h);
c=mix(c,vec3(.44,.51,.53),smoothstep(22.,65.,length(p-cameraPosition)));
gl_FragColor=vec4(c,1.-.35*calm);
#include <colorspace_fragment>
}`,
    }),
  );
  return { mesh, uniforms };
}
