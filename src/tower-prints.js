import * as T from 'three';
import {printFile,printLocale} from './print-assets.js';
import {asset} from './assets.js';
import {rayScale} from './optical-map.js';

// The datum is the top-left of the unbent sheet in cabinet coordinates.
// Each host has its own depth, yaw and roll. All dimensions after width
// are the original printer's units, independent of the browser viewport.
const mounts=[
  ['phones','field-west-screen',-.3552,.0974,.015,1.1125,312,69,0],
  ['room','large-404',.873,1.188,.005,.256,68,182,0],
  ['wall','low-center-crt',-.5497,.0685,.020,.983,272,89,0],
  ['cane','echo-log',-.1639,.6091,.035,.455,123,145,-.014],
  ['about','master-vcr',.5721,.0723,.18,.477,134,178,-.065]
];
const stocks=[
  {rate:20,damp:.66,limit:1.02,up:1,down:.71,lip:1},
  {rate:18,damp:.69,limit:.84,up:.91,down:1,lip:1},
  {rate:21,damp:.73,limit:.65,up:1,down:.7,lip:5},
  {rate:16,damp:.72,limit:.90,up:.68,down:1,lip:1},
  {rate:14.4,damp:.64,limit:2.71,up:1,down:.94,lip:9}
];

function paperTexture(image,w,h,shadow=false){
  const canvas=document.createElement('canvas');
  const pad=shadow?16:0;
  canvas.width=(w+pad*2)*2;canvas.height=(h+pad*2)*2;
  const ctx=canvas.getContext('2d');
  ctx.filter=shadow?'blur(7px)':'sepia(24%) saturate(74%) blur(.68px)';
  ctx.drawImage(image,pad*2,pad*2,w*2,h*2);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// Trace the die-cut edge once. The marker silhouette, depth and pointer hits
// all use this same curved surface so a ragged corner never eats a replay click.
function dieCut(image,w,h){
  const canvas=document.createElement('canvas');
  const W=canvas.width=image.width,H=canvas.height=image.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0);
  const data=ctx.getImageData(0,0,W,H).data;
  const pos=[],uv=[],faces=[],rows=24;
  let start=-1;
  for(let x=0;x<W;x++){
    let top=0,bottom=H-1;
    while(top<H&&data[(top*W+x)*4+3]<105)top++;
    if(top===H)continue;
    while(bottom>top&&data[(bottom*W+x)*4+3]<105)bottom--;
    if(start>=0&&x-start<Math.ceil(W/88)&&x<W-1)continue;
    start=x;
    for(let j=0;j<=rows;j++){
      const u=(x+.5)/W,v=(top+(bottom+1-top)*j/rows)/H;
      const k=pos.length/3,l=k-rows-1;
      pos.push(u*w,-v*h,0);uv.push(u,1-v);
      if(l>=0&&j>0)faces.push(l-1,l,k-1,l,k,k-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(faces);
  return g;
}

function bend(s){
  const {index:i,w,h,theta,curve,twist,body}=s;
  const geo=body.geometry,p=geo.attributes.position,uv=geo.attributes.uv;
  const side=i===1,base=i===3;
  // Integrate a circular arc from the clamped edge. Its projected length
  // shrinks as the sheet rises; tape and the clamped edge stay in place.
  for(let k=0;k<p.count;k++){
    const x=w*uv.getX(k),y=h*(1-uv.getY(k));
    const len=side?x:base?h-y:y;
    const d=Math.max(0,len-stocks[i].lip),f=d/(side?w:h);
    const a=(side?y/h:x/w)-.5;
    const half=.5*(curve+.12+.08*Math.sin(9*a))*f;
    const angle=theta+half+twist*a*f;
    const reach=Math.abs(half)<.0001?d:d*Math.sin(half)/half;
    const retreat=d-reach*Math.cos(angle);
    p.setXYZ(k,side?x-retreat:x,side?-y:-y+(base?-retreat:retreat),reach*Math.sin(angle));
  }
  p.needsUpdate=true;
  geo.computeBoundingBox();geo.computeBoundingSphere();
  s.bounds.copy(geo.boundingBox).applyMatrix4(body.matrixWorld);
  s.shadow.material.opacity=.72*Math.max(0,1-theta*1.25);
  s.movingMount=!!theta;
}

function spring(s,dt){
  const {index:i}=s,{rate,damp,limit,up,down}=stocks[i];
  const peak=limit*(s.sign<0?up:down);
  const count=Math.max(1,Math.ceil(dt*135)),d=dt/count;
  for(let n=0;n<count;n++){
    const target=peak*Math.min(1,s.air);
    s.speed+=((target-s.theta)*rate*rate-2*damp*rate*s.speed)*d;
    s.theta+=s.speed*d;
    if(s.theta<0){s.theta=0;s.speed*=-.21}
    s.curve+=((-.051*s.speed+.14*s.theta)-s.curve)*(1-Math.exp(-23*d));
    s.twist+=(s.sign*(.13*s.theta+.035*s.speed)-s.twist)*(1-Math.exp(-18*d));
    s.air*=Math.exp(-d*(i===4?3.65:5.1));
  }
  if(s.air+s.theta+Math.abs(s.speed)*.06+Math.abs(s.curve)+Math.abs(s.twist)<.007)reset(s);
}
function reset(s){s.air=s.theta=s.speed=s.curve=s.twist=0}

function mountPrint(scene,host,params,index){
  const [station,,x,y,z,width,w,h,roll]=params;
  const root=new T.Group();
  root.name='print-'+station;
  root.position.copy(host.cabinet.localToWorld(new T.Vector3(x,y,z)));
  host.cabinet.getWorldQuaternion(root.quaternion);
  root.rotateZ(roll);
  root.scale.setScalar(width/w);
  root.visible=false;
  scene.add(root);
  const s={index,station,w,h,id:root.name,config:{enabled:true,type:'print',label:'INSPECT'},
    pickMeshes:[],bounds:new T.Box3(),cabinet:root,sign:-1};
  reset(s);
  const loader=new T.TextureLoader(),dir='content/prints/';
  const tape=loader.load(asset(dir+'mount'+index+'.png'));
  tape.colorSpace=T.SRGBColorSpace;
  function layer(map,width,height,dx,dy,z,color){
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),
      new T.MeshBasicMaterial({map,color,transparent:true,depthWrite:false}));
    mesh.position.set(w/2+dx,-h/2+dy,z);
    root.add(mesh);
    return mesh;
  }
  layer(tape,w+72,h+72,0,0,1.5,0xe5d6c2);
  // Changing language swaps textures without resetting the moving sheet,
  // its shadow or its pick geometry. Ignore late responses from older requests.
  let request=0;
  function reload(){
    const id=++request,language=printLocale();
    s.ensureReverse=null;
    loader.load(printFile('slip'+index+'.png',language),source=>{
      if(request!==id){source.dispose();return}
      const image=source.image,map=paperTexture(image,w,h);
      if(s.body){
        s.body.material.map.dispose();
        s.body.material.map=map;
      }else{
        const geometry=dieCut(image,w,h);
        const material=new T.MeshBasicMaterial({map,color:0xc3b69e,side:T.DoubleSide});
        s.body=new T.Mesh(geometry,material);
        s.shadow=layer(paperTexture(image,w,h,true),w+32,h+32,1,-4,-.8,0x160a05);
        root.add(s.body);s.pickMeshes.push(s.body);
        root.updateMatrixWorld(true);
        bend(s);
      }
      s.language=language;
      source.dispose();
      if(index===4)s.ensureReverse=()=>{
        s.ensureReverse=null;
        loader.load(printFile('ink4b.webp',language),back=>{
          if(request!==id){back.dispose();return}
          const map=paperTexture(back.image,w,h);
          map.repeat.x=-1;map.offset.x=1;
          if(s.verso){
            s.verso.material.map.dispose();
            s.verso.material.map=map;
          }else{
            s.body.material.side=T.FrontSide;s.body.material.needsUpdate=true;
            s.verso=new T.Mesh(s.body.geometry,new T.MeshBasicMaterial({map,color:0xb3a58c,side:T.BackSide}));
            root.add(s.verso);s.pickMeshes.push(s.verso);
            root.updateMatrixWorld(true);
          }
          back.dispose();
        });
      };
    });
  }
  reload();
  window.addEventListener('between-language',reload);
  return s;
}

// Project through the same glass used by the pointer and native device labels.
function rect(s,camera,lens){
  const box=s.bounds.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const corner=(x,y)=>{
    const q=new T.Vector2(x,y),v=q.clone();
    for(let i=0;i<4;i++)v.copy(q).divideScalar(rayScale(v,camera.aspect,lens));
    return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];
  };
  const [left,top]=corner(box.min.x,box.max.y),[right,bottom]=corner(box.max.x,box.min.y);
  return {left,top,right,bottom,width:right-left,height:bottom-top};
}

export function createTowerPrints(scene,devices){
  const items=[];
  mounts.forEach((params,i)=>{
    const host=devices.get(params[1]);
    if(host)items.push(mountPrint(scene,host,params,i));
  });
  let draft=0,previousY;
  return {
    items,rect,
    get:id=>items.find(s=>s.id===id),
    gust(delta){draft+=delta},
    update(dt,y,show,reduced,camera){
      const travel=y-(previousY??y);
      previousY=y;
      const delta=draft||travel*55;
      draft=0;
      for(const s of items){
        if(!s.body)continue;
        s.cabinet.visible=show;
        const weight=Math.min(1,Math.max(0,(4.5-Math.abs(camera.position.y-s.cabinet.position.y))*.5));
        if(!reduced&&show&&weight)s.ensureReverse?.();
        if(!reduced&&show&&weight&&delta){
          s.air=Math.min(1.78,s.air+Math.abs(delta)*weight/205);
          s.sign=Math.sign(delta);
        }
        if(s.air||s.theta||s.speed||s.twist||s.curve){
          if(reduced||!show||!weight)reset(s);
          else spring(s,Math.min(dt,.1));
          bend(s);
        }
      }
    },
    inspect:(camera,lens)=>items.filter(s=>s.body).map(s=>({id:s.id,index:s.index,language:s.language,angle:s.theta,...rect(s,camera,lens)}))
  };
}
