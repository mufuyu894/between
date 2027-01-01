import {alteredLobby,hotelViews} from '../hotel-views.js';
import {guestroom,cinema,listening,archive} from './programmes.js';
import {arcade} from './arcade.js';
import {order,programmes,numberOf,previews,workNotes,previewURL,journalLoop} from '../catalog.js';
import {player} from './player.js';

// The index is mounted inside the existing glass. A row still travels to its
// station. Arrow keys or the contact strip browse media without moving the tower.
function directory({root,el,button,asset,go}){
  const line=el('section','lineup'),screen=el('section','monitor');
  line.setAttribute('aria-label','Project channels');
  const mark=el('div','guide-mark');
  mark.setAttribute('aria-hidden','true');
  for(let i=0;i<5;i++)mark.append(el('i'));
  const head=el('div','dial-title');
  head.append(mark,el('h1','','Channels'));
  const list=el('div','dial-stations');
  line.append(head,list);

  let selected='',frameNo=0;
  const rows=new Map(),cue=new Map();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame=button('',()=>go(selected),'programme-shot');
  let picture=el('img');
  const clip=el('video'),finder=el('span','finder');
  journalLoop(clip);clip.muted=true;clip.defaultMuted=true;clip.playsInline=true;clip.preload='none';
  clip.setAttribute('aria-hidden','true');
  for(let i=0;i<4;i++)finder.append(el('i'));
  // Resample the guide still once at SD resolution. Keep the original loaded
  // behind the canvas for the HD switch and leave the actual clips intact.
  const sd=el('canvas');
  sd.setAttribute('aria-hidden','true');sd.hidden=true;
  const crt=sd.getContext('2d');
  function scan(img){
    if(!crt)return;
    const ratio=Math.min(1,416/img.naturalWidth,264/img.naturalHeight);
    sd.width=Math.max(1,Math.round(img.naturalWidth*ratio));
    sd.height=Math.max(1,Math.round(img.naturalHeight*ratio));
    crt.imageSmoothingQuality='high';
    crt.drawImage(img,0,0,sd.width,sd.height);
    sd.hidden=false;
  }
  frame.append(picture,sd,clip,finder);

  const counter=el('span','counter'),source=el('span','guide-source');
  const details=el('div','guide-info'),full=el('h2','guide-name'),dial=el('div','routing');
  const open=button('Tune in  ↗',()=>go(selected),'tune-project');
  const move=d=>show(selected,frameNo+d);
  const prev=button('←',()=>move(-1),'skip-shot'),next=button('→',()=>move(1),'skip-shot');
  prev.setAttribute('aria-label','Previous preview');next.setAttribute('aria-label','Next preview');
  const hold=button('',()=>{if(clip.paused)playClip();else clip.pause()},'hold-clip');
  const sound=el('audio');sound.preload='none';
  const listen=button('',()=>{
    if(!sound.paused){sound.pause();return;}
    window.channelZero.yieldSound();
    if(!sound.src)sound.src=asset(previews[selected].audio);
    sound.play().catch(()=>{if(sound.error)listen.textContent='Audio unavailable';});
  },'listen-preview');
  function audioReadout(){
    listen.textContent=(sound.paused?'▶︎  Listen':'Ⅱ  Pause')+'   '+String(Math.floor(sound.currentTime)).padStart(2,'0')+' / 32 s';
    listen.setAttribute('aria-pressed',String(!sound.paused));
  }
  function playClip(){clip.play().catch(()=>{if(clip.error)fallback()});}
  function fallback(){
    clip.hidden=true;hold.hidden=true;source.textContent=selected==='wall'?'Film still':'Journal still';
  }
  clip.onplaying=()=>{hold.textContent='Ⅱ Pause';};
  clip.onpause=()=>{hold.textContent='▶︎ Play';};
  clip.onerror=fallback;
  sound.onplay=sound.onpause=sound.ontimeupdate=sound.onended=audioReadout;
  const cueLine=el('div','cue-line');
  const meta=el('div','meta-line'),kind=el('span','medium'),genre=el('span','genre');
  const note=el('span','guide-note');
  cueLine.append(source,note,hold,prev,counter,next);
  meta.append(kind,genre);dial.append(listen,open);
  const byline=el('div','work-note');
  details.append(meta,full,dial,byline);
  const visual=el('div','monitor-window');visual.append(frame,cueLine);
  screen.append(visual,details,sound);
  for(const key of order){
    const item=previews[key],row=button('',()=>go(key),'station-row');
    row.dataset.station=key;row.setAttribute('aria-label','Tune in to '+programmes[key].title);
    const still=el('img');still.alt='';still.src=asset(item.frames[0].image);
    const snip=el('span','station-still');snip.append(still);
    row.append(el('span','num',numberOf(key)),snip,el('span','station-title',item.name),el('span','signal-tip'));
    row.onfocus=()=>{if(key!==selected)show(key,cue.get(key)??0);};
    row.onpointerenter=()=>{
      if(list.contains(document.activeElement))row.focus({preventScroll:true});
      if(key!==selected)show(key,cue.get(key)??0);
    };
    rows.set(key,row);list.append(row);
  }
  const short=el('div','dial-legend');
  short.append(el('span','','↑ ↓  Channel'),el('span','','← →  Preview'),el('span','','↵  Tune in'));
  line.append(short);
  function show(key,n){
    const item=previews[key],count=item.frames.length;
    if(key!==selected){
      sound.pause();
      if(sound.hasAttribute('src')){sound.removeAttribute('src');sound.load();}
      selected=key;listen.hidden=!item.audio;
      if(item.audio)audioReadout();
    }
    frameNo=(n+count)%count;cue.set(key,frameNo);
    const shot=item.frames[frameNo];
    for(const [k,r] of rows){
      if(k===key)r.setAttribute('aria-current','true');else r.removeAttribute('aria-current');
    }
    kind.textContent='CH.'+numberOf(key);genre.textContent=item.genre;
    full.textContent=programmes[key].title;
    byline.textContent=workNotes[key];
    source.textContent=shot.kind;note.textContent=shot.description;
    counter.textContent=String(frameNo+1).padStart(2,'0')+' / '+String(count).padStart(2,'0');
    frame.setAttribute('aria-label','Go to '+programmes[key].title);
    const incoming=el('img');
    incoming.alt=shot.description;
    const url=asset(shot.image);
    // Keep the previous capture until the replacement image is decoded.
    incoming.onload=()=>{
      if(previews[selected].frames[frameNo]!==shot||!picture.parentNode)return;
      picture.replaceWith(incoming);picture=incoming;scan(incoming);
    };
    if(shot.image===hotelViews[0][3]){
      alteredLobby().ready.then(stage=>{incoming.src=stage?stage.toDataURL('image/jpeg',.97):url;});
    }else incoming.src=url;
    clip.pause();clip.hidden=hold.hidden=!shot.clip;
    if(shot.clip){
      clip.poster=url;clip.src=asset(previewURL(clip,shot.clip));hold.textContent='▶︎ Play';
      if(!reduced)playClip();
    }
    visual.dataset.kind=key;
    if(!reduced&&frame.animate)frame.animate([{opacity:.62},{opacity:1}],{duration:135});
  }
  const onKey=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){move(e.key==='ArrowLeft'?-1:1);return;}
    const idx=(order.indexOf(selected)+(e.key==='ArrowUp'?-1:1)+order.length)%order.length;
    rows.get(order[idx]).focus();
  };
  function yieldPreview(){if(window.channelZero.active)sound.pause();}
  window.addEventListener('between-score-play',yieldPreview);
  const receiver=root.closest('dialog');
  receiver.addEventListener('keydown',onKey);
  root.append(line,screen);
  show(order[0],0);
  return ()=>{
    window.removeEventListener('between-score-play',yieldPreview);
    receiver.removeEventListener('keydown',onKey);
    for(const media of [sound,clip]){
      media.onpause=media.ontimeupdate=media.onerror=null;
      media.pause();media.removeAttribute('src');media.load();
    }
  };
}
// A module is a mount function. Return an optional function to release timers,
// audio, renderer resources and listeners when the viewer closes.
export const modules={arcade,guestroom,cinema,listening,archive,index:directory,player,room:player};
