import {asset} from './assets.js';
import {drive,machineReadout} from './transport-parts.js';
import {AngularSpring} from './spatial.js';
import {screenPalette} from './tower.js';
import {updateCounter,updateDial} from './device-hardware.js';

export const supportedTypes=device=>[
  'none','overlay',...(device.config.type==='recall'?['recall']:[]),...(device.config.object?['inspect']:[]),...(device.screen?['screen-enter','close-up','channel',...(device.config.display?.art==='directory'?['directory']:[])]:[]),
  ...(device.needle||device.dial||device.lamps.length||device.config.projector||device.config.sound?['action']:[]),
];

function createAudioBus(onError){
  let context, voice, gain, owner, analyser, start=0, pulse=0,base=.035,meterScale=1,lead=0;
  const samples=new Float32Array(512),longPlay=new Map(),buffers=new Map();
  function stop(){
    if(!voice)return;
    const now=context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,lead ? .066 : .018);
    const node=voice, output=gain;
    if(node.mediaElement){
      // Keep the full-length recording on the original decoder at its cue.
      if(node.mediaElement.dataset.resume)node.mediaElement.pause();
      setTimeout(()=>{
        if(node!==voice)node.mediaElement.pause();
        node.disconnect(output);output.disconnect();
      },120);
    }else if('buffer' in node&&!node.buffer){
      node.disconnect();output.disconnect();
    }else{
      node.onended=()=>{node.disconnect();output.disconnect();};
      node.stop(now+(lead ? .37 : .14));
    }
    voice=null;owner=null;
  }
  return {
    start(id,config){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio||!config){onError(id);return;}
      stop();
      context??=new Audio();
      gain=context.createGain();owner=id;lead=config.lead??0;
      meterScale=config.meterScale??1;
      if(config.sample){
        // Cache decoded loops only on demand. Gapless wrap on the audio clock.
        voice=context.createBufferSource();voice.loop=true;
      }else if(config.src){
        const key=config.resume&&config.src;
        voice=key&&longPlay.get(key);
        if(!voice){
          const media=document.createElement('audio');
          media.src=asset(config.src);media.loop=config.loop!==false;
          voice=context.createMediaElementSource(media);
          if(key){media.dataset.resume='yes';longPlay.set(key,voice);}
        }
      }else{
        voice=context.createOscillator();
        voice.type=config.wave??'sine';voice.frequency.value=config.frequency??164;
      }
      gain.gain.value=0;
      analyser??=context.createAnalyser();
      analyser.fftSize=512;
      analyser.disconnect();voice.connect(gain).connect(analyser).connect(context.destination);
      start=context.currentTime;pulse=config.pulse??0;base=Math.min(config.gain??.035,config.src?1:.09);
      if(!lead)gain.gain.setTargetAtTime(base,context.currentTime,.034);
      const current=voice,output=gain;
      const failed=()=>{if(voice===current&&gain===output){stop();onError(id);}};
      context.resume().catch(failed);
      if(config.sample){
        const src=config.src;
        if(!buffers.has(src)){
          // Keep short cues, plus only the most recent full-length record.
          if(lead)for(const key of buffers.keys())if(key.startsWith('content/records/'))buffers.delete(key);
          buffers.set(src,fetch(asset(src)).then(r=>{
            if(!r.ok)throw Error('Audio unavailable');
            return r.arrayBuffer();
          }).then(b=>context.decodeAudioData(b)));
        }
        const pending=buffers.get(src);
        pending.then(buffer=>{
          if(voice!==current)return;
          current.buffer=buffer;
          // Motor and arm have already started while the record was decoding.
          start=Math.max(start+lead,context.currentTime);
          if(lead)output.gain.setTargetAtTime(base,start,.046);
          current.start(start);
        }).catch(()=>{if(buffers.get(src)===pending)buffers.delete(src);failed();});
      }else if(voice.mediaElement)voice.mediaElement.play().catch(failed);
      else voice.start();
    },
    stop(id){if(owner===id)stop();},
    level(){
      if(!voice||!analyser||context.state!=='running')return null;
      if(pulse){
        const t=(context.currentTime-start)*pulse;
        gain.gain.setTargetAtTime(base*(.65+.23*Math.sin(2.66*t)+.12*Math.cos(7.38*t)),context.currentTime,.03);
      }
      analyser.getFloatTimeDomainData(samples);
      let energy=0;
      for(let i=0;i<samples.length;i++)energy+=samples[i]**2;
      return Math.min(1,Math.sqrt(energy/samples.length)*1.4*meterScale/base);
    },
    get owner(){return owner;},
    get time(){return voice?.buffer?Math.max(0,context.currentTime-start)%voice.buffer.duration:voice?.mediaElement?.currentTime??null;},
  };
}

export function createLocalDeviceActions(signals,reduced,devices,createFeed){
  const channels=new Map(), running=new Map(), meterSources=new Map();
  const stopRecord=document.createElement('button');
  stopRecord.id='stop-record';stopRecord.type='button';stopRecord.hidden=true;
  document.querySelector('.controls').append(stopRecord);
  let errorID,warning;
  const audio=createAudioBus(id=>{
    const d=devices.get(id),state=running.get(d);
    if(state){state.active=false;state.spring.target=0;}
    if(d.config.record){
      errorID=id;
      stopRecord.textContent='↻  Retry record';stopRecord.hidden=false;
      clearTimeout(warning);
      warning=setTimeout(()=>{if(errorID===id){errorID=null;stopRecord.hidden=true;}},4500);
    }
  }), transports=new Map();
  stopRecord.onclick=()=>{
    const id=errorID||audio.owner;
    if(devices.get(id)?.config.record)actions.activate(devices.get(id));
  };
  const mechanical=[...devices.values()].filter(d=>d.motion);
  const automatic=[...devices.values()].filter(d=>d.screen&&!d.config.enabled&&d.screen.led);
  let energy=null;
  const autoTune=new Map([
    ['low-right-number',['number','off','index']],['relay-clock',['red','program','snow']],
    ['vault-right',['red','wave','number']],['star-return',['snow','bars','echo']],
    ['right-rec',['red','snow','index']]
  ]);
  function cycleStations(time){
    for(const d of automatic){
      if(!d.cabinet.visible||d.config.enabled||d.config.display||d.onWall)continue;
      const seed=d.screen.panel.material.uniforms.seed.value;
      const u=time/(10+seed%9)+seed*.85,k=Math.floor(u);
      d.screen.led.visible=d.currentChannel!=='off'&&(u-k>.014||Math.floor(seed)%3!==0);
      const list=autoTune.get(d.id);
      if(!list)continue;
      if(d.cycle!==undefined&&d.cycle!==k&&!channels.has(d))queueChannel(d,list[(list.indexOf(d.currentChannel)+1)%list.length],.72,.42);
      d.cycle=k;
    }
  }
  function queueChannel(device,to,strength=.8,duration=.30){
    if(!device?.screen)return;
    channels.set(device,{to,age:0,duration:reduced?.015:duration,strength,applied:false});
  }
  function setTrace(device,active,rate){
    if(!device?.screen)return;
    device.screen.panel.material.uniforms.traceRate.value=active?rate:1;
    queueChannel(device,device.currentChannel,.65,.24);
  }
  function linkDevices(device,state){
    for(const route of device.config.links??[]){
      const target=devices.get(route.id);
      if(!target)continue;
      if(route.effect==='transport'&&target.screen){
        if(!transports.has(device))transports.set(device,{feed:createFeed(),target});
        const feed=transports.get(device).feed;
        target.screen.panel.material.userData.transport=feed;
        feed.play(state.active);
        // A photographic deck uses the configured station, even on a former test-card tube.
        const input=target.config.display?.deck?target.config.screen:'program';
        if(state.active&&target.currentChannel!==input)queueChannel(target,input);
      }else if(route.effect==='meter'){
        meterSources.set(target,{state,travel:route.travel??.34});
      }else if(route.effect==='trace'){
        setTrace(target,state.active,route.rate??1.8);
      }
    }
  }
  function synchronize(device,state){
    if(device.config.sound){
      if(state.active){
        errorID=null;stopRecord.hidden=!device.config.record;
        if(device.config.record)stopRecord.textContent='■  Stop  /  '+device.config.record;
        audio.start(device.id,device.config.sound);
      }
      else{
        audio.stop(device.id);
        if(device.config.record)stopRecord.hidden=true;
      }
    }
    linkDevices(device,state);
  }
  function motion(device,state){
    if(state.preset==='tuner')updateDial(device.dial,reduced?state.spring.target:state.spring.value);
    if(state.preset==='transport'||state.preset==='status'){
      for(const lamp of device.lamps){
        const output=lamp.stop?1-state.level:state.level;
        lamp.material.emissiveIntensity=lamp.level*(.12+output*1.65);
      }
    }
    if(state.preset==='transport'){
      updateCounter(device.counter,transports.get(device)?.feed.time??state.elapsed,state.active);
    }
  }
  const actions={
    get audioOwner(){return audio.owner},
    silence(keepRecord=false){
      const d=devices.get(audio.owner);
      if(d&&!(keepRecord&&d.config.record))this.activate(d);
    },
    switchChannel(device){
      const {config,screen}=device;
      if(!screen)return;
      const list=config.channels?.length?config.channels:['program','bars','wave','off'];
      const from=channels.get(device)?.to??device.currentChannel;
      queueChannel(device,list[(list.indexOf(from)+1)%list.length],config.animation?.strength,config.animation?.duration);
    },
    activate(device){
      const {config}=device;
      const prior=running.get(device);
      const state=prior??{active:false,level:0,elapsed:0,remainder:0,spring:new AngularSpring()};
      if(!state.active&&config.sound&&audio.owner){
        const previous=devices.get(audio.owner);
        if(previous&&previous!==device){
          const prev=running.get(previous);
          if(prev){prev.active=false;prev.spring.target=0;synchronize(previous,prev);}
        }
      }
      state.active=!state.active;
      if(device.motion)device.motion.press=1;
      state.preset=config.animation?.preset??(device.needle?'needle':device.dial?'tuner':'transport');
      state.spring.min=-.12;state.spring.max=.85;
      state.spring.stiffness=165;state.spring.damping=17;
      state.spring.target=state.active?(config.animation?.travel??.45):0;
      running.set(device,state);
      synchronize(device,state);
    },
    update(dt,time,hovered){
      this.time=time;
      if(!reduced)cycleStations(time);
      for(const {feed,target} of transports.values())feed.update(dt,target.cabinet.visible);
      energy=audio.level();
      if(audio.owner&&((!devices.get(audio.owner).cabinet.visible&&!devices.get(audio.owner).record)||document.hidden)){
        // Don't leave a sound source running after its mute control has gone.
        this.activate(devices.get(audio.owner));
      }
      for(const [device,change] of channels){
        change.age+=dt;
        const step=Math.min(change.age/change.duration,1);
        const {panel}=device.screen;
        if(step>=.42&&!change.applied){
          signals.setChannel(panel.material,change.to,screenPalette[change.to]);
          device.currentChannel=change.to;change.applied=true;
          if(device.screen.led)device.screen.led.visible=change.to!=='off';
        }
        panel.material.uniforms.switchNoise.value=reduced?0:Math.sin(step*Math.PI)*change.strength;
        if(step===1)channels.delete(device);
      }
      for(const [device,state] of running){
        if(state.active)state.elapsed+=dt;
        state.remainder+=Math.min(dt,.07);
        while(state.remainder>=1/120){
          state.spring.step(1/120,-.18);state.remainder-=1/120;
        }
        const response=device.config.animation?.duration??.24;
        state.level+=(Number(state.active)-state.level)*(reduced?1:1-Math.exp(-dt*5/response));
        if(device.record)device.record.update(dt,state.active,reduced);
        if(device.cabinet.visible)motion(device,state);
      }
      for(const device of mechanical){
        if(!device.cabinet.visible)continue;
        const source=devices.get(device.motion.source)??device;
        const state=running.get(source);
        const run=state?.active??!source.config.enabled;
        const level=state?.level??Number(run);
        const pulse=device.pulse??0;
        const allowMotion=!state||run||device.config.route;
        const output=allowMotion?level+pulse*(run?.42:.94):level;
        const input=source.id===audio.owner?energy:pulse>.01?.21+.77*pulse:null;
        drive(device,dt,time,run||pulse>0,output*(device.powerUp??1),input,hovered===device,reduced);
      }
    },
    needleOffset(device){
      const state=running.get(device),source=meterSources.get(device);
      const pulse=source?.state===running.get(devices.get('play-deck'))&&window.channelZero?.active
        ?.16+.94*window.channelZero.level:.6+.4*Math.sin(this.time*8.2);
      const swing=source?.state.level?source.state.level*source.travel*pulse:0;
      if(!state||state.preset!=='needle')return Math.max(swing,(device.pulse??0)*.55);
      return Math.max(swing,reduced?state.spring.target:state.spring.value);
    },
    isActive(device){return Boolean(running.get(device)?.active);},
    state(device){
      const feed=transports.get(device)?.feed;
      const theme=device.id==='play-deck'&&window.channelZero?.active?window.channelZero.state():null;
      return {machine:machineReadout(device.motion),...(device.record?{
          record:device.config.record,spindle:device.record.root.getObjectByName('Platter').rotation.y,
          arm:device.record.root.getObjectByName('Pickup assembly').rotation.y}:{}),visible:device.cabinet.visible,channel:device.currentChannel,switching:channels.has(device),active:Boolean(running.get(device)?.active),
        lamp:device.lamps[0]?.material.emissiveIntensity??null,angle:device.needle?.rotation.z??null,
        dial:device.dial?running.get(device)?.spring.value??0:null,trace:device.screen?.panel.material.uniforms.traceRate.value??null,
        counter:device.counter?.tick??null,audio:theme?theme.playing:audio.owner===device.id,audioTime:theme?theme.clock:audio.owner===device.id?audio.time:null,rms:theme?theme.level:audio.owner===device.id?energy:null,
        transport:feed?{paused:feed.paused,time:feed.time,ready:feed.ready,frame:feed.index}:null};
    },
  };

  for(const d of mechanical)if(d.config.idle&&!d.config.sound)actions.activate(d);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&audio.owner)actions.activate(devices.get(audio.owner));
  });
  return actions;
}
