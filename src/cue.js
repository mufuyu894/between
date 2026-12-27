import * as T from 'three';
// A decaying motion term is superimposed on the saved stationary lens.
export function createOptics(settings,reduced){
  const old=new T.Vector3();let ready=false,motion=0,mouse=0;
  const optics={...settings.lens,bend:0};
  return {optics,
    pointer(delta){mouse=Math.min(1,mouse+delta*2.7);},
    reset(){motion=mouse=0;ready=false;},
    update(dt,camera,inside,disabled){
      const c=settings.show;
      const speed=ready?old.distanceTo(camera.position)/Math.max(dt,.008):0;
      old.copy(camera.position);ready=true;
      const cue=Math.min(1,Math.sin(inside*Math.PI)*.96+Math.min(1,speed*.26)*.77+mouse*.37);
      motion+=(cue-motion)*(1-Math.exp(-dt*(motion<cue?11:5.4)));
      mouse*=Math.exp(-dt*7.2);
      if(reduced||!c.optics||disabled||motion<.0004)motion=0;
      Object.assign(optics,settings.lens);
      // Film fringe may react to motion. Focal geometry stays fixed on the rail.
      optics.bend=inside>0?motion*c.curve*Math.sin(inside*Math.PI):0;
      optics.dispersion+=motion*c.fringe;
    },
    state:()=>({motion,bend:optics.bend,dispersion:optics.dispersion})
  };
}
