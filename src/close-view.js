import {tr} from './locale.js';
import {chinese} from './zh.js';
// Transport keys for the original CRT. The canvas stays live all the way in.
export function closeControls(exit,arcade,film){
  const bar=document.createElement('div'),toggle=document.createElement('button');
  const clock=document.createElement('span');
  bar.id='tube-keys';bar.hidden=true;
  toggle.type='button';
  const extra=document.createElement('button'),full=document.createElement('a'),slider=document.createElement('input');
  const demo=document.createElement('button');
  demo.type='button';demo.textContent='Play demo ▶';demo.className='play-excerpt';
  demo.onclick=()=>arcade(true);
  extra.textContent='Arcade menu ↗';extra.onclick=()=>arcade(false);
  full.textContent='Full film ↗';full.href=film;full.target='_blank';full.rel='noopener noreferrer';
  slider.type='range';slider.min=0;slider.max=1000;slider.setAttribute('aria-label','Playback position');
  slider.oninput=()=>{
    if(live.split!=null)live.split=slider.value/1000;
    else if(Number.isFinite(live.video?.duration))live.video.currentTime=live.video.duration*slider.value/1000;
  };
  bar.append(toggle,slider,clock,demo,extra,full);document.body.append(bar);
  const format=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':');
  let live=null;
  function refresh(){
    if(!live||bar.hidden)return;
    const {video,frames,index}=live;
    if(video?.tagName==='AUDIO')live.paused=video.paused;
    const paused=live.paused;
    if(video&&Number.isFinite(video.duration))slider.value=1000*video.currentTime/video.duration;
    else if(live.split!=null)slider.value=1000*live.split;
    const label=video?paused?'▶  Play':'Ⅱ  Pause':live.split!=null?(index?'Hallway →':'Reception →'):'Next  →';
    const local=tr(label,chinese(label)??label);
    if(toggle.textContent!==local)toggle.textContent=local;
    const read=video?video.error?'No signal':Number.isFinite(video.duration)?format(video.currentTime)+' / '+format(video.duration):'Tuning…':(index+1)+' / '+frames;
    const value=tr(read,chinese(read)??read);
    if(clock.textContent!==value)clock.textContent=value;
  }
  function change(step=0){
    if(!live)return;
    const {video,frames}=live;
    if(video){
      if(step){
        if(Number.isFinite(video.duration))video.currentTime=Math.max(0,Math.min(video.currentTime+step*2,video.duration-.08));
      }else{
        live.paused=!live.paused;
        if(live.paused)video.pause();
        else video.play().catch(()=>{live&&(live.paused=true);});
      }
    }else if(frames)live.index=(live.index+(step||1)+frames)%frames;
    else exit();
    refresh();
  }
  toggle.onclick=()=>change();
  addEventListener('keydown',e=>{
    if(!live||bar.hidden||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('#tuner,dialog,input,textarea'))return;
    if(![' ','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    if(!e.repeat||e.key!==' ')change(e.key===' '?0:e.key==='ArrowLeft'?-1:1);
  });
  return {
    open(view){
      live=view;bar.hidden=!live.video&&!live.frames;
      demo.hidden=extra.hidden=live.device.id!=='field-west-screen';
      full.hidden=live.device.id!=='low-center-crt';
      slider.hidden=!live.video&&live.split==null;
      slider.setAttribute('aria-label',live.split!=null?'Compare before and after':'Playback position');
      slider.value=500;refresh();
    },
    close(){if(live?.video?.tagName==='AUDIO')live.video.pause();bar.hidden=true;live=null;},
    refresh,change,
  };
}
