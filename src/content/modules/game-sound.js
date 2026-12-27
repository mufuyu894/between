// Only for the four in-game recordings. The video is the clock, even when
// the user scrubs or a loop wraps. No audio graph is created before a gesture.
export function gameSound(video,button,resolve){
  let ctx,voice,offset,wanted=false,live=true,buffer,pending,file;
  const stop=()=>{if(voice){voice.stop();voice.disconnect();voice=null}};
  function align(){
    if(!ctx||!wanted||!buffer||!live||video.paused||video.ended||
      video.seeking||video.readyState<2||video.currentTime>=buffer.duration){
      stop();return;
    }
    const time=video.currentTime;
    if(voice&&Math.abs(ctx.currentTime-offset-time)<.105)return;
    stop();voice=ctx.createBufferSource();
    voice.buffer=buffer;voice.connect(ctx.destination);
    offset=ctx.currentTime-time;voice.start(0,time);
  }
  function indicate(label){
    button.setAttribute('aria-pressed',String(wanted));button.textContent=label;
  }
  function off(){
    wanted=false;stop();pending?.abort();pending=null;indicate('SOUND OFF');
  }
  async function prepare(){
    if(!wanted||!live)return;
    if(!buffer){
      indicate('CUEING…');
      const task=pending=new AbortController();
      try{
        const response=await fetch(resolve(file),{signal:task.signal});
        if(!response.ok)throw new Error('Cannot read track');
        const next=await ctx.decodeAudioData(await response.arrayBuffer());
        if(!live||pending!==task)return;
        buffer=next;pending=null;
      }catch(error){
        if(live&&task===pending){off();indicate('RETRY AUDIO');}
        return;
      }
    }
    indicate('SOUND ON');align();
  }
  button.onclick=()=>{
    if(wanted){off();return;}
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){indicate('NO AUDIO');return;}
    if(!ctx)ctx=new Audio();
    wanted=true;ctx.resume().then(align).catch(()=>{if(live){off();indicate('RETRY AUDIO')}});
    if(video.paused)video.play().catch(()=>{});
    prepare();
  };
  const events=['timeupdate','playing','seeked','pause','ended','seeking','waiting'];
  for(const key of events)video.addEventListener(key,key==='waiting'?stop:align);
  return {
    change(src){
      stop();pending?.abort();pending=null;buffer=null;file=src;
      if(wanted)prepare();
    },
    close(){
      live=false;off();button.onclick=null;
      for(const key of events)video.removeEventListener(key,key==='waiting'?stop:align);
      if(ctx)ctx.close().catch(()=>{});buffer=null;
    }
  };
}
