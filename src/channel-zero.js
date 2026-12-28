/* A single stereo transport for the opening, the VCR and the guide.
   Load before the module graph so a click on the first paint counts. */
(()=>{
  const by=id=>document.getElementById(id);
  const track=by('channel-zero'),opening=by('first-run');
  let context,level,gain,src,meter=0,requested=false,quiet=false,fault=false,revision=0;
  const samples=new Float32Array(512),spectrum=new Uint8Array(256),buttons=new Set();
  const bands=[1,2,4,7,12,29];
  let meterFrame=0,readAt=0;
  function meterLoop(ts){
    if(!requested)return;
    meterFrame=requestAnimationFrame(meterLoop);
    if(!level||ts-readAt<65)return;
    readAt=ts;level.getByteFrequencyData(spectrum);
    level.getFloatTimeDomainData(samples);
    let sum=0;
    for(let i=0;i<samples.length;i++)sum+=samples[i]*samples[i];
    const v=Math.min(1,Math.sqrt(sum/samples.length)*5.35);
    meter+=(v-meter)*(v>meter?.65:.215);
    for(let i=0;i<5;i++){
      let peak=0;
      for(let h=bands[i];h<bands[i+1];h++)peak=Math.max(peak,spectrum[h]);
      const height=(.12+.88*Math.pow(peak/255,2)).toFixed(2);
      for(const b of buttons)b.lastElementChild.children[i].style.setProperty('--audio-feed',height);
    }
  }
  let onRunning=null,standby=null;
  const zh=()=>document.documentElement.lang.startsWith('zh');
  function refresh(){
    for(const b of buttons){
      const face=b===by('open-sound');
      const name=zh()?'零号频道':'Channel Zero';
      const word=fault?(zh()?'重试':'Retry'):face?(requested?name:zh()?'开启声音':'Sound on'):(zh()?'音乐':'Music');
      b.setAttribute('aria-pressed',String(requested));
      b.title=(fault?(zh()?'重试':'Retry'):requested?(zh()?'暂停':'Pause'):(zh()?'播放':'Play'))+' · '+name;
      b.setAttribute('aria-label',b.title);
      b.querySelector('span').textContent=word;
    }
  }
  function connect(){
    if(src)return;
    // Web Audio gives the dial its actual envelope. Older browsers can
    // still use the built-in audio element without the analyser.
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC){track.volume=.82;return;}
    try{
      context??=new AC();
      gain=context.createGain();
      level=context.createAnalyser();level.fftSize=samples.length;
      src=context.createMediaElementSource(track);
      src.connect(level).connect(gain).connect(context.destination);
    }catch{if(src)src.connect(context.destination);gain=level=null;}
  }
  function ramp(target,tc){
    if(!gain)return;
    const p=gain.gain,t=context.currentTime;
    p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.setTargetAtTime(target,t,tc);
  }
  function pause(manual=false,immediate=false){
    if(manual)quiet=true;
    const id=++revision;
    requested=false;fault=false;cancelAnimationFrame(meterFrame);refresh();onRunning?.(false);
    ramp(0,.024);meter=0;
    if(!gain||immediate||document.hidden)track.pause();
    else setTimeout(()=>{if(id===revision)track.pause()},120);
  }
  function play(rewind=false,consent=false){
    if(quiet&&!consent)return;
    if(requested&&!rewind)return;
    if(document.hidden)return;
    standby?.();quiet=fault=false;requested=true;
    window.dispatchEvent(new Event('between-score-play'));
    const id=++revision;
    const fail=()=>{if(id===revision){pause(false,true);fault=true;refresh();}};
    connect();
    if(rewind&&track.readyState>0)track.currentTime=0;
    if(context&&context.state!=='running')context.resume().catch(fail);
    ramp(.82,.018);
    track.play().catch(fail);refresh();onRunning?.(true);
    cancelAnimationFrame(meterFrame);meterFrame=requestAnimationFrame(meterLoop);
  }
  // Also handle a stream failing after play() has already resolved.
  track.addEventListener('error',()=>{
    if(!requested)return;
    pause(false,true);fault=true;refresh();
  });
  track.addEventListener('pause',()=>{
    if(requested&&track.paused)pause(false,true);
  });
  function toggle(){
    if(requested)pause(true);
    else {if(fault)track.load();play(false,true);}
  }
  function wire(b){
    b.type='button';b.dataset.native='';b.classList.add('station-sound');
    b.innerHTML='<i aria-hidden="true"></i><span></span><b aria-hidden="true"><em></em><em></em><em></em><em></em><em></em></b>';
    b.onclick=toggle;buttons.add(b);refresh();
    return b;
  }
  // Early language hint matches the loader of both standalone editions.
  let previous;
  try{previous=localStorage.getItem('between.lang.087')||localStorage.getItem('between.lang.086')}catch{}
  const lng=new URLSearchParams(location.search).get('lang')||document.documentElement.dataset.start||previous||'en';
  document.documentElement.lang=lng.toLowerCase().startsWith('zh')?'zh-CN':'en';
  wire(by('open-sound'));wire(by('tower-sound'));
  opening.addEventListener('click',e=>{if(!e.button&&!opening.hidden)toggle();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(false,true)});
  window.addEventListener('pagehide',()=>pause(false,true));
  window.addEventListener('between-language',refresh);
  // Detached preview players also take exclusive possession of the bus.
  document.addEventListener('play',e=>{
    const el=e.target;
    if(requested&&el!==track&&el instanceof HTMLMediaElement&&!el.muted&&el.volume>0)pause();
  },true);
  window.channelZero={wire,refresh,play,pause,toggle,get level(){return meter},
    bind(starting,update){standby=starting;onRunning=update;if(requested)update(true);refresh()},
    get active(){return requested},
    get time(){return track.currentTime},
    state:()=>({playing:requested&&!track.paused,requested,muted:quiet,error:fault,
      clock:track.currentTime,level:meter,decoder:track.readyState,context:context?.state??'native'})
  };
})();
