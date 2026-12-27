// Instrument cards are rasterized only when changing the displayed reading.
import * as T from 'three';

export function stationArtwork(style,g,text,lines,crop){
  if(style==='echo'){
    const bg=g.createLinearGradient(40,0,580,420);
    bg.addColorStop(0,'#102329');bg.addColorStop(1,'#304447');
    g.fillStyle=bg;g.fillRect(0,0,640,480);
    text('AUX  /  03       STEREO',65,78,27,'#aac9b1');
    for(let k=0;k<25;k++){
      const pts=[];
      for(let x=0;x<545;x+=2){
        const a=x/545,env=Math.sin(Math.PI*a)**1.4;
        const wave=(Math.sin(a*18+k*.12)+.67*Math.cos(a*43-k*.17)+.3*Math.sin(a*93+k*.21));
        pts.push([x+49,192+k*4.7-env*(37*wave+23)]);
      }
      lines(pts,k%8===1?'#e7bf89':'#87c6b6',1.6);
    }
    text('ECHO',60,392,105,'#ebe5bc',true);
    text('↳ 03',462,391,42,'#bcdaca');lines([[66,415],[569,415]],'#afc7b3',2);
  }else if(style==='horizon'){
    g.fillStyle='#21233b';g.fillRect(0,0,640,480);
    let a=g.createLinearGradient(0,88,0,330);
    a.addColorStop(0,'#39394d');a.addColorStop(.8,'#a46a65');a.addColorStop(1,'#e0ae76');
    g.fillStyle=a;g.fillRect(0,80,640,247);
    g.fillStyle='#eacda2';g.beginPath();g.arc(404,249,80,0,Math.PI*2);g.fill();
    for(let n=0;n<3;n++){
      g.beginPath();g.moveTo(0,342);
      for(let x=0;x<=644;x+=2)g.lineTo(x,252+n*29+Math.sin(x*.014+n*24)*24+Math.cos(x*.048+n)*6+Math.cos(x*.121)*2);
      g.lineTo(644,342);g.closePath();g.fillStyle=['#774950','#4a384e','#21233b'][n];g.fill();
    }
    for(let j=0;j<13;j++)lines([[0,334+j*4.1],[640,334+j*4.1]],'#56536a',1);
    text('AIR  /  04',51,133,33,'#f4e7bc',true);text('SHORTWAVE     87.6 MHz',72,418,34,'#e6bea8');
  }else if(style==='index'){
    g.fillStyle='#332326';g.fillRect(0,0,640,480);crop('#aa8272');
    for(let i=0;i<7;i++)lines([[113+i*18,135-i*6],[449+i*18,135-i*6],[449+i*18,245-i*6]],'#bd965c',3);
    text('SIDE B',89,286,109,'#e3c397',true);text('DUB 05  /  19 cm/s',97,364,38,'#bda680');
  }else if(style==='terminal'){
    g.fillStyle='#241d31';g.fillRect(0,0,640,480);
    const ramp=['#db8e65','#c67558','#a25b55','#734751','#5a4053','#433955'];
    for(let n=0;n<15;n++){
      const f=210/(1+.18*n);
      const y=193-6.65*n;
      g.strokeStyle=ramp[Math.floor(n*.392)];g.lineWidth=3;
      g.beginPath();g.ellipse(320,y,f,.381*f,0,0,Math.PI*2);g.stroke();
    }
    text('END OF TAPE',58,358,78,'#f5cba5',true);
    text('CH.06     MASTER   OUT',102,411,31,'#cd9f92');
    crop('#997379');
  }
}

const clocks=new Map();
export function liveReading(style,seed,time){
  const channel=style==='number';
  const serial=Math.floor(seed*113);
  const now=channel?Math.floor((time+seed*27)/(6+serial%7)):Math.floor(time*4);
  const slot=channel?(serial+now)%23:serial%5;
  const key=style+slot;
  if(!clocks.has(key)){
    const canvas=document.createElement('canvas');canvas.width=480;canvas.height=360;
    const material=new T.CanvasTexture(canvas);material.colorSpace=T.SRGBColorSpace;
    material.generateMipmaps=false;material.minFilter=T.LinearFilter;
    clocks.set(key,{material,c:canvas.getContext('2d'),last:-1});
  }
  const rec=clocks.get(key);
  if(rec.last===now)return rec.material;
  rec.last=now;
  const c=rec.c;
  c.fillStyle=channel?'#281a13':'#2c1b25';c.fillRect(0,0,480,360);
  c.font='bold 33px monospace';c.fillStyle=channel?'#c28c4e':'#cf7b69';
  const two=x=>String(Math.floor(x)%60).padStart(2,'0');
  if(channel){
    c.fillText('CHANNEL',100,115);c.font='bold 103px monospace';c.fillStyle='#f3b77e';
    c.fillText('▶ '+two(1+slot),83,246);
    c.fillStyle='#bd8863';c.fillRect(112,282,260,3);
  }else{
    const count=now+slot*1581+174;
    if(now%5!==0){c.beginPath();c.arc(67,103,8,0,Math.PI*2);c.fill()}
    c.fillText('REC',91,114);c.font='bold 65px monospace';
    c.fillText(two(count/240)+':'+two(count/4)+':'+two(count%4*6),71,222);
    c.font='20px monospace';c.fillStyle='#9e686b';c.fillText('SP          24 FPS',80,283);
    for(let x of [36,442])for(let y of [42,316]){
      c.fillRect(x,y,x<100?22:-22,2);c.fillRect(x,y,2,y<100?17:-17);
    }
  }
  rec.material.needsUpdate=true;
  return rec.material;
}
