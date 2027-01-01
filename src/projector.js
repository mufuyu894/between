import * as T from 'three';
import {makeReels} from './reel-model.js';
import {makeStrip} from './film-strip.js';

// One short, dry pawl, followed by the softer tick of the return spring.
// Build it once on the first gesture. No audio decoding or loop on page load.
function pawl(){
  let ctx,buffer,next=0,ticks=0;
  function unlock(){
    if(!globalThis.AudioContext)return;
    try{
      if(!ctx){
        ctx=new AudioContext();
        const rate=ctx.sampleRate;
        buffer=ctx.createBuffer(1,Math.ceil(.052*rate),rate);
        const samples=buffer.getChannelData(0);
        let last=0;
        for(let i=0;i<samples.length;i++){
          const t=i/rate,n=Math.random()*2-1;
          const snap=(n-last)*.18;last=n;
          const hit=u=>u<0?0:Math.exp(-u*260)*(snap+.23*Math.sin(u*11230)+.3*Math.sin(u*2740))
            +.085*Math.exp(-u*104)*Math.sin(1354*u);
          samples[i]=hit(t)+.37*hit(t-.013);
        }
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{ctx=null;}
  }
  return {
    unlock,
    click(volume,forward){
      if(!ctx||!buffer||!volume||document.hidden||ctx.currentTime<next)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=buffer;source.playbackRate.value=(forward?1:.90)+.05*Math.sin(ticks*3.1);
      gain.gain.value=volume*(ticks++%4?.66:.88);
      source.connect(gain).connect(ctx.destination);
      source.onended=()=>{source.disconnect();gain.disconnect();};
      source.start();next=ctx.currentTime+.028;
    },
    get ticks(){return ticks;}
  };
}

export function createProjector(devices,settings,preference){
  const device=devices.get('low-right-snow'),tv=devices.get('low-right-number');
  const rig=makeReels(device),sound=pawl();
  if(device?.reelMeshes&&tv?.screen){
    device.inkReceiver=tv.screen.panel;
    device.reelMeshes.push(device.inkReceiver);
  }
  const config=()=>settings.projector;
  let strip,tex,failed=false,pointer=null,acc=14,frame=14,drift=0,wiggle=0,wasOver=false;
  let touched=false,focus=0,flash=0;
  const signalled=()=>!!(device?.config.projector&&device.config.enabled&&device.config.type==='action');
  function prepare(){
    if(strip||!tv?.screen)return;
    failed=false;
    strip=makeStrip();strip.draw(frame);
    strip.ready.then(()=>{
      tex=new T.CanvasTexture(strip.canvas);
      tex.colorSpace=T.SRGBColorSpace;
      tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
    }).catch(()=>{failed=true;strip=null;});
  }
  function advance(value){
    acc=value;
    const f=Math.round(acc);
    if(frame===f)return;
    const forward=f>frame;
    frame=f;flash=1;
    sound.click(config().sound,forward);
  }
  function step(dir=1){
    prepare();touched=true;drift=0;
    if(config().sound)sound.unlock();
    advance(frame+dir);
  }
  function start(e){
    prepare();touched=true;
    if(config().sound)sound.unlock();
    drift=0;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,last:e.timeStamp,velocity:0};
  }
  function move(e){
    const p=pointer;
    if(!p||p.id!==e.pointerId)return;
    const dx=e.clientX-p.x;
    if(!p.moved&&Math.abs(dx)<4)return;
    const n=dx*config().drag/(e.pointerType==='touch'?4.4:5.8);
    if(!n)return;
    const dt=Math.max(6,e.timeStamp-p.last);
    const v=T.MathUtils.clamp(1000*n/dt,-90,90);
    p.velocity=dt>85||p.velocity*v<0?v:p.velocity*.37+v*.63;
    advance(acc+n);
    p.x=e.clientX;p.last=e.timeStamp;p.moved=true;
  }
  function end(e,cancel){
    if(!pointer)return;
    const p=pointer;
    if(!cancel)move(e);
    pointer=null;
    if(!cancel&&!p.moved&&Math.abs(e.clientY-p.y)<7)step();
    if(!cancel&&p.moved&&!preference.matches&&e.timeStamp-p.last<85){
      drift=p.velocity*config().coast;
    }
    if(!drift)acc=frame;
  }
  function tick(dt,over,active){
    if(!device||!tv?.screen)return;
    if(!strip&&!failed&&active&&device.cabinet.visible)prepare();
    if(!active||preference.matches){drift=0;wiggle=0;if(!pointer)acc=frame;}
    if(over&&!wasOver&&!preference.matches&&!pointer)wiggle=.36;
    wasOver=over;
    wiggle=Math.max(0,wiggle-dt);
    if(drift){
      const decay=Math.exp(-dt*11);
      advance(acc+drift*(1-decay)/11);
      drift*=decay;
      if(Math.abs(drift)<1.15){drift=0;acc=frame;}
    }
    const nudge=wiggle?Math.sin((.36-wiggle)*20)*wiggle*.048*settings.outline.punch:0;
    rig?.wind((acc-14)/88+nudge);
    // Show the frame actually in the gate even before the first turn.
    if(!tex)return;
    flash=Math.max(0,flash-dt*3.4);
    const lit=active&&(over||pointer||drift||flash>.1);
    const target=lit?1:0;
    focus=preference.matches?target:focus+(target-focus)*(1-Math.exp(-dt*(lit?19:5.5)));
    const pulse=preference.matches?0:flash;
    if(strip.draw(frame,Math.round(12*focus)))tex.needsUpdate=true;
    // Use the receiving tube's normal CRT pass. No camera change or second player.
    const m=tv.screen.panel.material;
    if(!m.visible)return;
    const u=m.uniforms;
    u.custom.value=1;u.art.value=tex;u.clarity.value=.88+.1*focus;u.power.value*=1+.25*focus+.09*pulse;
  }
  const index=()=>strip?((frame%strip.count)+strip.count)%strip.count:0;
  return {device,start,move,end,step,tick,signalled,
    get pointer(){return pointer?.id;},get dragging(){return !!pointer;},
    get error(){return failed;},get ready(){return !!tex;},
    inspect(){return {ready:!!tex,error:failed,driven:touched,receiver:tv?.id,feedback:focus,mechanism:!!rig,frame:index()+1,frames:strip?.count,
      turns:rig?.feed.rotation.x/(2*Math.PI),dragging:!!pointer,coast:drift,ticks:sound.ticks};}
  };
}
