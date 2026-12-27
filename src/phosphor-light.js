import * as T from 'three';

const clamp=T.MathUtils.clamp;
const dim=new T.Color(0,0,0),flash=new T.Color(.34,.38,.46),pilot=new T.Color(.51,.243,.071);
const origin=new T.Vector3(), ndc=new T.Vector3();
const scope=new T.Color(.036,.14,.062),snow=new T.Color(.15,.16,.195);

// Small, batched source taps. No synchronous WebGL readback and no extra
// decoder. The three lamps are allocated once, with no shadow passes.
function taps(){
  const c=document.createElement('canvas');c.width=36;c.height=8;
  const g=c.getContext('2d',{alpha:false,willReadFrequently:true});
  const lin=Float32Array.from({length:256},(_,i)=>Math.pow(i/255,2.1));
  return slots=>{
    g.fillStyle='#000';g.fillRect(0,0,36,8);
    for(const [i,slot] of slots.entries()){
      if(!slot.source)continue;
      const {u,point,device:d}=slot.source;
      const mode=u.mode.value;
      let image=u.art.value.image;
      if(u.inside.value>.3)image=(u.entryFilm.value?u.film:u.entryStill).value.image;
      else if(u.mosaic.value>.45)image=u.master.value.image;
      else if(u.custom.value<.5&&mode<1.5)image=u.film.value.image;
      if(!image?.width||!image.height)continue;
      let x=.5,y=.5,w=.85,h=.83;
      if(u.fieldGate.value>.5&&u.inside.value<=.3){
        const s=(4.15-.47)/(4.15-point.z);
        x=.692+(point.x-u.gate.value.x)*s/5.304;y=.528-(point.y-u.gate.value.y)*s/3.978;
        w=d.screen.width*s/5.304;h=d.screen.height*s/3.978;
      }else if(u.mosaic.value>.45&&u.inside.value<=.3){
        const crop=u.filmWindow.value;
        if(crop.z>0){
          x=crop.x;y=1-crop.y;w=crop.z;h=crop.w;
        }else{
          const o=u.gate.value,s=(o.z-.55)/(o.z-point.z);
          x=.5+(point.x-o.x)*s/6;y=.5-(point.y-o.y)*s/4;
          w=d.screen.width*s/6;h=d.screen.height*s/4;
        }
      }
      g.drawImage(image,(x-w*.5)*image.width,(y-h*.5)*image.height,w*image.width,h*image.height,i*12,0,12,8);
    }
    const data=g.getImageData(0,0,36,8).data;
    for(const [i,slot] of slots.entries()){
      if(!slot.source)continue;
      const {u}=slot.source;
      const c=slot.color;
      let r=0,b=0,gr=0;
      for(let y=0;y<8;y++)for(let x=0;x<12;x++){
        const j=4*(y*36+x+i*12);
        r+=lin[data[j]];gr+=lin[data[j+1]];b+=lin[data[j+2]];
      }
      c.setRGB(r/96,gr/96,b/96);
      if(u.mosaic.value>.45)c.multiplyScalar(1.32);
      else if(u.inside.value<.3&&u.custom.value<.5){
        if(u.mode.value===4)c.copy(scope);
        if(u.mode.value===5)c.copy(snow);
        if(u.mode.value===6)c.copy(dim);
        if(u.mode.value===0)c.multiplyScalar(.85).addScalar(.035);
        c.multiply(u.tint.value);
      }
    }
  };
}
export function createBounce(scene){
  const read=taps();
  const slots=Array.from({length:3},()=>{
    const lamp=new T.PointLight(0,0,1,2);
    scene.add(lamp);
    return {lamp,source:null,color:dim.clone(),desired:dim.clone(),weight:0};
  });
  let next=0,reads=0;
  const active=[];
  function assign(tubes,camera){
    active.length=0;
    for(const tube of tubes){
      const {point,u,device:d}=tube;
      if(!d.screen.panel.material.visible||u.inside.value>.95)continue;
      ndc.copy(point).project(camera);
      if(Math.abs(ndc.x)>1.23||Math.abs(ndc.y)>1.25)continue;
      const area=d.screen.width*d.screen.height;
      const coverage=1.0/(1+ndc.x*ndc.x*.84+ndc.y*ndc.y*1.8);
      const boost=slots.some(s=>s.source===tube)?1.16:1;
      tube.score=coverage*boost*(.14+Math.sqrt(area))*(1+u.lockIn.value*1.65+u.switchNoise.value*2.2+u.burst.value*3.2)
        *(u.mode.value===6&&!u.mosaic.value?.08:1);
      active.push(tube);
    }
    active.sort((a,b)=>b.score-a.score);
    const top=active.slice(0,3);
    const need=top.filter(t=>!slots.some(s=>s.source===t));
    let replaced=false;
    for(const slot of slots){
      if(top.includes(slot.source)){slot.weight=1;continue;}
      slot.weight=0;
      if(slot.lamp.intensity>.012)continue;
      const tube=need.shift()||null;
      if(slot.source===tube)continue;
      slot.source=tube;
      slot.weight=Number(!!tube);slot.lamp.intensity=0;
      slot.color.copy(dim);slot.lamp.color.copy(dim);
      if(!tube)continue;
      replaced=true;
      const {point,device:d}=tube,w=d.screen.width;
      // The effective emitter sits slightly in front of the tube to reach
      // metal trim, front controls and adjacent faces.
      origin.set((point.x>camera.position.x?-.12:.155)*w,-.075*w,.23+.14*w).applyQuaternion(d.cabinet.quaternion);
      slot.lamp.position.copy(point).add(origin);
      slot.lamp.distance=.74+1.37*w;
    }
    return replaced;
  }
  return {
    update(time,dt,tubes,camera,cfg){
      if(!cfg.bounce||!cfg.gain){
        for(const s of slots)s.lamp.intensity=0;
        for(const t of tubes)t.u.spill.value.copy(dim);
        return;
      }
      if(assign(tubes,camera)||time>next){read(slots);reads++;next=time+.126;}
      for(const s of slots){
        if(!s.source)continue;
        const {device:d,u}=s.source;
        const flashLevel=Math.max(u.switchNoise.value,u.burst.value);
        const ignite=Math.sin(Math.PI*u.ignition.value);
        const col=s.desired.copy(s.color).lerp(pilot,u.lockIn.value).lerp(flash,flashLevel*.78);
        col.multiplyScalar(u.ignition.value).addScalar(ignite*.055);
        const peak=Math.max(col.r,col.g,col.b,.0001);
        const energy=clamp(Math.pow(peak,.61)*1.32,0,1.02)*u.power.value;
        col.multiplyScalar(1/peak);
        col.r=Math.pow(col.r,1.32);col.g=Math.pow(col.g,1.32);col.b=Math.pow(col.b,1.32);
        col.lerp(flash,.10);
        const factor=1-Math.exp(-dt*(flashLevel>.16?19:9));
        s.lamp.color.lerp(col,factor);
        // Reduce spill in the close-packed opening only. Keep flashes and the
        // panoramic transmission legible without losing the warm cabinet finish.
        const home=T.MathUtils.smoothstep(s.source.point.y,-1.68,-.75)*(1-T.MathUtils.smoothstep(Math.abs(s.source.point.x),2.22,3.57));
        const spill=1-home*(.70-.36*Math.max(flashLevel,u.mosaic.value));
        const target=spill*s.weight*energy*cfg.gain*(.64+1.84*d.screen.width*d.screen.width);
        s.lamp.intensity+=(target-s.lamp.intensity)*factor;
      }
      for(const t of tubes){
        if(!t.device.cabinet.visible)continue;
        const c=t.u.spill.value.copy(dim);
        for(const s of slots){
          if(s.source===t||!s.source)continue;
          const a=Math.max(0,1-s.lamp.position.distanceTo(t.point)/2.25);
          if(a>0)c.add(s.desired.copy(s.lamp.color).multiplyScalar(a*a*s.lamp.intensity));
        }
      }
    },
    state:()=>({reads,emitters:slots.map(s=>({name:s.source?.device.id,intensity:s.lamp.intensity,color:s.lamp.color.toArray()}))})
  };
}

