import * as T from 'three';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';

// The three cabinets share one print sheet and a pair of surface textures.
// Origin at the middle of the bottom front edge. Dimensions include controls.
let seed=6402;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const tau=Math.PI*2;
function paint(w,h,draw){
  if(typeof document==='undefined')return null; // offline geometry checks
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');
  draw(g,w,h);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
function age(g,w,h,n){
  for(let i=0;i<n;i++){
    g.fillStyle=i%3?'#1c0d0655':'#ffe2bf65';
    g.fillRect(random()*w,random()*h,random()**8*12+.6,random()*1.3+.4);
  }
}
function veneer(g,w,h){
  g.fillStyle='#dabca4';g.fillRect(0,0,w,h);
  for(let i=0;i<2200;i++){
    const x=random()*(w+24)-12,y=random()*h-.27*h;
    g.strokeStyle=i%4?'#52352439':'#fff9e84c';
    g.lineWidth=.4+random()**3*4;
    g.beginPath();
    for(let j=y;j<Math.min(h,y+random()*.2*h+.24*h);j+=6){
      const u=x+4*Math.sin(j*.012+x*.06)+2*Math.sin(j*.031+x*.048);
      g.lineTo(u,j);
    }
    g.stroke();
  }
  age(g,w,h,4200);
}
function linen(g,w,h){
  g.fillStyle='#2f211b';g.fillRect(0,0,w,h);
  // Loose pairs of tan yarn alternate over and under the darker weft.
  for(let x=0;x<w;x+=6){
    g.fillStyle=['#b89364','#cfad82','#9f7856','#8a6649'][Math.floor(random()*4)];
    g.fillRect(x,0,4,h);
    for(let y=0;y<h;y+=10){
      const v=y+(x%12?0:5);
      g.fillStyle=random()<.64?'#694938':'#775d41';g.fillRect(x,v,6,3);
      g.fillStyle='#1c1510bb';g.fillRect(x,v+3,6,1);
      g.fillStyle='#ecc695b0';g.fillRect(x,v+6,2,4);
    }
  }
  for(const [x,y,r] of [[.5,.68,.42],[.53,.25,.23]]){
    const grad=g.createRadialGradient(x*w,y*h,0,x*w,y*h,r*w);
    grad.addColorStop(0,'#20100742');grad.addColorStop(.82,'#20100739');grad.addColorStop(1,'#20100700');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
  }
  for(let i=0;i<28;i++){
    g.strokeStyle='#180e0920';g.strokeRect(i,i,w-2*i,h-2*i);
  }
  age(g,w,h,7800);
}
function printSheet(g,w,h){
  function text(s,x,y,size,color='#e0d2ae',font='sans-serif'){
    g.fillStyle=color;g.font='bold '+size+'px '+font;g.fillText(s,x,y);
  }
  function disk(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  }
  function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
  box(0,0,w,h,'#1a1716');
  // Bass grille, perforated enamel over a recessed driver.
  box(0,0,384,384,'#423e3a');
  disk(192,192,167,'#383534');disk(192,192,69,'#3d3733');
  for(let v=6;v<380;v+=8)for(let u=4;u<380;u+=9){
    const x=u+(v%16===6?0:4);
    disk(x,v+1,3.7,'#74665b');disk(x,v,3.55,'#101112');
  }
  // Cassette behind tinted acrylic.
  box(392,0,472,268,'#191718');
  box(406,12,442,244,'#57504a');box(416,22,422,164,'#d1ba8f');
  box(416,62,422,10,'#bc4622');box(416,153,422,28,'#ad431c');
  box(445,77,364,68,'#252021');
  text('A    NORMAL POSITION',428,52,25,'#301d18');
  text('C60',773,52,26,'#2a1a17');
  box(565,94,122,33,'#59493e');
  for(const x of [490,765]){
    disk(x,111,33,'#cdbd9f');disk(x,111,23,'#251b18');
    for(let i=0;i<6;i++)disk(x+21*Math.cos(i*tau/6),111+21*Math.sin(i*tau/6),5,'#cdbd9f');
  }
  for(const x of [425,830])for(const y of [17,248])disk(x,y,5,'#1c1816');
  box(478,201,309,55,'#3b3532');
  for(let i=0;i<3;i++)disk(547+i*80,232,12,'#160e0e');
  g.save();g.translate(537,0);g.transform(1,0,-.53,1,0,0);
  box(0,0,95,268,'#fff2d213');box(110,0,21,268,'#fff2d213');g.restore();
  // Analogue frequency scales, a small 3-band switch legend and nameplates.
  box(0,391,1024,117,'#232325');
  for(let i=0;i<=100;i++)box(87+i*9,431,2,i%5?13:25,'#d1b783');
  text('FM',14,426,24);text('AM',14,490,23,'#bc7d48');
  for(let i=0;i<8;i++){
    text(['88','90','92','94','96','100','104','108'][i],87+120*i,422,24);
    text(['53','60','70','80','100','120','140','160'][i],85+120*i,488,23,'#cd965e');
  }
  box(680,396,7,103,'#ff6136');
  box(392,274,356,110,'#c39c66');box(400,282,340,94,'#664020');
  text('Cantata',423,356,76,'#e6c581','Georgia');
  box(756,274,262,110,'#343030');box(767,295,20,68,'#b64d2a');
  text('MONITOR',801,325,37);text('S E R I E S   III',802,361,23);
  g.save();g.translate(1014,4);g.rotate(Math.PI/2);
  text('3-WAY SYSTEM',8,40,31);text('MID          HIGH',14,81,26,'#ca9c65');g.restore();
  age(g,w,h,6200);
}
const templates=new Map();
let sheet,wood,fabric;
export function buildSpeaker(kind){
  if(!['cloth64','cone64','cass64'].includes(kind))throw Error('Unknown loudspeaker '+kind);
  if(templates.has(kind))return templates.get(kind).clone();
  const root=new T.Group(),batches=new Map();
  root.name=kind;
  sheet??=paint(1024,512,printSheet);
  const steel='Brushed alloy',body='Cabinet',rubber='Mouldings',ink='Silkscreen',cloth='Grille cloth';
  const walnut=kind!=='cass64';
  if(walnut)wood??=paint(512,768,veneer);
  if(kind==='cloth64')fabric??=paint(512,832,linen);

  // Batch by surface instead of drawing each screw and tuning key separately.
  function add(group,geo,color,x,y,z){
    const p=geo.attributes.position,n=geo.attributes.normal,c=new T.Color(color);
    const tint=new Float32Array(3*p.count);
    for(let i=0;i<p.count;i++){
      const edge=Math.abs(n.getZ(i));
      const worn=(edge>.12&&edge<.96)?1.22:1;
      const k=(.95+.1*random())*worn;
      tint.set([c.r*k,c.g*k,c.b*k],3*i);
    }
    geo.setAttribute('color',new T.BufferAttribute(tint,3));
    geo.translate(x,y,z);
    if(!batches.has(group))batches.set(group,[]);
    batches.get(group).push(geo.index?geo.toNonIndexed():geo);
  }
  // All dimensions describe the finished part, including the small roundover.
  function slab(group,color,x,y,front,w,h,d,r=0,turn=0){
    r=Math.min(w*.4,h*.4,d*.45,r);
    let geo;
    if(r){
      const a=w/2-r,b=h/2-r;
      const shape=new T.Shape();
      shape.moveTo(-a,-b);shape.lineTo(a,-b);shape.lineTo(a,b);shape.lineTo(-a,b);shape.closePath();
      geo=new T.ExtrudeGeometry(shape,{depth:d-2*r,bevelSize:r,bevelThickness:r,bevelSegments:2});
      geo.translate(0,0,r-d);
      const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
      for(let i=0;i<p.count;i++){
        const u=Math.abs(n.getX(i))>.7?p.getZ(i)/d+1:p.getX(i)/w+.5;
        const v=Math.abs(n.getY(i))>.7?p.getZ(i)/d+1:p.getY(i)/h+.5;
        uv.setXY(i,u,v);
      }
    }else geo=new T.BoxGeometry(w,h,d).translate(0,0,-d/2);
    if(turn)geo.rotateZ(turn);
    add(group,geo,color,x,y,front);
  }
  function label(x,y,z,w,h,u,v,sw,sh,round=false){
    const geo=round?new T.CircleGeometry(w/2,40):new T.PlaneGeometry(w,h);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(u+uv.getX(i)*sw)/1024,1-(v+(1-uv.getY(i))*sh)/512);
    add(ink,geo,0xffffff,x,y,z);
  }
  function disc(group,color,x,y,z,r,d,sides=24){
    const geo=new T.CylinderGeometry(r,r,d,sides).rotateX(Math.PI*.5);
    add(group,geo,color,x,y,z-d*.5);
  }
  function ring(group,color,x,y,z,r,t){
    add(group,new T.TorusGeometry(r,t,6,r>.3?44:32),color,x,y,z);
  }
  function screw(x,y,z,r){
    disc(steel,0x958579,x,y,z,r,.005,10);
    slab(rubber,0x241f1d,x,y,z+.0006,r*1.53,r*.32,.001,0,random()*Math.PI);
  }

  if(kind==='cloth64'){
    slab(body,0xaa7653,0,.81,-.039,1,1.62,.791,.013);
    slab(rubber,0x211a17,0,.81,-.032,.952,1.571,.009,.003);
    for(const s of [-1,1]){
      slab(body,0xb67b4f,.475*s,.81,0,.05,1.62,.054,.006);
      slab(body,0xbe875a,0,.81+s*.785,0,.95,.05,.054,.006);
      slab(steel,0xc7a473,.445*s,.81,-.009,.01,1.53,.027,.002);
      slab(steel,0xc7a473,0,.81+s*.76,-.009,.88,.01,.027,.002);
    }
    slab(cloth,0xffffff,0,.81,-.014,.859,1.487,.021,.009);
    slab(steel,0x986439,.247,.184,-.005,.285,.094,.012,.003);
    label(.247,.184,-.004,.276,.086,395,277,349,104);
    for(const x of [.115,.379])screw(x,.184,-.002,.006);
  }else if(kind==='cone64'){
    slab(body,0x564e49,0,.955,-.096,1,1.91,.824,.014);
    slab(rubber,0x201c1b,0,.955,-.089,.964,1.874,.024,.01);
    slab(rubber,0x403b37,0,.955,-.083,.927,1.837,.012,.004);
    for(const s of [-1,1]){
      slab(body,0x635b57,.485*s,.955,-.051,.03,1.902,.06,.005);
      slab(body,0x635b57,0,.955+s*.939,-.051,.944,.032,.06,.005);
    }
    function driver(x,y,r,finish){
      disc(rubber,0x1a1818,x,y,-.067,r,.021,44);
      ring(steel,0x8e877c,x,y,-.066,r*.946,r*.018);
      disc(steel,0x474443,x,y,-.061,r*.904,.014,44);
      // Pressed paper slopes away from the surround towards the dust cap.
      const contour=[[.777,.095],[.755,.118],[.67,.121],[.568,.095],[.384,.049],[.269,.021],[.24,.025]];
      const profile=contour.map(([radius,depth])=>new T.Vector2(r*radius,r*depth));
      const cone=new T.LatheGeometry(profile,48).rotateX(Math.PI/2);
      add(rubber,cone,finish,x,y,-.066);
      ring(rubber,0x201e1e,x,y,-.039,r*.785,r*.068);
      ring(steel,0x74675f,x,y,-.054,r*.864,r*.009);
      const cap=new T.SphereGeometry(r*.27,24,10).scale(1,1,.52);
      add(rubber,cap,0x29282a,x,y,-.063);
      for(let i=0;i<6;i++){
        const a=(i+.5)*tau/6;
        screw(x+Math.cos(a)*r*.905,y+Math.sin(a)*r*.905,-.055,r*.032);
      }
    }
    driver(0,.51,.442,0x8d8478);
    driver(-.182,1.247,.254,0x70655b);
    driver(.198,1.648,.194,0xb9986e);
    disc(rubber,0x121112,-.218,1.675,-.077,.109,.008);
    ring(rubber,0x282322,-.218,1.675,-.071,.111,.018);
    ring(steel,0x807264,-.218,1.675,-.062,.127,.005);
    slab(steel,0x978978,.253,1.246,-.076,.332,.346,.009,.003);
    slab(rubber,0x232122,.253,1.246,-.069,.321,.333,.01,.003);
    const plate=new T.PlaneGeometry(.289,.104);
    const uv=plate.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      uv.setXY(i,(925+v*89)/1024,1-(4+u*263)/512);
    }
    add(ink,plate,0xffffff,.253,1.342,-.068);
    for(const s of [-1,1]){
      const x=.253+s*.074;
      disc(rubber,0x161514,x,1.204,-.061,.061,.009);
      disc(steel,0xb8ad97,x,1.204,-.001,.047,.065);
      disc(rubber,0x373636,x,1.204,-.009,.05,.046);
      slab(rubber,0x191716,x+s*.01,1.228,0,.009,.039,.003,0,-s*.4);
    }
    slab(steel,0x897b67,.267,1.023,-.064,.293,.112,.021,.003);
    label(.267,1.023,-.062,.281,.1,758,277,257,104);
  }else{
    // Handle folded into the rear of the top panel. The front edge remains
    // level with the radio's two end cheeks.
    slab(rubber,0x312c2c,0,.249,-.145,.989,.498,.175,.014);
    slab(body,0x9c392a,0,.252,-.021,1,.504,.132,.013);
    slab(rubber,0x221d1d,0,.504,-.038,.69,.024,.099,.005);
    slab(rubber,0x413b35,0,.506,-.224,.652,.028,.079,.01);
    for(const s of [-1,1]){
      slab(rubber,0x292727,s*.317,.505,-.135,.051,.03,.15,.008);
      slab(steel,0xa49e97,s*.484,.252,-.015,.006,.433,.01,.002);
      const x=s*.319;
      disc(rubber,0x252323,x,.197,-.013,.156,.011,48);
      ring(steel,0xbcb5a5,x,.197,-.009,.149,.005);
      ring(rubber,0x171719,x,.197,-.009,.141,.006);
      label(x,.197,-.008,.273,.273,4,4,375,375,true);
      for(const sx of [-1,1])for(const sy of [-1,1])
        screw(x+sx*.129,.197+sy*.131,-.018,.0065);
    }
    slab(rubber,0x241e1d,0,.426,-.014,.932,.102,.013,.004);
    slab(steel,0xb3a28b,0,.381,-.012,.926,.006,.006);
    label(-.054,.422,-.013,.799,.079,3,394,1017,110);
    for(let i=0;i<5;i++)slab(steel,0x887367,.405,.398+.011*i,-.01,.081,.003,.006);
    slab(rubber,0x1b1718,0,.193,-.016,.312,.317,.009,.004);
    slab(rubber,0x393435,0,.223,-.009,.301,.24,.01,.003);
    label(0,.226,-.008,.269,.152,395,2,465,262);
    label(.066,.123,-.008,.11,.034,758,277,257,104);
    for(let i=0;i<4;i++)slab(steel,0x8b8273,-.08,.115+i*.006,-.007,.091,.002,.004);
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.048;
      slab(i?steel:body,i?0xb6aea1:0xd64527,x,.067,-.001,.043,.049,.019,.004);
      if(i===0)disc(rubber,0x4d2418,x,.067,0,.008,.002,12);
      else slab(rubber,0x262121,x,.067,0,.017,.004,.002);
    }
    for(let i=0;i<3;i++)slab(rubber,0x494443,-.193+i*.193,.509,-.061,.156,.022,.035,.004);
  }

  const materials={
    [body]:[.69,.06,walnut?wood:null],
    [rubber]:[.76,.03,null],
    [steel]:[.39,.39,null],
    [ink]:[.56,.11,sheet],
    [cloth]:[.93,0,fabric]
  };
  for(const [name,geos] of batches){
    const [roughness,metalness,map]=materials[name];
    const mat=new T.MeshStandardMaterial({roughness,metalness,map,vertexColors:true});
    mat.name=name;
    const mesh=new T.Mesh(mergeGeometries(geos),mat);
    mesh.name=kind+' / '+name;
    root.add(mesh);
    for(const geo of geos)geo.dispose();
  }
  templates.set(kind,root);
  return root.clone();
}
