import {tr} from './locale.js';
import {chinese} from './zh.js';
import {stations,atDepth,endDepth} from './stack-layout.js';
import {order,programmes,numberOf} from './content/catalog.js';
import {framing} from './framing.js';
import {makeShuttle,makeBrake} from './shuttle.js';
// Pan.x measures displacement from the local optical centre.
const clip=(a,l,h)=>Math.min(h,Math.max(l,a));
const blend=(a,b,t)=>a+(b-a)*t;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ease=t=>t*t*t*(10+t*(6*t-15));

export function createPlane(canvas,settings,reduced,api){
  const pos={x:0,y:0}, target={...pos};
  const travelBrake=makeBrake();
  const shuttle=makeShuttle(stations,order,reduced);
  const bounds={left:0,right:0,top:0,bottom:endDepth??stations.about.y+1.94};
  let auto=null,drag=null,source='rest',hold=false,location='home';
  let speed=0,settled=true,locked=false;
  const indicator=document.querySelector('#progress');
  const region=document.querySelector('#channel');
  const box=document.querySelector('#projects'), menu=document.querySelector('#choices'), list=document.querySelector('#list');
  const work=document.querySelector('#work'),caption=document.querySelector('#station-name');
  for(const id of order){
    const b=document.createElement('button'),n=document.createElement('b');n.textContent=numberOf(id);
    b.dataset.go=id;b.append(n,programmes[id].short);b.title=programmes[id].title;menu.append(b);
  }
  const show=open=>{menu.hidden=!open;list.setAttribute('aria-expanded',String(open));};
  list.onclick=()=>show(menu.hidden);
  box.addEventListener('focusout',e=>{if(!box.contains(e.relatedTarget))show(false);});
  document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))show(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){show(false);list.focus();}});
  work.onclick=()=>travel(order[0]);
  const nav=[...document.querySelectorAll('#presets [data-go]')];
  const destination=key=>({x:0,y:stations[key].y});
  const near=(a,b)=>distance(a,b)<.00005;
  function units(){
    const {tan,z}=framing(settings.camera,innerWidth/innerHeight);
    return 2*tan*(z-.49)/Math.max(1,innerHeight);
  }
  function limit(v){
    v.x=clip(v.x,bounds.left,bounds.right);
    v.y=clip(v.y,bounds.top,bounds.bottom);
    return v;
  }
  function resize(){
    const c=settings.camera;
    const {tan,z}=framing(c,innerWidth/innerHeight);
    const w=(z+.12)*tan*innerWidth/innerHeight;
    const dx=c.x+.02+(Math.tan(c.yaw*Math.PI/180)-.02618)*z;
    const maxSide=Math.max(0,5.10-w-.35-Math.abs(dx));
    bounds.right=Math.min(Math.max(settings.browse.range,2.69-.89*w),maxSide);
    bounds.left=-bounds.right;
    if(!locked){limit(target);limit(pos);}
    if(auto){auto.to=limit(destination(auto.key));limit(auto.from);}
  }
  function moveTo(v){
    limit(Object.assign(pos,v));Object.assign(target,pos);
    auto=null;speed=0;settled=true;source='rest';
  }
  function interrupt(){
    if(!auto)return;
    moveTo(pos);hud();
  }
  function travel(key,arrive,replay=false){
    if(!Object.hasOwn(stations,key)||drag||locked||!api.ready())return;
    api.onMove?.();show(false);const to=limit(destination(key));
    const length=distance(pos,to);
    api.onTrip();shuttle.clear();travelBrake.reset();
    hold=false;
    if(near(pos,to)){moveTo(to);shuttle.arm(key,replay);hud();arrive?.();return;}
    auto={key,arrive,replay,from:{...pos},to,age:0,length};
    Object.assign(target,to);settled=false;source='flight';
  }
  function nudge(dx,dy,kind,pixels=dy/units(),input={}){
    // Preserve navigation and the physical replay key during their approach,
    // and protect the optional Wall switch even when the rail is free.
    const freeGrab=kind==='grab'&&!drag?.finger;
    const approaching=auto&&(auto.replay||(!reduced&&order.includes(auto.key)&&shuttle.fresh(auto.key)));
    if(!freeGrab&&!input.direct&&(approaching||api.playing?.())){
      if(!travelBrake.push(input.raw??pixels,input.time,input.touch))return;
    }else travelBrake.reset();
    api.draft?.(input.raw??pixels);
    if(freeGrab)shuttle.skip();
    if(auto)interrupt();
    const was=shuttle.pinned;
    const next=freeGrab?target.y+dy:shuttle.move(target.y,dy,pixels,target.x,input);
    if(was&&shuttle.pinned&&!input.direct&&(dy<0||shuttle.read().replay))return;
    api.onMove?.();show(false);
    target.y=next;
    if(shuttle.pinned&&dy&&kind!=='grab')api.clear(false);
    if(!shuttle.pinned||Math.abs(dx)>Math.abs(dy))target.x+=dx*settings.browse.horizontal;
    limit(target);
    source=kind;settled=false;
  }
  const insideUI=e=>e.target instanceof Element&&e.target.closest('#tuner,dialog,[contenteditable],input,select,textarea');
  function wheel(e){
    // Leave native pinch, browser zoom, inspector and modal scrolling alone.
    if(e.ctrlKey||e.metaKey||e.defaultPrevented||insideUI(e))return;
    if(e.cancelable)e.preventDefault();
    if(drag&&!drag.finger&&!(e.buttons&4))release(e);
    if(drag||locked||!api.ready())return;
    const mode=e.deltaMode;
    let dx=e.deltaX,dy=e.deltaY;
    if(e.shiftKey&&dx===0){dx=dy;dy=0;}
    if(!Number.isFinite(dx+dy)||!(dx||dy))return;
    const k=mode===1?18:mode===2?innerHeight*.87:1;
    const c=settings.camera;
    const gain=units()*c.speed*(c.travel/5.3)*(2800/c.scroll)*settings.browse.glide;
    // Preserve the vector, including subpixel and inertial deltas. Only
    // reduce very large packet amplitudes, never quantize a direction.
    const scale=Math.min(k,.92*innerHeight/Math.hypot(dx,dy))*gain;
    const fine=mode===0&&(!!dx&&!!dy||Math.max(Math.abs(dx),Math.abs(dy))<65||
                           !Number.isInteger(dx)||!Number.isInteger(dy));
    const px=dy*k;
    nudge(dx*scale,dy*scale,fine?'pad':'wheel',!fine&&Math.abs(px)<=134?Math.sign(px)*86:px,{raw:px,time:e.timeStamp});
  }
  function press(e){
    const finger=e.pointerType==='touch';
    if((finger ? !e.isPrimary : e.button!==1)||e.ctrlKey||e.metaKey)return;
    if(locked||drag||!api.ready())return;
    if(!finger)e.preventDefault();
    if(!finger)interrupt();
    shuttle.release();travelBrake.reset();
    if(!shuttle.pinned&&!auto)Object.assign(target,pos);
    hold=true;api.clear(false);
    drag={finger,moved:!finger,id:e.pointerId,x:e.clientX,y:e.clientY,factor:units()*settings.browse.grab};
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    canvas.classList.add('grabbing');
  }
  function motion(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.finger&&!(e.buttons&4)){release(e);return;}
    e.preventDefault();
    const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;
    nudge(dx*drag.factor,dy*drag.factor,'grab',undefined,{raw:dy,touch:drag.finger,time:e.timeStamp});
  }
  function release(e){
    if(!drag||e.pointerId!=null&&drag.id!==e.pointerId)return;
    const {id}=drag;drag=null;shuttle.release();travelBrake.reset();
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    canvas.classList.remove('grabbing');hud();
  }
  canvas.addEventListener('pointerdown',press);
  canvas.addEventListener('pointermove',motion);
  for(const k of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(k,release);
  for(const k of ['mousedown','auxclick'])canvas.addEventListener(k,e=>{if(e.button===1)e.preventDefault()});
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',e=>{if(document.hidden)release(e);});
  window.addEventListener('wheel',wheel,{passive:false});
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||locked||drag||insideUI(e)||!api.ready())return;
    if(e.key==='Escape'){interrupt();shuttle.skip();return;}
    const step=units()*Math.min(110,innerHeight*.15);
    const delta={ArrowUp:[0,-step],ArrowDown:[0,step],ArrowLeft:[-step,0],ArrowRight:[step,0],
        PageUp:[0,-units()*innerHeight*.8],PageDown:[0,units()*innerHeight*.8]}[e.key];
    if(!delta)return;
    e.preventDefault();nudge(...delta,'wheel',e.key.startsWith('Arrow')?86:238,{direct:true});
  });
  for(const b of nav)b.onclick=()=>travel(b.dataset.go);
  function hud(){
    location=atDepth(pos.y);
    const tail=pos.y>stations.about.y+1.33;
    const note=document.querySelector('.gesture');
    if(note.dataset.end!==String(tail)){
      note.dataset.end=String(tail);
      note.innerHTML=tail?'<span>↑</span> End of tape <em>/</em> Scroll up':'<span>↓</span> Scroll to browse <em>/</em> Middle drag';
    }
    for(const b of nav){
      if(b.dataset.go===location)b.setAttribute('aria-current','location');
      else b.removeAttribute('aria-current');
    }
    if(order.includes(location))work.setAttribute('aria-current','location');else work.removeAttribute('aria-current');
    const num=numberOf(location);
    region.textContent=num;
    const name=programmes[location].short;
    const station=location==='home'?'':num+'   /   '+tr(name,chinese(name)??name);
    if(caption.textContent!==station)caption.textContent=station;
    indicator.style.setProperty('--py',((pos.y-bounds.top)/Math.max(.01,bounds.bottom-bounds.top)*100).toFixed(2)+'%');
    document.body.classList.toggle('offset',distance(pos,stations.home)>1.18||!!auto);
    document.body.classList.toggle('travel',!!auto||!!drag);
  }
  function tick(dt){
    if(locked)return;
    let complete;
    const x0=pos.x,y0=pos.y,was=settled;
    if(auto){
      const k=settings.browse,step=Math.min(dt,.187);
      const duration=reduced?.32:clip((.38+.41*Math.sqrt(auto.length))*k.flight/k.navSpeed,k.minTime,k.maxTime);
      const tail=reduced?0:Math.min(duration*.36,k.settle);
      // Redistribute the final seconds inside the duration cap. The monotone
      // clock keeps live changes to speed from restarting an ongoing move.
      auto.age+=step;
      const phase=auto.phase=Math.min(1,(auto.phase||0)+step/duration);
      const warp=tail/duration;
      const mapped=phase+warp*phase*phase*(1-phase)*2;
      const curve=blend(mapped*mapped*(3-2*mapped),ease(mapped),k.ease);
      const f=auto.last=Math.max(auto.last??0,curve);
      pos.x=blend(auto.from.x,auto.to.x,f);pos.y=blend(auto.from.y,auto.to.y,f);
      if(phase>=1){complete=auto.arrive;shuttle.arm(auto.key,auto.replay);moveTo(auto.to);}
    }else if(!settled){
      // Critically short positional follow. No synthetic second trackpad fling.
      const gain=clip(settings.camera.damping/6.5,.48,2.2);
      const response=source==='grab'?62:source==='pad'?40:17;
      const f=reduced?1:1-Math.exp(-response*gain*dt);
      pos.x=blend(pos.x,target.x,f);pos.y=blend(pos.y,target.y,f);
      if(near(pos,target))moveTo(target);
    }
    speed=Math.hypot(pos.x-x0,pos.y-y0)/Math.max(.001,dt);
    shuttle.tick(dt,pos.y);
    if(!was||!settled||drag)hud();
    complete?.();
  }
  resize();hud();
  return {
    pos,tick,interrupt,shuttle,reduce(value){reduced=value;shuttle.reduce(value)},resize(){resize();hud();},travel,
    get busy(){return !!auto;},get dragging(){return !!drag;},
    get panning(){return !!auto||!!drag?.moved||speed>.38;},
    get freeze(){return hold;},resumePointer(){if(!drag&&!locked&&!auto)hold=false;},
    lock(keepCue=false){if(!keepCue)shuttle.skip();locked=true;hold=true;moveTo(pos);return {...pos};},
    restore(v){locked=false;hold=true;moveTo(v);hud();},
    reset(){shuttle.clear();api.onMove?.();moveTo(stations.home);hold=false;hud();},
    inspect:()=>({position:[pos.x,pos.y],target:[target.x,target.y],bounds:{...bounds},
      cue:shuttle.read(),seen:shuttle.visits(),source,dragging:!!drag,station:location,flight:auto?.key??null,age:auto?.age??null,
      distancePerSecond:speed,settled,locked})
  };
}
