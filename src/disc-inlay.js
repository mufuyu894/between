import * as T from 'three';
import {asset} from './assets.js';

// A concertina print tucked beneath the narrow cue card. Only the hand-held
// copy needs the photographs. Leave the unopened case in the tower inexpensive.
export function foldout(lid){
  const sheet=document.createElement('canvas');sheet.width=728;sheet.height=1152;
  const g=sheet.getContext('2d');
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const ink='#2a1a1b', paper='#e8dabe';
  g.fillStyle=paper;g.fillRect(0,0,728,1152);
  g.fillStyle='#672a32';g.fillRect(0,0,728,132);
  g.fillStyle=paper;g.font='bold 39px monospace';g.fillText('THE WALL   /   FRAME LOG',55,82);
  g.fillStyle=ink;g.fillRect(30,146,668,867);
  g.font='bold 28px monospace';g.fillText('35   •   36   •   37',53,1091);
  for(let x=548;x<685;x+=9){g.fillRect(x,1056,2.5+x%4,41)}
  for(let j=0;j<27;j++)for(const x of [48,651]){
    g.fillStyle=paper;g.fillRect(x,163+j*31.3,27,19);
  }
  const sources=['channels/table','home/wall-turn','home/wall-double'];
  sources.forEach((name,i)=>{
    const im=new Image();
    im.onload=()=>{
      const y=163+i*281;
      const h=Math.min(im.height,im.width*268/536);
      g.drawImage(im,0,(im.height-h)*.5,im.width,h,96,y,536,268);
      g.fillStyle='#8b4b241a';g.fillRect(96,y,536,268);
      for(let x=1;x<3;x++){
        g.fillStyle='#2c11122b';g.fillRect(x*728/3-6,y,6,268);
        g.fillStyle='#fff2dd44';g.fillRect(x*728/3,y,5,268);
      }
      map.needsUpdate=true;
    };
    im.src=asset('content/'+name+'.jpg');
  });
  const mat=new T.MeshStandardMaterial({map,roughness:.74,metalness:0});
  // A two-sided print, with a seating diagram on the reverse of the folds.
  const plan=document.createElement('canvas');plan.width=728;plan.height=1152;
  const p=plan.getContext('2d');
  p.fillStyle='#502526';p.fillRect(0,0,728,1152);
  p.strokeStyle=p.fillStyle=paper;p.lineWidth=3;p.strokeRect(24,24,680,1104);
  p.textAlign='center';p.font='bold 33px monospace';p.fillText('B E T W E E N',364,111);
  p.font='bold 95px Georgia';p.fillText('THE WALL',364,267);
  p.fillRect(359,364,10,518);
  for(let i=0;i<2;i++){
    p.save();p.translate(364,630);p.scale(i?-1:1,1);
    p.strokeRect(16,-131,135,262);p.fillRect(230,-60,19,120);
    p.beginPath();p.arc(212,0,46,0,Math.PI*2);p.stroke();p.restore();
  }
  p.font='bold 29px monospace';p.fillText('PLAN   /   ACROSS THE TABLE',364,1033);
  for(let i=1;i<3;i++){
    p.fillStyle='#230d0d67';p.fillRect(728*i/3-5,0,6,1152);
    p.fillStyle='#fff2dd24';p.fillRect(728*i/3,0,4,1152);
  }
  const reverse=new T.CanvasTexture(plan);reverse.colorSpace=T.SRGBColorSpace;
  const verso=new T.MeshStandardMaterial({map:reverse,roughness:.8,side:T.BackSide});
  reverse.wrapS=T.RepeatWrapping;reverse.repeat.x=-1;reverse.offset.x=1;

  let parent=lid;
  const hinges=[],w=2.294;
  for(let i=0;i<3;i++){
    const joint=new T.Group();parent.add(joint);hinges.push(joint);
    joint.position.set(i?w:2.61,0,i?0:-.068);
    const plane=new T.PlaneGeometry(w,11.83),uv=plane.attributes.uv;
    for(let k=0;k<uv.count;k++)uv.setX(k,(2-i+uv.getX(k))/3);
    const panel=new T.Mesh(plane,mat);
    panel.position.x=w/2;panel.rotation.y=Math.PI;joint.add(panel);
    const back=new T.Mesh(plane,verso);back.rotation.y=Math.PI;back.position.x=w/2;joint.add(back);
    parent=joint;
  }
  return t=>{
    const f=T.MathUtils.smoothstep(t,.69,1);
    hinges[0].visible=f>0;
    // Alternating hinge directions, with a small final crease to catch light.
    const a=(1-f)*1.562+.028;
    hinges[0].rotation.y=a;
    hinges[1].rotation.y=-a*2;
    hinges[2].rotation.y=a*2;
  };
}
