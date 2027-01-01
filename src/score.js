import * as T from 'three';
import {tr} from './locale.js';
import {createReplayKeys} from './replay-keys.js';
import {stations} from './stack-layout.js';
import {hotelClock,relayClock,drizzleClock,roomPosition} from './shuttle.js';
import {makePrints} from './score-prints.js';
import {makeFoley} from './foley.js';
import {createEchoTraces} from './relief.js';

const sat=x=>Math.min(1,Math.max(0,x));
const ease=x=>{x=sat(x);return x*x*(3-2*x)};
const exposure=(t,fade=.28)=>ease(t/fade)*ease((1-t)/fade);
const visibleThreshold=.40;
const by=id=>document.getElementById(id);
// A single read head owns the temporary, non-destructive states. Transport,
// game, receiver and close-up modes retain their own media and camera.
export function createScore({plane,devices,scene,camera,settings,practical,broadcast,reduced,lens}){
  const prints=makePrints(devices,practical,settings),foley=makeFoley(scene,devices,prints,reduced);
  const traces=createEchoTraces(scene,devices);
  const keys=createReplayKeys(scene,devices,camera,lens);
  const cue=new T.Vector4(1,0,0,0),steps=new T.Vector4();
  const pt=new T.Vector3(),p2=new T.Vector3();
  const relay=by('relay');
  const oldHelp=document.querySelector('.gesture');
  let held=null,travel=0,coverage=0,soundP=0,autoWall=false,wallAge=0;
  let gate=0,spool=0,wallOn=false,wallView=false,wallClose=false;
  let last='',reliefAge=0,ready=false,station='';
  let forecast=0,previousY=0;
  let oldFrame=null,hotelRest=0,soloAt=null;
  const activeStop=(key,r)=>Math.abs(plane.pos.y-stations[key].y)<r;
  function stop(){
    autoWall=false;wallAge=0;held=null;station='';wallOn=false;gate=spool=0;forecast=0;hotelRest=0;
    plane.shuttle.skip();foley.silence();soloAt=null;
  }
  function replay(key){
    if(!ready||plane.busy||plane.dragging)return;
    const running=plane.shuttle.read();
    const halt=running?.replay&&running.key===key||key==='wall'&&autoWall;
    stop();
    if(!halt)plane.travel(key,undefined,true);
  }
  relay.onclick=()=>{
    if(!wallView)return;
    const play=!wallOn;stop();autoWall=play;
    relay.blur();
  };
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&ready&&!e.target.closest?.('#tuner,dialog'))stop();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)foley.silence()});
  function display(t){
    const key=t?.key;
    const id=[!!key,wallOn,wallView,document.documentElement.lang].join('/');
    if(id===last)return;
    last=id;
    relay.hidden=!wallView;
    relay.setAttribute('aria-pressed',String(wallOn));
    relay.title=wallOn?tr('Return to simultaneous playback','恢复同步播放'):tr('Pass the film between sets','让影片逐台传递');
    by('relay-label').textContent=tr('Relay','传递');
    by('relay-led').textContent=wallOn?tr('ON','开'):tr('OFF','关');
    oldHelp.hidden=!!key;
  }
  function rail(dt,available,dragging){
    if(soloAt!=null&&(Math.abs(plane.pos.y-soloAt)>.62||plane.busy)){foley.silence();soloAt=null}
    ready=available&&broadcast.boot>=1&&!plane.busy;
    held=ready?plane.shuttle.read():null;
    if(held&&Math.abs(held.y-plane.pos.y)>.105)held=null;
    if(held?.key==='wall'&&dragging){stop();held=null}
    station=held?.key||'';
    wallClose=activeStop('wall',1.18);
    wallView=ready&&wallClose&&!dragging;
    if(!wallView||Math.abs(plane.pos.x)>1.24)autoWall=false;
    if(autoWall){
      wallAge+=dt;
      if(wallAge>=relayClock.period)autoWall=false;
    }
    if(!autoWall)wallAge=0;
    const manual=station==='wall'&&held.p>0&&held.p<1;
    wallOn=wallView&&(autoWall||manual);
    const run=wallAge;
    spool=autoWall?sat((run-relayClock.preroll)/relayClock.footage):station==='wall'?held.p:0;
    gate=wallView?(autoWall?ease(run/relayClock.up)*ease((relayClock.period-run)/relayClock.down):exposure(spool,.053)):0;
    display(held);
    if(activeStop('room',2.36))prints.prepare('room');
    if(activeStop('wall',2.30))prints.prepare('wall');
  }
  function stationTargets(d,out){
    if(!d?.screen)return out.set(.5,.5,0);
    d.screen.hook.getWorldPosition(out).project(camera);
    out.x=.5+.5*out.x;out.y=.5+.5*out.y;
    return out;
  }
  function portion(){
    const y=-stations.room.y;
    pt.set(-2.56,y-1.32,.54).project(camera);
    p2.set(2.51,y+1.52,.54).project(camera);
    const span=(a,b)=>Math.max(0,Math.min(1,b)-Math.max(-1,a));
    // Compare against the portion the lens can show of this bank, also on a tall phone.
    return span(pt.x,p2.x)*span(pt.y,p2.y)/Math.max(.001,Math.min(2,p2.x-pt.x)*Math.min(2,p2.y-pt.y));
  }
  function frame(dt,time,view,hovered){
    prints.clear();
    const warm=cue.x=broadcast.boot;
    const live=view&&ready&&warm===1;
    const p=live&&held?held.p:0;
    coverage=view&&activeStop('room',3)?portion():0;
    const allowMotion=!reduced||held?.replay;
    keys.update(dt,time,hovered,live?(held?.replay?station:autoWall?'wall':null):null,reduced);
    const showHotel=live&&allowMotion&&coverage>=visibleThreshold;
    if(live&&station==='room'&&coverage<visibleThreshold&&!plane.panning)plane.shuttle.skip();
    const exposed=held?.key==='room'&&p>0&&p<1;
    // The bank is quiet after one pass, even if left in view for a long time.
    if(!exposed||!showHotel||held.replay||oldFrame!==held.frame)hotelRest=0;
    else hotelRest+=dt;
    oldFrame=held?.frame;
    // Even if the visitor leaves a frame parked halfway, the hotel resolves
    // on its own. A new gesture immediately regains the transport.
    const restore=ease((hotelRest-hotelClock.hold)/hotelClock.release);
    // Fade the parked plate in place. Never sprint past unvisited scenes.
    if(exposed&&restore===1)plane.shuttle.skip();
    const t=showHotel&&exposed?roomPosition(p):0;
    cue.y=exposure(t,.146)*(1-restore);cue.w=t;
    prints.room(cue.y,t,time);
    if(live)prints.wall(spool,gate,camera,time);
    soundP=live&&station==='phones'?p:0;
    const around=activeStop('phones',2.74);
    // Rain is the first hint of CH 01, before the cabinet is fully in shot.
    // Passes initiated by a menu headed elsewhere should stay dry.
    const ahead=stations.phones.y-plane.pos.y;
    const towards=plane.pos.y>previousY+.00001;
    previousY=plane.pos.y;
    const firstPass=held?.key==='phones'?!held.replay:plane.shuttle.fresh('phones');
    if(!firstPass||reduced||!view||!around||ahead>1.26||ahead<-.12||soundP>.27||soloAt!=null||
      (plane.busy&&plane.inspect().flight!=='phones'))forecast=0;
    else if(towards&&ahead>.021)forecast=drizzleClock.duration;
    else if(ahead<.021)forecast=Math.max(0,forecast-dt);
    const drizzle=.66*ease((1.26-ahead)/1.11)*ease(forecast/drizzleClock.release)*ease((.27-soundP)/.06);
    foley.reduce(!allowMotion);
    foley.tick(dt,time,soundP,around,view,drizzle);
    const pulse=live&&!reduced&&broadcast.playing==='echo'&&activeStop('cane',1.56);
    const e=station==='cane'?p:0;
    const echo=pulse?exposure(broadcast.age/10.53,.25):0;
    cue.z=live&&allowMotion?Math.max(exposure(e,.19),echo):0;
    if(cue.z>.0001){
      reliefAge+=dt;
      stationTargets(devices.get('echo-master'),pt);
      const d=devices.get('reel-east');
      if(d){
        p2.set(0,.47,.04);d.cabinet.localToWorld(p2).project(camera);
        p2.x=.5+.5*p2.x;p2.y=.5+.5*p2.y;
      }else p2.copy(pt);
      steps.set(pt.x,pt.y,p2.x,p2.y);
      travel=e*5.4+reliefAge*.73;
    }else reliefAge=0;
    traces(cue.z,travel,reliefAge);
  }
  return {rail,frame,stop,replay,buttons:keys.buttons,
    get relayActive(){return autoWall},interrupt(){if(autoWall)stop()},
    cue,steps,beam:prints.signal,gel:prints.gel,get depth(){return camera.position.z},
    reduce(value){reduced=value;foley.reduce(value);if(reduced){stop();gate=0;}},
    get solo(){return foley.solo},
    get rain(){return foley.rain},
    get travel(){return travel},
    hit:(id,p,camera,lens)=>ready?(keys.hit(id,p)??foley.hit(id,p,camera,lens)):null,
    silenceFoley(){foley.silence();soloAt=null;},
    play(d){stop();soloAt=plane.pos.y;foley.play(d)},
    inspect:()=>({hold:held,autoWall,wallOn,wallAge,spool,gate,coverage,visibleThreshold,hotelRest,
      keys:keys.inspect(),seen:plane.shuttle.visits(),
      boot:cue.x,hotel:cue.y,phase:cue.w,waves:cue.z,reliefAge,steps:steps.toArray(),travel,print:prints.inspect(),pairs:foley.inspect(camera)})
  };
}
