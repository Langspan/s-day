import * as T from "three";
export class Blast extends T.Group {
  age = 3;
  plume: T.InstancedMesh<T.PlaneGeometry, T.ShaderMaterial>;
  constructor(noise: T.Texture) {
    super();
    this.plume = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { age: { value: 0 }, noise: { value: noise } },
        vertexShader: `
 varying vec2 q;
 varying float id,h,fade;
 uniform float age;
 float rand(float n){return fract(sin(n*73.738)*894.222);}
 void main(){
 id=float(gl_InstanceID);
 float a=rand(id+4.)*6.283;
 float r=rand(id+16.);
 float t=max(.0,age-.16*rand(id+27.));
 float jet=step(.29,r);
 float v=mix(2.5,16.,r);
 h=max(0.,v*t-9.8*t*t);
 float radius=(.36+t*(1.+rand(id+35.)*4.))*(1.25-r*.9);
 vec3 center=vec3(cos(a)*radius,h,sin(a)*radius);
 vec4 eye=modelViewMatrix*vec4(center,1.);
 fade=smoothstep(1.6,6.,-eye.z);
 vec2 s=vec2(.46+1.3*t,.78+t*1.55+jet*1.14);
 eye.xy+=position.xy*s*(.58+rand(id+19.)*.62);
 q=uv;
 gl_Position=projectionMatrix*eye;
 }`,
        fragmentShader: `
 varying vec2 q;
 varying float id,h,fade;
 uniform float age;
 uniform sampler2D noise;
 float field(vec2 p){return texture2D(noise,p).r;}
 void main(){
 vec2 uv=q*.053+vec2(id*.031,age*.026);
 float n=.45*field(uv)+.27*field(uv*2.6)+.18*field(uv*5.)+.1*field(uv*14.);
 float a=max(0.,n+.28-length(q-.5)*1.65);
 float vapour=smoothstep(.09,.48,a)*(.29+.4*n)*(1.-smoothstep(.52,1.65,age));
 vec3 c=mix(vec3(.16,.14,.115),vec3(.66,.75,.8),smoothstep(.1,.67,n+h*.12));
 c+=vec3(1.1,.46,.13)*exp(-age*11.)*(1.-smoothstep(.0,3.,h));
 gl_FragColor=vec4(c,vapour*fade);
 #include <colorspace_fragment>
 }`,
      }),
      62,
    );
    this.plume.frustumCulled = false;
    this.plume.renderOrder = 1;
    this.add(this.plume);
    this.visible = false;
  }
  fire(x: number, z: number, strength: number) {
    this.position.set(x, 0, -z);
    this.scale.setScalar(strength);
    this.age = 0;
  }
  step(dt: number, speed: number) {
    this.age += dt;
    this.position.z += speed * dt;
    this.plume.material.uniforms.age.value = this.age;
    this.visible = this.age < 1.64 && this.position.z < -0.92;
  }
}
