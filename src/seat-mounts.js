import * as T from 'three';
import {seatParts} from './seat-parts.js';
import {fittedRoute} from './seating.js';
import {route} from './stack-layout.js';

// The rails use the same front/lower datum as the surveyed cabinets. Bake
// the chamfered profiles into one static mesh per cluster, sharing a single
// material. Sloping ends follow the fitted cases rather than a global grid.
function finish(){
  // Shared, deterministic finish. Veneer, oxidised paint and the perforated
  // hardboard backing occupy different strips. No external texture requests.
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d'),image=g.createImageData(c.width,c.height);
  let seed=1038;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const strands=Array.from({length:256},()=>rand()*42);
  for(let y=0,i=0;y<512;y++)for(let x=0;x<1024;x++){
    const grain=y+.8*Math.sin(.019*x+.038*y)+3.4*Math.sin(.008*x+.057*y);
    const wood=23*Math.cos(grain*.65)+12*Math.cos(grain*.19)-strands[Math.floor(grain+256)%256];
    const level=205+62*(rand()-.5)+(y<256?wood:0);
    image.data[i++]=level+4;image.data[i++]=level;image.data[i++]=level-5;image.data[i++]=255;
  }
  g.putImageData(image,0,0);
  for(let y=391;y<512;y+=16){
    g.fillStyle='#eee2ce';g.fillRect(0,y,1024,6);
    g.fillStyle='#261e1a';g.fillRect(0,y,1024,4);
  }
  for(let i=0;i<2600;i++){
    const x=rand()*1024,y=rand()*384,len=rand()**4*(y<256?100:18)+.4;
    g.fillStyle=i%4?'#321c14a6':'#fff6d9dc';
    g.fillRect(x,y,len,.35+rand()*1.75);
  }
  const map=new T.CanvasTexture(c);
  map.flipY=false;map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.MeshStandardMaterial({map,roughness:.83,metalness:.07,vertexColors:true});
  // Darken the ends of posts and the recess under each shelf. Distances
  // interpolate across the faces, so the bevels keep their worn highlight.
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 clearances; varying vec3 railGap;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrailGap=clearances;');
    shader.fragmentShader='varying vec3 railGap;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        float corner=min(railGap.x,railGap.y);
        outgoingLight*=(.44+.56*smoothstep(0.,.092,corner))*(.37+.63*smoothstep(.0,.45,railGap.z));
        #include <opaque_fragment>`);
  };
  return m;
}
const colors={oak:0x704e39,walnut:0x563c30,graphite:0x45403c,rubber:0x302a29,back:0x342d2b};
function profile(batch,part,index){
  const [,kind,x,X,z,Z,loL,loR,hiL,hiR]=part;
  const wood=kind==='oak'||kind==='walnut',w=X-x,h=Math.min(hiL-loL,hiR-loR),d=Z-z;
  const bevel=Math.min(.0058,h*.16,w*.08,d*.09);
  const shape=new T.Shape();
  shape.moveTo(bevel,bevel);shape.lineTo(w-bevel,bevel);
  shape.lineTo(w-bevel,h-bevel);shape.lineTo(bevel,h-bevel);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:d-2*bevel,bevelThickness:bevel,
    bevelSize:bevel,bevelSegments:2,steps:1});
  const pos=geo.attributes.position,normal=geo.attributes.normal;
  const base=new T.Color(colors[kind]);
  for(let i=0;i<pos.count;i++){
    const sx=pos.getX(i),sy=pos.getY(i),sz=pos.getZ(i)+bevel;
    const t=sx/w,f=sy/h;
    const low=loL+(loR-loL)*t,high=hiL+(hiR-hiL)*t;
    batch.p.push(x+sx,low+(high-low)*f,z+sz);
    const nz=normal.getZ(i),ny=normal.getY(i);
    const top=Math.abs(ny)>.7,face=Math.abs(nz)>.7,post=h>w;
    const u=top?sx:post?sy:face?sx:sz;
    const v=top?sz/d:post?(face?sx/w:sz/d):f;
    const strip=wood?8:kind==='back'?392:264;
    const span=wood?Math.min(239,44+360*(top?d:post?w:h)):112;
    batch.uv.push(index*.371+u*.61,(strip+v*span)/512);
    const foot=part[0]==='footing';
    const worn=nz>.05&&nz<.95?(wood?2.1:1.6):1;
    const shade=(.48+.52*sz/d)*(ny>.85?.60:.86+.14*f);
    const recess=foot&&(kind==='oak'||kind==='back')?.66:1;
    const ends=post&&!top;
    batch.gap.push(ends?sy:1,ends?h-sy:1,foot?sz/d:1);
    batch.c.push(...base.clone().multiplyScalar(worn*shade*recess).toArray());
  }
  geo.dispose();
}
export function installSeats(tower){
  if(route.join('/')!==fittedRoute)return;
  const material=finish(),clusters=new Map();
  for(const [i,part] of seatParts.entries()){
    if(!clusters.has(part[0]))clusters.set(part[0],{p:[],uv:[],c:[],gap:[]});
    profile(clusters.get(part[0]),part,i);
  }
  for(const [name,data] of clusters){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(data.c,3));
    g.setAttribute('clearances',new T.Float32BufferAttribute(data.gap,3));
    g.computeVertexNormals();
    const rack=new T.Mesh(g,material);
    rack.name='Fitted support / '+name;tower.add(rack);
  }
}
