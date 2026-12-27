// Original static housings, drawn in 1/1000 cabinet widths.
// The shell rests on y=0. Knob / key tips define the front datum z=0.
import * as T from 'three';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';

const masters=new Map();
const brass=0xb49361,black=0x211e1b,trim=0x766654,steel=0xb0a28c;
const sizes={dial64:[500,420],amp64:[245,630],video64:[185,690]};
const tau=Math.PI*2;

function cabinet(kind){
  const [h,d]=sizes[kind],wood=kind==='dial64',amp=kind==='amp64';
  const front=wood?-50:amp?-51:-20;
  const batches=new Map();
  let seed=h;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;

  // One texture sheet per design. The first 512 lines hold the dial cloth /
  // aluminium screen print / cassette mechanism. The last 240 hold the grain.
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=1024;
  const g=sheet.getContext('2d');
  function fill(c,x,y,w,height){
    g.fillStyle=c;g.fillRect(x,y,w,height);
  }
  function stroke(c,x,y,u,v,width=1){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=width;g.strokeStyle=c;g.stroke();
  }
  function type(text,x,y,px,c,face='Arial',align='left'){
    g.fillStyle=c;g.textAlign=align;g.font='bold '+px+'px '+face;g.fillText(text,x,y);
  }
  function grad(x,y,w,height,...colors){
    const t=g.createLinearGradient(x,y,x,y+height);
    colors.forEach((c,i)=>t.addColorStop(i/(colors.length-1),c));
    fill(t,x,y,w,height);
  }
  function spot(x,y,r,inner){
    const t=g.createRadialGradient(x,y,0,x,y,r);
    t.addColorStop(0,inner);t.addColorStop(.73,inner);t.addColorStop(1,'#12090600');
    fill(t,x-r,y-r,r*2,r*2);
  }
  function screw(x,y){
    spot(x,y,10,'#10080499');
    g.beginPath();g.arc(x,y,5,0,tau);g.fillStyle='#887966';g.fill();
    stroke('#221c16',x-4,y+1,x+4,y-1,2);
    stroke('#221c16',x-1,y-4,x+1,y+4,1);
  }
  fill('#242120',0,0,1024,1024);
  grad(0,770,1024,254,...(wood?['#5b3521','#865335','#633622']:['#34312f','#453e3a','#292624']));
  for(let n=0;n<860;n++){
    const x=rnd()*1270-250,y=780+rnd()*243,l=3+320*rnd(),b=wood?7*(rnd()-.5):0;
    stroke(rnd()<.5?'#0e0a063c':'#ffdda720',x,y,x+l,y+b,.4+rnd()*1.8);
  }
  // Vent stamping on the top and side panels.
  fill('#37332e',0,640,1010,115);
  for(let i=0;i<54;i++){
    const x=9+i*18;
    fill('#7c7365',x,665,10,72);fill('#100e0d',x,663,10,71);
  }

  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;map.flipY=false;
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.42});
  const cabinetSkin=new T.MeshStandardMaterial({map,roughness:wood?.66:.72,metalness:wood?.03:.18});
  const silk=new T.MeshStandardMaterial({map,roughness:amp?.48:.68,metalness:amp?.32:.09});
  const windowGlass=new T.MeshStandardMaterial({
    map,emissiveMap:map,emissive:0xfff6ed,emissiveIntensity:wood?.29:amp?.55:.8,
    roughness:.29,metalness:.17
  });
  const add=(geo,x,y,z,surface)=>{
    const mat=typeof surface==='number'?metal:surface;
    if(mat===metal){
      const c=new T.Color(surface);
      const a=new Float32Array(geo.attributes.position.count*3);
      for(let i=0;i<a.length;i+=3)c.toArray(a,i);
      geo.setAttribute('color',new T.BufferAttribute(a,3));
    }
    if(!batches.has(mat))batches.set(mat,[]);
    batches.get(mat).push(geo.translate(x,y,z));
  };
  // Bevelled mouldings share normals at their corners. Keep large flat faces
  // for the adjacent radios to rest on, including on the hidden side panels.
  function block(surface,x,y,z,w,height,depth,bevel=1.8){
    const b=Math.min(bevel,w*.35,height*.35,depth*.35),s=b?3:1;
    const geom=new T.BoxGeometry(w,height,depth,s,s,s);
    const {position:p,normal:n,uv}=geom.attributes;
    for(let i=0;i<p.count;i++){
      if(b){
        const v=new T.Vector3().fromBufferAttribute(p,i);
        const sizes=[w,height,depth];
        for(let a=0;a<3;a++){
          const q=v.getComponent(a),half=sizes[a]/2;
          if(Math.abs(q)<half-.0001)v.setComponent(a,Math.sign(q)*(half-b));
        }
        const core=new T.Vector3(w/2-b,height/2-b,depth/2-b);
        const dir=v.clone().sub(v.clone().clamp(core.clone().negate(),core));
        v.addScaledVector(dir,b/dir.length()-1);
        dir.normalize();n.setXYZ(i,dir.x,dir.y,dir.z);p.setXYZ(i,v.x,v.y,v.z);
      }
      if(surface===cabinetSkin){
        const u=Math.abs(n.getX(i))>.7?p.getZ(i)/depth:p.getX(i)/w;
        const v=Math.abs(n.getY(i))>.7?p.getZ(i)/depth:p.getY(i)/height;
        uv.setXY(i,(512+992*u)/1024,(898+218*v)/1024);
      }
    }
    add(geom,x,y,z,surface);
  }
  function facade(surface,x,y,z,w,height,u,v,sw=w,sh=height,rx=0,ry=0){
    const geom=new T.PlaneGeometry(w,height),uv=geom.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(u+uv.getX(i)*sw)/1024,(v+(1-uv.getY(i))*sh)/1024);
    geom.rotateX(rx);geom.rotateY(ry);add(geom,x,y,z,surface);
  }
  function disc(c,x,y,z,r,depth,flare=1,count=36){
    add(new T.CylinderGeometry(r,r*flare,depth,count).rotateX(Math.PI/2),x,y,z-depth/2,c);
  }
  function knob(x,y,r,z,angle,bronze=false){
    disc(black,x,y,front+6,r*1.13,9);
    disc(bronze?brass:trim,x,y,front+9,r*1.06,4);
    disc(bronze?0x32211a:0x595047,x,y,z-5,r,z-5-front-7);
    disc(bronze?0x6e5032:steel,x,y,z-3,r*.94,3,1.06);
    disc(bronze?brass:0xc1b39d,x,y,z-2,r*.80,1.5);
    for(let i=0;i<3;i++){
      const geo=new T.BoxGeometry(2,r*.25,2).translate(0,r*(.23+.24*i),0).rotateZ(angle);
      add(geo,x,y,z-1,i===2?brass:0x42322c);
    }
  }
  block(cabinetSkin,0,wood?h/2:h/2-.1,(front-d)/2,wood?1000:999.8,wood?h:h-.2,d+front,wood?15:6);
  // The front frame and back cover sit in the main shell.
  if(!wood){
    facade(cabinetSkin,-42,h,-d*.65,670,142,6,658,982,86,-Math.PI/2);
    for(const side of [-1,1]){
      facade(cabinetSkin,500*side,h*.54,-d*.59,d*.46,h*.39,5,656,625,86,0,side*Math.PI/2);
    }
  }

  if(wood){
    // Slub weave with two very faint driver cones behind it.
    grad(0,0,1000,500,'#514438','#aa8c63','#b3966b','#8b6849');
    spot(303,180,164,'#1d110b60');spot(730,178,121,'#1d110b3a');
    for(let i=0;i<1000;i+=5){
      fill('#180d0985',i,0,2,325);
      fill('#eed39977',i+2,0,1,325);
    }
    for(let i=0;i<325;i+=7){
      fill('#351c1570',0,i,1000,2.5);fill('#edcd9375',0,i+3,1000,1.4);
    }
    for(let x=13;x<1000;x+=31)fill('#3826168a',x,0,3,325);
    // Scale glass, fretted scale markings and sliding red needle.
    grad(0,330,1000,160,'#100e0c','#443e2d','#2a3029','#0d1212');
    for(let i=0;i<3;i++){
      const y=359+i*38;
      type(['FM','LW','SW'][i],186,y+10,14,'#f7cf93');
      const bands=[['88','90','92','94','96','98','100','102','104','106','108'],
        ['150','170','190','210','230','250','270','290','310','330','350'],
        ['6.0','6.4','6.8','7.2','7.6','8.0','8.4','8.8','9.2','9.6','10']];
      for(let j=0;j<=100;j++){
        const x=235+j*5.38;
        fill('#d8bd85',x,y-9,1.6,j%10===0?14:j%5===0?9:5);
        if(j%10===0)type(bands[i][j/10],x,y+21,13,'#ecd5a7','Menlo','center');
      }
      type(['MHz','kHz','MHz'][i],792,y+10,12,'#d0a670');
    }
    fill('#050608dc',573,340,9,132);fill('#ed7437',570,340,5,132);
    for(const x of [106,894])spot(x,404,71,'#1b1106aa');
    type('A M   •   F M',500,569,18,'#dac598','Georgia','center');
    block(0x35251d,0,250,-49,952,448,11,6);
    block(brass,0,250,-43,930,429,7,3);
    block(black,0,250,-39,920,419,6);
    facade(silk,0,314,-35.7,910,279,45,47);
    facade(windowGlass,0,108,-35.7,910,121,45,343);
    block(brass,0,172,-32,926,9,11);
    block(0x523822,0,297,-33,143,42,8,2);
    facade(silk,0,297,-28.9,139,37,417,545,166,37);
    for(const side of [-1,1])knob(side*390,109,48,0,side*.83,true);
    for(let i=0;i<6;i++)block(i===2?0x94734a:0xd3b48a,(i-2.5)*56,49,-26,52,21,34,3);
  }else if(amp){
    const ink='#352e23';
    grad(0,0,1000,h,'#8b7963','#ddc9aa','#ac9578','#c7b89c','#7b6a57');
    for(let i=0;i<1650;i++)fill(i%2?'#fff5dd36':'#231b121f',rnd()*1180-340,rnd()*h,rnd()*350,.8);
    for(const x of [28,972])for(const y of [24,221])screw(x,y);
    type('A U R A',50,38,21,ink,'Georgia');
    type('STEREO  •  38',51,56,10,ink);
    type('PHONES',87,176,10,ink,'Arial','center');
    type('POWER',86,108,11,ink,'Arial','center');
    type('INPUT SELECTOR',627,38,12,ink,'Arial','center');
    type('VOLUME',835,224,14,ink,'Arial','center');
    for(let i=0;i<=40;i++){
      const a=-2.4+i*.12;
      const r=i%5?85:80;
      stroke(ink,835+Math.sin(a)*r,116-Math.cos(a)*r,835+Math.sin(a)*91,116-Math.cos(a)*91,i%5?1.5:3);
    }
    for(const x of [223,329,435]){
      type(['BASS','TREBLE','BALANCE'][(x-223)/106],x,150,11,ink,'Arial','center');
      spot(x,196,43,'#352c1c64');
      fill(ink,x-1,154,2,8);
    }
    for(const [i,label] of ['TUNER','PHONO','TAPE','AUX'].entries()){
      const a=-1.4+i*.93;
      type(label,627+Math.sin(a)*79,125-Math.cos(a)*72,10,ink,'Arial','center');
    }
    for(let j=0;j<2;j++){
      const x=j*167;
      grad(x,320,162,95,'#55361d','#cea362','#e7c682','#ac7139');
      const polar=(a,r)=>[x+81+Math.sin(a)*r,455-Math.cos(a)*r];
      for(let i=0;i<41;i++){
        const a=(i-20)*.032;
        stroke(i>30?'#962714':ink,...polar(a,109),...polar(a,i%5===0?93:102),i%5===0?2:1.2);
      }
      type('VU',x+82,390,13,ink,'Georgia','center');
      type(j?'R':'L',x+14,400,10,ink);
      type('−20      −7      0    +3',x+82,343,9,ink,'Arial','center');
      stroke('#23180f',...polar(j?-.33:.21,47),...polar(j?-.33:.21,118),2.6);
    }
    block(trim,0,122.5,-49,995,236,16,4);
    facade(silk,0,122.5,-40.9,986,227,7,9);
    block(black,-155,166,-38,355,112,10,4);
    for(const [i,x] of [-238,-72].entries()){
      facade(windowGlass,x,166,-32.6,155,92,4+167*i,322,154,91);
    }
    knob(335,129,72,0,-.9);
    knob(127,125,51,-3,.4);
    for(const x of [-277,-171,-65])knob(x,49,29,-9,-.18);
    disc(0x75614d,-413,43,-35,19,8);
    disc(black,-413,43,-34,12,1.5);
    block(black,-413,110,-38,68,39,8);
    block(0x655948,-413,110,-27,57,28,17,3);
    block(0xe47733,-412,165,-39,13,8,5);
    for(let i=0;i<4;i++){
      const x=16+i*53;
      block(black,x,41,-38,48,31,7);
      block(i===2?trim:steel,x,41,-30,43,26,14);
    }
  }else{
    // VHS deck. Clock segments are drawn in the glass rather than a font.
    grad(0,0,1000,190,'#523f36','#282423','#373330','#1c1b1b');
    const white='#bfbbab';
    type('VHS',33,48,28,white,'Arial');
    type('4 HEAD',34,67,11,white);
    type('HI-FI  STEREO',398,56,13,white);
    type('HQ',156,56,14,'#d69f69');
    type('V I D E O   C A S S E T T E   R E C O R D E R',318,71,7,'#888477','Arial','center');
    for(const [i,label] of ['IN','L','R'].entries())type(label,135+36*i,172,8,white,'Arial','center');
    type('AUTO TRACKING',291,150,11,'#b6a995');
    type('PAL / NTSC',912,150,10,white,'Arial','center');
    grad(548,260,317,87,'#100e0d','#1b211e','#0a1010');
    const glow='#78c4a6';
    for(const [i,digit] of ['0','1','3','8'].entries()){
      const x=619+i*34+(i>1?13:0),y=280;
      const lines=[[0,0,23,4],[20,3,4,18],[20,23,4,18],[0,41,23,4],[0,23,4,18],[0,3,4,18],[0,20,23,4]];
      const lit={'0':'012345','1':'12','3':'01236','8':'0123456'}[digit];
      lines.forEach(([u,v,w,h],k)=>fill(lit.includes(String(k))?glow:'#253029',x+u,y+v,w,h));
    }
    for(const y of [293,307])fill(glow,687,y,4,5);
    type('SP',578,292,12,glow);
    type('INDEX',786,292,10,glow);
    for(let i=0;i<2;i++)for(let j=0;j<9-i*2;j++)fill(glow,785+j*5,304+i*9,3,6);
    fill('#855c54',68,287,7,17);
    const buttons=['◀◀','▶','▶▶','■','Ⅱ','●'];
    for(let i=0;i<6;i++)type(buttons[i],500+i*63,150,15,i===5?'#e15940':white,'Arial','center');
    block(0x171616,0,93,-19,996,178,18,6);
    facade(silk,0,93,-9.8,981,165,9,10,981,165);
    block(black,-168,126,-8,424,86,7);
    block(0x433e3b,-168,126,-4,405,68,6,2);
    facade(silk,-168,126,-.8,398,62,133,27,398,62);
    block(0x161518,201,126,-8,316,86,7,3);
    facade(windowGlass,201,126,-4.2,302,70,555,268,302,70);
    block(black,0,75,-7,989,5,8,1);
    disc(black,416,125,-6,35,7);
    disc(0x817566,416,125,-3,31,4);
    disc(0x393634,416,125,-.5,25,3);
    disc(0x141210,425,119,0,6,1);
    block(black,-440,47,-6,67,38,9);
    block(0x454340,-440,47,-3,56,30,5);
    for(const [i,c] of [0xbb904d,0xb5ab97,0xa33422].entries()){
      disc(c,-364+i*36,47,-5,13,7);disc(0x191617,-364+i*36,47,-4,8,2);
    }
    for(let i=0;i<6;i++){
      block(0x4e4a44,i*63,42,-7,59,39,9);
      facade(silk,i*63,42,-2.3,53,33,474+i*63,127,53,33);
    }
  }

  // Dust, patina along the lower lip, and fine scratches in the lacquer.
  for(let j=0;j<74;j++)spot(rnd()*1024,rnd()*h,15+rnd()*45,'#55240815');
  for(let i=0;i<12500;i++){
    fill(rnd()>.78?'#faf2dc55':'#21181169',rnd()*1024,rnd()*1024,1+2*rnd(),.7+1.8*rnd());
  }
  for(let i=0;i<152;i++){
    const x=rnd()*1024,y=rnd()*h;
    stroke(i%3?'#dac1a24a':'#1d110d63',x,y,x+rnd()*38,y+12*(rnd()-.5),rnd()*1.5);
  }
  grad(0,h-19,1000,19,'#38170c00','#3418095c');
  const group=new T.Group();group.name='Analogue receiver / '+kind;
  for(const [mat,parts] of batches){
    const geometry=mergeGeometries(parts);
    geometry.scale(.001,.001,.001);
    const mesh=new T.Mesh(geometry,mat);
    mesh.name=kind+' / '+(mat===metal?'Controls':mat===cabinetSkin?'Case':mat===silk?'Fascia':'Glass');
    group.add(mesh);
    for(const part of parts)part.dispose();
  }
  return group;
}

export function buildHiFi(kind){
  if(!Object.hasOwn(sizes,kind))throw Error('Unknown hi-fi chassis '+kind);
  if(!masters.has(kind))masters.set(kind,cabinet(kind));
  return masters.get(kind).clone(true);
}

