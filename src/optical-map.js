// Corner-normalized fisheye after kivvng FisheyeEffect.ts, MIT.
// Film, marker field and CPU raycasting all use the same inverse lookup.
export const warpGLSL=`
  uniform float distortion,bend,aspect;
  vec2 tubeUV(vec2 p){
    vec2 q=p-.5;
    float base=1.+distortion*.085*(dot(q,q)-.50);
    vec2 ratio=vec2(aspect,1.);
    float r2=4.*dot(q*ratio,q*ratio)/dot(ratio,ratio);
    float pull=(1.+bend*r2*(1.+.18*r2))/(1.+1.18*bend);
    return .5+q*(base*pull);
  }`;
export function rayScale(p,aspect,lens){
  const f=1+lens.distortion*.085*(p.lengthSq()*.25-.5);
  const r=(p.x*p.x*aspect*aspect+p.y*p.y)/(aspect*aspect+1);
  return f*(1+lens.bend*r*(1+.18*r))/(1+1.18*lens.bend);
}
