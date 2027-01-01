import {tr} from '../../locale.js';
import {stagePlayer,sourceX,clamp} from './clinic-stage.js';
import {optionFrames} from './clinic-art.js';

// Playable web excerpt of the Unity tutorial. The selected object's two
// controls must both stay inside the original tolerances for 0.7 seconds.
const target=[1,1.3],tol=.15,hold=.7;
const labels=[
  ['Rain cloud','下雨的小云'],['Old cloth','旧布条'],['Wet sponge','湿海绵'],
  ['Smoked seasoning','烟熏调味包'],['Crisp bacon','焦边肉干']
];
const initial=()=>({x:-148.97,face:1,stride:0,phase:'walk',listening:false,values:[0,0]});
export function clinic({screen,asset,el,button,recording}){
  const events=new AbortController(),{signal}=events;
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal});
  const url=file=>asset('content/clinic/'+file);
  const game=el('section','clinic'),canvas=el('canvas','cl-world'),meta=el('div','cl-meta');
  const hud=el('div','cl-hud'),overlay=el('div','cl-overlay'),title=el('strong'),tip=el('span');
  const status=el('div','cl-status'),act=button('',action,'cl-action'),mute=button('',toggleMute,'cl-sound');
  const audio=el('audio');audio.src=url('pan.wav');audio.loop=true;audio.preload='auto';
  let s=initial(),stage,raf,last=0,held=0,dest=null,dir=0,wrong=-1,failed=false,blocked=false;
  let bars=[],readings=[],meter,prev='',walkTime=0;
  const near=()=>Math.abs(sourceX-s.x)<=2.5;
  const moving=()=>dir||dest!=null;
  game.dataset.native='';status.setAttribute('aria-live','polite');
  status.append(title,tip);hud.append(status,act);
  game.append(canvas,meta,mute,audio,overlay,hud);screen.append(game);
  function sound(){
    if(document.hidden||!s.listening||audio.muted||signal.aborted){audio.pause();return;}
    audio.volume=clamp(1-Math.abs(sourceX-s.x)/6,.045,.86);
    audio.play().then(()=>{blocked=false;refresh()}).catch(err=>{if(err.name!=='AbortError'){blocked=true;refresh();}});
  }
  function toggleMute(){
    audio.muted=!blocked&&!audio.muted;sound();refresh();
  }
  function stop(){dir=0;dest=null;s.stride=0;}
  function next(phase){
    stop();s.phase=phase;wrong=-1;held=0;refresh();
  }
  function reset(){
    stop();s=initial();audio.pause();audio.currentTime=0;blocked=false;next('walk');
  }
  function action(){
    if(failed){recording();return;}
    if(!stage)return;
    if(s.phase==='won'){reset();return;}
    if(s.phase==='choose'){next('walk');return;}
    if(s.phase==='tune'){next('choose');return;}
    if(!s.listening){s.listening=true;sound();}
    else if(near())return next('choose');
    else dest=sourceX-1.51;
    refresh();
  }
  function select(i){
    if(!i){next('tune');return;}
    wrong=i;refresh();
  }
  function renderChoices(){
    const group=el('div','cl-options');
    group.append(el('strong','',tr('What else could make that sound?','同样的滋滋声，还可能来自哪里？')));
    const list=el('div','cl-items');
    optionFrames.forEach((rect,i)=>{
      const b=button('',()=>select(i),'cl-item'),art=el('canvas');
      art.width=260;art.height=240;
      const [, ,w,h]=rect;
      art.getContext('2d').drawImage(stage.choices,...rect,130-w/2,120-h/2,w,h);
      b.append(el('small','',String(i+1).padStart(2,'0')),art,el('span','',tr(...labels[i])));
      list.append(b);
    });
    group.append(list);overlay.append(group);
  }
  function renderTune(){
    const box=el('div','cl-tune'),bank=el('div','cl-bank');
    box.append(el('strong','',tr('Calibrate','校准声源')));
    bars=[];readings=[];
    for(let i=0;i<2;i++){
      const label=el('label'),rail=el('div','cl-rail'),range=el('input'),out=el('output');
      range.type='range';range.min=0;range.max=4;range.step=.1;range.value=s.values[i];
      const word=i?tr('Rain speed','下雨速度'):tr('Cloud size','云的大小');
      range.setAttribute('aria-label',word);range.setAttribute('aria-orientation','vertical');
      rail.style.setProperty('--aim',100*target[i]/4+'%');
      range.oninput=()=>{s.values[i]=Number(range.value);held=0;updateMeters();};
      bars.push(rail);readings.push(out);
      rail.append(range);label.append(el('span','',word),rail,out);bank.append(label);
    }
    meter=el('div','cl-hold');meter.append(el('i'));
    box.append(bank,meter);overlay.append(box);updateMeters();
  }
  function aligned(i){return Math.abs(s.values[i]-target[i])<=tol;}
  function updateMeters(){
    bars.forEach((bar,i)=>{
      bar.classList.toggle('in-band',aligned(i));
      readings[i].textContent=(aligned(i)?'✓ ':'')+s.values[i].toFixed(1);
    });
  }
  function refresh(force=false){
    if(signal.aborted)return;
    const stamp=[s.phase,!!stage,failed,s.listening,near(),!!moving(),wrong,audio.muted,blocked].join('/');
    if(!force&&prev===stamp)return;
    const redraw=force||game.dataset.phase!==s.phase;prev=stamp;
    game.dataset.phase=s.phase;
    meta.textContent=tr('HEADPHONES   /   CLINIC','耳机   /   诊所');
    mute.hidden=!s.listening;
    mute.textContent=blocked||audio.muted?tr('SOUND OFF','声音关'):tr('SOUND ON','声音开');
    mute.setAttribute('aria-pressed',String(!audio.muted&&!blocked));
    if(redraw){
      overlay.replaceChildren();
      if(s.phase==='choose')renderChoices();
      if(s.phase==='tune')renderTune();
      if(s.phase==='won')overlay.append(button(tr('Game footage  ↗','实机录像  ↗'),recording,'cl-more'));
    }
    function prompt(a,b,c){title.textContent=a;tip.textContent=b;act.textContent=c;}
    act.disabled=!stage&&!failed;
    if(failed)prompt(tr('Could not load the clinic','诊所素材加载失败'),'',tr('Game footage','实机录像'));
    else if(!stage)prompt(tr('Loading clinic…','正在载入诊所…'),'','…');
    else if(s.phase==='choose'){
      overlay.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('wrong',i===wrong));
      prompt(wrong>=0?tr('Listen again','再听一次'):tr('Choose a new source','替换声源'),
        wrong>=0?tr('Think of drops hitting the window.','想一想，什么落在窗上也会发出这样的声音？'):tr('Choose an object above or press 1–5.','点选物品，或按数字键 1–5。'),tr('Back','返回'));
    }else if(s.phase==='tune')prompt(tr('Keep both sliders in tune','让雨云稳定下来'),tr('Move both sliders into the gold bands and hold.','把两根推杆移到金色刻度，停留片刻。'),tr('Reselect','重新选物'));
    else if(s.phase==='won')prompt(tr('The pan is gone.','煎锅变成了雨云。'),tr('Same sound. A different world.','声音没有变，眼前的世界却变了。'),tr('↻ Replay','↻ 再玩一次'));
    else if(!s.listening)prompt(tr('What do you hear?','你听到了什么？'),tr('Put on your headphones to find the sound.','戴上耳机，找出声音从哪里传来。'),tr('Q   Listen','Q   戴上耳机'));
    else if(near())prompt(tr('A sizzling pan','是煎锅的滋滋声'),tr('Could that sound belong to something else?','给这段声音换一个来源。'),tr('E   Interact','E   切换声源'));
    else prompt(tr('Follow the hiss','循声往右走'),tr('Move with A / D or tap the floor.','按 A / D 移动，也可以点地面行走。'),moving()?tr('Walking…','靠近中…'):tr('Walk over  →','靠近声源  →'));
  }
  on(canvas,'click',e=>{
    if(!stage||s.phase!=='walk')return;
    const r=canvas.getBoundingClientRect(),x=stage.worldX((e.clientX-r.left)/r.width);
    if(s.listening&&near()&&Math.abs(x-sourceX)<1.15)return next('choose');
    dest=clamp(x,-149.85,sourceX-1.18);dir=0;
  });
  const keyDir=k=>['KeyA','ArrowLeft'].includes(k)?-1:['KeyD','ArrowRight'].includes(k)?1:0;
  on(document,'keydown',e=>{
    if(!stage||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('.readout'))return;
    const d=keyDir(e.code);
    if(d&&s.phase==='walk'){dir=d;dest=null;}
    else if(e.repeat)return;
    else if(e.code==='KeyQ'&&s.phase==='walk'){s.listening=!s.listening;sound();}
    else if(e.code==='KeyE'&&s.phase==='walk'&&s.listening&&near())next('choose');
    else if(s.phase==='choose'&&/^[1-5]$/.test(e.key))select(Number(e.key)-1);
    else return;
    e.preventDefault();refresh();
  });
  on(document,'keyup',e=>{if(keyDir(e.code)===dir)dir=0;});
  on(window,'blur',stop);
  on(document,'visibilitychange',()=>{last=0;stop();sound();});
  on(window,'between-language',()=>refresh(true));
  function frame(ms){
    if(signal.aborted)return;
    const dt=last?Math.min(.08,(ms-last)/1000):0;last=ms;
    if(moving()&&s.phase==='walk'){
      const dx=dir?dir*dt*2.82:clamp(dest-s.x,-dt*2.82,dt*2.82);
      const x=clamp(s.x+dx,-149.85,sourceX-1.18);
      if(x!==s.x){
        walkTime+=dt;s.face=Math.sign(dx);s.stride=walkTime*16*30/31;s.x=x;
      }else s.stride=0;
      if(dest!=null&&Math.abs(dest-s.x)<.01)stop();
      if(s.listening)audio.volume=clamp(1-Math.abs(sourceX-s.x)/6,.045,.86);
    }else s.stride=0;
    if(s.phase==='tune'){
      held=aligned(0)&&aligned(1)?held+dt:0;
      meter.firstChild.style.transform='scaleX('+Math.min(held/hold,1)+')';
      if(held>=hold)next('won');
    }
    refresh();stage.draw(s,ms/1000);raf=requestAnimationFrame(frame);
  }
  refresh();
  stagePlayer(canvas,url,()=>signal.aborted).then(player=>{
    if(signal.aborted)return;
    stage=player;frame(performance.now());
  }).catch(err=>{if(!signal.aborted){failed=true;refresh();console.error(err);}});
  return ()=>{events.abort();cancelAnimationFrame(raf);audio.pause();stage=null;};
}
