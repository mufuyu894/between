/* BETWEEN / Channel Zero. Draw the leader before importing the tower.
   The hidden glass and the on-air card share a single registration plate. */
(()=>{
  const output=document.getElementById('test-card'),ink=output.getContext('2d',{alpha:false});
  const W=1440,H=1096,X=W/2,Y=H/2,pi=Math.PI,TAU=2*pi;
  const paper='#f5dfbc',inks=['#f3c878','#db8453','#c64c36','#a45365','#787ca2','#74aaa9','#acbf9b'];
  const sat=f=>Math.max(0,Math.min(f,1));
  const ramp=(a,b,x)=>{const f=sat((x-a)/(b-a));return f*f*(3-2*f)};
  const mix=(a,b,f)=>a+(b-a)*f;
  function stage(scale=1){
    const node=document.createElement('canvas');node.width=W*scale;node.height=H*scale;
    const c=node.getContext('2d');c.scale(scale,scale);c.translate(X,Y);return c;
  }
  ink.translate(X,Y);
  const glass=stage(),net=stage(),lines=stage(),plate=stage(),tube=stage(.5);
  const paint=(c,p)=>c.drawImage(p.canvas,-X,-Y,W,H);
  const line=(c,x,y,a,b)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()};
  const arc=(c,x,y,r,a,b)=>{c.beginPath();c.arc(x,y,r,a,b);c.stroke()};
  function print(c,title,x,y,font,color=paper){
    c.fillStyle=color;c.font=font;c.textBaseline='middle';c.textAlign='center';c.fillText(title,x,y);
  }
  function spark(c,x,y,r,strength){
    if(strength<.01)return;
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';c.globalAlpha*=strength;
    const light=c.createRadialGradient(0,0,0,0,0,r);
    light.addColorStop(0,'#fff0b6');light.addColorStop(.08,'#fdd693ad');light.addColorStop(.33,'#ff933137');light.addColorStop(1,'#ed742800');
    c.fillStyle=light;c.fillRect(-r,-r,r*2,r*2);
    c.scale(2.6,.055);c.fillRect(-r,-r,r*2,r*2);c.restore();
  }
  const ground=glass.createRadialGradient(0,-55,30,0,-18,875);
  ground.addColorStop(0,'#303440');ground.addColorStop(.65,'#1b2733');ground.addColorStop(1,'#080f16');
  glass.fillStyle=ground;glass.fillRect(-X,-Y,W,H);
  lines.fillStyle='#06080c2b';for(let y=-Y;y<Y;y+=4)lines.fillRect(-X,y,W,1.5);
  // The fine reticle, with its slight barrel distortion, is printed once.
  for(const [dx,col,width] of [[-2,'#4ca5ac38',1.5],[2,'#e658403d',1.5],[0,'#efdfbe57',2.05]]){
    net.strokeStyle=col;net.lineWidth=width;net.beginPath();
    const curve=(a,b,d,e)=>{
      for(let i=0;i<=40;i++){
        const x=a+(d-a)*i/40,y=b+(e-b)*i/40;
        const k=1-.000000066*(x*x+y*y);
        if(!i)net.moveTo(x*k+dx,y*k);else net.lineTo(x*k+dx,y*k);
      }
    };
    for(let i=-12;i<=12;i++)curve(i*58,-470,i*58,470);
    for(let i=-8;i<=8;i++)curve(-715,i*58,715,i*58);
    net.stroke();
  }
  function calibrate(c,t){
    const settle=ramp(.11,1.18,t);
    c.save();c.strokeStyle='#efdec4da';c.lineWidth=3;
    c.globalAlpha=settle;
    const l=22*settle;
    for(const s of [-1,1]){
      const x=574*s;
      for(const d of [-1,1]){
        const y=d*256;
        line(c,x-l,y,x+l,y);line(c,x,y-l,x,y+l);
      }
      for(let k=-5;k<=5;k++){
        const half=11*ramp(1.23,2.27,t-Math.abs(k)*.044);
        if(half)line(c,x-half,k*14,x+half,k*14);
      }
    }
    const edge=.36,extent=(pi-2*edge)*ramp(.43,2.06,t);
    if(extent>0){
      for(const s of [0,pi]){
        for(const r of [328,336])arc(c,0,0,r,edge+s,edge+s+extent);
        spark(c,Math.cos(edge+s+extent)*332,Math.sin(edge+s+extent)*332,52,1-ramp(1.6,2.15,t));
      }
    }
    c.beginPath();
    for(let i=0;i<120;i++){
      const angle=pi*i/60,cs=Math.cos(angle),sn=Math.sin(angle);
      if(Math.abs(sn)<.36)continue;
      const f=ramp(.58,1.04,t-(i%60)/47);
      const r=301+(i%5?8:23)*f;
      if(f){c.moveTo(cs*301,sn*301);c.lineTo(cs*r,sn*r)}
    }
    c.stroke();
    const rail=546*ramp(1.28,2.47,t);
    if(rail){
      for(const s of [-1,1]){
        line(c,-rail,123*s,rail,123*s);
        spark(c,rail*s,123*s,52,1-ramp(2.18,2.54,t));
      }
    }
    c.globalAlpha=ramp(2.02,2.53,t);
    print(c,'C H    0 0',0,-262,'bold 22px monospace');
    c.globalAlpha=ramp(2.81,3.48,t);
    print(c,'A N A L O G   /   M E D I A   T O W E R',0,176,'bold 22px monospace');
    c.restore();
  }
  // Seven paths printed like successive exposures on an optical bench.
  // Each has an inbound tail, a turn around the spindle and a tangent
  // leading into the corresponding oblique colour chip above the title.
  function lane(c,i){
    const v=i-3, r=238+v*16, end=v*42+1;
    c.moveTo(-848,r);
    c.lineTo(0,r);
    c.bezierCurveTo(r*.5523,r,r,r*.5523,r,0);
    c.bezierCurveTo(r,-r*.5523,r*.5523,-r,0,-r);
    c.bezierCurveTo(-r*.5523,-r,-r,-r*.5523,-r,0);
    // Keep all seven ribbons nested as the bottom bend fans out into the
    // wider test patches. Tangents stay vertical at both ends of the bend.
    const height=61+(v+3)*22, right=end-21, middle=(right-r)/2;
    c.bezierCurveTo(-r,height*.57,mix(-r,middle,.43),height,middle,height);
    c.bezierCurveTo(mix(right,middle,.43),height,right,height*.57,right,0);
    c.bezierCurveTo(right,-66,end-25,-114,end-9,-165);
    c.lineTo(end+9,-222);
  }
  function ribbons(c,t){
    if(t>=3.08||t<.06)return;
    c.save();
    for(let i=6;i>=0;i--){
      const tt=t-i*.027;
      const pathLength=848+(238+(i-3)*16)*1.5*pi+225+Math.PI*(61+22*i)*.82+32*i;
      const head=pathLength*(1-Math.pow(1-sat((tt-.06)/2.3),1.32));
      const tail=pathLength*ramp(.81,2.80,tt);
      if(tail>=head||head<.2)continue;
      c.beginPath();lane(c,i);
      c.lineWidth=mix(14.25,19,ramp(1.8,2.62,tt));
      c.strokeStyle=inks[i];c.setLineDash([head-tail,5000]);c.lineDashOffset=-tail;
      c.globalAlpha=(1-ramp(2.22,2.81,tt))*.96;c.stroke();
      c.lineWidth=1.6;c.strokeStyle='#ffe0aeb0';c.setLineDash([24,5000]);c.lineDashOffset=-head+24;c.stroke();
    }
    c.restore();
  }
  function bars(c,t,energy=0){
    for(let i=0;i<7;i++){
      const p=ramp(1.97,2.46,t-i*.048);
      if(!p)continue;
      const x=(i-3)*42+1;
      c.save();c.translate(x,-222);c.transform(1,0,-.316,1,0,0);
      c.globalAlpha=p;c.fillStyle=inks[i];
      c.fillRect(-20,0,40,57*p);
      const light=(1-p)*p*3+.12*energy;
      if(light>.001){c.globalAlpha=light;c.fillStyle='#fff2cd';c.fillRect(-20,0,40,57*p)}
      c.restore();
    }
  }
  const logo='BETWEEN',font='900 212px Georgia,serif';
  ink.font=font;
  const scale=1032/ink.measureText(logo).width;
  const glyphs=Array.from(logo,(ch,i)=>{
    const start=ink.measureText(logo.slice(0,i)).width;
    return [ch,(start+ink.measureText(ch).width*.5)*scale-516];
  });
  function lettering(c,t){
    // Three print passes. Out-of-register silhouettes catch up with the
    // warm final exposure, which remains perfectly still during the reveal.
    c.save();
    for(let n=0;n<glyphs.length;n++){
      const [ch,x]=glyphs[n],h=t-n*.095;
      const q=ramp(1.63,2.95,h);
      if(!q)continue;
      const off=1-q;
      c.save();c.translate(x,11);c.scale(scale,1);
      if(off>.001){
        for(let k=6;k>=0;k--){
          const a=ramp(1.55,2.93,h-.038*k);
          if(a<=0)continue;
          c.save();c.translate(-x*(1-a)*.24,(n%2?1:-1)*155*(1-a));
          c.scale(1,a);c.globalAlpha=.74*Math.min(1,off*7)*a;
          print(c,ch,0,0,font,inks[6-k]);c.restore();
        }
      }
      c.translate(-x*off*.24,(n%2?1:-1)*146*off);
      c.scale(1,Math.max(q,.001));c.globalAlpha=q;
      print(c,ch,3.7+off*10,0,font,'#e56344a3');
      print(c,ch,-3.6-off*10,0,font,'#38b9b893');
      c.shadowColor='#ffe2ab6b';c.shadowBlur=14;
      print(c,ch,0,0,font);c.restore();
    }
    c.restore();
  }
  function trace(c,time,volume=0,f=1){
    c.save();c.globalAlpha=f;c.lineWidth=2.6;c.strokeStyle='#ffdf9d';
    c.beginPath();
    for(let n=-25;n<=25;n++){
      const peaks=Math.pow(.5+.5*Math.cos(n*.78-time*5.6),2);
      const h=3+(16+5*Math.sin(time*3.1)+14*volume)*peaks*Math.exp(-.0033*n*n);
      c.moveTo(n*6,238-h);c.lineTo(n*6,238+h);
    }
    c.stroke();c.restore();
  }
  function fly(c,t,level){
    paint(c,glass);c.save();c.globalAlpha=.27+.73*ramp(.55,2.26,t);paint(c,net);c.restore();
    calibrate(c,t);ribbons(c,t);bars(c,t,level);lettering(c,t);
    trace(c,t,level,ramp(2.65,3.42,t));
    if(t<.77){
      const x=710*ramp(-.06,.41,t),f=1-ramp(.26,.77,t);
      c.save();c.globalAlpha=f;c.strokeStyle='#ffdeb0';c.lineWidth=2.6;
      line(c,-x,0,x,0);spark(c,0,0,142,f);spark(c,x,0,66,f);spark(c,-x,0,66,f);c.restore();
    }
    if(t>2.98&&t<4.13){
      const x=mix(-514,514,ramp(2.98,4.13,t));
      spark(c,x,-77,110,Math.sin(pi*(t-2.98)/1.15)*.83);
    }
    paint(c,lines);
  }
  // Once locked, drop to a small texture and change only the live meter.
  paint(plate,glass);paint(plate,net);calibrate(plate,5);bars(plate,5);lettering(plate,5);
  function locked(ctx,time,volume){
    paint(ctx,plate);trace(ctx,time,volume);paint(ctx,lines);
  }
  let last=0,phase=0,frame=-1,ref=null,level=0,alive=true,duration=5.95;
  const frozen=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const early=!frozen&&location.hash.length<2;
  let active=early,driver=0,seen=false,skipped=false,shortRun=false;
  const intro=document.getElementById('first-run'),skip=document.getElementById('skip');
  // Taller receivers extend the calibration graticule at the same pitch.
  // Project the boundary with the same barrel function as the centre card.
  const extension=document.createElement('canvas');
  extension.setAttribute('aria-hidden','true');extension.id='leader-edges';
  intro.prepend(extension);
  function portrait(){
    if(innerWidth/innerHeight>10/11){extension.hidden=true;return}
    extension.hidden=false;
    const unit=innerWidth*1.14/W,wide=innerWidth/unit,high=innerHeight/unit;
    extension.width=Math.round(wide);extension.height=Math.round(high);
    const c=extension.getContext('2d');
    c.translate(wide/2,high/2);
    c.lineWidth=2.35;c.strokeStyle='#efdfbe4b';c.beginPath();
    const point=(u,v,first)=>{
      const y=Math.sign(v)*Math.min(470,Math.abs(v));
      const k=1-.000000066*(u*u+y*y);
      if(first)c.moveTo(u*k,v+y*(k-1));else c.lineTo(u*k,v+y*(k-1));
    };
    for(let i=-12;i<=12;i++){
      for(let y=-high/2-48;y<=high/2+50;y+=20)point(i*58,y,y===-high/2-48);
    }
    const n=Math.ceil((high/2+40)/58);
    for(let i=-n;i<=n;i++){
      for(let x=-715;x<=715;x+=22)point(x,i*58,x===-715);
    }
    c.stroke();
  }
  portrait();
  addEventListener('resize',()=>{if(active)portrait()});
  const stored='between.08.13.ignition';
  try{if(sessionStorage.getItem(stored)&&!new URLSearchParams(location.search).has('replay'))seen=true}catch{}
  const runTime=(sec,short)=>short?Math.min(3.65,sec):sec;
  const draw=p=>{
    const t=5.95*p;
    if(t<4.14)fly(ink,t,level);else locked(ink,t,level);
    frame=t;
  };
  const mark=()=>{skipped=true;};
  const beforeKey=e=>{if(e.key==='Escape')mark()};
  function earlyTick(ts){
    if(!alive)return;
    if(!last||ts-last>31){
      if(last&&!document.hidden)phase=Math.min(.71,phase+Math.min(.066,(ts-last)/1000)/runTime(duration,seen));
      last=ts;
      if(!skipped&&phase<.71)draw(phase);else locked(ink,ts/1000,level);
    }
    driver=requestAnimationFrame(earlyTick);
  }
  locked(tube,4.15,0);
  if(early){
    draw(0);driver=requestAnimationFrame(earlyTick);
  }else{phase=.71;locked(ink,4.15,0)}
  skip.hidden=false;
  skip.dataset.native='';
  const title=()=>skip.textContent=document.documentElement.lang.startsWith('zh')?'跳过预热  Esc':'Skip warm-up  Esc';
  title();window.addEventListener('between-language',title);
  skip.addEventListener('click',mark);
  addEventListener('keydown',beforeKey);
  let glassTime=-Infinity,finalised=false,clock=0;
  window.stationIdent={
    get seen(){return seen},
    remember(){try{sessionStorage.setItem(stored,'1')}catch{}},
    tube:tube.canvas,attach(texture){ref=texture},
    begin(short,seconds,reduced){
      const initial=alive;
      alive=false;cancelAnimationFrame(driver);
      skip.removeEventListener('click',mark);removeEventListener('keydown',beforeKey);
      active=!reduced&&!(initial&&skipped);
      if(!active){phase=1;return 1}
      shortRun=short;duration=runTime(seconds,short);
      phase=initial&&early?Math.min(phase,.71):0;
      if(!initial)portrait();
      intro.hidden=false;last=0;draw(phase);return phase;
    },
    advance(dt,seconds){
      if(!active)return 1;
      duration=runTime(seconds,shortRun);
      if(!document.hidden)phase=sat(phase+Math.min(.1,dt)/Math.max(1,duration));
      return phase;
    },
    end(){active=false;phase=1},
    sync(visible,reduced,energy){
      level=energy;
      const ts=performance.now();
      if(active&&(ts-last>29||!last)){draw(phase);last=ts;}
      if(!visible||document.hidden)return;
      if(reduced&&finalised)return;
      if(ts-glassTime<(active?65:91))return;
      glassTime=ts;finalised=reduced;
      clock=reduced?4.15:active?phase*5.95:clock+.1;
      locked(tube,clock,level);if(ref)ref.needsUpdate=true;
    },
    inspect:()=>({phase,active,frame,duration,level,clock})
  };
})();
