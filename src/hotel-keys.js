import * as T from 'three';
import {rayScale} from './optical-map.js';
import {hotelViews} from './content/hotel-views.js';
import {tr} from './locale.js';

// Enamel numerals, a backlit lip and a recessed face on the existing keys.
// Textures stay attached to the moving set; they never cover the CRT.
function cap(index){
  const canvas=document.createElement('canvas');canvas.width=144;canvas.height=104;
  const g=canvas.getContext('2d');
  const tint=['#d66243','#cf9a52','#79987e','#7b8892'][index];
  const field=g.createLinearGradient(0,0,0,104);
  field.addColorStop(0,'#fff2c7');field.addColorStop(.15,tint);
  field.addColorStop(.9,tint);field.addColorStop(1,'#231813');
  g.beginPath();g.roundRect(4,4,136,96,10);
  g.fillStyle=field;g.fill();g.lineWidth=5;g.strokeStyle='#ffe2a4';g.stroke();
  g.font='bold 72px "Courier New",monospace';g.textAlign='center';
  g.fillStyle='#20150e';g.fillText(index+1,72,76);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  return tex;
}
export function hotelKeys(panel,camera,lens){
  const ray=new T.Raycaster(),point=new T.Vector3(),inv=new T.Matrix4();
  const face=new T.Plane(new T.Vector3(0,0,1),.032);
  const sample=new T.Vector2(),uv=new T.Vector2();
  let over=-1,down=-1,selected=null,changed=-1,arrived=0;
  const hint=document.createElement('span');hint.className='channel-guide';
  hint.hidden=true;hint.dataset.native='';document.body.append(hint);
  const keys=hotelViews.map((_,i)=>{
    const key=new T.Mesh(new T.PlaneGeometry(.028,.020),
      new T.MeshBasicMaterial({map:cap(i),transparent:true,alphaTest:.35,toneMapped:false}));
    key.position.set(-.073+i*.037,.086,-.0305);
    const lamp=new T.Mesh(new T.BoxGeometry(.026,.0028,.001),
      new T.MeshBasicMaterial({color:0xffd38b,toneMapped:false}));
    lamp.position.set(0,-.013,.0005);key.add(lamp);
    key.visible=false;panel?.add(key);key.updateMatrixWorld(true);
    return key;
  });
  function hit(e){
    if(!panel||!e)return -1;
    sample.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
    sample.multiplyScalar(rayScale(sample,camera.aspect,lens));
    ray.setFromCamera(sample,camera);
    ray.ray.applyMatrix4(inv.copy(panel.matrixWorld).invert());
    if(!ray.ray.intersectPlane(face,point)||Math.abs(point.y-.086)>(e.pointerType==='touch'?.039:.022))return -1;
    const k=Math.round((point.x+.073)/.037);
    return k>=0&&k<4?k:-1;
  }
  function projected(x,y,z){
    point.set(x,y,z).applyMatrix4(panel.matrixWorld).project(camera);
    uv.set(point.x,point.y);sample.copy(uv);
    for(let i=0;i<7;i++){const f=rayScale(sample,camera.aspect,lens);sample.copy(uv).divideScalar(f);}
    return [(1+sample.x)*innerWidth/2,(1-sample.y)*innerHeight/2];
  }
  function update(next,now,reduced){
    if(!panel)return;
    const u=panel.material.uniforms;
    if(next==null){
      if(selected!=null){
        for(const key of keys)key.visible=false;
        hint.hidden=true;selected=null;over=down=-1;u.retune.value=0;
      }
      return;
    }
    if(selected==null){arrived=now;changed=-1;}
    else if(selected!==next)changed=now;
    selected=next;
    const elapsed=now-changed;
    u.retune.value=reduced?0:Math.max(0,1-elapsed/.43);
    keys.forEach((key,i)=>{
      key.visible=true;
      const hot=i===over,on=i===selected,pressed=down===i||on&&elapsed<.11;
      const wake=(!reduced&&now-arrived<1.6)?Math.exp(-(((now-arrived-.28-i*.18)*6)**2)):0;
      key.material.color.setScalar((on?2.65:hot?1.85:.54)+wake*.98);
      key.scale.setScalar(pressed?.93:hot?1.07:1);
      const pilot=key.children[0];
      pilot.visible=on||hot;pilot.material.color.setScalar(on?3.9:1.3).multiply(lampInk);
      key.updateMatrixWorld(true);
    });
    const prompt=innerWidth<=740&&innerHeight>innerWidth?tr('TAP TO TUNE','点按换台'):tr('1–4   CHANGE CHANNEL','按 1–4 换台');
    const label=over<0?prompt:tr(...hotelViews[over]);
    if(hint.textContent!==label)hint.textContent=label;
    const [x,y]=projected(-.0175,.115,-.032);
    hint.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)';
    hint.hidden=false;
  }
  const lampInk=new T.Color(0xffbb6f);
  function positions(){return panel?keys.map(k=>projected(k.position.x,.086,-.032)):[];}
  return {hit,positions,update,hover(e){over=hit(e);},press(e){down=hit(e);},
    get over(){return over>=0;},get shift(){return panel?.material.uniforms.retune.value||0;}};
}
