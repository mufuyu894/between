import * as T from 'three';

// A live X/Y trace. The take-up shaft drives the phase. The two levels are
// the same ballistically damped values that move the physical meter needles.
export function createEchoPrint(){
  let canvas,ctx,map,frame=-1,t=0,prev=-1,peak=0;
  const tau=Math.PI*2;
  function initialize(){
    canvas=document.createElement('canvas');canvas.width=960;canvas.height=640;
    ctx=canvas.getContext('2d',{alpha:false});
    ctx.scale(.8,.8);
    map=new T.CanvasTexture(canvas);map.generateMipmaps=false;
    map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;
  }
  function paint(now,dt,drive,rate,reduced){
    if(!canvas)initialize();
    const shaft=drive?.reels[1].rotation.z??0;
    if(prev===-1)prev=shaft;
    t+=Math.abs(shaft-prev)*rate*(reduced?.35:.86);
    prev=shaft;
    const input=drive?.envelopes??[.2,.1];
    peak+=(input[0]*.6+input[1]*.4-peak)*(1-Math.exp(-dt*8));
    if(frame!==-1&&(now-frame<1/22||!rate))return map;
    frame=now;
    const g=ctx;
    const a=g.createRadialGradient(492,337,12,500,332,418);
    a.addColorStop(0,'#4e3d30');a.addColorStop(.34,'#19342f');a.addColorStop(1,'#08151d');
    g.fillStyle=a;g.fillRect(0,0,1200,800);
    g.fillStyle='#9dc8ac34';
    for(let x=0;x<1200;x+=24)for(let y=0;y<800;y+=24)g.fillRect(x-8,y,1.65,1.65);
    g.fillStyle='#99c1a47d';
    for(let x=0;x<1200;x+=6)g.fillRect(x,330,1.1,x%60===0?7:2);
    g.save();g.globalCompositeOperation='lighter';
    // Run a ribbon from the left scope, through the principal tube to the
    // tally set at the right. Two out-of-phase bands follow the needles.
    for(let j=0;j<22;j++){
      g.lineWidth=j===9?2.2:.9;g.strokeStyle=j===9?'#7c9a76':'#54877180';
      g.beginPath();
      for(let x=0;x<1200;x+=3){
        const y0=327-46*Math.exp(-((x-235)**2)/13000);
        const axis=(24+41*peak)*Math.sin(.014*x-2*t+j*.123);
        const taper=1-Math.exp(-((x-500)**2)/16000);
        const ph=x*.064+Math.sin(x*.016+t)*1.7+t*2.9;
        g.lineTo(x,y0+taper*(axis*Math.sin(ph+j*.064)+(j-10.5)*2.4*Math.sin(x*.023+t)));
      }
      g.stroke();
    }
    g.translate(500,334);
    for(let i=0;i<144;i++){
      const v=i*tau/144,r=i%12===0?94:i%3===0?89:86;
      g.strokeStyle=i%12===0?'#efc78a':'#906f4b';g.lineWidth=1;
      g.beginPath();g.moveTo(85*Math.cos(v),85*Math.sin(v));g.lineTo(r*Math.cos(v),r*Math.sin(v));g.stroke();
    }
    for(let j=0;j<19;j++){
      g.strokeStyle=j===0?'#dca463':'#a0582f81';
      g.lineWidth=j===0?2.2:1;
      const phi=t+j*.065;
      g.beginPath();
      for(let i=0;i<=284;i++){
        const a=i*tau/284;
        const r=47+12*Math.cos(3*a+phi*1.29)+peak*11*Math.sin(8*a-phi*3.1)+j*.74;
        const az=a+.12*Math.sin(5*a+phi);
        g.lineTo(r*Math.cos(az)+8*Math.sin(2*a+phi*2),r*Math.sin(az)*.90+7*Math.cos(4*a-phi));
      }
      g.stroke();
    }
    g.restore();
    for(let k=0;k<2;k++){
      for(let i=0;i<25;i++){
        g.fillStyle=i/25<input[k]?i>18?'#e99661':'#acdabc':'#25474a';
        g.fillRect(719+i*7,558+k*31,5,19);
      }
    }
    g.fillStyle='#abc6a7';g.font='16px monospace';g.fillText('L',697,574);g.fillText('R',697,605);
    map.needsUpdate=true;return map;
  }
  return {paint,inspect:()=>({phase:t,peak,frame})};
}
