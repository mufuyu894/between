import {asset} from './assets.js';

// A contact print of the two people in the middle of THE WALL's four-way shot.
// 7.200–15.117 s, sampled at 12 fps. See tools/wind_frames.swift.
// Each frame, including the gate weave, has one appearance in both directions.
const columns=8, count=96, w=352, h=208, edge=28;
export function makeStrip(){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h+2*edge;
  const ctx=canvas.getContext('2d',{alpha:false});
  const print=new Image();
  const corners=ctx.createRadialGradient(w/2,132,60,w/2,132,216);
  corners.addColorStop(0,'#27140b00');
  corners.addColorStop(.72,'#26130815');
  corners.addColorStop(1,'#1309079c');
  let last=-1, wanted=0, loaded=false;

  function draw(index,light=0){
    wanted=((Math.round(index)%count)+count)%count;
    const stamp=wanted*13+light;
    if(!loaded || stamp===last)return false;
    const i=wanted;
    const weave=(i*31%17)<3?-1:(i*11%13)<2?1:0;
    ctx.fillStyle='#160f0c';ctx.fillRect(0,0,w,canvas.height);
    ctx.drawImage(print,(i%columns)*w,Math.floor(i/columns)*h,w,h,0,edge+weave,w,h);
    // The source already has strong grain. Retain the grain and leave the
    // scan lines to the existing CRT, with a little amber light at the gate.
    ctx.fillStyle='rgba(125,63,15,'+(.035+(i*47%19)*.002)+')';
    ctx.fillRect(0,edge+weave,w,h);
    if(i%31<4){
      ctx.fillStyle='#fff5d24d';
      ctx.fillRect(49+Math.floor(i/31)*103+weave,edge+weave,1,h);
    }
    ctx.fillStyle=corners;ctx.fillRect(0,0,w,canvas.height);
    ctx.fillStyle='#f7d4a0';ctx.font='bold 16px "Courier New", monospace';
    ctx.fillText('TAKE 03',35,22);
    ctx.fillText('F '+String(i+1).padStart(3,'0'),w-85,22);
    if(light){
      // The lamp, frame counter and perforations stay inside the glass.
      const base=canvas.height-14;
      ctx.save();
      ctx.globalAlpha=light/12;
      ctx.fillStyle='#9becd6';
      ctx.shadowColor='#26e4ca';
      ctx.shadowBlur=3;
      ctx.fillText('F '+String(i+1).padStart(3,'0'),w-85,22);
      for(let n=0;n<32;n++){
        ctx.globalAlpha=light/12*(n===Math.floor(i/3)?1:.44);
        ctx.fillRect(30+n*9.3,base-5,5,4);
      }
      ctx.globalAlpha=light/12;
      ctx.fillStyle='#fff8d4';
      ctx.fillRect(29+289*i/(count-1),base-10,6,11);
      ctx.restore();
    }
    last=stamp;
    return true;
  }
  const ready=new Promise((resolve,reject)=>{
    const fail=()=>reject(new Error('Cannot load THE WALL contact print'));
    print.onerror=fail;
    print.onload=()=>{
      if(print.naturalWidth!==columns*w || print.naturalHeight!==count/columns*h)return fail();
      loaded=true;draw(wanted);resolve();
    };
    print.decoding='async';
    print.src=asset('content/channels/wind-frames.jpg');
  });
  return {canvas,ready,count,draw};
}
