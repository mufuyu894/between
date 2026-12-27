import {shortplay} from './shortplay.js';
import {gameSound} from './game-sound.js';
import {peaks} from './sample-peaks.js';

// This receiver owns only the media that are on its current page. No additional
// loops or document listeners remain when the original camera takes over.
const movieCuts=[
  ['Listen & choose','The clinic','source.mp4','source.jpg','Follow the white ring to the hiss. Choose the rain cloud and watch the frying pan give way to a cloud.'],
  ['Calibrate','The clock','channels/listen.mp4','clock.jpg','An alarm sounds near the anatomy models. Drag three sliders into range until the new source holds steady.'],
  ['Replace a group','The meadow','meadow-run.mp4','meadow-run.jpg','Solve the grass once. As the player walks on, each clump they touch turns into a folded umbrella.'],
  ['Change the scene','The campsite','channels/fire.mp4','camp.jpg','Listen beside the tent, choose a different source for the crackle, then watch what happens to the fire.']
];
const sounds=[
  ['A','take-a.wav','The clinic','source.jpg','03.00'],
  ['B','take-b.wav','The campsite','camp.jpg','03.00']
];
// Leave these empty until the original Praat input recordings are available.
// To enable, use keys relative to public/assets/ (e.g. content/arcade/rain.wav).
const study=[
  ['Rain','rain.jpg',null],['Frying','fry.jpg',null]
];
const subjects=['Overview','Gameplay','Sound Lab','Design Notes'];
const num=i=>String(i+1).padStart(2,'0');
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');

export function arcade({root,asset,el,button,demo}){
  const art=f=>asset(f.startsWith('channels/')?'content/'+f:'content/arcade/'+f);
  const channel=f=>asset('content/channels/'+f);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tabset=el('div','ac-select'),screen=el('div','ac-screen'),sky=el('img','ac-sky');
  sky.alt='';sky.draggable=false;
  const bar=el('div','ac-command'),hint=el('div','ac-hint','◀  SELECT  ▶');
  tabset.setAttribute('role','group');tabset.setAttribute('aria-label','Arcade menu');
  bar.append(tabset,hint);
  root.append(sky,screen,bar);
  const oldTarget=root.tabIndex;root.tabIndex=-1;
  const tabs=subjects.map((name,i)=>{
    const b=button('',()=>show(i),'ac-tab');b.dataset.mode=i;
    b.append(el('span','ac-num',num(i)),el('span','',name));tabset.append(b);return b;
  });
  let at=-1,track=0,note=0,labView=0,cleanup,step,play;
  const $=sel=>screen.querySelector(sel);
  function clear(){
    cleanup?.();cleanup=step=play=null;
    for(const m of screen.querySelectorAll('video,audio')){
      m.pause();m.removeAttribute('src');m.load();
    }
    screen.replaceChildren();
  }
  function show(i,force=false){
    if(at===i&&!force)return;
    delete root.dataset.demo;
    const moveFocus=screen.contains(document.activeElement);
    clear();at=i;root.dataset.mode=i;
    sky.src=art(['meadow.png','forest.png','ice.png','meadow.png'][i]);
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===at)));
    screen.setAttribute('aria-label',subjects[i]);screen.setAttribute('role','region');
    [overview,gameplay,lab,notes][at]();
    screen.scrollTop=0;root.scrollTop=0;if(moveFocus)root.focus({preventScroll:true});
  }
  const lead=(over,title,actions='')=>'<div class="ac-lead"><div><div class="ac-kicker">'+over+'</div><h2>'+title+'</h2></div>'+actions+'</div>';
  // Only static labels from this module are used in HTML templates.
  function choose(host,labels,selected,run){
    const set=labels.map((s,i)=>{
      const b=button(s,()=>run(i),'ac-pick');host.append(b);b.setAttribute('aria-pressed',String(i===selected));return b;
    });
    return i=>set.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  }
  function overview(){
    screen.innerHTML='<div class="ac-cover">'+
     '<div class="ac-hero" aria-hidden="true"><div class="ac-pulse"><i></i><i></i><i></i><b></b></div><img alt="" class="ac-man"><div class="ac-shadow"></div></div>'+
     '<div class="ac-cover-text"><div class="ac-kicker">SOUND PUZZLE &nbsp; / &nbsp; UNITY &nbsp; / &nbsp; 1 PLAYER</div>'+
     '<h1><span>Put on Your</span> <strong>Headphones</strong> <em>and Collapse This World</em></h1>'+
     '<p>Is that rain or a frying pan? Put on your headphones, choose a different source for a sound and tune it until the world changes.</p>'+
     '<button type="button" class="ac-start"><i></i> Try tape speed</button></div></div>';
    $('.ac-man').src=art('player.png');$('.ac-start').onclick=play=playDemo;
  }
  function playDemo(){
    clear();at=-1;root.dataset.mode='demo';root.dataset.demo='1';
    sky.src=art('meadow.png');
    tabs.forEach(t=>t.setAttribute('aria-pressed','false'));
    screen.setAttribute('role','region');screen.setAttribute('aria-label','Tape speed');
    cleanup=shortplay({screen,art,el,button,exit:()=>show(0)});
    root.scrollTop=0;screen.scrollTop=0;
    root.focus({preventScroll:true});
  }
  function gameplay(){
    screen.innerHTML='<div class="ac-sheet">'+lead('IN-GAME RECORDING','Gameplay','<div class="ac-counter"></div>')+
      '<div class="ac-stage"><div class="ac-player"><div class="ac-film"><video playsinline muted preload="metadata" aria-label="Gameplay recording"></video><button type="button" aria-label="Play or pause" class="ac-film-hit"></button></div>'+
      '<div class="ac-transport"><button type="button" class="ac-play">▶ PLAY</button><input aria-label="Seek through recording" type="range" min="0" max="1" step=".02" value="0"><span>0:00</span><button class="ac-mute" type="button">SOUND OFF</button></div></div>'+
      '<div class="ac-clips"><div class="ac-kicker">SCENE SELECT</div><div class="ac-list"></div><p aria-live="polite"></p></div></div></div>';
    const v=$('video'),seek=$('input'),audio=$('.ac-mute'),toggle=$('.ac-play'),caption=$('.ac-clips p'),progress=$('.ac-transport span');
    const soundtrack=gameSound(v,audio,art);
    const list=movieCuts.map(([title,where],i)=>{
      const b=button('',()=>cue(i,true),'ac-track');
      b.append(el('span','',num(i)),el('b','',title),el('i','','▶'));$('.ac-list').append(b);return b;
    });
    let live=true;
    function sync(){
      toggle.textContent=v.paused?'▶ PLAY':'Ⅱ PAUSE';
      $('.ac-film-hit').classList.toggle('paused',v.paused);
      seek.max=v.duration||1;seek.value=v.currentTime;
      seek.style.setProperty('--played',100*(v.currentTime/(v.duration||1))+'%');
      progress.textContent=stamp(v.currentTime)+' / '+stamp(v.duration||0);
    }
    function run(){
      v.play().catch(e=>{if(live&&e.name!=='AbortError')sync()});
    }
    function cue(i,force=false){
      track=i;const [,where,file,poster,copy]=movieCuts[i];
      v.pause();v.poster=art(poster);v.src=art(file);v.muted=true;soundtrack.change(poster.replace('.jpg','.flac'));v.loop=!reduced.matches;
      if(force||!reduced.matches)run();
      list.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===track)));
      $('.ac-counter').textContent=num(i)+' / 04   •   '+where;
      caption.textContent=copy;sync();
    }
    for(const key of ['timeupdate','loadedmetadata','pause','play','ended','volumechange'])v.addEventListener(key,sync);
    v.onerror=()=>{if(live&&v.hasAttribute('src')){
      toggle.textContent='▶ RETRY';caption.textContent='Recording unavailable. Select this scene again to retry.';
    }};
    play=toggle.onclick=$('.ac-film-hit').onclick=()=>v.error?cue(track,true):v.paused?run():v.pause();
    seek.oninput=()=>{if(v.readyState)v.currentTime=Number(seek.value);sync();};
    cleanup=()=>{live=false;soundtrack.close();for(const key of ['timeupdate','loadedmetadata','pause','play','ended','volumechange'])v.removeEventListener(key,sync);};
    step=d=>cue((track+d+4)%4,true);
    cue(track);
  }
  function lab(){
    screen.innerHTML='<div class="ac-sheet">'+lead('LISTENING TEST','Sound Lab','<div class="ac-picks"></div>')+'<div class="ac-bench"></div></div>';
    const swap=i=>{if(labView!==i){labView=i;show(at,true)}};
    choose($('.ac-picks'),['A / B test','Praat study'],labView,swap);
    step=()=>swap(1-labView);
    const bench=$('.ac-bench');
    const error=el('div','ac-error');error.setAttribute('role','status');bench.append(error);
    // Two short, real PCM takes. Reuse a single output and the decoded samples;
    // a slow response to an earlier press must never start a second voice.
    const cache=new Map();
    let cued=-1,clock,voice,began=0,pausedAt=0,length=0,version=0,busy=false,refresh=()=>{};
    const position=()=>voice?Math.min(length,Math.max(0,clock.currentTime-began)):pausedAt;
    function stop(){
      version++;busy=false;
      if(voice){
        pausedAt=position();voice.onended=null;voice.stop();voice.disconnect();voice=null;
      }
    }
    function dispose(){stop();cache.clear();clock?.close().catch(()=>{});}
    async function playSample(i,src){
      const pause=i===cued&&(!!voice||busy);
      stop();error.textContent='';
      if(pause){refresh();return;}
      const call=version;
      if(cued!==i||pausedAt>=length){pausedAt=length=0;cued=i;}
      busy=true;refresh();
      try{
        if(!clock)clock=new (window.AudioContext||window.webkitAudioContext)();
        const wake=clock.resume();
        if(!cache.has(src))cache.set(src,fetch(src).then(r=>{
          if(!r.ok)throw new Error('Take unavailable');
          return r.arrayBuffer();
        }).then(bytes=>clock.decodeAudioData(bytes)));
        const [,pcm]=await Promise.all([wake,cache.get(src)]);
        if(call!==version)return;
        busy=false;length=pcm.duration;
        voice=clock.createBufferSource();voice.buffer=pcm;
        voice.connect(clock.destination);
        began=clock.currentTime-pausedAt;
        voice.onended=()=>{
          if(call!==version)return;
          pausedAt=length;voice.disconnect();voice=null;refresh();
        };
        voice.start(0,pausedAt);refresh();
      }catch(e){
        if(call!==version)return;
        stop();cache.delete(src);error.textContent='Playback unavailable. Select the tape to retry.';refresh();
      }
    }

    if(labView){
      const panel=el('div','ac-praat'),plots=el('div','ac-plots'),text=el('div','ac-prompt');
      const buttons=study.map(([name,image,raw],i)=>{
        const img=el('img');img.src=channel(image);img.alt=name+' spectrogram from Praat';
        const row=el('div','ac-plot');
        const b=button(name,()=>raw&&playSample(i,asset(raw)),'ac-sample');
        b.disabled=!raw;
        row.append(b,img);plots.append(row);return b;
      });
      function status(){buttons.forEach((b,i)=>b.textContent=study[i][0]+(b.disabled?'   /   NO SOURCE AUDIO':((voice||busy)&&cued===i?'   /   Ⅱ PAUSE':'   /   ▶ PLAY')))}
      refresh=status;status();
      text.innerHTML='<div class="ac-kicker">SOURCE STUDY</div><h3>Rain or frying?</h3><p>Both sounds have a dense bed of short impacts. I used Praat to compare the timing of those impacts and the frequencies they fill.</p><p>That resemblance became a puzzle. In the clinic, the sound leads from a pan to a rain cloud.</p>';
      text.append(button('▶  Watch the switch',()=>{track=0;show(1)},'ac-link'));
      panel.append(plots,text);bench.append(panel);
      cleanup=dispose;return;
    }
    const body=el('div','ac-test'),traces=el('div','ac-traces'),prompt=el('div','ac-prompt');
    body.append(traces,prompt);bench.append(body);
    const answer=el('div','ac-answer');answer.setAttribute('aria-live','polite');
    let revealed=false,animation=0;
    const rows=sounds.map(([id,file,place,pic,length],i)=>{
      const row=button('',()=>playSample(i,art(file)),'ac-tape');
      row.setAttribute('aria-label','Play or pause recording '+id);
      const label=el('div','ac-sample'),tag=el('b','','Tape '+id),state=el('span','','▶  PLAY');
      const canvas=el('canvas');canvas.width=1040;canvas.height=156;
      label.append(tag,el('span','ac-time',length+' s'),state);
      const monitor=el('div','ac-meter');monitor.append(canvas);row.append(label,monitor);traces.append(row);
      return {row,tag,canvas,state};
    });
    function draw(){
      cancelAnimationFrame(animation);
      rows.forEach(({canvas,state,row},i)=>{
        const g=canvas.getContext('2d'),data=peaks[i],w=canvas.width,h=canvas.height,base=h/2;
        const active=cued===i,frac=active&&length?position()/length:0;
        const running=active&&!!voice;
        row.setAttribute('aria-pressed',String(running));
        state.textContent=active&&busy?'CUEING…':running?'Ⅱ  PAUSE':active&&frac>=1?'↻  REPLAY':active&&frac>0?'▶  RESUME':'▶  PLAY';
        g.clearRect(0,0,w,h);
        for(let n=0;n<data.length;n++){
          const amp=Math.max(1,base*.97*data[n]/255),x=w*n/data.length;
          g.fillStyle=x<w*frac?'#fff0a7':i?'#ffab99':'#8cfff1';
          g.fillRect(x,base-amp,3.6,2*amp);
        }
        if(active){g.fillStyle='#fff6d1';g.fillRect(Math.round(w*frac),0,2,h)}
      });
      if(voice)animation=requestAnimationFrame(draw);
    }
    refresh=draw;draw();
    const ask=()=>{
      prompt.innerHTML='<div class="ac-kicker">GAME AUDIO &nbsp; / &nbsp; 2 TAKES</div><h3>Which tape is from the campsite?</h3><p>Play both clips. Listen for a steady hiss or a series of crackles, then pick a tape.</p>';
      const picks=el('div','ac-guess');
      for(const [i,[id]] of sounds.entries())picks.append(button('Tape '+id,()=>reveal(i),'ac-link'));
      prompt.append(picks,button('Reveal sources  ▶',()=>reveal(null),'ac-sub'),answer);
    };
    function reveal(i){
      if(revealed)return;
      revealed=true;
      prompt.replaceChildren(el('div','ac-kicker',i===null?'RECORDING LOG':i===1?'CORRECT   /   B':'THE CAMPSITE IS ON B'),answer);
      answer.textContent='A  /  The clinic     +     B  /  The campsite';
      const frames=el('div','ac-source-pair');
      sounds.forEach(([id,file,name,path],j)=>{
        const b=button('',()=>rows[j].row.click(),'ac-frame');
        const image=el('img');image.alt=name;image.src=art(path);
        b.append(image,el('span','','▶ '+id+'  '+name));frames.append(b);
        rows[j].tag.textContent=id+'   /   '+name;
      });
      const again=button('↻  Listen again',()=>{stop();cued=-1;pausedAt=length=0;revealed=false;answer.textContent='';rows.forEach(({tag},j)=>tag.textContent='Tape '+sounds[j][0]);draw();ask()},'ac-link');
      prompt.append(frames,el('p','','These clips include the surrounding game audio. The original rain and frying plots are in Praat study.'),again);
    }
    ask();
    cleanup=()=>{cancelAnimationFrame(animation);dispose();};
  }
  function notes(){
    const titles=['Controls','Group rule','Puzzle kit'];
    screen.innerHTML='<div class="ac-sheet">'+lead('DEVELOPMENT LOG','Design Notes','<div class="ac-picks"></div>')+'<div class="ac-notebook"></div></div>';
    const page=$('.ac-notebook');
    let enlarged;
    const dismiss=()=>{enlarged?.remove();enlarged=null;};
    cleanup=dismiss;
    function shot(img,cap,desc){
      const f=el('figure','ac-doc'),image=el('img');image.src=art(img);image.alt=desc;
      const open=button('',()=>{
        const prev=document.activeElement;
        const exit=()=>{dismiss();prev?.focus({preventScroll:true});};
        enlarged=button('',exit,'ac-full');enlarged.setAttribute('aria-label','Close enlarged image');
        enlarged.append(image.cloneNode(),el('span','',cap+'     /     CLOSE   ×'));
        enlarged.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();exit();}};
        root.append(enlarged);enlarged.focus({preventScroll:true});
      },'ac-zoom');
      open.setAttribute('aria-label','Enlarge '+desc);open.append(image);
      f.append(open,el('figcaption','',cap));return f;
    }
    function write(i){
      dismiss();note=i;highlight(i);
      page.replaceChildren();
      const photos=el('div','ac-pair'),text=el('div','ac-memo');
      if(i===0){
        photos.append(shot('keys.jpg','01    /    E  +  A/D','The single horizontal slider with keyboard instructions'),shot('drag.jpg','02    /    Click & drag','Two independent sliders in the revised game'));
        text.append(el('h3','','From keys to drag'),el('p','','Players tried dragging the bar. The first build used E to switch parameters and A/D to tune one at a time. I put the sliders side by side so both values stay in view while you drag.'));
      }else if(i===1){
        photos.append(shot('grassland.jpg','01    /    First clump','Meadow before the change'),shot('field.jpg','02    /    On contact','Folded umbrellas on the path'));
        const icons=el('div','ac-items');
        for(const name of ['grass','umbrella']){
          if(icons.childElementCount)icons.append(el('span','','➜'));
          const icon=el('img');icon.src=art(name+'.png');icon.alt=name;icons.append(icon);
        }
        text.append(icons,el('p','','One solution unlocks the group. The next clump stays grass until you touch it. Each step reveals another umbrella, without asking you to repeat the same puzzle.'));
      }else{
        const menu=el('div','ac-picks');
        const kits=[
          ['1  Grass','group.png','Grass   /   Target + linker','grassland.jpg','One control','One channel drives the grass puzzle. The visual linker connects that value to the object in the scene.'],
          ['2  Pan','pan-2.png','Pan   /   Calibration','after.jpg','Two controls','The pan uses the same interaction. Two parameters have to agree before the cloud replaces it.'],
          ['3  Clock','link.png','Clock   /   Unity Inspector','clock-3.jpg','Three controls','The clock has three bindings. The first changes the scale of the visual object as the player drags its slider.']
        ];
        function select(j){
          light(j);const [,file,cap,view,h,desc]=kits[j];
          photos.replaceChildren(shot(file,cap,cap),shot(view,h,h));
          text.replaceChildren(menu,el('p','',desc));
        }
        const light=choose(menu,kits.map(k=>k[0]),2,select);select(2);
      }
      page.append(photos,text);
    }
    const highlight=choose($('.ac-picks'),titles,note,write);
    step=d=>write((note+d+3)%3);write(note);
  }
  function keys(e){
    if(at===-1||root.querySelector('.ac-full')||e.target.closest?.('.readout'))return;
    if(e.altKey||e.ctrlKey||e.metaKey||(e.target.tagName==='INPUT'&&!/^[1-4]$/.test(e.key)))return;
    const k=e.key;
    if(k==='ArrowRight'||k==='ArrowLeft'){
      e.preventDefault();show((at+(k==='ArrowRight'?1:3))%4);
    }else if(/^[1-4]$/.test(k)){
      e.preventDefault();show(Number(k)-1);
    }else if(step&&(k==='ArrowUp'||k==='ArrowDown')){
      e.preventDefault();step(k==='ArrowDown'?1:-1);
    }else if(play&&(e.code==='Space'||e.key==='Enter')&&e.target.tagName!=='BUTTON'){e.preventDefault();play();}
  }
  document.addEventListener('keydown',keys);if(demo)playDemo();else show(0);
  return ()=>{document.removeEventListener('keydown',keys);root.tabIndex=oldTarget;delete root.dataset.demo;clear()};
}

