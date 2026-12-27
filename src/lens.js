import {airLensGLSL} from './air-lens.js';
import {weatherGLSL} from './rain.js';
import {warpGLSL} from './optical-map.js';
import * as T from 'three';

const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const bloomShader=`
varying vec2 vUv;
uniform sampler2D src;
uniform vec2 stepUV;
uniform float threshold;
vec3 sampleBright(vec2 uv){
  vec3 c=texture2D(src,uv).rgb;
  float k=max(max(c.r,c.g),c.b);
  return c*mix(1.,smoothstep(.30,.85,k),threshold);
}
void main(){
  vec3 c=sampleBright(vUv)*.227027;
  c+=(sampleBright(vUv+stepUV*1.384615)+sampleBright(vUv-stepUV*1.384615))*.316216;
  c+=(sampleBright(vUv+stepUV*3.230769)+sampleBright(vUv-stepUV*3.230769))*.070270;
  gl_FragColor=vec4(c,1.);
}`;
const composite=`
${warpGLSL}
varying vec2 vUv;
uniform sampler2D src, haze, depthMap;
uniform vec2 pixel;
uniform float echoTime;
uniform vec4 beam;
uniform vec3 gel;
// Local contact obscurance from the depth pre-existing in the lens pass.
// Near and far match the tower camera. Reject distant silhouettes.
float eyeDepth(vec2 p){
  float value=texture2D(depthMap,clamp(p,vec2(0.),vec2(1.))).r;
  return 1.026/(38.-value*(38.-.027));
}
float lip(vec2 p,float z){
  float dz=z-eyeDepth(p);
  return smoothstep(.013,.10,dz)*(1.-smoothstep(.36,1.08,dz));
}
float occlusion(vec2 p,vec3 raw){
  float z=eyeDepth(p);
  vec2 t=pixel*clamp(.009/(pixel.y*max(1.,z)),1.35,3.5);
  float shade=lip(p+vec2(0.,t.y),z)+lip(p+vec2(0.,t.y*2.7),z)*.69
    +lip(p+vec2(t.x,0.),z)*.66+lip(p-vec2(t.x,0.),z)*.66
    +lip(p+t*vec2(1.6,1.7),z)*.55+lip(p+t*vec2(-1.6,1.7),z)*.55
    +lip(p-vec2(0.,t.y),z)*.42;
  return 1.-min(.34,shade*.109)*(1.-smoothstep(.09,.4,max(raw.r,max(raw.g,raw.b))));
}
uniform float time,grain,softness,bloom,dispersion,exposure,warmth,saturation,vignette,glitch;
float rnd(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 picture(vec2 p){return texture2D(src,clamp(p,vec2(0.),vec2(1.))).rgb;}
${airLensGLSL}
${weatherGLSL}
void main(){
  vec2 delta=vUv-.5;
  float r=dot(delta,delta);
  vec2 p=tubeUV(vUv);
  if(cue.y>.001)p=headSlip(p);
  float row=floor(p.y*97.);
  float disturbance=step(.88,rnd(vec2(row,floor(time*21.))))*glitch*glitch;
  p.x+=(rnd(vec2(row*7.,floor(time*17.)))-.5)*disturbance*.068;
  vec2 rgb=delta*r*(dispersion*.006+disturbance*.008);
  vec3 original=picture(p);
  vec3 c=vec3(picture(p+rgb).r,original.g,picture(p-rgb).b);
  vec3 blurred=(picture(p+pixel*vec2(1.4,0.))+picture(p-pixel*vec2(1.4,0.))+
                picture(p+pixel*vec2(0.,1.4))+picture(p-pixel*vec2(0.,1.4)))*.25;
  c=mix(c,blurred,softness*.53)*occlusion(p,original);
  if(bloom>.001)c+=texture2D(haze,p).rgb*vec3(1.17,.85,.80)*bloom;
  c=max(vec3(0.),c*exposure-vec3(.0032));
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,saturation);
  c*=1.+vec3(.26,.01,-.22)*warmth;
  // A slight olive toe and warmer highlights on the surrounding room.
  c*=mix(vec3(.76,.90,.87),vec3(1.08,1.02,.97),smoothstep(.015,.34,l));
  c+=vec3(.0014,.003,.0019);
  c=c/(c+vec3(.83));
  c*=1.-smoothstep(.05,.52,r)*vignette;
  float noise=rnd(floor(gl_FragCoord.xy)+floor(time*24.)*vec2(23.,83.))-.50;
  c+=noise*(grain*(.21+.77*smoothstep(.005,.30,l))+disturbance*.10);
  if(beam.w>.001){
    vec2 q=(p-beam.xy)*vec2(aspect,1.)/max(.0001,beam.z);
    float r=dot(q,q*vec2(1.,1.45));
    float pass=exp(-r*.57);
    vec3 retained=c*(.47+.58*pass);
    vec3 spill=gel*(.068*pass+.086*exp(-r*1.47));
    c=mix(c,retained+spill,beam.w);
  }
  if(rain>.001)c=wetGlass(c,p);
  if(cue.y>.001)c=nocturne(c,p,noise);
  if(cue.z>.001){
    // A moving patch of grazing light picks up just the edges as it passes.
    // The unmarked cabinets keep their wood, original colours and moving film.
    float ripple=p.x*aspect-.58*p.y;
    float local=pow(.5+.5*cos(ripple*3.45-echoTime*2.13),4.);
    float dx=eyeDepth(p+pixel*vec2(1.,0.))-eyeDepth(p-pixel*vec2(1.,0.));
    float dy=eyeDepth(p+pixel*vec2(0.,1.))-eyeDepth(p-pixel*vec2(0.,1.));
    float ridges=smoothstep(.014,.134,abs(dx)+abs(dy));
    float light=smoothstep(.072,.38,dot(c,vec3(.31,.54,.15)));
    vec3 f=c*mix(vec3(.51,.605,.584),vec3(.87,.913,.81),light+.16*local);
    f+=vec3(.066,.074,.053)*ridges*local*(.25+.61*smoothstep(-.089,.072,dx+dy));
    c=mix(c,f,cue.z);
  }
  // Portrait shows extra rows. Keep their light subordinate to the centred set.
  c*=1.-.58*(1.-smoothstep(.51,.97,aspect))*smoothstep(.17,.49,abs(vUv.y-.5));
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
  #include <colorspace_fragment>
}`;
const uniforms=object=>Object.fromEntries(Object.entries(object).map(([key,value])=>[key,{value}]));
const pass=(fragmentShader,values)=>new T.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms:uniforms(values),depthWrite:false,depthTest:false,toneMapped:false});

export class AnalogLens {
  constructor(renderer){
    this.renderer=renderer;
    const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
    this.target=new T.WebGLRenderTarget(1,1,{type,samples:0,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
    this.temps=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}));
    this.blur=pass(bloomShader,{src:null,stepUV:new T.Vector2(),threshold:1});
    this.finish=pass(composite,{rain:0,beam:new T.Vector4(0,0,0,0),gel:new T.Color(),echoTime:0,cue:new T.Vector4(1,0,0,0),src:this.target.texture,depthMap:this.target.depthTexture,haze:this.temps[1].texture,pixel:new T.Vector2(),time:0,grain:0,softness:0,bloom:0,dispersion:0,distortion:0,bend:0,aspect:1,exposure:1,warmth:0,saturation:1,vignette:0,glitch:0});
    this.screen=new T.Scene();this.camera=new T.Camera();this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.finish);
    this.quad.frustumCulled=false;
    this.screen.add(this.quad);
  }
  resize(w,h){
    this.target.setSize(w,h);
    for(const t of this.temps)t.setSize(Math.max(1,Math.floor(w*.34)),Math.max(1,Math.floor(h*.34)));
    this.finish.uniforms.aspect.value=w/h;
    this.finish.uniforms.pixel.value.set(1/w,1/h);
  }
  draw(scene,camera,settings,exposure,time,glitch,score){
    const r=this.renderer;
    r.setRenderTarget(this.target);
    r.render(scene,camera);
    if(settings.bloom>.001){
      this.quad.material=this.blur;
      const u=this.blur.uniforms;
      for(const [i,temp] of this.temps.entries()){
        u.src.value=i?this.temps[0].texture:this.target.texture;
        u.threshold.value=1-i;
        u.stepUV.value.set(i?0:1.4/temp.width,i?1.4/temp.height:0);
        r.setRenderTarget(temp);r.render(this.screen,this.camera);
      }
    }
    this.quad.material=this.finish;
    const u=this.finish.uniforms;
    for(const [name,value] of Object.entries(settings))u[name].value=value;
    u.exposure.value=exposure;u.time.value=time;u.glitch.value=glitch;
    u.cue.value.copy(score.cue);u.beam.value.copy(score.beam);u.gel.value.copy(score.gel);
    u.echoTime.value=score.travel;u.rain.value=score.rain;
    r.setRenderTarget(null);r.render(this.screen,this.camera);
  }
}
