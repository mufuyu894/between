// Local clearances for the fitted 06.3 installation. All featured screens and station
// cameras retain their poses. Keep the original seam logic for alternate catalogues.
export const fittedRoute = 'home/phones/room/wall/cane/about';
export function seatInstallation(placements,bearings,route){
  if(route.join('/')!==fittedRoute)return;
  const index=new Map(placements.map(row=>[row[0],row]));
  function size(id,height,depth=1){
    const row=index.get(id);
    row[10]=[height,depth];
  }
  // Clear the arcade runners, including the raised front rim of the small CRT.
  size('join-phones-room-1',.864);
  size('room-bias',.907);
  index.get('room-bias')[4]+=.068;
  // Spread the weight of the tape index terminal across the chassis instead of
  // a row of switches. Keep the reels circular and their physical controls intact.
  const reel=index.get('return-loop');
  reel[4]=-.115;reel[5]-=.096;reel[6]=.572;
  const end=index.get('loop-bottom');
  end[5]-=.18;end[6]=.593;end[7]=-.025;
  index.get('fill-24')[5]+=.032;
  // The cassette now ties into the projector stand's front plane at z=.216.
  // Keep the original near end, and stop the pin at the new column.
  const tape=bearings['low-case'];
  const pins=tape.pins.map(pin=>pin.slice());
  pins[1][2]=-.0865;
  pins[1][4]=.115;
  bearings['low-case']={...tape,pins};

  // These mounts use the measured runners in seat-parts.js in lieu of the old feet.
  const seats={
    'shim-tight-fit-speaker':['field-am'],
    'field-west-screen':['join-phones-room-1','mid-far-number'],
    'low-left-screen':['low-left-deck'],'lower-line-receiver':['low-left-deck'],
    'west-sleeve':['low-left-deck'],'low-right-red':['low-right-amp'],
    'echo-base':['air-scope'],'terminal':['return-loop'],
    'fill-24':['return-loop'],'return-loop':['loop-bottom']
  };
  for(const [id,on] of Object.entries(seats)){
    const {pins}=bearings[id];
    bearings[id]={fit:'fitted support',on,pins,gap:0};
  }
  // These keep their original feet and gain an additional support.
  for(const [id,other] of [
    ['field-scope','west-playback'],['west-transfer','pickup-one'],
    ['low-left-crt','low-left-crt-tail'],['echo-log','air-driver'],
    ['air-vcr','vault-line'],['air-vcr','air-matrix'],['fill-12','air-matrix'],
    ['vault-reel','splice-meter'],['splice-meter','master-vcr']
  ]){
    const mount=bearings[id];
    bearings[id]={...mount,on:[...mount.on,other]};
  }
}
