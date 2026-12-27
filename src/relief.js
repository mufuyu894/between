import * as T from 'three';
import {connectGlass} from './field-contours.js';
import {recording} from './content/modules/cane-peaks.js';

// The two channels keep their relative dynamics. The upper harmonics of the
// raw envelope break up the rim while the filtered peaks describe the ridges.
function envelopes(){
  const [L,R]=recording.tracks;
  const n=L.length, data=new Uint8Array(n*4);
  for(const [ch,a] of [L,R].entries())for(let i=0;i<n;i++){
    const mean=[1,2,4,6,7,6,4,2,1].reduce((s,w,k)=>s+w*a[(i+k+n-4)%n],0)/33;
    data[i*4+ch]=Math.round(mean*255);
    data[i*4+ch+2]=Math.round(a[i]*255);
  }
  const map=new T.DataTexture(data,n,1,T.RGBAFormat);
  map.minFilter=map.magFilter=T.LinearFilter;map.wrapS=T.RepeatWrapping;map.needsUpdate=true;
  return map;
}

// A single draw of short, antialiased ribbons in world space. A stroke follows
// the actual spindle or driver, never the camera, and can pass behind a nearer set.
const vertex=`
uniform sampler2D envelopes;
uniform float distanceAlong,level,pixelSize;
attribute vec4 pen;
attribute float side;
varying float edge,light;
varying vec3 pigment;
varying float broken;
const float TAU=6.28318530718;
void main(){
  float u=pen.x, f=pen.y, role=pen.z, bank=pen.w;
  float x=position.x;
  float t=distanceAlong;
  float l=t*.53-x*.146;
  float gate=pow(.5+.5*cos(TAU*l),3.);
  float a=TAU*u;
  vec3 p=position;
  vec3 salt=vec3(.45,.83,.69);
  vec3 straw=vec3(1.,.63,.26);
  float power,stroke;
  broken=0.;
  {
    float cone=1.-role;
    float j=bank*.72+TAU*f*.81;
    float index=.037*t+.13*bank+.011*f+.017*cos(a+j*.2)+.038*sin(a-.39*t);
    vec4 data=texture2D(envelopes,vec2(index,.5));
    float hand=step(.5,mod(bank,2.));
    float v=mix(data.x,data.y,hand);
    float raw=mix(data.z,data.w,hand);
    float swell=pow(.5+.5*sin(a*3.-1.56*t+j*.29+.55*sin(2.*a)),2.);
    float location=cos(a-.49*t+bank*2.36+f*.68);
    float sweep=.64+.36*location;
    float notch=pow(.5+.5*sin(2.*a+bank*4.+t*.92-f*3.),2.);
    float pulse=.15+.65*gate+.26*swell;
    float ring=role>.5?.326:.213;
    if(bank>3.5)ring=.319;
    float r=ring*(1.+(f-.5)*mix(.272,.715,cone));
    float cut=(v-.24)*1.46+.1*(raw-v);
    float gain=mix(.081,.163,cone)*(.25+.75*f);
    r+=gain*(.052+.95*pulse)*(cut+.24*swell+.64*f*f*gate)*sweep;
    r+=.007*sin(4.*a+j-.3*t)*pulse;
    p+=normal*r;
    p.z+=.045+.047*pulse*v;
    float apex=1.-smoothstep(.032,.101,abs(f-.48));
    float focus=.13+.77*pow(sweep,1.8)+.23*notch;
    power=(.036+.19*gate+.19*apex+.095*v+.047*cone)*focus;
    power*=.59+.72*sin(3.141593*(f*.84+.08));
    power=power*mix(1.87,2.27,cone)+.11+.085*sweep;
    power+=.42*pow(max(.0,cos(a*2.-j-.64*t)),31.)*(.26+.74*gate);
    power*=1.-.41*f*f;
    broken=smoothstep(.62,.93,f)*.263;
    pigment=mix(salt,straw,clamp(.13+.72*hand+.23*role-.29*notch,0.,1.));
    stroke=.95+.25*apex;
  }
  vec4 view=modelViewMatrix*vec4(p,1.);
  float widthWorld=max(.0032,-view.z*pixelSize/projectionMatrix[1][1])*stroke;
  view.xyz+=mat3(modelViewMatrix)*normal*side*widthWorld;
  edge=side;light=level*power;
  gl_Position=projectionMatrix*view;
}`;
const fragment=`
varying float edge,light;
varying vec3 pigment;
varying float broken;
void main(){
  float a=1.-smoothstep(.16,.99,abs(edge));
  float paper=fract(sin(dot(floor(gl_FragCoord.xy),vec2(9.745,32.731)))*36791.125);
  a*=mix(.82,1.16,paper)*smoothstep(broken-.16,broken+.09,paper);
  gl_FragColor=vec4(pigment,a*light);
}`;
export function createEchoTraces(scene,devices){
  const P=[],N=[],U=[],S=[],indices=[];
  const V=T.Vector3;
  const path=(count,n,role,bank,point)=>{
    for(let lane=0;lane<count;lane++){
      for(let i=0;i<=n;i++){
        const [p,m]=point(i/n),a=P.length/3;
        for(const side of [-1,1]){
          P.push(p.x,p.y,p.z);N.push(m.x,m.y,m.z);
          U.push(i/n,lane/(count-1),role,bank);S.push(side);
        }
        if(i>0)indices.push(a-2,a-1,a,a,a-1,a+1);
      }
    }
  };
  function echo(p,q,role,bank,lines){
    path(lines,209,role,bank,t=>[p,new V(Math.cos(t*Math.PI*2),Math.sin(t*Math.PI*2),0).applyQuaternion(q)]);
  }
  for(const [id,rank,width,h] of [['air-driver',0,.646,.945],['audio-east',1,.655,.945],['rig-driver',4,.796,.51]]){
    const d=devices.get(id);
    if(!d)continue;
    const p=d.cabinet.localToWorld(new V(0,h*width,.008));
    echo(p,d.cabinet.quaternion,0,rank,16);
  }
  const reel=devices.get('reel-east');
  reel?.motion?.reels?.forEach((r,k)=>{
    const p=r.getWorldPosition(new V());
    p.z+=.058;
    echo(p,reel.cabinet.quaternion,1,k+2,9);
  });
  const geo=new T.BufferGeometry();
  for(const [name,values,dim] of [['position',P,3],['normal',N,3],['pen',U,4],['side',S,1]])
    geo.setAttribute(name,new T.Float32BufferAttribute(values,dim));
  geo.setIndex(indices);
  const uniforms={level:{value:0},distanceAlong:{value:0},pixelSize:{value:.002},envelopes:{value:envelopes()}};
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geo,material);
  mesh.name='04 / contact and aftersound';
  mesh.frustumCulled=false;mesh.renderOrder=12;mesh.visible=false;
  scene.add(mesh);mesh.updateWorldMatrix(true,false);
  const glass=connectGlass(devices,uniforms.envelopes.value);
  return (level,travel,age)=>{
    glass(level,travel,age);
    mesh.visible=level>.001;
    if(!mesh.visible)return;
    uniforms.level.value=level;
    uniforms.distanceAlong.value=travel;
    uniforms.pixelSize.value=2/Math.max(650,innerHeight);
  };
}
