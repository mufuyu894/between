// Strength of the echo stroke relative to the common pencil setting.
// A stronger second edge distinguishes a loose object at tower scale.
const print={id:'print',echo:1.65};
const watch={id:'watch',echo:1};
const control={id:'control',echo:.83};
const take={id:'take',echo:1.65};
const replay={id:'replay',echo:1.22};
export function profileFor(device){
  if(device?.config.replay)return replay;
  const type=device?.config.type;
  if(type==='print')return print;
  if(type==='inspect')return take;
  return type==='action'||type==='channel'?control:watch;
}

// The pen indicates the action. The label belongs to the physical object.
export function labelStyle(device){
  if(!device||device.config.type==='directory')return null;
  if(device.config.type==='print')return 'print';
  if(device.config.type==='inspect')return 'paper';
  return device.screen?'glass':'dial';
}
