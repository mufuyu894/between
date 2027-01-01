import * as T from 'three';
import {stations} from './stack-layout.js';
import {rayScale} from './optical-map.js';
import {skillet,canopy,cotton,bee} from './foley-models.js';
import {makeMeadow} from './undergrowth.js';
import {beatAt,makeHeart} from './cardiac.js';
import {transfer} from './foley-cut.js';
import {soundPairs} from './foley-sound.js';
import {makeWeather} from './rain.js';

const V=T.Vector3;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const seed=i=>.5+Math.sin(34.61*i+2.37)*.5;
const group=base=>{const g=new T.Group();base.add(g);return g};
const enamel=()=>new T.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.75,side:T.DoubleSide});

function airborne(base){
  const n=9,local=new T.Object3D();
  const sides=[false,true].map(w=>{
    const swarm=new T.InstancedMesh(bee(w),w?new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.64,depthWrite:false}):enamel(),n);
    swarm.frustumCulled=false;base.add(swarm);return swarm;
  });
  return (t,mix,motion)=>{
    sides.forEach(o=>o.visible=mix>.017);
    if(mix<=.017)return;
    for(let i=0;i<n;i++){
      const a=t*(1.084+1.17*seed(i))+.92*i;
      const reach=smooth(mix*1.8-i*.062);
      const width=.275+.228*seed(2*i),height=.118+.178*seed(5*i);
      const x=-.171+width*Math.cos(a),y=height*Math.sin(a*2.17-1.41*i)+.03*Math.cos(t*17.6+i);
      local.position.set(x*reach,y*reach,(.121+.25*seed(i*.3))*reach);
      const size=reach*(.026+.036*seed(i*31));
      local.rotation.set(.2,Math.sin(a)*1.38,.18+.54*Math.sin(1.4*a));
      local.scale.setScalar(size);
      local.updateMatrix();sides[0].setMatrixAt(i,local.matrix);
      if(motion)local.rotation.x+=1.14*Math.sin(57.*t+i);
      local.updateMatrix();sides[1].setMatrixAt(i,local.matrix);
    }
    for(const s of sides)s.instanceMatrix.needsUpdate=true;
  };
}
function staticGlass(){
  const image=document.createElement('canvas'),size=152;
  image.width=size;image.height=114;
  const g=image.getContext('2d',{alpha:false}),texture=new T.CanvasTexture(image);
  texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  let prior='';
  const data=g.createImageData(size,114);
  return (t,mix)=>{
    const n=Math.floor(t*10),key=n+'/'+Math.round(mix*20);
    if(prior===key)return texture;
    prior=key;
    for(let i=0;i<data.data.length;i+=4){
      const v=19+Math.random()*46;
      data.data[i]=v;data.data[i+1]=v+6;data.data[i+2]=v+6;data.data[i+3]=255;
    }
    g.putImageData(data,0,0);g.lineWidth=1;g.strokeStyle='#ffe9b2';
    
    for(let j=0;j<=3;j++){
      g.beginPath();
      for(let x=0;x<size;x++){
        const y=Math.sin(x*.23+j*.31+t*5)+Math.sin(x*.62+n)*.23;
        const amp=(2+Math.pow(Math.sin(x*.031+2*t),4)*(11+mix*32))*y;
        g.lineTo(x,57+(j-1.5)*1.8+(1-.13*j)*amp);
      }
      g.globalAlpha=.93-.173*j;g.stroke();
    }
    g.globalAlpha=1;
    texture.needsUpdate=true;return texture;
  };
}

const frames=[[0,.22,.68,.88],[.112,.32,.737,.914],[.213,.41,.789,.952],[.333,.516,.84,1]];
const soloLength=5.88;
const envelope=(v,a,b,c,d)=>smooth((v-a)/(b-a))*smooth((d-v)/(d-c));

// Cabinet anchors are measured in local units from the bottom front edge.
// Only a rigid post, the surface below the ferrule and a pinched seam carry weight.
const objects=[
  {key:'rain',label:'PAN / RAIN',source:'meter-console',mount:[.025,.477,.036],grip:[0,-.551,.036],make:skillet},
  {key:'grass',label:'UMBRELLA / GRASS',source:'inside-right-screen',mount:[.069,.40735,-.027],grip:[-.156,.519,.095],make:canopy},
  {key:'heart',label:'CLOTH / PULSE',source:'mid-wedge-monitor',mount:[.059,1.0605,-.006],grip:[-.025,-.354,.177],make:cotton}
];

function cardiogram(){
  const tape=document.createElement('canvas');tape.width=416;tape.height=304;
  const pen=tape.getContext('2d',{alpha:false}),tex=new T.CanvasTexture(tape);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  let old=-1;
  function peak(a){
    const g=(x,w)=>Math.exp(-(((a-x)/w)**2));
    return 12*g(.14,.035)-14*g(.219,.016)+84*g(.251,.012)-35*g(.27,.019)+29*g(.45,.057);
  }
  return (clock,reduced)=>{
    let b=Math.floor((reduced?1:clock)*26);
    if(b===old)return tex;
    old=b;
    pen.fillStyle='#182524';pen.fillRect(0,0,416,304);
    pen.fillStyle='#82a79449';
    for(let i=0;i<304;i+=27)pen.fillRect(0,i,416,1);
    pen.lineJoin='round';pen.beginPath();
    for(let i=0;i<416;i++){
      const f=(b/26+(i-392)/204+.48)% .79;
      pen.lineTo(i,157-peak((f+.79)%.79)+2*Math.sin(8*f));
    }
    for(const [n,tint] of [[12,'#a7da9960'],[6,'#b0de9b99'],[2.4,'#f0f4c5']]){
      pen.lineWidth=n;pen.strokeStyle=tint;pen.stroke();
    }
    tex.needsUpdate=true;return tex;
  };
}

export function makeFoley(scene,devices,prints,reduced){
  const collection=group(scene),ray=new T.Raycaster(),sample=new T.Vector2(),point=new V(),audio=soundPairs();
  collection.position.y=2.6987771-stations.phones.y;
  collection.name='01 / objects in the room';
  collection.updateWorldMatrix(true,true);
  const shower=makeWeather(collection),glass=staticGlass(),ecg=cardiogram(),scope=devices.get('field-scope');
  const meadow=makeMeadow(collection),heart=makeHeart(),patient=devices.get('mid-wedge-monitor');
  const pairs=[];
  for(const spec of objects){
    const mount=devices.get(spec.source);
    if(!mount)continue;
    const pivot=group(collection);
    pivot.name=spec.label;
    // Never move a prop to a different screen on resize. Reframe this group.
    pivot.position.fromArray(spec.mount);mount.cabinet.localToWorld(pivot.position);
    collection.worldToLocal(pivot.position);
    if(spec.key==='heart')pivot.quaternion.copy(mount.cabinet.quaternion);
    const update=spec.make(pivot);
    pivot.updateWorldMatrix(true,true);
    const bounds=new T.Box3().setFromObject(pivot).expandByScalar(.022);
    const pickMeshes=[];pivot.traverse(o=>{if(o.userData.grip)pickMeshes.push(o)});
    const device={id:'foley-'+spec.key,config:{enabled:true,type:'action',exchange:true,label:spec.label},
      cabinet:pivot,bounds,pickMeshes,movingMount:spec.key==='heart'};
    const anchor=new V(...spec.grip);
    pivot.localToWorld(anchor);
    pairs.push({device,pivot,spec,update,anchor,mix:0,wipe:transfer(pivot,spec.key),cut:0});
  }
  const tv=devices.get('mid-left-monitor');
  if(tv?.screen){
    const anchor=tv.screen.hook.getWorldPosition(new V());
    const colony=group(collection);colony.position.copy(anchor);collection.worldToLocal(colony.position);
    const device={...tv,id:'foley-hive',config:{enabled:true,type:'action',exchange:true,label:'STATIC / HIVE'}};
    pairs.push({device,spec:{key:'hive'},bees:airborne(colony),anchor,mix:0});
  }
  let manual=-1,age=0,visible=false,storm=0;
  function silence(){if(manual!==-1)audio.stop();manual=-1;age=0}
  function play(d){
    const index=pairs.findIndex(f=>f.device===d);
    if(index<0)return;
    silence();manual=index;
    audio.play(pairs[index].spec.key);
  }
  function tick(dt,time,p,near,live,drizzle){
    // A tall viewport can see past a stop. Keep the actual props mounted
    // while any of their supports are in the frustum, even during the flight.
    const around=near||objects.some(x=>devices.get(x.source)?.cabinet.visible)||!!tv?.cabinet.visible;
    visible=live&&around;
    collection.visible=around;storm=0;
    if(!visible||p>0&&p<1)silence();
    if(!around)return;
    if(manual!==-1&&(age+=dt)>soloLength)silence();
    const clock=reduced?0:time;
    for(let i=0;i<pairs.length;i++){
      const f=pairs[i],solo=manual===i;
      const u=solo?age/soloLength:live?p:0;
      const amount=solo?envelope(u,.022,.214,.785,.99):envelope(u,...frames[i]);
      const mix=f.mix=reduced?Number(solo&&u>.115&&u<.875):amount;
      if(f.bees){
        f.bees(clock,mix,!reduced);
        if(tv.cabinet.visible&&near)prints.light(tv,glass(clock,mix),1,.92+.66*mix,.5,.5,.985,.985,.33);
        continue;
      }
      const tempo=solo?Math.max(0,age-.56):clock;
      const {lub,dub}=beatAt(tempo);
      const beat=lub+.72*dub;
      f.update(clock,mix,reduced?0:beat,reduced);
      f.cut=f.wipe(mix,clock);
      if(f.spec.key==='rain'){
        storm=reduced||!live?0:Math.max(mix,drizzle);
        shower(clock,storm);
      }
      if(f.spec.key==='grass')meadow(smooth((mix-.18)/.82),clock);
      if(f.spec.key==='heart'&&mix>.001){
        const reveal=smooth((mix-.15)/.65);
        if(patient?.cabinet.visible)prints.light(patient,heart(tempo,reduced),reveal,1.53+beat*.41,.5,.5,1,1,.18);
        if(scope?.cabinet.visible)prints.light(scope,ecg(tempo,reduced),reveal,1.47+beat*.36,.5,.5,1,1,.14);
      }
    }
    collection.updateMatrixWorld(true);
  }
  function hit(id,p,camera,lens){
    if(!visible)return null;
    sample.copy(p).multiplyScalar(rayScale(p,camera.aspect,lens));
    ray.setFromCamera(sample,camera);
    for(const f of pairs){
      if(f.bees){if(id===tv.id)return f.device;continue}
      if(f.cut>.015||!f.pivot.visible||!ray.ray.intersectsBox(f.device.bounds))continue;
      if(ray.intersectObjects(f.device.pickMeshes,false).length)return f.device;
      if(camera.aspect<1&&!devices.get(id)?.config.enabled&&ray.ray.distanceSqToPoint(f.anchor)<.14*.14)return f.device;
    }
    return null;
  }
  return {tick,hit,play,silence,get solo(){return manual!==-1},get rain(){return storm},reduce(value){reduced=value},inspect:camera=>({
    audio:audio.inspect(),visible,manual:pairs[manual]?.spec.key??null,age,rain:storm,
    items:pairs.map(f=>{
      point.copy(f.anchor).project(camera);
      return {id:f.device.id,mix:f.mix,cut:f.cut,shown:f.pivot?.visible??true,point:[Math.round((1+point.x)*innerWidth*.5),Math.round((1-point.y)*innerHeight*.5)]};
    })
  })};
}
