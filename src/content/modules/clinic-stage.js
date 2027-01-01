import {scenery} from './clinic-scene.js';
import {clipFPS,panFrames,cloudFrames} from './clinic-art.js';

const left=-151.5,top=5.65,span=16.4,depth=7.2,px=160;
export const sourceX=-143.53;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// Precompose the static stage once. Decode one atlas at a time and keep only
// the visible rectangles. The Unity background is the sole flipped sprite.
async function compose(load,disposed){
  const set=[...scenery,['sheet160241.png',[1232,1686,715,212],sourceX,.16,1,2.94,.87,3,3,0]];
  const stage=document.createElement('canvas');
  stage.width=span*px;stage.height=depth*px;
  const bg=stage.getContext('2d');
  const tiles=[];
  for(const name of new Set(set.map(s=>s[0]))){
    if(disposed())return;
    const img=await load(name);
    set.forEach(([file,rect,x,y,z,w,h,layer,order,flip],i)=>{
      if(file!==name)return;
      const tile=i?document.createElement('canvas'):stage;
      if(i){tile.width=Math.round(px*w);tile.height=Math.round(px*h);}
      const c=tile.getContext('2d');
      const u=px*(x-left-w/2),v=px*(top-y-h/2);
      c.save();
      if(flip){c.translate(i?tile.width:u*2+w*px,0);c.scale(-1,1);}
      c.drawImage(img,...rect,i?0:u,i?0:v,w*px,h*px);
      c.restore();
      if(i)tiles[i]=[tile,u,v];
    });
    img.removeAttribute('src');
  }
  tiles.forEach(t=>bg.drawImage(...t));
  return stage;
}

export async function stagePlayer(canvas,url,disposed){
  async function load(name){
    const im=new Image();im.src=url(name);await im.decode();return im;
  }
  const [scene,pan,cloud,choices,...walk]=await Promise.all([
    compose(load,disposed),load('pan.png'),load('cloud.png'),load('choices.png'),
    ...Array.from({length:16},(_,i)=>load('walk/'+String(i).padStart(2,'0')+'.png'))]);
  const ctx=canvas.getContext('2d',{alpha:false});
  let start=left,scale=1;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(s,t){
    const ratio=Math.min(1.6,devicePixelRatio,1950/Math.max(1,canvas.clientWidth));
    const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
    const calibrating=s.phase==='tune',cloudy=calibrating||s.phase==='won';
    scale=Math.max(w/span,h/depth);
    const size=w/scale,high=h/scale;
    const lead=clamp(s.x+.19*size,left+size/2,left+span-size/2);
    const focus=calibrating?sourceX+size*(size<6 ? .095 : .14):lead;
    start=clamp(focus-size/2,left,left+span-size);
    const Y=clamp(.5*(depth-high)+.38,0,depth-high);
    ctx.drawImage(scene,(start-left)*px,Y*px,size*px,high*px,0,0,w,h);
    ctx.save();
    ctx.scale(scale,scale);
    ctx.translate(-start,top-Y);
    const frame=(frames,fps)=>frames[Math.floor(t*fps)%frames.length];
    const sizeCloud=.78+Math.min(1.2,s.values[0]*.55);
    if(cloudy){
      const f=frame(cloudFrames,clipFPS*(.3+.54*s.values[1]));
      ctx.drawImage(cloud,...f,sourceX-sizeCloud/2,-.65-1.22*sizeCloud,sizeCloud,1.22*sizeCloud);
    }else{
      const f=frame(panFrames,clipFPS);
      ctx.drawImage(pan,...f,sourceX-.91,-.52-1.84*f[3]/f[2],1.84,1.84*f[3]/f[2]);
    }
    ctx.save();
    ctx.translate(s.x,.42);ctx.scale(s.face,1);
    ctx.fillStyle='#291c1575';ctx.beginPath();ctx.ellipse(0,0,.55,.075,0,0,7);ctx.fill();
    ctx.drawImage(walk[Math.floor(s.stride)%walk.length],-.89,-3.07,1.92,3.2);
    ctx.restore();
    if(s.listening&&!cloudy){
      const k=clamp(1-Math.abs(s.x-sourceX)/7,.16,1);
      ctx.translate(sourceX+.24,-.93);
      ctx.strokeStyle='#fff7cb';ctx.shadowColor='#ffe9a7';ctx.shadowBlur=5;
      for(let i=0;i<4;i++){
        const phase=reduced?i/4:(t*.78+i/4)%1;
        ctx.beginPath();ctx.lineWidth=.018;ctx.globalAlpha=k*(1-phase)*.95;
        for(let j=0;j<=90;j++){
          const a=j*Math.PI/45;
          const radius=.57+phase*.85+.04*Math.sin(a*6+(reduced?0:t*7)+i);
          ctx.lineTo(Math.cos(a)*radius,Math.sin(a)*radius);
        }
        ctx.closePath();ctx.stroke();
      }
    }
    ctx.restore();
  }
  return {draw,choices,worldX:x=>start+x*canvas.width/scale};
}
