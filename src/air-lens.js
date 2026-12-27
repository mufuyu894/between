// One loss of horizontal lock on entry and between held negatives.
// The timing lives halfway between wheel detents, not on the stills.
export const airLensGLSL=`
uniform vec4 cue;
float filmLine(float a, float b, float w){return exp(-abs(a-b)*w);}
float badSplice(){
  float f=cue.w*26.;
  return 1.-smoothstep(.026,.463,min(abs(f-7.5),min(abs(f-13.5),abs(f-18.5))));
}
float dropout(){
  float f=26.*min(cue.w,1.-cue.w);
  return 1.-smoothstep(1.92,4.8,f);
}
vec2 headSlip(vec2 p){
  float state=cue.y;
  float stress=badSplice(),arrival=dropout();
  float clock=floor(time*14.);
  float phase=cue.w*26.;
  float band=floor(p.y*19.);
  float roll=fract(phase*.17+.013*time);
  float tear=1.-smoothstep(.007,.069,abs(p.y-roll));
  float trouble=state*(.16*tear+arrival*.91+stress);
  float f=floor(p.y*254.);
  float skew=(rnd(vec2(band,clock))-.5)*step(.78,rnd(vec2(band+7.,clock)));
  float jitter=sin(p.y*83.+phase*6.)*.004+sin(p.y*21.+clock*.33)*.009;
  p.x+=trouble*(jitter+.092*skew+(.015+tear*.053)*(rnd(vec2(f,clock))-.46));
  p.y+=state*stress*(.019*sin(phase*8.)+.009*tear);
  return p;
}
vec3 nocturne(vec3 c,vec2 p,float noise){
  float phase=cue.w*26.;
  float stress=badSplice(),arrival=dropout();
  float row=floor(p.y*298.);
  float track=filmLine(p.y,fract(phase*.17+.013*time),129.);
  float dead=step(.989,rnd(vec2(row,floor(time*11.))));
  float light=dot(c,vec3(.29,.61,.10));
  // Collapse the room lighting to cold ink while leaving the tungsten of
  // the hotel plates legible. The shadows keep their detail.
  float phosphor=smoothstep(.049,.307,light);
  vec3 room=mix(vec3(light),c,.70)*vec3(.35,.48,.54);
  vec3 lamp=c*vec3(1.22,1.06,.817)+vec3(.011,.006,.0025);
  vec3 a=mix(room,lamp,phosphor);
  float lineFault=arrival*.68+stress;
  float bleed=.002+(.011+.008*track)*lineFault;
  vec3 left=picture(p+vec2(bleed,0.)),right=picture(p-vec2(bleed,.001));
  a.r+=.27*clamp(left.r-light,0.,.73)*(.18+lineFault);
  a.b+=.17*clamp(right.b-light,0.,.65)*(.11+lineFault);
  a+=vec3(.98,.51,.26)*((.021+.17*lineFault)*dead*step(.31,noise+.2)+(.15+.68*lineFault)*track*max(.04,noise+.11));
  a+=vec3(.92,.69,.42)*noise*(.007+.026*lineFault);
  float curtain=1.-smoothstep(.113,.410,dot(p-.5,p-.5));
  a*=mix(.33,1.,curtain)*(1.-.36*stress);
  return mix(c,a,cue.y);
}`;
