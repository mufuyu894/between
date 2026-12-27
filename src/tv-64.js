import * as T from 'three';

// Three original receivers. Units are fractions of the outside cabinet width.
// Installation origin is the middle of the lower edge at the foremost control.
const sets={
  hotel81:{h:.7614157,d:.7846845,x:0,y:.457,w:.848,g:.848*9/16,round:.033,bulge:.020},
  walnut64:{h:.72,d:.68,x:-.105,y:.375,w:.666,g:.520,round:.085,bulge:.040},
  ivory64: {h:.89,d:.62,x:0,y:.523,w:.826,g:.624,round:.106,bulge:.046},
  studio64:{h:.85,d:.82,x:0,y:.472,w:.781,g:.593,round:.039,bulge:.028}
};
const pi=Math.PI;
const cache=new Map();

function texture(size,draw){
  // Mesh-only layout checks also run outside the browser.
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d');
  let seed=39471;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  c.fillStyle='#fff';
  c.fillRect(0,0,size,size);
  draw(c,random,size);
  const t=new T.CanvasTexture(canvas);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  t.wrapT=t.wrapS=T.RepeatWrapping;
  return t;
}

// Grain follows the sides of the folded veneer. The scuffs are in model
// space and remain still when the camera enters a neighbouring display.
function finish(veneer){
  const key=veneer?'veneer':'enamel';
  if(cache.has(key))return cache.get(key);
  const t=texture(512,(c,rand,n)=>{
    const img=c.createImageData(n,n),p=img.data;
    const grain=Array.from({length:n},()=>rand());
    for(let j=0,i=0;j<n;j++)for(let k=0;k<n;k++){
      const a=j+3*Math.sin(.014*k+.032*j)+2.1*Math.sin(.033*k-.049*j);
      const v=234+(rand()-.5)*38-(veneer?
        grain[(Math.floor(a)+n)%n]*36+22*Math.cos(a*.32)+13*Math.cos(a*.84):0);
      p[i++]=v+3;p[i++]=v;p[i++]=v-5;p[i++]=255;
    }
    c.putImageData(img,0,0);
    for(let i=0;i<48;i++){
      const x=rand()*n,y=rand()*n,r=6+rand()*42;
      const g=c.createRadialGradient(x,y,1,x,y,r);
      g.addColorStop(0,'#5a34272c');g.addColorStop(1,'#60342700');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    for(let i=0;i<680;i++){
      const x=rand()*n,y=rand()*n,l=1+Math.pow(rand(),3)*(veneer?70:20);
      c.lineWidth=.35+rand()*1.1;
      c.strokeStyle=i%3?'#4d35273e':'#fffaf59a';
      c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+(rand()-.5)*l*(veneer?.04:1));c.stroke();
    }
  });
  cache.set(key,t);
  return t;
}

// Screen printing and perforated grille cloth on the control plates.
// All ink is in cabinet coordinates so the engraved graduations align
// with the pointers on the three-dimensional selectors.
function printing(kind){
  return texture(1024,(c,rand,n)=>{
    c.translate(n/2,n);c.scale(n,-n);
    const ink='#e5d7be',black='#211f1d',silver='#c5bdaf';
    function type(label,x,y,size,colour=ink,font='Arial'){
      c.save();c.translate(x,y);c.scale(.001,-.001);
      c.fillStyle=colour;c.font='bold '+size+'px '+font;
      c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,0);c.restore();
    }
    function paint(colour,x,y,w,h){
      c.fillStyle=colour;c.fillRect(x-w/2,y-h/2,w,h);
    }
    function scale(x,y,col){
      for(let i=0;i<60;i++){
        c.save();c.translate(x,y);c.rotate(-i*pi/30);
        paint(col,0,.066,.0018,i%5?.005:.011);
        c.restore();
        if(i%5===0)type(String(1+i/5),x+.079*Math.sin(i*pi/30),y+.079*Math.cos(i*pi/30),12,col);
      }
    }
    function speaker(x,y,cols,rows,pitch,r,col){
      for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
        const a=x+(j-cols/2+.5+(i%2)*.35)*pitch,b=y+(i-rows/2+.5)*pitch;
        c.fillStyle='#f3deba9a';c.beginPath();c.arc(a,b-.001,r,0,pi*2);c.fill();
        c.fillStyle=col;c.beginPath();c.arc(a,b,r,0,pi*2);c.fill();
      }
    }
    if(kind==='hotel81'){
      paint('#2c2b28',0,.108,1,.155);
      for(const [x,w,count] of [[-.329,.212,30],[.32,.183,26]]){
        paint('#171615',x,.109,w,.095);
        speaker(x,.108,count,13,.0068,.0023,'#050404');
      }
      type('W I D E   V I S I O N',.006,.143,11,ink);
      type('CHANNEL',-.152,.053,9);
      type('TONE',.106,.060,8);type('VOLUME',.168,.060,8);
      for(let i=0;i<4;i++)type(String(i+1),-.073+i*.037,.111,8,silver);
      for(let i=-10;i<=10;i++){
        c.save();c.translate(-.152,.102);c.rotate(i*.2);paint(silver,0,.045,.0016,i%5?.003:.006);c.restore();
      }
      for(const x of [.106,.168]){type('−',x-.022,.134,9);type('+',x+.022,.134,9);}
    }else if(kind==='walnut64'){
      paint('#342d2a',0,.36,1,.72);
      paint('#191919',.359,.205,.159,.176);
      speaker(.357,.206,18,19,.008,.0023,'#050404');
      for(const y of [.578,.398])scale(.358,y,silver);
      type('V H F',.358,.487,10);
      type('U H F',.358,.303,10);
      type('VOL',.310,.046,10);type('TONE',.368,.046,10);
      type('CHROMA     16',-.108,.048,16,ink,'Georgia');
    }else if(kind==='ivory64'){
      paint('#433f39',0,.105,1,.212);
      speaker(-.242,.110,26,8,.0132,.0046,'#171312');
      scale(.342,.110,ink);
      type('B R I G H T',-.005,.060,10);
      type('C O N T',.093,.060,10);
      type('V O L',.190,.060,10);
      type('PORTABLE   9',-.245,.179,13,silver);
    }else{
      paint('#343637',0,.084,1,.18);
      type('COLOUR   MONITOR',-.324,.108,14);
      type('LINE   A      B         SYNC       BLUE',-.254,.033,10);
      for(const [i,name] of ['PHASE','CHROMA','BRIGHT','CONTR','APERTURE'].entries()){
        const x=-.001+i*.077;
        type(name,x,.036,9);
        for(let j=-5;j<=5;j++)paint(silver,x+.030*Math.sin(j*.42),.084+.030*Math.cos(j*.42),.0024,.004);
      }
      type('POWER',.412,.035,10);
    }
    for(let i=0;i<12500;i++){
      c.fillStyle=rand()<.42?'#100a0788':'#feddb452';
      c.fillRect(rand()-.5,rand(),.001+rand()*.001,.0005+rand()*.001);
    }
  });
}

// A small indexed profile modeller. Each band has its own normals so a
// polished chamfer can catch the key light without softening the broad faces.
function modeller(node,kind){
  const batches=new Map();
  function material(name,roughness,metalness,map=null){
    const batch={name,roughness,metalness,map,p:[],uv:[],t:[],c:[]};
    batches.set(name,batch);
    return batch;
  }
  const plastic=material('Bakelite',.62,.06,finish(false));
  const timber=material('Walnut',.67,.03,(kind==='walnut64'||kind==='hotel81')?finish(true):null);
  const metal=material('Trim',.34,.48,finish(false));
  const face=material('Printing',.69,.09,printing(kind));
  const glass=material('Glass backing',.25,.12);
  function contour(x,y,w,h,r,z,n){
    const points=[];
    r=Math.min(r,w*.48,h*.48);
    for(let j=0;j<4;j++){
      const a=x+((j===0||j===3)?1:-1)*(w/2-r);
      const b=y+(j<2?1:-1)*(h/2-r);
      for(let i=0;i<=n;i++){
        const t=(j+i/n)*pi/2;
        points.push([a+Math.cos(t)*r,b+Math.sin(t)*r,z]);
      }
    }
    return points;
  }
  function vertex(batch,v,colour,u=v[0]+.5,t=v[1]){
    batch.p.push(...v);batch.c.push(...colour);batch.uv.push(u,t);
  }
  function cap(batch,points,colour,back){
    const base=batch.p.length/3;
    for(const p of points)vertex(batch,p,colour);
    for(let i=1;i<points.length-1;i++){
      if(back)batch.t.push(base,base+i+1,base+i);
      else batch.t.push(base,base+i,base+i+1);
    }
  }
  // Profiles run from rear to front, then inward towards the glass.
  function loft(batch,x,y,profile,n=3,closed=true,topCut=null){
    let prev,colour;
    for(const [w,h,r,z,rgb] of profile){
      const ring=contour(x,y,w,h,r,z,n);
      colour=new T.Color(rgb).toArray();
      if(!prev){
        if(closed)cap(batch,ring,colour,true);
      }else{
        const base=batch.p.length/3;
        for(let j=0;j<ring.length;j++){
          const i=base+j*2,k=base+((j+1)%ring.length)*2;
          for(const v of [prev[j],ring[j]]){
            const u=v[0]+.5-v[2]*.94,t=v[1]+v[2]*.33;
            vertex(batch,v,colour,u,t);
          }
          if(j!==n||z!==topCut)batch.t.push(i,k,k+1,i,k+1,i+1);
        }
      }
      prev=ring;
    }
    if(closed)cap(batch,prev,colour,false);
  }
  function panel(batch,x,y,w,h,z,d,r,col,bevel=.0014,n=2){
    const b=Math.min(bevel,d*.49,r*.88,w*.17,h*.17);
    loft(batch,x,y,[
      [w,h,r,z-d,col],[w,h,r,z-b,col],
      [w-2*b,h-2*b,r-b,z,col]
    ],n);
  }
  function disk(batch,x,y,r,z,d,col,n=14){
    const start=batch.p.length/3,colour=new T.Color(col).toArray();
    for(let i=0;i<n;i++){
      const a=i*pi*2/n,p=[x+r*Math.cos(a),y+r*Math.sin(a)];
      vertex(batch,[...p,z-d],colour);vertex(batch,[...p,z],colour);
      const j=start+2*i,k=start+2*((i+1)%n);
      batch.t.push(j,k,k+1,j,k+1,j+1);
    }
    const circle=Array.from({length:n},(_,i)=>[x+r*Math.cos(2*pi*i/n),y+r*Math.sin(2*pi*i/n),z]);
    cap(batch,circle,colour,false);
  }
  function finishMeshes(){
    for(const {name,roughness,metalness,map,p,uv,t,c} of batches.values()){
      if(!p.length)continue;
      const geo=new T.BufferGeometry();
      for(const [key,a,stride] of [['position',p,3],['uv',uv,2],['color',c,3]])
        geo.setAttribute(key,new T.Float32BufferAttribute(a,stride));
      geo.setIndex(t);geo.computeVertexNormals();
      const m=new T.MeshStandardMaterial({map,vertexColors:true,metalness,roughness});
      m.name=kind+' / '+name;
      const mesh=new T.Mesh(geo,m);
      mesh.name=m.name;node.add(mesh);
    }
  }
  return {plastic,timber,metal,face,glass,disk,loft,panel,finishMeshes};
}

// Window, pressure mask and stepped screen surround. The dark bed remains
// visible around the scan, including when a set has no active channel.
function tube({plastic,metal,glass,panel,loft},spec,kind){
  const {x,y,w,g,round:r,bulge}=spec;
  const studio=kind==='studio64',portable=kind==='ivory64';
  const chrome=studio?0x676865:portable?0xded4bf:0xd6b47d;
  const outer=studio?0x282829:portable?0x433f3a:0x453832;
  const flange=studio?.086:.07;
  // The pressure ring shadows the edge of the tube. Its return extends
  // behind the glass so that the join stays closed from a grazing angle.
  const lip=.005;
  loft(plastic,x,y,[
    [w+flange,g+flange,r+.010,-.097,0x171515],
    [w+flange,g+flange,r+.010,-.045,outer],
    [w+.053,g+.053,r+.010,-.034,outer],
    [w+.028,g+.028,r,-.034,outer],
    [w+.006,g+.006,r,-.043,0x24211e],
    [w,g,r,-.043,0x302e29],
    [w-2*lip,g-2*lip,r-lip,-.048,0x151716],
    [w-2*lip,g-2*lip,r-lip,-.065,0x111312]
  ],18,false);
  loft(metal,x,y,[
    [w+.056,g+.056,r+.010,-.035,chrome],
    [w+.051,g+.051,r+.008,-.032,chrome],
    [w+.043,g+.043,r+.006,-.032,chrome],
    [w+.039,g+.039,r+.006,-.035,chrome]
  ],18,false);
  panel(glass,x,y,w+.011,g+.009,-.065,.009,r,0x191c1b,.002,12);

  const segments=40,screen=new T.PlaneGeometry(w,g,segments,segments);
  const {position,uv}=screen.attributes,depths=[];
  const halfW=w/2,halfH=g/2,seat=-.055;
  // Allocate more samples at the rim. Each corner patch maps a square
  // onto a quarter disk. UVs follow the final XY position, not the grid.
  const edge=t=>t*(1.31-.31*t*t);
  for(let row=0;row<=segments;row++)for(let col=0;col<=segments;col++){
    const i=row*(segments+1)+col;
    let dx=halfW*edge(2*col/segments-1),dy=halfH*edge(1-2*row/segments);
    const a=(Math.abs(dx)-halfW+r)/r,b=(Math.abs(dy)-halfH+r)/r;
    if(a>0&&b>0){
      dx=Math.sign(dx)*(halfW-r+r*a*Math.sqrt(1-.5*b*b));
      dy=Math.sign(dy)*(halfH-r+r*b*Math.sqrt(1-.5*a*a));
    }
    const u=dx/halfW,v=dy/halfH;
    // A shallow compound curve keeps the straight edges recessed equally
    // and rounds the corners away from the viewer, clear of the backing.
    const z=seat+bulge*(1-u*u-v*v+.82*u*u*v*v);
    position.setXYZ(i,x+dx,y+dy,z);
    uv.setXY(i,.5+.5*u,.5+.5*v);
    depths[(segments-row)*(segments+1)+col]=z-.0047;
  }
  screen.computeVertexNormals();
  screen.userData.fittedGlass=[w,g,r];
  return {screen,screenInfo:{x,y,width:w,height:g,segments,depths,z:seat+bulge}};
}

function details(m){
  const {plastic,metal,panel,disk}=m;
  function screw(x,y,z){
    disk(plastic,x,y,.009,z,.003,0x191717,8);
    disk(metal,x,y,.006,z+.001,.002,0x958d79,8);
    panel(plastic,x,y,.010,.002,z+.0018,.001,.0006,0x171619,.0002,1);
  }
  function dial(x,y,r,angle,z=0,pale=false){
    const tone=pale?0xb9ad92:0x38322f;
    disk(plastic,x,y,r*1.14,-.045,.034,0x121213,32);
    disk(metal,x,y,r*1.07,-.041,.005,0xb09f7e,32);
    disk(plastic,x,y,r,-.034,.010,0x241d1b,32);
    disk(plastic,x,y,r*.94,z-.009,.035,tone,32);
    disk(metal,x,y,r*.91,z-.006,.004,0xe1c598,32);
    disk(plastic,x,y,r*.814,z-.004,.004,tone,32);
    // Raised tuning lever and ivory index mark.
    const lever=(length,thickness,depth,offset,colour)=>{
      const batch=metal,start=batch.p.length;
      panel(batch,0,0,thickness,length,depth,.003,.002,colour,.0008,1);
      for(let i=start;i<batch.p.length;i+=3){
        const a=batch.p[i],b=batch.p[i+1]+offset;
        batch.p[i]=x+a*Math.cos(angle)+b*Math.sin(angle);
        batch.p[i+1]=y+b*Math.cos(angle)-a*Math.sin(angle);
      }
    };
    lever(r*1.48,r*.42,z-.001,0,pale?0x777267:0x6f6255);
    lever(r*.40,.005,z,r*.60,0xffe9b9);
  }
  function pot(x,y,r,z,colour){
    disk(plastic,x,y,r*1.21,z-.017,.031,0x171515);
    disk(metal,x,y,r,z-.004,.017,0x988d7e);
    disk(plastic,x,y,r*.87,z-.001,.004,colour);
    panel(metal,x,y+r*.46,.0028,r*.69,z,.002,.001,0xf5e4c7,.0004,1);
  }
  return {dial,pot,screw};
}


// A widescreen hotel receiver. Keep the original support footprint and
// top height so the VCR above and amplifier below stay seated.
function hotel(m){
  const {plastic,metal,timber,face,loft,panel,disk}=m;
  const {screw,pot}=details(m);
  const h=sets.hotel81.h;
  loft(plastic,0,h*.49,[
    [.663,.485,.052,-sets.hotel81.d,0x1a1a1a],
    [.726,.527,.058,-.751,0x262321],[.9,.642,.037,-.583,0x362e28]
  ]);
  loft(timber,0,h*.5,[
    [.884,h-.114,.032,-.636,0x38211a],[.961,h-.050,.024,-.63,0x653727],
    [1,h,.028,-.60,0x71412b],[1,h,.028,-.067,0x90573c],
    [.991,h-.010,.026,-.048,0xb87d56],[.958,h-.044,.019,-.045,0x9e6041],
    [.934,h-.066,.017,-.062,0x512d21]
  ],6,false);
  loft(metal,0,h*.5,[
    [.959,h-.042,.019,-.048,0x775742],[.951,h-.050,.018,-.042,0xd9bf93],
    [.943,h-.058,.017,-.043,0xaa8b65],[.936,h-.064,.016,-.054,0x33291c]
  ],6,false);
  panel(plastic,0,h/2,.942,h-.056,-.077,.13,.016,0x2e2925);
  // A recessed lower rail with two cloth speakers, channel selector,
  // four coloured piano keys and a warm pilot lamp. All switches are
  // below the glass. The brass room key hangs on the right post.
  panel(metal,0,.108,.914,.147,-.064,.021,.011,0x917359);
  panel(face,0,.108,.907,.140,-.061,.016,.010,0xffffff);
  for(const [x,w] of [[-.329,.21],[.32,.18]]){
    for(let i=0;i<7;i++)panel(plastic,x,.073+i*.012,w,.0043,-.055,.009,.0018,0x66564a,.0008,1);
  }
  for(const x of [-.442,.442])for(const y of [.05,.166])screw(x,y,-.057);
  for(const x of [-.204,.213])panel(metal,x,.108,.0024,.103,-.058,.004,.0008,0x9e8052);
  for(const [i,c] of [0xa84a39,0xb7a578,0x829784,0x788087].entries()){
    const x=-.073+i*.037;
    panel(plastic,x,.086,.036,.03,-.056,.01,.002,0x171715);
    panel(plastic,x,.086,.029,.022,-.032,.031,.0024,c,.0019,3);
  }
  for(const [x,r] of [[-.152,.034],[.106,.022],[.168,.022]]){
    disk(metal,x,.102,r*1.17,-.052,.013,0xba986a,32);
    disk(plastic,x,.102,r*1.09,-.042,.012,0x18181a,32);
    pot(x,.102,r,0,0x433e36);
  }
  disk(metal,-.077,.143,.008,-.048,.015,0xbe925f);
  disk(plastic,-.077,.143,.0055,-.044,.005,0xeb6233);
  for(const s of [-1,1])for(let j=0;j<13;j++)
    panel(plastic,s*.499,h*.71-j*.015,.0035,.0075,-.279,.25,.0008,0x291e17,.0005,1);
}

function walnut(m){
  const {plastic,timber,metal,face,loft,panel}=m;
  const {dial,pot,screw}=details(m);
  loft(plastic,0,.36,[
    [.661,.462,.067,-.68,0x1e1d1c],[.694,.490,.067,-.65,0x2a2725],
    [.872,.603,.045,-.56,0x332c26]
  ]);
  loft(timber,0,.36,[
    [.842,.583,.044,-.590,0x281d18],[.960,.687,.021,-.59,0x392922],[1,.72,.027,-.566,0x704536],
    [1,.72,.027,-.078,0x995839],[.982,.705,.022,-.059,0xbb8153],
    [.969,.694,.021,-.056,0x9c6039]
  ],5,false);
  // Inlaid brass and the dark lip between the veneer and faceplate.
  loft(metal,0,.36,[
    [.971,.696,.021,-.058,0xd0ae7d],[.965,.690,.021,-.054,0xe0bc85],
    [.953,.678,.017,-.054,0x896b48],[.948,.673,.015,-.074,0x35261e]
  ],4,false);
  panel(face,0,.36,.956,.680,-.073,.043,.016,0xffffff);
  panel(metal,.255,.36,.009,.654,-.053,.021,.004,0xac9271);
  for(const [i,y] of [.578,.398].entries())dial(.358,y,.054,i?.92:-.41,0,i===1);
  for(let i=0;i<14;i++){
    panel(plastic,.359,.126+i*.012,.165,.0067,-.057,.017,.002,0x84705a,.001,1);
  }
  for(const x of [.31,.368])pot(x,.077,.019,-.028,0x453935);
  for(const x of [-.455,.453])for(const y of [.052,.664])screw(x,y,-.069);
  panel(metal,.421,.078,.030,.023,-.045,.029,.004,0xb4946a);
  panel(plastic,.421,.078,.021,.013,-.044,.003,.003,0xc46e31);
  for(const x of [-.263,.053])panel(metal,x,.049,.198,.003,-.070,.004,.001,0xbfa57a);
}

function ivory(m){
  const {plastic,metal,face,loft,panel}=m;
  const {dial,pot}=details(m);
  loft(plastic,0,.445,[
    [.77,.68,.078,-.62,0x615b54],[.812,.723,.081,-.607,0x736b5e],
    [.968,.849,.075,-.332,0x918977],[.984,.868,.074,-.296,0xb7b2a1],
    [.984,.868,.074,-.287,0x574e42]
  ],6);
  loft(plastic,0,.445,[
    [.977,.872,.075,-.29,0x49433c],[.992,.884,.078,-.284,0xcfbfa3],
    [.997,.89,.079,-.246,0xeee1c5],[.997,.89,.079,-.114,0xf5e9cc],
    [.996,.884,.079,-.095,0xf6efd9],[.972,.857,.077,-.075,0xf4e8d0],
    [.944,.827,.070,-.069,0xf3e4c6]
  ],7,true,-.114);
  // Rebuild the moulded upper wall around a rectangular depression.
  for(const sign of [-1,1]){
    panel(plastic,sign*.322,.879,.195,.022,-.114,.132,.0005,0xeee3ca);
    panel(plastic,sign*.499,.443,.002,.623,-.115,.015,.0006,0xada592);
  }
  for(const z of [-.114,-.222])panel(plastic,0,.879,.449,.022,z,.024,.002,0xeee3ca);
  panel(metal,0,.111,.875,.158,-.062,.012,.044,0xb1ab99,.003,4);
  panel(face,0,.111,.866,.149,-.059,.009,.040,0xffffff,.002,4);
  dial(.342,.110,.052,.56,0,true);
  for(const x of [-.005,.093,.19])pot(x,.112,.031,-.019,0xc4bca8);
  // The bail folds flush into a dark pocket in the top shell.
  panel(plastic,0,.868,.462,.010,-.135,.092,.004,0x4f4a43);
  panel(plastic,0,.882,.396,.016,-.157,.044,.004,0xcabfa3);
  for(const x of [-.21,.21])panel(metal,x,.878,.028,.021,-.151,.067,.004,0x988870);
  for(const side of [-1,1])for(let i=0;i<11;i++){
    panel(plastic,.499*side,.38+i*.020,.002,.008,-.14,.094,.0008,0x796956,.0003,1);
  }
}

function studio(m){
  const {plastic,metal,face,loft,panel,disk}=m;
  const {pot,screw}=details(m);
  loft(metal,0,.425,[
    [.944,.787,.016,-.82,0x202225],[.974,.826,.016,-.801,0x434648],
    [.974,.826,.016,-.163,0x555554]
  ],2);
  loft(plastic,0,.425,[
    [.976,.826,.016,-.185,0x191a1c],[.993,.845,.020,-.173,0x37383b],
    [1,.85,.021,-.158,0x454546],[1,.85,.021,-.073,0x4e4e50],
    [.977,.83,.017,-.058,0x686661],[.975,.823,.016,-.096,0x272729]
  ],4,false);
  panel(plastic,0,.425,.985,.837,-.093,.053,.014,0x333638);
  for(const s of [-1,1]){
    panel(plastic,s*.461,.425,.052,.830,-.053,.051,.010,0x484849,.005);
    for(const y of [.074,.774])screw(s*.461,y,-.051);
    for(let i=0;i<10;i++){
      panel(plastic,s*.487,.516+i*.019,.0019,.008,-.335,.269,.0008,0x1a1b1c,.0003,1);
    }
  }
  panel(face,0,.076,.873,.111,-.050,.047,.005,0xffffff);
  for(let j=0;j<5;j++)pot(-.001+j*.077,.084,.020,0,0x403f3e);
  for(const [j,c] of [0xc3bda7,0xc3bda7,0xc3bda7,0xa34b3e,0x759379,0x5b7184].entries()){
    const x=-.383+j*.050;
    panel(plastic,x,.068,.048,.038,-.041,.010,.002,0x151515);
    panel(plastic,x,.068,.038,.029,-.024,.026,.003,c);
  }
  disk(metal,-.067,.073,.018,-.036,.015,0xb09a82);
  disk(plastic,-.067,.073,.011,-.035,.003,0x110e0d);
  panel(plastic,.393,.076,.048,.043,-.027,.025,.005,0x201e1d);
  panel(plastic,.393,.09,.026,.006,-.025,.004,.001,0x96b96e);
  for(const y of [.812,.804])panel(metal,.31,y,.206,.002,-.087,.008,.001,0x98999a);
}

export function buildTV(kind){
  const spec=sets[kind];
  if(!spec)throw new Error('Unknown receiver '+kind);
  const node=new T.Group(),chassis=new T.Group();
  node.add(chassis);chassis.name='Receiver / '+kind;
  const m=modeller(chassis,kind);
  ({hotel81:hotel,walnut64:walnut,ivory64:ivory,studio64:studio})[kind](m);
  const window=tube(m,spec,kind);
  m.finishMeshes();
  return {node,...window,size:new T.Vector3(1,spec.h,spec.d),anchor:new T.Vector3()};
}
