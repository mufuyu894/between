import {alteredLobby} from './content/hotel-views.js';
import * as T from 'three';
import {asset} from './assets.js';

const sat=t=>Math.max(0,Math.min(1,t));
const smooth=x=>{x=sat(x);return x*x*(3-2*x)};
const cache=new Map();
function print(path){
  let plate=cache.get(path);
  if(!plate){
    if(path==='home/room-anomaly.jpg'){
      const stage=alteredLobby();
      plate=new T.CanvasTexture(stage);
      stage.ready.then(ready=>{if(ready)plate.needsUpdate=true;});
    }else plate=new T.TextureLoader().load(asset('content/'+path));
    plate.colorSpace=T.SRGBColorSpace;
    cache.set(path,plate);
  }
  return plate;
}
// This is a temporary second input, upstream of the physical phosphor, glass,
// dirt, shadows, depth texture and ink. Selection and playback stay untouched.
function light(d,source,opacity,gain,x=.5,y=.5,w=1,h=1,tracking=0){
  if(!d?.screen||opacity<=0||!source?.image?.width)return;
  const u=d.screen.panel.material.uniforms;
  u.cuePrint.value=source;u.cueCrop.value.set(x,y,w,h);
  u.cueLight.value.set(sat(opacity),gain,tracking);
}
const hotel=[
  // 3:2 location plates. One complete visit through the building and three
  // detail cameras. Y is measured from the bottom of the CRT texture.
  ['field-glass-00',1,.480,.505,.843,.972],
  ['field-glass-01',2,.535,.50,.873,1],
  ['field-glass-02',3,.457,.50,.871,1],
  ['field-glass-10',6,.58,.50,.74,1], // Keep the bedroom and its original framing.
  ['field-glass-11',54,.50,.505,.866,.977],
  ['field-glass-12',4,.472,.55,.775,.893],
  ['field-glass-20',2,.846,.628,.298,.341],
  ['field-glass-21',5,.756,.655,.348,.399],
  ['field-glass-22',3,.397,.554,.389,.456],
  ['large-404',5,.50,.53,1,.846],
  ['middle-left-crt',4,.453,.617,.44,.49],
  ['low-right-crt-tail',1,.501,.365,.513,.604],
  ['west-playback',54,.50,.502,.871,.98]
];
const path=[
  'low-center-crt','low-left-crt','low-left-crt-tail','low-center-crt-last',
  'low-right-monitor','relay-clock','low-right-number','low-center-crt'
];
const irisColors=['#fac39d','#f7c988','#e9c57b','#a7c7ba','#91d4e7','#8eacd3','#d39cb8','#eab697'];
const boxes=[
// shot scale, camera centre, emulsion tint, strength
  [1,.5,'#ffc892',.074],[1.45,.33,'#ecae60',.29],[1.26,.62,'#c5933d',.35],
  [1.92,.37,'#5b998f',.46],[2.38,.73,'#60b1c5',.54],[1.38,.5,'#2b5177',.61],
  [2.09,.45,'#aa525a',.57],[1.24,.51,'#d38466',.5]
];

// Keep only one eight-frame texture on the GPU. Freeze the departing receiver
// on its actual last transmitted frame. Advance the new set by the next twelve.
function contactPrint(){
  const page=document.createElement('canvas'),w=352,h=264;
  page.width=4*w;page.height=2*h;
  const c=page.getContext('2d',{alpha:false});
  const texture=new T.CanvasTexture(page);
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;texture.colorSpace=T.SRGBColorSpace;
  const strip=new Image();strip.decoding='async';strip.src=asset('content/channels/wind-frames.jpg');
  const last=Array(8).fill(-1);
  function paint(k,i){
    if(last[k]===i)return;
    last[k]=i;
    const [scale,centre,tone,strength]=boxes[k];
    const fx=i%8*w,fy=Math.floor(i/8)*208;
    const u=w*(1-1/scale),sx=fx+Math.min(u,Math.max(0,centre*w-.5*w/scale)),sy=fy+(1-1/scale)*42;
    c.save();c.translate(k%4*w,Math.floor(k/4)*h);
    c.beginPath();c.rect(0,0,w,h);c.clip();
    c.fillStyle='#0c0a0b';c.fillRect(0,0,w,h);
    const draw=(x=0,y=0)=>c.drawImage(strip,sx,sy,w/scale,208/scale,x,y+22,w,220);
    if(k===4||k===6){c.translate(w,0);c.scale(-1,1)}
    draw();
    if(k>0){
      c.globalCompositeOperation='color';c.fillStyle=tone;c.globalAlpha=.89;
      c.fillRect(0,21,w,h-42);
      c.globalCompositeOperation='multiply';c.globalAlpha=strength;c.fillRect(0,21,w,h-42);
      c.globalCompositeOperation='source-over';c.globalAlpha=1;
    }
    // Each new generation loses a different part of what the sender meant.
    // Crop to a listener, double her, reverse the emulsion, then return
    // both figures to the first tube with a displaced negative between them.
    if(k>=3){
      if(k===5){
        c.globalCompositeOperation='difference';c.fillStyle='#afedff';c.fillRect(0,22,w,h-44);
        c.globalCompositeOperation='screen';c.globalAlpha=.36;draw(21,-2);
      }else if(k===4||k===6){
        c.globalCompositeOperation='multiply';c.globalAlpha=.84;draw(34+7*Math.cos(i*.51),0);
        c.globalCompositeOperation='screen';c.globalAlpha=.24;draw(-22,0);
      }else if(k===7){
        c.save();c.beginPath();c.rect(169,21,183,h-42);c.clip();
        c.translate(w,0);c.scale(-1,1);
        c.globalCompositeOperation='difference';c.globalAlpha=.96;draw(17,0);c.restore();
        c.globalCompositeOperation='multiply';c.globalAlpha=.68;draw(-37,0);
        c.globalCompositeOperation='source-over';c.fillStyle='#ffd4a5';c.fillRect(168,22,3,h-44);
      }else{
        c.globalCompositeOperation='multiply';c.globalAlpha=.68;draw(18,0);
      }
      c.globalAlpha=1;c.globalCompositeOperation='source-over';
      for(let j=0;j<k*2;j++){
        const y=27+((i*12+19*j)%207),delta=Math.sin(i+j*4.83)*k*3;
        c.drawImage(page,k%4*w,Math.floor(k/4)*h+y,w,3,delta,y,w,3);
      }
      c.fillStyle='rgba(16,10,13,.27)';
      for(let y=23;y<241;y+=5)c.fillRect(0,y,w,1);
    }
    c.restore();
    texture.needsUpdate=true;
  }
  function set(frame){
    if(!strip.complete||strip.naturalWidth!==2816)return false;
    for(let k=0;k<8;k++)paint(k,Math.min(12*k+11,Math.max(k*12,frame)));
    return true;
  }
  return {texture,set};
}

export function makePrints(devices,practical,settings){
  const sources=[...devices.values()].filter(d=>d.screen).map(d=>d.screen.panel.material.uniforms.cueLight.value);
  const tubes=path.map(id=>devices.get(id));
  const points=tubes.map(d=>d?.screen.hook.getWorldPosition(new T.Vector3()));
  const bulb=practical.color.clone();
  const entrance=devices.get('large-404')?.screen?.hook.getWorldPosition(new T.Vector3());
  let blueprints,strip,floor=null,bank=null,frame=-1,receiver=null,wasLive=false,total=0;
  // Reuse the exact same encodings in the split screen and in the hotel matrix.
  function prepare(which){
    if(which==='room'&&!blueprints)blueprints=hotel.map(([name,n,...crop])=>{
      const src=n===1?'home/room-anomaly.jpg':n===54?'channels/change.jpg':'transitions/h'+n+'.jpg';
      return [devices.get(name),print(src),crop];
    });
    if(which==='wall')strip??=contactPrint();
  }
  function clear(){
    for(const val of sources)val.set(0,0,0);
    if(receiver)for(const d of tubes)if(d?.screen)d.screen.panel.material.uniforms.relay.value.set(0,0,0,0);
    signal.w=0;
    if(wasLive){
      practical.color.copy(bulb);practical.intensity=settings.light.practical;
      wasLive=false;
    }
    receiver=null;frame=-1;total=0;floor=null;bank=null;
  }
  function room(value,phase,clock){
    if(value<.001)return;
    prepare('room');
    const f=phase*26;
    const stage=f<7.5?0:f<13.5?1:f<18.5?2:3;
    // Cuts fall BETWEEN detents. A parked mouse always sees a clean plate.
    const cliff=Math.min(Math.abs(f-7.5),Math.abs(f-13.5),Math.abs(f-18.5));
    const seam=1-smooth(cliff/.48),edge=Math.min(f,26-f);
    const leadIndex=[9,5,4,0][stage];
    floor=hotel[leadIndex][1];
    const matrix=[-1,2,1,-1][stage];
    bank=matrix<0?'split':hotel[matrix][1];
    const flicker=.98+.021*Math.sin(clock*2.9)+.013*Math.cos(clock*4.83);
    for(let i=0;i<blueprints.length;i++){
      const [d,photo,crop]=blueprints[i],hero=i===9;
      if(!d)continue;
      // The closest set goes first. A roll passes through the remote feeds.
      const delay=hero?.04:i<9?.13+(i%3)*.29+Math.floor(i/3)*.48:1.07;
      const turn=smooth((edge-delay)/1.78)*Math.min(1,value*1.28);
      if(turn<=.001)continue;
      let image=photo,[x,y,w,h]=crop;
      let gain=i===3?3.54:2.82;
      if(hero){
        image=blueprints[leadIndex][1];
        x=.5;y=.50;w=1;h=.923;
        gain=[3.1,3.75,2.85,3.15][stage];
      }else if(i<9&&matrix>=0){
        // One unbroken 3:2 negative distributed over nine pieces of glass.
        // Keep the mullions in the crop instead of compressing the masks.
        image=blueprints[matrix][1];
        w=.297;h=.318;x=.5+(i%3-1)*.318;y=.5+(1-Math.floor(i/3))*.333;
        gain=matrix===2?2.68:3.32;
      }
      const changing=hero||i<9;
      const blackout=changing?1-seam*.89:1;
      light(d,image,turn,gain*blackout*flicker,x,y,w,h,.38+(changing?seam*2.2:0));
      if(image.image&&turn>.75)total++;
    }
    if(entrance){
      practical.position.copy(entrance);
      practical.position.x+=.666+.12*Math.sin(phase*6.28);
      practical.position.z+=.51;
      practical.position.y+=.14-.32*stage;
      practical.color.set(stage===2?'#d99c61':'#ff6228');
      practical.intensity=.50*value*(1-.86*seam)*flicker;
      wasLive=true;
    }
  }
  const lamp=new T.Vector3(),gel=new T.Color(),signal=new T.Vector4(),next=new T.Color();
  function wall(time,opacity,camera,clock){
    if(opacity<.001||!tubes.every(Boolean))return;
    prepare('wall');
    frame=Math.min(95,Math.max(0,Math.floor(time*96)));
    if(!strip.set(frame))return;
    const roll=Math.min(time*8,7.9999);
    const stage=Math.floor(roll),sub=roll-stage,to=Math.min(stage+1,7);
    const carry=stage<7?smooth((sub-.785)/.215):0;
    receiver=path[stage];
    for(let i=0;i<7;i++){
      const k=i===0&&roll>=6.72?7:i;
      const after=roll-k;
      const live=after>=0&&after<1;
      const incoming=after<0?smooth((after+.213)/.213):0;
      // A held outgoing frame burns in as an afterimage. Everything ahead
      // of the playhead is nearly unexposed until the line reaches it.
      const memory=after>=1?.155+.76*Math.exp(-2.65*(after-1)):0;
      const strength=live?1-.55*carry:incoming*.66;
      const gain=(.025+memory+(k===5?3.55:k===7?2.32:2.07)*strength);
      const jump=live?1-smooth(after/.155)+.74*carry:incoming;
      light(tubes[k],strip.texture,opacity,gain,(k%4+.5)*.25,1-(Math.floor(k/4)+.5)*.5,.2486,.494,.19+.81*strength);
      const l=tubes[k].screen.panel.material.uniforms.relay.value;
      l.set(strength,Math.max(0,Math.min(1,after)),jump,after<0?0:1);
    }
    // The CRT relay above works even with the lamp and lens spill disconnected.
    const amount=settings.projector.spotlight;
    if(!amount)return;
    lamp.copy(points[stage]).lerp(points[to],carry);
    gel.set(irisColors[stage]).lerp(next.set(irisColors[to]),carry);
    practical.position.lerp(lamp,amount);
    practical.position.z+=.49*amount;
    practical.color.lerp(gel,amount);
    const gain=(.93+.32*Math.sin(sub*Math.PI)+.18*Math.cos(clock*3))*opacity;
    practical.intensity=T.MathUtils.lerp(settings.light.practical,gain,amount);
    const radius=(tubes[stage].screen.width*(1-carry)+tubes[to].screen.width*carry)*.57/
      (2*Math.tan(camera.fov*Math.PI/360)*Math.max(.1,camera.position.z-lamp.z));
    lamp.project(camera);
    signal.set(lamp.x*.5+.5,lamp.y*.5+.5,radius,opacity*amount);
    wasLive=true;
  }
  return {clear,prepare,room,wall,light,signal,gel,inspect:()=>({frame,receiver,spotlight:signal.w,hotelInputs:total,floor,bank})};
}
