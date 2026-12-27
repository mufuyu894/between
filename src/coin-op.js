import * as T from 'three';

// In the unnormalised GLB coordinates so the fascia, marquee and glass follow
// the same authored pivot, scale, yaw and roll as the downloaded cabinet.
export function fitCoinOp(d,group,anchor){
  const local=new T.Group();local.position.copy(anchor).multiplyScalar(-1);group.add(local);
  const slab=new T.BoxGeometry(1,1,1), round=new T.CylinderGeometry(1,1,1,26);
  function metal(color,shine=.15,glow=0){
    return new T.MeshStandardMaterial({color,metalness:shine,roughness:.54,emissive:color,emissiveIntensity:glow});
  }
  const iron=metal(0x423732,.5), black=metal(0x171417),bronze=metal(0xad8256,.47);
  function mount(parent,geo,material,x,y,z,w,h,t,name){
    const m=new T.Mesh(geo,material);m.scale.set(w,h,t);m.position.set(x,y,z);
    m.name=name;parent.add(m);d.pickMeshes.push(m);return m;
  }
  function silk(w,h,paint,power){
    const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
    const g=sheet.getContext('2d');paint(g,w,h);
    let seed=915;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    for(let j=0;j<4300;j++){
      g.fillStyle=j%5?'#120f1b37':'#eccf972e';
      g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,j%151===0?18:2);
    }
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshStandardMaterial({color:0xb9a189,map,emissive:0xffe6c1,emissiveMap:map,emissiveIntensity:power,roughness:.43});
  }
  const ink=silk(1024,186,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#3c313b');sky.addColorStop(.63,'#221b2b');sky.addColorStop(1,'#130f1b');
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let i=0;i<3;i++)for(const right of [0,1]){
      g.save();if(right){g.translate(w,h);g.rotate(Math.PI);}
      g.strokeStyle=['#bf6541','#ecbe75','#8ba8a7'][i];g.lineWidth=8;
      g.beginPath();g.moveTo(0,146-i*15);g.lineTo(100,146-i*15);g.lineTo(219,22-i*15);g.stroke();g.restore();
    }
    g.textAlign='center';g.font='italic 900 104px sans-serif';
    g.fillStyle='#ad5539';g.fillText('HEADPHONES',513,126,751);
    g.fillStyle='#ffe6ae';g.fillText('HEADPHONES',510,121,751);
    g.font='bold 26px monospace';g.fillStyle='#b6d4cc';
    g.fillText('P U T   O N   Y O U R',512,32);
    g.fillText('A N D   C O L L A P S E   T H I S   W O R L D',512,163);
  },.78);
  mount(local,slab,black,0,.78,.224,.762,.178,.026,'Marquee rail');
  mount(local,slab,ink,0,.78,.24,.734,.142,.012,'Screen printed sign');
  const slot=silk(768,136,(g,w,h)=>{
    g.fillStyle='#2d2726';g.fillRect(0,0,w,h);
    for(const x of [24,546])for(let i=0;i<8;i++){
      g.fillStyle='#765b40';g.fillRect(x,i*13+16,180,7);
      g.fillStyle='#0b0b10';g.fillRect(x,i*13+15,180,6);
    }
    g.fillStyle='#d7af74';g.font='bold 21px monospace';
    g.fillText('25¢',281,113);g.fillText('CREDIT',421,109);
    for(let x of [10,230,523,747])for(let y of [9,125]){g.fillStyle='#b59162';g.fillRect(x,y,6,6);}
  },.18);
  mount(local,slab,slot,0,-.212,.319,.709,.133,.024,'Speaker and coin grille');
  mount(local,slab,iron,0,-.188,.34,.277,.082,.022,'Cast coin plate');
  for(const x of [-.076,.076]){
    mount(local,slab,black,x,-.189,.357,.095,.068,.018,'Coin bezel');
    mount(local,slab,metal(0xc4471c,.1,1.3),x,-.175,.368,.074,.028,.012,'Coin lamp');
    mount(local,slab,black,x,-.173,.376,.052,.006,.006,'Coin slot');
    mount(local,slab,bronze,x,-.208,.37,.048,.01,.011,'Return lever');
  }
  const legend=silk(1360,194,(g,w,h)=>{
    g.fillStyle='#2c2827';g.fillRect(0,0,w,h);
    g.strokeStyle='#887257';g.lineWidth=3;g.strokeRect(5,4,w-10,h-8);
    for(const x of [22,w-22])for(const y of [22,h-22]){
      g.fillStyle='#18171a';g.beginPath();g.arc(x,y,11,0,Math.PI*2);g.fill();
      g.fillStyle='#937c61';g.fillRect(x-6,y-2,12,4);
    }
    for(let i=0;i<3;i++){
      g.fillStyle=['#998358','#995737','#56484a'][i];
      g.fillRect(42,61+i*26,123,19);g.fillRect(1193,61+i*26,123,19);
    }
    for(const [i,word] of ['LISTEN','SELECT','CALIBRATE'].entries()){
      const x=201+328*i;
      g.fillStyle='#cf9e61';g.font='bold 27px monospace';
      g.fillText('0'+(i+1)+'   /   '+['SOURCE','OBJECT','SIGNAL'][i],x,67);
      g.font='bold 55px sans-serif';g.fillStyle='#d6c7a9';g.fillText(word,x,133,296);
      if(i!==2){g.fillStyle='#a2553e';g.beginPath();g.moveTo(x+252,77);g.lineTo(x+288,105);g.lineTo(x+252,133);g.fill();}
    }
  },.23);
  mount(local,slab,legend,0,-.052,.456,.708,.099,.005,'Player instructions');
  const deck=new T.Group();local.add(deck);deck.position.set(0,.113,.313);deck.rotation.x=.341;
  mount(deck,slab,iron,0,0,0,.732,.021,.242,'Steel control deck');
  mount(deck,slab,bronze,0,.01,.103,.727,.004,.006,'Worn brass lip');
  mount(deck,round,black,-.237,.017,.029,.068,.018,.068,'Joystick collar');
  const caps=[],colors=[0xae3821,0xc9782a,0xd4ac70,0x8ba598,0x47656c,0x6b4843];
  for(let i=0;i<6;i++){
    const x=.054+i%3*.097+(i>2?.028:0),z=(i<3?.061:-.029)-(i%3===1?.016:.002);
    mount(deck,round,black,x,.018,z,.045,.022,.045,'Switch ring');
    caps.push(mount(deck,round,metal(colors[i],.15,.22),x,.035,z,.035,.028,.035,'Pushbutton '+(i+1)));
  }
  const start=mount(deck,round,metal(0xe6c98a,.2,.35),-.084,.031,.072,.025,.022,.025,'1P start');
  let triggered=-10;
  d.coinOp={
    push(){triggered=performance.now()/1000;},
    tick(t,over,held){
      const dt=t-triggered;
      const depth=held?1:dt<.28?Math.min(1,(.28-dt)*7):0;
      start.position.y=.031-.014*depth;
      caps[0].position.y=.035-.021*depth;
      start.material.emissiveIntensity=over?1.18:.32+.12*Math.cos(2.9*t);
      caps[0].material.emissiveIntensity=.22+depth*.95;
    }
  };
}

