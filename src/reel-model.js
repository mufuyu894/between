import * as T from 'three';

// cine8.glb uses metres, with the spindle axes along local X. The stock feed
// is wound to 71 mm, but the supplied take-up reel and return path are empty.
const supply=.071, take=.0415, guide=.0113, tau=2*Math.PI;

function returnPath(takeup,strip){
  // Run the leader from just inside the film gate to a true tangent on the
  // receiving pack, then wrap the exposed edge. The ribbon itself stays put.
  const gateY=.080-takeup.position.y, gateZ=.004-takeup.position.z;
  const angle=Math.atan2(gateY,gateZ)-Math.acos(take/Math.hypot(gateY,gateZ));
  const vertices=[],tex=[],indices=[];
  let length=0;
  function row(y,z){
    const i=vertices.length/3;
    if(i){
      length+=Math.hypot(y-vertices[3*i-2],z-vertices[3*i-1]);
      indices.push(i-2,i-1,i,i,i-1,i+1);
    }
    vertices.push(-.00395,y,z,.00395,y,z);
    // Same narrow perforated strip in the repeating film atlas as the feed.
    tex.push(.0001,length/.60,.01335,length/.60);
  }
  row(gateY,gateZ);
  for(let j=0;j<=48;j++){
    const a=angle-j*tau/48;
    row(take*Math.sin(a),take*Math.cos(a));
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const path=new T.Mesh(geo,strip.material);
  path.name='8mm return leader';
  path.position.copy(takeup.position);
  path.castShadow=path.receiveShadow=true;
  return path;
}

export function makeReels(device){
  if(!device)return null;
  const part=suffix=>device.cabinet.getObjectByName('filmstrip_projector_8mm_'+suffix);
  const feed=part('spool_feed'),takeup=part('spool_takeup'),roller=part('feed_roller');
  const pack=part('01_film_side'),strip=part('film');
  if(!feed||!takeup||!roller||!pack||!strip)return null;

  // Keep the original materials, axle locations and UVs of both spools.
  const coil=pack.clone();
  coil.name='8mm take-up film';
  coil.position.copy(takeup.position);
  coil.scale.set(1,take/supply,take/supply);
  const leader=returnPath(takeup,strip);
  takeup.parent.add(coil,leader);
  device.pickMeshes.push(coil,leader);
  // Trace the two outer flanges, including the open take-up reel. These
  // discs exist only on the ink pass and never enter picking or lighting.
  device.reelMeshes=[feed,takeup].map(spool=>{
    const geo=spool.geometry;
    geo.computeBoundingBox();
    const span=geo.boundingBox.getSize(new T.Vector3());
    const disc=new T.Mesh(new T.CylinderGeometry(1,1,1,64),spool.material);
    disc.rotation.z=Math.PI/2;
    disc.scale.set(span.y/2,span.x,span.z/2);
    geo.boundingBox.getCenter(disc.position);
    disc.layers.disableAll();spool.add(disc);disc.updateMatrixWorld(true);
    return disc;
  });
  device.movingMount=true;

  // Only scroll the strip's perforations. Rotating the entire film mesh
  // would pull the loose end out of the gate and through the chassis.
  strip.geometry=strip.geometry.clone();
  const ribbons=[strip,leader].map(mesh=>{
    const uv=mesh.geometry.getAttribute('uv');
    (uv.data??uv).setUsage(T.DynamicDrawUsage); // The GLB has interleaved attributes.
    return {uv,v:Float32Array.from({length:uv.count},(_,i)=>uv.getY(i))};
  });

  // The tower freezes static transforms after assembly. Update only these
  // moving nodes, including the raycast matrices, even between render ticks.
  function spin(mesh,angle){
    mesh.rotation.x=angle;
    mesh.updateMatrix();
    mesh.updateMatrixWorld(true);
  }
  let current;
  function wind(turns){
    if(current===turns||!Number.isFinite(turns))return;
    current=turns;
    const angle=turns*tau, travel=angle*supply;
    spin(feed,angle);
    spin(pack,angle);
    spin(takeup,travel/take);
    spin(coil,travel/take);
    spin(roller,-travel/guide);
    const offset=(travel/.60)%1;
    for(const {uv,v} of ribbons){
      for(let i=0;i<v.length;i++)uv.setY(i,v[i]-offset);
      uv.needsUpdate=true;
    }
  }
  wind(0);
  leader.updateMatrixWorld(true);
  return {feed,takeup,wind};
}
