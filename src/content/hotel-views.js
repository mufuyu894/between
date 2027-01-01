import {asset} from '../assets.js';

const floor='content/channels/floor-four.png';
export const hotelViews=[
  ['Reception','前台','content/home/room-desk.jpg','content/home/room-anomaly.jpg'],
  ['4F Corridor','四楼走廊',floor,'content/channels/change.jpg'],
  ['Room 404','404 客房','content/channels/guest.jpg','content/transitions/h6.jpg'],
  ['Lift','电梯','content/channels/lift.png','content/transitions/h4.jpg']
];

function load(path){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);img.onerror=reject;img.src=asset(path);
  });
}

// This is the H1 1 wide shot, not the separate close-up of the clerk.
// The game uses a 1536 × 1024 backdrop and a 1024 × 1536 transparent
// sprite, both with a central pivot. Keep their registration in the original
// scene before any CRT crops the shared plate for its own aspect ratio.
let reception;
export function alteredLobby(){
  if(reception)return reception;
  const stage=reception=document.createElement('canvas');
  stage.width=stage.height=0;
  stage.ready=Promise.all([load(hotelViews[0][3]),load('content/channels/crow-host.png')])
    .then(([base,clerk])=>{
      const w=stage.width=base.naturalWidth,h=stage.height=base.naturalHeight;
      const g=stage.getContext('2d',{alpha:false});
      g.imageSmoothingQuality='high';
      g.drawImage(base,0,0);
      // Project the two original SpriteRenderer transforms into the plate.
      const sx=w/(15.36*124.855896),sy=h/(10.24*105.76839);
      const cx=w/2+(775-956.3011)*sx,cy=h/2-(664-540.7897)*sy;
      const dw=10.24*20.708735*sx,dh=15.36*20.708735*sy;
      g.drawImage(clerk,cx-dw/2,cy-dh/2,dw,dh);
      return stage;
    }).catch(()=>{reception=null;return null;});
  return stage;
}

// Reproduce the H5 scene's existing sprite placement on the original 1024 × 576
// stage. No change to the source files. Both receivers share one decoded plate.
let normal;
export function fourthFloor(){
  if(normal)return normal;
  const canvas=normal=document.createElement('canvas');
  canvas.width=canvas.height=0;
  Promise.all([load(floor),load('content/channels/door-404.png')]).then(([base,door])=>{
    canvas.width=1024;canvas.height=576;
    const g=canvas.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(base,0,0,1024,576);
    // Trim the transparent sprite padding, then land its sill on the skirting.
    g.drawImage(door,514,129,988,1811,435.5,214,116.5,194);
  }).catch(()=>{normal=null;});
  return canvas;
}
