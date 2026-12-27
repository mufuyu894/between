import * as T from 'three';

const cube=new T.BoxGeometry(1,1,1);
const shell=new T.MeshStandardMaterial({color:0x302a25,metalness:.26,roughness:.5});
const edge=new T.MeshStandardMaterial({color:0x9b8870,metalness:.55,roughness:.4});
const black=new T.MeshBasicMaterial({color:0x070604});
const glass=new T.MeshStandardMaterial({color:0x826e4a,roughness:.28,transparent:true,opacity:.21,depthWrite:false});
const led=new T.MeshBasicMaterial({color:0xc5ec94});
const V=T.Vector3,Q=T.Quaternion;
function slab(parent,mat,x,y,z,w,h,d){
  const m=new T.Mesh(cube,mat);m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
}
function dial(parent){
  const c=document.createElement('canvas');c.width=448;c.height=134;
  const g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(.166,.046),new T.MeshBasicMaterial({map}));
  parent.add(screen);screen.position.set(.333,.135,.012);
  let last='';
  return (m,loading)=>{
    screen.visible=!!m||loading;if(!screen.visible)return;
    const t=Math.floor(m?.currentTime||0);
    const num=n=>('0'+n).slice(-2);
    const text=loading?'  LOAD ': (m?.paused?'Ⅱ ':'▶ ')+num(Math.floor(t/60))+':'+num(t%60);
    if(last===text)return;last=text;
    g.fillStyle='#0a100d';g.fillRect(0,0,c.width,c.height);
    g.fillStyle='#90edb1';g.shadowColor='#36ff94';g.shadowBlur=10;
    g.font='bold 94px monospace';g.fillText(text,16,99,413);map.needsUpdate=true;
  };
}
const ease=v=>{const t=Math.max(0,Math.min(v,1));return t*t*(3-2*t);};
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const Z=new V(0,0,1),X=new V(1,0,0);
export function makeBay(scene,deck,width){
  const radio=deck.id==='archive-reels';
  const mount=new T.Group(),door=new T.Group();
  scene.add(mount);mount.add(door);mount.scale.setScalar(width);
  deck.cabinet.getWorldPosition(mount.position);deck.cabinet.getWorldQuaternion(mount.quaternion);
  const front=Z.clone().applyQuaternion(mount.quaternion);
  const center=radio?new V(0,.225,.032):new V(-.039,.135,.012);
  const slot=center.clone().multiplyScalar(width).applyQuaternion(mount.quaternion).add(mount.position);
  const lamp=slab(mount,led,radio?.14:.23,radio?.113:.077,.015,.012,.005,.003);
  const counter=radio?null:dial(mount);
  if(radio){
    // Hinged front-loading basket: the cassette slides behind a smoked window.
    slab(mount,black,0,.222,.001,.301,.216,.008);
    door.position.set(0,.122,.054);
    slab(door,glass,0,.10,.002,.273,.158,.004);
    for(const sign of [-1,1]){
      slab(door,shell,.14*sign,.102,-.018,.013,.205,.057);
      slab(door,edge,.14*sign,.102,.012,.002,.20,.001);
    }
    slab(door,shell,0,.01,-.018,.29,.021,.058);
    slab(door,shell,0,.193,.004,.29,.026,.013);
    slab(door,edge,0,.179,.009,.264,.003,.002);
    slab(door,edge,0,.197,.013,.066,.004,.004);
  }else{
    // A hinged dust flap pivots behind the lip. Leave a shadow at the throat.
    const {x,y,z}=center;
    slab(mount,black,x,y,z-.004,.45,.08,.007);
    for(const side of [-1,1]){
      slab(mount,shell,x+side*.229,y,z,.011,.089,.016);
      slab(mount,shell,x,y+side*.041,z,.458,.008,.015);
    }
    slab(mount,edge,x,y-.042,z+.008,.445,.0016,.001);
    door.position.set(x,y+.036,z+.002);
    slab(door,shell,0,-.036,0,.443,.072,.004);
    slab(door,edge,0,-.06,.002,.056,.0015,.001);
  }
  mount.visible=false;
  const local=new V(),rot=new Q(),tilt=new Q(),goal=new V();
  function step(a,t,m){
    const {rig,w,h,d}=a;
    const flight=ramp(t,0,1.14),feed=ramp(t,1.19,1.66),catchUp=ramp(t,1.73,2.09);
    const turn=ramp(t,.04,1.01),loaded=t>=2.34;
    const scale=width*(radio?.256:.397)/w;
    const height=h*scale,depth=d*scale;
    mount.visible=t>.06;
    lamp.visible=!!m&&!m.paused&&loaded;
    counter?.(loaded?m:null,t>1.13&&!loaded);
    if(radio){
      const angle=.69*ramp(t,.36,1.02)*(1-ramp(t,1.99,2.33));
      door.rotation.x=angle;
      // Lower to the stops, then the basket carries the tape in an arc.
      const progress=feed*.63+catchUp*.37;
      local.set(0,.024+height/width*.5+.229*(1-progress),-.012-depth/width*.5);
      local.applyQuaternion(door.quaternion).add(door.position);
      rot.copy(mount.quaternion).multiply(door.quaternion);
    }else{
      door.rotation.x=1.52*ramp(t,1.03,1.43)*(1-ramp(t,2.03,2.29));
      const gap=.071*(1-feed);
      const entry=.35*feed+.65*catchUp;
      local.copy(center);local.z+=height/width*(.5-1.14*entry)+gap;
      rot.copy(mount.quaternion).multiply(tilt.setFromAxisAngle(X,-Math.PI/2));
    }
    goal.copy(local).multiplyScalar(width).applyQuaternion(mount.quaternion).add(mount.position);
    const endZ=slot.distanceTo(a.dockEye);
    // Match apparent size throughout the approach instead of passing the eye.
    const mid=Math.sin(Math.PI*flight);
    rig.position.lerp(goal,flight).addScaledVector(front,Math.min(.16,endZ*.095)*mid);
    rig.position.y+=mid*(radio?.033:.075);
    rig.quaternion.slerp(rot,turn);
    rig.scale.setScalar(1+(scale-1)*flight);
    rig.visible=radio||t<2.10;
  }
  return {slot,front,pose:mount.quaternion,width,radio,step,
    hide(){mount.visible=false;}};
}
