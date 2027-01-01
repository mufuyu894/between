import {tr} from './locale.js';
import * as T from 'three';
import {asset} from './assets.js';
import {foldout} from './disc-inlay.js';
import {tapeScope} from './tape-scope.js';
import {makeBay} from './loading-bay.js';
import {rayScale} from './optical-map.js';

const clamp=T.MathUtils.clamp,V=T.Vector3,Q=T.Quaternion;
const ease=v=>{const x=clamp(v,0,1);return x*x*(3-2*x);};
const ramp=(t,a,b)=>ease((t-a)/(b-a));
function makeProp(device,[w,h,d]){
  const rig=new T.Group(),copy=device.cabinet.children[0].clone(true);
  copy.position.set(0,-h/2,d/2);copy.updateMatrix();
  copy.traverse(m=>{m.matrixWorldAutoUpdate=true;m.castShadow=m.receiveShadow=false;});
  rig.add(copy);
  const jewel=copy.getObjectByName('jewel-lid');
  if(jewel){
    jewel.matrixAutoUpdate=true;
    const fold=foldout(jewel);
    rig.hinge=f=>{
      jewel.rotation.y=-2.78*f;fold(f);
      copy.position.x=w*.38*ease((f-.45)/.55);copy.updateMatrix();
    };
  }
  const lid=copy.getObjectByName('portable_cassette_player_lid');
  const tape=copy.getObjectByName('portable_cassette_player_casette');
  if(lid&&tape){
    lid.matrixAutoUpdate=tape.matrixAutoUpdate=true;
    const start=tape.position.clone();
    rig.loadPocket=t=>{
      const up=ramp(t,.05,.57),across=ramp(t,.39,.99),down=ramp(t,.92,1.43);
      const latch=ramp(t,1.42,1.82);
      lid.rotation.y=1.06*ramp(t,.02,.53)*(1-latch)+.034*Math.sin(Math.PI*ramp(t,1.82,1.94));
      tape.position.copy(start);
      tape.position.x-=.079*across;
      tape.position.y+=.117*(up-down)-.001*down;
      tape.position.z+=.023*(up-across)-.008*across;
      tape.rotation.z=-.08*(up-across)+.03*(across-down);
    };
  }
  rig.visible=false;
  return rig;
}
export function objectViewer({scene,camera,devices,deviceLayout,canvas,reduced,plates,lens,done}){
  const props=new Map(),bays=new Map(),sizes=new Map(deviceLayout.map(d=>[d.id,d.dimensions]));
  const veil=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x090607,transparent:true,depthWrite:false,opacity:0}));
  veil.visible=false;veil.renderOrder=25;scene.add(veil);
  const light=new T.PointLight(0xffe4c9,0,1.35,1.7);scene.add(light);
  const cue=document.createElement('span');cue.className='object-cue';cue.hidden=true;
  cue.setAttribute('role','status');document.body.append(cue);
  const ray=new T.Raycaster(),sample=new T.Vector2();
  const eye=new V(),head=new Q(),home=new V(),pose=new Q(),center=new V(),q=new Q();
  const view=new V(),direction=new V(),euler=new T.Euler(),target=new V(),orient=new Q();
  let current,drag,hover=false,taught=false;
  function fit(w,h){return .5*Math.max(w/camera.aspect,h)/Math.tan(T.MathUtils.degToRad(camera.fov*.5));}
  function open(device){
    const {object:o}=device.config,deck=devices.get(o.deck),screen=devices.get(o.screen);
    const dims=sizes.get(device.id),[w,h,d]=dims;
    if(!props.has(device.id)){
      const rig=makeProp(device,dims);props.set(device.id,rig);scene.add(rig);
    }
    if(deck&&!bays.has(deck.id))bays.set(deck.id,makeBay(scene,deck,sizes.get(deck.id)[0]));
    const rig=props.get(device.id);rig.visible=veil.visible=true;
    eye.copy(camera.position);head.copy(camera.quaternion);
    device.cabinet.getWorldQuaternion(pose);
    home.set(0,h/2,-d/2).applyQuaternion(pose).add(device.cabinet.getWorldPosition(view));
    const audio=o.track?new Audio(asset(o.track)):null;
    if(audio){audio.preload='metadata';audio.loop=o.track.endsWith('.wav');}
    current={device,rig,deck,screen,audio,w,h,d,study:!o.track&&!o.deck,opened:false,hinge:0,age:0,lift:0,travel:0,playing:false,yaw:0,pitch:0,turn:0,
      bay:bays.get(o.deck),dockEye:new V(),end:deck?(screen?3.27:2.34):1.94};
    drag=null;hover=false;
    canvas.tabIndex=-1;canvas.focus({preventScroll:true});
    tick(0);
  }
  function fail(a){
    if(current!==a||a.exit)return;
    a.failed=true;cue.textContent='No signal  ·  Esc';cue.hidden=false;
  }
  function play(){
    const a=current;if(!a||a.exit||a.lift<1)return;
    if(a.study){
      if(a.rig.hinge)a.opened=!a.opened;
      else a.turn+=Math.PI;
      a.used=true;cue.hidden=true;
      return;
    }
    if(a.playing){
      if(a.travel<a.end)return;
      if(a.live?.video){a.live.paused=!a.live.paused;}
      else if(a.audio){
        if(a.audio.paused){a.scope?.resume();a.audio.play().catch(()=>fail(a));}else a.audio.pause();
      }
      return;
    }
    a.playing=true;taught=true;cue.hidden=true;
    if(a.audio){
      // Unlock in the user's input event. Start at zero once the latch closes.
      if(a.device.id==='cue-log'){
        const glass=devices.get('air-matrix')?.screen;
        if(glass){
          a.scope=tapeScope(a.audio,glass,reduced);
          a.end=3.18;
        }
      }
      a.audio.muted=true;
      a.audio.play().catch(()=>fail(a));
    }
  }
  function close(){
    const a=current;if(!a||a.exit)return;
    drag=null;if(!a.study)taught=true;cue.hidden=true;
    a.audio?.pause();
    a.scope?.release();a.scope=null;
    if(a.live)plates.release();
    // The exit is one independent camera move, never an inverted load sequence.
    a.exit={age:0,eye:camera.position.clone(),head:camera.quaternion.clone(),
      at:a.rig.position.clone(),rot:a.rig.quaternion.clone(),scale:a.rig.scale.x,shade:veil.material.opacity};
    if(a.playing&&a.deck){
      a.bay.hide();a.rig.visible=false;a.returned=true;a.device.cabinet.visible=true;
    }
  }
  function leave(a,dt){
    const s=a.exit;s.age+=dt;
    const p=ease(s.age/(reduced?.10:a.playing?.35:.42));
    camera.position.lerpVectors(s.eye,eye,p);camera.quaternion.copy(s.head).slerp(head,p);
    if(!a.returned){
      a.rig.hinge?.(ease(a.hinge)*(1-p));
      a.rig.position.lerpVectors(s.at,home,p);
      a.rig.quaternion.copy(s.rot).slerp(pose,p);
      a.rig.scale.setScalar(1+(s.scale-1)*(1-p));
      if(a.rig.loadPocket&&a.playing&&p>.79)a.rig.loadPocket(0);
    }
    veil.material.opacity=s.shade*(1-p);light.intensity*=1-p;
    if(p<1)return;
    a.bay?.hide();a.rig.visible=veil.visible=false;a.device.cabinet.visible=true;
    if(a.audio){a.audio.removeAttribute('src');a.audio.load();}
    light.intensity=0;current=null;canvas.removeAttribute('tabindex');done();
  }
  function part(e){
    const a=current;if(!a||a.exit)return false;
    sample.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
    sample.multiplyScalar(rayScale(sample,camera.aspect,lens));ray.setFromCamera(sample,camera);
    // Once seated, operate the actual receiving machine or journal screen.
    if(a.deck&&a.playing&&a.travel>=a.end){
      if(a.scope&&ray.intersectObject(a.scope.screen.panel,false).length)return true;
      const meshes=a.screen?[a.screen.screen.panel]:a.deck.pickMeshes;
      return ray.intersectObjects(meshes,false).length>0;
    }
    return a.rig.visible&&ray.intersectObject(a.rig,true).length>0;
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!current||current.exit||drag||e.button!==0||!e.isPrimary)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,on:part(e),at:e.timeStamp,moved:false,yaw:current.turn,pitch:current.pitch};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    const a=current;if(!a||a.exit)return;
    if(!drag){hover=part(e);return;}
    if(drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;
    if(!drag.on||a.deck&&a.playing)return;
    if(!a.study)taught=true;
    cue.hidden=true;
    const gain=Math.max(.009,Math.PI/Math.max(140,innerWidth*.42));
    a.turn=drag.yaw+dx*gain;a.pitch=clamp(drag.pitch+dy*gain,-1.48,1.48);
  });
  canvas.addEventListener('pointerup',e=>{
    if(!current||drag?.id!==e.pointerId)return;
    const d=drag;drag=null;
    if(d.moved||Math.hypot(e.clientX-d.x,e.clientY-d.y)>=6)return;
    if(!d.on)close();else if(e.timeStamp-d.at<460)play();
  });
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
  window.addEventListener('keydown',e=>{
    if(!current||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('#tuner'))return;
    if(e.key==='Escape')close();
    if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)play();}
    if(current.deck&&current.playing)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')current.turn+=e.key==='ArrowLeft'?-.24:.24;
    if(e.key.toLowerCase()==='f'&&!e.repeat){current.turn+=Math.PI;current.used=true;}
  });
  function tick(dt){
    const a=current;if(!a)return;
    if(a.exit){leave(a,dt);return;}
    const {device,rig,w,h,d,deck,screen,audio,bay}=a;
    device.cabinet.visible=false;
    a.age+=dt;
    const speed=reduced?7:1;
    a.lift=Math.min(1,a.lift+dt*speed/.54);
    if(a.playing)a.travel=Math.min(a.end,a.travel+dt*speed);
    const t=a.travel,k=ease(a.lift),flight=deck?ramp(t,0,1.14):0,pan=screen?ramp(t,2.34,a.end):0;
    rig.loadPocket?.(t);
    a.yaw+=(a.turn-a.yaw)*(1-Math.exp(-23*dt));
    if(rig.hinge){
      a.hinge=clamp(a.hinge+(a.opened?1:-1)*dt*(reduced?10:1.24),0,1);
      rig.hinge(ease(a.hinge));
    }
    const f=rig.hinge?ease(a.hinge):0;
    const distance=fit(w*(1+f*.87),h*(1+f*.29))*(camera.aspect<1?(a.study?1.38:1.32):1.64);
    center.set(0,.012*distance,-distance).applyQuaternion(head).add(eye);
    const swing=rig.loadPocket?ramp(t,0,.24)*(1-ramp(t,1.36,1.94)):0;
    q.copy(head).multiply(orient.setFromEuler(euler.set((a.pitch-.09)*(1-swing)-.16*swing,(a.yaw+.115)*(1-swing)+.26*swing,.02)));
    rig.position.lerpVectors(home,center,k);
    if(rig.loadPocket){
      rig.position.addScaledVector(view.set(1,0,0).applyQuaternion(q),w*.191*ramp(t,.42,.99));
      rig.position.y-=swing*.37*h;
      rig.position.addScaledVector(direction.set(0,0,1).applyQuaternion(head),-.53*distance*swing);
    }
    rig.position.z+=Math.sin(k*Math.PI)*.2;
    rig.quaternion.copy(pose).slerp(q,k);rig.scale.setScalar(1);
    camera.position.copy(eye);camera.quaternion.copy(head);
    if(deck&&t>0){
      const {slot,front,width,radio}=bay;
      const runIn=ramp(t,.79,1.41),settle=ramp(t,1.51,2.33);
      const pitch=(radio?.12:.235)*(1-settle);
      const reach=fit(width*(radio?1.21:.99),width*(radio?.69:.47))*(1+.18*(1-runIn)+.13*settle);
      a.dockEye.copy(slot).addScaledVector(front,reach*Math.cos(pitch));
      a.dockEye.addScaledVector(view.set(0,1,0).applyQuaternion(bay.pose),reach*Math.sin(pitch));
      camera.position.lerp(a.dockEye,flight);
      orient.copy(bay.pose).multiply(q.setFromAxisAngle(view.set(1,0,0),-pitch));
      camera.quaternion.slerp(orient,flight);
      if(a.scope&&t>2.34){
        // Once latched, lift the framing just enough to keep the receiver
        // above the deck and its controls together in the same shot.
        const glass=a.scope.screen,blend=ramp(t,2.34,a.end);
        glass.hook.getWorldPosition(target);
        target.sub(slot).applyQuaternion(orient.copy(bay.pose).invert());
        const left=Math.min(-width*.47,target.x-glass.width*.72);
        const right=width*.55,low=-width*.19,high=target.y+glass.height*.73;
        const z=fit(right-left,high-low)*1.13+Math.max(0,target.z);
        target.set((left+right)/2,(low+high)/2,z).applyQuaternion(bay.pose).add(slot);
        camera.position.lerp(target,blend);
      }
      if(screen&&pan){
        screen.screen.hook.getWorldPosition(target);screen.screen.panel.getWorldQuaternion(orient);
        target.addScaledVector(view.set(0,0,1).applyQuaternion(orient),fit(screen.screen.width,screen.screen.height)*1.27);
        camera.position.lerp(target,pan);camera.position.z+=Math.sin(Math.PI*pan)*.21;
        camera.quaternion.slerp(orient,pan);
      }
      if(screen&&t>=2.34&&!a.live){
        a.live=plates.watch(screen);
        if(a.live.video)a.live.video.currentTime=0;
      }
      bay.step(a,t,audio||a.live?.video);
    }
    if(audio&&audio.muted&&t>=(a.scope?2.34:a.end)){audio.currentTime=0;audio.muted=false;}
    const shade=distance+Math.max(w,h);
    veil.position.set(0,0,-shade).applyQuaternion(head).add(eye);veil.quaternion.copy(head);
    veil.scale.setScalar(shade*6*Math.max(1,camera.aspect));
    veil.material.opacity=.76*k*(1-flight);veil.visible=veil.material.opacity>.01;
    light.position.copy(camera.position).addScaledVector(view.set(-.64,.66,-.25).applyQuaternion(camera.quaternion),distance);
    light.intensity=(.33+.22*swing)*distance*distance*k*(1-flight);
    if(a.study){
      cue.hidden=a.used||!!drag||a.age<.83||a.age>4.45;
      if(!cue.hidden){
        const verb=matchMedia('(pointer:coarse)').matches?'Tap':'Click';
        const tip=tr(verb+(rig.hinge?' to open':' to flip')+'   ·   Drag to turn',rig.hinge?'点按打开  ·  拖动旋转':'点按翻面  ·  拖动旋转');
        if(cue.textContent!==tip)cue.textContent=tip;
      }
    }else if(!a.failed&&!taught&&a.age>1.2&&a.age<4.5&&!a.playing){
      if(cue.hidden){cue.textContent=matchMedia('(pointer:coarse)').matches?'Tap to play   ·   Drag to turn':'Click to play   ·   Drag to turn';cue.hidden=false;}
    }else if(!a.failed)cue.hidden=true;
  }
  return {open,tick,afterPlates(){current?.scope?.render();},get cursor(){return drag?.on?'grabbing':!hover?'zoom-out':current?.playing?'pointer':'grab';},
    get hidden(){return current?.returned?null:current?.device;},
    inspect(){const a=current;if(!a)return null;const m=a.audio||a.live?.video;
      return {scope:a.scope?.state(),device:a.device.id,turn:a.yaw,hinge:a.hinge,lift:a.lift,travel:a.travel,returning:!!a.exit,paused:m?.paused,time:m?.currentTime,error:m?.error?.message};}};
}
