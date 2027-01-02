import {hotelViews,fourthFloor,alteredLobby} from './hotel-views.js';
import {recording} from './modules/cane-peaks.js';
import * as T from 'three';
import {order,programmes,numberOf,previewURL,journalLoop,filmPrint} from './catalog.js';
import {asset} from '../assets.js';
import {tr} from '../locale.js';

const shortNames={phones:'耳机',room:'404 客房',wall:'墙',cane:'盲杖之耳',about:'个人档案'};
const idents={'B   /   CAMP':'B   /   营地','ROOM TV':'客房电视','TAKE   03':'镜次   03',JOURNAL:'拍摄日志',CONTACT:'触地',FIELD:'现场'};

// Test cards in the tube's own UV space. No DOM layer over the installation.
const W=768,H=576;
const hotelSafe=.948;
// Invert the same curved CRT used for the comparison line. H5 coordinates
// have their origin at bottom left, independent of the monitor's pixel ratio.
export function hotelPoint(uv){
  const x=uv.x-.5,y=uv.y-.5;
  const k=(1+.17*(x*x+y*y))/hotelSafe;
  const u=.5+x*k,v=.5+y*k;
  if(u<0||u>1||v<0||v>1)return null;
  return [1920*u,1080*v];
}
// Pointer coordinates are in the glass mesh's UV space, after the lens ray.
// Match the CRT shader's barrel bend and the painted baselines below.
const firstRow=172,rowStep=97;
export function directoryRow(uv){
  if(uv.x<.022||uv.x>.978||uv.y<.03||uv.y>.97)return -1;
  const x=uv.x-.5,y=uv.y-.5;
  const pageY=H*(.5-y*(1+.17*(x*x+y*y)));
  const row=Math.floor((pageY-firstRow)/rowStep+.5);
  return row>=0&&row<order.length?row:-1;
}
function slate(g,c,t,selected=-1,activeTitle=false){
  const a=c.display, id=a.art, p=programmes[c.project];
  const ink=p?.accent||'#f7cf99',paper='#f5e6c9';
  const text=(s,x,y,n,col=paper,font='bold monospace',max=648)=>{
    if(/[一-龥]/.test(s)){
      g.font=font==='italic serif'
        ?'600 '+n+'px "Songti SC","Noto Serif CJK SC",serif'
        :'700 '+n+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    }else g.font=font.replace(' ', ' '+n+'px ');
    g.fillStyle=col;
    if(c.model==='hotel81'){
      // The artwork canvas is 4:3, the new tube is 16:9.
      g.save();g.translate(x,y);g.scale(.75,1);
      g.fillText(s,0,0,max/.75);g.restore();
    }else g.fillText(s,x,y,max);
  };
  const line=(x,y,X,Y,col=ink,size=2)=>{
    g.strokeStyle=col;g.lineWidth=size;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  };
  const title=(a.title??c.title??'').toUpperCase();
  const top=(label)=>{
    text('CH '+(a.number??c.number),60,84,28,ink);
    if(!activeTitle)text(label,411,84,24,ink,'bold monospace',286);
    line(60,105,706,105,ink,1.4);
  };
  const gradient=g.createRadialGradient(475,239,5,426,280,478);
  gradient.addColorStop(0,({room:'#553458',camera:'#4e364c',phones:'#49221d',cane:'#203b36',scope:'#1c3631'})[id]||'#402d26');
  gradient.addColorStop(1,'#0d0b13');g.fillStyle=gradient;g.fillRect(0,0,W,H);
  function circles(x,y,r,color,count,phase){
    g.lineWidth=2.9;g.strokeStyle=color;
    for(let i=0;i<count;i++){
      g.beginPath();g.ellipse(x,y,r*(1-i*.038),r*.51,i*.104+phase,0,Math.PI*2);g.stroke();
    }
  }
  function waveform(y,h,stroke,n){
    g.strokeStyle=stroke;g.lineWidth=2.6;
    for(let j=0;j<n;j++){
      g.beginPath();
      for(let x=0;x<=W;x+=3){
        const k=x/W,phase=k*23.6+t*1.82;
        const body=.5-.5*Math.cos(k*8.4-t*.72);
        const trace=Math.sin(phase+.58*Math.sin(phase*.48))+.24*Math.sin(phase*1.86-t*.47);
        const spacing=5.2+body*(2.2+1.1*Math.cos(phase));
        const offset=(j-(n-1)*.5)*spacing;
        g.lineTo(x,y+(n-1)*2.45+offset+h*(.18+.44*body)*trace);
      }
      g.stroke();
    }
  }
  switch(id){
    case 'directory':
      top(tr('PROJECTS  /  04','作品  /  04'));
      order.forEach((key,i)=>{
        const y=firstRow+i*rowStep,on=i===selected;
        if(on){
          const glow=g.createLinearGradient(43,0,720,0);
          glow.addColorStop(0,'#ffa56418');glow.addColorStop(.18,'#ffb87a38');glow.addColorStop(1,'#ff914918');
          g.fillStyle=glow;g.fillRect(43,y-43,677,86);
          g.shadowBlur=10;g.shadowColor='#ffbd6a';
          g.fillStyle='#fff2bf';g.beginPath();
          g.moveTo(644,y-22);g.lineTo(685,y);g.lineTo(644,y+22);g.fill();
        }
        text(numberOf(key),66,y+12,34,on?'#fff0d1':ink);
        text(tr(programmes[key].short.toUpperCase(),shortNames[key]),144,y+20,61,on?'#fff7d7':paper,'bold monospace',478);
        g.shadowBlur=0;
      });break;
    case 'phones':{
      waveform(201,95,'#cd5734',14);top(tr('SOUND GAME','声音游戏'));
      if(tr('en','zh')==='zh'){
        text('戴上',60,298,45);
        text('耳机',56,409,105);
        text('让这个世界崩塌',63,486,45,ink);
        break;
      }
      if(title.includes(' HEADPHONES'))text(title.split(' HEADPHONES')[0],60,328,46);
      text(title.includes(' HEADPHONES')?'HEADPHONES':title,53,423,106,paper,'900 sans-serif',651);
      text(title.split('HEADPHONES ')[1]||'',63,487,38,ink);break;}
    case 'room':case 'camera':{
      for(let j=0;j<20;j++){
        const q=Math.pow(.844,(j+t*.75)%20);
        g.strokeStyle='#a278a5';g.lineWidth=2;
        g.strokeRect(569-330*q,265-238*q,513*q,506*q);
      }
      g.fillStyle='#170f21a6';g.fillRect(0,0,465,576);
      top(tr('MONITOR / 04','监视器 / 04'));
      text(id==='camera'?'A/B':title.split(' ')[0],51,368,c.model==='hotel81'?218:196,'#f6dff3','900 monospace',385);
      text(id==='camera'?tr('VIDEO INPUT','视频输入'):tr(title.slice(title.indexOf(' ')+1),'客房守则'),60,459,c.model==='hotel81'?59:54,'#ebd3e7');
      break;}
    case 'wall':{
      g.clearRect(0,0,W,H);
      const band=g.createLinearGradient(0,198,0,576);band.addColorStop(0,'#07081100');band.addColorStop(.59,'#100e12ed');
      g.fillStyle=band;g.fillRect(0,198,W,378);
      text(tr(title,'墙'),55,444,115,paper,'italic serif');
      text(tr('FILM  '+c.number+'   /   EXCERPT','影片  '+c.number+'   /   片段'),63,497,28,ink);break;}
    case 'receiver':case 'scope':case 'cane':{
      top(tr('FIELD AUDIO','现场录音'));
      waveform(233,108,'#82c6a0',5);
      if(id==='cane'){
        if(tr('en','zh')==='zh'){text('盲杖之耳',53,477,106);break;}
        if(title.includes('BLIND CANE'))text(title.split('BLIND CANE')[0],57,385,55,ink);
        text(title.includes('BLIND CANE')?'BLIND CANE':title,53,477,106,paper,'900 sans-serif');
      }else text(id==='scope'?tr(title,'磁带记录'):tr('LISTEN   ▶','收听   ▶'),64,427,81,ink);break;}
    case 'about':
      circles(575,277,189,'#b66c47',15,.2+t*.048);
      top(tr('DESIGNER','游戏与交互设计'));
      text(tr('SHIJIE BIAN','卞仕杰   /   SHIJIE BIAN'),59,191,38,ink,'bold monospace',459);
      text(tr('Profile','个人档案'),53,337,118,paper,'italic serif',517);
      line(62,406,680,406,ink,1.5);
      text(tr('PORTFOLIO   /   CONTACT','作品集   /   联系方式'),64,476,42,paper,'bold monospace',585);break;
    case 'end':
      circles(384,270,209,'#bd7d47',12,t*.22);text(tr('END OF TAPE','磁带播完'),tr('en','zh')==='zh'?226:100,459,79);text(tr('◀◀   REWIND','◀◀   倒带'),258,518,30,ink);break;
    default:{
      circles(424,205,184,'#ad845a',14,.5+t*.13);
      text('FILE  /  '+(c.target||'').toUpperCase(),66,86,31,ink);
      text(title,62,431,103,paper,'bold monospace');line(65,460,693,460);text(tr('OPEN   ↗','打开   ↗'),65,511,30,ink);
    }
  }
}

function drawSource(g,source,aspect,fit,face,aperture){
  const w=source.videoWidth||source.naturalWidth||source.width,h=source.videoHeight||source.naturalHeight||source.height;
  // A progressive image can have dimensions before its first pixels are
  // decoded. Keep retrying until drawing a still is safe.
  if(source.complete===false||!w||!h||('readyState' in source&&source.readyState<2))return false;
  if(aperture){
    const [x,y,fraction]=aperture;
    const hCut=h*fraction,wCut=hCut*face;
    g.drawImage(source,w*x-wCut/2,h*y-hCut/2,wCut,hCut,0,0,W,H);
    return true;
  }
  const r=(aspect||w/h)/face;
  const byWidth=fit==='cover'?r<1:r>=1;
  const x=byWidth?W:W*r,y=byWidth?H/r:H;
  g.fillStyle='#0c0a10';g.fillRect(0,0,W,H);
  g.drawImage(source,(W-x)/2,(H-y)/2,x,y);
  return true;
}
export function createPlates(devices,signals,reduced){
  const items=[],videos=new Map(),images=new Map();
  function media(kind,src){
    if(!src)return;
    if(kind==='video'){
      if(src==='field-test.mp4')return signals.video;
      if(!videos.has(src)){
        const el=document.createElement('video');
        el.loop=true;el.playsInline=true;el.muted=true;el.defaultMuted=true;
        el.preload='none';
        // Like the original field-test receiver, keep a live video surface in WebKit.
        if(src.startsWith('content/')){
          journalLoop(el);el.setAttribute('aria-hidden','true');el.tabIndex=-1;
          el.style.cssText='position:fixed;width:1px;height:1px;left:0;top:0;opacity:.001;pointer-events:none';
          document.body.append(el);
        }
        // Defer assigning the URL until this station is actually visited.
        el.dataset.clip=src;
        videos.set(src,el);
      }
      return videos.get(src);
    }
    if(src===hotelViews[0][3])return alteredLobby();
    if(src===hotelViews[1][2])return fourthFloor();
    if(!images.has(src)){const i=new Image();i.src=asset(src);images.set(src,i);}
    return images.get(src);
  }
  function cueVideo(el){
    if(el.hasAttribute('src'))return;
    const path=el.dataset.clip;
    const url=path.endsWith('-journal.mp4')&&!el.canPlayType('video/mp4')?previewURL(el,path):path;
    el.src=asset(url);
  }
  for(const device of devices.values()){
    const c=device.config, a=c.display;
    if(!device.screen||!a)continue;
    const screen=device.screen,u=screen.panel.material.uniforms;
    const native=a.kind==='plate'&&a.art==='home'&&!a.draw;
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
    const data=programmes[c.project];
    const src=a.src??(a.kind==='video'?data?.video:a.kind==='image'?data?.image:null);
    const source=a.kind==='video'?media(a.kind,src):null;
    if(source===signals.video)screen.panel.material.userData.needsField=true;
    items.push({device,c,a,u,native,screen,tex,src,source,ctx:canvas.getContext('2d'),last:-100,drawn:false});
  }
  // Repaint visible and idle title cards on the next tick. Keep media cursors,
  // programme selection, A/B comparison and the current camera intact.
  window.addEventListener('between-language',()=>{
    for(const it of items){
      if(it.native)continue;
      it.last=-100;it.drawn=false;it.row=undefined;it.blend=undefined;
    }
  });
  // Decode THE WALL once, then address the same image in each tube's local UVs.
  // World-space projection no longer fits the offset, tilted lower receivers.
  const film=programmes.wall,projection=document.createElement('canvas');
  projection.width=854;projection.height=480;
  const print=projection.getContext('2d',{alpha:false});
  print.fillStyle='#100e11';print.fillRect(0,0,projection.width,projection.height);
  const master=new T.CanvasTexture(projection);
  master.colorSpace=T.SRGBColorSpace;master.generateMipmaps=false;master.minFilter=T.LinearFilter;
  const receivers=Object.keys(filmPrint.windows).map(id=>devices.get(id)).filter(d=>d?.screen);
  function frameTubes(phase){
    const w=projection.width,h=projection.height;
    // Exclude the second shot's own black matte, allowing for RGB separation.
    const top=phase?124:0,bottom=phase?336:h,inset=2;
    for(const d of receivers){
      const {panel,width,height}=d.screen;
      const [cx,cy,span]=filmPrint.windows[d.id][phase];
      const aspect=width/height;
      const sw=Math.min(span,w-2*inset,(bottom-top-2*inset)*aspect),sh=sw/aspect;
      const x=T.MathUtils.clamp(cx,inset+sw/2,w-inset-sw/2);
      const y=T.MathUtils.clamp(cy,top+inset+sh/2,bottom-inset-sh/2);
      panel.material.uniforms.filmWindow.value.set(x/w,1-y/h,sw/w,sh/h);
    }
  }
  let lastFrame=-1,lastPhase=0,hadVideo=false;
  frameTubes(0);
  function project(active,rate){
    let showing=false;
    for(const d of receivers){
      const m=d.screen.panel.material;
      if(d.filmGate&&m.visible){
        m.uniforms.master.value=master;
        m.uniforms.power.value*=d.id===film.main ? .88 : .57;
        showing=true;
      }
    }
    if(!showing)return;
    const movie=media('video',film.video);
    if(rate>0){
      const speed=Math.max(.25,rate*(reduced?.5:1));
      if(movie.playbackRate!==speed)movie.playbackRate=speed;
      active.add(movie);
    }
    const ready=movie.readyState>=2&&movie.videoWidth>0&&!movie.error;
    const source=ready?movie:media('image',film.poster);
    if(!ready&&(!source.naturalWidth||lastFrame>=0))return;
    const head=ready?movie.currentTime:0,phase=Number(head>=filmPrint.cut);
    if(phase===lastPhase&&ready===hadVideo&&Math.abs(head-lastFrame)<.029)return;
    if(phase!==lastPhase){frameTubes(phase);lastPhase=phase;}
    print.drawImage(source,0,0,projection.width,projection.height);
    master.needsUpdate=true;lastFrame=head;hadVideo=ready;
  }
  // A close view borrows the receiver and its decoder; it never seeks on entry.
  let watching=null,selection=-1,fieldSound;
  function studio(g,it,live){
    const {device,screen}=it,id=device.id;
    const show=img=>drawSource(g,img,null,'contain',screen.width/screen.height);
    if(id==='large-404'){
      const [,,before,after]=hotelViews[live.index];
      const a=media('image',before),b=media('image',after);
      if(!a.width||!b.width||a.complete===false||b.complete===false)return false;
      // The same inset on both inputs protects the extreme corners
      // behind the curved mask without changing the comparison line UV.
      const safe=device.config.model==='hotel81'?hotelSafe:1;
      const field=img=>{
        g.save();g.translate(W*(1-safe)/2,H*(1-safe)/2);g.scale(safe,safe);
        // The new plates are 3:2. Only trim their upper and lower margins
        // so the 16:9 split keeps the same aperture on both sides.
        if(live.index===0){
          // Keep the two clerks and the countertop aligned as the split travels.
          if(img===a)g.drawImage(img,-.05*W,-.025*H,1.05*W,1.05*H);
          else g.drawImage(img,0,-.13*H,1.072*W,1.271*H);
        }else if(img===b&&live.index===1){
          const h=img.width*9/16;
          g.drawImage(img,0,Math.max(0,(img.height-h)*.2),img.width,h,0,0,W,H);
        }else if(img===b&&safe<1)drawSource(g,img,null,'cover',screen.width/screen.height);
        else show(img);
        g.restore();
      };
      g.fillStyle='#100f10';g.fillRect(0,0,W,H);field(a);
      const x=W*live.split;
      g.save();g.beginPath();g.rect(x,0,W-x,H);g.clip();field(b);g.restore();
      g.fillStyle='#fff0b4';g.fillRect(x-1,52,3,H-104);
      g.font='bold 38px monospace';g.fillText('◀  ▶',x-46,H/2+12);return true;
    }
    if(id==='air-carrier'){
      const m=live.video,t=m.currentTime||0,progress=t/(m.duration||recording.seconds);
      g.fillStyle='#0d211c';g.fillRect(0,0,W,H);
      g.fillStyle='#d6edbb';g.font='bold 32px monospace';g.fillText(tr('FIELD AUDIO   /   STEREO','现场录音   /   立体声'),64,106);
      g.font='bold 60px monospace';g.fillText(tr('BLIND CANE','盲杖之耳'),60,187);
      for(const [i,samples] of recording.tracks.entries()){
        const y=276+114*i;
        g.fillStyle='#a5e9c2';g.fillRect(66,y,636,1);
        for(let j=0;j<samples.length;j++){
          const f=j/samples.length,h=samples[j]*55;
          g.fillStyle=f<=progress?'#ffd692':'#87c3a5';
          g.fillRect(66+636*f,y-h,1,h*2);
        }
      }
      g.fillStyle='#ffeea9';g.fillRect(66+636*progress,212,3,236);
      g.font='bold 33px monospace';g.fillText((m.paused?'Ⅱ  ':'▶  ')+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'  /  6:35',70,502);return true;
    }
    if(id==='low-center-crt')return show(live.video.readyState>=2?live.video:media('image',film.poster));
    if(id==='echo-master'||id==='field-west-screen')return show(live.video.readyState>=2?live.video:media('image',it.a.poster));
    return false;
  }
  function watch(device){
    const item=items.find(it=>it.device===device);
    const onInput=device.currentChannel===device.config.screen;
    const video=device.filmGate ? media('video',film.video)
      : onInput&&item?.a.kind==='video'?item.source:null;
    if(item&&(device.config.onGlass||device.config.recording)){
      // Capture the current phosphor image so the title can fade on its own tube.
      const old=item.old??=document.createElement('canvas');
      old.width=W;old.height=H;
      const ctx=old.getContext('2d');
      if(device.id==='low-center-crt')drawSource(ctx,projection,null,'cover',device.screen.width/device.screen.height);
      ctx.drawImage(item.ctx.canvas,0,0);
    }
    watching={device,video,approach:0,paused:false,frames:onInput?item?.a.deck?.length||0:0,index:item?.cue||0};
    if(device.config.recording){
      if(!fieldSound){fieldSound=new Audio(asset(device.config.recording));fieldSound.preload='metadata';}
      watching.video=fieldSound;watching.paused=true;
    }
    if(device.id==='large-404'){
      watching.frames=hotelViews.length;watching.index=1;watching.split=.5;
      for(const [,,a,b] of hotelViews){media('image',a);media('image',b);}
    }
    return watching;
  }
  function update(time,flying=false,rate=1){
    const active=new Set();
    project(active,rate);
    for(const it of items){
      const {device,c,a,u,screen,native,tex,ctx:g}=it;
      if(!screen.panel.material.visible)continue;
      if(device.currentChannel!==c.screen){u.custom.value=0;u.clarity.value=0;continue;}
      const k=a.crt||{};
      u.lines.value*=k.lines??1;u.snow.value*=k.snow??1;u.power.value*=k.power??1;
      u.clarity.value=k.clarity??.64;
      if(native)continue;
      const source=it.source??=media(a.kind,it.src);

      // The existing VCR clock and its pause state also cue photographic frames.
      const transport=screen.panel.material.userData.transport;
      if(source&&a.kind==='video'){
        if(a.controlled&&!flying&&source.preload==='none'){source.preload='metadata';cueVideo(source);}
        if(!a.controlled||transport&&!transport.paused||watching?.device===device)active.add(source);
      }
      const cue=watching?.device===device?watching.index:
        a.deck&&transport?Math.floor(transport.time/2)%a.deck.length:
        a.deck&&a.interval&&!reduced?Math.floor(time/a.interval)%a.deck.length:it.cue||0;
      const advanced=a.kind==='video'&&(it.playhead!==source?.currentTime||it.ready!==source?.readyState);
      const dynamic=a.draw||a.kind==='motion'||(a.kind==='plate'&&!['wall','room-static'].includes(a.art));
      const guide=a.art==='directory';
      // Refresh both edges of the hover even for a paused video or reduced motion.
      if(a.art==='coin-op'||(a.kind==='plate'&&!guide)){
        const activeTitle=!!u.legendPlate.value||!!device.introLocked;
        if(it.titleInUse!==activeTitle){
          it.titleInUse=activeTitle;it.last=-100;it.drawn=false;
        }
      }
      const close=watching?.device===device&&(c.onGlass||c.recording);
      if(close&&(!it.near||it.blend!==watching.approach||advanced||it.frame!==watching.index||it.split!==watching.split||it.head!==watching.video?.currentTime||it.stopped!==watching.paused)){
        g.save();
        const painted=studio(g,it,watching);
        g.restore();
        if(painted){
          it.blend=watching.approach;
          if(it.old&&it.blend<1){
            g.globalAlpha=1-it.blend;g.drawImage(it.old,0,0);g.globalAlpha=1;
          }
          it.frame=watching.index;it.split=watching.split;it.head=watching.video?.currentTime;it.stopped=watching.paused;
          it.playhead=source?.currentTime;it.ready=source?.readyState;it.near=it.drawn=tex.needsUpdate=true;
        }
      }
      if(!close&&it.near){it.drawn=it.near=false;it.last=-100;}
      if(close&&it.near){
        if(device.id==='low-center-crt')u.mosaic.value=0;
        u.art.value=tex;u.custom.value=1;u.clarity.value=.98;
      }else if(guide?it.row!==selection:time-it.last>1/(a.fps||12)&&(!it.drawn||(a.deck&&cue!==it.cue)||advanced||(!reduced&&dynamic))){
        if(guide)it.row=selection;
        it.last=time;g.save();
        if(a.draw){g.clearRect(0,0,W,H);a.draw(g,{time:reduced?0:time,width:W,height:H,device:c,programme:programmes[c.project]});it.drawn=true;}
        else if(source){
          let next=source===signals.video?u.film.value.image:source;
          if(a.deck)next=media('image',a.deck[cue]);
          if(a.poster&&(!next.videoWidth||next.readyState<2||next.error||(a.controlled&&next.paused&&next.currentTime<.1&&watching?.device!==device)))next=media('image',a.poster);
          let ok;
          if(a.pair){
            // Original Praat exports, only sized and labelled here.
            const second=media('image',a.pair);
            ok=!!(next.naturalWidth&&second.naturalWidth);
            if(ok){
              g.fillStyle='#130e0d';g.fillRect(0,0,W,H);
              for(const [index,img] of [next,second].entries()){
                const y=96+index*250;
                g.fillStyle='#ffb571';g.font='bold 44px monospace';g.fillText(tr(a.labels[index],index?'煎炒声':'雨声'),62,y);
                g.drawImage(img,56,y+15,656,656*img.height/img.width);
              }
            }
          }else ok=drawSource(g,next,a.aspect,a.fit,screen.width/screen.height,a.aperture);
          if(ok&&a.art==='coin-op'){
            const shade=g.createLinearGradient(0,380,0,H);
            shade.addColorStop(0,'#110c2300');shade.addColorStop(1,'#080617ed');
            g.fillStyle=shade;g.fillRect(0,380,W,H-380);
            g.textAlign='center';g.fillStyle='#fff2b9';g.font='bold 47px monospace';
            g.shadowColor='#a37534';g.shadowBlur=8;
            if(!it.titleInUse)g.fillText(tr('▶  PRESS START','▶  按下开始键'),384,494);
          }
          if(ok&&a.caption){
            g.fillStyle='#ffe4b9';g.font='bold 31px monospace';
            g.fillText(a.caption[0],61,56,640);g.fillText(a.caption[1],61,541,642);
          }
          if(ok&&a.art==='fieldRecording'){
            const shade=g.createLinearGradient(0,238,0,545);
            shade.addColorStop(0,'#081d1d00');shade.addColorStop(1,'#081311fa');
            g.fillStyle=shade;g.fillRect(0,238,W,H-238);
            g.fillStyle='#dbedd0';g.font='bold 40px monospace';g.fillText(tr('THE EAR OF THE','现场记录'),61,tr('en','zh')==='zh'?356:373);
            g.fillStyle='#fff2cf';g.font='900 104px sans-serif';g.fillText(tr('BLIND CANE','盲杖之耳'),55,472,642);
          }
          if(ok){it.cue=cue;it.playhead=source.currentTime;it.ready=source.readyState;}
          // Keep the old still on the tube while the next one decodes.
          it.drawn=ok||it.drawn;
          if(ok&&a.ident){
            // Keep the source picture visible under the curved upper lip.
            const ident=a.ident==='A / B'
              ?(cue?tr('INPUT B','输入 B'):tr('INPUT A','输入 A'))
              :tr(a.ident,idents[a.ident]??a.ident.replace(/^CAM /,'机位 '));
            g.font='bold 38px "Courier New",monospace';
            g.fillStyle='#100e1abd';g.fillRect(54,45,g.measureText(ident).width+28,50);
            g.fillStyle='#ffdeb4';g.fillText(ident,68,82);
          }
          if(it.drawn&&a.title){
            g.fillStyle='#0c0a11d9';g.fillRect(46,405,668,103);
            g.font='bold 66px monospace';g.fillStyle='#edd7ac';g.fillText(a.title,74,477,611);
          }
        }else{slate(g,c,reduced?0:time,selection,it.titleInUse);it.drawn=true;}
        g.restore();if(it.drawn)tex.needsUpdate=true;
      }
      if(it.drawn&&!(close&&it.near)){
        u.art.value=tex;
        u.custom.value=a.art==='wall'&&a.kind==='plate'?2:1;
        if(device.id.startsWith('field-glass-'))u.fieldGate.value=0;
      }
    }
    if(watching?.video&&watching.paused)active.delete(watching.video);
    for(const el of videos.values()){
      if(active.has(el)&&!document.hidden&&!flying){
        cueVideo(el);
        if(el.error&&!el.dataset.reopened&&el.canPlayType('video/mp4')){
          el.dataset.reopened='1';el.load();
        }
        if(el.paused&&!el.error)el.play().catch(()=>{});
      }
      else if(!el.paused)el.pause();
    }
  }
  return {update,watch,release(){fieldSound?.pause();watching=null;},select(row){selection=row;},pause(){for(const el of videos.values())el.pause();signals.video.pause();},
    inspect(){return items.map(({c,a,drawn,native,u,source})=>[c.id,c.project,a.kind,native||drawn,u.custom.value,source?.currentTime]);}};
}
