const clock=t=>Number.isFinite(t)?String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0'):'--:--';

export function player({root,content:p,el,button,asset}){
  const left=el('section','monitor'),right=el('section','liner');
  const window=el('div','media-window'),bar=el('div','deck'),tabs=el('div','selector');
  left.append(window,bar);
  const sources=[];
  if(p.video)sources.push({type:'video',src:p.video,name:'Movie'});
  if(p.audio)sources.push({type:'audio',src:p.audio,name:'Audio'});
  if(p.image)sources.push({type:'image',src:p.image,name:p.module==='room'?'Input A':'Still'});
  if(p.module==='room'&&p.alternate)sources.push({type:'image',src:p.alternate,name:'Input B'});
  right.append(el('small','','Input   /   '+p.type),el('h1','',p.title),el('p','',p.note),tabs);
  if(p.link&&asset(p.link)){
    const a=el('a','',p.linkText||'Open ↗');a.target='_blank';a.rel='noopener';a.href=asset(p.link);right.append(a);
  }
  root.append(left,right);
  let media;
  // Keep one reusable element per selected input in this mount. Forcing a
  // synchronous load() during a switch can stall some GStreamer decoders.
  // Paused inputs retain the playhead. The browser reclaims them on exit.
  const inputs=new Map();
  function release(){
    if(media)media.pause();
    media=null;
    window.replaceChildren();bar.replaceChildren();inputs.clear();
  }
  function change(item){
    if(media)media.pause();
    media=null;
    window.replaceChildren();bar.replaceChildren();
    for(const [i,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',String(sources[i]===item));
    if(!item){window.append(el('p','','Media slot reserved'));return;}
    const {type,src}=item;
    if(type!=='video'){
      const photo=el('img');photo.alt=p.imageAlt||'Test image';photo.src=asset(type==='audio'?p.image:src);
      if(p.image||type==='image')window.append(photo);
    }
    if(type==='image'){
      bar.append(el('small','','◧   '+item.name+'    /    '+(p.imageAlt||'Calibration image')));return;
    }
    if(inputs.has(item)){
      const rec=inputs.get(item);media=rec.element;
      window.append(media);bar.append(...rec.controls);rec.update();return;
    }
    const m=media=el(type);
    m.playsInline=true;m.preload='metadata';m.src=asset(src);
    if(type==='video'){
      if(p.poster||p.image)m.poster=asset(p.poster||p.image);
      window.append(m);
      m.onclick=()=>play.click();
    }
    else window.append(m);
    const seek=el('input');seek.type='range';seek.min=0;seek.max=1000;seek.value=0;
    seek.setAttribute('aria-label','Seek');seek.disabled=true;
    const count=el('span','count','00:00 / --:--');
    const play=button('▶  Play',()=>{
      if(m.paused)m.play().catch(()=>{count.textContent='Signal unavailable';});
      else m.pause();
    },'play');
    const mute=button('Mute',()=>{m.muted=!m.muted;mute.textContent=m.muted?'Unmute':'Mute';},'mute');
    function update(){
      if(m!==media)return;
      const ok=Number.isFinite(m.duration)&&m.duration>0;
      seek.disabled=!ok;
      seek.value=ok?Math.round(1000*m.currentTime/m.duration):0;
      count.textContent=clock(m.currentTime)+' / '+clock(m.duration);
      play.textContent=m.paused?'▶  Play':'Ⅱ  Pause';
    }
    for(const ev of ['timeupdate','play','pause','loadedmetadata','durationchange','ended'])m.addEventListener(ev,update);
    m.addEventListener('error',()=>{if(m===media)count.textContent='Signal unavailable';});
    seek.oninput=()=>{if(!seek.disabled){m.currentTime=Number(seek.value)/1000*m.duration;update();}};
    const controls=[play,seek,count,mute];
    inputs.set(item,{element:m,controls,update});bar.append(...controls);
  }
  for(const item of sources)tabs.append(button(item.name,()=>change(item)));
  change(sources.find(s=>s.name==='Input A')||sources[0]);
  return release;
}
