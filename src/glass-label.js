import * as T from 'three';
import {tr} from './locale.js';

const captions={'PLAY GAME':'试玩','START IDENT':'多屏联播','STOP IDENT':'停止联播','STATIC / HIVE':'电流 / 蜂群',WATCH:'观看',COMPARE:'对比',LISTEN:'收听',ENTER:'进入',TUNE:'换台',REVISIT:'重看',REWIND:'倒带',SELECT:'选择',PLAY:'播放',START:'开始'};

// One shared OSD texture, bound only to the current tube. Use the same UVs as
// the picture so the lettering follows the glass, scan lines and reflections.
export function makeGlassLabel(){
  const raster=document.createElement('canvas');
  raster.width=768;raster.height=576;
  const pen=raster.getContext('2d');
  const plate=new T.CanvasTexture(raster);
  plate.colorSpace=T.SRGBColorSpace;
  plate.minFilter=T.LinearFilter;plate.generateMipmaps=false;
  let current,key='',startAt=0;
  function drawTitle(d,label,mode,scale,ink){
    const onArcade=d.id==='field-west-screen';
    pen.clearRect(0,0,768,576);
    pen.save();
    const symbol=label==='COMPARE'?'◧':mode==='control'||d.config.type==='recall'?'↻':label==='LISTEN'?'♪':'▶';
    const localized=tr(label,captions[label]??label);
    const chinese=localized!==label;
    label=localized;
    pen.font=chinese?'700 49px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif':'bold 50px "Courier New",monospace';
    if(chinese&&'letterSpacing' in pen)pen.letterSpacing='4px';
    const tw=pen.measureText(label).width,total=tw+50;
    // The nine small security monitors already carry a camera ID at the top.
    const security=d.id.startsWith('field-glass-');
    const magnify=security?2.35:onArcade?1.04:Math.max(.91,Math.min(1.55,1.2/(d.screen.width||1)));
    const header=['room','camera','phones','receiver','scope','cane','about'].includes(d.config.display?.art);
    const ratio=header?Math.min(1.25,346/total,scale*1.04):Math.min(612/total,magnify*scale);
    const right=onArcade||security?384+total*ratio*.5:696;
    pen.translate(right-total*ratio,onArcade?495:security?456:header?85:41+42*ratio);
    pen.scale(ratio,ratio);
    if(security){
      const shade=pen.createRadialGradient(total*.5,-17,15,total*.5,-17,total*.79);
      shade.addColorStop(0,'rgba(13,8,5,.74)');
      shade.addColorStop(.54,'rgba(13,8,5,.56)');
      shade.addColorStop(1,'rgba(13,8,5,0)');
      pen.save();
      pen.translate(0,-17);pen.scale(1,.45);pen.translate(0,17);
      pen.fillStyle=shade;
      pen.fillRect(-total,-total,3*total,2*total);
      pen.restore();
    }
    pen.shadowColor='rgba(12,6,2,.97)';pen.shadowOffsetY=3;pen.shadowBlur=onArcade?6:9;
    pen.strokeStyle='rgba(19,11,4,.95)';pen.lineWidth=onArcade?6:8;
    pen.lineJoin='round';pen.strokeText(label,50,0);
    pen.shadowColor='rgba(255,211,151,.6)';pen.shadowOffsetY=0;pen.shadowBlur=onArcade?8:3;
    pen.fillStyle=ink;pen.fillText(label,50,0);
    pen.shadowColor='rgba(23,12,3,.85)';pen.shadowBlur=6;pen.shadowOffsetY=3;
    pen.fillStyle=mode==='control'?'#b2e1c9':'#ffca7e';
    if(symbol==='▶'){
      pen.beginPath();pen.moveTo(4,-34);pen.lineTo(33,-18);pen.lineTo(4,-2);
      pen.closePath();pen.stroke();pen.fill();
    }else{pen.font='bold 42px sans-serif';pen.strokeText(symbol,0,-2);pen.fillText(symbol,0,-2);}
    pen.restore();
    plate.needsUpdate=true;
  }

  return (next,label,type,look,time,reduced)=>{
    const u=next?.screen.panel.material.uniforms;
    if(current!==u){
      if(current){
        current.legendLight.value=0;
        current.legendPlate.value=null;
      }
      current=u;
      key='';
    }
    if(!u)return;
    const id=[label,type,look.tagScale,look.glassText,tr('en','zh')].join('/');
    if(id!==key){
      drawTitle(next,label,type,look.tagScale,look.glassText);
      key=id;startAt=time;u.legendPlate.value=plate;
    }
    const age=(time-startAt)*12;
    u.legendLight.value=reduced?1:Math.min(1,age)*(age<1.3?1.08:1);
  };
}
