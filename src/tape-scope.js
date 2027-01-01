import * as T from 'three';
import {recording} from './content/modules/cane-peaks.js';

// Patch only this tape to a two-channel scope. The stereo path stays dry;
// the two analyser outputs never enter the loudspeaker circuit.
export function tapeScope(audio,screen,reduced){
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=480;
  const g=canvas.getContext('2d',{alpha:false}),art=new T.CanvasTexture(canvas);
  art.colorSpace=T.SRGBColorSpace;art.minFilter=T.LinearFilter;art.generateMipmaps=false;
  const u=screen.panel.material.uniforms;
  const saved={art:u.art.value,custom:u.custom.value,clarity:u.clarity.value};
  let ctx,input,split,live=false,active=false,peak=0,last=-1,stopped=false;
  const bands=[0,0],channels=[];
  // Each trace shows about 180 ms. A brief phosphor decay keeps quiet taps
  // legible without touching the playback gain or inventing motion.
  const bars=64,trail=[new Float32Array(bars),new Float32Array(bars)];
  try{
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    split=ctx.createChannelSplitter(2);
    for(let i=0;i<2;i++){
      const meter=ctx.createAnalyser();
      meter.fftSize=8192;split.connect(meter,i);
      channels.push({meter,data:new Float32Array(meter.fftSize)});
    }
    // If the browser denies Web Audio, leave the native element alone and
    // use this recording's saved envelope against its actual playhead.
    const attach=()=>{
      if(stopped||live||ctx.state!=='running')return;
      input=ctx.createMediaElementSource(audio);
      input.connect(ctx.destination);input.connect(split);live=true;
    };
    if(ctx.state==='running')attach();else ctx.resume().then(attach).catch(()=>{});
  }catch{}
  function trace(i,elapsed){
    const y=150+i*166,samples=channels[i]?.data;
    if(live)channels[i].meter.getFloatTimeDomainData(samples);
    let maximum=0;
    g.beginPath();
    const fade=Math.exp(-elapsed*13);
    for(let j=0;j<bars;j++){
      let value=0;
      if(live){
        const at=128*j;
        for(let k=at;k<at+128;k++)value=Math.max(value,Math.abs(samples[k]));
      }else{
        const track=recording.tracks[i];
        const p=audio.currentTime/recording.seconds*(track.length-1)+(j+1-bars)/4;
        if(p>=0)value=track[Math.round(p)]||0;
      }
      const measured=1-Math.exp(-value*(live?20:4));
      const amount=trail[i][j]=Math.max(measured,trail[i][j]*fade);
      maximum=Math.max(maximum,amount);
      const x=68+j*8,h=Math.max(1,amount*62);
      g.moveTo(x,y-h);g.lineTo(x,y+h);
    }
    bands[i]=Math.max(maximum,bands[i]*Math.exp(-elapsed*3.8));
    g.lineWidth=5;g.shadowColor='#5dff99';g.shadowBlur=7;
    g.strokeStyle='#b1ffbe';g.stroke();g.shadowBlur=0;
    for(let j=0;j<48;j++){
      g.fillStyle=j===Math.floor(47*bands[i])?'#ffe098':j/48<maximum?(j<38?'#7ec890':'#f9b578'):'#223d34';
      g.fillRect(63+j*10.7,y+70,8,9);
    }
  }
  function draw(now,elapsed){
    g.fillStyle='#081c1b';g.fillRect(0,0,640,480);
    g.fillStyle='#183a30';
    for(let j=0;j<=16;j++)g.fillRect(64+j*32,80,1,309);
    for(const y of [150,316]){
      for(let j=-2;j<=2;j++)g.fillRect(64,y+j*31,512,1);
      g.fillStyle='#65876c';g.fillRect(64,y,512,2);g.fillStyle='#183a30';
    }
    if(active){trace(0,elapsed);trace(1,elapsed);}
    else{bands.fill(0);trail.forEach(line=>line.fill(0));}
    peak=Math.max(...bands);
    const t=Math.floor(audio.currentTime),pad=x=>String(x).padStart(2,'0');
    g.fillStyle='#e3dfb4';g.font='bold 27px monospace';
    g.fillText('CH 04   /   FIELD',66,65);
    g.fillText((active?'▶ ':audio.ended?'■ ':'Ⅱ ')+pad(Math.floor(t/60))+':'+pad(t%60),445,65);
    g.fillStyle='#b4ddac';g.fillText('L',33,159);g.fillText('R',33,325);
    g.font='bold 21px monospace';g.fillText('STEREO',68,431);
    g.fillText('−30    −20    −10     0    +3',218,431,348);
    last=now;art.needsUpdate=true;
  }
  return {screen,
    resume(){if(ctx?.state==='suspended')ctx.resume().catch(()=>{});},
    render(){
      if(audio.muted||stopped)return;
      const now=performance.now(),running=!audio.paused&&!audio.ended&&audio.readyState>=2;
      if(last<0||active!==running||running&&now-last>=(reduced?110:32)){
        active=running;draw(now,(now-last)/1000);
      }
      u.art.value=art;u.custom.value=1;u.clarity.value=.96;u.power.value*=1.14+.12*peak;
    },
    state(){return {active,peak,bands:[...bands],time:audio.currentTime,live};},
    release(){
      stopped=true;
      if(u.art.value===art)for(const [key,v] of Object.entries(saved))u[key].value=v;
      art.dispose();input?.disconnect();split?.disconnect();ctx?.close().catch(()=>{});
    }
  };
}
