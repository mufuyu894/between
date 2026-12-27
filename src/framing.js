// A single lens for the entire rail. Only a resize or an explicit optical
// adjustment can change the scale of an object at a given depth.
const clamp01=x=>Math.min(1,Math.max(0,x));
export function framing(c,aspect){
  const portrait=clamp01((1.05-aspect)/.45);
  const fov=c.fov+9*portrait*portrait*(3-2*portrait);
  const tan=Math.tan(fov*Math.PI/360);
  const fit=.64+4.98/(2*tan*aspect);
  const z=c.z-4.86+Math.max(5.93,Math.min(15.2,fit));
  const x=-Math.max(0,z-4.86)*Math.tan(1.5*Math.PI/180);
  return {x,z,tan,fov};
}
