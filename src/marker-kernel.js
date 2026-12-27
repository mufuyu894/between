import {warpGLSL} from './optical-map.js';
// Hand-drawn ink after kivvng MarkerOutlineEffect.ts (MIT).
export const markerKernel = `
uniform sampler2D fieldTexture, sceneColor;
uniform vec3 outlineColor;
uniform vec4 region;
uniform vec2 uCssSize;
uniform float uWidth,dashes,uOpacity,uSecondOpacity,coverage,glow;
uniform float uStep,uRatio,uWobble,uPressure,uBreak,uSpacing;
uniform float uLift,uStrike,uReveal;
${warpGLSL}
varying vec2 vUv;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float paper(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
// Shift the blurred field before tracing it. This moves the stroke over the
// silhouette instead of just varying its opacity along a fixed perimeter.
vec2 stroke(vec2 uv,vec2 p,vec2 seed,float width,float outset){
  vec2 tick=seed+vec2(mod(uStep,64.),floor(uStep/64.))*vec2(2.31,3.97);
  vec2 pen=p/96.+tick;
  vec2 w=vec2(paper(pen),paper(pen.yx+5.9))-.5;
  float tooth=paper(p/13.+tick.yx+13.7);
  vec2 shift=(w*2.86+vec2(.67,-.52)*(tooth-.5))*uWobble;
  float f=texture2D(fieldTexture,uv+shift/uCssSize).r;
  float grad=max(length(vec2(dFdx(f),dFdy(f))),.00001);
  float sd=(f-.43)/(grad*uRatio);
  float press=1.+uPressure*(1.8*paper(p/62.+tick*.84)-.85);
  float fleck=paper(p/32.+seed+floor(uStep*.5)*.17);
  float density=.60*fleck+.26*paper(p/65.+tick.yx)+.14*tooth;
  float dry=mix(1.,smoothstep(uBreak-.086,uBreak+.11,density),smoothstep(0.,.12,uBreak));
  float d=abs(sd+outset);
  float r=width*press*.5*(.48+.52*dry);
  float aa=.78/uRatio;
  float mark=1.-smoothstep(r-aa,r+aa,d);
  float key=1.-smoothstep(r+.67-aa,r+1.18+aa,abs(sd+outset-.83));
  float wet=glow*exp(-d/max(.85,width*.91));
  return vec2(min(1.,mark+wet),key)*dry;
}
void main(){
  vec2 uv=tubeUV(vUv);
  vec2 p=(uv-region.xy)*uCssSize;
  vec2 q=(uv-region.xy)/max(region.zw,vec2(.0001));
  float f=texture2D(fieldTexture,uv).r;
  float size=uWidth*(1.+uStrike*.44);
  vec2 a=stroke(uv,p,vec2(1.7,3.1),size,.53+uStrike*1.4);
  vec2 b=stroke(uv,p,vec2(9.3,15.1),size*.62,uSpacing+uStrike*2.)*uSecondOpacity;
  // Two wet passes, starting at opposite corners and running towards one another.
  float sweep=abs(q.x-q.y)*.5;
  float edge=1.-coverage+uReveal*.85;
  float arc=smoothstep(edge-.12,edge+.15,sweep);
  arc=mix(arc,1.,smoothstep(.91,1.,coverage-uReveal));
  // Controls have broken ink with longer inscribed strokes, never a marching dash.
  if(dashes>.5){
    float t=fract((p.x*.76+p.y+paper(p/80.)*13.)/max(28.,size*10.));
    b*=smoothstep(.0,.09,t)*(1.-smoothstep(.63,.79,t));
    a*=mix(.42,1.,smoothstep(.025,.095,t));
  }
  float ink=max(a.x,b.x)*arc;
  float key=max(a.y,b.y)*arc*.66;
  float fill=smoothstep(.42,.68,f)*uLift*(.61+.54*uStrike);
  float opacity=ink+(1.-ink)*(key+(1.-key)*fill);
  if(opacity<.001)discard;
  // Re-light only the visible, depth-tested object. Keep the grain and inks
  // separate so black lettering and bright CRT content remain legible.
  vec3 raw=texture2D(sceneColor,uv).rgb;
  vec3 lit=1.-exp(-raw*vec3(3.45,3.23,2.84));
  lit+=vec3(.111,.080,.038)*(1.+uStrike);
  vec3 rim=mix(outlineColor,vec3(1.,.99,.82),clamp(b.x-a.x,0.,1.)*.54+uStrike*.22);
  vec3 rgb=rim*ink+(1.-ink)*(vec3(.012,.005,.008)*key+(1.-key)*lit*fill);
  gl_FragColor=vec4(rgb/opacity,opacity*uOpacity);
  #include <colorspace_fragment>
}`;
