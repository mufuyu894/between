import * as T from 'three';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';

const pi=Math.PI,tau=pi*2,V=T.Vector3,C=T.Color;
const {sin,cos,pow,exp,abs,sqrt}=Math;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const pseudo=i=>{const n=sin(i*97.3+42.73)*16348.3873;return n-Math.floor(n)};
function mapOf(w,h,paint,tile=false){
  const page=document.createElement('canvas');page.width=w;page.height=h;
  paint(page.getContext('2d'),w,h);
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  if(tile)map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
function surface(g,tone,amount=1){
  const p=g.attributes.position,colors=[],c=typeof tone==='string'?new C(tone):null;
  for(let i=0;i<p.count;i++){
    const u=g.attributes.uv.getX(i),v=g.attributes.uv.getY(i);
    const col=c??tone(u,v,p.getX(i),p.getY(i),p.getZ(i));
    const mul=amount*(.945+.055*pseudo(i));
    colors.push(col.r*mul,col.g*mul,col.b*mul);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}
function shader(props={}){
  return new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72,...props});
}
function mount(base,geo,mat,pick=true){
  const o=new T.Mesh(geo,mat);
  o.receiveShadow=true;
  o.userData.grip=pick;
  base.add(o);
  return o;
}
function part(base){
  const parts=[];
  function add(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
    surface(g,col);parts.push(g);
  }
  function wire(col,r,points,n=16,sides=8){
    const line=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    add(new T.TubeGeometry(line,n,r,sides,false),col);
  }
  const ring=(col,r,w,x,y,z,ry=0)=>add(new T.TorusGeometry(r,w,7,42),col,x,y,z,0,ry);
  const rod=(col,a,b,d,x,y,z,rx=0)=>add(new T.CylinderGeometry(a,b,d,16),col,x,y,z,rx);
  const knob=(col,a,b,c,x,y,z)=>add(new T.SphereGeometry(1,13,7).scale(a,b,c),col,x,y,z);
  function finish(props={},pick=true){
    const geom=mergeGeometries(parts);
    parts.forEach(g=>g.dispose());
    return mount(base,geom,shader(props),pick);
  }
  return {add,ring,rod,wire,knob,finish};
}
function grid(n,m,shape){
  const g=new T.PlaneGeometry(1,1,n,m);
  const p=g.attributes.position;
  for(let j=0,i=0;j<=m;j++)for(let k=0;k<=n;k++)p.setXYZ(i++,...shape(k/n,j/m));
  g.computeVertexNormals();return g;
}
function shade(base,w,h,x,y,z,strength=.64){
  const g=new T.PlaneGeometry(w,h);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{fade:{value:strength}},
    vertexShader:'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float fade;varying vec2 u;void main(){float a=1.-smoothstep(.25,1.,length(u*2.-1.));gl_FragColor=vec4(.006,.002,.001,a*fade);}'
  });
  const o=mount(base,g,mat,false);o.position.set(x,y,z);o.renderOrder=2;
  return o;
}
function weave(g,w,h){
  g.fillStyle='#dddbd1';g.fillRect(0,0,w,h);
  for(let j=0;j<h;j+=3){
    g.fillStyle=j%2?'#897b6d5a':'#6f625654';g.fillRect(0,j,w,.9);
    g.fillStyle='#f7f2e7a6';g.fillRect(0,j+1,w,.91);
  }
  for(let x=0;x<w;x+=4){
    g.fillStyle=x%8?'#5a503b5e':'#5c574752';g.fillRect(x,0,1,h);
    g.fillStyle='#fffff9';
    for(let y=x%8*.5;y<h;y+=6)g.fillRect(x+1,y,1.5,2.25);
  }
  for(let i=0;i<8900;i++){
    g.fillStyle=i%3?'#453f3140':'#fffbee88';
    g.fillRect(pseudo(i)*w,pseudo(i+352)*h,.9,pseudo(i+82)*4.6);
  }
}
let cloth;
function threadMap(){return cloth??=mapOf(256,256,weave,true)}


// A seasoned steel skillet, cold, stored upright. A small brass post carries
// the eye of the handle, while the back of the heel bears on the cassette box.
function seasoning(g,w,h){
  g.translate(w/2,h/2);
  const base=g.createRadialGradient(-58,-67,20,0,0,256);
  for(const [at,col] of [[0,'#62584c'],[.26,'#393634'],[.53,'#403630'],[.70,'#382e27'],[.79,'#251f1a'],[.89,'#594633'],[1,'#aba08e']])base.addColorStop(at,col);
  g.fillStyle=base;g.fillRect(-256,-256,512,512);
  for(let i=0;i<340;i++){
    const x=490*(pseudo(i)-.5),y=490*(pseudo(i+90)-.5),r=4+42*pseudo(i+41);
    const br=g.createRadialGradient(x,y,0,x,y,r);
    br.addColorStop(0,['#b48c6640','#7b756633','#21151559'][i%3]);br.addColorStop(1,'#291c1000');
    g.fillStyle=br;g.fillRect(x-r,y-r,2*r,2*r);
  }
  for(let i=0;i<8900;i++){
    const r=260*sqrt(pseudo(i+26)),a=tau*pseudo(i),k=pseudo(i+117);
    g.strokeStyle=i%13===0?'#efcf945c':i%2?'#2a211b66':'#efede530';
    g.lineWidth=.23+k;g.beginPath();g.arc(0,0,r,a,a+.004+.39*k**15);g.stroke();
  }
  for(let i=0;i<420;i++){
    const r=190*sqrt(pseudo(i+5)),t=tau*pseudo(i+31),d=.8+4*pseudo(i+58)**7;
    const x=r*cos(t),y=r*sin(t);
    g.fillStyle='#251c1956';g.beginPath();g.arc(x,y,d,0,tau);g.fill();
    g.fillStyle='#f4ddb9a0';g.fillRect(x-.48*d,y-.63*d,d*.73,d*.37);
  }
}
export function skillet(base){
  // Local axes have their origin at the hook. All dimensions are in tower units.
  const iron='#574538',rim='#cfb997',brass='#c39154',rivet='#aaa39a';
  const ring=part(base),drop=.552;
  ring.rod('#493927',.021,.029,.086,0,.003,-.046,pi/2);
  ring.rod(brass,.018,.018,.036,0,.004,.002,pi/2);
  ring.knob(brass,.022,.022,.009,0,.004,.022);
  ring.wire(iron,.0025,[[-.011,.004,.031],[.011,.004,.031]],4);
  ring.finish({roughness:.47,metalness:.46},false);
  shade(base,.461,.496,.024,-drop-.026,-.047,.83);
  shade(base,.132,.53,.011,-.161,-.041,.66);
  const dish=new T.Group();base.add(dish);
  dish.position.set(0,-drop,-.0116);dish.rotation.y=.108;dish.rotation.x=-.043;
  const profile=[[.001,-.042],[.163,-.042],[.189,-.039],[.206,-.029],[.216,-.014],[.242,.051],[.249,.057],[.247,.064],[.24,.065],[.232,.049],[.209,-.008],[.195,-.02],[.176,-.026],[.001,-.026]];
  const geo=new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),88).rotateX(pi/2);
  const pos=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const lip=.017*exp(-((y/.041)**2))*smooth((z+.009)/.058);
    x+=lip*Math.sign(x);pos.setX(i,x);
    uv.setXY(i,x/.537+.5,y/.537+.5);
  }
  geo.computeVertexNormals();
  surface(geo,(u,v,x,y,z)=>{
    const a=Math.atan2(y,x),r=Math.hypot(x,y);
    const light=.92+.48*pow(abs(sin(a+.31)),3)+.21*cos(a*6.+.7);
    const wall=smooth((r-.184)*17),metal=smooth((z-.046)/.011);
    const strip=exp(-(((x*.39+y-.043)/.051)**2));
    return new C('#efe7de').multiplyScalar(.88+light*(wall*.79+metal*.84)+strip*.21);
  });
  const steel=mapOf(512,512,seasoning),enamel=shader({map:steel,roughness:.51,metalness:.27,bumpMap:steel,bumpScale:.0025});
  mount(dish,geo,enamel);
  const body=part(dish);
  body.ring(rim,.244,.0038,0,0,.062);
  body.ring(iron,.197,.0018,0,0,-.014);
  body.ring('#9c856d',.178,.0015,0,0,-.022);
  body.rod('#736151',.027,.039,.094,0,.257,.026);
  body.rod('#342722',.029,.026,.183,0,.393,.024);
  for(let i=0;i<13;i++)body.rod(i%2?iron:'#49342a',.029,.029,.006,0,.316+i*.013,.024);
  body.rod(brass,.031,.033,.009,0,.31,.024);
  body.rod(brass,.031,.031,.007,0,.484,.024);
  body.wire('#837566',.009,[[-.016,.483,.024],[-.026,.54,.033],[-.02,drop+.014,.032],[0,drop+.023,.032],[.022,drop+.012,.032],[.024,.531,.033],[.015,.483,.024]],28);
  for(const x of [-.028,.028])body.knob(rivet,.012,.013,.008,x,.212,.022);
  body.finish({roughness:.46,metalness:.37});
  const wet=part(dish);
  for(let i=0;i<118;i++){
    const r=.186*sqrt(pseudo(i+51)),t=tau*pseudo(i*4+131);
    const d=.0008+.0036*pseudo(i+12)**3;
    wet.add(new T.IcosahedronGeometry(1,0).scale(d,.0018+d,d*.58),'#d7e1dc',r*cos(t),r*sin(t),-.020);
  }
  const beads=wet.finish({transparent:true,depthWrite:false,roughness:.22,metalness:.21},false);
  return (t,f)=>{
    beads.visible=f>.02;beads.material.opacity=f*.72;
    enamel.roughness=.51-f*.17;
    enamel.emissive.setRGB(f*.009,f*.016,f*.014);
  };
}

// A washed cotton jersey folded under the radio. The seam over the cabinet lip
// is fixed. The rest is a continuous developable fold with a free, skewed hem.
// The grip and the two arterial beats are independent morph targets. Both
// their normals and their positions change, including the edge stitching.
function drape(base){
  const sewn=[],restColor=new C('#d6c9ac');
  function clothPatch(nx,ny,fn,dye){
    const pieces=[[0,0],[1,0],[0,1]].map(([pull,beat])=>grid(nx,ny,(s,t)=>fn(s,t,pull,beat)));
    const g=pieces[0];
    surface(g,(u,v,x,y,z)=>{
      const valley=smooth((z-.019)/.077);
      const crease=.85+.16*valley+.03*sin(x*220+y*39)+.023*sin(y*202+8*x);
      return dye(u,1-v).multiplyScalar(crease);
    });
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*nx/61,uv.getY(i)*ny/43);
    sewn.push(pieces);
  }
  function fold(u,v,grip,beat){
    // The back yoke disappears under the radio. Over the rounded edge the
    // knit changes direction, then hangs down the face of the monitor.
    const w=u*2-1,e=abs(w),lip=Math.min(1,v/.112),hang=smooth((v-.071)*1.21);
    const x0=.207*w-.024+.012*sin(2.7*w+v*2.4)*hang;
    const tilt=.008*w-.017*w*w;
    const low=Math.max(0,(v-.112)/.888);
    const shoulder=.032*pow(e,2.4)*smooth(v/.27);
    const sag=.028*sin(w*3.2-.72)*low+.018*sin(w*6.3+1.05)*pow(low,2.2);
    const pinch=grip*exp(-(((w-.27+.19*v)/.38)**2+((v-.70)/.28)**2))*hang;
    const chest=beat*exp(-(((w-.11)/.5)**2+((v-.49)/.31)**2))*hang;
    const grain=w*10.8+v*1.31+.36*sin(w*3.2+5*v);
    const pleat=.016*sin(grain)+.0094*sin(grain*1.7-v*4)+.004*cos(26*w+4*v);
    const tuck=.005*cos(24*v+6*w+1.3*sin(2*w))*smooth((e-.36)*1.5);
    const hem=smooth((v-.951)/.048);
    const edge=.016*sin(w*7.7+v*.51)*low;
    const x=x0+(.032*w*hang+.009*w*sin(6*v)*hang)+.037*low*low-.071*pinch+.008*chest;
    const y=.008-.052*(1-cos(lip*pi*.5))-.642*low+tilt-shoulder+sag+edge
      +.006*sin(12*w+v*11)*low+.052*pinch+.023*chest+.003*hem;
    const z=-.137*(1-lip)**2+.067*sin(lip*pi*.5)+.083*lip+.014*low+.007*hem
      +(pleat+tuck)*lip*(.57+.45*low)+.119*pinch+.047*chest;
    return [x,y,z];
  }
  const body=(u,v)=>{
    const shade=.91+.08*v+.084*cos(21*u+v*1.6)+.048*sin(29*u-4*v)-.24*(1-smooth((v-.06)/.18));
    return restColor.clone().multiplyScalar(shade);
  };
  const cuff=()=>new C('#a85c43');
  // Each tubular sleeve is sewn to a side seam of the yoke. It hangs off
  // the side of the glass with a curved open cuff and a darker inner return.
  function sleeve(side){
    return (u,v,g,b)=>{
      const base=fold(side>0?1:0,.105+.275*u,g,b);
      const swing=v*(1.11-.56*u);
      const sag=.045*sin(v*1.71)*(.21+.79*u);
      const diag=sin(5.6*u+3.14*v);
      const x=base[0]+side*(.167*swing+.035*sin(pi*v)*(.4+u)+.014*v*diag)
          -.022*g*v+.008*v*b;
      const y=base[1]-(.149-.122*u)*v-sag+.007*v*diag+.011*g*v;
      const z=base[2]+.019*sin(pi*u)*v+.022*sin(v*pi*.81)+v*(.018*diag-.01*cos(16*u-v))-.018*u*v;
      return [x,y,z];
    };
  }
  function stripe(fn,v0,v1,ink,offset=.002){
    clothPatch(64,3,(u,v,g,b)=>{
      const p=fn(u,v0+(v1-v0)*v,g,b);p[2]+=offset;return p;
    },()=>new C(ink));
  }
  clothPatch(90,70,fold,body);
  for(const side of [-1,1]){
    const arm=sleeve(side);
    clothPatch(40,32,arm,(u,v)=>body(u,v).multiplyScalar(.99-.45*pow(u,5)));
    stripe(arm,.765,.84,'#794232');stripe(arm,.865,.921,'#b56848');
    stripe(arm,.966,1,'#8f503d');
    clothPatch(33,5,(u,v,g,b)=>{
      const p=arm(u,1,g,b);p[1]-=v*sin(u*pi)*.012;p[2]-=.001+v*.022;return p;
    },(u,v)=>new C('#645145').multiplyScalar(.29+.51*v));
    // Wrapped shoulder seam.
    stripe(arm,.012,.034,'#bdad8c');
  }
  stripe(fold,.982,1,'#baa984');stripe(fold,.965,.972,'#decdaa');
  stripe(fold,.979,.983,'#8a8368');
  // Dark neck opening with a doubled, ribbed ringer collar.
  function collar(u,v,g,b){
    const a=u*tau;
    const s=.482+(.214+.059*v)*cos(a);
    const drop=.213+(.059+.028*v)*sin(a)-.013*cos(a);
    const p=fold(s,drop,g,b);
    p[2]+=.013+.008*sin(pi*v);return p;
  }
  clothPatch(68,16,(u,v,g,b)=>{
    const a=u*tau;
    const p=fold(.482+.219*cos(a)*v,.213+(.062*sin(a)-.013*cos(a))*v,g,b);
    p[2]+=.007;return p;
  },(u,v)=>new C('#483128').multiplyScalar(.34+.50*v));
  clothPatch(88,9,collar,(u,v)=>cuff().multiplyScalar(.68+.15*v+.12*sin(258*u)));
  stripe(collar,.09,.17,'#602c21');stripe(collar,.85,.93,'#e49e73');
  // A breast pocket, with one rolled lip and a shadowed inside seam.
  const pocket=(u,v,g,b)=>{
    const p=fold(.61+.253*u,.372+v*(.153+.026*(1-abs(2*u-1))),g,b);
    p[2]+=.003+.012*sin(u*pi)*(1-v);return p;
  };
  clothPatch(23,18,pocket,(u,v)=>body(u,v).multiplyScalar(.88));
  stripe(pocket,.01,.052,'#9d9176');
  stripe(pocket,.073,.104,'#d1c2a3');
  const geometries=[0,1,2].map(i=>{
    const g=mergeGeometries(sewn.map(set=>set[i]));sewn.forEach(a=>a[i].dispose());return g;
  });
  const [geo,gripped,pulsed]=geometries;
  for(const name of ['position','normal']){
    geo.morphAttributes[name]=[gripped.attributes[name],pulsed.attributes[name]];
  }
  geo.computeBoundingSphere();
  const fabric=threadMap();
  const mat=shader({map:fabric,bumpMap:fabric,bumpScale:.00064,roughness:.98});
  const shirt=mount(base,geo,mat);
  const shade=new T.MeshBasicMaterial({color:0x0d0806,side:T.DoubleSide,depthWrite:false,transparent:true,opacity:.225});
  const back=mount(base,geo,shade,false);
  back.position.set(.008,-.012,-.048);back.renderOrder=2;
  const far=mount(base,geo,shade.clone(),false);
  far.material.opacity=.129;far.position.set(.015,-.024,-.049);far.renderOrder=2;
  return (t,f,pulse,reduced)=>{
    const tug=reduced?0:sin(pi*f)*.49+f*.69;
    for(const o of [shirt,back,far]){
      o.morphTargetInfluences[0]=tug;
      o.morphTargetInfluences[1]=reduced?0:f*pulse;
    }
    mat.emissive.setRGB(.061*f*pulse,.008*f*pulse,.0019*f*pulse);
  };
}
export function cotton(base){return drape(base)}


// Closed gamp. The ferrule is on the seam between the speaker foot and a set
// below. Rib tips surround the stick, and the leather keeper closes over them.
export function canopy(base){
  const brass='#bb945a',oxidised='#574332',iron='#6e6550';
  const shadow=shade(base,.299,1.137,-.105,.535,-.017,.88);shadow.rotation.z=.292;
  shade(base,.223,.079,.027,.014,.006,.97);
  const shaft=new T.Group();base.add(shaft);
  shaft.rotation.set(.165,0,.298);
  const stem=part(shaft);
  stem.rod('#302922',.011,.011,1.06,0,.535,0);
  stem.rod(iron,.024,.009,.128,0,.068,0);
  stem.rod(brass,.026,.025,.021,0,.133,0);
  stem.rod('#312720',.016,.018,.107,0,.96,0);
  for(const j of [.907,.915,.935,1.007])stem.rod(brass,.019,.02,.006,0,j,0);
  stem.wire('#78472a',.025,[[0,1.01,0],[0,1.086,0],[-.036,1.139,.003],[-.113,1.147,.009],[-.164,1.096,.009],[-.154,1.04,.007]],30,12);
  stem.wire('#b67c49',.0048,[[.009,1.025,.022],[.009,1.092,.022],[-.029,1.144,.024],[-.121,1.155,.028],[-.17,1.091,.028],[-.16,1.047,.028]],23);
  stem.knob(brass,.026,.009,.026,-.154,1.041,.007);
  stem.finish({roughness:.54,metalness:.22});
  const pleats=part(shaft);
  const folds=10;
  const profile=(u,v)=>{
    const angle=u*tau,turn=angle+.81*v-.38*sin(2.14*v);
    const ripple=(1-cos(angle*folds))*.5;
    const bind=exp(-(((v-.639)/.079)**2));
    const width=.021+.082*pow(v,.86)+.011*sin(pi*v)-.036*bind;
    const r=width*(1-.42*ripple+.087*sin(angle*3.+1.24)+.041*cos(7*angle+v*6));
    const x=r*cos(turn),z=r*sin(turn);
    const y=.116+(.747-.054*ripple+.016*sin(angle*3.))*v+.009*sin(16*angle+v)*v*v;
    return [x,y,z];
  };
  const g=grid(120,34,profile);
  const tones=['#51554a','#555948','#4b5547','#66654e','#4c5242'];
  surface(g,(u,v)=>{
    const c=new C(tones[Math.floor(u*folds)%5]);
    const a=cos(folds*u*tau);
    return c.multiplyScalar((.97+.51*a)*(1-.23*v));
  });
  const core=mount(shaft,g,shader({map:threadMap(),roughness:.88}));
  for(let i=0;i<folds;i++){
    const start=i/folds,pts=Array.from({length:9},(_,k)=>profile(start,k/8));
    const [x,y,z]=pts[8];
    pleats.wire(i%2?'#87816a':'#6f6c52',.0022,pts,11,5);
    pleats.rod(i%2?brass:iron,.0055,.004,.035,x,y+.008,z);
    pleats.knob(brass,.006,.008,.006,x,y+.025,z);
    pleats.wire('#a4916f',.0022,Array.from({length:7},(_,k)=>profile(start+k/60,.987)),8);
  }
  pleats.rod('#433b2c',.052,.051,.059,0,.574,0);
  for(const v of [.548,.599])pleats.rod('#837152',.053,.053,.0035,0,v,0);
  pleats.knob(brass,.013,.013,.006,.015,.5715,.052);
  pleats.finish({roughness:.76});
  return (t,f)=>{
    core.material.emissive.setRGB(.014*f,.022*f,.006*f);
  };
}

// A short swarm crosses the glass. At their actual size we need only a
// thorax, abdomen and a thin translucent pair of wings on each instance.
export function bee(wing){
  const parts=[];
  function bulb(col,x,y,z,a,b,c,r){
    const g=new T.SphereGeometry(1,9,5).scale(a,b,c).rotateZ(r).translate(x,y,z);
    surface(g,col);parts.push(g);
  }
  if(wing){
    bulb('#c9cdb7',-.226,.211,-.105,.376,.122,.029,-.428);
    bulb('#dbcaa7',-.147,.223,.098,.341,.102,.022,-.956);
  }else{
    bulb('#3a2617',-.181,-.015,0,.354,.162,.171,.08);
    bulb('#856438',.105,.019,0,.174,.201,.183,-.1);
    bulb('#1b1a17',.324,.014,0,.146,.155,.14,0);
    for(let i=0;i<3;i++)bulb('#916933',-.365+i*.112,-.019,0,.039,.142+.026*Math.sign(i),.16,.11);
  }
  const geo=mergeGeometries(parts);parts.forEach(g=>g.dispose());return geo;
}
