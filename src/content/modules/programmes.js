import {printFile} from '../../print-assets.js';
import {fourthFloor,alteredLobby} from '../hotel-views.js';
import {recording} from './cane-peaks.js';
import {order,programmes,numberOf,previews} from '../catalog.js';

const ch=s=>'content/channels/'+s, home=s=>'content/home/'+s;
const pad=n=>String(n).padStart(2,'0');
const time=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
function credit(el,label,url){
  const a=el('a','',label+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function selectRow(c,items,show,cls){
  const {el,button}=c, row=el('div',cls);
  const buttons=items.map((label,i)=>button(label,()=>select(i)));
  function select(index){
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    show(index);
  }
  row.append(...buttons);select(0);return row;
}
function slider(el,label){
  const input=el('input');input.type='range';input.min=0;input.max=100;input.value=0;input.step=.01;
  input.setAttribute('aria-label',label);return input;
}
function transport({el,button},m,stereo=false){
  const strip=el('div','transport'),timeline=el('div','timeline'),clock=el('span');
  const play=button('Play',()=>m.paused?m.play().catch(()=>sync()):m.pause(),'run');
  const seek=slider(el,'Seek '+(stereo?'recording':'clip'));
  const duration=()=>Number.isFinite(m.duration)?m.duration:stereo?recording.seconds:0;
  function sync(){
    const t=duration(),pct=t?100*m.currentTime/t:0;
    play.textContent=m.error?'Unavailable':m.paused?'▶ Play':'Ⅱ Pause';
    seek.disabled=!t||!!m.error;
    clock.textContent=time(m.currentTime)+' / '+time(t);
    seek.setAttribute('aria-valuetext',clock.textContent);
    seek.value=pct;timeline.style.setProperty('--pos',pct+'%');
  }
  seek.oninput=()=>{m.currentTime=duration()*seek.value/100;sync();};
  for(const event of ['timeupdate','durationchange','seeking','pause','play','ended','error','emptied'])m.addEventListener(event,sync);
  if(stereo){
    const peaks=el('div','peaks');
    for(const [i,samples] of recording.tracks.entries()){
      const canvas=el('canvas');canvas.width=samples.length*2;canvas.height=150;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#d9edbc';
      samples.forEach((v,j)=>{const h=Math.max(1,74*v);ctx.fillRect(2*j,75-h,1.6,h*2);});
      peaks.append(el('small','',i?'R':'L'),canvas);
    }
    timeline.append(peaks);
    const mute=button('Mute',()=>{m.muted=!m.muted;mute.textContent=m.muted?'Unmute':'Mute';},'mute');
    strip.append(timeline,play,clock,mute);
  }else strip.append(play,timeline,clock);
  timeline.append(seek);sync();return strip;
}
function clipPlayer(c){
  const {el,asset}=c, video=el('video'),box=el('div','footage');
  video.muted=video.defaultMuted=video.playsInline=true;
  video.preload='metadata';video.onclick=()=>box.querySelector('.run').click();
  box.append(video,transport(c,video));
  return {box,stop(){video.pause();},set(src,poster){
    video.pause();video.poster=asset(poster);video.src=asset(src);video.load();
  }};
}
export function guestroom(c){
  const {el,root,asset,content:p}=c;
  const desk=el('section','desk'),monitor=el('section','cctv'),frame=el('div','wipe');
  const label=el('small',''),cue=el('div','notes'),hint=el('div','subline');
  const player=clipPlayer(c);
  const left=el('img'),right=el('img','second'),bar=slider(el,'Reveal the second view');
  bar.step=1;bar.oninput=()=>frame.style.setProperty('--split',bar.value+'%');
  frame.append(left,right,el('i','seam','↔'),bar);
  monitor.append(label,frame,player.box,hint);
  const title=el('h1','','Guestroom Rules');title.prepend(el('strong','','404'));
  const inputs=[
    ['Hallway','The window is still there. Look at the two doors closest to you. What is hanging from them?',p.image,p.alternate],
    ['Reception','Slide across the desk. Who is standing in the clerk’s place?',home('room-desk.jpg'),home('room-anomaly.jpg')],
    ['Hallway tape','From the stairs to the hallway, follow the cursor. Look for the point at which the light changes.',p.video,ch('passage.jpg')],
    ['Guestroom tape','Watch how the room is searched. The television gives you another screen to look into.',ch('set.mp4'),ch('guest.jpg')]
  ];
  const menu=selectRow(c,inputs.map(([name])=>name),i=>{
    const [name,note,a,b]=inputs[i],compare=i<2;
    player.stop();frame.hidden=!compare;player.box.hidden=compare;
    label.textContent='INPUT  '+pad(i+1)+'    /    '+name;
    if(compare){
      left.alt=name+' before the change';right.alt=name+' after the change';
      if(i===0){
        const stage=fourthFloor();
        stage.style.cssText='display:block;width:100%;aspect-ratio:16/9';
        frame.firstElementChild.replaceWith(stage);
      }else{
        frame.firstElementChild.replaceWith(left);
        left.src=asset(a);
      }
      right.style.objectFit='cover';right.style.objectPosition=i===0?'50% 20%':'50% 50%';
      if(i===1){
        const lobby=alteredLobby();
        lobby.className='second';lobby.setAttribute('aria-label',right.alt);
        frame.children[1].replaceWith(lobby);
      }else{
        frame.children[1].replaceWith(right);right.src=asset(b);
      }
      bar.value=52;bar.oninput();
    }else player.set(a,b);
    hint.textContent=compare?'Before   ←   Drag to compare   →   After':'Gameplay recording    /    Silent';
    cue.textContent=note;
  },'inputs');
  [...menu.children].forEach((item,i)=>item.prepend(el('span','',pad(i+1))));
  desk.append(title,menu,cue);root.append(monitor,desk);
  return player.stop;
}
export function cinema(c){
  const {root,el,asset,content:p}=c,player=clipPlayer(c);
  const print=el('div','print'),still=el('img','film-still'),memo=el('div','notes');
  const frames=[['Title','title','Opening title'],['Turn','turn','A change of direction'],['Double','double','Two views share one frame']];
  const strip=selectRow(c,frames.map(f=>f[0]),i=>{
    still.src=asset(home('wall-'+frames[i][1]+'.jpg'));still.alt=frames[i][2];
  },'stills');
  const head=el('section','bill'),foot=el('section','legend');
  foot.append(el('small'));
  const sources=selectRow(c,['Excerpt','On set','Frames'],i=>{
    player.stop();player.box.hidden=i===2;still.hidden=strip.hidden=i!==2;
    if(i===0)player.set(p.video,p.poster);
    if(i===1)player.set(home('wall-journal.mp4'),home('wall-journal.jpg'));
    memo.textContent=[
      'Two people face each other. A line cuts the table in two. Watch what happens to that line when the frame widens.',
      'The same table, seen during production. Compare the distance between the chairs with the space in the finished shot.',
      'Three frames from the film. Follow the centre line from one composition to the next.'
    ][i];
    foot.firstChild.textContent=['Film excerpt   /   Silent','Production tape   /   Silent','Contact sheet   /   03'][i];
  },'reels');
  head.append(el('h1','','The Wall'),sources,credit(el,p.linkText.replace(/\s*↗$/,''),p.link));
  print.append(player.box,still,strip);
  foot.append(memo);root.append(head,print,foot);return player.stop;
}

export function listening(c){
  const {root,el,asset,content:p}=c;
  const side=el('section','field'),main=el('section','soundtrack');
  const tape=el('audio');tape.preload='metadata';tape.src=asset(p.audio);
  const title=el('h1','','The Ear of the ');title.append(el('em','','Blind Cane'));
  const photos=[
    ['Field study',p.image],['Contact',ch('contact.jpg')],['Earth',ch('grass.jpg')],
    ['Path',ch('path.jpg')],['Road',ch('road.jpg')],['Steps',home('cane-stairs.jpg')],['Walk',home('cane-journal.jpg')]
  ];
  const photo=el('img','field-photo'),caption=el('small'),walk=clipPlayer(c);
  const gallery=selectRow(c,photos.map(([label])=>label),i=>{
    const [label,src]=photos[i],moving=i===photos.length-1;
    caption.textContent=pad(i+1)+'   /   '+label+(moving?'   ·   Silent film':'');
    photo.hidden=moving;walk.box.hidden=!moving;walk.stop();
    if(moving)walk.set(home('cane-journal.mp4'),src);
    else {photo.src=asset(src);photo.alt=label+' — cane field study';}
  },'negatives');
  [...gallery.children].forEach((b,i)=>{
    const thumb=el('img');thumb.alt='';thumb.src=asset(photos[i][1]);
    b.title=b.textContent;b.setAttribute('aria-label',b.title);b.replaceChildren(thumb);
  });
  const viewport=el('div','field-view');viewport.append(photo,walk.box);
  side.append(caption,viewport,gallery);
  main.append(title,el('div','notes','Listen for the moment the tip meets the ground. How much of a surface can you recognise from the rhythm of a walk?'),
    el('small','','Full recording   /   Stereo   /   '+recording.rate/1000+' kHz'),tape,transport(c,tape,true));
  root.append(side,main);
  return ()=>{walk.stop();tape.pause();};
}

export function archive(c){
  const {root,el,asset,button,go}=c;
  const side=el('section','author-file'),list=el('section','tapes');
  const identity=el('div','identity'),byline=el('div','byline');
  const cover=el('img'),jacket=button('',()=>c.readProfile(jacket),'jacket');
  cover.alt='';jacket.setAttribute('aria-label','View profile poster');
  const dress=()=>{cover.src=printFile('ink4f.webp')};
  dress();window.addEventListener('between-language',dress);
  jacket.append(cover);
  const education=el('p','education');
  education.append(el('span','','Xiamen University'),el('span','','Digital Media Art · Class of 2027'));
  byline.append(el('small','','Game & Interaction Design'),el('h1','','Shijie Bian'),education);
  identity.append(jacket,byline);
  const contact=el('div','correspondence'),address=el('a','address','menpo577flr@163.com');
  address.href='mailto:'+address.textContent;
  address.setAttribute('aria-label','Write to me');
  let timer;
  const copy=button('Copy email',async()=>{
    clearTimeout(timer);
    try{
      await navigator.clipboard.writeText(address.textContent);
      copy.textContent='Copied';
    }catch{
      const selection=window.getSelection(),range=document.createRange();
      range.selectNodeContents(address);selection.removeAllRanges();selection.addRange(range);
      copy.textContent='Select and copy';
    }
    timer=setTimeout(()=>{copy.textContent='Copy email'},2200);
  },'copy-mail');
  copy.setAttribute('aria-live','polite');
  contact.append(address,copy);
  side.append(identity,el('p','statement','I made two puzzle games in Unity and want to work in systems and gameplay design. I watch where players click first and where they hesitate, then rework the clues and controls.'),contact);
  const details=el('details');
  details.append(el('summary','','Production credits'),
    el('p','','Project recordings, film, sound and stills from the supplied archive. Tower built with Three.js. Codex assisted with code, procedural modelling and text drafts.'),
    el('p','','The clinic is a playable browser adaptation of a Unity puzzle. The five posters combine project materials, original typesetting and four illustrations generated with OpenAI tools.'),
    el('p','','VCR and Tape, Boombox and CRT Television by vinish.dev. Adapted scale, materials and controls. VHS separated from the deck with new reels, shell details and labels.'),
    credit(el,'vinish.dev','https://vinish.dev/free-3d-models/retro-tech'),credit(el,'CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'),
    el('p','','Cassette Player by Oday Abuzaeed, Poly Haven (CC0). Cassette extracted and relabelled.'),
    credit(el,'Cassette Player','https://polyhaven.com/a/cassette_player'),
    el('p','','The monitor buzz in Headphones uses a 2.8-second excerpt from Bee Hive 3 by mmorast, mixed with a synthesised electrical hum.'),
    credit(el,'Bee Hive 3','https://freesound.org/people/mmorast/sounds/192151/'),credit(el,'CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'),
    el('p','','After Checkout (404) and Windows Lit (Tape index) were composed and synthesised for BETWEEN with OpenAI Codex. No sampled music. The printed film strip uses stills from The Wall.'),
    el('p','','The gramophone, turntable, studio headphones, key and CD case use custom geometry and artwork made with Codex. The gramophone follows a supplied reference image.'),
    el('p','','Additional models from Mint and Poly Haven (CC0). Lens adapted from kivvng-3d-web-skills (MIT). Local fonts from Google Fonts.'));
  const roles=el('details','roles');
  roles.append(el('summary','','Project credits'),
    el('p','','I made all four works. I created both games independently.'),
    el('p','','The Wall was performed by others. I made the film, including its direction and editing.'),
    el('p','','For The Ear of the Blind Cane, someone else filmed the third-person shots. I made the rest of the work, including the sound recording and editing.'));
  const notes=el('div','sleeve-notes');
  notes.append(roles,details);
  side.append(notes);
  const heading=el('div','catalogue-heading');
  heading.append(el('h2','','Portfolio'),button('↖  Rewind to home',()=>go('home',false),'rewind'));
  list.append(heading);
  for(const key of order){
    const p=programmes[key],b=button('',()=>go(key,true),'cassette-spine'),image=el('img');
    b.dataset.channel=key;
    image.alt='';image.src=asset(previews[key].frames[0].image);
    const text=el('span','spine-title',key==='room'?'404 Guestroom':p.short);
    text.append(el('small','',p.type));
    const shell=el('span','spine-label');
    shell.append(el('b','',numberOf(key)),image,text,el('i','','▶'));
    b.append(shell);list.append(b);
  }
  const cv=el('div','cv-slot'),file='Shijie-Bian-CV.pdf';
  const view=el('a','cv-view','View CV'),download=el('a','cv-download','Download PDF');
  view.href=download.href=asset(file);
  view.type=download.type='application/pdf';
  view.hreflang=download.hreflang='en';
  view.target='_blank';view.rel='noopener noreferrer';
  download.download=file;
  cv.append(view,download);list.append(cv);
  root.append(side,list);
  return ()=>{clearTimeout(timer);window.removeEventListener('between-language',dress)};
}
