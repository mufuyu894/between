// BETWEEN 07.6 • tabletop objects. Local design units are centimetres.
// Bake the static parts together per finish, keeping the CD hinge independent.
export function collectible(T,kind){
  const pi=Math.PI, tau=pi*2, V=T.Vector3;
  let seed=57329;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const root=new T.Group(), body=new T.Group();
  root.add(body);
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  const mat=(color,roughness=.56,metalness=.15,opts)=>new T.MeshStandardMaterial({color,roughness,metalness,...opts});
  const gold=mat(0xeaba68,.36,.56),brass=mat(0xa97439,.44,.45),
        silver=mat(0xc7bdac,.35,.47),ink=mat(0x211d1c,.58,.14),
        bakelite=mat(0x463a33,.4,.2),linen=mat(0xffdda1,.81,.03);
  function paint(w,h,draw,age=1){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');
    g.textAlign='center';draw(g,w,h);
    for(let i=0;i<w*h*.036*age;i++){
      g.fillStyle=i%2?'#180c0730':'#ffebc635';
      g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd());
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
  }
  function lettering(g,msg,x,y,size,color,family='Georgia'){
    g.font='bold '+size+'px '+family;g.fillStyle=color;g.fillText(msg,x,y);
  }
  function part(p,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const mesh=new T.Mesh(geo,m);
    mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);p.add(mesh);return mesh;
  }
  function box(p,m,x,y,z,w,h,d){
    return part(p,new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  function ring(p,m,x,y,z,r,t,rx=0,ry=0,n=44){
    return part(p,new T.TorusGeometry(r,t,8,n),m,x,y,z,rx,ry);
  }
  function disc(p,m,x,y,z,r,d,rBack=r,n=44){
    return part(p,new T.CylinderGeometry(r,rBack,d,n),m,x,y,z,pi/2);
  }
  function tube(p,m,r,points,n=24){
    const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)));
    return part(p,new T.TubeGeometry(path,n,r,7,false),m);
  }
  function press(p,m,outline,d,bevel,hole){
    const s=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
    s.closePath();
    if(hole){
      const bore=new T.Path();bore.absarc(...hole,0,tau,false);s.holes.push(bore);
    }
    return part(p,new T.ExtrudeGeometry(s,{depth:d,curveSegments:18,bevelSegments:3,
      bevelSize:bevel,bevelThickness:bevel}),m,0,0,-d/2);
  }
  function print(p,map,w,h,x,y,z,back=false){
    return part(p,new T.PlaneGeometry(w,h),mat(0xffffff,.62,.08,{map}),x,y,z,0,back?pi:0);
  }
  function batch(parent,name){
    const buckets=new Map();
    parent.updateWorldMatrix(true,true);
    const inv=parent.matrixWorld.clone().invert();
    parent.traverse(o=>{
      if(!o.isMesh)return;
      const geo=o.geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
      if(!buckets.has(o.material))buckets.set(o.material,[]);
      buckets.get(o.material).push(geo);
    });
    parent.clear();
    for(const [m,parts] of buckets){
      const count=parts.reduce((a,g)=>a+g.attributes.position.count,0);
      const geometry=new T.BufferGeometry();
      for(const attr of ['position','normal','uv']){
        const size=attr==='uv'?2:3;
        const array=new Float32Array(count*size);let s=0;
        for(const g of parts){array.set(g.attributes[attr].array,s);s+=g.attributes[attr].array.length;}
        geometry.setAttribute(attr,new T.BufferAttribute(array,size));
      }
      const indices=[];let offset=0;
      for(const g of parts){
        const n=g.attributes.position.count;
        for(let i=0;i<(g.index?.count??n);i++)indices.push(offset+(g.index?g.index.array[i]:i));
        offset+=n;
        g.dispose();
      }
      geometry.setIndex(indices);
      const mesh=part(parent,geometry,m);mesh.name=name;
      if(m.transparent)mesh.renderOrder=28;
    }
  }
  function headphones(){
    const chestnut=mat(0x954d2a,.45,.18);
    const leatherGrain=paint(256,256,g=>{
      g.fillStyle='#714533';g.fillRect(0,0,256,256);
      for(let i=0;i<5500;i++){
        g.fillStyle=i%2?'#dba47825':'#170c0c2c';g.fillRect(rnd()*256,rnd()*256,rnd()*4,1+rnd()*2);
      }
    });
    const leather=mat(0xffffff,.67,.06,{map:leatherGrain,bumpMap:leatherGrain,bumpScale:.011});
    // Wrapped crown, padded underside and exposed chromed spring-steel rails.
    const arch=(material,radius,t,z,start,end)=>{
      const arc=new T.TorusGeometry(radius,t,10,56,end-start);
      arc.rotateZ(start);return part(body,arc,material,0,0,z);
    };
    for(const sign of [-1,1]){
      arch(silver,9.1,.135,sign*.81,-.11,pi+.11);
      arch(chestnut,9.17,.23,sign*1.29,.36,pi-.36);
      for(let i=0;i<39;i++){
        const a=.4+i*.061;
        const thread=box(body,linen,9.15*Math.cos(a),9.15*Math.sin(a),1.518*sign,.31,.058,.018);
        thread.rotation.z=a+pi/2;
      }
    }
    arch(leather,9.13,.74,0,.345,pi-.345).scale.z=2;
    arch(bakelite,8.58,.48,0,.47,pi-.47).scale.z=2.56;
    for(const s of [-1,1]){
      const clasp=group(body,s*8.56,3.11,0);clasp.rotation.z=s*.32;
      box(clasp,ink,0,0,0,1.36,1.18,3.16);
      box(clasp,gold,0,-.38,0,1.4,.14,3.2);
      for(const f of [-1,1]){
        disc(clasp,silver,0,.12,1.61*f,.18,.08);
        box(clasp,ink,0,.12,1.658*f,.24,.033,.02).rotation.z=.52;
      }
      // Long pivoting yoke joining both trunnions on the ear shell.
      const pivot=group(body,s*9.08,-.96,0);
      box(pivot,bakelite,0,0,0,1.03,1.56,2.46);
      for(const f of [-1,1]){
        disc(pivot,brass,0,0,f*1.26,.36,.11);
        disc(pivot,gold,0,0,f*1.34,.24,.06);
        tube(body,silver,.185,[[s*9.1,-1.34,f*.7],[s*9.1,-1.95,f*2.6],[s*8.76,-3.3,f*4.42],[s*8.49,-6.23,f*4.28]]);
        disc(body,silver,s*8.5,-6.23,f*4.29,.48,.39);
        disc(body,ink,s*8.5,-6.23,f*4.51,.25,.075);
        box(body,gold,s*8.5,-6.23,f*4.56,.32,.065,.03).rotation.z=.74;
      }
      const cup=group(body,s*8.34,-6.23,0);
      cup.rotation.set(0,s*1.335,-s*.14,'ZXY');
      cup.scale.y=1.12;
      disc(cup,ink,0,0,0,4.18,.94);
      disc(cup,chestnut,0,0,1.01,3.63,1.28,4.15);
      ring(cup,gold,0,0,.56,4.102,.094);
      ring(cup,bakelite,0,0,1.56,3.53,.191);
      disc(cup,brass,0,0,1.82,2.93,.46,3.55);
      ring(cup,silver,0,0,2.08,2.92,.088);
      disc(cup,ink,0,0,2.07,2.84,.12);
      const badge=paint(512,512,g=>{
        g.fillStyle='#392924';g.fillRect(0,0,512,512);
        for(let y=0;y<512;y+=16)for(let x=0;x<512;x+=16){
          if(y>192&&y<321)continue;
          g.beginPath();g.arc(x+y%32/2,y,5,0,tau);g.fillStyle='#100e0b';g.fill();
        }
        g.fillStyle='#cf9555';g.fillRect(52,192,408,3);g.fillRect(52,318,408,3);
        lettering(g,'S T E R E O',256,273,50,'#f3d597');
        lettering(g,'MD • 70',256,307,26,'#d4a974','monospace');
      });
      part(cup,new T.CircleGeometry(2.77,48),mat(0xffffff,.5,.12,{map:badge}),0,0,2.142);
      // Pleats pressed into the pad conform around the outer seam.
      disc(cup,ink,0,0,-.6,3.89,.4);
      const cushion=new T.TorusGeometry(3.04,1.17,18,100);
      const v=cushion.attributes.position;
      for(let i=0;i<v.count;i++){
        const a=Math.atan2(v.getY(i),v.getX(i)),fold=.032*Math.cos(a*32+.72*Math.sin(a*11)+v.getZ(i));
        v.setXYZ(i,v.getX(i)*(1+fold*.26),v.getY(i)*(1+fold*.26),v.getZ(i)*(1.16+fold));
      }
      cushion.computeVertexNormals();part(cup,cushion,leather,0,0,-1.69);
      ring(cup,chestnut,0,0,-1.62,4.19,.084);
      const mark=paint(128,128,g=>{
        g.fillStyle='#1f1712';g.fillRect(0,0,128,128);
        lettering(g,s>0?'R':'L',64,99,96,'#d8aa77','monospace');
      });
      part(cup,new T.CircleGeometry(1.46,32),mat(0xffffff,.9,0,{map:mark}),0,0,-.82,0,pi);
    }
    // Strain relief, free-hanging coil and gold TRS plug.
    tube(body,ink,.19,[[-8.3,-10.3,.72],[-8.5,-12.2,.69],[-7.4,-14.2,.53],[-5.7,-14.6,.61]]);
    const coil=[];
    for(let i=0;i<=176;i++){
      const a=i*tau/11, t=i/176;
      coil.push([-5.7+10*t,-14.6-.7*Math.sin(pi*t)+.77*Math.sin(a),-.16+.77*Math.cos(a)]);
    }
    tube(body,ink,.17,coil,240);
    tube(body,ink,.18,[[4.3,-14.6,.61],[5.65,-14.22,.53],[7,-13.33,.51],[8.2,-12.92,.67]]);
    const plug=group(body,8.1,-12.9,.7);plug.rotation.y=pi/2;plug.rotation.x=.06;
    disc(plug,bakelite,0,0,.62,.46,1.91,.34);
    for(let i=0;i<5;i++)ring(plug,ink,0,0,i*.29,.41,.079,0,0,18);
    disc(plug,silver,0,0,1.67,.47,.35);
    disc(plug,gold,0,0,2.93,.234,2.22);
    for(const z of [2.83,3.59])disc(plug,ink,0,0,z,.247,.124);
    disc(plug,gold,0,0,4.1,.138,.23,.27);
  }

  function key(){
    const oxblood=mat(0x85322a,.34,.13);
    // A double split ring links the bow to a real bore through the fob.
    const hoop=group(body,0,4.3,0);
    hoop.rotation.y=.93;
    for(const z of [-.085,.085])ring(hoop,gold,0,0,z,1.1,.085);
    const tag=group(body,0,3.57,-.24);
    tag.rotation.z=.24;
    const outline=[[-.39,.45],[.39,.45],[2.06,-1.62],[2.22,-2],[2.22,-6.18],[2.05,-6.51],[.31,-8.46],[-.31,-8.46],[-2.05,-6.51],[-2.22,-6.18],[-2.22,-2],[-2.06,-1.62]];
    press(tag,brass,outline,.4,.074,[0,0,.36]);
    const inset=outline.map(([x,y])=>[x*.948,(y+4)*.974-4]);
    press(tag,oxblood,inset,.57,.044,[0,0,.35]);
    for(const f of [-1,1]){
      ring(tag,gold,0,0,f*.332,.335,.073);
      const plaque=paint(512,680,g=>{
        g.fillStyle='#772725';g.fillRect(0,0,512,680);
        const c='#ffe0a1';
        g.strokeStyle=c;g.lineWidth=4;
        g.strokeRect(14,14,484,652);
        const line=(a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();};
        for(const row of [158,510]){
          line(55,row,223,row);line(289,row,457,row);
          g.save();g.translate(256,row);g.rotate(.785);g.strokeRect(-11,-11,22,22);g.restore();
        }
        if(f>0){
          lettering(g,'H O T E L',256,114,56,c);
          lettering(g,'404',256,410,225,c);
          lettering(g,'G U E S T R O O M',256,610,37,c);
        }else{
          lettering(g,'R U L E S',256,117,58,c);
          for(const [i,str] of ['Watch the','corridor.','Check the','lights.'].entries())lettering(g,str,256,249+70*i,62,c);
          lettering(g,'C A M   0 5',256,612,44,c);
        }
      },1.7);
      print(tag,plaque,3.68,4.89,0,-4.08,f*.332,f<0);
      disc(tag,gold,0,-7.17,f*.34,.105,.05);
    }
    const shaft=group(body,-.36,3.4,.48);shaft.rotation.z=-.345;
    ring(shaft,brass,0,0,0,.88,.202);
    ring(shaft,gold,0,0,.15,.88,.061);
    ring(shaft,gold,0,0,-.15,.88,.061);
    for(const x of [-.69,.69])ring(shaft,brass,x,-.65,0,.34,.109);
    part(shaft,new T.CylinderGeometry(.247,.195,6.89,24),brass,0,-4.29,0);
    for(const [y,r,d] of [[-1.04,.38,.14],[-1.26,.34,.12],[-1.62,.423,.48],[-2,.32,.09],[-2.2,.32,.11],[-5.72,.31,.11],[-5.91,.29,.15],[-7.58,.245,.123]]){
      part(shaft,new T.CylinderGeometry(r,r,d,24),gold,0,y,0);
    }
    ring(shaft,brass,0,-1.62,0,.401,.085,pi/2);
    press(shaft,gold,[[0,-6.14],[-1.18,-6.14],[-1.18,-6.43],[-.78,-6.43],[-.78,-6.71],[-1.04,-6.71],[-1.04,-6.92],[-.63,-6.92],[-.63,-7.18],[-1.19,-7.18],[-1.19,-7.43],[0,-7.43]],.19,.049);
  }
  function cd(){
    const acrylic=mat(0xdce7eb,.16,.26,{transparent:true,opacity:.105,depthWrite:false,side:T.DoubleSide});
    const clear=mat(0xd4d7d8,.22,.47,{transparent:true,opacity:.64,depthWrite:false});
    box(body,ink,0,0,-.29,14.15,12.34,.29);
    const tray=group(body,.64,0,0);
    disc(tray,bakelite,0,0,-.14,6.11,.091);
    ring(tray,ink,0,0,-.045,6.11,.064);
    for(let i=0;i<77;i++)box(body,bakelite,-6.43,-6+i*.157,-.064,1.17,.046,.19);
    box(body,ink,-6.43,0,-.12,1.25,12.24,.24);
    for(const sign of [-1,1]){
      box(body,clear,0,sign*6.17,-.08,14.2,.09,.78);
      box(body,clear,sign*7.041,0,-.08,.14,12.34,.72);
      box(body,silver,0,sign*6.16,-.43,14.2,.06,.041);
      box(body,clear,-6.41,sign*5.92,.095,1.19,.19,.33);
    }
    // Hand-lettered lacquer. Thin, muted diffracted bands in the metal.
    const map=paint(768,768,(g,w,h)=>{
      const beam=g.createConicGradient(-.21,384,384);
      for(let i=0;i<4;i++){
        const colors=['#b1b4ae','#eff2e7','#8a949b','#bbbeb4','#d7d0c2','#f6f5c4','#fed3bf','#cda6c9','#a7c3d6','#b7dbce','#c8cac3','#858d93'];
        colors.forEach((c,j)=>beam.addColorStop((i+j/colors.length)/4,c));
      }
      beam.addColorStop(1,'#b1b4ae');g.fillStyle=beam;g.fillRect(0,0,w,h);
      for(let i=0;i<295;i++){
        const r=86+i;
        g.lineWidth=.65;g.strokeStyle=i%3?'#191e3920':'#ffffef4c';
        g.beginPath();g.arc(384,384,r,0,tau);g.stroke();
      }
      g.lineWidth=3.2;g.strokeStyle='#666269';
      for(const r of [94,117,350,367]){g.beginPath();g.arc(384,384,r,0,tau);g.stroke();}
      lettering(g,'CD-R',180,371,40,'#393b44','Arial');
      lettering(g,'700 MB',180,400,19,'#393b44','monospace');
      lettering(g,'80 min',598,389,32,'#393b44','Arial');
      const script={T:'M0 1L45 0M23 0L20 76',H:'M5 0L1 75M45 3L41 74M4 37L41 34',E:'M44 0L6 3L2 74L44 72M5 37L33 36',W:'M0 0L10 76L30 23L43 77L59 0',A:'M0 75L26 0L46 76M9 52L37 50',L:'M7 0L3 75L47 73',F:'M44 0L3 1L0 76M4 36L32 34',I:'M19 2L16 74',N:'M0 78L4 0L39 76L45 0',C:'M44 9Q2 -22 3 44Q4 94 43 65',U:'M4 0Q-10 97 28 72Q48 66 45 0'};
      const title=(msg,x,y,k)=>{
        g.save();g.translate(x,y);g.transform(k,-.087*k,-.18*k,k,0,0);
        g.lineCap=g.lineJoin='round';g.strokeStyle='#21212be8';g.lineWidth=8;
        for(const ch of msg){
          g.translate(ch===' '?24:ch==='I'?45:60,rnd()*7-3.5);
          if(ch!==' ')g.stroke(new Path2D(script[ch]));
        }
        g.restore();
      };
      title('THE WALL',94,171,1.09);title('FINAL CUT',126,583,.89);
      g.beginPath();g.moveTo(193,673);g.lineTo(586,623);g.strokeStyle='#292738';g.lineWidth=5;g.stroke();
    },.43);
    const foil=mat(0xffffff,.29,.38,{map,side:T.DoubleSide});
    // The grooves diffract the view-dependent highlight perpendicular to each
    // track. Mask the effect out of the permanent marker and silk-screen ink.
    foil.customProgramCacheKey=()=> 'between-cdr-lacquer-1';
    foil.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 vGrooveView;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vec3 specEye = normalize(-mvPosition.xyz) + vec3(-0.58,0.29,0.7);
        vGrooveView=vec2(dot(specEye,normalize(modelViewMatrix[0].xyz)),
                         dot(specEye,normalize(modelViewMatrix[1].xyz)));`);
      shader.fragmentShader='varying vec2 vGrooveView;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 radial = normalize(vMapUv-0.5);
        float incidence = dot(vec2(radial.y,-radial.x),vGrooveView);
        vec3 tint = 0.47+0.53*cos(incidence*23.0+vec3(0.,2.0944,4.1888));
        float glare = exp(-incidence*incidence*27.0);
        float mask = smoothstep(0.054,0.25,dot(diffuseColor.rgb,vec3(0.33333)));
        diffuseColor.rgb += mask*glare*(tint*0.66+0.11);`);
    };
    // RingGeometry uses planar UVs, preserving the uninterrupted hand lettering.
    part(tray,new T.RingGeometry(1.31,6.018,84),foil,0,0,.095);
    ring(tray,silver,0,0,.05,5.99,.055);
    part(tray,new T.RingGeometry(.78,1.316,40),clear,0,0,.096);
    ring(tray,clear,0,0,.12,1.30,.05);
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      box(tray,bakelite,.654*Math.cos(a),.654*Math.sin(a),.088,.299,.235,.344).rotation.z=a;
    }
    const paper=paint(768,674,(g,w,h)=>{
      g.fillStyle='#e0d8be';g.fillRect(0,0,w,h);
      g.fillStyle='#412427';g.fillRect(28,28,w-56,310);
      lettering(g,'THE  WALL',384,204,101,'#f1e8d7');
      lettering(g,'EXPERIMENTAL   FILM',384,258,24,'#f1e8d7','monospace');
      lettering(g,'01    /    FINAL CUT',384,441,32,'#341f23','monospace');
      g.fillStyle='#341f23';g.fillRect(36,488,w-72,3);
      for(let i=0;i<68;i++)g.fillRect(38+4*i,534,1+2*rnd(),91);
      lettering(g,'BETWEEN  •  03',573,592,34,'#341f23');
    });
    print(body,paper,14,12.26,0,0,-.44,true);
    const lid=new T.Group();lid.name='jewel-lid';lid.position.set(-5.77,0,.309);
    box(lid,acrylic,6.4,0,.076,12.82,12.29,.078);
    for(const f of [-1,1]){
      box(lid,clear,6.4,f*6.14,.018,12.82,.084,.18);
      box(lid,clear,6.38+6.38*f,0,.012,.092,12.2,.2);
      box(lid,clear,6.37+6.37*f,0,.053,.26,1.94,.126);
      for(let i=0;i<17;i++)box(lid,silver,6.37+6.37*f,(i-8)*.102,.133,.19,.02,.02);
      part(lid,new T.CylinderGeometry(.182,.182,.42,18),clear,0,6.062*f,0);
      for(const x of [1.48,10.99])box(lid,clear,x,5.87*f,-.11,.78,.49,.121);
    }
    // Paper wrap tucked underneath the two retaining clips. Only a narrow
    // spine is visible when closed. The inner cue sheet moves with the lid.
    const stock='#ecdcbf', wine='#672a32';
    const wrap=paint(256,1152,(g,w,h)=>{
      g.fillStyle=wine;g.fillRect(0,0,w,h);g.strokeStyle=stock;g.lineWidth=3;
      g.strokeRect(14,14,w-28,h-28);
      lettering(g,'03',128,139,96,stock);
      g.save();g.translate(128,539);g.rotate(-pi/2);
      lettering(g,'THE WALL',0,34,109,stock);g.restore();
      for(let j=0;j<3;j++)g.fillRect(50,902+j*17,156,6);
      lettering(g,'CD-R',128,1035,51,stock,'monospace');
    });
    const cues=paint(256,1152,(g,w,h)=>{
      g.fillStyle=stock;g.fillRect(0,0,w,h);
      g.fillStyle=wine;g.fillRect(0,0,w,132);
      lettering(g,'THE WALL',128,65,38,stock);
      lettering(g,'C U E S',128,104,29,stock,'monospace');
      const notes=[['The','table'],['Split','frame'],['The','double']];
      const strokes=['M6 27L36 3L28 82','M3 27C19 -28 91 10 27 57L0 80L61 75','M6 12Q83 -13 32 38C98 32 30 114 1 72'];
      for(let i=0;i<3;i++){
        const y=167+i*281;
        g.save();g.translate(i===0?112:100,y);g.rotate(-.1);
        g.lineCap=g.lineJoin='round';g.lineWidth=9;g.strokeStyle=wine;
        g.stroke(new Path2D(strokes[i]));g.restore();
        lettering(g,notes[i][0],128,y+153,52,wine);
        lettering(g,notes[i][1],128,y+211,52,wine);
        g.fillStyle=wine;g.fillRect(25,y+243,206,3);
      }
      lettering(g,'BETWEEN',128,1090,38,wine,'monospace');
    });
    box(lid,linen,1.407,0,-.011,2.39,11.84,.064);
    print(lid,wrap,2.38,11.83,1.407,0,.024);
    print(lid,cues,2.38,11.83,1.407,0,-.046,true);
    batch(lid,'Acrylic rim');batch(body,'Compact disc • The Wall');body.add(lid);
  }
  if(kind==='cd')cd();
  else{
    if(kind==='key')key();
    else if(kind==='headphones')headphones();
    else throw Error('Unknown collectible '+kind);
    batch(body,kind);
  }
  const bounds=new T.Box3().setFromObject(body),scale=1/(bounds.max.x-bounds.min.x);
  bounds.getCenter(body.position).multiplyScalar(-scale);
  body.scale.setScalar(scale);
  root.name=kind;
  return root;
}

