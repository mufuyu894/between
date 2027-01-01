// The dial transmits wheel intent to the film, not straight to its clock.
// A large inertial packet can never skip a receiver or release the camera
// before the last picture has actually been displayed.

// The 08.7 edit runs for 70% of its original duration. A notched wheel
// still advances one clean stop per click. Reduce the number of stops too,
// or a slow scroll would take just as much effort as before.
export const frames={phones:14,room:15,wall:20,cane:15};
export const seconds={phones:4.48,room:5.376,wall:7.56,cane:4.97};
export const hotelClock={hold:4.984,release:1.512};
export const relayClock={period:12.04,preroll:.252,footage:11.032,up:.3864,down:.84};
export const drizzleClock={duration:3.5,release:.952};

// Map the shorter scroll to the complete master. A cut lives halfway
// between two physical detents.
// A replay runs forward through the very same edit points.
const edits=[0,7.5,13.5,18.5,26];
const marks=edits.map((f,i)=>i===0?0:i===4?frames.room:Math.floor(f/26*frames.room)+.5);
export function roomPosition(progress){
  const u=progress*frames.room;
  let i=1;
  while(i<marks.length-1&&marks[i]<u)i++;
  const q=(u-marks[i-1])/(marks[i]-marks[i-1]);
  return (edits[i-1]+(edits[i]-edits[i-1])*q)/26;
}

const clip=(n,a,b)=>Math.min(b,Math.max(a,n));

// Measure real travel BEFORE the notched wheel is scaled to the film.
// A single packet (including a coalesced fling) or a trackpad's rebound
// cannot end a take. No checks or latency on the free rail.
export function makeBrake(){
  let last=-Infinity,dir=0,travel=0,finger=false,peak=0;
  function reset(){last=-Infinity;travel=dir=peak=0;}
  function push(px,now=performance.now(),touch=false){
    if(!Number.isFinite(px)||Math.abs(px)<.35)return false;
    if(touch!==finger||now-last>380||now<last||dir!==Math.sign(px))reset();
    const distance=Math.abs(px),gap=now-last;
    last=now;finger=touch;dir=Math.sign(px);
    // A single trackpad flick can produce many shrinking packets. Do not
    // treat its inertial tail as a second pull, even if the sum is large.
    if(!touch&&gap<48&&distance<peak*.78){peak=distance;travel=0;return false;}
    peak=gap<48?Math.max(peak,distance):distance;
    // Touch uses the actual finger displacement and resets on lift.
    travel+=touch?distance:Math.min(108,distance);
    if(travel<(touch?62:196))return false;
    reset();return true;
  }
  return {reset,push};
}

export function makeShuttle(stations,order,reduced){
  const list=order.filter(key=>Object.hasOwn(frames,key)).map(key=>({key,y:stations[key].y,n:frames[key]})).sort((a,b)=>a.y-b.y);
  // One visit belongs to this open document. Neither a camera flight nor
  // returning to the top resets it. An upward pass never books a visit.
  const seen=new Set(),brake=makeBrake();
  let held=null,want=0,film=0,replay=false;
  function drop(){brake.reset();held=null;want=film=0;replay=false;}
  function skip(){const active=!!held;drop();return active;}
  function fresh(key){return !seen.has(key);}
  function engage(stop,automatic=false){
    brake.reset();seen.add(stop.key);
    held=stop;replay=automatic;film=want=0;
  }
  function arm(key,automatic=false){
    drop();
    if(!automatic&&(reduced||!fresh(key)))return;
    const stop=list.find(s=>s.key===key);
    if(stop)engage(stop,automatic);
  }
  function move(y,dy,pixels,side=0,input){
    if(!dy)return y;
    if(held&&Math.abs(y-held.y)>.09)drop();
    if(replay||dy<0||reduced){
      if(held&&!input?.direct&&!brake.push(input?.raw??pixels,input?.time,input?.touch))return held.y;
      drop();return y+dy;
    }
    if(Math.abs(input?.raw??pixels)>.35)brake.reset();
    if(!held&&Math.abs(side)<.84){
      const stop=list.find(s=>fresh(s.key)&&s.y>=y-1e-6&&s.y<=y+dy);
      if(stop){engage(stop);return stop.y;}
    }
    if(!held)return y+dy;
    // Coalesce high-rate trackpad events while preserving fractional motion.
    const intent=Math.min(Math.abs(pixels)/86,3);
    want=Math.min(want+intent,film+3.1,held.n);
    return held.y;
  }
  function tick(dt,y){
    if(!held||Math.abs(y-held.y)>.105)return;
    const elapsed=clip(dt,0,.09);
    const max=held.n/seconds[held.key]*elapsed;
    const goal=Math.round(want);
    // The last frame is already blank. Let the exposure finish the fade
    // at the replay rate, without a second ease-out on the pinned rail.
    if(replay||goal===held.n){
      film=Math.min(held.n,film+max);
    }else{
      const delta=goal-film;
      if(delta<=0)return;
      film=delta<.018?goal:film+Math.min(delta,max,delta*(1-Math.exp(-elapsed*19)));
    }
    if(film>=held.n)drop();
  }
  function read(){
    return held?{key:held.key,n:held.n,frame:Math.round(film),p:film/held.n,y:held.y,target:replay?held.n:Math.round(want),replay}:null;
  }
  // An early press runs the remaining frames without restarting the cue.
  function finish(key){if(held?.key===key)want=held.n;}
  return {move,arm,finish,release:brake.reset,clear:drop,skip,tick,read,fresh,
    visits:()=>[...seen],reduce(value){reduced=value;drop()},get pinned(){return !!held}};
}
