import * as T from 'three';

// A single projection in the same 6 × 4 world-space gate as the other
// transmissions. One unit here = 1/240 of a tower unit, on every tube.
const width=1440,height=960,tau=Math.PI*2;
const inks=['#f0c575','#e1894e','#ce5033','#a25468','#767ea7','#70adae','#acc49b'];
const paper='#ffe2ac';
function ramp(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
}
export const entranceDuration=4.65;
export function entrancePlate(){
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const g=c.getContext('2d',{alpha:false});
  g.translate(width/2,height/2);
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;
  const ground=g.createRadialGradient(0,-29,20,0,-29,720);
  ground.addColorStop(0,'#26343d');ground.addColorStop(.48,'#152333');
  ground.addColorStop(1,'#0e141d');
  function arc(x,y,r,start,end,colour,weight){
    g.beginPath();g.arc(x,y,r,start,end);
    g.strokeStyle=colour;g.lineWidth=weight;g.stroke();
  }
  function path(points,weight,colour){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let n=2;n<points.length;n+=2)g.lineTo(points[n],points[n+1]);
    g.strokeStyle=colour;g.lineWidth=weight;g.stroke();
  }
  function star(x,y,r,a){
    g.save();g.translate(x,y);g.globalAlpha*=a;
    const halo=g.createRadialGradient(0,0,0,0,0,r);
    halo.addColorStop(0,'#fff6db');halo.addColorStop(.18,'#ffc3738c');
    halo.addColorStop(1,'#fa734500');
    g.fillStyle=halo;g.fillRect(-r,-r,2*r,2*r);
    g.fillStyle='#fff0cd';g.beginPath();
    for(let i=0;i<4;i++){g.moveTo(0,0);g.lineTo(0,-r*.64);g.quadraticCurveTo(r*.029,-r*.029,r*.64,0);g.rotate(tau/4)}
    g.fill();g.restore();
  }
  function mast(t){
    // The transmitter unfolds from its foot, then the beacon lights.
    const pos=ramp(.08,.74,t)*(1-ramp(3.86,4.38,t));
    if(!pos)return;
    g.save();g.translate(0,86);g.scale(1,pos);
    const ink='#ffdfab';
    path([-34,0,-4,-104,4,-104,34,0],5,ink);
    path([-25,-26,18,-54,-11,-78,6,-97],3.4,ink);
    path([25,-26,-18,-54,11,-78,-6,-97],3.4,ink);
    path([-14,0,0,-22,14,0],3.4,ink);
    for(const y of [0,-26,-54,-78,-98]){
      const w=39+.29*y;
      path([-w,y,w,y],y===0?5:3,ink);
    }
    path([0,-104,0,-120],4,ink);
    g.fillStyle='#e79050';g.beginPath();g.arc(0,-120,11,0,tau);g.fill();
    g.restore();
    const flare=Math.exp(-Math.pow((t-.74)/.22,2))+.78*Math.exp(-Math.pow((t-3.75)/.18,2));
    star(0,86-120*pos,23+54*flare,.88);
  }
  // Nested colour sweeps are drawn in pairs like an optical printer. The
  // upper and lower arcs are shared across the spaces between the cases.
  function sweeps(t){
    for(let i=6;i>=0;i--){
      const local=t-i*.046;
      const inwards=ramp(3.19,3.97,local);
      const spread=ramp(.43,1.69,local)*(1-inwards);
      if(!spread)continue;
      const r=51+i*11,outer=128;
      g.globalAlpha=ramp(.46,.85,local)*(1-inwards);
      for(const side of [-1,1]){
        g.save();g.scale(side,1);g.translate(0,-34);
        const a=1.10+.014*i;
        arc(0,0,r,-a*spread,a*spread,inks[i],7.6);
        const lift=(i-3)*61+15;
        const p=new Path2D();
        p.moveTo(outer,0);p.bezierCurveTo(outer+71,0,outer+122,lift,outer+205,lift);
        p.lineTo(850,lift);
        g.save();g.beginPath();g.rect(outer-1,-300,810*spread,600);g.clip();
        g.lineWidth=21;g.strokeStyle=inks[i];g.stroke(p);g.restore();
        // Ringing above the mast, reaching the two highest receivers.
        arc(0,0,184+i*32,-1.571,-1.571+1.02*spread,inks[i],16);
        g.restore();
      }
    }
    g.globalAlpha=1;
  }
  function wave(t){
    if(t<=0||t>2.77)return;
    const k=t/2.77;
    const r=8+813*(1-(1-k)**1.4);
    g.globalAlpha=ramp(0,.1,t)*(1-ramp(1.91,2.77,t));
    arc(0,-34,r,0,tau,paper,4.4);
    arc(0,-34,r-6,0,tau,'#ffd697af',1);
    const a=t*1.28;
    for(let i=0;i<6;i++)star(r*Math.cos(a+i*tau/6),r*Math.sin(a+i*tau/6)-34,25,1);
    g.globalAlpha=1;
  }
  let frame=-1;
  function paint(t,reduced){
    const n=reduced?55:Math.floor(t*30);
    if(n===frame)return texture;
    frame=n;t=n/30;
    g.fillStyle=ground;g.fillRect(-width/2,-height/2,width,height);
    const shutter=ramp(0,.27,t)*(1-ramp(4.06,4.45,t));
    g.save();g.beginPath();g.rect(-720,-480*shutter,1440,960*shutter);g.clip();
    // Registration dots in the dark field and ruler marks along the carrier.
    g.fillStyle='#c9ead44c';
    for(let i=-15;i<=15;i++)for(let j=-10;j<=10;j++)g.fillRect(i*46-1,j*46-1,2,2);
    const open=ramp(.03,.95,t)*(1-ramp(3.58,4.43,t));
    path([-720*open,86,720*open,86],2,'#efeacf95');
    for(let i=-58;i<=58;i++){
      if(Math.abs(i)<4||Math.abs(i)>58*open)continue;
      g.fillStyle='#e6d7b999';g.fillRect(i*12-1,90,2,i%5?5:10);
    }
    sweeps(t);mast(t);
    for(const start of [.64,1.06,1.48,2.52])wave(t-start);
    g.restore();
    texture.needsUpdate=true;
    return texture;
  }
  return {paint};
}
