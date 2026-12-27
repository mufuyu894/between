import * as T from 'three';
import {tr} from './locale.js';
import {programmes} from './content/catalog.js';
import {chinese} from './zh.js';
import {rayScale} from './optical-map.js';

// Cabinet-local dimensions. Leave the VCR displays, tape grips and transport
// switches uncovered. A replay key is a separate physical pick, never a deck.
const mounts=[
  ['phones','field-carrier',-.296,.212,.632],
  ['room','middle-left-deck',-.258,.177,.573],
  ['wall','low-left-deck',-.172,.119,.511],
  ['cane','east-transport',-.054,.194,.603]
];

// Mill a rounded keycap. Generate continuous front UVs for its silk-screen
// print. The chamfer and sidewall use a separate shaded material.
function blank(width,height,depth,r,b){
  const a=width/2-b,c=height/2-b;
  const outline=new T.Shape();
  outline.moveTo(-a+r,-c);outline.lineTo(a-r,-c);outline.quadraticCurveTo(a,-c,a,-c+r);
  outline.lineTo(a,c-r);outline.quadraticCurveTo(a,c,a-r,c);
  outline.lineTo(-a+r,c);outline.quadraticCurveTo(-a,c,-a,c-r);
  outline.lineTo(-a,-c+r);outline.quadraticCurveTo(-a,-c,-a+r,-c);
  const g=new T.ExtrudeGeometry(outline,{depth,steps:1,bevelThickness:b,
    bevelSize:b,bevelSegments:2,curveSegments:4});
  const {position,uv}=g.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*a),.5+position.getY(i)/(2*c));
  return g;
}

function print(stop){
  const sheet=document.createElement('canvas');
  sheet.width=512;sheet.height=136;
  const c=sheet.getContext('2d');
  const red=c.createLinearGradient(0,0,0,136);
  for(const [x,col] of [[0,'#ffa876'],[.065,'#d9593d'],[.18,'#a73823'],[.58,'#8d291b'],[.93,'#b04128'],[1,'#e96e43']])red.addColorStop(x,col);
  c.fillStyle=red;c.fillRect(0,0,512,136);
  const sides=c.createLinearGradient(0,0,512,0);
  sides.addColorStop(0,'#47101ccf');sides.addColorStop(.045,'#74080011');
  sides.addColorStop(.40,'#b5542211');sides.addColorStop(.89,'#5c000015');sides.addColorStop(1,'#26060095');
  c.fillStyle=sides;c.fillRect(0,0,512,136);
  // A narrow break and three grip cuts leave the legend legible at a glance.
  for(let i=0;i<3;i++){
    const x=437+18*i;
    c.fillStyle='#ed8056';c.fillRect(x,26,6,86);c.fillStyle='#81251d';c.fillRect(x-2,24,6,86);
  }
  c.fillStyle='#76221c';c.fillRect(144,19,3,98);
  c.fillStyle='#dc654a';c.fillRect(147,19,2,98);
  c.fillStyle=c.strokeStyle='#fff3cc';c.lineWidth=13;c.lineCap='butt';
  c.shadowColor='#521713';c.shadowBlur=3;c.shadowOffsetY=3;
  if(stop)c.fillRect(45,36,64,64);
  else{
    c.beginPath();c.arc(77,68,36,-.91*Math.PI,.83*Math.PI);c.stroke();
    c.beginPath();c.moveTo(18,35);c.lineTo(76,51);c.lineTo(33,80);c.closePath();c.fill();
  }
  c.font=tr('900 76px "Helvetica Neue",Arial,sans-serif','900 91px "PingFang SC","Microsoft YaHei",sans-serif');
  c.textAlign='center';c.textBaseline='middle';
  c.fillText(stop?tr('STOP','停止'):tr('REPLAY','重播'),287,tr(72,73),240);
  c.shadowColor='transparent';
  let seed=231;
  function speck(){seed=seed*16807%2147483647;return seed/2147483647}
  for(let i=0;i<2750;i++){
    c.fillStyle=i%2?'rgba(39,12,5,.21)':'rgba(255,234,161,.18)';
    c.fillRect(speck()*512,speck()*136,1+speck()*2,speck()*1.8);
  }
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function createReplayKeys(scene,devices,camera,lens){
  const brass=new T.MeshStandardMaterial({color:0xb88954,roughness:.58,metalness:.41});
  const steel=new T.MeshStandardMaterial({color:0x37261d,roughness:.63,metalness:.2});
  const bakelite=new T.MeshStandardMaterial({color:0x911e10,roughness:.45,metalness:.09});
  const rim=blank(1,.308,.042,.032,.010);
  const recess=blank(.974,.273,.014,.022,.007);
  const keycap=blank(.922,.243,.046,.017,.012);
  const maps=[print(false),print(true)];
  const parts=mounts.filter(([,id])=>devices.has(id)).map(([key,hostId,x,y,width])=>{
    const host=devices.get(hostId);
    const root=new T.Group();root.name='replay-'+key;
    root.position.set(x,y,-.025);
    host.cabinet.localToWorld(root.position);
    host.cabinet.getWorldQuaternion(root.quaternion);
    root.scale.setScalar(width);
    scene.add(root);
    function add(g,m,z){
      const mesh=new T.Mesh(g,m);
      mesh.position.z=z;root.add(mesh);
      return mesh;
    }
    add(rim,brass,0);
    add(recess,steel,.047);
    const face=new T.MeshBasicMaterial({map:maps[0]});
    const cap=add(keycap,[face,bakelite],.062);
    root.updateMatrixWorld(true);
    const name=programmes[key].short;
    const button={legend:()=>tr(name,chinese(name)??name)+'  [R]',id:root.name,cabinet:root,running:false,config:{type:'action',label:'REPLAY',enabled:true,replay:key},
      bounds:new T.Box3().setFromObject(root),pickMeshes:root.children};
    return {host,root,button,face,cap,key,depth:0,width};
  });
  window.addEventListener('between-language',()=>{
    for(let i=0;i<maps.length;i++){maps[i].dispose();maps[i]=print(i===1)}
    for(const p of parts)p.face.map=maps[Number(p.button.running)];
  });
  const ray=new T.Raycaster(),sample=new T.Vector2(),centre=new T.Vector3(),local=new T.Vector3();
  const inverse=new T.Matrix4(),plate=new T.Plane(new T.Vector3(0,0,1),-.10);
  function update(dt,time,hover,active,reduced){
    for(const p of parts){
      const running=active===p.key;
      p.button.running=running;
      p.root.visible=p.host.cabinet.visible;
      if(!p.root.visible)continue;
      const aimed=p.button===hover;
      p.face.map=maps[Number(running)];
      const depression=running?1:aimed?.17:0;
      p.depth+= (depression-p.depth)*(reduced?1:1-Math.exp(-dt*37));
      p.cap.position.z=.062-.035*p.depth;
      p.face.color.setScalar(running?(reduced?1.2:1.25+.10*Math.sin(time*5.3)):aimed?1.25:.78);
      p.root.updateMatrixWorld(true);
    }
  }
  function hit(id,pointer){
    // Intersect the physical key plane, in corrected lens coordinates. Add
    // touch slop to passive trim, never over another active object.
    sample.copy(pointer).multiplyScalar(rayScale(pointer,camera.aspect,lens));
    ray.setFromCamera(sample,camera);
    for(const p of parts){
      if(!p.root.visible)continue;
      inverse.copy(p.root.matrixWorld).invert();
      localRay.copy(ray.ray).applyMatrix4(inverse);
      if(!localRay.intersectPlane(plate,local))continue;
      const x=Math.abs(local.x),y=Math.abs(local.y);
      if(x<.50&&y<.155)return p.button;
      if(id!==p.host.id&&devices.get(id)?.config.enabled)continue;
      const dist=centre.setFromMatrixPosition(p.root.matrixWorld).distanceTo(camera.position);
      const size=innerHeight*p.width/(2*dist*Math.tan(camera.fov*Math.PI/360));
      const min=touch.matches||camera.aspect<.8?22:11;
      if(x<Math.max(.5+2/size,min/size)&&y<Math.max(.155+2/size,min/size))return p.button;
    }
    return null;
  }
  const localRay=new T.Ray(),touch=matchMedia('(any-pointer: coarse)');
  function inspect(){
    return parts.map(p=>{
      centre.set(0,0,.10);p.root.localToWorld(centre).project(camera);
      sample.set(centre.x,centre.y);
      for(let i=0;i<4;i++){
        const k=rayScale(sample,camera.aspect,lens);
        sample.set(centre.x/k,centre.y/k);
      }
      return {id:p.button.id,key:p.key,host:p.host.id,running:p.button.running,
        point:[Math.round((sample.x+1)*innerWidth/2),Math.round((1-sample.y)*innerHeight/2)],
        visible:p.root.visible&&Math.max(Math.abs(sample.x),Math.abs(sample.y),Math.abs(centre.z))<1};
    });
  }
  return {hit,inspect,update,buttons:parts.map(p=>p.button)};
}
