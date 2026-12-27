import * as T from 'three';

// One live master raster for the entire wall. Source coordinates are measured
// on a 6 x 4 gate at the average face of the installation, not in the window.
const W=1200,H=800;
const tau=Math.PI*2;
const rgb=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(v*(1-t)+b[i]*t)).join(',')+')';
const loop=(x,n)=>((x%n)+n)%n;
function layer(w=W,h=H,transparent=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d',{alpha:transparent});
}
function arc(g,x,y,r,color,weight=0){
  g.beginPath();g.arc(x,y,r,0,tau);
  if(weight){g.lineWidth=weight;g.strokeStyle=color;g.stroke();}
  else {g.fillStyle=color;g.fill();}
}
function glow(g,x,y,r,ink){
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,ink);gradient.addColorStop(1,ink.slice(0,7)+'00');
  g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);
}
function ridge(n,random){
  const g=layer(1540,215);
  const ink=['#5d3b52','#412f4f','#241e38','#10142a'][n];
  const peaks=[[-20,45,20,77,34,-9,45,28,90,37,12,9,53,11,80,20,60,8],
    [4,31,65,32,53,20,-8,1,24,65,24,51,10,74,12,21,15,65],
    [8,44,11,51,22,13,2,-4,8,2,24,66,25,91,54,26,11,68],
    [4,25,68,9,2,-6,-4,-4,5,2,32,16,44,18,17,27,33,18]][n];
  const heights=[];
  function landscape(a,b,ha,hb,p){
    if(b-a<=1){heights[a]=ha;return;}
    const mid=(a+b)>>1,hm=(ha+hb)*.5+(random()-.49)*p;
    landscape(a,mid,ha,hm,p*.62);
    landscape(mid,b,hm,hb,p*.62);
  }
  for(let i=0;i<peaks.length-1;i++)landscape(i*96,(i+1)*96,peaks[i],peaks[i+1],30);
  g.fillStyle=ink;
  for(let x=0;x<1540;x++){
    const y=141-heights[x];
    g.fillRect(x,y,1,216-y);
    if(n>1&&heights[x]>16&&random()>.45){
      const h=(1+random()*5)*(n-1);
      g.beginPath();g.moveTo(x-1.6,y+1);g.lineTo(x,y-h);g.lineTo(x+1.6,y+2);g.fill();
    }
  }
  return g.canvas;
}

export function aftertide(){
  let seed=8293;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const g=layer(W,H,false),mirror=layer(W,136,false);
  const master=new T.CanvasTexture(g.canvas);
  master.colorSpace=T.SRGBColorSpace;master.generateMipmaps=false;
  master.minFilter=T.LinearFilter;master.magFilter=T.LinearFilter;
  const ridges=[0,1,2,3].map(n=>ridge(n,random));
  const stars=Array.from({length:1020},()=>[random()*W,random()*382,random()*1.4]);
  const ripples=Array.from({length:1450},()=>[random()*W,random(),random(),random()]);
  const clouds=Array.from({length:70},()=>[random()*W,random()*190+175,random()*63,random()*2.3]);
  const birds=Array.from({length:15},(_,i)=>[i*18+random()*21,Math.sin(i*.76)*14+random()*12,random()*4+3]);
  let last=-5,frames=0,playhead=0;
  function draw(t){
    const heat=.5+.5*Math.cos(.48*t),x=527+39*Math.sin(t*.47),y=298+10*Math.cos(t*.43);
    const horizon=402;
    const horizonColor=rgb([142,185,201],[252,159,93],heat);
    const h=g.createLinearGradient(0,0,0,horizon);
    h.addColorStop(0,'#060c21');h.addColorStop(.38,'#202242');
    h.addColorStop(.67,rgb([42,87,128],[109,64,107],heat));
    h.addColorStop(.89,rgb([117,175,187],[232,119,92],heat));
    h.addColorStop(1,horizonColor);
    g.fillStyle=h;g.fillRect(0,0,W,H);
    g.fillStyle='#f7e9cd';
    for(const [px,py,r] of stars){
      g.globalAlpha=(.52+.42*Math.sin(px+t*r))*(1-py/445);
      g.fillRect(loop(px-t*1.4,W),py,r,r);
    }
    g.globalAlpha=1;
    g.globalAlpha=heat;glow(g,x,y,255,'#ffb7655a');g.globalAlpha=1-heat;glow(g,x,y,255,'#79bce55a');g.globalAlpha=1;
    // Nested contour echoes traverse mullions and catch up on the next tube.
    for(let i=0;i<4;i++){
      const R=loop(72*t+192*i,768);
      const alpha=.58*Math.min(1,R/110)*(1-R/830);
      g.save();g.translate(x,y);g.scale(1,.61);
      g.globalAlpha=alpha;arc(g,0,0,R,'#ffe7c2',1.42);
      arc(g,0,0,R+4,'#ffe7c2',.5);g.restore();
    }
    glow(g,x,y,128,'#fff1b57a');
    const disc=g.createLinearGradient(x,y-57,x,y+60);
    disc.addColorStop(0,'#fff5c4');disc.addColorStop(.66,rgb([195,228,218],[255,213,130],heat));
    disc.addColorStop(1,horizonColor);arc(g,x,y,56,disc);
    g.save();g.beginPath();g.arc(x,y,56,0,tau);g.clip();
    // Shadow of the second body crosses the solar disc.
    const dark=g.createLinearGradient(x,y-58,x,y+57);
    dark.addColorStop(0,'#21203a');dark.addColorStop(.8,'#45304a');dark.addColorStop(1,'#ab6260');
    arc(g,x+61*Math.sin(t*.27),y-12,51,dark);g.restore();
    arc(g,x,y,56,'#fff0bc',1.4);
    arc(g,x,y,64,'#ffedbf9d',.7);
    for(const [px,py,r,w] of clouds){
      const xx=loop(px-t*(6+w*1.92),W+154)-77;
      g.fillStyle='#e8d3ba3d';g.fillRect(xx-r,py,r*2,w);
    }
    // A single travelling telemetry line crosses the full projected panorama.
    const lead=loop(t*165+75,W+245)-55;
    const lineY=361;
    g.fillStyle='#ffedc289';g.fillRect(0,lineY,W,1);
    for(let k=0;k<120;k++)g.fillRect(k*10,lineY-1,1,k%5===0?5:2);
    const line=g.createLinearGradient(lead-155,0,lead,0);
    line.addColorStop(0,'#fff1c100');line.addColorStop(1,'#fffad6');
    g.fillStyle=line;g.fillRect(lead-155,lineY-1,155,3);glow(g,lead,lineY,19,'#fff5c4cd');
    g.save();g.beginPath();g.rect(0,0,W,horizon);g.clip();
    for(let i=0;i<4;i++){
      const sx=-48-32*Math.sin(.102*t+i*.29)*(1+i*.37);
      g.drawImage(ridges[i],sx,241+i*7,1540,194);
    }
    g.restore();
    // The beacon and flying silhouettes are part of the film, never DOM overlays.
    for(const [a,b,n] of [[807,350,1],[887,327,.57],[291,368,.46]]){
      g.save();g.translate(a,b);g.scale(n,n);
      g.lineWidth=1.5;g.strokeStyle='#12152c';g.beginPath();
      g.moveTo(-9,28);g.lineTo(0,-72);g.lineTo(9,28);
      for(let i=0;i<9;i++){let y0=-61+i*9;g.moveTo(-i,y0);g.lineTo(i,y0+9);g.lineTo(-i,y0+9)}
      g.moveTo(-4,-53);g.lineTo(4,-53);g.stroke();
      if(Math.sin(t*3.83+n*7)>.16){glow(g,0,-72,10,'#fc955587');arc(g,0,-72,1.9,'#ffeab6')}
      g.restore();
    }
    for(const [px,py,s] of birds){
      const bx=loop(t*75+px+290,W+320)-160,by=py+283+11*Math.sin(px*.033+t*1.02);
      const f=Math.sin(t*6.2+px)*s*.64;
      g.strokeStyle='#141424';g.lineWidth=1.55;g.beginPath();g.moveTo(bx-s,by+f);
      g.quadraticCurveTo(bx-s*.48,by-2,bx,by+1.6);g.quadraticCurveTo(bx+s*.52,by-2,bx+s,by+f);g.stroke();
    }
    const water=g.createLinearGradient(0,horizon,0,H);
    water.addColorStop(0,rgb([114,160,177],[179,102,95],heat));water.addColorStop(.12,'#3a3b5f');
    water.addColorStop(.46,'#192e47');water.addColorStop(1,'#090f23');
    g.fillStyle=water;g.fillRect(0,horizon,W,H-horizon);
    mirror.drawImage(g.canvas,0,horizon-136,W,136,0,0,W,136);
    for(let row=0;row<136;row+=2){
      const dx=Math.sin(row*16.7+t*2.5)*(4+row*.25);
      g.globalAlpha=.53-row*.0038;
      g.drawImage(mirror.canvas,0,134-row,W,2,dx,horizon+row,W,2);
    }
    g.globalAlpha=1;
    for(const [xx,zz,rr,ss] of ripples){
      const z=zz*zz,yy=horizon+z*408,px=loop(xx+t*(6+ss*23),W);
      g.globalAlpha=1;g.fillStyle=rr>.71?'#9dccdc55':'#0c172683';
      g.fillRect(px,yy,rr*(7+z*48),.65+z*1.8);
      const xu=x+Math.sin(t*1.75+zz*942+ss*32)*(10+z*158)+rr*24;
      if(ss>.62){
        g.globalAlpha=(.35+.32*Math.cos(t*3+ss*140))*(1-z*.56);
        g.fillStyle=rr>.25?'#ffefc3':horizonColor;g.fillRect(xu,yy,rr*34,.9+1.5*z);
      }
    }
    g.globalAlpha=1;
    // Swept, reflected long waves in the bottom row of tubes.
    for(let j=0;j<22;j++){
      g.beginPath();g.strokeStyle=j%6===0?'#f9cf9cc0':'#8bb5ca76';g.lineWidth=j%6===0?1.5:.7;
      for(let i=0;i<=W;i+=4){
        const a=5+21*Math.sin(i*.009+t*.82+j*.16);
        g.lineTo(i,612+j*4+a*Math.sin(i*.018+t*2+j*.089)+17*Math.sin(i*.025-t+j*.17));
      }
      g.stroke();
    }
    // A narrow beacon travels from the small receiver, through the low
    // edge of the large tube, and back down into the reflection on the right.
    const path=i=>351+Math.pow((i-514)/489,2)*106+9*Math.sin(t*.91+i*.011);
    for(let layer=0;layer<3;layer++){
      g.beginPath();g.lineWidth=[6,1.25,.66][layer];
      g.strokeStyle=['#ffb87122','#ffe2acac','#ffd49570'][layer];
      for(let i=0;i<W;i+=4)g.lineTo(i,path(i)+(layer===2?5:0));
      g.stroke();
    }
    for(const lag of [0,612]){
      const pos=loop(t*210+125+lag,W+24);
      const section=g.createLinearGradient(pos-214,0,pos+12,0);
      section.addColorStop(0,'#ffc07300');section.addColorStop(.90,'#ffcb86dc');section.addColorStop(1,'#fff8d7');
      g.beginPath();g.strokeStyle=section;g.lineWidth=2.6;
      for(let i=pos-214;i<pos+2;i+=2)g.lineTo(i,path(i));
      g.stroke();glow(g,pos,path(pos),25,'#ffab5adb');arc(g,pos,path(pos),3.2,'#fffbd9');
      for(let i=0;i<18;i++){
        const p=pos-7*i;
        g.fillStyle='#ffdea768';g.fillRect(p,path(p)-3-Math.abs(Math.cos(p*13+t*2))*10,2,.9);
      }
    }
    master.needsUpdate=true;frames++;
  }
  return {master,update(time,dt,settings,active,reduced){
    if(!active)return;
    playhead+=dt*settings.rate*(reduced?.18:1);
    if(frames&&(!settings.rate||time-last<1/23))return;
    draw(playhead);last=time;
  },inspect:()=>({frames,time:playhead,dimensions:[W,H]})};
}

