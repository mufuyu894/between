// The stud stays behind on the original cabinet when the prop is lifted.
export function installHooks(T,tower,devices){
  const brass=new T.MeshStandardMaterial({color:0xb99154,metalness:.56,roughness:.38});
  const rubber=new T.MeshStandardMaterial({color:0x271d19,roughness:.7});
  const v=(...p)=>new T.Vector3(...p);
  const peg=(a,b,r,mat=brass)=>{
    const n=new T.Mesh(new T.CylinderGeometry(r,r,a.distanceTo(b),16),mat);
    n.position.lerpVectors(a,b,.5);
    n.quaternion.setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize());
    n.castShadow=n.receiveShadow=true;tower.add(n);
  };
  for(const id of ['hotel-key','studio-phones']){
    const item=devices.get(id);if(!item)continue;
    const key=id==='hotel-key',w=item.scale[0];
    // Local origin is at bottom centre of the front plane of each object.
    const center=item.cabinet.localToWorld(v(-.025,key?1.2:.987,key?-.133:-.205).multiplyScalar(w));
    const shaft=key?.009:.022,depth=key?.073:.133;
    const base=center.clone();base.z=key?.758:.844;
    const hotel=devices.get('large-404');
    if(key&&hotel?.config.model==='hotel81'){
      const stud=hotel.cabinet.worldToLocal(center.clone());
      stud.z=-.078*hotel.scale[0];
      base.copy(hotel.cabinet.localToWorld(stud));
    }
    if(!key){
      const panel=devices.get('field-west-screen').bounds;
      const anchor=base.clone();anchor.x=panel.min.x+.105;
      peg(anchor,base,shaft,rubber);
      peg(anchor,anchor.clone().add(v(-.057,0,0)),shaft*1.65);
    }
    const tip=center.clone().add(v(0,0,depth));
    peg(base,tip,shaft,key?brass:rubber);
    if(key)peg(base,base.clone().add(v(0,0,.06)),.022);
    peg(tip,tip.clone().add(v(0,0,.018)),shaft*1.49);
  }
}
