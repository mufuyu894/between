import {asset} from './assets.js';

// Channel Zero also covers the tape index. Keep the tape machine, master
// level and analyser from the ident, even during a change of programme.
const cues={
  home:['Channel Zero','零号频道'],
  phones:['Split Rain','雨声分轨','01-split-rain'],
  room:['Night Porter','夜班门房','02-night-porter'],
  wall:['Ask Again','再问一次','03-ask-again'],
  cane:['After the Tap','落杖之后','04-after-the-tap']
};
const fade=1.65;
const normal=key=>Object.hasOwn(cues,key)?key:'home';
const ease=x=>x*x*(3-2*x);
export function createProjectScore(ctx,home,master,refresh){
  const cache=new Map(),offsets=new Map(),voices=new Map();
  voices.set('home',{gain:home});
  let active=false,wanted='home',current='home',pending=null,token=0,timer,retire,lastError=null;

  function forget(key,voice){
    const offset=(ctx.currentTime-voice.start)%voice.source.buffer.duration;
    offsets.set(key,offset);
    voice.source.stop();
    voice.source.disconnect();
    voice.gain.disconnect();
    voices.delete(key);
  }
  function clearSilent(){
    let tail=false;
    for(const [key,v] of voices){
      if(!v.source||key===current)continue;
      if(v.gain.gain.value<.0001)forget(key,v);
      else tail=true;
    }
    if(tail)retire=setTimeout(clearSilent,120);
  }
  function moveTo(key,buffer,seconds){
    if(!active||wanted!==key)return;
    pending=null;lastError=null;
    if(key===current&&voices.has(key)){
      // A quick pause and restart can cancel the previous blend’s retirement timer.
      if(voices.size>1){clearTimeout(retire);retire=setTimeout(clearSilent,fade*1000+80);}
      if(key==='home'&&voices.size===1&&home.gain.value<.99)home.gain.setTargetAtTime(1,ctx.currentTime,.08);
      return;
    }
    const t=ctx.currentTime;
    let fresh=null;
    if(!voices.has(key)){
      const gain=ctx.createGain(),source=ctx.createBufferSource();
      source.buffer=buffer;source.loop=true;
      gain.gain.value=0;
      source.connect(gain).connect(master);
      const offset=offsets.get(key)||0;
      voices.set(key,{source,gain,start:t-offset});
      fresh={source,offset};
    }
    current=key;
    // Crossfade power rather than amplitude. A reversal starts at the
    // instantaneous gains, including the two tails of an interrupted blend.
    for(const [k,v] of voices){
      const p=v.gain.gain,from=p.value**2,to=Number(k===key);
      p.cancelScheduledValues(t);
      p.setValueAtTime(Math.sqrt(from),t);
      if(seconds>0){
        for(let j=1;j<=32;j++){
          const u=j/32;
          p.linearRampToValueAtTime(Math.sqrt(Math.max(0,from+(to-from)*ease(u))),t+u*seconds);
        }
      }else p.setValueAtTime(to,t);
    }
    if(fresh)fresh.source.start(t,fresh.offset);
    clearTimeout(retire);
    retire=setTimeout(clearSilent,seconds*1000+70);
    refresh();
  }
  async function select(key,immediate=false){
    const id=++token;
    pending=null;
    if(key==='home'||voices.has(key)){moveTo(key,null,immediate?0:fade);return;}
    pending=key;
    try{
      let buffer=cache.get(key);
      if(!buffer){
        const response=await fetch(asset('content/records/'+cues[key][2]+'.mp3'));
        if(!response.ok)throw Error('Unavailable audio');
        const audio=await response.arrayBuffer();
        if(id!==token)return;
        buffer=await ctx.decodeAudioData(audio);
      }
      if(id!==token||!active||wanted!==key)return;
      cache.delete(key);cache.set(key,buffer);
      while(cache.size>2)cache.delete(cache.keys().next().value);
      moveTo(key,buffer,immediate ? .26 : fade);
    }catch{
      if(id!==token)return;
      // Retain the last audible programme on a broken or slow connection.
      if(current==='home')home.gain.setTargetAtTime(1,ctx.currentTime,.08);
      pending=null;lastError=key;refresh();
    }
  }
  return {
    station(value){
      const key=normal(value);
      if(wanted===key)return;
      wanted=key;
      clearTimeout(timer);token++;pending=null;lastError=null;
      if(!active){refresh();return;}
      // A station crossed briefly while scrolling must never take the bus.
      timer=setTimeout(()=>select(key),180);
    },
    start(rewind){
      active=true;clearTimeout(timer);token++;
      if(rewind){wanted='home';offsets.clear();}
      if(wanted!=='home'&&current==='home'&&voices.size===1){
        home.gain.cancelScheduledValues(ctx.currentTime);
        home.gain.setValueAtTime(0,ctx.currentTime);
      }
      select(wanted,true);
    },
    stop(immediate){
      active=false;token++;pending=null;
      clearTimeout(timer);clearTimeout(retire);
      // Let the master finish its short release first. On a rapid restart
      // cancel that release and reuse any still-audible sources.
      const release=()=>{
        if(active)return;
        for(const [key,v] of voices)if(v.source)forget(key,v);
        home.gain.cancelScheduledValues(ctx.currentTime);
        home.gain.setValueAtTime(1,ctx.currentTime);
        current='home';
      };
      if(immediate)release();else retire=setTimeout(release,145);
    },
    title(zh){return cues[active?current:wanted][zh?1:0]},
    state(){
      const voice=voices.get(current);
      return {station:wanted,track:current,loading:pending,missing:lastError,
        position:voice?.source?(ctx.currentTime-voice.start)%voice.source.buffer.duration:null,
        mix:Object.fromEntries(Array.from(voices,([k,v])=>[k,+v.gain.gain.value.toFixed(5)])),
        cached:Array.from(cache.keys())};
    }
  };
}
