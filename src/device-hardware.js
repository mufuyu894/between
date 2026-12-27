import * as T from 'three';

const smallLamp=new T.SphereGeometry(1,8,5);
const tuningAxis=new T.Vector3(1,0,0), dialOffset=new T.Quaternion();

export function installDevicesHardware(device,kind,group,anchor){
  if(kind==='radio'){
    const dial=group.getObjectByName('vintage_radio_transceiver_dial');
    if(dial)device.dial={mesh:dial,start:dial.quaternion.clone()};
  }
  if(kind==='tape'){
    const material=new T.MeshStandardMaterial({color:'#412e20',emissive:'#c99339',emissiveIntensity:.08,roughness:.48});
    const light=new T.Mesh(smallLamp,material);
    light.scale.set(.0047,.0047,.0029);
    light.position.set(.047,-.045,.048).sub(anchor);
    group.add(light);
    device.lamps.push({material,level:1.2,stop:false});
    device.pickMeshes.push(light);
  }
  if(kind!=='deck')return;
  const canvas=document.createElement('canvas');canvas.width=160;canvas.height=44;
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  const material=new T.MeshBasicMaterial({map:texture,color:'#b9d8a3',toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
  const display=new T.Mesh(new T.PlaneGeometry(.0595,.0157),material);
  display.position.set(.1499,.0601,.1711).sub(anchor);display.visible=false;
  group.add(display);
  device.counter={display,canvas,texture,tick:-1};
}
export function updateDial(dial,angle){
  if(dial)dial.mesh.quaternion.copy(dial.start).multiply(dialOffset.setFromAxisAngle(tuningAxis,angle));
}
export function updateCounter(counter,seconds,active){
  if(!counter)return;
  counter.display.visible=seconds>0||active;
  const tick=Math.floor(seconds*5);
  if(tick===counter.tick)return;
  counter.tick=tick;
  const f=t=>String(t%60).padStart(2,'0');
  const text=f(Math.floor(tick/300))+':'+f(Math.floor(tick/5))+'.'+tick%5*2;
  const ctx=counter.canvas.getContext('2d');
  ctx.fillStyle='#05130c';ctx.fillRect(0,0,160,44);
  ctx.fillStyle='#82b885';ctx.font='bold 33px monospace';ctx.textBaseline='middle';
  ctx.fillText(text,8,24);
  ctx.fillStyle='rgba(0,20,7,.3)';
  for(let y=4;y<44;y+=4)ctx.fillRect(0,y,160,1);
  counter.texture.needsUpdate=true;
}
