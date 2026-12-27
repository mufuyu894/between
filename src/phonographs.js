import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';

// Millimetres per cabinet width. Bake fixed fittings together, leaving two
// independent bearings (spindle and arm) in the local frame of each cabinet.
export function phonograph(T,horn){
  const V=(...v)=>new T.Vector3(...v), tau=2*Math.PI;
  const root=new T.Group(),arm=new T.Group(),disc=new T.Group();
  root.name=horn?'Hotel 404 · acoustic gramophone':'Belt drive · stereo';
  arm.name='Pickup assembly';disc.name='Platter';root.add(arm,disc);
  let seed=404;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function paint(width,height,draw){
    const sheet=document.createElement('canvas');sheet.width=width;sheet.height=height;
    draw(sheet.getContext('2d'));
    const tex=new T.CanvasTexture(sheet);tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }
  const steel=0xc7c5bb, brass=0xe1ab5d, honey=0xb47d3b, ebony=0x252427, black=0x131315;
  const chrome=horn?brass:steel;
  const finish=(opts)=>new T.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.35,...opts});
  const metal=finish({}), wood=finish({metalness:.04,roughness:.52,map:paint(512,192,c=>{
    c.fillStyle=horn?'#82432b':'#a36039';c.fillRect(0,0,512,192);
    for(let i=0;i<1270;i++){
      const x=random()*640-128,y=random()*192,len=random()*165;
      c.strokeStyle=random()>.44?'#37181745':'#ffbe772d';
      c.lineWidth=.2+random()*1.3;c.beginPath();
      for(let j=0;j<=8;j++){
        const xx=x+j*len/8;
        c.lineTo(xx,y+Math.sin(.04*y+.034*xx)*2+Math.cos(.09*xx)*.65);
      }
      c.stroke();
    }
    const grad=c.createLinearGradient(0,0,0,192);
    grad.addColorStop(0,'#2007029a');grad.addColorStop(.22,'#19040000');
    grad.addColorStop(.84,'#20070200');grad.addColorStop(1,'#190600a0');
    c.fillStyle=grad;c.fillRect(0,0,512,192);
  })});
  const batches=new Map();
  let target=root;
  function place(g,x,y,z,tint,mat=metal){
    if(!g.attributes.color){
      const rgb=new T.Color(tint),arr=new Float32Array(3*g.attributes.position.count);
      for(let i=0;i<arr.length;i+=3)rgb.toArray(arr,i);
      g.setAttribute('color',new T.BufferAttribute(arr,3));
    }
    if(!batches.has(target))batches.set(target,new Map());
    const bin=batches.get(target);
    if(!bin.has(mat))bin.set(mat,[]);
    bin.get(mat).push(g.translate(x,y,z));
  }
  function block(tint,x,y,z,w,h,d,b=0,mat=metal){
    const s=b?3:1,g=new T.BoxGeometry(w,h,d,s,s,s);
    if(b){
      const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
      const core=V(w/2-b,h/2-b,d/2-b),lo=core.clone().negate();
      const v=V(),q=V();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        for(let a=0;a<3;a++){
          const t=v.getComponent(a),l=core.getComponent(a);
          if(Math.abs(t)<l)v.setComponent(a,Math.sign(t)*l);
        }
        q.copy(v).clamp(lo,core);v.sub(q).normalize();
        n.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,b);
        p.setXYZ(i,q.x,q.y,q.z);
        if(mat===wood)u.setXY(i,.5+(Math.abs(v.x)>.7?q.z/d:q.x/w),.5+(Math.abs(v.y)>.7?q.z/d:q.y/h));
      }
    }
    place(g,x,y,z,tint,mat);
  }
  function spool(tint,x,y,z,r,h,base=r,segments=24,axis='y'){
    const g=new T.CylinderGeometry(r,base,h,segments);
    if(axis==='z')g.rotateX(tau/4);
    if(axis==='x')g.rotateZ(-tau/4);
    place(g,x,y,z,tint);
  }
  function wire(tint,r,points,n=16,sides=7){
    const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    place(new T.TubeGeometry(path,n,r,sides),0,0,0,tint);
  }
  function plate(tint,x,y,z,w,h,mat){
    place(new T.PlaneGeometry(w,h),x,y,z,tint,mat);
  }

  // Turned feet, inset skirt and stepped rails.
  const footX=horn?390:395,footZ=horn?305:270;
  for(const x of [-footX,footX])for(const z of [-footZ,footZ]){
    spool(black,x,5,z,43,10);
    spool(horn?honey:ebony,x,17,z,49,19,43);
    spool(chrome,x,27,z,47,7,50);
    spool(ebony,x,35,z,48,10,42);
  }
  if(horn){
    block(0xffe9d4,0,225,0,902,249,712,18,wood);
    for(const [y,h,w,tint] of [[59,42,1000,0xf5d6c0],[84,18,967,0xa98373],
      [102,23,943,0xffecd1],[337,22,935,0xe3c5b4],[358,20,970,0xa47e6f],[384,32,1000,0xffebdc]]){
      block(tint,0,y,0,w,h,w-190,Math.min(h*.42,17),wood);
    }
    for(const y of [95,349])block(honey,0,y,0,960,5,770);
    for(const x of [-401,401])for(const z of [-323,323]){
      spool(0x814530,x,221,z,52,208,52,14);
      for(const y of [134,308]){
        spool(0x552a20,x,y,z,58,25,58,14);
        spool(honey,x,y,z,59,6);
      }
    }
    for(const s of [-1,1]){
      // Raised filigree shoulders and small escutcheon studs.
      wire(brass,5,[[s*346,217,358],[s*338,289,358],[s*308,303,358],[s*263,290,358],[s*213,302,358]]);
      wire(honey,5,[[s*313,285,359],[s*291,274,359],[s*300,254,359],[s*324,267,359],[s*321,289,359]]);
      wire(brass,4,[[s*332,255,359],[s*291,241,359],[s*273,254,359],[s*264,274,359],[s*236,270,359]]);
      for(const [x,y] of [[345,214],[236,269],[307,270]])spool(brass,x*s,y,361,9,8,10,10,'z');
      // Side grilles and winding key.
      block(0x1a100c,s*452,220,0,6,113,324,2);
      for(let z=-146;z<156;z+=30)block(0x955336,s*458,220,z,10,120,12,3);
      for(const y of [158,282])block(honey,s*457,y,0,12,5,341);
    }
    spool(honey,465,220,-75,37,24,42,18,'x');
    wire(brass,8,[[475,220,-75],[507,220,-75],[514,175,-6],[522,142,66],[536,142,72]]);
    spool(ebony,557,142,72,16,52,12,14,'x');
    block(honey,0,205,363,330,123,20,9);
    for(const [r,z,t] of [[91,367,honey],[79,373,brass],[72,376,0x7a4929]])
      spool(t,0,220,z,r,8,r+3,36,'z');
    block(brass,0,207,381,295,90,12,5);
    block(ebony,0,207,388,276,73,5);
    plate(0xffffff,0,207,391,260,64,finish({metalness:.12,map:paint(384,96,c=>{
      c.fillStyle='#241b19';c.fillRect(0,0,384,96);
      c.textAlign='center';c.fillStyle='#ffdc9e';c.font='bold 42px Georgia, serif';
      c.fillText('HOTEL   404',192,51);c.font='bold 19px Georgia, serif';c.fillText('G R A M O P H O N E',192,80);
    })}));
    for(const x of [-151,151])for(const y of [156,252])spool(brass,x,y,378,7,8,7,12,'z');
  }else{
    block(ebony,0,53,0,927,33,663,9);
    block(0xffeee4,0,118,0,1000,115,720,13,wood);
    block(black,0,175,0,958,12,680,5);
    block(0xa39e93,0,184,0,946,12,664,5);
    block(ebony,0,117,361,837,63,8,3);
    plate(0xffffff,-108,117,366,583,54,finish({metalness:.04,map:paint(768,72,c=>{
      c.fillStyle='#242220';c.fillRect(0,0,768,72);c.fillStyle='#e7ddbf';
      c.font='bold italic 44px Georgia, serif';c.fillText('Afterhours',22,52);
      c.font='18px monospace';c.fillText('STEREO  /  BELT DRIVE',318,44);c.fillText('33   45',660,44);
    })}));
    for(const x of [216,267,366]){
      block(0x11100f,x,118,368,x===366?74:45,47,11,3);
      block(x===366?0xb24b24:steel,x,118,378,x===366?65:39,39,14,4);
    }
    for(const x of [-333,333]){
      block(ebony,x,199,-314,126,42,48,6);
      block(0x484444,x,254,-339,68,103,12,3);
      spool(steel,x,306,-339,12,90,12,12,'x');
    }
    // Smoke-acrylic lid, propped at its rear hinge.
    const smoke=finish({transparent:true,opacity:.48,roughness:.34,metalness:.14,side:T.DoubleSide,depthWrite:false});
    const lid=(x,y,z,w,h,d,mat)=>{
      const a=.69,co=Math.cos(a),si=Math.sin(a);
      place(new T.BoxGeometry(w,h,d).rotateX(a),x,306+y*co-z*si,-339+y*si+z*co,mat===smoke?0x513f2e:0x4c4037,mat);
    };
    lid(0,229,0,944,458,5,smoke);
    for(const s of [-1,1]){
      lid(s*470,229,48,5,458,96,smoke);
      lid(s*470,229,0,6,458,6,metal);
    }
    lid(0,458,48,944,5,96,smoke);
    lid(0,458,96,944,6,6,metal);
    lid(0,458,0,944,6,6,metal);
    spool(ebony,399,204,258,42,28);
    spool(steel,399,221,258,39,14);
    block(ebony,399,229,282,4,1,26);
  }

  if(horn){
    // Pressed, fluted sheet metal. Each petal bellies out between adjacent
    // soldered ribs, then curls back over its rolled lip.
    const axis=V(-.455,.31,.844).normalize(),u=V(axis.z,0,-axis.x).normalize(),v=V().crossVectors(axis,u);
    const throat=V(251,891,-225),start=throat.clone().addScaledVector(axis,-42);
    wire(honey,36,[[326,407,-288],[326,730,-288],[323,791,-286],start.toArray(),throat.toArray()],26,22);
    for(const y of [420,458,494,572,601,750,785])
      spool(y===420?honey:brass,326,y,-288,y===420?62:43,14);
    wire(honey,7,[[326,427,-230],[390,517,-218],[391,680,-248],[345,698,-273]]);
    const count=12,around=count*14,rows=30;
    function bell(t,a){
      const scallop=.5-.5*Math.cos(count*a);
      const r=34+126*t+129*t*t+191*t**4+55*scallop*t**3;
      const distance=t*710+30*scallop*t**6;
      return throat.clone().addScaledVector(axis,distance)
        .addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a));
    }
    const xyz=[],indices=[],rgb=[],uv=[];
    for(let row=0;row<=rows;row++){
      const t=row/rows;
      for(let i=0;i<around;i++){
        const a=i*tau/around,k=row*around+i,next=row*around+(i+1)%around;
        xyz.push(...bell(t,a).toArray());
        const relief=.5-.5*Math.cos(count*a);
        const glow=(.023+1.27*Math.pow(t,1.46))*(.52+.61*relief)*(.96+.08*random());
        rgb.push(...new T.Color(0xf5c06d).multiplyScalar(glow).toArray());
        uv.push(i/around,t);
        if(row<rows)indices.push(k,next,k+around,next,next+around,k+around);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();
    place(g,0,0,0,0,finish({side:T.DoubleSide,roughness:.32,metalness:.33}));
    const rim=(t,r,col)=>{
      const path=Array.from({length:around},(_,i)=>bell(t,tau*i/around));
      place(new T.TubeGeometry(new T.CatmullRomCurve3(path,true),around,r,6,true),0,0,0,col);
    };
    rim(1,8,0xffd78a);rim(.18,6,honey);rim(.077,5,brass);
    for(let i=0;i<count;i++){
      const path=Array.from({length:14},(_,j)=>bell(.18+.82*j/13,tau*i/count).toArray());
      wire(0xd1984d,5.6,path,17,6);
    }
  }

  // Independent platter, painted lead-in, runout, spindle and paper label.
  const px=horn?-55:-107,pz=horn?17:0,top=horn?452:246,R=horn?334:315;
  spool(ebony,px,top-44,pz,R+20,11,R+27,56);
  disc.position.set(px*.001,top*.001,pz*.001);target=disc;
  spool(black,0,-29,0,R+5,22,R+15,64);
  spool(chrome,0,-17,0,R+8,14,R+8,64);
  spool(0x201e20,0,-5,0,R,10,R,64);
  const grooves=paint(512,512,c=>{
    c.translate(256,256);
    c.fillStyle='#18171c';c.fillRect(-256,-256,512,512);
    for(let r=89;r<256;r+=1.2){
      c.strokeStyle=random()>.5?'#434045':'#29282d';
      c.lineWidth=r%45<2?2.3:.7;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    }
    for(let i=0;i<2;i++){
      c.rotate(Math.PI);
      for(let j=-16;j<=16;j++){
        c.beginPath();c.moveTo(0,0);c.arc(0,0,256,j*.02,(j+1)*.02);c.closePath();
        c.fillStyle='rgba(196,182,164,'+(.19*(1-Math.abs(j)/17)**2)+')';c.fill();
      }
    }
    c.beginPath();c.arc(0,0,85,0,tau);c.fillStyle=horn?'#d69d54':'#b9492b';c.fill();
    c.strokeStyle='#ecbc71';c.lineWidth=3;c.stroke();
    c.fillStyle=horn?'#282321':'#f1d498';c.font='bold 28px Georgia,serif';c.textAlign='center';
    c.fillText(horn?'404':'N° 7',0,-25);
    c.font='bold 14px monospace';c.fillText(horn?'HOTEL':'STEREO',0,46);
    c.fillRect(-60,0,11,22);
  });
  place(new T.CircleGeometry(R,64).rotateX(-Math.PI/2),0,.85,0,0xffffff,
    finish({map:grooves,roughness:.36,metalness:.20}));
  spool(chrome,0,9,0,8,20,9,12);
  target=root;
  const ax=horn?326:366,az=horn?-288:-192,ay=top+(horn?109:77);
  if(!horn){
    spool(ebony,ax,221,az,70,60);
    spool(steel,ax,254,az,56,12);
    spool(ebony,ax,283,az,44,52);
    spool(steel,ax,313,az,40,12);
  }
  arm.position.set(ax/1000,ay/1000,az/1000);
  target=arm;
  if(horn){
    wire(brass,19,[[0,0,0],[0,0,155],[0,2,336],[0,-4,404],[-28,-24,437],[-48,-28,437]],23,14);
    for(const z of [69,312,335])spool(honey,0,0,z,24,15,24,15,'z');
    for(const [x,r,tint] of [[-44,51,honey],[-56,56,brass],[-68,47,ebony],[-74,35,brass],[-79,23,honey]]){
      spool(tint,x,-28,437,r,12,r,22,'x');
    }
    wire(steel,3,[[-55,-73,438],[-55,-92,434],[-55,-108,427]],4,6);
  }else{
    wire(steel,8,[[0,0,-56],[0,0,235],[10,2,327],[0,0,376],[-19,-12,409]],24,12);
    spool(steel,0,0,-70,34,48,34,16,'z');
    spool(ebony,0,0,-37,32,19,32,16,'z');
    block(ebony,-18,-24,406,44,27,77,5);
    block(0xce5735,-18,-45,412,33,19,46,3);
    wire(steel,2,[[-18,-46,409],[-18,-65,416],[-18,-76,426]],5,6);
    wire(steel,3,[[0,-22,412],[45,-21,421],[56,-10,436]],8,6);
  }
  for(const [group,mats] of batches)for(const [mat,parts] of mats){
    const geometry=mergeGeometries(parts).scale(.001,.001,.001);
    const mesh=new T.Mesh(geometry,mat);
    mesh.name=group.name+' · '+group.children.length;
    mesh.receiveShadow=!mat.transparent;mesh.castShadow=group===root&&!mat.transparent;
    group.add(mesh);
  }

  const ease=(a,b,t)=>{const f=Math.max(0,Math.min(1,(t-a)/(b-a)));return f*f*(3-2*f);};
  let cue=0,travel=0,speed=0;
  function update(dt,playing,reduced){
    dt=Math.max(0,Math.min(.1,dt));
    cue=Math.max(0,Math.min(1,cue+dt*(playing?1.18:-1.46)));
    speed+=(+!!playing-speed)*(1-Math.exp(-dt*(playing?5.5:3.3)));
    if(!reduced)disc.rotation.y=(disc.rotation.y-speed*dt*tau*(horn?78:100/3)/60)%tau;
    if(cue===1)travel=Math.min(1,travel+dt/166);
    if(cue===0)travel=0;
    const across=ease(.16,.73,cue);
    arm.rotation.y=(horn?.163:.069)*(1-across)+((horn?-.072:-.54)-travel*.21)*across;
    arm.rotation.x=-.041*(1-across)-.061*ease(0,.21,cue)*(1-ease(.69,1,cue));
  }
  update(0,false);
  return {root,update};
}

