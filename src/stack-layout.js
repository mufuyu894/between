// The same physical block, including its playback and cabling, travels with its project.
import {pile,stops,floor} from './pile-64.js';
import {order,programmes} from './content/catalog.js';
import {mounts,unions} from './bearings.js';
import {blocks,returns,seams} from './sections.js';
export const bearings={...mounts};
if(order.length!==4||new Set(order).size!==4||order.some(id=>!['phones','room','wall','cane'].includes(id)))throw Error('Check the four keys in content/catalog.js');
export const route=['home',...order,'about'];
export const placements=[], owners=new Map(), stations={};
const cameraX={home:0,phones:-.11,room:-.018,wall:-.12,cane:-.08,about:-.05};
export const assembled=route.join('/')==='home/phones/room/wall/cane/about';
export const endDepth=assembled?-floor-1.12:null;
if(assembled){
  Object.assign(stations,stops,{about:{...stops.about,y:stops.about.y+.247},room:{...stops.room,x:-.108},
    wall:{...stops.wall,x:-.097,y:stops.wall.y+.814}});
  for(const [pose,station,on] of pile){
    const id=pose[0];
    placements.push(pose.slice());
    owners.set(id,station);
    bearings[id]={fit:on.length?'cabinet':'floor',on,gap:.00055};
  }
}else{
// Retain the original interchangeable blocks for other catalogue permutations.
const shift=(rows,y,id)=>{for(const row of rows){
 const r=row.slice();r[5]-=y;
 if(owners.has(r[0]))throw Error('Repeated installation ID '+r[0]);
 placements.push(r);owners.set(r[0],id);
}};
let y=0;
route.forEach((id,i)=>{
 if(i){
   const [h,bridge]=seams[route[i-1]+'-'+id];
   Object.assign(bearings,unions[route[i-1]+'-'+id]);
   shift(bridge,y,route[i-1]);y+=h;
 }
 stations[id]={x:cameraX[id],y};
 shift(blocks[id],y,id);
});
shift(returns,0,'ambient');
}
// Room for the players on actual cabinet tops. Retain the monitor and
// speaker as a recessed column behind the brass bell.
if(assembled){
  const adjust=(id,values)=>Object.assign(placements.find(r=>r[0]===id),values);
  adjust('west-record',{1:'dial64',3:.790,4:-2.125,6:.988,8:0,10:[.89,3.95]});
  adjust('low-right-scope',{3:.984,4:-1.978,5:-7.644,6:.638,7:.028,10:[.73,1.32]});
  adjust('middle-left-crt',{5:-6.709,6:.204,10:[1.50,1.67]});
  adjust('middle-edge-left',{6:.205});
  adjust('field-spin',{6:.335});
  adjust('low-left-radio',{6:.813,10:[1,1.48]});
  adjust('return-loop',{6:.079});
  adjust('loop-bottom',{6:1.11,10:[1,1.38]});
  adjust('end-amp',{6:1.07,10:[1,1.36]});
}
// Per-station offsets keep props in the right block when the programme order changes.
const props=[
  // id, model, width, x, bottom y, front z, roll, yaw, anchor, mount
  ['studio-phones','headphones',.53,-1.064,-3.245,1.002,-.139,.34,'field-west-screen','hook'],
  ['hotel-key','key',...(assembled?[.213,-.084,-6.589,.882,-.10,.11]:[.259,-.062,-6.498,.944,-.085,.11]),'large-404','hook'],
  ['hotel-horn','gramophone',.755,-1.989,-6.708,1.078,0,.309,'west-record','cabinet'],
  ['film-disc','cd',.435,-1.593,-9.616,.774,.108,.119,'low-left-radio','cabinet'],
  ['night-lp','turntable',1.18,-.231,-21.888,1.036,-.01745,-.05236,'loop-bottom','cabinet']
];
for(const [id,kind,w,x,y,z,roll,yaw,anchor,fit] of props){
  const key=owners.get(anchor);
  const base=placements.find(row=>row[0]===anchor);
  const pose=pile.find(([r])=>r[0]===anchor)[0];
  placements.push([id,kind,null,w,x+(base[4]-pose[4]),y+(base[5]-pose[5]),z,roll,yaw,0]);
  bearings[id]={fit,on:[anchor],gap:.00055};owners.set(id,key);
}
for(const p of Object.values(programmes))if(!owners.has(p.main))throw Error('Receiver missing '+p.main);
export const atDepth=y=>route.reduce((a,b)=>Math.abs(y-stations[b].y)<Math.abs(y-stations[a].y)?b:a);
export function railX(y){
  const i=route.findIndex(key=>stations[key].y>y);
  if(i<1)return i===0?0:stations.about.x;
  const a=stations[route[i-1]],b=stations[route[i]];
  const t=(y-a.y)/(b.y-a.y);
  return a.x+(b.x-a.x)*t*t*(3-2*t);
}
