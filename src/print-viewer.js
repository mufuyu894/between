import {asset} from './assets.js';
import {printFile,printLocale} from './print-assets.js';
import {tr,switchButton} from './locale.js';

const titles=[
 ['Headphones','耳机','Playtest notes','试玩记录',
  'An illustrated headphone ad. After watching visitors reach for the slider, I made rain speed and cloud size independently adjustable.',
  '老式耳机广告。展览时，大家都先用鼠标拖滑条。我把共用的滑条改成了可以分别拖动的雨速和云朵大小。'],
 ['404 Guestroom','404 客房','Level notes','关卡手记',
  'The masked receptionist and four lift buttons. On the way back all four buttons read five. Reporting to the first floor becomes impossible.',
  '乌鸦前台与四个电梯键。入住时能选择一到四楼，返程时四个键都显示五，玩家无法按规定去一楼报告。'],
 ['The Wall','墙','Scene notes','场记单',
  'Two actors play four roles. A stand-in asks for an affirmative sentence and changes the pronoun from I to he. The listener hears affection and misses the hesitation.',
  '两位演员出演四个角色。我让替身要求当事人改用肯定句，又把我换成他。对方听到了在意，却没听见犹豫。'],
 ['Blind Cane','盲杖之耳','Field notes','录音单',
  'An illustration inspired by the field recording. The microphone sat near the cane tip. Play the recording to hear a voice between two taps.',
  '人物插画以现场录音为灵感。麦克风在杖尖附近。按播放键可以听到两次敲击间短暂出现的说话声。'],
 ['About me','关于我','Profile','个人介绍',
  'One person playtests a game while another takes notes. Shijie Bian studies digital media art at Xiamen University, graduating in 2027. Interested in systems and gameplay design. Created two Unity puzzle games and led a team of five designing exhibition routes and interactions.',
  '漫画里，一个人在试玩，另一个人在旁边记录。卞仕杰，厦门大学数字媒体艺术，预计二〇二七年毕业。求职方向为系统策划、玩法策划。用 Unity 独立做了两款解谜游戏，也带领五人团队设计展馆参观路线和互动展项。']
];
const num=i=>String(i+1).padStart(2,'0'),limit=(x,l,h)=>Math.max(l,Math.min(h,x)),curve=x=>x*x*(3-2*x);
const art=name=>asset('content/prints/'+name);

export function createPrintViewer({onClose}){
  let viewer;
  return {
    open(i,rect){
      if(!Number.isInteger(i)||!titles[i])return false;
      viewer??=mountViewer(onClose);
      return viewer.open(i,rect);
    },
    close(){viewer?.close()},
    get active(){return viewer?.active??false}
  };
}

function mountViewer(onClose){
 const pop=document.createElement('dialog');
 pop.id='print-viewer';pop.dataset.native='';pop.setAttribute('aria-labelledby','print-sheet-name');
 pop.innerHTML=`<div id="print-shade"></div>
 <div id="print-top"><span id="print-sheet-name"></span><button type="button" id="print-close" autofocus></button></div>
 <div id="print-stage">
   <span role="status" id="print-wait" hidden></span>
   <div id="print-sheet" role="img" aria-describedby="print-explain print-turn-guide">
     <canvas id="print-mesh"></canvas><img hidden id="print-flat" alt="">
   </div>
   <span id="print-explain"></span>
 </div>
 <div id="print-bottom">
   <span id="print-turn-guide"></span>
   <button type="button" id="print-flip"></button>
   <button type="button" id="print-play" hidden></button>
   <button type="button" id="print-upright"></button>
   <button type="button" id="print-move-mode" hidden></button>
   <button type="button" id="print-scale"></button>
 </div>
 <audio preload="none"></audio>`;
 document.body.append(pop);
 const $=key=>pop.querySelector('#print-'+key);
 const language=switchButton();
 $('close').before(language);
 const stage=$('stage'),sheet=$('sheet'),bar=$('bottom'),topbar=$('top'),shade=$('shade');
 const player=pop.querySelector('audio'),play=$('play'),wait=$('wait');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let audioFrame=0,anim=0,spinFrame=0,loadTimer=0;
 let selected=0,source,paper,session=null,loading=false,closing=false,reveal=0,face=0,turn=0,pitch=0;
 let zoom=false,panMode=false,panX=0,panY=0,start=null,didMove=false,zoomScale=1,originX=0,originY=0,originScale=.5;
 const contacts=new Map();

 // Only this print's two 1440 × 1920 plates are held after the load.
 async function plate(i,side){
   const img=new Image();
   img.dataset.key=printLocale()+i+side;
   img.src=printFile('ink'+i+side+'.webp');
   await img.decode();
   return img
 }
 function fit(){
  const pos=source??{left:innerWidth/2,top:innerHeight/2,width:1,height:1},box=stage.getBoundingClientRect();
  originX=pos.left+pos.width*.5-box.left-box.width/2;
  originY=pos.top+pos.height*(selected===0?.36:.49)-box.top-box.height/2;
  originScale=limit(Math.max(pos.width,pos.height)/(sheet.offsetWidth*.92),.18,.84);
  zoomScale=limit(870/sheet.offsetWidth,1.59,2.26);
 }
 function place(){
  const r=curve(limit(reveal/.85,0,1)),k=1-r;
  let m=zoom?zoomScale:originScale+(1-originScale)*r;
  const angle=(1-r)*[-2,81,5,-11,10][selected];
  const arc=Math.sin(Math.sqrt(r)*Math.PI);
  const x=originX*k+panX+arc*[0,46,0,-11,10][selected],y=originY*k+arc*[31,-7,27,-36,19][selected]+panY;
  sheet.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+m+')';
 }
 function draw(){
  if(face!==Math.abs(Math.round(turn)%2)){face=1-face;label()}
  place();paper.draw(reveal,turn,zoom,pitch);
  shade.style.opacity=.72+.28*limit(reveal*1.45,0,1);
  bar.style.opacity=limit((reveal-.44)*2,0,1);
  sheet.style.opacity=limit(reveal*14,0,1)
 }
 function motion(duration,fn,done){
  cancelAnimationFrame(anim);let t0;
  function frame(t){
    if(!t0)t0=t;
    const f=reduced.matches?1:limit((t-t0)/duration,0,1);
    fn(f);draw();
    if(f<1)anim=requestAnimationFrame(frame);else{anim=0;if(done)done()}
  }
  if(reduced.matches)frame(1);else anim=requestAnimationFrame(frame)
 }
 function label(){
   const [en,zh,backEn,backZh,altEn,altZh]=titles[selected];
   const title=tr(en,zh),tab=tr(backEn,backZh),side=face?tab:tr('Poster','海报');
   $('sheet-name').innerHTML='<b>'+num(selected)+'</b>　'+title+'　/　'+side;
   $('explain').textContent=tr(altEn,altZh);
   sheet.setAttribute('aria-label',title+' / '+side);
   $('close').textContent=tr('Close ×','收起　×');
   $('upright').textContent=tr('Reset','摆正');
   $('upright').title=tr('Straighten this side (R)','把这一面摆正 (R)');
   $('flip').textContent=tr('Flip','翻面');
   $('flip').title=tr('Flip (F)','翻面 (F)');
   $('flip').setAttribute('aria-label',face?tr('Show front','翻回正面'):tr('Show '+backEn,'翻看'+backZh));
   wait.textContent=tr('Loading poster…','正在展开海报…');
   updateGuide();
 }
 function updateGuide(){
   const btn=$('move-mode'),guide=$('turn-guide');
   btn.hidden=!zoom;
   btn.textContent=panMode?tr('Rotate','切回旋转'):tr('Pan','平移');
   btn.setAttribute('aria-pressed',String(panMode));
   stage.classList.toggle('panning',panMode);
   $('scale').textContent=zoom?tr('− Zoom out','－ 缩小'):tr('+ Zoom in','＋ 放大');
   $('scale').setAttribute('aria-pressed',String(zoom));
   const touch=matchMedia('(pointer:coarse)').matches;
   guide.textContent=panMode?tr('Drag to pan','拖动平移'):zoom?
     (touch?tr('One finger to rotate · Two to pan','单指旋转 · 双指平移'):tr('Drag to rotate · Scroll to pan','拖动旋转 · 滚轮平移')):
     tr('Drag to rotate','拖动旋转，查看'+(face?'正面':titles[selected][3]));
   guide.title=tr('Drag to rotate. When zoomed in, hold Shift and drag to pan.','按住拖动旋转，放大后可用 Shift 加拖动平移');
 }
 function zoomTo(to){
   zoom=to;panMode=false;panX=panY=0;stage.classList.toggle('zoom',zoom);
   updateGuide();
   fit();
   if(zoom)panY=Math.max(0,(sheet.offsetHeight*zoomScale*.94-stage.offsetHeight)/2+12);
 }
 function open(i,rect){
   if(session)return false;
   // The token separates a late decode from a new visit to the very same print.
   const token=session={};
   selected=i;source=rect;loading=true;closing=false;
   turn=face=pitch=panX=panY=reveal=0;zoom=panMode=false;
   pop.setAttribute('aria-busy','true');
   play.hidden=i!==3;
   if(i===3&&!player.src)player.src=art('walk.mp3');
   label();sound();
   shade.style.opacity='.72';bar.style.opacity=sheet.style.opacity='0';
   pop.showModal();
   $('close').focus({preventScroll:true});
   loadTimer=setTimeout(()=>{if(session===token&&loading)wait.hidden=false},180);
   prepare(token,i);
   return true;
 }
 let revision=0;
 async function prepare(token,i){
   const id=++revision;
   const locale=printLocale();
   try{
     const pair=await Promise.all([plate(i,'f'),plate(i,'b')]);
     if(id!==revision||token!==session||closing)return;
     paper??=makePaper($);
     paper.load(pair,i);
     pop.dataset.edition=locale;
     if(!loading){draw();return}
     clearTimeout(loadTimer);wait.hidden=true;loading=false;
     pop.removeAttribute('aria-busy');
     fit();
     motion(705,f=>{reveal=f});
   }catch(error){
     if(id!==revision||token!==session||closing)return;
     console.warn('Could not open print',i+1,error);
     finish();
   }
 }
 function stopAudio(){
   player.pause();
   if(player.currentTime)player.currentTime=0;
   cancelAnimationFrame(audioFrame);
 }
 function finish(){
   if(!session)return;
   session=null;
   clearTimeout(loadTimer);
   wait.hidden=true;
   cancelAnimationFrame(anim);cancelAnimationFrame(spinFrame);anim=spinFrame=0;
   stopAudio();stopGrab();
   if(pop.open)pop.close();
   loading=closing=false;
   onClose();
 }
 function fold(){
   if(!session||closing)return;
   if(loading||!pop.open)return finish();
   closing=true;stopGrab();cancelAnimationFrame(spinFrame);spinFrame=0;
   stopAudio();
   if(zoom)zoomTo(false);
   const p=reveal,t=turn-2*Math.round(turn/2),x=pitch;
   motion(413,f=>{reveal=p*(1-f);turn=t*(1-curve(f));pitch=x*(1-curve(f))},finish)
 }
 function interrupt(){
  cancelAnimationFrame(anim);anim=0;reveal=1;
  cancelAnimationFrame(spinFrame);spinFrame=0
 }
 function stopGrab(){
  const ids=[...contacts.keys()];
  contacts.clear();start=null;
  for(const id of ids)if(sheet.hasPointerCapture(id))sheet.releasePointerCapture(id)
 }
 function toggleScale(){
  if(loading||closing||!pop.open)return;
  stopGrab();interrupt();zoomTo(!zoom);draw()
 }
 function orient(yaw,tip,duration){
  if(loading||closing||!pop.open)return;
  stopGrab();interrupt();
  const y=turn,x=pitch;
  motion(duration,f=>{
    const k=curve(f);
    turn=y+(yaw-y)*k;pitch=x+(tip-x)*k
  },()=>{turn=yaw%2;pitch=tip})
 }
 function flip(direction=1){
  orient(Math.round(turn)+direction,0,425)
 }
 function straighten(){
  orient(Math.round(turn),0,238)
 }
 function constrain(){
  const maxX=Math.max(0,(sheet.offsetWidth*zoomScale*.96-stage.offsetWidth)*.5+20),maxY=Math.max(0,(sheet.offsetHeight*zoomScale*.96-stage.offsetHeight)*.5+20);
  panX=zoom?limit(panX,-maxX,maxX):0;panY=zoom?limit(panY,-maxY,maxY):0;place()
 }
 // Track the centroid for two-finger panning and rebase when a finger lifts.
 function centerContact(){
  let x=0,y=0;
  contacts.forEach(pt=>{x+=pt.x;y+=pt.y});
  return {x:x/contacts.size,y:y/contacts.size}
 }
 function grab(pan){
  start={...centerContact(),turn,pitch,panX,panY,pan,
    reach:limit(stage.clientWidth*.42,140,350)};
  didMove=false
 }
 sheet.onpointerdown=e=>{
  if(loading||closing||!pop.open||e.button!==0||(!zoom&&contacts.size)||contacts.size>=2)return;
  e.preventDefault();
  sheet.setPointerCapture(e.pointerId);
  contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  grab(zoom&&(e.shiftKey||panMode||contacts.size===2))
 };
 sheet.onpointermove=e=>{
  if(!start||!contacts.has(e.pointerId))return;
  contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const point=centerContact(),dx=point.x-start.x,dy=point.y-start.y;
  if(!didMove){
    if(Math.hypot(dx,dy)<4)return;
    didMove=true;interrupt();
  }
  if(start.pan){
    panX=start.panX+dx;panY=start.panY+dy;constrain()
  }else{
    turn=start.turn+dx/start.reach;
    pitch=limit(start.pitch+dy*2.03/start.reach,-1.35,1.35);
  }
  if(!spinFrame)spinFrame=requestAnimationFrame(()=>{spinFrame=0;draw()})
 };
 function releaseGrab(e){
  if(!contacts.delete(e.pointerId))return;
  if(contacts.size){grab(true);return}
  start=null;
  if(!didMove||closing||loading)return;
  // Keep the held pose, nudging an edge-on sheet just enough to see it.
  const nearest=Math.round(turn),fraction=turn-nearest;
  if(Math.abs(fraction)>.385||Math.abs(pitch)>1.17)
    orient(nearest+limit(fraction,-.385,.385),limit(pitch,-1.17,1.17),196)
 }
 sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=releaseGrab;
 sheet.ondragstart=e=>e.preventDefault();
 stage.addEventListener('wheel',e=>{
  if(!zoom||loading||closing||e.ctrlKey)return;
  e.preventDefault();
  const factor=e.deltaMode===1?16:e.deltaMode===2?stage.offsetHeight:1;
  panY-=e.deltaY*factor;panX-=e.deltaX*factor;constrain()
 },{passive:false});
 stage.onclick=e=>{if(e.target===stage)fold()};
 $('flip').onclick=()=>flip();$('upright').onclick=straighten;
 $('move-mode').onclick=()=>{if(loading||closing)return;stopGrab();panMode=!panMode;updateGuide()};
 $('scale').onclick=toggleScale;$('close').onclick=fold;
 pop.oncancel=e=>{e.preventDefault();fold()};
 pop.addEventListener('close',()=>{if(!pop.open)finish()});
 pop.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.altKey||e.ctrlKey||e.metaKey||!session)return;
   if(e.key==='Escape'){e.preventDefault();fold();return}
   if(loading||closing)return;
   const k=e.key.toLowerCase();
   if(['+','=','-','f','r'].includes(k)){
     e.preventDefault();if(e.repeat)return;
     if(k==='r')straighten();else if(k==='f')flip();else if((k!=='-')!==zoom)toggleScale();
   }
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
     e.preventDefault();
     const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
     const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
     if(zoom&&(panMode||e.shiftKey||dy)){panX-=dx*70;panY-=dy*70;constrain()}
     else if(dx&&!e.shiftKey){if(!e.repeat)flip(dx)}
     else orient(turn+dx*.08,limit(pitch+dy*.16,-1.16,1.16),130)
   }
 });
 // Keep viewer gestures separate from tower navigation and its sound unlocker.
 for(const name of ['wheel','click','pointerdown','pointermove','pointerup','touchstart','touchmove','touchend']){
   pop.addEventListener(name,event=>event.stopPropagation(),{passive:true});
 }
 play.onclick=()=>{
   if(closing||loading)return;
   if(!player.paused)player.pause();
   else {
     const token=session;
     player.play().catch(()=>{if(session===token&&!closing)play.textContent=tr('Retry audio','重试原声')})
   }
 };
 function sound(){
   cancelAnimationFrame(audioFrame);
   if(!session||selected!==3)return;
   play.textContent=player.paused?tr('▶ Listen','▶ 听原声'):tr('Ⅱ Pause','Ⅱ 暂停');
   play.style.setProperty('--head',player.ended?0:player.currentTime/(player.duration||4));
   if(!player.paused)audioFrame=requestAnimationFrame(sound)
 }
 player.onplay=player.onpause=player.onended=player.onseeked=sound;
 window.addEventListener('between-language',()=>{
   if(!session||closing)return;
   label();sound();prepare(session,selected);
 });
 window.addEventListener('resize',()=>{
   if(session&&!loading&&!closing){fit();constrain();draw()}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)player.pause()});
 return {open,close:fold,get active(){return !!session}};
}

// A two-sided piece of paper. UV lengths are fixed; rotate the outer thirds
// about their own hinges before rotating the whole sheet about its spine.
function makePaper($){
 const cv=$('mesh'),alt=$('flat');
 let current,gl=cv.getContext('webgl',{alpha:true,depth:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});
 function fallback(){
   cv.hidden=true;alt.hidden=false;alt.style.filter="sepia(.09) saturate(.89) brightness(.96)";
   return {
    load(pair){current=pair},
    draw(p,t,zoom,pitch=0){
      const nearest=Math.round(t),side=Math.abs(nearest%2);
      if(alt.getAttribute('data-src')!==current[side].dataset.key){
       alt.src=current[side].src;alt.setAttribute('data-src',current[side].dataset.key)
      }
      alt.style.transform='perspective(1600px) rotateZ(-1deg) rotateX('+((1-p)*78-pitch*180/Math.PI)+'deg) rotateY('+((t-nearest)*180)+'deg) scaleY('+(.38+.62*p)+')'
    }
   }
 }
 if(!gl||!gl.getExtension('OES_standard_derivatives'))return fallback();
 const vertex=`
 attribute vec2 uv;
 uniform float open, turn, twist, pitch;
 varying vec2 v;
 varying vec3 world;
 float sq(float x){return x*x;}
 float hill(float x){return exp(-x*x);}
 void main(){
   v=uv;
   float u=uv.x, t=uv.y, a=u-.5, b=t-.5;
   float x=a, y=b*1.3333333, z=0.;
   // The concertina fold is visible even after the sheet has settled.
   float t1=.3333333, t2=.6666667;
   float fold1=2.835*(1.-smoothstep(.15,.87,open))+.072;
   float fold2=2.861*(1.-smoothstep(.24,.97,open))+.087;
   float dt=min(0.,(t-t1)*1.333333),db=max(0.,(t-t2)*1.333333);
   y+=dt*(cos(fold1)-1.)+db*(cos(fold2)-1.);
   z+=dt*sin(fold1)+db*sin(fold2);
   float k=smoothstep(.02,.72,open);
   float bend=(1.-k)*.145+.038;
   z+=bend*(.5-abs(a))+.009*sin(u*11.+t*2.5+twist)+.006*cos(t*14.+u*3.);
   z+=.006*hill(a*47.)-.007*hill((t-t1)*41.)+.005*hill((t-t2)*49.);
   float edge=pow(abs(a)*2.,9.)+.75*pow(abs(b)*2.,9.);
   z+=edge*(.011*sin(u*21.+t*17.)+.006*sin(u*46.-t*10.+twist));
   z+=edge*.0027*sin(u*89.+t*72.);
   // Worn free corners roll back independently. The contour also moves in projection.
   float q=max(.0,.166-(1.-u)-(1.-t)*.98);
   float r=max(.0,.116-u-t);
   z+=3.1*q*q-3.7*r*r;
   y-=.95*q*q-.95*r*r; x-=.91*q*q-1.46*r*r;
   y+=pow(abs(b)*2.,6.)*(.0048*sin(u*14.+twist)+.0018*sin(u*48.)+.0012*cos(u*158.));
   x+=pow(abs(a)*2.,6.)*(.0046*cos(t*18.+twist)+.002*sin(t*62.)+.0009*sin(t*179.));
   float f=sin(turn*3.14159265);
   z-=.050*f*cos(a*4.9);
   float tilt=.054*sin(twist)-3.14159265*turn;
   float xx=x*cos(tilt)-z*sin(tilt), zz=x*sin(tilt)+z*cos(tilt);
   float ang=(1.-smoothstep(.0,.47,open))*1.335+.021*cos(twist)-pitch;
   float yy=y*cos(ang)-zz*sin(ang); zz=y*sin(ang)+zz*cos(ang);
   float rot=-.026+.009*cos(twist)+.041*f-.055*(1.-open);
   world=vec3(xx*cos(rot)-yy*sin(rot),xx*sin(rot)+yy*cos(rot),zz);
   // Allow the near corners to swing out toward the camera without
   // cropping the textured rim against the canvas or near clip plane.
   float h=abs(sin(pitch)), vturn=abs(f);
   float fit=1.+.105*vturn+.134*h+.20*h*vturn;
   float w=fit-zz*.26;
   gl_Position=vec4(1.86*world.x,-1.395*world.y,-.73*zz,w);
 }`;
 const frag=`
 #extension GL_OES_standard_derivatives : enable
 precision highp float;
 uniform sampler2D face, back;
 varying vec3 world;
 varying vec2 v;
 void main(){
  vec3 n=normalize(cross(dFdy(world),dFdx(world)));
  if(n.z<0.)n=-n;
  vec3 ink=gl_FrontFacing?texture2D(face,v).rgb:texture2D(back,vec2(1.-v.x,v.y)).rgb;
  float light=dot(normalize(vec3(-.47,-.57,1.)),n);
  float side=min(min(v.x,1.-v.x),min(v.y,1.-v.y)*1.33);
  ink=mix(vec3(.93,.78,.57),ink,smoothstep(0.,.0021,side));
  float shade=.594+.51*light-.038*world.y;
  // A thinner warm cast remains on the table. Type stays sharp on both faces.
  float luma=dot(ink,vec3(.30,.59,.11));
  ink=mix(vec3(luma),ink,.88)*vec3(.97,.955,.93)+vec3(.012,.010,.008);
  gl_FragColor=vec4(ink*shade+.012*max(light,0.),1.);
 }`;
 function shader(kind,src){
  const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
 }
 const pg=gl.createProgram();
 try{
 gl.attachShader(pg,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,frag));
 gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));
 }catch(err){console.warn('Canvas fallback',err);return fallback()}
 gl.useProgram(pg);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 const X=128,Y=156,grid=[],tri=[];
 for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){
   grid.push(i/X,j/Y);
   const l=j*(X+1)+i,r=l+X+1;if(i<X&&j<Y)tri.push(l,r,l+1,l+1,r,r+1)
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(grid),gl.STATIC_DRAW);
 const uv=gl.getAttribLocation(pg,'uv');gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri),gl.STATIC_DRAW);
 function loc(id){return gl.getUniformLocation(pg,id)}
 const hinge=loc('open'),angle=loc('turn'),tw=loc('twist'),tip=loc('pitch');
 const textures=['face','back'].map((name,index)=>{
   const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.uniform1i(loc(name),index);return texture;
 });
 return {
 load(pair,i){
   if(current===pair)return;current=pair;
   pair.forEach((image,j)=>{
     gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,textures[j]);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   });
   gl.uniform1f(tw,1.233+i*1.56);
 },
 draw(p,t,zoom,pitch=0){
   // Oversample to retain fine paper grain without moiré in the halftones.
   const h=Math.min(2160,4*Math.ceil(cv.clientHeight*(zoom?2.8:Math.max(1.75,devicePixelRatio))/4));
   if(cv.height!==h){cv.width=h*.75;cv.height=h;gl.viewport(0,0,cv.width,cv.height)}
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform1f(hinge,p);gl.uniform1f(angle,t%2);gl.uniform1f(tip,pitch);gl.drawElements(gl.TRIANGLES,tri.length,gl.UNSIGNED_SHORT,0)
 }};
}
