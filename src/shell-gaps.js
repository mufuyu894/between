// The portable CRT has an open Wood_Vinyl rim. This lid follows its twelve
// corner points in the source GLB, relative to the front/lower mount datum.
const outline=[
  [-.298,-.020],[-.30648528,-.01648528],[-.310,-.008],[-.310,.238],
  [-.30648528,.24648528],[-.298,.250],[.298,.250],[.30648528,.24648528],
  [.310,.238],[.310,-.008],[.30648528,-.01648528],[.298,-.020]
];
export const miniLid=outline.map(([x,z])=>[x/.62,.808,(z-.2891)/.62]);
let lidGeometry,lidMaterial;
export function fitMiniLid(T,cabinet,width,shape=[1,1]){
  if(!lidGeometry){
    const positions=[];
    for(let i=1;i<miniLid.length-1;i++)positions.push(...miniLid[0],...miniLid[i],...miniLid[i+1]);
    lidGeometry=new T.BufferGeometry();
    lidGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    lidGeometry.computeVertexNormals();
    lidMaterial=new T.MeshStandardMaterial({color:0x493832,roughness:.79,metalness:.025,side:T.DoubleSide});
  }
  const lid=new T.Mesh(lidGeometry,lidMaterial);
  lid.name='Portable CRT · recessed laminate top';
  lid.scale.set(width,width*shape[0],width*shape[1]);
  cabinet.add(lid);
}

// Corrections for the default 06.3 route, in tower units. [lift, local Y scale].
// Preserve all X/Z pivots, principal receivers and the station seam distances.
// Above the opening, raise the two topmost sets together. Elsewhere recover
// clearance at thin cabinet edges locally without lifting the next station.
const adjustment={
  'above-channel':[0.103,1],
  'above-channel-small':[0.103,1],
  'right-over-film':[0.014,0.982],
  'right-rec':[0,0.988],
  'field-log':[0,0.956],
  'field-notes-radio':[0.045,0.937],
  'middle-low-right':[0,0.937],
  'middle-edge-left':[0,0.987],
  'west-record':[0.008,0.988],
  'low-left-crt':[0,0.967],
  'low-center-crt-last':[0,0.975],
  'echo-index':[0,0.958],
  'east-micro':[0,0.941],
  'air-matrix':[0,0.932],
  'splice-meter':[0,0.956],
  'end-right':[0,0.946],
  'port-return':[0,0.977],
  'low-left-deck':[0.024,1],
  'fill-19':[-0.0333,1],
  'fill-20':[-0.0299,1],
};
// Feet are fitted in world axes at the cabinet pivot. New pad centres were
// sampled vertically at the centre and rim against the two corrected shells.
// For backwards compatibility, bearing and patch retain the 06.1 grid estimate.
const contacts={
  'right-over-film':{"gap":0.0031,"pads":[[-0.282,0.00988,-0.633,0.035,0.04329],[-0.296,0.00959,-0.22,0.035,0.04275],[0.18,-0.00429,-0.591,0.035,0.02546],[0.152,-0.0041,-0.206,0.035,0.02553]]},
  'right-over-mini':{"gap":0.00295,"pads":[[0.241,-0.00935,-0.148,0.028,0.07678],[-0.242,-0.00999,-0.148,0.028,0.0275]]},
  'above-channel':{"gap":0.00255,"pads":[[-0.2608,0.0151,-0.14263,0.027,0.02131],[0.2608,-0.00354,-0.14263,0.027,0.01945]]},
  'above-channel-small':{"gap":0.00083,"pads":[[-0.239,-0.01005,-0.161,0.028,0.02913],[0.265,-0.00722,-0.175,0.028,0.07264]]},
  'tune-radio':{"gap":0.00265,"pads":[[-0.0284,0.00302,-0.12425,0.02556,0.01133],[0.2272,-0.00526,-0.1491,0.02556,0.01067]]},
  'right-rec':{"gap":0.00264,"pads":[[-0.206,0.02048,-0.218,0.035,0.01159]]},
  'field-log':{"gap":0.00297,"pads":[[-0.255,-0.00278,-0.14,0.028,0.02467],[0.214,0.00706,-0.14,0.028,0.02748]]},
  'middle-low-right':{"gap":0.0004},
  'field-notes-radio':{"gap":0.00252,"pads":[[-0.21476,0.00255,-0.16107,0.027,0.02428],[0.24544,0.01253,-0.16107,0.027,0.02775]]},
  'mid-left-tape':{"gap":0.00347,"pads":[[-0.161,-0.0053,-0.171,0.021,0.02674],[0.035,-0.00177,-0.164,0.021,0.0283]]},
  'mid-wedge-monitor':{"gap":0.00303,"pads":[[-0.25732,-0.00903,-0.16083,0.02675,0.02536],[0.14704,-0.00679,-0.16083,0.02675,0.01045]]},
  'join-phones-room-2':{"gap":0.00316,"pads":[[-0.29472,0.00515,-0.16118,0.027,0.0519],[0.29472,0.00412,-0.19341,0.027,0.03219]]},
  'middle-left-crt':{"gap":0.00307},
  'middle-edge-left':{"gap":0.00293,"pads":[[-0.252,0.00413,-0.167,0.035,0.0201],[0.175,0.0148,-0.195,0.035,0.01154]]},
  'west-record':{"gap":0.00273,"pads":[[-0.248,-0.01712,-0.09,0.028,0.03502],[0.186,0.00007,-0.076,0.028,0.04062]]},
  'low-center-radio':{"gap":0.00323,"pads":[[-0.3712,0.01603,-0.1624,0.027,0.01537],[0.3712,-0.01441,-0.203,0.027,0.01845]]},
  'low-center-crt-last':{"gap":0.00164,"pads":[[0.336,-0.01935,-0.22,0.035,0.0561],[-0.364,0.01643,-0.22,0.035,0.04465]]},
  'low-left-deck':{"gap":0.00282,"pads":[[-0.35744,-0.01995,-0.19548,0.027,0.07004],[0.35744,0.02012,-0.19548,0.027,0.03564]]},
  'low-left-crt':{"gap":0.00201,"pads":[[0.314,0.03462,-0.226,0.035,0.03202]]},
  'relay-vu':{"gap":0.00347,"pads":[[-0.3776,0.01502,-0.2065,0.027,0.02881],[0.3776,0.00222,-0.2065,0.027,0.0303]]},
  'audio-east':{"gap":0.00334,"pads":[[-0.19744,0.02711,-0.06479,0.02221,0.04253],[0.19744,-0.01118,-0.10798,0.02221,0.01137]]},
  'echo-index':{"gap":0.00202},
  'east-micro':{"gap":0.00265,"pads":[[-0.223,-0.00888,-0.153,0.035,0.07649],[0.267,-0.01198,-0.153,0.035,0.02619]]},
  'air-tuner':{"gap":0.00388,"pads":[[-0.344,-0.01954,-0.237,0.035,0.10767],[-0.351,-0.01974,-0.629,0.035,0.11067]]},
  'air-matrix':{"gap":0.00119},
  'vault-player':{"gap":0.00296,"pads":[[0.481,-0.05747,-0.156,0.035,0.14282],[0.467,0.00532,-0.604,0.035,0.01987],[-0.359,0.03245,-0.562,0.035,0.01325]]},
  'vault-bass':{"gap":0.004,"pads":[[-0.2528,-0.0119,-0.19355,0.027,0.0108],[0.2528,-0.00897,-0.2212,0.027,0.05026]]},
  'splice-meter':{"gap":0.00207},
  'end-left-rx':{"gap":0.00334,"pads":[[-0.35264,-0.00185,-0.23142,0.027,0.01562],[0.26448,0.00677,-0.19285,0.027,0.0181]]},
  'end-right':{"gap":0.00297,"pads":[[-0.374,0.02464,-0.22,0.035,0.02103],[0.333,-0.00125,-0.22,0.035,0.026]]},
  'port-return':{"gap":0.00248,"pads":[[-0.343,-0.00058,-0.201,0.035,0.03719],[0.308,0.00756,-0.201,0.035,0.03654]]},
  'fill-19':{"gap":0.00307,"pads":[[-0.08242,-0.00346,-0.16827,0.01236,0.00983]]},
  'fill-20':{"gap":0.00307},
};

export function applyShellGaps(placements,bearings){
  const ids=new Set(placements.map(r=>r[0]));
  // Do not apply these baked clearances against other programme seams.
  if(!['join-home-phones-0','join-phones-room-1','join-room-wall-0','join-wall-cane-0'].every(id=>ids.has(id)))return;
  for(const row of placements){
    const id=row[0],correction=adjustment[id];
    if(correction){
      const [lift,scale]=correction;
      row[5]+=lift;
      if(scale!==1){
        const [sy,sz]=row[10]||[1,1];
        row[10]=[sy*scale,sz];
      }
    }
    const update=contacts[id];
    if(!update)continue;
    const record={...bearings[id],...update};
    if(record.pads?.length&&record.fit==='direct')record.fit='shimmed';
    bearings[id]=record;
  }
}
