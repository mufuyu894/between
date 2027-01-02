import {hotelKeys} from './hotel-keys.js';
import {localize} from './locale.js';
import {createProjector} from './projector.js';
import {makeStamp} from './stamp.js';
import {profileFor} from './hover-style.js';
import {objectViewer} from './object-viewer.js';
import {createDetails} from './content/view.js';
import {closeControls} from './close-view.js';
import {order,programmes} from './content/catalog.js';
import {createPlates,directoryRow,hotelPoint} from './content/plates.js';
import {asset} from './assets.js';
import {installSceneInspector} from './scene-inspector.js';
import {createProjectScore} from './project-score.js';
import {railX,stations,atDepth} from './stack-layout.js';
import {createBroadcast} from './broadcast.js';
import {createScore} from './score.js';
import {createPlane} from './plane.js';
import {createOptics} from './cue.js';
import * as T from 'three';
import {MarkerOutline} from './marker.js';
import {SpatialResponse} from './spatial.js';
import {getSettings,connectTuner} from './settings.js';
import {createSignals} from './crt.js';
import {AnalogLens} from './lens.js';
import {makeIdent} from './ident.js';
import {framing} from './framing.js';
import {loadTower} from './tower.js';
import {contents,primaryId} from './device-config.js';
import {createTowerPrints} from './tower-prints.js';
import {createPrintViewer} from './print-viewer.js';
import {createDevicePicker} from './device-picker.js';
import {createLocalDeviceActions,supportedTypes} from './local-device-actions.js';
import {createRecordOverlay} from './record-overlay.js';
import {createTransportFeed} from './transport-feed.js';

const select=id=>document.getElementById(id);
const canvas=select('scene'), loader=select('first-run');
const tune=select('tune'), back=select('back');
const params=new URLSearchParams(location.search);
const settings=getSettings();
const clamp=T.MathUtils.clamp;
const smooth=t=>t*t*(3-2*t);
const seek=(a,b,v)=>smooth(clamp((v-a)/(b-a),0,1));

async function start(){
  localize();
  const gl = canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
  if(!gl)throw Error('This prototype requires WebGL 2.');
  const renderer=new T.WebGLRenderer({canvas,context:gl});
  renderer.setClearColor('#130e0e');
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(settings.camera.fov,1,.027,38);
  const lens=new AnalogLens(renderer);
  const marker=new MarkerOutline(renderer,scene,camera,lens.target.depthTexture,lens.target.texture);
  const markSettings={};

  function light(color,x,y,z){
    const l=new T.DirectionalLight(color,1);
    l.position.set(x,y,z);scene.add(l);return l;
  }
  const ambient=new T.HemisphereLight('#e7ddc1','#232423',1);
  scene.add(ambient);
  const key=light('#ffcc8e',-2.85,2.9,1.55);
  // One fixed soft key for the full height. All the tower's static shells
  // participate in its first depth pass, even outside the opening camera.
  const rim=light('#91c4bf',3.2,1.1,1.92);
  key.target.position.set(0,-11,0);scene.add(key.target);
  key.position.multiplyScalar(7).add(key.target.position);
  const shadow=key.shadow;
  Object.assign(shadow.camera,{left:-4.3,right:4.3,top:14,bottom:-14,near:5,far:48});
  shadow.camera.updateProjectionMatrix();
  shadow.mapSize.set(1536,4096);
  shadow.bias=-.00014;shadow.normalBias=.007;
  shadow.radius=3.2;shadow.intensity=.83;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  key.castShadow=true;
  // A glancing warm light catches worn edges and lips on the dark side.
  light('#ffc077',-3.2,1.4,-1.3).intensity=1.68;
  const bounced=light('#d99878',.6,-1.5,1.0);
  const practical=new T.PointLight('#eaa67b',2,3.5,2);
  practical.position.set(-1.33,-.65,1.12);scene.add(practical);
  const even=new T.AmbientLight('#938573',.12);scene.add(even);
  const filmAsset=asset(document.createElement('video').canPlayType('video/mp4')?'field-test.mp4':'field-test.webm');
  const filmURL=()=>signals.video.currentSrc||filmAsset;
  const signals=createSignals(renderer,filmAsset,asset('field-still.jpg'),asset('transport-frames.jpg'));
  const {devices,needles,blockers,cullMounts,deviceLayout}=await loadTower(scene,signals,asset,!params.has('homeonly'),()=>{});
  const backdrop=scene.getObjectByName('Backdrop');
  const primary=devices.get(primaryId);
  const ident=makeIdent(loader,primary.screen);
  const faceUV=new T.Vector2(-1,-1);
  const controls=closeControls(returnToTower,programmes.wall.link);
  let row=-1;

  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  const projector=createProjector(devices,settings,motionPreference);
  const prints=createTowerPrints(scene,devices);
  const pick=createDevicePicker(devices,blockers,prints.items);
  let reduced=motionPreference.matches;
  const coarse=matchMedia('(pointer: coarse)').matches;
  const local=createLocalDeviceActions(signals,reduced,devices,()=>createTransportFeed(asset('transport-frames.jpg')));
  const hint=document.createElement('span');hint.className='device-hint';hint.hidden=true;
  hint.setAttribute('aria-hidden','true');document.body.append(hint);
  const hoverStamp=makeStamp(hint);
  const spacious=new SpatialResponse();
  const spatialDOM={style:{}};
  const spatialSettings={enabled:true,strength:0,stiffness:245,damping:30};
  const dummyYaw=new T.Object3D(),dummyPitch=new T.Object3D();
  const keepOffset=new T.Vector3(),viewTarget=new T.Vector3(),baseLook=new T.Vector3(), normal=new T.Vector3();
  const endQuaternion=new T.Quaternion(), cameraStart=new T.Vector3(), rotationStart=new T.Quaternion();
  let startFov=camera.fov, lockedView=null;
  const entryMediaTextures=new Map();
  const pointer=new T.Vector2(-3,-3);
  const drawSize=new T.Vector2();
  const markPos=new T.Vector3();
  const maxFPS=60;
  const meters=[];
  const startTime=performance.now();
  let frameTime=0, lastFrameTime=0;
  let hovered=null,outlined=null,entry=null,activeOverlay=null,inside=0,goingIn=0,mode='tower';
  let overlayIsOpen=false;
  let lastFocus=null;
  const broadcast=createBroadcast(scene,devices,settings,reduced,params.has('replay'));
  const plates=createPlates(devices,signals,reduced);
  const optics=createOptics(settings,reduced);
  let inspector;
  const plane=createPlane(canvas,settings,reduced,{
    draft:prints.gust,
    ready:()=>mode==='tower'&&!overlayIsOpen&&broadcast.boot>=1,
    clear:clearPoint,playing:()=>score.relayActive,onMove(){if(broadcast.playing==='entrance')broadcast.cancel();inspector?.clearOffset();score.interrupt();},
    onTrip(){score.stop();broadcast.cancel();clearPoint();hovered=null;}
  });
  const score=createScore({plane,devices,scene,camera,settings,practical,broadcast,reduced,lens:optics.optics});
  window.addEventListener('keydown',e=>{
    if((e.code!=='KeyR'&&e.code!=='KeyP')||e.isComposing||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.defaultPrevented||
      e.target.closest?.('#tuner,dialog,input,textarea,select,[contenteditable]')||
      mode!=='tower'||overlayIsOpen||plane.busy||plane.dragging||broadcast.boot<1)return;
    if(e.code==='KeyP'){
      const paper=prints.get('print-'+plane.inspect().station);
      if(paper?.cabinet.visible){e.preventDefault();activate(paper)}
      return;
    }
    const key=hovered?.config.replay??plane.inspect().station;
    if(order.includes(key)){e.preventDefault();score.replay(key);}
  });
  const channels=hotelKeys(devices.get('large-404')?.screen?.panel,camera,optics.optics);
  const music=window.channelZero,deck=devices.get('play-deck');
  const again=select('ident-replay');
  music.attach(createProjectScore,e=>{
    if(mode!=='tower'||overlayIsOpen)return true;
    const point=e.changedTouches?.[0]??e;
    if(!Number.isFinite(point.clientX)||!deck||e.button===1)return false;
    const cursor=new T.Vector2(2*point.clientX/innerWidth-1,1-2*point.clientY/innerHeight);
    return pick(cursor,camera,optics.optics)===deck.id;
  });
  music.bind(()=>{local.silence();score.silenceFoley()},active=>{
    if(deck&&local.isActive(deck)!==active)local.activate(deck);
  });
  again.hidden=reduced||!settings.show.powerOn;
  function syncMotion(){
    if(reduced===motionPreference.matches)return;
    reduced=motionPreference.matches;
    score.reduce(reduced);plane.reduce(reduced);broadcast.reduce(reduced);
    again.hidden=reduced||!settings.show.powerOn;
    if(reduced)spacious.point(0,0);
  }
  motionPreference.addEventListener('change',syncMotion);
  again.onclick=()=>{
    if(mode!=='tower'||plane.busy||overlayIsOpen||plane.dragging)return;
    score.stop();plane.reset();clearPoint();optics.reset();music.play(true);broadcast.begin();again.blur();
  };
  let pendingStation=null;
  // Let an intentional wheel gesture interrupt the trip without opening a file.
  function visit(key,open){
    plane.travel(key,open?()=>requestAnimationFrame(()=>{
      if(mode==='tower'&&plane.inspect().settled&&!plane.busy){
        if(key==='phones')plane.shuttle.skip();
        activate(devices.get(programmes[key].main));
      }
    }):undefined);
  }
  const details=createDetails(returnToTower,(key,open)=>{pendingStation={key,open};returnToTower();},
    jacket=>reader.open(4,jacket.getBoundingClientRect()));
  const followHash=()=>{
    const key=location.hash.slice(1);
    if(!Object.hasOwn(stations,key)||overlayIsOpen||entry)return;
    broadcast.end();plane.travel(key);
  };
  addEventListener('hashchange',followHash);
  if(location.hash)followHash();
  select('send').onclick=()=>{
    const zone=select('send').dataset.route;
    if(zone)activate(devices.get(zone==='start'?'under-404-radio':'echo-base'));
  };
  function lockView(keepRecord=false,keepMusic=false,keepCue=false){
    if(!keepMusic)music.yieldSound();
    local.silence(keepRecord);lastFocus=document.activeElement;
    lockedView={pan:plane.lock(keepCue),camera:camera.position.clone(),orientation:camera.quaternion.clone(),fov:camera.fov};
    pointer.set(-3,-3);
  }
  function restoreView(){
    plane.restore(lockedView.pan);
    camera.position.copy(lockedView.camera);camera.quaternion.copy(lockedView.orientation);
    camera.fov=lockedView.fov;camera.updateProjectionMatrix();
    pointer.set(-3,-3);lockedView=null;
    if(lastFocus instanceof HTMLElement)lastFocus.focus({preventScroll:true});
  }
  function putBackPrint(){
    if(details.active)return;
    overlayIsOpen=false;activeOverlay=null;restoreView();
  }
  const reader=createPrintViewer({onClose:putBackPrint});
  const record=createRecordOverlay(asset,filmURL,()=>{
    overlayIsOpen=false;activeOverlay=null;restoreView();
  });
  const objects=objectViewer({scene,camera,devices,deviceLayout,canvas,reduced,plates,lens:optics.optics,done(){
    mode='tower';restoreView();document.body.classList.remove('viewing','holding');
  }});
  function renderScale(){
    const ratio=Number(params.get('quality'));
    if(ratio>0)return clamp(ratio,.42,1.6);
    const ceiling=innerWidth<750?1.5e6:2.4e6;
    return Math.min(devicePixelRatio,innerWidth<750?1.15:1.25,Math.sqrt(ceiling/(innerWidth*innerHeight)));
  }
  // A fixed pixel budget also protects large laptop/desktop viewports.
  // Ignore isolated decodes and never alternate scales on single slow frames.
  let qualityStep=0,slow=0,fast=0,cooldown=0;
  function adapt(stamp,elapsed){
    if(params.has('quality')||stamp<cooldown||document.hidden||elapsed>220)return;
    slow=elapsed>36?slow+1:Math.max(0,slow-1);
    fast=elapsed<22?fast+1:Math.max(0,fast-6);
    const next=slow>=11?Math.min(2,qualityStep+1):fast>=200?Math.max(0,qualityStep-1):qualityStep;
    if(next!==qualityStep){qualityStep=next;slow=fast=0;cooldown=stamp+2800;sizeTarget();}
  }
  function sizeTarget(){
    const limited=renderScale()*[1,.82,.67][qualityStep];
    renderer.setPixelRatio(limited);
    renderer.getDrawingBufferSize(drawSize);
    lens.resize(drawSize.x,drawSize.y);
  }
  function resize(){
    renderer.setPixelRatio(renderScale());
    renderer.setSize(innerWidth,innerHeight,false);
    sizeTarget();plane.resize();
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
  }
  function apply(){
    plane.resize();
    if(backdrop){
      const amount=settings.light.backdrop;
      backdrop.visible=amount>0;
      backdrop.material.color.setScalar(amount*amount);
      renderer.setClearColor(amount===0?'#050406':'#130e0e');
    }
    ambient.intensity=settings.light.ambient;
    key.intensity=settings.light.key;rim.intensity=settings.light.rim;bounced.intensity=settings.light.practical*.36;
    practical.intensity=settings.light.practical;
  }
  const previewOutline=connectTuner(settings,(group)=>{if(group!=='outline')apply();},{
    devices,supportedTypes,activate,contents,
    attachInspector(panel,title,setView){
      inspector=installSceneInspector(panel,title,{
        devices,camera,plane,canvas,settings,spacious,dummyYaw,dummyPitch,optics,renderer,scene,setView,
        ready:()=>mode==='tower'&&!overlayIsOpen&&broadcast.boot===1&&!plane.dragging,
        clear(){clearPoint(false);hovered=null;},
        sync(){planePose();camera.updateProjectionMatrix();visibility();},
        pickAt:(x,y)=>pick(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera,optics.optics)
      });
    },
    replay(){if(mode!=='tower'||plane.busy||entry||overlayIsOpen)return false;plane.reset();clearPoint();optics.reset();return broadcast.begin();},
    status:device=>local.state(device),
    hover:()=>hovered?.id??null,
    stationMain:()=>programmes[plane.inspect().station]?.main,
    visibleInputs:()=>[...devices.values(),...score.buttons].filter(d=>available(d)&&d.cabinet.visible),
  });
  apply();resize();
  window.addEventListener('resize',resize);
  function point(e){
    if(mode!=='tower'||overlayIsOpen||projector.dragging)return;
    if(plane.busy||plane.dragging||broadcast.boot<1||e.buttons&4)return;
    plane.resumePointer();
    const x=e.clientX/innerWidth*2-1,y=1-e.clientY/innerHeight*2;
    if(pointer.x!==-3)optics.pointer(Math.hypot(x-pointer.x,y-pointer.y));
    pointer.set(x,y);
    spacious.point(pointer.x,pointer.y);
  }
  function clearPoint(recenter=true){
    if(mode!=='tower'||overlayIsOpen||plane.dragging)return;
    pointer.set(-3,-3);if(recenter!==false)spacious.point(0,0);
  }
  canvas.addEventListener('pointermove',point);
  canvas.addEventListener('pointerleave',clearPoint);
  canvas.addEventListener('pointercancel',clearPoint);
  function nearest(){
    row=-1;
    if(mode!=='tower'||overlayIsOpen||pointer.x===-3||plane.panning||broadcast.boot<1)return null;
    const id=pick(pointer,camera,optics.optics,faceUV);
    const d=prints.get(id)??score.hit(id,pointer,camera,optics.optics)??devices.get(id);
    if(d?.config.type==='directory'){
      row=directoryRow(faceUV);
      if(row<0)return null;
    }
    return d??null;
  }
  function arcadeLocked(){
    return plane.shuttle.read()?.key==='phones'||
      (!reduced&&plane.shuttle.fresh('phones')&&plane.pos.y<=stations.phones.y+.1);
  }
  function available(device){
    if(device?.id==='field-west-screen'&&arcadeLocked())return false;
    return Boolean(device?.config.enabled&&device.config.type!=='none'&&!(device.config.route&&device.config.type==='action'&&!broadcast.enabled));
  }
  function planePose(){
    const c=settings.camera;
    const y=plane.pos.y+inspector.extra.y;
    const lens=framing(c,camera.aspect);
    const x=railX(plane.pos.y)+plane.pos.x+inspector.extra.x+lens.x;
    camera.fov=lens.fov;
    const z=lens.z;
    camera.position.set(c.x+x+spacious.camera.x,c.y-y+spacious.camera.y,z);
    baseLook.set(x+(c.x+spacious.camera.x)*.54+Math.tan(T.MathUtils.degToRad(c.yaw))*z,
      c.y-y+Math.tan(T.MathUtils.degToRad(c.pitch))*z+spacious.camera.y*.35,0);
    camera.lookAt(baseLook);
    camera.rotateZ(dummyYaw.rotation.y*.048);
  }
  function activate(device){
    if(mode!=='tower'||overlayIsOpen||!available(device)||plane.dragging||plane.busy||broadcast.boot<1)return;
    if(device.config.type==='print'){
      const rect=prints.rect(device,camera,optics.optics);
      broadcast.cancel();lockView(false,device.index!==3,true);
      overlayIsOpen=true;activeOverlay=device.id;hovered=null;
      if(!reader.open(device.index,rect))putBackPrint();
      return;
    }
    if(device.config.replay){score.replay(device.config.replay);return;}
    if(device.config.exchange){music.yieldSound();score.play(device);return;}
    score.stop();
    if(device===primary){music.play();broadcast.entrance();return;}
    if(device.config.projector&&projector.signalled()){projector.step();return;}
    if(device.config.type==='inspect'){
      broadcast.cancel();lockView(!device.config.object.track&&!device.config.object.deck);mode='object';hovered=null;
      document.body.classList.add('viewing','holding');objects.open(device);return;
    }
    device.coinOp?.push();
    const cfg=device.config;
    if(cfg.type==='recall'){visit(cfg.target,false);return;}
    if(cfg.type==='directory'){
      if(row>=0)plane.travel(order[row]);
      return;
    }
    if(cfg.route&&cfg.type==='action'){broadcast.trigger(cfg.route);return;}
    if(cfg.type==='channel'||cfg.type==='screen-enter')broadcast.cancel();
    if(cfg.type==='channel'){local.switchChannel(device);return;}
    if(cfg.type==='action'){
      if(device===deck){music.toggle();return;}
      if(cfg.sound)music.yieldSound();
      local.activate(device);return;
    }
    if(cfg.type==='overlay'){
      const content=contents[cfg.target]??contents['guestroom-record'];
      lockView();overlayIsOpen=true;activeOverlay=device.id;hovered=null;
      record.open(content,cfg.overlay);
      return;
    }
    const watch=cfg.type==='close-up'||cfg.onGlass;
    if((!watch&&cfg.type!=='screen-enter')||!device.screen)return;
    broadcast.cancel();
    // A silent CRT or picture comparison stays in the station’s soundscape.
    lockView(false,device===primary||cfg.target==='about'||(watch&&!cfg.recording));
    const content=watch?{}:contents[cfg.target]??contents['field-01'];
    if(content.module){
      // Fetch only the still needed for the selected receiver, during the push.
      const preview=content.poster||content.image;
      if(preview){const poster=new Image();poster.src=asset(preview);poster.decode?.().catch(()=>{});}
    }
    if(!content.module&&content.image&&!entryMediaTextures.has(content.image)){
      const texture=new T.TextureLoader().load(asset(content.image));
      texture.colorSpace=T.SRGBColorSpace;
      entryMediaTextures.set(content.image,texture);
    }
    entry={device,content,still:entryMediaTextures.get(content.image),live:watch?plates.watch(device):null};
    document.body.classList.toggle('watching',watch);
    goingIn=1;mode='transition';hovered=null;
    cameraStart.copy(camera.position);rotationStart.copy(camera.quaternion);startFov=camera.fov;
    document.body.classList.add('viewing');
    back.hidden=false;back.focus({preventScroll:true});
    signals.play();
  }
  function returnToTower(){
    if(!entry||goingIn<0)return;
    controls.close();
    details.close();
    goingIn=-1;mode='transition';
  }
  function targetScreen(amount){
    const {device}=entry,{screen}=device;
    screen.hook.getWorldPosition(viewTarget);
    screen.panel.getWorldQuaternion(endQuaternion);
    camera.fov=startFov;
    const radius=Math.tan(T.MathUtils.degToRad(camera.fov)*.5);
    const vFit=screen.height*.5/radius;
    const hFit=screen.width*.5/(radius*camera.aspect);
    const frame=settings.enter.framing*(device.config.camera?.framingScale??1);
    // Use the long axis for a physical close-up, leaving a rim around the tube.
    // A module can still fill the viewport just before its programme takes over.
    // Frame the complete hotel set, including the four mechanical keys.
    const hotel=entry.live?.split!=null;
    if(hotel)viewTarget.addScaledVector(normal.set(0,1,0).applyQuaternion(endQuaternion),-.085*screen.width);
    normal.set(0,0,1).applyQuaternion(endQuaternion);
    const endDistance=hotel?Math.max(vFit*1.68,hFit*1.15):entry.live?Math.max(vFit,hFit)*(innerHeight<550?1.32:1.19)
      :Math.min(vFit,hFit)*Math.min(frame,.97);
    keepOffset.copy(viewTarget).addScaledVector(normal,endDistance);
    const t=smooth(amount);
    // Move sideways a little earlier on small off-axis screens. Ease in log
    // distance so most magnification doesn't happen in the final few frames.
    const ratio=endDistance/Math.max(.01,cameraStart.distanceTo(viewTarget));
    const progress=entry.live&&ratio<.99?(1-Math.pow(ratio,t))/(1-ratio):t;
    camera.position.lerpVectors(cameraStart,keepOffset,progress);
    camera.quaternion.copy(rotationStart).slerp(endQuaternion,entry.live?smooth(progress):t);
  }
  // Screen interactions light only the actual curved panel, even when the
  // pointer is on a knob. Physical objects keep their depth-tested silhouette.
  let inkMeshes=[];
  function setOutline(device){
    if(device===outlined)return;
    for(const mesh of inkMeshes)mesh.layers.disable(1);
    inkMeshes=device?.screen?[device.screen.panel]:(device?.reelMeshes??device?.pickMeshes??[]);
    for(const mesh of inkMeshes)mesh.layers.enable(1);
    outlined=device;
  }
  function labelFor(device){
    if(device===primary)return broadcast.playing==='entrance'?'STOP IDENT':'START IDENT';
    if(device.config.replay)return device.legend();
    if(device.config.exchange)return device.config.label;
    if(device.config.route&&broadcast.playing===device.config.route)return 'STOP PULSE';
    if(device.config.type==='action'&&local.isActive(device))return device.config.activeLabel??'STOP';
    return device.config.label||'SELECT';
  }
  // A left press can brake a flight. Never activate the receiver passing
  // under that press, even if the flight would finish before pointerup.
  let press=null,windingFrom;
  const windable=()=>mode==='tower'&&!overlayIsOpen&&broadcast.boot===1&&
    !plane.dragging&&!plane.panning&&projector.signalled();
  // Capture before touch panning. A press on any other device is untouched.
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!windable()||e.ctrlKey||e.metaKey)return;
    const pos=new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    if(pick(pos,camera,optics.optics)!==projector.device.id)return;
    e.stopImmediatePropagation();e.preventDefault();
    pointer.copy(pos);press={id:e.pointerId,blocked:true};
    score.stop();windingFrom=plane.lock();projector.start(e);
    canvas.setPointerCapture(e.pointerId);
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(!projector.dragging||e.pointerId!==projector.pointer)return;
    e.preventDefault();projector.move(e);
  },true);
  function finishWind(e){
    const id=projector.pointer;
    if(id==null||e.pointerId!=null&&e.pointerId!==id)return;
    const cancel=e.type!=='pointerup';
    projector.end(e,cancel);plane.restore(windingFrom);
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    if(cancel||e.pointerType==='touch')clearPoint(false);
    else point(e);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,finishWind,true);
  window.addEventListener('blur',finishWind);
  document.addEventListener('visibilitychange',e=>{if(document.hidden)finishWind(e);});
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&projector.dragging){finishWind(e);return;}
    if(!windable()||hovered!==projector.device||e.altKey||e.metaKey||e.ctrlKey||
      e.target.closest?.('#tuner,input,textarea,select,button,[contenteditable]'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();e.stopImmediatePropagation();projector.step(e.key==='ArrowLeft'?-1:1);
    }
  },true);

  canvas.addEventListener('pointerdown',e=>{
    if(mode==='object'||e.button!==0)return;
    if(mode==='inside'&&entry?.live?.split!=null)channels.press(e);
    press={id:e.pointerId,x:e.clientX,y:e.clientY,blocked:plane.panning};
    // A finger landing during a camera move is not a request to cancel it.
    // Let the same travel brake as the wheel decide after actual displacement.
    if(e.pointerType!=='touch')plane.interrupt();
  });
  canvas.addEventListener('pointerleave',()=>channels.hover(null));
  for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,()=>channels.press(null));
  // Drag the comparison line on the CRT itself, using the same lens correction as picking.
  function compareAt(e){
    const sample=new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
    if(pick(sample,camera,optics.optics,faceUV)!==entry.device.id||faceUV.x<0)return;
    const x=faceUV.x-.5,y=faceUV.y-.5;
    entry.live.split=clamp(.5+x*(1+.17*(x*x+y*y)),0,1);
  }
  canvas.addEventListener('pointermove',e=>{
    if(mode==='inside'&&entry?.live?.split!=null)channels.hover(e.pointerType==='touch'?null:e);
    if(mode==='inside'&&entry?.live?.split!=null&&press?.id===e.pointerId&&(e.buttons&1)&&moved(e)){
      compareAt(e);press.blocked=true;
    }
  });
  const moved=e=>press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>6;
  canvas.addEventListener('pointermove',e=>{
    if(press?.id===e.pointerId&&(e.buttons&1)&&moved(e))press.blocked=true;
  });
  canvas.addEventListener('pointercancel',()=>{press=null;});
  canvas.addEventListener('click',e=>{
    if(mode==='object'){press=null;return;}
    const blocked=press?.blocked||moved(e);
    press=null;
    if(blocked||e.button!==0||plane.panning)return;
    if(broadcast.boot<1)return;
    if(entry?.live&&mode==='inside'&&!details.active){
      if(entry.live.split!=null){
        const n=channels.hit(e);
        if(n>=0){controls.selectHotel(n);return;}
      }
      const sample=new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
      const id=pick(sample,camera,optics.optics,faceUV);
      if(id===entry.device.id&&faceUV.x>=0){
        if(entry.device.config.recording&&faceUV.y>.19&&faceUV.y<.68&&Number.isFinite(entry.live.video.duration)){
          entry.live.video.currentTime=clamp((faceUV.x-.086)/.828,0,1)*entry.live.video.duration;
        }else controls.change();
      }
      else returnToTower();
      return;
    }
    point(e);
    const hit=nearest();
    if(hit===gameSet&&arcadeLocked()){
      const finish=()=>plane.shuttle.finish('phones');
      if(plane.shuttle.read()?.key==='phones')finish();
      else plane.travel('phones',finish);
      return;
    }
    activate(hit);
  });
  tune.addEventListener('click',()=>activate(primary));
  back.addEventListener('click',returnToTower);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&entry&&!reader.active&&!e.target.closest?.('#tuner'))returnToTower();});
  canvas.addEventListener('pointerdown',e=>{if(broadcast.boot<1&&e.button===1)broadcast.end();},{capture:true});

  const clip=new T.Matrix4(),view=new T.Frustum();
  let visible=0;
  function visibility(){
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    cullMounts(view);
    visible=0;
    for(const device of devices.values()){
      const v=device.cabinet.visible=device!==objects.hidden&&(renderer.shadowMap.needsUpdate||view.intersectsBox(device.bounds));
      device.cabinet.matrixWorldAutoUpdate=v&&device.movingMount;
      if(device.screen)device.screen.panel.material.visible=v&&view.intersectsBox(device.glassBounds);
      if(v)visible++;
    }
    const {y}=plane.pos,x=railX(y)+plane.pos.x;
    const r=Math.hypot(x,y);
    practical.position.set(x-1.33+seek(1.3,5,r)*(1.14+1.22*Math.sin(y*1.47+x*.73)),
      -.65-y*.965,1.12+.148*seek(1,4,r)+.179*(1-seek(.1,1.7,r)));
  }
  const gameSet=devices.get('field-west-screen');
  function render(stamp){
    // An early media query read can precede the change event in an active frame.
    syncMotion();
    requestAnimationFrame(render);
    if(document.hidden||mode==='inside'&&details.active){frameTime=stamp;lastFrameTime=stamp;return;}
    const showStep=frameTime?Math.min((stamp-frameTime)/1000,.25):0;
    const dt=Math.min((stamp-frameTime)/1000,.12);
    if(stamp-lastFrameTime<1000/maxFPS-2)return;
    if(frameTime && stamp-startTime>750){meters.push(stamp-frameTime);if(meters.length>120)meters.shift();}
    frameTime=stamp;lastFrameTime=stamp;
    const time=stamp/1000;
    adapt(stamp,showStep*1000);
    let disturbance=0;
    if(gameSet?.cabinet.visible)gameSet.coinOp?.tick(time,hovered===gameSet,!!press&&!press.blocked&&hovered===gameSet);
    broadcast.before();
    if(mode==='tower'&&!overlayIsOpen){
      plane.tick(showStep);
      // The menu may fly across three stations on the way to one project.
      if(!plane.busy)music.station(atDepth(plane.pos.y));
      score.rail(dt,true,projector.dragging);
      spatialSettings.strength=settings.camera.parallax;
      // Keep small cassettes under the pointer while the parallax settles.
      if(!plane.freeze&&!hovered?.config.exchange&&!hovered?.config.replay&&hovered?.config.type!=='inspect'&&hovered?.config.type!=='print')spacious.frame(dt,spatialSettings,dummyYaw,dummyPitch,spatialDOM,spatialDOM,reduced||coarse);
      planePose();
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
    }else if(mode==='object'){
      objects.tick(dt);
    }else if(entry){
      const duration=reduced?.22:settings.enter.duration*(entry.live ? .62 : entry.device.config.camera?.durationScale??1);
      inside=clamp(inside+Math.min(showStep,.186)*goingIn/duration,0,1);
      targetScreen(inside);
      if(entry.live)entry.live.approach=seek(.12,.82,inside);
      disturbance=entry.live?0:seek(.47,.74,inside)*(1-seek(.82,.98,inside))*settings.enter.glitch*(entry.device.config.camera?.glitchScale??1)*(reduced?.25:1);
      if(inside===1&&goingIn>0){
        mode='inside';goingIn=0;
        if(entry.live)controls.open(entry.live);
        if(entry.content.module){
          plates.pause();details.open(entry.content,entry.device);
        }
      }
      if(inside===0&&goingIn<0){
        plates.release();mode='tower';goingIn=0;entry=null;restoreView();
        document.body.classList.remove('viewing','watching');back.hidden=true;
        if(pendingStation){const {key,open}=pendingStation;pendingStation=null;visit(key,open);}
      }
    }
    camera.updateProjectionMatrix();
    visibility();
    optics.update(dt,camera,inside,overlayIsOpen||broadcast.boot<1);
    markSettings.bend=optics.optics.bend;markSettings.distortion=optics.optics.distortion;
    if(gameSet)gameSet.introLocked=arcadeLocked();
    prints.update(dt,plane.pos.y,mode==='tower'&&!overlayIsOpen,reduced,camera);
    const closest=nearest();
    hovered=projector.dragging?projector.device:available(closest)?closest:null;
    broadcast.prepare(showStep,time,camera);
    const volume=music.level;
    window.stationIdent.sync(primary.cabinet.visible&&mode==='tower'&&!overlayIsOpen,reduced,volume);
    const focused=!plane.panning&&broadcast.boot===1&&mode==='tower'&&!overlayIsOpen&&tune.matches(':focus-visible')&&available(primary)?primary:null;
    const tube=hovered?.screen?hovered:focused;
    const sample=previewOutline(mode==='tower'&&!overlayIsOpen&&!plane.panning&&broadcast.boot===1);
    const look=settings.outline;
    const liveTower=mode==='tower'&&!overlayIsOpen&&!plane.panning&&broadcast.boot===1;
    const showingIdent=broadcast.playing==='entrance'&&hovered===primary;
    const phase=hoverStamp.timing(showingIdent?null:inspector.highlight()??hovered??sample,time,look,motionPreference.matches,liveTower);
    setOutline(phase.device);
    const profile=profileFor(outlined);
    const color=profile.id==='print'?'#ff725e':look[profile.id];
    if(markSettings.color!==color){
      marker.ink.uniforms.outlineColor.value.set(color);
    }
    Object.assign(markSettings,look,{style:profile.id,color,opacity:look.opacity*phase.alpha,
      strike:phase.strike,reveal:phase.reveal,secondary:Math.min(1,look.secondPass*profile.echo)});
    const magnify=hovered?.config.type==='close-up'||hovered?.config.onGlass;
    channels.update(mode==='inside'&&entry?.live?.split!=null?entry.live.index:null,time,reduced);
    canvas.style.cursor=projector.dragging?'grabbing':hovered?.config.projector?'ew-resize':mode==='object'?objects.cursor:plane.dragging?'grabbing':entry?.live&&mode==='inside'?
      (entry.live.split!=null?(channels.over?'pointer':'ew-resize'):entry.live.video||entry.live.frames?'pointer':'zoom-out'):magnify?'zoom-in':hovered?'pointer':'';
    const target=showingIdent?null:hovered??sample;
    let label=target?.config.onGlass&&target.config.label==='ENTER'?'WATCH':target?labelFor(target):'';
    if(target?.config.projector)label=projector.error?'RETRY':('DRAG TO '+label);
    hoverStamp.label(target,label,profileFor(target).id,look,
      hovered?(pointer.x+1)*innerWidth*.5:innerWidth*.5,hovered?(1-pointer.y)*innerHeight*.5:innerHeight*.5,
      projector.dragging,camera,optics.optics,time,motionPreference.matches);
    local.update(dt,time,hovered);
    for(const [needle,base,phase,device] of needles)
      if(device.cabinet.visible)needle.rotation.z=base+(reduced?0:Math.sin(time*1.7+phase)*.038)+local.needleOffset(device);
    const activeSignal=entry?{material:entry.device.screen.panel.material,film:entry.content.film==='field',still:entry.still}:null;
    signals.update(time,settings.signal,activeSignal,entry?.live||entry?.content.module?0:seek(.53,.88,inside),disturbance,reduced);
    plates.select(hovered?.config.type==='directory'?row:-1);
    plates.update(time,plane.busy,settings.show.rate);
    objects.afterPlates();
    projector.tick(dt,!!hovered?.config.projector,liveTower);
    if(tube?.screen.panel.material.visible)tube.screen.panel.material.uniforms.power.value*=1.06;
    controls.refresh();
    if(details.active)plates.pause();
    broadcast.finish(dt,time,camera);
    score.frame(dt,time,mode==='tower'&&!overlayIsOpen,hovered);
    if(mode==='tower'&&!overlayIsOpen&&!plane.busy&&!local.audioOwner&&!score.solo)music.restore();
    lens.draw(scene,camera,optics.optics,settings.light.exposure*(.57+.43*seek(.02,.90,broadcast.boot)),time,disturbance,score);
    marker.render(time,markSettings,outlined,motionPreference.matches,false);
    inspector.tick();
    ident(broadcast.boot,camera);
  }
  window.analogDiagnostics={
    prints:()=>prints.inspect(camera,optics.optics),
    music:()=>music.state(),ident:()=>window.stationIdent.inspect(),
    replay(){if(mode==='tower'&&!plane.busy&&!overlayIsOpen&&!plane.dragging){plane.reset();clearPoint();optics.reset();return broadcast.begin()}return false;},
    score:()=>({...score.inspect(),reduced,motionPreference:motionPreference.matches}),plates:()=>plates.inspect(),stations,
    projector:()=>projector.inspect(),hotelKeys:channels.positions,hotelShift:()=>channels.shift,arcadeLocked,
    receiver(){
      if(objects.inspect())return objects.inspect();
      const w=entry?.live;
      return {directory:order[row]??null,device:entry?.device.id??null,close:!!w,
        decoder:w?.video?.dataset.clip??null,paused:w?.video?.paused??null,
        time:w?.video?.currentTime??null,duration:w?.video?.duration??null,frame:w?.index??null,split:w?.split??null,glassRatio:w?entry.device.screen.width/entry.device.screen.height:null};
    },
    get settings(){return settings;},deviceLayout,set(group,field,value){settings[group][field]=value;apply();},
    // Test the full-frame game coordinates without changing hover or input.
    hotelPointAt(x,y){
      if(entry?.device.config.model!=='hotel81')return null;
      const uv=new T.Vector2(),p=new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2);
      if(pick(p,camera,optics.optics,uv)!==entry.device.id||uv.x<0)return null;
      return hotelPoint(uv);
    },
    pickAt(x,y){
      const p=new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2);
      const id=pick(p,camera,optics.optics);
      return prints.get(id)?.id??score.hit(id,p,camera,optics.optics)?.id??id;
    },
    deviceState(id){const d=devices.get(id);return d?local.state(d):null;},
    inspect(){
      const p=primary.screen.hook.getWorldPosition(markPos).project(camera).clone();
      const featured=[...devices.values()].filter(d=>d.config.enabled&&d.config.type!=='none').map(device=>{
        const center=device.screen?device.screen.hook.getWorldPosition(markPos):device.bounds.getCenter(markPos);
        if(!device.screen)center.z=device.bounds.max.z-.015;
        center.project(camera);
        return {id:device.id,type:device.config.type,point:[(center.x+1)*innerWidth*.5,(1-center.y)*innerHeight*.5],...local.state(device)};
      });
      const now=meters.slice().sort((a,b)=>a-b);
      const debug=gl.getExtension('WEBGL_debug_renderer_info');
      return {show:broadcast.inspect(),pan:plane.inspect(),fov:camera.fov,lens:optics.state(),mode:overlayIsOpen?'overlay':mode,inside,hover:Boolean(hovered),outlined:outlined?.id??null,outline:outlined&&markSettings.enabled?markSettings.style:null,outlineSettings:{...settings.outline},inkFrame:outlined?marker.ink.uniforms.uStep.value:null,qualityStep,hovered: hovered?.id??null,overlay:activeOverlay,featured,orientation:camera.quaternion.toArray(),scrollY,videoTime:signals.video.currentTime,backupFrame:signals.backupFrame,uploadedVideoTimestamp:signals.uploaded,videoPaused:signals.video.paused,videoReady:signals.video.readyState,videoWidth:signals.video.videoWidth,videoError:signals.video.error?.message||null,
        camera:camera.position.toArray(),heroCenter:[(p.x+1)*innerWidth*.5,(1-p.y)*innerHeight*.5],
        css:[innerWidth,innerHeight],resolution:drawSize.toArray(),devices:devices.size,lod:[...devices.values()].filter(d=>d.lod).length,visible,
        calls:renderer.info.render.calls,meshTriangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,
        gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
        glVersion:gl.getParameter(gl.VERSION),
        measuredFrames:now.length,fps:now.length?1000*now.length/now.reduce((a,b)=>a+b,0):0,p95:now[Math.floor(now.length*.95)]||0};
    }
  };
  renderer.info.autoReset=false;
  const frameReset=stamp=>{renderer.info.reset();requestAnimationFrame(frameReset);};
  requestAnimationFrame(frameReset);
  requestAnimationFrame(render);
}
start().catch(error=>{console.error(error);loader.textContent=`Cannot acquire signal. ${error.message}`;});
