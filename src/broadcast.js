import {entrancePlate,entranceDuration} from './entrance.js';
import {makeBrake} from './shuttle.js';
import {tr} from './locale.js';
import {stations} from './stack-layout.js';
import {filmPrint} from './content/catalog.js';
import {createEchoPrint} from './echo-print.js';
import * as T from 'three';
import {aftertide} from './aftertide.js';
import {createBounce} from './phosphor-light.js';
import {updateDial} from './device-hardware.js';

const sat=v=>Math.max(0,Math.min(1,v));
const ramp=(a,b,t)=>{const f=sat((t-a)/(b-a));return f*f*(3-2*f)};
const wall=new Set(Object.keys(filmPrint.windows));
const gates={tide:new T.Vector3(.13,-stations.wall.y,4.2), start:new T.Vector3(.02,-.20,4.08), echo:new T.Vector3(.06,.15-stations.cane.y,4.17),field:new T.Vector3(1.2964,.029-stations.room.y,4.15)};
// Seconds on the signal bus, independent of frame rate. Receive stages are
// non-destructive takes, keeping manual tuning, paused decks and sound ownership.
const routes={
  start:[
    ['under-404-radio',0],['archive-crt',.22],['scope-crt',.61],['tune-radio',.72],['channel-crt',.93],
    ['right-crt-amp',1.19],['right-over-film',1.34],['main-over-bars',1.59],['main-over-film',1.83],
    ['archive-index',2.13],['archive-receiver',2.39],['archive-film',2.56],
    ['meter-console',2.79],['main-boom',2.91],['play-deck',3.03],['main-crt',3.35]
  ],
  echo:[
    ['echo-base',0],['air-scope',.16],['air-meter',.27],['air-carrier',.39],['east-transport',.71],
    ['east-micro',.95],['east-colour',1.32],['audio-east',1.57],['reel-east',1.82],
    ['relay-vu',2.18],['echo-index',2.4],['echo-master',2.92]
  ],
};
export function createBroadcast(scene,devices,settings,reduced,replay){
  const film=aftertide(),echo=createEchoPrint(),bounce=createBounce(scene);
  const tubes=[],machines=[],routeMap=new Map();
  let slot=null,age=0,boot=1,first=true,lastPulse=[];
  const title=window.stationIdent,brake=makeBrake();
  const skip=document.getElementById('skip'),send=document.getElementById('send');
  const enabled=()=>!!settings.show.transmit;
  for(const d of devices.values()){
    const c=d.cabinet.position;
    const seed=Math.abs(Math.sin(c.x*21+c.y*23)*4352)%1;
    const delay=({ 'archive-film':.13,'main-over-bars':.03,'main-over-film':.33,'archive-index':.42,
      'archive-crt':.24,'main-crt':.57,'right-over-film':.15,'scope-crt':.08,'play-deck':.25,
      'main-boom':.37,'under-404-radio':.065,'channel-crt':.46 })[d.id]??.04+seed*.54;
    if(d.screen){
      const u=d.screen.panel.material.uniforms;
      u.master.value=film.master;
      const point=d.screen.hook.getWorldPosition(new T.Vector3());
      const tube={u,point,device:d,delay,member:wall.has(d.id),field:d.id.startsWith('field-glass-')};
      tubes.push(tube);
    }
    if(d.motion||d.lamps.length||d.needle||d.config.route)machines.push({d,delay});
  }
  for(const [id,entries] of Object.entries(routes)){
    routeMap.set(id,new Map(entries.map(([name,t])=>[devices.get(name),t]).filter(([d])=>d)));
  }
  // Project through the original tube glass. The directory keeps its live
  // hit area, and every receiver continues to run its own decoder below.
  const origin=tubes.find(t=>t.device.id==='main-crt')?.point;
  const projector=new T.Vector3();
  const top=new Set([...routes.start.map(([id])=>id),'east-sweep']);
  const receivers=origin?tubes.filter(t=>top.has(t.device.id)):[];
  for(const t of receivers)t.lag=.19*t.point.distanceTo(origin);
  let plate=null;
  function entrance(){
    if(boot<1||!origin)return;
    if(slot==='entrance'){cancel();return;}
    plate??=entrancePlate();
    slot='entrance';age=0;lastPulse=[];
  }
  function transmitEntrance(camera){
    const duration=reduced?1.65:entranceDuration;
    if(age>=duration||!origin||Math.abs(camera.position.y-origin.y)>1.46){
      cancel();return;
    }
    projector.set(origin.x,origin.y,camera.position.z);
    const image=plate.paint(age,reduced);
    for(const {device:d,u,lag} of receivers){
      const delay=reduced?0:lag;
      const mix=ramp(0,reduced?.18:.31,age-delay)*
        (1-ramp(duration-(reduced?.28:.65),duration,age+delay*.7));
      if(mix<.001)continue;
      u.gate.value.copy(projector);u.master.value=image;u.mosaic.value=mix;
      d.onWall=true;
      if(!reduced)u.burst.value=.21*ramp(.02,.12,age-delay)*(1-ramp(.12,.28,age-delay));
      if(mix>.2)lastPulse.push(d.id);
    }
  }
  function setBoot(f){
    boot=f;skip.hidden=f===1;document.body.classList.toggle('starting',f<1);
  }
  function end(){
    title.end();brake.reset();setBoot(1);
    title.remember();
  }
  function begin(short=false){
    const off=reduced||!settings.show.powerOn;
    const p=title.begin(short===true,settings.show.bootTime,off);
    slot=null;
    brake.reset();
    if(p===1){end();return false}
    first=true;setBoot(p);return true;
  }
  begin(title.seen&&!replay);
  skip.onclick=end;
  window.addEventListener('wheel',e=>{
    if(boot===1||e.ctrlKey||e.metaKey||e.defaultPrevented||e.target.closest?.('#tuner,dialog'))return;
    if(e.cancelable)e.preventDefault();
    const distance=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?innerHeight*.87:1);
    if(brake.push(distance,e.timeStamp))end();
  },{passive:false});
  window.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(boot<1)end();else if(slot==='entrance')cancel();
  });
  function cancel(){slot=null;}
  function trigger(name){
    if(!enabled()||boot<1||!routeMap.has(name))return;
    if(slot===name||slot==='entrance'&&name==='start'){cancel();return;}
    age=0;slot=name;lastPulse=[];
  }
  function prepare(dt,time,camera){
    const cfg=settings.show;
    if(boot<1){
      setBoot(title.advance(first?0:dt,cfg.bootTime));
      first=false;
      if(!cfg.powerOn||boot>=1)end();
    }
    if(slot){
      age+=dt*cfg.tempo;
      if(slot!=='entrance'&&(!enabled()||age>10.6||
        Math.hypot(camera.position.y-gates[slot].y,camera.position.x-gates[slot].x)>3.58))cancel();
    }
    const bus=routeMap.get(slot),release=1-ramp(9.28,10.53,age);
    let active=false,echoFrame;
    lastPulse=[];
    for(const t of tubes){
      const {device:d,u,member,field,delay}=t;
      const start=bus?.get(d);
      const link=start!==undefined?age-start:-1;
      const manual=d.config.enabled&&(d.config.type==='channel'||d.config.channels)&&d.currentChannel!==d.config.screen;
      const fixed=member&&cfg.panorama&&!manual;
      d.filmGate=fixed; // The mapped receivers share the programme master.
      u.fieldGate.value=field&&cfg.panorama&&!manual?1:0;
      d.onWall=!!fixed||link>=0;
      u.ignition.value=d.id==='main-crt'?1:ramp(delay,delay+.406,boot);
      u.gate.value.copy(link>=0?gates[slot]:field?gates.field:gates.tide);
      u.traceHead.value=ramp(.04,.95,link);
      u.lockIn.value=ramp(.025,.22,link)*(1-ramp(.67,1.08,link));
      u.burst.value=(reduced?0:.87)*ramp(0,.08,link)*(1-ramp(.09,.33,link));
      u.mosaic.value=fixed?1:(cfg.panorama?ramp(.62,1.06,link)*release:0);
      if(u.lockIn.value>.02)lastPulse.push(d.id);
      if(d.screen.panel.material.visible&&u.mosaic.value>0){
        if(slot==='echo'&&link>=0){
          echoFrame??=echo.paint(time,dt,devices.get('reel-east')?.motion,cfg.rate,reduced);
          u.master.value=echoFrame;
        }else if(!fixed){active=true;u.master.value=film.master;}
      }
    }
    if(slot==='entrance')transmitEntrance(camera);
    film.update(time,dt,cfg,active,reduced);
    for(const {d,delay} of machines){
      d.powerUp=ramp(delay,delay+.31,boot);
      const start=bus?.get(d);
      const t=start===undefined?-1:age-start;
      const packet=ramp(0,.13,t)*(1-ramp(.46,1.14,t));
      d.pulse=packet;
      if(packet>.04)lastPulse.push(d.id);
      if(d.config.route){
        updateDial(d.dial,packet*(.69+.082*Math.sin(t*12)));
        if(t>=0)d.pulse=Math.max(packet,.49*release);
      }
    }
    const range=gate=>Math.hypot(camera.position.x-gate.x,camera.position.y-gate.y);
    const zone=range(gates.echo)<1.52?'echo':range(gates.start)<1.31?'start':'';
    send.hidden=!(enabled()&&zone&&devices.has(routes[zone][0][0]));
    send.dataset.route=zone;
    const text=slot?tr('Stop pulse','停止信号'):tr('Send pulse','发送信号');
    if(send.lastChild.textContent!==text)send.lastChild.textContent=text;
    send.classList.toggle('armed',!!slot);

  }
  // Restore emissive levels before the next device tick. Static, transport
  // and interactive lamps have different owners, so never multiply in place.
  const restore=[];
  function before(){
    for(const [o,k,v] of restore)o[k]=v;
    restore.length=0;
  }
  function temporary(o,k,v){restore.push([o,k,o[k]]);o[k]=v;}
  function finish(dt,time,camera){
    for(const {d} of machines)if(d.cabinet.visible&&(d.powerUp<1||d.pulse)){
      for(const lamp of d.lamps){
        const m=lamp.material;
        temporary(m,'emissiveIntensity',m.emissiveIntensity*d.powerUp+d.pulse*(lamp.stop?.58:2.65));
      }
    }
    for(const {device:d,u} of tubes)if(d.cabinet.visible&&d.screen.led){
      if(u.ignition.value<.26)temporary(d.screen.led,'visible',false);
      else if(u.mosaic.value>.02||u.lockIn.value>.02)temporary(d.screen.led,'visible',true);
    }
    if(slot==='entrance'){
      // The hovered pointer may still be over the card that started it.
      // Keep the projected logo clear until the broadcast has faded.
      for(const {u,device} of receivers)if(device.id==='main-crt')u.legendLight.value=0;
    }
    bounce.update(time,dt,tubes,camera,settings.show);
  }
  return {begin,end,cancel,trigger,entrance,before,prepare,finish,
    reduce(value){reduced=value;if(value){cancel();if(boot<1)end()}},
    get age(){return age},get boot(){return boot},get playing(){return slot},get enabled(){return enabled()},
    inspect(){
      return {boot,route:slot,age:slot?age:null,pulse:lastPulse,echo:echo.inspect(),master:film.inspect(),light:bounce.state(),
        screens:tubes.filter(t=>t.device.screen.panel.material.visible).map(({u,device:d,point})=>({
          id:d.id,field:u.fieldGate.value,ignition:u.ignition.value,wall:u.mosaic.value,lock:u.lockIn.value,burst:u.burst.value,
          point:point.toArray(),gate:u.gate.value.toArray(),width:d.screen.width,height:d.screen.height
        }))};
    }};
}
