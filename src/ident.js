import * as T from 'three';
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(10+t*(6*t-15))};

// Project the glass axes, including its roll. Only the printed image is moving
// into registration during warm-up. The eye has already arrived at its mark.
export function makeIdent(layer,screen){
  const face=layer.querySelector('#tube-mask');
  const ctr=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),rotation=new T.Quaternion();
  let width=0,height=0,viewWidth=0,viewHeight=0;
  function measure(){width=face.offsetWidth;height=face.offsetHeight;viewWidth=innerWidth;viewHeight=innerHeight;}
  return (phase,camera)=>{
    if(phase>=1){
      if(!layer.hidden){layer.hidden=true;width=0;}
      return;
    }
    layer.hidden=false;
    if(!width||viewWidth!==innerWidth||viewHeight!==innerHeight)measure();
    const t=ease((phase-.69)/.275),fade=ease((phase-.907)/.087);
    const w=innerWidth*.5,h=innerHeight*.5;
    screen.hook.getWorldPosition(ctr);screen.panel.getWorldQuaternion(rotation);
    u.set(screen.width*.5,0,0).applyQuaternion(rotation).add(ctr).project(camera);
    v.set(0,-screen.height*.5,0).applyQuaternion(rotation).add(ctr).project(camera);
    ctr.project(camera);u.sub(ctr);v.sub(ctr);
    const ax=(u.x*2*w/width)*t+1-t,ay=-u.y*2*h/width*t;
    const bx=v.x*2*w/height*t,by=-v.y*2*h/height*t+1-t;
    const x=ctr.x*w*t,y=-ctr.y*h*t;
    face.style.transform='translate3d(-50%,-50%,0) matrix('+[ax,ay,bx,by,x,y].join(',')+')';
    face.style.opacity=1-fade;
    layer.style.setProperty('--leader',1-ease((phase-.695)/.17));
    layer.style.backgroundColor='rgba(13,18,25,'+(1-ease((phase-.765)/.194))+')';
  };
}
