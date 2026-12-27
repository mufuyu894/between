import {collectible} from './collectibles.js';
import {phonograph} from './phonographs.js';
import {installHooks} from './hooks.js';
import {applySleeve} from './tape-label.js';
import {installLoom} from './cable-runs.js';
import {installContactShade} from './contact-shade.js';
import {buildHiFi} from './hifi-64.js';
import {buildSpeaker} from './speaker-64.js';
import {buildTV} from './tv-64.js';
import {installRoom} from './room-64.js';
import {floor} from './pile-64.js';
import {fitMiniLid} from './shell-gaps.js';
import {fitCoinOp} from './coin-op.js';
import * as T from 'three';
import {installMechanics} from './transport-parts.js';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {placements,stations,bearings,assembled} from './stack-layout.js';
import {configureDevice, needsHardware} from './device-config.js';
import {finishCabinet} from './cabinet-finish.js';
import {installDevicesHardware} from './device-hardware.js';

const sourcesByKind={
  arcade:'coin_op',projector:'cine8',walkman:'pocket_recorder',twin:'radio_twin',
  box:'television_02',wood:'television_01',tape:'cassette_player',portable:'portable_cassette_player',
  radio:'vintage_radio_transceiver',meter:'retro_multimeter',deck:'vcr_deck',stereo:'stereo_boombox',
  upright:'upright_speaker',monitor:'studio_monitor',mini:'portable_crt',
  'wood-radio':'wood_radio','loose-tape':'audio_tape',vhs:'video_tape',
};
export const screenPalette={
  roll:'#ddffff',echo:'#bedccf', horizon:'#efcad8', index:'#e4c9af', terminal:'#f2c3b9',
  hero:'#f7e6fa', program:'#c1cbf6', four:'#e5bcf8', wave:'#afc9a9', number:'#ffd098',
  red:'#f0ae96', menu:'#ced2ff', bars:'#e5d8d1', snow:'#c6c6e5', off:'#b0958d', meter:'#f4c38d',
};
const frame=new T.MeshStandardMaterial({color:'#191517',metalness:.04,roughness:1});
const jacket=new T.MeshStandardMaterial({color:'#1e1518',metalness:.03,roughness:.76});
const rubber=new T.MeshStandardMaterial({color:'#4a2f29',metalness:.02,roughness:.8});
const patchGeom=new T.BoxGeometry(1,1,1);
const ledGeom=new T.SphereGeometry(1,8,6);
const lamps=['#af5b2a','#874b39','#8b8755','#9d5530'].map(color=>new T.MeshStandardMaterial({color:'#3c2421',emissive:color,emissiveIntensity:1.5,roughness:.34}));

function box(name,parent,material,x,y,z,w,h,d){
  const mesh=new T.Mesh(patchGeom,material);
  mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
}
function normalize(scene, select){
  const original=scene.clone(true);
  if(select){
    for(const item of [...original.children])if(!select(item.name))original.remove(item);
  }
  const limits=new T.Box3().setFromObject(original);
  const size=limits.getSize(new T.Vector3());
  const middle=limits.getCenter(new T.Vector3());
  const anchor=new T.Vector3(middle.x,limits.min.y,limits.max.z);
  original.position.sub(anchor);
  const node=new T.Group();node.add(original);
  return {node,size,anchor};
}
function glassSurface(glass){
  const {x,y,width,height,segments,depths}=glass;
  const geometry=new T.PlaneGeometry(width,height,segments,segments);
  const p=geometry.attributes.position;
  for(let row=0;row<=segments;row++) for(let column=0;column<=segments;column++){
    const i=row*(segments+1)+column;
    p.setXYZ(i,p.getX(i)+x,p.getY(i)+y,depths[(segments-row)*(segments+1)+column]+.0047);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function cable(parent,points,number){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const geometry=new T.TubeGeometry(curve,78,number%3===0?.013:.008,5);
  const wire=new T.Mesh(geometry,number%3===0?rubber:jacket);
  wire.castShadow=true;wire.receiveShadow=true;wire.name='Suspended signal lead';parent.add(wire);
}
function labelTexture(lines){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=112;
  const c=canvas.getContext('2d');
  c.fillStyle='#997555';c.fillRect(0,0,256,112);
  for(let i=0;i<39;i++){
    c.strokeStyle=i%3?'#b89b77':'#6a4c3c';c.globalAlpha=.20;
    c.beginPath();c.moveTo(0,i*3.3);c.lineTo(256,i*3.3+Math.sin(i)*4);c.stroke();
  }
  c.globalAlpha=1;c.fillStyle='#2c2629';c.font='bold 26px monospace';c.fillText(lines[0],19,42);
  c.font='21px monospace';c.fillText(lines[1],19,79);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map:texture,roughness:1,side:T.DoubleSide});
}

export async function loadTower(scene,signals,url,extend=true,progress=()=>{}){
  const loader=new GLTFLoader();
  const activeKinds=new Set(placements.map(row=>row[1]));
  activeKinds.add('radio'); // also provides the detached loudspeaker
  if(activeKinds.has('loose-tape'))activeKinds.add('vhs');
  const required=Object.entries(sourcesByKind).filter(([kind])=>activeKinds.has(kind));
  let loaded=0;
  progress(loaded,required.length);
  const [models,screens,backData]=await Promise.all([
    Promise.all(required.map(async ([kind,name])=>{
      const {scene:model}=await loader.loadAsync(url(name+'.glb'));
      progress(++loaded,required.length);
      return [kind,model];
    })),
    fetch(url('glass.json')).then(r=>{if(!r.ok)throw Error('CRT geometry missing');return r.json();}),
    assembled?null:fetch(url('recess.bin')).then(r=>r.arrayBuffer()),
  ]);
  const lod=new Map();
  if(backData){
  const header=JSON.parse(new TextDecoder().decode(backData.slice(0,512)));
  let offset=512;
  for(const [key,length] of Object.entries(header)){
    const geometry=new T.BufferGeometry();
    const buffer=new T.InterleavedBuffer(new Float32Array(backData,offset,length/4),5);
    geometry.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));
    geometry.setAttribute('uv',new T.InterleavedBufferAttribute(buffer,2,3));
    lod.set(key,geometry);offset+=length;
  }
  }
  const rearMaterials=new WeakMap();
  const sourceScenes=Object.fromEntries(models);
  const sources=Object.fromEntries(models.map(([kind,model])=>{
    const select=kind==='radio'?name=>!name.endsWith('speaker'):kind==='meter'?name=>!name.includes('cables'):undefined;
    return [kind,normalize(model,select)];
  }));
  sources['vintage-speaker']=normalize(sourceScenes.radio,name=>name.endsWith('speaker'));
  for(const [kind,model] of Object.entries(sources)){
    const glass=screens[sourcesByKind[kind]];
    if(!glass)continue;
    model.screen=glassSurface(glass);
    model.screenInfo=glass;
  }
  if(assembled){
    for(const k of ['hotel81','walnut64','ivory64','studio64'])sources[k]=buildTV(k);
    for(const k of ['dial64','amp64','video64'])sources[k]=normalize(buildHiFi(k));
    for(const k of ['cone64','cloth64','cass64'])sources[k]=normalize(buildSpeaker(k));
  }
  const tower=new T.Group();tower.name='Continuous media tower';scene.add(tower);
  const materialCache=new WeakMap();
  const needles=[];
  const devices=new Map();
  const audit=[];
  function install([id,kind,signal,width,x,y,z,roll,yaw,variant,shape=[1,1]]){
    if(assembled&&id==='large-404')kind='hotel81';
    const config=configureDevice(id,kind,signal);
    if(kind==='loose-tape'&&config.object?.deck&&config.object.deck!=='archive-reels'){
      kind=config.model='vhs';
    }
    const record=config.record&&phonograph(T,kind==='gramophone');
    const loose=['headphones','key','cd'].includes(kind);
    const original=record?.root||(loose&&collectible(T,kind));
    // Keep the real spindle and tonearm under their own live transforms.
    let model=sources[kind];
    if(original){
      const b=new T.Box3().setFromObject(original,true);
      const size=b.getSize(new T.Vector3()),node=new T.Group();
      const anchor=b.getCenter(new T.Vector3());anchor.y=b.min.y;anchor.z=b.max.z;
      original.position.sub(anchor);node.add(original);
      model={size,node,anchor};
    }
    signal=config.screen;
    const cabinet=new T.Group(),group=original?model.node:model.node.clone(true);
    const scale=width/model.size.x;
    group.scale.set(scale,scale*shape[0],scale*shape[1]);
    cabinet.name=id;
    cabinet.rotation.set(kind==='cd'?-.19:0,yaw,roll,'YXZ');
    cabinet.position.set(x,y,z);
    cabinet.add(group);
    if(kind==='mini')fitMiniLid(T,cabinet,width,shape);
    const limits=new T.Box3().setFromObject(cabinet);
    const height=model.size.y*group.scale.y;
    tower.add(cabinet);
    const dimensions=model.size.clone().multiply(group.scale);
    const bodyCenter=new T.Vector3(0,dimensions.y/2,-dimensions.z/2).applyQuaternion(cabinet.quaternion).add(cabinet.position);
    audit.push({id,kind,signal,scale:group.scale.toArray(),bounds:[limits.min.toArray(),limits.max.toArray()],
      dimensions:dimensions.toArray(),center:bodyCenter.toArray(),orientation:cabinet.quaternion.toArray()});
    const scripts={hotel81:'tv',walnut64:'tv',studio64:'tv',ivory64:'tv',dial64:'hifi',video64:'hifi',amp64:'hifi',cloth64:'speaker',cone64:'speaker',cass64:'speaker'};
    const device={id,config,modelFile:scripts[kind]?'src/'+scripts[kind]+'-64.js':(sourcesByKind[kind]||sourcesByKind.radio)+'.glb',mount:bearings[id],scale:group.scale.toArray(),cabinet,bounds:limits,pickMeshes:[],needle:null,lamps:[],screen:null,currentChannel:signal};
    if(original)device.modelFile=record?'src/phonographs.js':'src/collectibles.js';
    if(record)device.record=record;
    devices.set(id,device);
    const tick=devices.size;
    group.traverse(o=>{
      if(!o.isMesh)return;
      device.pickMeshes.push(o);
      if(original)return;
      if(id.startsWith('back-')){
        o.renderOrder=2;
        const geometry=lod.get(sourcesByKind[kind==='vintage-speaker'?'radio':kind]+'/'+o.name);
        if(geometry){
          o.geometry=geometry;
          if(!rearMaterials.has(o.material)){
            const mat=new T.MeshBasicMaterial({map:o.material.map,color:new T.Color('#655057').multiply(o.material.color)});
            rearMaterials.set(o.material,mat);
          }
          o.material=rearMaterials.get(o.material);device.lod=true;
          return;
        }
      }
      if(o.name.toLowerCase().includes('needle')){
        device.needle=o;needles.push([o,o.rotation.z,tick,device]);
      }
      const coat=m=>{
        let alternatives=materialCache.get(m);
        if(!alternatives)materialCache.set(m,alternatives=new Map());
        const tint=({ 'port-return':'#b58362','echo-index':'#72988e','field-scope':'#90a89c','east-micro':'#9ba297','low-right-monitor':'#bbb49d','star-base':'#c8a376','middle-left-crt':'#ce8f6c' })[id];
        const finishKey=tint?id:kind==='monitor'&&(id==='right-over-film'||id==='mid-left-monitor')?id:kind+variant;
        if(!alternatives.has(finishKey)){
          const finish=finishCabinet(m,kind,variant,id);
          if(tint&&/Bakelite/.test(m.name))finish.color.set(tint);
          alternatives.set(finishKey,finish);
        }
        return alternatives.get(finishKey);
      };
      const prepare=m=>{
        if(kind==='vhs'||kind==='loose-tape')return m;
        const shaded=coat(m);
        if(kind!=='deck'||!/^(Clock|LED_Green|LED_Red)([. ]|$)/i.test(m.name))return shaded;
        const lamp=shaded.clone();
        device.lamps.push({material:lamp,level:lamp.emissiveIntensity,stop:/red/i.test(m.name)});
        return lamp;
      };
      o.material=Array.isArray(o.material)?o.material.map(prepare):prepare(o.material);
    });
    if(config.object&&!loose)applySleeve(group,model.size,config);
    if(!device.lod&&needsHardware(id,kind))installDevicesHardware(device,kind,group,model.anchor);
    installMechanics(device,group,width);
    if(kind==='arcade')fitCoinOp(device,group,model.anchor);
    if(model.screen&&signal){
      const panel=new T.Mesh(model.screen,signals.make(signal,screenPalette[signal],.345*tick));
      const aperture=model.screen.userData.fittedGlass;
      if(aperture)panel.material.uniforms.aperture.value.fromArray(aperture);
      panel.material.userData.freeRun=!config.enabled;
      panel.position.copy(model.anchor).multiplyScalar(-1);
      // Each opaque CRT writes the frontmost depth before shading shells
      // and hardware behind it. Closer rims and wires still pass the depth test.
      panel.renderOrder=-1;
      panel.material.polygonOffset=true;
      panel.material.polygonOffsetFactor=-2;
      panel.material.polygonOffsetUnits=-3;
      group.add(panel);
      const face=model.screenInfo;
      const hook=new T.Object3D();hook.position.set(face.x,face.y,face.depths[Math.floor(face.depths.length/2)]+.0047);
      panel.add(hook);
      device.screen={panel,hook,width:face.width*scale,height:face.height*group.scale.y};
      device.pickMeshes.push(panel);
      if(!scripts[kind]&&kind!=='arcade'&&(signal!=='off'||config.type==='channel')){
        const led=new T.Mesh(ledGeom,lamps[variant%lamps.length]);
        led.position.set(width*.37,height*.147,.010);led.scale.set(.008,.008,.0037);
        led.visible=signal!=='off';device.screen.led=led;cabinet.add(led);
      }
    }
  }
  for(const row of placements)if(extend||row[5]>-1.8)install(row);
  installHooks(T,tower,devices);
  // Keep structure behind the cabinets while preserving the gaps at the front.
  if(assembled)installRoom(tower,devices,floor,cable);
  else {
  box('Recessed cavity wall',tower,frame,0,-11,-3.43,15,34,.16);
  installLoom(tower,cable,stations,extend);
  }
  if(extend)installContactShade(devices);
  // Baked adjustable feet and short, hidden rear ties share one draw.
  // Keep this static batch out of the interactive mesh raycast.
  const pads=[];
  for(const d of devices.values()){
    for(const key of ['pads','pins'])for(const [x,y,z,r,h] of d.mount?.[key]??[]){
      const q=new T.Object3D();
      q.position.copy(d.cabinet.position).add(new T.Vector3(x,y,z));
      q.scale.set(r,h,r);
      if(key==='pins')q.rotation.x=Math.PI/2;
      q.updateMatrix();pads.push(q.matrix);
    }
  }
  let cullMounts=()=>{};
  if(pads.length){
    const parts=new T.InstancedMesh(new T.CylinderGeometry(.96,1,1,8),jacket,pads.length);
    parts.name='Isolation feet and recessed fixings';
    // Draw only fixings whose own volume intersects the view. One shared
    // dynamic instance buffer, untouched while the same hardware is visible.
    parts.geometry.computeBoundingBox();
    const boxes=pads.map(m=>parts.geometry.boundingBox.clone().applyMatrix4(m));
    const indices=new Int32Array(pads.length).fill(-1);
    parts.frustumCulled=false; parts.count=0;
    parts.instanceMatrix.setUsage(T.DynamicDrawUsage);
    cullMounts=frustum=>{
      let n=0,dirty=false;
      for(let i=0;i<boxes.length;i++){
        if(!frustum.intersectsBox(boxes[i]))continue;
        if(indices[n]!==i){
          parts.setMatrixAt(n,pads[i]);indices[n]=i;dirty=true;
        }
        n++;
      }
      if(dirty)parts.instanceMatrix.needsUpdate=true;
      parts.count=n;parts.visible=n>0;
    };
    scene.add(parts);
  }
  // The mounting frame is fixed. Compute the complete scene once, then
  // traverse only the moving chassis that are in view. Lights remain live.
  scene.updateMatrixWorld(true);
  scene.matrixAutoUpdate=false;tower.matrixAutoUpdate=false;
  for(const device of devices.values())if(device.screen){
    device.glassBounds=new T.Box3().setFromObject(device.screen.panel).expandByScalar(.014);
    device.bounds.union(device.glassBounds);
  }
  // Immutable mounting transforms. Rotary mechanisms and moving parts remain local.
  for(const d of devices.values()){
    d.movingMount=!!(d.record||d.motion||d.needle||d.dial||d.coinOp);
    if(!d.movingMount)d.cabinet.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});
    else{d.cabinet.updateMatrix();d.cabinet.matrixAutoUpdate=false}
  }
  // Keep the original static shadow pass off objects that can leave their hook.
  for(const d of devices.values()){
    if(d.record||d.config.object)continue;
    d.cabinet.children[0].children[0].traverse(mesh=>{
      if(mesh.isMesh&&mesh!==d.needle){mesh.castShadow=true;mesh.receiveShadow=true;}
    });
  }
  const deviceMeshes=new Set([...devices.values()].flatMap(device=>device.pickMeshes));
  const strayMeshes=[];
  tower.traverse(node=>{if(node.isMesh&&!deviceMeshes.has(node))strayMeshes.push(node);});
  const blockers=strayMeshes.map(mesh=>({mesh,bounds:new T.Box3().setFromObject(mesh)}));
  return {devices,needles,blockers,cullMounts,deviceLayout:audit};
}
