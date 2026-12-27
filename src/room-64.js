import * as T from 'three';

// A continuous, matte plaster surface behind the silhouette. The darkened
// patches follow the installation rather than the camera.
function surface(ground,devices,floor){
  const c=document.createElement('canvas');
  const w=c.width=1024,h=c.height=ground?768:2560,ctx=c.getContext('2d');
  let seed=604;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  ctx.fillStyle=ground?'#48392c':'#202923';ctx.fillRect(0,0,w,h);
  for(let i=0;i<12&&!ground;i++){
    const x=(i%2?.21:.79)*w,y=i*h/11,r=400+rand()*230;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(186,141,73,.4)');g.addColorStop(1,'rgba(126,87,55,0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  // Broad cloudy staining and small chips in paint.
  for(let scale=5;scale<=640;scale*=2){
    const tile=document.createElement('canvas');
    tile.width=scale;tile.height=Math.round(h/w*scale);
    const g=tile.getContext('2d'),a=g.createImageData(tile.width,tile.height);
    for(let i=0;i<a.data.length;i+=4){
      const v=rand();a.data[i]=a.data[i+1]=a.data[i+2]=v>.7?164:8;
      a.data[i+3]=v>.82?4:9;
    }
    g.putImageData(a,0,0);ctx.drawImage(tile,0,0,w,h);
  }
  for(let i=0;i<1800;i++){
    const x=rand()*w,y=rand()*h;
    ctx.fillStyle=i%4?'#170e0755':'#b6946437';
    ctx.fillRect(x,y,.4+rand()*1.6,rand()**5*(ground?15:74)+.6);
  }
  if(ground)for(let i=4;i<w;i+=115){
    ctx.fillStyle='#10090090';ctx.fillRect(i,0,1.6,h);
    ctx.fillStyle='#b0875888';ctx.fillRect(i+2,0,1,h);
  }
  function shade(x,y,sx,sy,amount){
    ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(5,4,2,'+amount+')');g.addColorStop(1,'rgba(5,4,2,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(const d of devices.values()){
    const b=d.bounds,p=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());
    if(!ground)shade((p.x+.33)*w/14+w/2,(floor+32-p.y+.42)*h/32,(s.x*.65+.97)*w/14,(s.y*.7+.86)*h/32,.86);
    else if(b.min.y<floor+.025)shade(p.x*w/14+w/2,(p.z+3)*h/10,(s.x+.28)*w/14,(s.z+.66)*h/10,.98);
  }
  if(ground){
    // Grounding beneath the equipment and the loose coils.
    shade(w/2,h*.316,w*.298,h*.146,.92);
    for(const s of [-1,1])shade(w/2+s*w*.17,h*.432,w*.092,h*.055,.65);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,roughness:.98});
}
export function installRoom(tower,devices,floor,cable){
  const wall=new T.Mesh(new T.PlaneGeometry(14,32),surface(false,devices,floor));
  wall.name='Backdrop';
  wall.receiveShadow=true;wall.position.set(0,floor+16,-3);tower.add(wall);
  const floorMesh=new T.Mesh(new T.PlaneGeometry(14,10),surface(true,devices,floor));
  floorMesh.receiveShadow=true;floorMesh.rotation.x=-Math.PI/2;floorMesh.position.set(0,floor,2);tower.add(floorMesh);
  // Rear power leads drop outside the silhouettes. Nothing is drawn across a screen.
  const pairs=[
    ['archive-index','field-notes-radio',-1],['channel-crt','mid-left-monitor',1],
    ['field-scope','west-playback',1],['mid-left-tape','west-record',-1],
    ['field-glass-02','low-right-red',1],['east-machine','low-left-crt',-1],
    ['low-right-amp','east-colour',1],['echo-index','air-driver',-1],
    ['air-carrier','vault-bass',1],['vault-screen','end-left',-1],
    ['star-return','star-plinth',1],['end-left','field-bottom-screen',-1]
  ];
  pairs.forEach(([u,v,side],i)=>{
    const a=devices.get(u),b=devices.get(v);if(!a||!b)return;
    const point=d=>{const p=d.bounds.getCenter(new T.Vector3());return [p.x,p.y,d.bounds.min.z+.083]};
    const s=point(a),e=point(b),x=side*(2.59+.105*(i%3)),y=s[1]-e[1];
    cable(tower,[s,[s[0],s[1],-1.4],[x-.4*side,s[1]-.03,-1.11],[x-.035*side,s[1]-.23,-.76],[x+.08*side,s[1]-y*.4,-.14],
      [x-.045*side,e[1]+y*.24,.07],[x+.03*side,e[1]-.25,-.23],
      [x-.28*side,e[1]-.55,-.75],[e[0],e[1]-.17,-1.37],e],i);
  });
  const chrome=new T.MeshStandardMaterial({color:0xa79981,metalness:.55,roughness:.38});
  const insulator=new T.MeshStandardMaterial({color:0x2f2a24,roughness:.65});
  const tube=new T.CylinderGeometry(1,1,1,8),up=new T.Vector3(0,1,0);
  function rod(a,b,r,m){
    const v=b.clone().sub(a);
    const o=new T.Mesh(tube,m);
    o.position.lerpVectors(a,b,.5);o.scale.set(r,v.length(),r);
    o.quaternion.setFromUnitVectors(up,v.normalize());tower.add(o);
  }
  // Twin telescopic aerials sit on actual set lids. Offset forward to
  // clear the next set where it steps back from the edge.
  function aerial(id,x,y,z,l,r){
    const d=devices.get(id);if(!d)return;
    const stem=d.cabinet.localToWorld(new T.Vector3(x,y,z));
    const hub=stem.clone();hub.y+=.039;
    rod(stem,hub,.057,insulator);
    for(const [dx,dy] of [l,r]){
      const end=hub.clone().add(new T.Vector3(dx,dy,-.025));
      const mid=hub.clone().lerp(end,.49);
      rod(hub,mid,.0068,chrome);rod(mid,end,.0044,chrome);
      rod(end,end.clone().add(new T.Vector3(.011*dx,.011*dy,0)),.009,insulator);
    }
  }
  aerial('east-sweep',.02,.368,-.12,[.245,.528],[-.29,.45]);
  aerial('main-over-film',.11,.865,-.21,[-.46,.88],[.37,.66]);
  aerial('low-left-crt',-.442,1.04,-.102,[-.32,.76],[-.11,.95]);
  // Slack from the power cords collects on the floor at either end.
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const x=side*(1.59+j*.133),y=floor+.018+j*.005;
    const line=[[x,floor+.34,-.1],[x,floor+.20,-.82],[side*2.66,y+.045,-.79],
      [side*(2.79+.08*j),y,.12+j*.13]];
    for(let i=0;i<12;i++){
      const a=i*.585+j*.57;
      line.push([side*(2.19+j*.16+.63*Math.cos(a)),y+.013*(1+Math.cos(2*a)),
        1.08+j*.115+.224*Math.sin(a)+.029*Math.sin(3*a)]);
    }
    line.push([side*3.57,y,1.11+j*.17],[side*5.33,y,1.07-j*.46]);
    cable(tower,line,j+1);
  }
}
