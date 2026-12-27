import {asset} from './assets.js';

// Tiny non-musical Foley cues, built only on a deliberate click. No microphone,
// unlock-on-scroll or music. The hive is an excerpt of the Headphones field take.
export function soundPairs(){
  let context,master,air,voice=null,clip,load,track='',fault='';
  function stop(){
    track='';
    if(!voice)return;
    const now=context.currentTime,v=voice;
    voice=null;
    v.bus.gain.cancelScheduledValues(now);
    v.bus.gain.setTargetAtTime(.00001,now,.018);
    v.nodes.forEach(s=>{try{s.stop(now+.088)}catch{}});
    setTimeout(()=>v.bus.disconnect(),140);
  }
  function unlock(){
    if(!context){
      context=new AudioContext();
      master=context.createGain();master.gain.value=.47;master.connect(context.destination);
      air=context.createBuffer(1,Math.floor(context.sampleRate*5.85),context.sampleRate);
      const samples=air.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1;
    }
    if(context.state==='suspended')context.resume().catch(()=>{fault='suspended'});
  }
  function play(key){
    stop();
    try{unlock()}catch{fault='no audio';return}
    track=key;
    const start=context.currentTime+.013;
    const bus=context.createGain();bus.connect(master);
    const v=voice={bus,nodes:[]};
    function out(source,t,duration,level,input=source,onset=.017){
      const gain=context.createGain();
      const at=start+t;
      gain.gain.value=.00001;
      gain.gain.setValueAtTime(.00001,at);
      gain.gain.exponentialRampToValueAtTime(level,at+onset);
      gain.gain.setTargetAtTime(.00001,at+duration*.71,duration*.089);
      input.connect(gain).connect(bus);
      source.start(at);source.stop(at+duration+.025);v.nodes.push(source);return gain.gain;
    }
    function rush(t,d,dB,hz,end,width=.83){
      const src=context.createBufferSource(),filter=context.createBiquadFilter();
      src.buffer=air;filter.type='bandpass';filter.Q.value=width;
      filter.frequency.setValueAtTime(hz,start+t);filter.frequency.exponentialRampToValueAtTime(end,start+t+d);
      src.connect(filter);out(src,t,d,dB,filter,Math.min(.084,d*.27));
    }
    function thump(t,a,f,q,span=.19,shape='sine'){
      const src=context.createOscillator();src.type=shape;
      src.frequency.setValueAtTime(f,start+t);src.frequency.exponentialRampToValueAtTime(q,start+t+span);
      out(src,t,span,a,src,.008);
    }
    if(key==='rain'){
      rush(0,.53,.23,6800,4400);rush(.32,5.25,.28,4200,1600,.55);
      for(let i=0;i<138;i++){
        const t=.018+i*.038;
        rush(t,.025+.03*(i%3),.14+.06*Math.cos(i),2800+1200*Math.sin(7*i),620,1.7);
        if(i>14&&i%5===1)thump(t,.047,480+146*(i%7),244,.055);
      }
    }
    if(key==='grass'){
      rush(0,.27,.63,440,2150);thump(.15,.063,282,103,.14,'triangle');
      for(let j=0;j<33;j++)rush(.27+j*.148,.41,.094+.082*Math.pow(Math.sin(j*.5),2),930+431*Math.sin(j*11),4700,1.26);
      rush(.44,5.16,.18,980,546);
    }
    if(key==='heart'){
      rush(.01,.28,.38,320,1820);rush(.126,.4,.24,2370,270);
      for(let j=0;j<7;j++){
        const t=.56+j*.79;
        thump(t,.67,119,47,.173);thump(t+.178,.42,134,61,.112);
        rush(t,.144,.53,214,88,1.61);rush(t+.178,.12,.36,201,93,1.61);
      }
    }
    if(key==='hive'){
      thump(.0,.13,103,168,.51,'triangle');rush(0,.65,.147,1582,193);
      rush(.16,.54,.061,4700,622);
      const begin=buffer=>{
        if(v!==voice)return;
        const t=Math.max(.21,context.currentTime-start);
        if(t>=5.12)return;
        const src=context.createBufferSource();src.buffer=buffer;src.loop=true;
        let peak=.012;
        for(const x of buffer.getChannelData(0))peak=Math.max(peak,Math.abs(x));
        out(src,t,5.62-t,Math.min(5,.87/peak),src,.204);
      };
      if(clip)begin(clip);
      else{
        load??=fetch(asset('content/transitions/hive.wav')).then(res=>res.arrayBuffer())
          .then(b=>context.decodeAudioData(b)).then(data=>clip=data);
        load.then(begin).catch(()=>{load=null;fault='hive.wav'});
      }
    }
  }
  return {play,stop,inspect:()=>({track,fault,bee:!!clip,available:context?.state??'untouched'})};
}
