import {deviceInspector} from './device-inspector.js';

const colors={watch:'观看',control:'原地操作',take:'拿取',replay:'重播'};
const lettering={glassText:'屏内',dialText:'茶色窗',paperText:'纸签'};
const colorKeys=[...Object.keys(colors),...Object.keys(lettering)];
const fieldNames={
  enabled:'显示轮廓',width:'线宽 · px',opacity:'亮度',coverage:'覆盖长度',glow:'柔光',
  lift:'物体提亮',punch:'入场力度',trail:'离开残留 · ms',wobble:'抖动幅度 · px',
  inkRate:'每秒重绘次数',pressure:'笔压变化',breakup:'断笔程度',secondPass:'第二笔浓度',
  spacing:'双线间距 · px',hints:'文字提示',tagScale:'标签尺寸',
  drag:'拖动灵敏度',coast:'卷盘惯性',sound:'机械声',spotlight:'传递追光',
  backdrop:'Backdrop',navSpeed:'Nav speed',flight:'Time trim',range:'Side limit',
  horizontal:'Side gain',minTime:'Min sec',maxTime:'Max sec',settle:'Settle sec'
};
const lightInk={
  width:1.6,opacity:.88,coverage:.43,glow:.32,wobble:1.3,inkRate:6,
  pressure:.40,breakup:.17,secondPass:.36,spacing:2.6,lift:.10,punch:.12,trail:.055,tagScale:.9,
  watch:'#ffc18d',control:'#86e4d2',take:'#ffdf7d',replay:'#ff9279',
  glassText:'#f8e8ce',dialText:'#efc690',paperText:'#514333'
};
const markerInk={
  width:3.6,opacity:.98,coverage:.90,glow:.12,wobble:2.6,inkRate:8,
  pressure:.64,breakup:.34,secondPass:.82,spacing:4.2,lift:.52,punch:.72,trail:.135,tagScale:1,
  watch:'#ffb532',control:'#64ffe2',take:'#fff332',replay:'#ff725e',
  glassText:'#fff3d4',dialText:'#ffd497',paperText:'#3d3022'
};
const heavyInk={
  width:5.8,opacity:1,coverage:.98,glow:.06,wobble:3.7,inkRate:9,
  pressure:.77,breakup:.43,secondPass:.94,spacing:6.4,lift:.70,punch:.92,trail:.195,tagScale:1.13,
  watch:'#ff9530',control:'#40ffbe',take:'#ffff04',replay:'#ff503f',
  glassText:'#fff9df',dialText:'#ffdf9d',paperText:'#2a2118'
};
export const inkPresets={'轻描':lightInk,'马克笔':markerInk,'浓墨':heavyInk};
export const defaults = {
  outline:{enabled:1,...markerInk,hints:1},
  projector:{drag:1,coast:.55,sound:.45,spotlight:0},
  show:{panorama:1,rate:1,bounce:1,gain:1,transmit:1,tempo:1,powerOn:1,bootTime:5.95,optics:1,curve:.052,fringe:.87},
  browse:{glide:1,grab:1,flight:1,range:.68,horizontal:1,navSpeed:1.57,minTime:.44,maxTime:1.62,ease:.68,settle:.1},
  camera:{x:-.02,y:.08,z:4.86,yaw:1.5,pitch:-1.5,fov:41,travel:5.3,scroll:2800,speed:1,damping:6.5,parallax:.80},
  light:{backdrop:1,ambient:.54,key:4.32,rim:.85,practical:1.08,exposure:1.00},
  signal:{strength:1.14,lines:.33,snow:.11,shift:.20,rgb:.37,flicker:.08},
  lens:{grain:.015,softness:.09,bloom:.43,dispersion:.27,distortion:-.15,warmth:.18,saturation:.87,vignette:.54},
  enter:{duration:1.20,framing:.88,glitch:.58},
};
const fields={
  outline:{
    enabled:[0,1,1],width:[.5,10,.1],opacity:[0,1,.01],coverage:[.12,1,.01],glow:[0,1,.01],
    lift:[0,1,.01],punch:[0,1,.01],trail:[0,.45,.005],wobble:[0,6,.1],inkRate:[0,12,1],
    pressure:[0,1,.01],breakup:[0,1,.01],secondPass:[0,1,.01],spacing:[0,10,.1],
    hints:[0,1,1],tagScale:[.7,1.6,.01]
  },
  projector:{drag:[.35,2,.01],coast:[0,1,.01],sound:[0,1,.01],spotlight:[0,1,.01]},
  show:{panorama:[0,1,1],rate:[0,2,.05],bounce:[0,1,1],gain:[0,2.5,.05],transmit:[0,1,1],tempo:[.5,2.2,.05],powerOn:[0,1,1],bootTime:[1,9,.01],optics:[0,1,1],curve:[0,.11,.001],fringe:[0,2,.05]},
  browse:{glide:[.4,1.8,.02],grab:[.5,1.5,.01],flight:[.65,1.38,.01],range:[0,1.15,.01],horizontal:[.1,2,.01],navSpeed:[.5,3,.01],minTime:[.2,.8,.01],maxTime:[.82,4,.01],ease:[0,1,.01],settle:[0,.4,.01]},
  camera:{x:[-1,1,.01],y:[-1,1,.01],z:[2.6,6,.01],yaw:[-15,15,.1],pitch:[-12,12,.1],fov:[28,62,.5],travel:[2,6,.05],scroll:[1500,5100,25],speed:[.65,1.5,.01],damping:[2,16,.1],parallax:[0,1.4,.01]},
  light:{backdrop:[0,1,.01],ambient:[0,2,.01],key:[0,7,.05],rim:[0,4,.05],practical:[0,5,.05],exposure:[.35,1.7,.01]},
  signal:{strength:[.1,2,.01],lines:[0,.7,.01],snow:[0,.65,.01],shift:[0,1,.01],rgb:[0,1,.01],flicker:[0,.55,.01]},
  lens:{grain:[0,.18,.001],softness:[0,1,.01],bloom:[0,.65,.01],dispersion:[0,1,.01],distortion:[-.45,.45,.01],warmth:[-.4,.65,.01],saturation:[.3,1.3,.01],vignette:[0,.7,.01]},
  enter:{duration:[.3,2.8,.05],framing:[.63,1,.01],glitch:[0,1,.01]},
};
const names={outline:'悬停轮廓 / Hover',projector:'放映机 / THE WALL',show:'On air / Phase 06.5',browse:'Browse / navigation',camera:'Camera & response', light:'Lighting', signal:'CRT signal', lens:'Post-processing', enter:'Screen entry'};
const pref='resolution.analog-tower.preferences.';
const key=pref+'0814';
const previous=['078','077','076','075','074','065','064'];
const copyDefaults=()=>JSON.parse(JSON.stringify(defaults));

// Treat browser storage and imported JSON exactly like the same panel inputs.
export function applySettings(settings,source){
  let count=0;
  for(const [group,values] of Object.entries(fields))for(const [name,[min,max,step]] of Object.entries(values)){
    const value=source?.[group]?.[name];
    if(!Number.isFinite(value))continue;
    const clamped=Math.max(min,Math.min(max,value));
    // Keep pre-existing camera and scene values intact, including sub-step positions.
    settings[group][name]=(group==='outline'||group==='projector'||step===1)
      ? Number((min+Math.round((clamped-min)/step+1e-9)*step).toFixed(4))
      : clamped;
    count++;
  }
  for(const name of colorKeys){
    const value=source?.outline?.[name];
    if(typeof value==='string'&&/^#[\da-f]{6}$/i.test(value)){
      settings.outline[name]=value.toLowerCase();count++;
    }
  }
  return count;
}
function readKey(name){
  try{return JSON.parse(localStorage.getItem(name));}catch{return null;}
}
export function previousOutline(){
  for(const version of previous){
    const saved=readKey(pref+version);
    const old={outline:{enabled:1,...lightInk,hints:1}};
    if(applySettings(old,{outline:saved?.outline}))return old.outline;
  }
  return null;
}
export function getSettings(){
  const settings=copyDefaults();
  if(applySettings(settings,readKey(key)))return settings;
  // Borrow an earlier setup, and only write the current edition's key.
  for(const v of ['0813','0812','0811','087','086','085']){
    if(applySettings(settings,readKey(pref+v))){
      if(settings.show.bootTime===3.24)settings.show.bootTime=defaults.show.bootTime;
      return settings;
    }
  }
  if(applySettings(settings,readKey(pref+'084')))return settings;
  if(applySettings(settings,readKey(pref+'083')))return settings;
  if(applySettings(settings,readKey(pref+'082')))return settings;
  if(applySettings(settings,readKey(pref+'080')))return settings;
  // Preserve the 07.7 pen, projector and scene. Obsolete sticker fills are ignored.
  if(applySettings(settings,readKey(pref+'078'))||applySettings(settings,readKey(pref+'077')))return settings;
  for(const version of previous){
    const saved=readKey(pref+version);
    if(!saved)continue;
    const {outline,projector,...scene}=saved;
    if(applySettings(settings,scene))return settings;
  }
  const old=readKey('resolution.analog-tower.phase01');
  if(old){
    const {light,signal,lens,outline,projector,...scene}=old;
    applySettings(settings,scene);
  }
  return settings;
}
export function saveSection(settings,group){
  const saved=getSettings();
  saved[group]={...settings[group]};
  localStorage.setItem(key,JSON.stringify(saved));
}
export function connectTuner(settings,onChange,deviceControls){
  const make=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
  const panel=make('aside'); panel.id='tuner'; panel.hidden=true;
  const title=make('div');title.className='tuner-title';
  const close=make('button','Close');close.onclick=()=>panel.hidden=true;
  const side=make('button','移到左侧');
  side.onclick=()=>{
    const left=panel.classList.toggle('tuner-left');
    side.textContent=left?'移到右侧':'移到左侧';
  };
  title.append(make('strong','Tower controls'),side,close);
  panel.append(title);
  const inputs=[];
  const preview=make('select');
  preview.setAttribute('aria-label','预览设备');
  const previewRow=make('label');previewRow.append(make('span','预览设备'),preview);
  let outlineGroup;
  const previewTargets=new Map();
  const previewOff=new Option('关闭预览','');
  const choosePreview=()=>{
    const devices=deviceControls.visibleInputs();
    const suggested=deviceControls.hover()??deviceControls.stationMain();
    previewTargets.clear();
    for(const d of devices)previewTargets.set(d.id,d);
    preview.replaceChildren(previewOff,...devices.map(d=>new Option(d.config.replay?'重播键 / '+d.id:d.id,d.id)));
    preview.value=devices.find(d=>d.id===suggested)?.id??devices[0]?.id??'';
  };
  for(const [group,values] of Object.entries(fields)){
    const details=make('details');
    details.open=group==='outline';
    details.append(make('summary',names[group]));
    if(group==='outline'){
      outlineGroup=details;
      details.id='outline-editor';
      details.append(previewRow);
      const presets=make('div');presets.className='ink-presets';
      for(const [label,ink] of Object.entries(inkPresets)){
        const btn=make('button',label);btn.type='button';
        const refresh=()=>btn.setAttribute('aria-pressed',String(
          Object.entries(ink).every(([name,val])=>settings.outline[name]===val)
        ));
        btn.onclick=()=>{
          // Keep the user's show/hide choices separate from the art presets.
          Object.assign(settings.outline,ink);
          inputs.forEach(sync=>sync());onChange('outline');
          details.querySelector('.tuner-status').textContent='预览「'+label+'」。保存轮廓后下次生效。';
        };
        refresh();inputs.push(refresh);
        details.addEventListener('input',refresh);presets.append(btn);
      }
      details.append(presets);
    }
    for(const [name,[min,max,step]] of Object.entries(values)){
      if(group==='outline'){
        const section={lift:'高亮与残留',wobble:'手绘动态',secondPass:'双层笔触',hints:'标签'}[name];
        if(section){
          const heading=make('div',section);
          heading.className='ink-section';details.append(heading);
        }
      }
      const label=make('label');
      const slider=make('input');slider.type='range';Object.assign(slider,{min,max,step});
      const binary=min===0&&max===1&&step===1;
      if(binary)slider.type='checkbox';
      slider.setAttribute('aria-label',fieldNames[name]||name);slider.name=name;
      const value=make('output');
      const refresh=()=>{
        if(binary){slider.checked=!!settings[group][name];value.value=slider.checked?'ON':'OFF';}
        else{
          slider.value=settings[group][name];
          const n=Number(slider.value);
          const percent=(group==='outline'||group==='projector')&&(max===1||name==='tagScale'||name==='drag');
          value.value=percent?Math.round(n*100)+'%':name==='trail'?String(Math.round(n*1000)):slider.value;
        }
      };
      refresh();inputs.push(refresh);
      slider.oninput=()=>{settings[group][name]=Number(binary?slider.checked:slider.value);refresh();onChange(group,name);};
      label.append(make('span',fieldNames[name]||name),slider,value);details.append(label);
    }
    if(group==='projector'){
      const note=make('p','传递追光设为 0% 即关闭，屏幕仍会逐台传递画面。左右拖动放映机可逐帧查看。');
      note.className='tuner-status';note.setAttribute('aria-live','polite');
      const buttons=make('div');buttons.className='tuner-actions';
      const save=make('button','保存放映机'),reset=make('button','重置放映机');
      save.onclick=()=>{
        try{saveSection(settings,group);note.textContent='放映机设置已保存。';}
        catch{note.textContent='浏览器禁止存储，可用 Export JSON 导出。';}
      };
      reset.onclick=()=>{
        Object.assign(settings.projector,defaults.projector);
        inputs.forEach(refresh=>refresh());onChange(group);
        note.textContent='已恢复默认值。保存后下次生效。';
      };
      buttons.append(save,reset);details.append(buttons,note);
    }
    if(group==='outline'){
      const motion=matchMedia('(prefers-reduced-motion: reduce)');
      const notice=make('p');notice.className='ink-note';
      const explain=()=>{
        const s=settings.outline;
        notice.textContent=motion.matches?'系统已开启减少动态效果，笔触保持静止。':
          !s.inkRate||!s.wobble?'静态预览 · 调高幅度与重绘次数即可恢复。':
          '停住鼠标也会重绘。重绘次数调至 0 可暂停。';
      };
      explain();inputs.push(explain);
      details.addEventListener('input',e=>{
        explain();
        if(e.target!==preview)message.textContent='实时预览中，保存后下次打开仍然有效。';
      });motion.addEventListener('change',explain);
      details.append(notice);
      for(const [paletteKeys,heading] of [[colors,'描边颜色'],[lettering,'提示字色']]){
        const caption=make('div',heading);caption.className='ink-section';
        const palette=make('div');palette.className='ink-palette';
        for(const [name,text] of Object.entries(paletteKeys)){
          const row=make('label'),input=make('input');
          input.type='color';input.name=name;input.setAttribute('aria-label',text+heading);
          const refresh=()=>{input.value=settings.outline[name];};
          refresh();inputs.push(refresh);
          input.oninput=()=>{settings.outline[name]=input.value;onChange(group,name);};
          row.append(input,make('span',text));palette.append(row);
        }
        details.append(caption,palette);
      }
      const reset=make('button','仅重置轮廓'),save=make('button','保存轮廓');
      reset.onclick=()=>{
        settings.outline={...defaults.outline};inputs.forEach(refresh=>refresh());
        onChange('outline');message.textContent='已恢复默认值。保存后，下次打开仍然有效。';
      };
      const message=make('p','先悬停再按 Shift+D，或在上方选择设备。');
      message.className='tuner-status';message.setAttribute('aria-live','polite');
      save.onclick=()=>{
        try{
          saveSection(settings,group);
          message.textContent='已保存在当前浏览器。';
        }catch{message.textContent='浏览器禁止存储，可用 Export JSON 导出。';}
      };
      const buttons=make('div');buttons.className='tuner-actions';buttons.append(save,reset);
      const restore=make('button','载入旧轮廓');
      restore.onclick=()=>{
        const old=previousOutline();
        if(!old){
          message.textContent='未找到同一浏览器下的旧轮廓。可从旧版导出再用 Import JSON 导入。';
          return;
        }
        Object.assign(settings.outline,old);inputs.forEach(refresh=>refresh());
        onChange('outline');message.textContent='已载入旧轮廓。保存后只会影响 08.14。';
      };
      buttons.append(restore);
      details.append(buttons,message);
    }
    if(group==='show'){
      const replay=make('button','Replay power-on');
      replay.className='replay-show';replay.onclick=()=>{if(deviceControls.replay())panel.hidden=true;};
      details.append(replay);
    }
    panel.append(details);
  }
  const actions=make('div');actions.className='tuner-actions';
  const status=make('p');status.className='tuner-status';status.setAttribute('aria-live','polite');
  const btn=(label,action)=>{const el=make('button',label);el.onclick=action;actions.append(el);};
  const copyJSON=()=>JSON.stringify(settings,null,2);
  btn('Save',()=>{try{localStorage.setItem(key,copyJSON());status.textContent='Saved in this browser.';}catch{status.textContent='Storage blocked. Export JSON instead.';}});
  btn('Reset',()=>{Object.assign(settings,copyDefaults());inputs.forEach(refresh=>refresh());onChange('all');status.textContent='Defaults restored. Save to persist.';});
  btn('Export JSON',()=>{const url=URL.createObjectURL(new Blob([copyJSON()],{type:'application/json'}));const a=make('a');a.href=url;a.download='Analog_Media_Tower_Config.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status.textContent='Config exported.';});
  const configFile=make('input');
  configFile.type='file';
  configFile.accept='.json,application/json';
  configFile.hidden=true;
  configFile.setAttribute('aria-label','Import saved tower settings');
  configFile.onchange=async()=>{
    const file=configFile.files[0];
    configFile.value='';
    if(!file)return;
    status.textContent='Reading configuration…';
    for(const b of actions.children)b.disabled=true;
    try{
      const imported=JSON.parse(await file.text());
      if(!applySettings(settings,imported))throw Error('No recognized values');
      inputs.forEach(refresh=>refresh());
      onChange('all');
      status.textContent='Configuration loaded. Save to persist.';
    }catch{
      status.textContent='Could not read this tower configuration.';
    }finally{
      for(const b of actions.children)b.disabled=false;
    }
  };
  btn('Import JSON',()=>configFile.click());
  const credits=make('details');
  credits.append(make('summary','Model credits'));
  const authors=make('p','VCR and Tape, Boombox and CRT Television by ');
  const creator=make('a','vinish.dev');
  creator.href='https://vinish.dev/free-3d-models/retro-tech';creator.target='_blank';creator.rel='noopener';
  const license=make('a','CC BY 4.0');
  license.href='https://creativecommons.org/licenses/by/4.0/';license.target='_blank';license.rel='noopener';
  authors.append(creator,' · ',license,'. Loose accessories removed and cabinet materials adapted.');
  credits.append(authors,make('p','Other models by Poly Haven and Mint · CC0 1.0.'));
  panel.append(actions,status,configFile);
  if(deviceControls)panel.append(deviceInspector(deviceControls));
  panel.append(credits);
  document.body.append(panel);
  deviceControls.attachInspector?.(panel,title,(camera,range)=>{
    applySettings(settings,{camera,browse:{range}});
    inputs.forEach(refresh=>refresh());onChange('camera');
  });
  const open=()=>{panel.hidden=false;};
  if(new URLSearchParams(location.search).has('debug'))open();
  addEventListener('keydown',e=>{if(!e.target.closest?.('input[type=text],input[type=search],textarea')&&e.code==='KeyD' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.repeat) panel.hidden=!panel.hidden;});
  // Pin a drawing target only. It must never become the click or media target.
  let editing=false;
  return ready=>{
    if(!ready||panel.hidden||!outlineGroup.open){editing=false;return null;}
    if(!editing){choosePreview();editing=true;}
    const pinned=previewTargets.get(preview.value);
    return pinned?.config.enabled&&pinned.cabinet.visible?pinned:null;
  };
}
