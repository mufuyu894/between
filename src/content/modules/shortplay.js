import {tr} from '../../locale.js';
import {peaks} from './sample-peaks.js';

// A browser listening exercise made for the portfolio, using two gameplay excerpts.
export function shortplay({screen,art,el,button,exit}){
  const css=el('style','',`
.tuned-arcade .ac-screen .sp {
  --lit:#ffe0a5; --leaf:#d6edc5; color:#fff2d4;
  display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);align-content:safe center;
  align-items:center;gap:4.2vw;padding:12vh 6vw 3vh;min-height:100%;
  background:radial-gradient(ellipse at 26% 40%,#5c4e309c,transparent 70%),#191910e6;
  font:600 clamp(13px,1.18vw,21px)/1.42 'Courier New',monospace;
  text-shadow:0 0 6px #e6b05547; 
}
.sp aside,.sp section{min-width:0}
.sp .sp-row{display:flex;align-items:center;justify-content:space-between;gap:.6em;font:inherit;color:var(--lit)}
.sp .sp-crt{overflow:hidden;background:#0c0c09;box-shadow:0 0 0 2px #89734e80,0 0 2em #ffcc731a;border-radius:4% / 7%;margin-bottom:1em}
.sp .sp-crt img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;filter:blur(var(--soft)) saturate(.8) sepia(.14);transition:filter .15s ease-out}
.sp .sp-wave{display:block;width:100%;height:clamp(34px,6.2vh,80px);margin:.8em auto 0}
.sp .sp-row span:first-child{color:var(--leaf)}
.tuned-arcade .arcade .sp h2 {font:bold clamp(32px,3.7vw,8vh)/1.12 Georgia,serif;white-space:normal;text-wrap:balance;text-transform:none;transform:none;letter-spacing:-.035em;margin:.23em 0 .28em;color:#ffefc7}
.tuned-arcade .arcade .sp p {color:#f1e4c8;font:500 clamp(15px,1.3vw,22px)/1.5 Arial,sans-serif}
.sp .sp-dial{margin:1.4em 0 1.2em;border-top:1px solid #d1b97e64;padding-top:.8em}
.sp .sp-dial input{margin:.5em 0;display:block;appearance:none;width:100%;height:42px;cursor:ew-resize;touch-action:pan-y;
 background:repeating-linear-gradient(90deg,#fde3aa90 0 1px,transparent 1px 10%) center/100% 70% no-repeat,
 repeating-linear-gradient(90deg,#e4ce9f73 0 1px,transparent 1px 2%) center/100% 23% no-repeat,
 linear-gradient(90deg,#bfae8494,#f7e4b9) center/100% 1px no-repeat}
.sp .sp-dial input::-webkit-slider-thumb{appearance:none;background:#ffc277;height:39px;width:7px;box-shadow:0 0 12px #ffbb53bc}
.sp .sp-dial input::-moz-range-thumb{background:#ffc277;height:39px;width:7px;box-shadow:0 0 12px #ffbb53bc;border:none;border-radius:0}
.sp .sp-dial input:focus-visible{outline:1px solid var(--leaf)}
.sp .sp-status{color:var(--leaf);min-height:1.55em;display:block}
.sp .sp-keys{display:flex;flex-wrap:wrap;gap:.5em;align-items:center}
.tuned-arcade .arcade .sp button{color:var(--lit);font:inherit;min-height:40px;letter-spacing:0;text-transform:none}
.tuned-arcade .arcade .sp .sp-go {padding:.6em 1em;color:#321e0c;background:#ffda98;text-shadow:none;box-shadow:0 0 1em #f1b94b33}
.tuned-arcade .arcade .sp .sp-stop {padding:.52em;border:1px solid #ffda9870}
.tuned-arcade .arcade .sp .sp-go:hover{background:#fff3c7;color:#241f10}
.tuned-arcade .arcade .sp button:hover{color:white}
.sp button[hidden]{display:none}
@media(max-width:800px),(max-aspect-ratio:1/1){
  .tuned-arcade .ac-screen .sp{grid-template-columns:1fr;gap:2vh;padding:clamp(62px,11vh,102px) 7vw 3vh}
  .sp .sp-crt{width:min(100%,46vh);margin:0 auto .65em}
  .sp .sp-wave{height:28px;margin:.35em auto}
  .sp .sp-dial{margin:.75em 0;padding-top:.48em}
  .tuned-arcade .arcade .sp h2{font-size:clamp(28px,6vw,47px)}
}
@media(prefers-reduced-motion:reduce){.sp .sp-crt img{transition:none}}
`);
  const box=el('section','sp'),image=el('img'),crt=el('div','sp-crt'),left=el('aside'),right=el('section');
  image.alt='';crt.append(image);
  const meta=el('div','sp-row'),location=el('span'),stage=el('span'),wave=el('canvas','sp-wave');
  wave.width=865;wave.height=100;wave.setAttribute('aria-hidden','true');
  meta.append(location,stage);left.append(crt,meta,wave);
  const kicker=el('div','sp-row'),title=el('h2'),guide=el('p'),dial=el('div','sp-dial'),range=el('input');
  const scale=el('div','sp-row'),slow=el('span'),speed=el('b'),fast=el('span'),status=el('span','sp-status');
  status.setAttribute('role','status');scale.append(slow,speed,fast);
  range.type='range';range.min=0;range.max=100;range.step=1;
  dial.append(scale,range,status);
  const keys=el('div','sp-keys'),go=button('',advance,'sp-go'),pause=button('',stop,'sp-stop'),back=button('',exit);
  keys.append(go,pause);kicker.append(el('span'),back);right.append(kicker,title,guide,dial,keys);
  box.append(left,right);screen.append(css,box);screen.scrollTop=0;

  let round=0,target,diff,state='idle',ctx,gain,voice,timer,rev=0;
  const samples=[];
  const files=['take-a.wav','take-b.wav'];
  const rate=()=>2**(diff/76);
  function redraw(){
    const won=state==='locked',complete=won&&round===1;
    location.textContent=round?tr('The campsite','营地'):tr('The clinic','诊所');
    stage.textContent='0'+(round+1)+' / 02';
    kicker.firstChild.textContent=tr('WEB DEMO   /   1P','网页试玩   /   单人');
    title.textContent=complete?tr('Tapes restored','两卷磁带已复原'):won?tr('In tune','调谐成功'):tr('Tape speed','磁带调速');
    guide.textContent=won?tr('The recording is back at its original speed.','录音已经恢复到原来的速度。'):tr('Listen to the original. Move the dial to match its pitch, then hold steady for a second.','先听原声，再拖动滑杆匹配音高。调准后保持一秒。');
    back.textContent=tr('↖ Menu','↖ 菜单');
    range.setAttribute('aria-label',tr('Adjust tape speed','调节带速'));
    slow.textContent=tr('SLOW','慢');fast.textContent=tr('FAST','快');
    speed.textContent=String(range.value).padStart(2,'0');
    const running=state==='tuning'||state==='ref'||state==='loading';
    go.textContent=complete?tr('↻ Play again','↻ 再玩一次'):won?tr('Next tape →','下一卷 →'):state==='ref'?tr('▶ Tune now','▶ 开始调速'):state==='tuning'?tr('↻ Replay original','↻ 重听原声'):state==='loading'?tr('Loading…','读取中…'):tr('▶ Listen','▶ 听原声');
    pause.hidden=!running;pause.textContent=tr('Ⅱ Stop','Ⅱ 停止');
    range.disabled=won;
    const msg=won?tr('● LOCKED','● 已锁定'):state==='error'?tr('Audio unavailable. Try again.','录音无法播放，请重试。'):state==='ref'?tr('♪ Original speed','♪ 正在播放原声'):state!=='tuning'?tr('Headphones recommended','建议戴上耳机'):inRange()?tr('● Steady…','● 保持一秒…'):diff>0?tr('← Too high','← 音调偏高'):tr('Too low →','音调偏低 →');
    if(status.textContent!==msg)status.textContent=msg;
    const near=state==='tuning'?Math.abs(diff):0;
    box.style.setProperty('--soft',Math.min(4,near*.12)+'px');
    const g=wave.getContext('2d');g.clearRect(0,0,865,100);
    const score=won||state==='ref'?1:state==='tuning'?Math.max(.02,1-near/52):0;
    peaks[round].forEach((p,i)=>{
      const h=3+p*.36;
      g.fillStyle=i<173*score?'#d7eab5':'#b79d6f';
      g.fillRect(i*5,50-h/2,3,h);
    });
  }
  function reset(){
    image.src=art(round?'camp.jpg':'source.jpg');
    const choice=18+Math.floor(Math.random()*16);
    target=round?100-choice:choice;
    range.value=50;diff=50-target;state='idle';redraw();
  }
  function cut(){
    rev++;clearTimeout(timer);
    if(voice){voice.onended=null;voice.stop();voice.disconnect();voice=null;}
  }
  function stop(){cut();if(state!=='locked')state='idle';redraw();}
  function inRange(){return Math.abs(diff)<=(round?2:3);}
  function update(){
    diff=Number(range.value)-target;
    if(state!=='tuning'||!voice)return;
    voice.playbackRate.setTargetAtTime(rate(),ctx.currentTime,.025);
    clearTimeout(timer);
    if(inRange())timer=setTimeout(()=>{
      cut();state='locked';redraw();go.focus({preventScroll:true});
    },1000);
    redraw();
  }
  async function listen(ref){
    cut();const id=rev;
    state='loading';redraw();
    try{
      ctx??=new (window.AudioContext||window.webkitAudioContext)();
      const wake=ctx.resume();
      if(!samples[round])samples[round]=fetch(art(files[round])).then(r=>{
        if(!r.ok)throw Error('Unavailable');return r.arrayBuffer();
      }).then(bytes=>ctx.decodeAudioData(bytes));
      const [,pcm]=await Promise.all([wake,samples[round]]);
      if(id!==rev)return;
      voice=ctx.createBufferSource();voice.buffer=pcm;voice.loop=!ref;
      if(!gain){gain=ctx.createGain();gain.gain.value=.7;gain.connect(ctx.destination);}
      voice.connect(gain);state=ref?'ref':'tuning';
      if(!ref)voice.playbackRate.value=2**((Number(range.value)-target)/76);
      if(ref)voice.onended=()=>{if(id===rev){voice.disconnect();voice=null;listen(false);}};
      voice.start();
      if(ref)redraw();else update();
    }catch{
      if(id!==rev)return;
      samples[round]=null;cut();state='error';redraw();
    }
  }
  function advance(){
    if(state==='locked'){round=1-round;reset();listen(true);}
    else if(state!=='loading')listen(state!=='ref');
  }
  range.oninput=()=>{if(state==='tuning')update();else if(state!=='loading')listen(false);};
  function hide(){if(document.hidden&&state!=='locked')stop();}
  window.addEventListener('between-language',redraw);
  document.addEventListener('visibilitychange',hide);
  reset();
  return ()=>{
    window.removeEventListener('between-language',redraw);
    document.removeEventListener('visibilitychange',hide);
    cut();ctx?.close().catch(()=>{});css.remove();box.remove();
  };
}
