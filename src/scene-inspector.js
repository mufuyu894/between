import * as T from 'three';
import {atDepth,owners,railX,route} from './stack-layout.js';
import {programmes,numberOf} from './content/catalog.js';
import {rayScale} from './optical-map.js';

const models={
  hotel81:['Wide Vision hotel TV','BETWEEN 08.1','404 宽屏电视 木壳 16:9'],
  headphones:['Stereo headphones','BETWEEN 07.6','头戴耳机'],
  key:['Hotel key 404','BETWEEN 07.6','旅馆钥匙'],
  cd:['CD-R / The Wall','BETWEEN 07.6','光盘盒'],
  gramophone:['Hotel gramophone','BETWEEN 07.6','留声机'],
  turntable:['Belt drive turntable','BETWEEN 07.6','黑胶唱片机'],
  walnut64:['Walnut console TV','BETWEEN 06.4','电视 木壳 旋钮'],
  ivory64:['Portable monochrome receiver','BETWEEN 06.4','电视 便携 象牙白'],
  studio64:['Broadcast colour monitor','BETWEEN 06.4','电视 彩监'],
  dial64:['Tabletop radio','BETWEEN 06.4','收音机 短波'],
  video64:['Domestic video recorder','BETWEEN 06.4','录像机 VHS'],
  amp64:['Stereo amplifier','BETWEEN 06.4','功放 指针'],
  cloth64:['Fabric front loudspeaker','BETWEEN 06.4','音箱 织物'],
  cone64:['Three-way speaker','BETWEEN 06.4','扬声器 音箱'],
  cass64:['Portable cassette radio','BETWEEN 06.4','便携 收录机'],
  arcade:['Countertop CRT arcade','Mint / BETWEEN conversion','街机 耳机 arcade'],
  twin:['Retro Boombox','Mint','收音机 收录机'],
  walkman:['Portable Cassette Player','Mint','随身听 磁带机'],
  projector:['8mm Film Projector','Poly Haven via Mint','电影 放映机 8mm'],
  box:['Television 02','Poly Haven / Benny Weimer','电视 crt tv'],
  wood:['Television 01','Poly Haven / Gabriel Radić','电视 crt tv 木壳'],
  radio:['Vintage Radio Transceiver','Poly Haven / Mateusz Sadek','收音机 电台 tuner'],
  'vintage-speaker':['Radio speaker','Poly Haven / Mateusz Sadek','音箱 扬声器 speaker'],
  meter:['Retro Multimeter','Poly Haven / elli moeller','仪表 meter'],
  tape:['Cassette Player','Poly Haven / Oday Abuzaeed','磁带机 录音机'],
  portable:['Portable Cassette Player','Poly Haven / Mateusz Sadek','便携 磁带机'],
  vhs:['VCR and Tape / VHS','vinish.dev','录像带 vhs'],
  'loose-tape':['Audio Cassette Tape','Poly Haven / Oday Abuzaeed','录音带 磁带 cassette'],
  deck:['VCR and Tape','vinish.dev','录像机 deck vhs'],
  stereo:['Boombox','vinish.dev','收录机 磁带机'],
  mini:['Portable CRT','vinish.dev','电视 tv 便携'],
  upright:['Bookshelf Speaker','Mint','音箱 扬声器'],
  monitor:['Old CRT Computer Monitor','Mint','显示器 监视器 电脑'],
  'wood-radio':['Vintage Wooden Radio','Mint Modeler','老式收音机 木壳']
};
const fmt=v=>v.map(n=>n.toFixed(4)).join('   ');
const valid=(a,l)=>Array.isArray(a)&&a.length===l&&a.every(Number.isFinite);
const display=k=>numberOf(k)+' '+programmes[k].short;
const el=(tag,text,id)=>{
  const node=document.createElement(tag);
  if(id)node.id=id;
  if(text)node.textContent=text;
  return node;
};

// A small offscreen depth-tested ID pass, allocated only when the inspector
// is opened. Reuse the original world transforms and real geometry, including
// non-device occluders. Sample the post-warp visible area, not the broad phase.
function idPass({renderer,scene,camera,devices,optics}){
  const refs=[null,...devices.values()],codes=new WeakMap(),inks=new Map();
  refs.forEach((d,i)=>d?.cabinet.traverse(m=>{if(m.isMesh)codes.set(m,i);}));
  const target=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  function ink(i){
    if(!inks.has(i)){
      const m=new T.MeshBasicMaterial({toneMapped:false,fog:false});
      m.color.setRGB((i&255)/255,(i>>8)/255,0);
      inks.set(i,m);
    }
    return inks.get(i);
  }
  let bytes;
  return ()=>{
    const w=Math.min(640,Math.max(160,Math.round(340*camera.aspect))),h=Math.max(1,Math.min(900,Math.round(w/camera.aspect)));
    target.setSize(w,h);
    if(bytes?.length!==w*h*4)bytes=new Uint8Array(w*h*4);
    const prev=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color());
    const alpha=renderer.getClearAlpha(),tmp=[];
    try{
      scene.traverseVisible(m=>{
        if(!m.isMesh)return;
        tmp.push([m,m.material]);m.material=ink(codes.get(m)||0);
      });
      renderer.setClearColor(0);renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      renderer.readRenderTargetPixels(target,0,0,w,h,bytes);
    }finally{
      for(const [m,mat] of tmp)m.material=mat;
      renderer.setRenderTarget(prev);renderer.setClearColor(clear,alpha);
    }
    const seen=new Set(),pt=new T.Vector2();
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      pt.set((x+.5)/w*2-1,(y+.5)/h*2-1);
      const m=rayScale(pt,camera.aspect,optics.optics);
      const u=Math.floor((pt.x*m+1)*.5*w),v=Math.floor((pt.y*m+1)*.5*h);
      if(u<0||v<0||u>=w||v>=h)continue;
      const j=4*(v*w+u),id=bytes[j]+256*bytes[j+1];
      if(id&&refs[id])seen.add(refs[id].id);
    }
    return [...seen].sort();
  };
}
export function installSceneInspector(panel,title,api){
  const {devices,camera,plane,canvas,settings,spacious,dummyYaw,dummyPitch,optics}=api;
  const root=el('details',null,'scene-inspector');
  const summary=el('summary','Scene Inspector');
  const live=el('pre',null,'scene-pose'),source=el('pre',null,'scene-device');
  const find=el('input',null,'scene-search'),list=el('select',null,'scene-matches'),count=el('small');
  const vis=el('details',null,'scene-sight'),visTitle=el('summary','Visible devices'),links=el('div');
  const txt=el('textarea',null,'scene-location'),msg=el('p','', 'scene-message');
  const row=(...items)=>{const n=el('div');n.className='scene-row';n.append(...items);return n;};
  function button(label,fn,id){
    const b=el('button',label,id);b.type='button';b.onclick=fn;return b;
  }
  const open=()=>root.open&&!panel.hidden;
  let selected=null,picking=false,seen=[],sample=null,signature='',lastRead=0,wasOpen=false;
  const extra={x:0,y:0};
  const cards=[...devices.values()].map(d=>{
    const c=d.config,kind=c.model,m=models[kind],pos=d.bounds.getCenter(new T.Vector3());
    const zone=owners.get(d.id)==='ambient'?atDepth(-pos.y):owners.get(d.id);
    const reel=c.mechanism?.kind==='reel';
    const name=(reel?'Reel / ':'')+m[0];
    const info=[d.id,name,kind,m[2],d.modelFile,zone,display(zone),c.type,c.mechanism?.kind,
      reel?'录音机 开盘机 开盘录音机 reel-to-reel':'',c.screen].join(' ').toLowerCase();
    return {d,c,zone,pos,name,info,credit:kind==='hotel81'?m[1]:m[1]+(m[1]==='vinish.dev'?' · CC BY 4.0':' · CC0')};
  }).sort((a,b)=>b.pos.y-a.pos.y||a.pos.x-b.pos.x);
  const lookup=new Map(cards.map(c=>[c.d.id,c]));
  function results(prefer){
    const query=find.value.trim().toLowerCase().split(/\s+/);
    const hits=cards.filter(c=>query.every(v=>c.info.includes(v)));
    list.replaceChildren(...hits.map(({d,zone})=>new Option(d.id+'  /  '+display(zone),d.id)));
    if(lookup.has(prefer)&&hits.includes(lookup.get(prefer)))list.value=prefer;
    const exact=hits.find(h=>h.d.id===find.value.trim().toLowerCase());
    if(exact)list.value=exact.d.id;
    count.textContent=hits.length+' / '+cards.length;
    locate.disabled=!hits.length;
  }
  function choose(id,fromList=false){
    selected=lookup.get(id)||null;
    if(!fromList&&selected){find.value=id;results(id);}
    const ctrl=panel.querySelector('select[aria-label="Device instance"]');
    if(ctrl&&selected){ctrl.value=id;ctrl.dispatchEvent(new Event('change'));}
    deviceInfo();
  }
  function deviceInfo(){
    if(!selected){source.textContent='Pick a cabinet or locate a search result.';return;}
    const {d,c,zone,name,credit}=selected,r=d.cabinet.rotation,f=d.mount;
    const on=f?.on.filter(id=>devices.has(id))??[];
    const screen=[c.display?.title||c.display?.kind,c.display?.src,d.currentChannel??c.screen].filter(Boolean).join(' / ');
    const text=[
      d.id+'   ·   '+display(zone),name+' / '+c.model, d.modelFile,credit,
      'Position  '+fmt(d.cabinet.position.toArray()),
      'XYZ (°)   '+fmt([r.x,r.y,r.z].map(T.MathUtils.radToDeg)),
      'Scale     '+fmt(d.scale),
      'Signal    '+(screen||'—'),
      'Action    '+(c.enabled?c.type:'none')+(c.target?' → '+c.target:''),
      'Mount     '+(f?.fit??'not baked')+'  ·  '+(f?.pads?.length||0)+' pads',
      'Rests on  '+(on.join(' + ')||'—'),
      f?.fit==='cabinet'||f?.fit==='floor'?'Placement   authored tilt / vertical clearance '+f.gap:'Gap       '+(f?.gap??'—')+'   ·   Bearing '+Math.round(100*(f?.bearing||0))+'%',
      'Patch     '+(f?.patch??'—')+' u²   ·   '+(f?.pins?.length||0)+' ties',
      seen.includes(d.id)?'In view':'Outside frame or concealed'
    ].join('\n');
    if(source.textContent!==text)source.textContent=text;
  }
  function clearOffset(){extra.x=extra.y=0;}
  function resetParallax(s){
    api.clear();
    spacious.camera.fromArray(s.bias);
    spacious.pointer.fromArray(s.cursor);
    spacious.remainder=0;
    for(const [k,i] of [['yaw',0],['pitch',1]]){
      const a=spacious[k];
      a.value=s.rotor[i];a.velocity=0;a.target=a.value;
    }
    dummyYaw.rotation.y=s.rotor[0];dummyPitch.rotation.x=s.rotor[1];optics.reset();
  }
  function setPan(x,y,offset){
    plane.restore({x,y});
    extra.x=offset?.[0]??x-plane.pos.x; extra.y=offset?.[1]??y-plane.pos.y;
    signature='';
    api.sync();
  }
  function focus(id){
    if(!api.ready()){msg.textContent='Return to the tower first.';return;}
    const card=lookup.get(id);
    if(!card)return;
    setPick(false);
    choose(id,true);resetParallax({bias:[0,0,0],cursor:[0,0],rotor:[0,0]});
    const y=-card.pos.y+settings.camera.y-.1;
    const x=card.pos.x-railX(T.MathUtils.clamp(y,0,plane.inspect().bounds.bottom))-.1+
      Math.min(.67,settings.camera.z*Math.tan(camera.fov*Math.PI/360)*panel.clientWidth/innerHeight);
    setPan(x,y);
    msg.textContent='Located '+id+(extra.x||extra.y?' · Inspection offset clears on pan or close.':'');
  }
  function refreshSeen(){
    sample??=idPass(api);
    const ids=sample();
    if(ids.join()!==seen.join()||!lastRead){
      seen=ids;
      visTitle.textContent='Visible devices  /  '+seen.length;
      links.replaceChildren(...seen.map(id=>button(id,()=>choose(id))));
    }
    lastRead=performance.now();deviceInfo();
  }
  function view(){
    const pan=plane.inspect(),forward=camera.getWorldDirection(new T.Vector3());
    const target=camera.position.clone().addScaledVector(forward,-camera.position.z/forward.z);
    const y=plane.pos.y+extra.y,k=atDepth(y);
    return {format:'tower-location/1',route,region:display(k),section:k,pan:{...plane.pos},
      offset:[extra.x,extra.y],progress:plane.pos.y/pan.bounds.bottom,
      viewport:[innerWidth,innerHeight],camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),
      forward:forward.toArray(),target:target.toArray(),fov:camera.fov,near:camera.near,far:camera.far,aspect:camera.aspect,
      controls:{...settings.camera},range:settings.browse.range},
      parallax:{bias:spacious.camera.toArray(),cursor:spacious.pointer.toArray(),rotor:[dummyYaw.rotation.y,dummyPitch.rotation.x]},
      selected:selected?.d.id??null,visible:seen};
  }
  function note(){
    const {region,progress,pan,offset,camera:c}=view();
    const txt=region+'   /   '+(progress*100).toFixed(2)+'%\nY '+pan.y.toFixed(4)+'   X '+pan.x.toFixed(4)+'   FOV '+c.fov.toFixed(1)+
       (extra.x||extra.y?'\nInspect Δ  '+fmt(offset):'')+'\nEye   '+fmt(c.position)+'\nDir   '+fmt(c.forward)+'\nAim   '+fmt(c.target);
    if(live.textContent!==txt)live.textContent=txt;
  }
  function copy(){
    if(!api.ready()){msg.textContent='Return to the tower first.';return;}
    refreshSeen();txt.value=JSON.stringify(view());
    const fallback=()=>{
      txt.focus();txt.select();let ok=false;try{ok=document.execCommand('copy');}catch{}
      msg.textContent=ok?'Scene location copied.':'Location selected. Press ⌘C or Ctrl+C.';
    };
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(txt.value).then(()=>msg.textContent='Scene location copied.',fallback);
    else fallback();
  }
  function restore(){
    if(!api.ready()){msg.textContent='Return to the tower first.';return;}
    try{
      const t=JSON.parse(txt.value),s=t.parallax;
      if(t.format!=='tower-location/1'||!valid([t.pan.x,t.pan.y],2)||!valid(t.offset,2)||
        !valid(s.bias,3)||!valid(s.cursor,2)||!valid(s.rotor,2)||!valid(t.camera.position,3)||!valid(t.camera.quaternion,4)||
        Math.abs(t.offset[0])>7||Math.abs(t.offset[1])>5||s.bias.some(x=>Math.abs(x)>1)||s.rotor.some(x=>Math.abs(x)>1))throw Error();
      if(t.route.join('/')!==route.join('/')){msg.textContent='Project order changed. Locate the device by ID.';return;}
      api.setView(t.camera.controls,t.camera.range);
      resetParallax(s);setPick(false);setPan(t.pan.x,t.pan.y,t.offset);
      find.value=t.selected??'';results(t.selected);choose(t.selected,true);
      msg.textContent='Restored.'+(Math.abs(camera.aspect-t.camera.aspect)>.001?' Aspect ratio changed.':'')+
        (t.selected&&!selected?' Unknown device ID.':'');
      note();
    }catch{msg.textContent='Invalid scene location. Paste the location JSON.';}
  }
  function setPick(v){
    picking=v;pickButton.textContent=picking?'Cancel pick':'Pick device';
    pickButton.setAttribute('aria-pressed',String(v));
    if(v)msg.textContent='Click a visible cabinet. No action will run.';
  }
  const pickButton=button('Pick device',()=>setPick(!picking),'scene-pick');
  const locate=button('Locate',()=>focus(list.value),'scene-locate');
  find.type='search';find.placeholder='ID, model or type · reel, VCR, 电视';find.setAttribute('aria-label','Search devices');
  list.size=4;list.setAttribute('aria-label','Matches and stations');
  find.oninput=()=>results();
  list.onchange=()=>choose(list.value,true);list.ondblclick=()=>focus(list.value);
  for(const input of [find,list])input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();focus(list.value);}};
  txt.rows=2;txt.placeholder='Paste scene location JSON here';txt.setAttribute('aria-label','Scene location JSON');txt.spellcheck=false;
  msg.setAttribute('role','status');
  vis.append(visTitle,links);
  root.append(summary,live,row(button('Copy Scene Location',copy,'scene-copy'),button('Restore Scene Location',restore,'scene-restore')),
    txt,msg,find,list,row(locate,pickButton,count),source,vis);
  title.after(root);
  function cancel(){
    clearOffset();setPick(false);signature='';wasOpen=false;
  }
  root.ontoggle=()=>{if(!open())cancel();};
  new MutationObserver(()=>{if(!open())cancel();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&open())setPick(false);});
  for(const type of ['pointerdown','click'])canvas.addEventListener(type,e=>{
    if(!open()||!picking||e.button!==0)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(type!=='click'||!api.ready())return;
    const id=api.pickAt(e.clientX,e.clientY);
    if(id){choose(id);setPick(false);msg.textContent='Selected '+id;}
    else msg.textContent='No cabinet under pointer. Try another point.';
  },true);
  return {
    extra,clearOffset,
    highlight(){return open()&&api.ready()&&!picking?selected?.d:null;},
    tick(){
      if(!open()||!api.ready())return;
      if(!wasOpen){results(selected?.d.id);wasOpen=true;}
      note();
      const pose=camera.matrixWorld.elements.map(x=>x.toFixed(4)).join()+';'+camera.fov+';'+camera.aspect;
      if(pose!==signature&&!plane.panning&&performance.now()-lastRead>420){
        refreshSeen();signature=pose;
      }else deviceInfo();
    }
  };
}

