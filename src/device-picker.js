import {rayScale} from './optical-map.js';
import * as T from 'three';

// Broad phase takes place against the same cabinets used for display. The
// narrow phase ranks rendered meshes, including decorative occluders.
export function createDevicePicker(devices,blockers,prints=[]){
  const candidates=[
    ...[...devices.values()].map(d=>({id:d.id,bounds:d.bounds,meshes:d.pickMeshes})),
    ...prints.map(d=>({id:d.id,bounds:d.bounds,meshes:d.pickMeshes,root:d.cabinet})),
    ...blockers.map(b=>({id:null,bounds:b.bounds,meshes:[b.mesh]})),
  ];
  const raycaster=new T.Raycaster();
  const sample=new T.Vector2(),hitBox=new T.Vector3();
  const nearby=[],hits=[];
  return function pick(pointer,camera,lens,glass){
    if(glass)glass.set(-1,-1);
    const correction=rayScale(pointer,camera.aspect,lens);
    sample.copy(pointer).multiplyScalar(correction);
    raycaster.setFromCamera(sample,camera);
    const ray=raycaster.ray;
    nearby.length=0;
    for(const candidate of candidates){
      if(candidate.root&&!candidate.root.visible)continue;
      if(ray.intersectBox(candidate.bounds,hitBox)){
        const distance=candidate.bounds.containsPoint(ray.origin)?0:hitBox.distanceToSquared(ray.origin);
        nearby.push({candidate,distance});
      }
    }
    nearby.sort((a,b)=>a.distance-b.distance);
    let nearest=null,depth=Infinity;
    for(const {candidate,distance} of nearby){
      if(distance>depth*depth)break;
      hits.length=0;
      raycaster.intersectObjects(candidate.meshes,false,hits);
      const hit=hits[0];
      if(!hit||hit.distance>=depth)continue;
      nearest=candidate.id;depth=hit.distance;
    }
    // The receiver case can win the first hit. Never select a glass panel
    // through a different cabinet, but intersect the actual curved UV mesh.
    const screen=glass&&devices.get(nearest)?.screen;
    if(screen){
      hits.length=0;
      raycaster.intersectObject(screen.panel,false,hits);
      if(hits[0]?.uv&&hits[0].distance<=depth+.012)glass.copy(hits[0].uv);
    }
    return nearest;
  };
}
