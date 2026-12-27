import * as T from 'three';

// Mount in cabinet front-space, one unit = case width. The original stereo
// enclosure, switches, feet, and trim are shared with the stock GLB.
const disk=new T.CircleGeometry(1,64), plane=new T.PlaneGeometry(1,1);
const spindle=new T.CylinderGeometry(1,1,1,40).rotateX(Math.PI/2);
const slab=new T.BoxGeometry(1,1,1);
const cache=new Map();
function cached(id,fn){if(!cache.has(id))cache.set(id,fn());return cache.get(id)}
function metal(color,roughness=.45){
  return cached(color,()=>new T.MeshStandardMaterial({color,roughness,metalness:.43}));
}
function movementPart(parent,name,geometry,material,x,y,z,w,h,d=1){
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;parent.add(mesh);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);return mesh;
}
function texture(w,h,paint,surface=false){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return surface?new T.MeshStandardMaterial({map,alphaTest:.45,metalness:.44,roughness:.408}):
    new T.MeshBasicMaterial({map,toneMapped:false});
}
function flange(warm){
  // Cutouts leave the separate dark tape pack visible beneath the rotary flange.
  return cached('flange'+warm,()=>texture(512,512,c=>{
    c.translate(256,256);
    const g=c.createLinearGradient(-240,190,188,-174);
    (warm?['#684431','#d5ae79','#79624c','#d1b789','#776158']:['#675e63','#c1b6ad','#655b55','#d7cfc6','#5e5857'])
      .forEach((v,i)=>g.addColorStop(i/4,v));
    c.fillStyle=g;c.fillRect(-256,-256,512,512);
    function arc(r,color,width=1.6){
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    for(let i=86;i<254;i+=2.5)arc(i,i%2<1?'#0000001b':'#ffffff20',1);
    for(const r of [251,243,232,92,84,68]){arc(r,'#3b302d',4);arc(r-2,'#edd4a9',2)}
    for(let i=0;i<3;i++){
      c.save();c.rotate(i*2*Math.PI/3);
      c.beginPath();c.moveTo(107,-41);
      c.quadraticCurveTo(120,-69,157,-121);
      c.quadraticCurveTo(174,-136,188,-115);
      c.arc(0,0,220,-.547,.547);
      c.quadraticCurveTo(171,134,157,122);c.lineTo(107,41);
      c.quadraticCurveTo(91,0,107,-41);c.closePath();
      c.lineWidth=8;c.strokeStyle='#302622';c.stroke();
      c.globalCompositeOperation='destination-out';c.fill();c.globalCompositeOperation='source-over';
      c.fillStyle='#2d2323';c.beginPath();c.arc(70,0,7,0,Math.PI*2);c.fill();
      c.rotate(Math.PI/3);c.fillStyle='#372d2a';
      c.font='bold 18px monospace';c.fillText(['A  7½','RL 18','STEREO'][i],116,6);
      if(i===0){c.fillStyle='#9c421e';c.fillRect(188,-10,30,20)}
      c.restore();
    }
    c.fillStyle='#282224';c.beginPath();c.arc(0,0,58,0,Math.PI*2);c.fill();
    arc(47,'#c5aa88',5);
  },true));
}
function vuArt(){
  return cached('twin-vu',()=>texture(640,256,c=>{
    const shade=c.createRadialGradient(301,206,42,330,140,351);
    shade.addColorStop(0,'#f7d490');shade.addColorStop(.65,'#d99e5a');shade.addColorStop(1,'#8d532d');
    c.fillStyle=shade;c.fillRect(0,0,640,256);
    c.strokeStyle='#3f251a';c.lineWidth=9;c.strokeRect(4,5,632,247);
    c.font='bold 31px monospace';c.fillStyle='#43271a';c.textAlign='center';c.fillText('VU',320,181);
    c.lineWidth=3;
    for(let k=0;k<=36;k++){
      const a=-.893+k*.0496;const x=Math.sin(a),y=-Math.cos(a);
      const r=k%6?211:195;
      c.strokeStyle=k>=27?'#992e20':'#4e2b15';
      c.beginPath();c.moveTo(320+220*x,252+220*y);c.lineTo(320+r*x,252+r*y);c.stroke();
      if(k%6===0){c.font='bold 24px monospace';c.fillText(['−20','10','5','3','0','1','3'][k/6],320+172*x,261+172*y)}
    }
    c.fillStyle='#392318';c.fillRect(317,8,6,13);
    c.fillStyle='#aa4325';c.fillRect(488,186,77,7);
  }));
}
function headblock(parent,full){
  const needles=[];
  const width=full?.152:.107,height=full?.091:.076,cy=.326;
  const backing=movementPart(parent,'Bakelite bridge',slab,metal('#292121'),0,.274,.003,2*width+.02,.226,.032);
  for(const side of [-1,1]){
    const x=side*(width+.005)*.5;
    movementPart(parent,'Amber VU scale',plane,vuArt(),x,cy,.021,width,height);
    const pivot=new T.Group();pivot.position.set(x,cy-height*.475,.023);parent.add(pivot);
    const len=height*.785;
    movementPart(pivot,'Damped needle',plane,metal('#2b1812'),0,len*.5,.001,.0039,len);
    movementPart(pivot,'Pivot cap',spindle,metal('#473228'),0,0,.001,.007,.007,.006);
    needles.push(pivot);
  }
  const window=texture(450,76,c=>{
    c.fillStyle='#261e1a';c.fillRect(0,0,450,76);
    c.fillStyle='#c8a679';c.font='bold 45px monospace';c.fillText(full?'LEVEL  /  B':'TAPE   7½ IPS',35,53);
  });
  movementPart(parent,'Transport label',plane,window,0,.249,.022,width*1.88,.038);
  let button;
  const light=new T.MeshStandardMaterial({color:'#612e19',emissive:'#f08a36',emissiveIntensity:1.1});
  for(let i=0;i<5;i++){
    const key=movementPart(parent,'Transport key '+i,slab,metal(i===3?'#aa4828':'#9c8870'),(i-2)*.033,.193,.023,.028,.038,.028);
    if(i===3)button=key;
  }
  movementPart(parent,'Run lamp',spindle,light,-.094,.195,.024,.009,.009,.009);
  return {backing,needles,light,button};
}
function reels(group,variant){
  const reels=[],packs=[];
  const path=[];
  for(const side of [-1,1]){
    const x=.289*side,y=.251;
    movementPart(group,'Spindle seat',spindle,metal('#332926'),x,y,.001,.17,.17,.032);
    const pack=movementPart(group,'Magnetic tape pack',spindle,metal('#523327',.71),x,y,.024,.123,.123,.023);
    packs.push(pack);
    const rotor=new T.Group();rotor.name=side<0?'Supply':'Take-up';group.add(rotor);
    rotor.position.set(x,y,.038);reels.push(rotor);
    movementPart(rotor,'Machined flange',disk,flange(variant),0,0,0,.174,.174);
    movementPart(rotor,'Spool rim',cached('rim',()=>new T.TorusGeometry(.173,.004,5,56)),metal('#b8a08b'),0,0,.001,1,1);
    movementPart(rotor,'Hub',spindle,metal('#b49e79'),0,0,.004,.025,.025,.018);
    movementPart(rotor,'Lock',slab,metal('#332c2a'),0,0,.015,.037,.009,.006);
    movementPart(group,'Guide pin',spindle,metal('#bca384'),side*.195,.058,.026,.017,.017,.026);
    movementPart(group,'Guide bearing',spindle,metal('#322126'),side*.195,.058,.041,.008,.008,.009);
  }
  const tape=movementPart(group,'Tape loop over heads',new T.PlaneGeometry(1,.009),metal('#6c392a'),0,.043,.029,.39,1);
  for(const side of [-1,1])path.push(movementPart(group,'Tape run',plane,metal('#5d3c30'),0,0,.031,1,.009));
  movementPart(group,'Head housing',slab,metal('#2e2323'),0,.066,.034,.222,.073,.043);
  movementPart(group,'Head trim',slab,metal('#867263'),0,.09,.057,.185,.008,.002);
  return {reels,packs,path,tape};
}
function bandArt(){
  return cached('bandscale',()=>texture(512,100,c=>{
    const grad=c.createLinearGradient(0,0,0,100);
    grad.addColorStop(0,'#512f1c');grad.addColorStop(.61,'#db9957');grad.addColorStop(1,'#87522b');
    c.fillStyle=grad;c.fillRect(0,0,512,100);c.fillStyle='#3a2018';
    for(let i=0;i<55;i++)c.fillRect(13+9*i,61,3,i%10?13:27);
    c.font='bold 34px monospace';c.fillText('88   92   96  100  108',24,48);
  }));
}
// Follow only the original woofer's flexible cone. Cabinet, tweeter, port,
// mounting ring and center of the object's transform remain stationary.
function speaker(device,group){
  let mesh;
  group.traverse(o=>{if(o.isMesh)mesh=o});
  const geo=mesh.geometry=mesh.geometry.clone();
  const attr=geo.attributes.position, verts=[];
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i)-.0015,y=attr.getY(i)+.078,z=attr.getZ(i);
    const r=Math.hypot(x,y);
    if(z>.225&&r<.331)verts.push([i,z,T.MathUtils.smoothstep(.33-r,0,.109)]);
  }
  attr.setUsage(T.DynamicDrawUsage);
  return {attr,verts};
}
export function installMechanics(device,group,width){
  const cfg=device.config.mechanism;
  if(!cfg)return;
  const root=new T.Group();root.name='Local transport';root.scale.setScalar(width);device.cabinet.add(root);
  const m=device.motion={...cfg,phase:cfg.phase??0,runningTime:0,peak:0,envelopes:[.28,.37],velocity:[0,0],press:0,reading:0,level:0,throw:0};
  if(cfg.kind==='reel'||cfg.kind==='vu'){
    Object.assign(m,headblock(root,cfg.kind==='vu'));
    if(cfg.kind==='reel')Object.assign(m,reels(root,cfg.brass));
    device.lamps.push({material:m.light,level:1,stop:false});
  }else if(cfg.kind==='speaker'){
    Object.assign(m,speaker(device,group));
  }else if(cfg.kind==='tuning'){
    movementPart(root,'Frequency bezel',slab,metal('#30201d'),.193,.321,.004,.362,.087,.04);
    movementPart(root,'Frequency band',plane,bandArt(),.193,.321,.025,.341,.066);
    m.cursor=movementPart(root,'Station cursor',slab,metal('#9e271c'),.06,.321,.028,.009,.068,.004);
    m.light=new T.MeshStandardMaterial({color:'#4f1718',emissive:'#f67b38',emissiveIntensity:.17});
    movementPart(root,'Lock indicator',spindle,m.light,.413,.325,.018,.016,.016,.017);
    device.lamps.push({material:m.light,level:.7,stop:false});
  }
  root.traverse(o=>{if(o.isMesh)device.pickMeshes.push(o)});
  device.bounds.expandByScalar(width*.064);
}

export function drive(device,dt,now,run,level,amplitude,hover,reduced){
  const m=device.motion;if(!m)return;
  const intensity=reduced?.16:1, f=1-Math.exp(-dt*14);
  m.level+=(level-m.level)*f;
  const t=m.runningTime+=dt*(m.rate??1)*m.level*intensity;
  const p=m.phase+t;
  const power=amplitude??(.45+.23*Math.sin(5.3*p)+.17*Math.cos(7.9*p)+.105*Math.sin(14.2*p));
  m.peak+=(power*m.level-m.peak)*(1-Math.exp(-dt*(power>m.peak?18:4.5)));
  if(m.reels){
    const winding=.50+.425*Math.sin(p*.045);
    const radii=[Math.sqrt(.052**2+.0178*(1-winding)),Math.sqrt(.052**2+.0178*winding)];
    for(let i=0;i<2;i++){
      const sign=i===0?-1:1,r=radii[i];
      m.reels[i].rotation.z-=dt*m.level*(m.rate??1)*.199/r*intensity;
      m.packs[i].scale.set(r,r,.023);
      const start=.289+r*.91,sy=.251-r*.415;
      const run=m.path[i];
      run.position.set(sign*(start+.195)*.5,(sy+.043)*.5,.031);
      run.rotation.z=Math.atan2(sy-.043,sign*(start-.195));
      run.scale.x=Math.hypot(start-.195,sy-.043);
    }
  }
  if(m.needles){
    for(let i=0;i<2;i++){
      const input=Math.min(1,m.level*(i?.81:1)*power+.13*m.level*Math.sin(13*p+i*1.8));
      let rem=Math.min(dt,.11);
      while(rem>0){
        const h=Math.min(rem,1/120);
        m.velocity[i]+=((input-m.envelopes[i])*270-18*m.velocity[i])*h;
        m.envelopes[i]+=m.velocity[i]*h;rem-=h;
      }
      m.needles[i].rotation.z=.855-1.63*Math.min(1,Math.max(0,m.envelopes[i]));
    }
    m.press*=Math.exp(-dt*10);
    m.button.position.z=.024-.004*m.level-.015*m.press+.003*(hover?1:0);
    m.light.emissiveIntensity=.055+m.level*(1.05+.21*Math.sin(p*3.4))+.18*(hover?1:0);
  }
  if(m.attr){
    const excursion=.017*m.peak*Math.sin(p*22.9)*intensity;
    if(m.throw!==excursion){
      for(const [i,z,k] of m.verts)m.attr.setZ(i,z+excursion*k);
      m.attr.needsUpdate=true;m.throw=excursion;
    }
  }
  if(m.cursor){
    m.reading+=((.13+.61*m.level+.095*Math.sin(m.phase+now*.53)*(run?1:.17))-m.reading)*f;
    m.cursor.position.x=.043+.298*m.reading;
    m.light.emissiveIntensity=.07+.6*m.level+.7*m.peak;
  }
}

export function machineReadout(m){
  if(!m)return null;
  const a=v=>Math.round(v*10000)/10000;
  return {kind:m.kind,source:m.source,rotors:m.reels?.map(r=>a(r.rotation.z)),pack:m.packs?.map(r=>a(r.scale.x)),
    needles:m.needles?.map(n=>a(n.rotation.z)),cone:m.attr?a(m.throw):undefined,movingVertices:m.verts?.length,
    cursor:m.cursor?a(m.reading):undefined,level:a(m.level),peak:a(m.peak),button:m.button?a(m.button.position.z):undefined};
}
