import * as T from 'three';

// Each streak has a world-space length and a depth in the same z-buffer as
// the appliances. The far layer is interrupted by cabinets. The near layer is
// softer and catches light along the edges of the glass.
const dropsVertex=`
uniform float rainAmount,sheetTime;
attribute vec4 variation;
varying float wet;
varying vec2 brush;
void main(){
  float k=variation.x,v=variation.y;
  float speed=2.7+v*2.8;
  float z=.018+3.64*k*k;
  if(k<.25)z-=.94;
  float d=max(.73,cameraPosition.z-z);
  float width=2.*d/projectionMatrix[0][0];
  float height=2.*d/projectionMatrix[1][1];
  float fall=speed*sheetTime+variation.z*9.127;
  float y=height*(.57-1.14*fract(fall/(height*1.14)));
  float wind=.084+.047*sin(sheetTime*1.03+z*.36);
  float x=width*(fract(variation.w-.082*speed*sheetTime/width)-.5)+.019*sin(variation.z*73.+sheetTime*2.36);
  float len=(.015+.048*v+.028*k*k)*(.7+.42*rainAmount);
  float w=(.00155+.00146*k*k)*max(.95,d*.28);
  float j=position.y*len;
  vec3 rain=vec3(cameraPosition.x+x+j*wind+w*position.x,cameraPosition.y+y+j,z);
  vec4 view=modelViewMatrix*vec4(rain,1.);
  brush=position.xy;
  wet=rainAmount*(.061+.178*v*v)*(.51+.49*smoothstep(-.35,.61,z))*(1.-.46*k*k);
  gl_Position=projectionMatrix*view;
}`;
const dropsFragment=`
varying vec2 brush;
varying float wet;
void main(){
  float streak=smoothstep(0.,.82,1.-abs(brush.x));
  float head=smoothstep(-1.,-.79,brush.y)*(1.-smoothstep(-.81,.926,brush.y));
  gl_FragColor=vec4(.596,.749,.741,wet*streak*head);
}`;
// Only the last few droplets bounce. Each anchor is an existing exposed rim.
const impactsVertex=`
uniform float rainAmount,sheetTime;
attribute vec4 launch;
varying float wet;
void main(){
  float t=fract(sheetTime*launch.x+launch.y);
  float height=(t-t*t)*4.*launch.w;
  vec3 at=position+vec3(t*launch.z,height,height*.31+.013*t);
  vec4 view=modelViewMatrix*vec4(at,1.);
  gl_Position=projectionMatrix*view;
  gl_PointSize=max(1.,7./-view.z)*(1.54-.62*t);
  wet=rainAmount*(1.-t)*.71;
}`;
const impactsFragment=`
varying float wet;
void main(){
  float dot=1.-smoothstep(.17,.50,length(gl_PointCoord-.5));
  gl_FragColor=vec4(.71,.77,.746,dot*wet);
}`;
export function makeWeather(base){
  let seed=502831;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const amount={value:0},seconds={value:0};
  const uniforms={rainAmount:amount,sheetTime:seconds};
  function add(geom,vert,frag,Class){
    const mat=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,depthTest:true,
      side:T.DoubleSide,blending:T.AdditiveBlending});
    mat.forceSinglePass=true;
    const item=new Class(geom,mat);
    item.renderOrder=15;item.frustumCulled=false;item.visible=false;base.add(item);
    return item;
  }
  const geo=new T.BufferGeometry(),vertices=[],stream=[],index=[];
  for(let i=0;i<1640;i++){
    const angle=[rand(),rand(),rand(),rand()],p=i*4;
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){vertices.push(x,y,0);stream.push(...angle)}
    index.push(p,p+1,p+2,p,p+2,p+3);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('variation',new T.Float32BufferAttribute(stream,4));geo.setIndex(index);
  const sheet=add(geo,dropsVertex,dropsFragment,T.Mesh);
  const hits=new T.BufferGeometry(),marks=[],timings=[];
  // Joystick ledge, left tape deck, screen bezels and the speaker seam.
  for(const [x,y,z,width,count] of [[-.037,-2.951,1.002,1.382,29],[-1.357,-2.155,.674,.84,11],
      [-2.14,-2.658,.46,.43,6],[1.33,-2.369,.648,.75,9],[2.12,-3.70,.452,.549,10],
      [1.29,-2.985,.686,.78,11],[-.06,-1.642,.927,1.31,11]]){
    for(let k=0;k<count;k++){
      const u=rand()-.5;
      marks.push(x+u*width,y-.019*u,z+rand()*.016);
      timings.push(.73+.98*rand(),rand(),(rand()-.5)*.138,.018+.063*rand());
    }
  }
  hits.setAttribute('position',new T.Float32BufferAttribute(marks,3));
  hits.setAttribute('launch',new T.Float32BufferAttribute(timings,4));
  const spray=add(hits,impactsVertex,impactsFragment,T.Points);
  return (time,rain)=>{
    spray.visible=sheet.visible=rain>.004;
    seconds.value=time;amount.value=rain;
  };
}

// Beads sit on the viewer's side of the front glass. Their refraction samples
// the live picture (including the CRT, moving fabric and the rain behind them).
export const weatherGLSL=`
uniform float rain;
vec4 waterCell(vec2 p, vec2 count, float moving){
  vec2 q=p*vec2(aspect,1.)*count;
  vec2 tile=floor(q);
  float shift=moving*time*(.047+.121*rnd(vec2(tile.x,42.)));
  q.y+=shift;tile.y=floor(q.y);
  float j=rnd(tile+count*1.51);
  float k=rnd(tile.yx+count*2.3);
  vec2 local=fract(q)-.5;
  local.x-=(j-.5)*.63+.024*sin(q.y*6.+time*1.33)*moving;
  local.y-=(k-.5)*(.73-.25*moving);
  float r=(.010+.041*j*j)*(1.+moving*.19);
  vec2 d=local*vec2(1.,count.x/count.y);
  d.y*=1.-moving*.22;
  float len=length(d)/r;
  float flow=smoothstep(.04,.21,local.y)*(1.-smoothstep(.21,.414,local.y));
  float drip=moving*flow*exp(-abs(local.x)*184.);
  float bead=1.-smoothstep(.39,1.15,len);
  float spec=exp(-length(d/r-vec2(-.26,.35))*6.);
  float light=spec*.46+bead*(.018-.017*clamp(-d.y/r,.0,1.))+.037*drip;
  float ok=smoothstep(.34,.79,k);
  return vec4(d/r*bead,light,bead+.37*drip)*ok;
}
vec3 wetGlass(vec3 c,vec2 p){
  vec4 dew=waterCell(p,vec2(18.,13.),0.)+waterCell(p,vec2(7.,4.),1.);
  float mist=smoothstep(.39,.91,p.y)*.018;
  float sparkle=dot(c,vec3(.30,.58,.12));
  vec3 storm=c*vec3(.755,.934,1.04)+vec3(.002,.006,.011)*(.52+sparkle);
  storm+=vec3(.36,.484,.544)*mist;
  if(dew.w>.002){
    vec3 lens=picture(p+vec2(1./aspect,1.)*dew.xy*.039);
    vec3 shine=lens/(lens+.86);
    storm=mix(storm,shine*vec3(.87,1.,1.1),min(.63,.61*dew.w));
    storm+=vec3(.703,.811,.831)*dew.z;
  }
  return mix(c,storm,rain);
}`;
