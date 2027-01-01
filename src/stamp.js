import * as T from 'three';
import {rayScale} from './optical-map.js';
import {makeGlassLabel} from './glass-label.js';
import {labelStyle} from './hover-style.js';
import {tr} from './locale.js';

const legends={
  'PAN / RAIN':'平底锅 / 雨','UMBRELLA / GRASS':'伞 / 草丛','CLOTH / PULSE':'衣料 / 心跳','STATIC / HIVE':'电流 / 蜂群',
  'PICK UP':'拿起',INSPECT:'查看',PLAY:'播放',STOP:'停止',PAUSE:'暂停',
  'PLAY  78':'播放  78 转','PLAY  33⅓':'播放  33⅓ 转',
  'DRAG TO WIND':'拖动卷片',WIND:'卷片',RETRY:'重试',CAMP:'营地录音',
  'SEND PULSE':'发送脉冲','STOP PULSE':'停止脉冲',RESET:'复位',
  SLIDES:'放映幻灯片',HOLD:'定格',LISTEN:'收听',MUTE:'静音',TUNE:'调频',
  'VIEW FILE':'查看资料',SELECT:'选择'
};
const icons={print:'✛',watch:'▶',take:'✛',control:'↻',replay:'↶'};
export function makeStamp(hint){
  const glass=makeGlassLabel();
  const m=new T.Matrix4(),box=new T.Box3(),xy=new T.Vector2();
  const icon=document.createElement('i'),word=document.createElement('b');
  hint.append(icon,word);
  let last=null,enter=0,exit=null,key='',width=0,height=0;
  function timing(next,time,settings,reduced,valid){
    if(next){
      if(next!==last||exit!==null){enter=time;key='';}
      exit=null;last=next;
    }else{
      exit??=time;
      if(!valid||!settings.trail||reduced||time-exit>=settings.trail)last=null;
    }
    const age=time-enter;
    const strength=!reduced&&next?settings.punch:0;
    return {device:last,alpha:last?(next?1:Math.max(0,1-(time-exit)/settings.trail)**1.5):0,
      strike:strength*Math.max(0,1-age/.23)**2,
      reveal:strength*Math.max(0,1-age/.14)};
  }
  function label(device,txt,type,look,x,y,dragging,camera,lens,time,reduced){
    const style=look.hints&&!dragging?labelStyle(device):null;
    glass(style==='glass'?device:null,txt,type,look,time,reduced);
    hint.hidden=!style||style==='glass';
    if(hint.hidden){key='';return;}
    const color=type==='replay'?look.replay:style==='paper'?look.paperText:look.dialText;
    txt=tr(txt,legends[txt]??txt);
    const id=[device.id,txt,style,color,look.tagScale,innerWidth].join('/');
    if(key!==id){
      key=id;hint.dataset.label=style;
      word.style.fontFamily=tr('', '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif');
      word.style.letterSpacing=tr('', '.13em');
      icon.textContent=device.config.projector?'↔':type==='replay'&&device.running?'■':icons[type];word.textContent=txt;
      hint.style.setProperty('--text',color);
      hint.style.setProperty('--tag',look.tagScale);
      hint.classList.remove('stamped');width=hint.offsetWidth;height=hint.offsetHeight;
      hint.classList.add('stamped');
    }
    // Park the label just beyond the glass or the moving part. A small
    // horizontal follow keeps the paper close without crossing subtitles.
    m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    box.copy(device.glassBounds??device.bounds).applyMatrix4(m);
    const cx=.5*(box.min.x+box.max.x);
    const projectY=ny=>.5*innerHeight*(1-ny/rayScale(xy.set(cx,ny),camera.aspect,lens));
    const upper=projectY(box.max.y)-height-10, lower=projectY(box.min.y)+10;
    const anchor=.5*innerWidth*(1+cx);
    const tx=anchor+.34*(x-anchor)+Math.min(70,(box.max.x-box.min.x)*innerWidth*.09)-width*.36;
    const ty=lower+height+15<innerHeight?lower:upper>10?upper:y+24;
    hint.style.left=Math.round(Math.max(9,Math.min(tx,innerWidth-width-10)))+'px';
    hint.style.top=Math.round(Math.max(9,Math.min(ty,innerHeight-height-10)))+'px';
  }
  return {timing,label};
}
