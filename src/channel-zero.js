/* A single stereo transport for the opening, the VCR and the guide.
   Start with the leader, before the 3D scene finishes loading. */
(()=>{
  const by=id=>document.getElementById(id);
  const track=by('channel-zero');
  let context,level,gain,src,meter=0,requested=false,quiet=false,fault=false,revision=0;
  const full=.82,fadeIn=4;
  let home,mix,factory,station='home',displaced=false;
  function install(){
    if(!mix&&home&&gain&&factory){
      mix=factory(context,home,gain,refresh);
      mix.station(station);
      if(requested)mix.start(false);
    }
  }
  let starting=false,automaticStart=false,waiting=false,hasPlayed=false,backgroundStart=document.hidden;
  let softFade=null;
  const samples=new Float32Array(512),spectrum=new Uint8Array(256),buttons=new Set();
  const bands=[1,2,4,7,12,29];
  let meterFrame=0,readAt=0;
  function meterLoop(ts){
    if(!requested)return;
    meterFrame=requestAnimationFrame(meterLoop);
    if(softFade){
      const f=Math.min(1,Math.max(0,(track.currentTime-softFade.at)/softFade.duration));
      track.volume=full*f*f*(3-2*f);
      if(f>=1)softFade=null;
    }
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
      const name=mix?.title(zh())??(zh()?'零号频道':'Channel Zero');
      const hint=waiting&&!quiet&&(face||b===by('tower-sound'));
      const word=hint?(face?(zh()?'轻点画面开启声音':'Tap anywhere for sound'):(zh()?'轻点有声':'Tap for sound')):fault?(zh()?'重试':'Retry'):face?(requested?name:zh()?'开启声音':'Sound on'):(zh()?'音乐':'Music');
      b.toggleAttribute('data-standby',hint);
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
    if(!AC){track.volume=.001;return;}
    try{
      context??=new AC();
      gain=context.createGain();gain.gain.value=0;
      level=context.createAnalyser();level.fftSize=samples.length;
      src=context.createMediaElementSource(track);
      home=context.createGain();
      src.connect(home).connect(gain).connect(level).connect(context.destination);
      install();
    }catch{
      if(src){src.disconnect();src.connect(context.destination);}
      gain=level=null;track.volume=.001;
    }
  }
  // Schedule on the audio clock so GPU setup cannot stall the fade.
  // A slow download must not consume it before audio is available.
  function rise(duration){
    if(!gain){softFade={at:track.currentTime,duration};return;}
    const p=gain.gain,t=context.currentTime;
    p.cancelScheduledValues(t);p.setValueAtTime(0,t);
    for(let i=1;i<=24;i++){
      const f=i/24;
      p.linearRampToValueAtTime(full*f*f*(3-2*f),t+duration*f);
    }
  }
  function pause(manual=false,immediate=false){
    if(manual){quiet=true;displaced=false;}
    mix?.stop(immediate||document.hidden);
    const id=++revision;
    starting=automaticStart=waiting=backgroundStart=requested=fault=false;softFade=null;
    cancelAnimationFrame(meterFrame);refresh();onRunning?.(false);meter=0;
    if(gain){
      const p=gain.gain,t=context.currentTime,v=p.value;
      p.cancelScheduledValues(t);p.setValueAtTime(v,t);p.setTargetAtTime(0,t,.024);
    }
    if(!gain||immediate||document.hidden)track.pause();
    else setTimeout(()=>{if(id===revision)track.pause()},120);
  }
  function play(rewind=false,consent=false,automatic=false){
    // A real gesture can replace an in-flight autoplay attempt. Old play
    // promises are invalidated by revision, so a late rejection can't mute it.
    if((quiet&&!consent)||document.hidden)return;
    if(!rewind&&(requested||(starting&&(!automaticStart||automatic))))return;
    automaticStart=automatic;
    const id=++revision;
    displaced=false;
    if(rewind)station='home';
    quiet=fault=waiting=backgroundStart=false;starting=true;
    connect();
    if(gain){
      const t=context.currentTime;
      gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(0,t);
    }else track.volume=.001;
    if((rewind||!hasPlayed)&&track.readyState>0&&track.currentTime>0)track.currentTime=0;
    const duration=!hasPlayed||rewind?fadeIn:.19;
    const buffered=gain&&track.readyState>=HTMLMediaElement.HAVE_FUTURE_DATA;
    if(buffered)rise(duration);
    const fail=err=>{
      if(id!==revision)return;
      pause(false,true);
      // Browser policy is a normal standby state. Never show a false
      // pause icon or a broken-player warning while awaiting permission.
      waiting=err?.name==='NotAllowedError';
      fault=!waiting;refresh();
    };
    const audible=()=>{
      if(id!==revision)return;
      if(track.paused||document.hidden){pause(false,true);return;}
      starting=automaticStart=false;requested=true;
      if(!buffered){
        // If initial shader setup held up the play promise, the first
        // notes have run silently. Start at the head before fading up.
        if(!hasPlayed&&track.currentTime>.2)track.currentTime=0;
        rise(duration);
      }
      mix?.start(rewind);
      hasPlayed=true;
      standby?.();window.dispatchEvent(new Event('between-score-play'));
      refresh();onRunning?.(true);
      cancelAnimationFrame(meterFrame);meterFrame=requestAnimationFrame(meterLoop);
    };
    // Keep play() and any user-initiated resume() in the same gesture.
    // Some engines leave resume() pending indefinitely on a fresh visit.
    try{
      if(src&&context.state!=='running')context.resume().catch(fail);
      track.play().then(()=>{
        if(id!==revision)return;
        if(!src||context.state==='running'){audible();return;}
        const pending=()=>{if(context.state==='running')finish()};
        const timer=setTimeout(finish,550);
        function finish(){
          clearTimeout(timer);context.removeEventListener('statechange',pending);
          if(context.state==='running')audible();else fail({name:'NotAllowedError'});
        }
        context.addEventListener('statechange',pending);
      },fail);
    }catch(err){fail(err);}
  }
  track.addEventListener('error',()=>{
    if(!requested&&!starting)return;
    pause(false,true);fault=true;refresh();
  });
  track.addEventListener('pause',()=>{
    if(requested&&track.paused&&!starting)pause(false,true);
  });
  // An explicit mute survives station changes. A sound effect or a
  // record only borrows the speakers until it has finished.
  function yieldSound(){
    if(quiet||!(requested||starting||waiting))return;
    displaced=true;
    pause();
  }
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
  try{previous=localStorage.getItem('between.lang.0813')||localStorage.getItem('between.lang.0812')||localStorage.getItem('between.lang.0811')||localStorage.getItem('between.lang.087')||localStorage.getItem('between.lang.086')}catch{}
  const lng=new URLSearchParams(location.search).get('lang')||document.documentElement.dataset.start||previous||'en';
  document.documentElement.lang=lng.toLowerCase().startsWith('zh')?'zh-CN':'en';
  wire(by('open-sound'));wire(by('tower-sound'));
  // Start on the first browser-recognised gesture, even before the 3-D
  // tower is ready. Leave the actual sound switches in charge of themselves.
  let ownsGesture=null;
  function unlock(e){
    if(!e.isTrusted||quiet||document.hidden||displaced||(!waiting&&!automaticStart))return;
    const target=e.target;
    if(target.closest?.('.station-sound,dialog,input,textarea,select,[contenteditable]'))return;
    if(e.type==='keydown'&&(e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||
        ['Escape','Shift','Meta','Control','Alt','Tab'].includes(e.key)))return;
    if(e.type==='pointerdown'&&(e.pointerType!=='mouse'||e.button>1))return;
    if(e.type==='pointerup'&&e.pointerType==='mouse')return;
    if(target===by('scene')&&ownsGesture?.(e))return;
    play();
  }
  for(const name of ['pointerdown','pointerup','touchend','keydown','click']){
    window.addEventListener(name,unlock,{capture:true,passive:true});
  }
  // Wheel alone normally does not grant activation. It can follow a
  // previously granted interaction or a browser preference change.
  let lastCheck=-Infinity;
  window.addEventListener('wheel',e=>{
    if(!waiting||e.timeStamp-lastCheck<1250)return;
    lastCheck=e.timeStamp;
    if(navigator.userActivation?.hasBeenActive||context?.state==='running'||
        navigator.getAutoplayPolicy?.(track)==='allowed')unlock(e);
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      const fresh=!quiet&&!fault&&(requested||starting||waiting||backgroundStart);
      pause(false,true);backgroundStart=fresh;
    }else if(backgroundStart)play(false,false,true);
  });
  window.addEventListener('pagehide',()=>{
    const was=backgroundStart||requested||waiting||starting;pause(false,true);
    backgroundStart=was;
  });
  window.addEventListener('pageshow',e=>{
    if(e.persisted&&!document.hidden&&backgroundStart)play(false,false,true);
  });
  window.addEventListener('between-language',refresh);
  // Detached preview players also take exclusive possession of the bus.
  document.addEventListener('play',e=>{
    const el=e.target;
    if((requested||starting||waiting)&&el!==track&&el instanceof HTMLMediaElement&&!el.muted&&el.volume>0)pause();
  },true);
  window.channelZero={wire,refresh,play,pause,toggle,yieldSound,get level(){return meter},
    attach(create,owns){ownsGesture=owns;factory=create;install();},
    station(key){if(station===key)return;station=key;mix?.station(key);},
    restore(){if(displaced&&!quiet&&!document.hidden)play(false,false,true);},
    bind(beforePlay,update){standby=beforePlay;onRunning=update;if(requested)update(true);refresh()},
    get active(){return requested},
    get time(){return track.currentTime},
    state:()=>({playing:requested&&!track.paused,requested,muted:quiet,error:fault,
      starting,waiting,displaced,...mix?.state(),gain:gain?.gain.value??track.volume,
      clock:track.currentTime,level:meter,decoder:track.readyState,context:context?.state??'native'})
  };
  if(!backgroundStart)play(false,false,true);
})();
