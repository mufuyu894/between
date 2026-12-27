import * as T from 'three';

// A frame sheet from the original 10 s film keeps the routed signal independent
// of the broadcast decoder and allows deterministic pause / resume in local files.
const atlases=new Map();
export function createTransportFeed(url){
  if(!atlases.has(url))atlases.set(url,new Image());
  const strip=atlases.get(url);
  const canvas=document.createElement('canvas');canvas.width=224;canvas.height=168;
  const context=canvas.getContext('2d',{alpha:false});
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  let last=-1,time=0,active=false;
  const rate=12,columns=12,frames=120;
  return {
    play(on){
      if(on&&!strip.src)strip.src=url;
      active=on;
    },
    update(dt,visible=true){
      if(!strip.naturalWidth)return;
      if(active)time+=dt;
      if(!visible)return;
      const frame=Math.floor(time*rate)%frames;
      if(frame===last)return;
      const x=frame%columns*canvas.width;
      const y=Math.floor(frame/columns)*canvas.height;
      context.drawImage(strip,x,y,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
      texture.needsUpdate=true;last=frame;
    },
    get frame(){return last>=0?texture:null;},
    get index(){return last;},
    get time(){return time;},
    get ready(){return strip.naturalWidth>0;},
    get paused(){return !active;},
  };
}
