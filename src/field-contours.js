import * as T from 'three';

// Trace in the glass UVs, before the CRT's scan, tint, dust and reflection.
// A single horizontal carrier is repeated in depth. The distance away
// from each lip is strictly ordered, so no two strokes cross.
export const fieldWaveGLSL=`
uniform sampler2D echoTrack;
uniform vec4 echoDial;       // travelled distance, local time, channel, intervals
vec3 fieldScan(vec3 film,vec2 uv,float gain,float label){
  float bank=echoDial.z;
  float upper=step(.5,uv.y);
  float x=uv.x;
  float y=min(uv.y,1.-uv.y);
  float wing=abs(2.*x-1.);
  float end=1.-smoothstep(.855,.993,wing);
  float t=echoDial.x;
  float rawClock=echoDial.y;
  // The second edge is the delayed return from the opposite track.
  float channel=mod(bank+upper,2.);
  float q=x-.5;
  float k=.014*t+.037*q+.071*bank-.0058*upper;
  vec4 a=texture2D(echoTrack,vec2(k,.5));
  vec2 b=texture2D(echoTrack,vec2(k+.0026,.5)).xy;
  vec2 c=texture2D(echoTrack,vec2(k-.0026,.5)).xy;
  vec2 pulse=.57*a.xy+.215*(b+c);
  float amp=mix(pulse.x,pulse.y,channel);
  float beat=mix(a.z,a.w,channel);
  // The field-audio title already has its own animated trace. Excite only
  // that band, leaving the lettering and its counter free of extra lines.
  if(abs(bank-3.)<.5){
    float tube=smoothstep(.39,.46,uv.y)*(1.-smoothstep(.73,.82,uv.y));
    return film*(1.+gain*tube*(.18+.84*amp+.16*beat));
  }
  float phase=2.18*t-1.41*upper+bank*.77;
  float sway=.5+.5*cos(12.57*q-phase+.7*sin(q*9.+t*.65));
  float peak=pow(.5+.5*cos(25.1*q-phase*1.58+.87*sin(14.1*q-.64*t)),2.);
  float edge=.048+.022*wing*wing+.074*pow(wing,11.);
  float tide=.5+.5*cos(rawClock*1.86-.84*upper);
  float swell=1.-.71*tide*tide*tide;
  float live=(.055*sway+.074*peak+.203*amp+.026*beat)*swell;
  float width=.082+(.39+.61*sway)*live;
  width*=mix(1.,.87,upper)*(.65+.35*gain)*(1.-.38*pow(wing,6.));
  // Taper the upper return behind the on-glass action. Typeset the cue last.
  end*=1.-upper*min(label,1.)*smoothstep(.27,.58,x);
  edge+=(.022*sway+.035*peak+.039*amp)*swell;
  // Reserve the bottom sixth for the movie title in either language.
  if(bank<.5 && upper<.5){
    edge=.024+(.017*sway+.022*peak)*swell+.043*pow(wing,9.);
    width=.045+.048*(1.-exp(-5.6*(width-.08)));
  }
  // Keep the centre open on movies and clear of the native scope trace.
  float limit=bank>3.5?.264:.342;
  float room=max(.04,limit-edge);
  width=room*(1.-exp(-1.42*width/room));
  float v=(y-edge)/max(.022,width);
  float depth=clamp(v,0.,1.);
  float lanes=echoDial.w;
  if(bank<.5 && upper<.5)lanes=4.;
  float path=v*lanes;
  float nearest=clamp(floor(path+.5),0.,lanes);
  float aa=clamp(length(vec2(dFdx(path),dFdy(path))),.001,1.);
  float d=abs(path-nearest);
  float primary=1.-smoothstep(.0,.71,abs(nearest-lanes*.50));
  float hot=1.-smoothstep(.12,1.05,d/aa/(.85+.37*primary));
  float halo=exp(-d/max(.034,aa*.92));
  float density=1.-.75*smoothstep(.36,.86,aa);
  float spark=pow(.5+.5*cos(11.8*x-phase-.1*nearest),5.);
  float power=(.52+.43*primary+.37*spark+.20*depth+.24*amp)*(.68+.32*swell);
  vec3 cold=vec3(.26,.87,.76),warm=vec3(1.,.61,.27);
  vec3 tone=mix(cold,warm,.08+.68*mod(bank,2.)+.09*upper);
  tone=mix(tone,vec3(1.04,1.05,.82),.19+.35*primary+.19*spark);
  float ink=(hot+.19*halo)*power*density*end;
  float lip=1.-smoothstep(.015,.10,abs(y-edge-.5*width)-width*.5);
  vec3 print=mix(film,vec3(.32,.47,.45)*dot(film,vec3(.26,.57,.17)),.32);
  print*=1.-lip*end*.48;
  return mix(film,print+tone*ink*1.27,gain);
}`;

// One short control record per set. Each reuses the deck's L/R peak
// texture and framebuffer. No overlay mesh or extra render pass.
export function connectGlass(devices,track){
  const inputs=[];
  for(const [id,bank,intervals,delay] of [
    ['echo-master',0,6,0],
    ['east-micro',1,4,.44],['east-colour',2,4,.69],
    ['air-carrier',3,6,.92],['echo-index',4,4,.36],
    ['air-scope',5,6,.79],['air-matrix',6,4,1.08]
  ]){
    const u=devices.get(id)?.screen?.panel.material.uniforms;
    if(!u)continue;
    u.echoTrack.value=track;
    u.echoDial.value.set(0,0,bank,intervals);
    inputs.push([u,delay]);
  }
  let active=false;
  return (level,travel,age)=>{
    if(!active&&level<=.0001)return;
    active=level>.0001;
    for(const [u,delay] of inputs){
      u.listen.value=active?level*T.MathUtils.smoothstep(level,.18*delay,.68+.18*delay):0;
      u.echoDial.value.x=travel*.94-delay;
      u.echoDial.value.y=age-.8*delay;
    }
  };
}
