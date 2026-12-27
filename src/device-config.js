import {bindings,records,programmes,numberOf} from './content/catalog.js';
import {owners} from './stack-layout.js';
// Placement IDs configure behavior independently of the shared cabinet models.
export const primaryId='main-crt';

export const contents={
  'dubbing':{
    title:'A recording of a recording',index:'SPOOL 03 / DUPLICATE',
    intro:'Two reels, one constant tape speed. The smaller pack has to turn faster.',
    image:'carrier-study.png',imageAlt:'An overlapping pair of carrier signals',
    blocks:[{name:'The test',text:'Watch the supply and take-up spools above ECHO. Stop the transport and the two meters fall back to their rests.'}],
  },
  'band-pass':{
    title:'Between stations',index:'FM 87.6 / LOG 04',
    intro:'A low signal from the western ridge. The test receiver shares a bus with the oscilloscope.',
    image:'field-still.jpg',imageAlt:'Evening turbines above the roofline',
    blocks:[{name:'On air',text:'Close this note, tune the receiver and watch the green trace change. Tune again for silence.'}],
  },
  'master-card':{
    title:'Last transfer',index:'MASTER / CUE 06',
    intro:'The last copy keeps a little of the room around the signal.',
    film:'field',image:'field-still.jpg',
    blocks:[{name:'Tail',text:'End of tape. Return to the stack to play the transfer again.'}],
  },
  'field-01':{
    title:'Field recording 01',index:'CH.00 / MOTION',
    image:'field-still.jpg',film:'field',
  },
  'guestroom-record':{
    title:'Guestroom record',index:'FILE 404 / FIELD NOTES',
    intro:'A record of small changes in a room that appears to stay the same.',
    image:'field-still.jpg',imageAlt:'Still from the tower’s field recording',
    film:'field',
    blocks:[
      {name:'01 / The room',text:'A familiar room repeats with one detail changed.'},
      {name:'02 / The signal',text:'The original field clip also feeds CRTs in the tower. The images in the archive and on the tubes use the same recording at different scales.'},
      {name:'03 / The surface',text:'The machinery continues running behind this record.'},
    ],
  },
  'room-scan':{
    title:'Room 404 / Frame study',index:'CH.04 / STILL FRAME',
    image:'room-study.png',imageAlt:'An amber diagram showing a door inside concentric floor-plan outlines',
  },
  'carrier-record':{
    title:'Carrier / Phase study',index:'CH.17 / SIGNAL STUDY',
    image:'carrier-study.png',imageAlt:'A line drawing of overlapping signals on a dark green chart',
  },
  'tape-sleeve':{
    title:'Tape B / Splice log',index:'REEL B / SIDE TWO',
    intro:'A hand-cut loop, copied twice. The 18-second join is the cleanest point for a return.',
    image:'room-study.png',imageAlt:'Amber diagram from the splice log',
    blocks:[
      {name:'A / Lead-in',text:'Run the transport past the first cue before opening the return channel.'},
      {name:'B / Leader',text:'Leave enough headroom for the mechanical click at the splice.'},
    ],
  },
  'tuner-log':{
    title:'Field receiver / Band notes',index:'LAB A / 17',
    intro:'Notes on the shift from noise to a stable carrier.',
    image:'carrier-study.png',imageAlt:'Green signal diagram from the receiver log',
    blocks:[{name:'Calibration',text:'The low carrier is intentionally quiet. Compare it against the neighboring oscilloscope.'}],
  },
};

const screen=(target,framingScale=1)=>({type:'screen-enter',label:'ENTER',target,camera:{framingScale,durationScale:1,glitchScale:1}});
const overlay=target=>({type:'overlay',label:'VIEW FILE',target,overlay:{size:'record'}});
const channel=(...channels)=>({type:'channel',label:'TUNE',channels,animation:{duration:.32,strength:.82}});
const action=(label,activeLabel,preset,options={})=>({type:'action',label,activeLabel,animation:{preset,...options}});
const reel=(phase,rate,brass,links=[])=>({
  ...action('PLAY','PAUSE','reel'),idle:true,mechanism:{kind:'reel',phase,rate,brass},links
});
const tuner=(frequency,scope,phase,rate)=>({
  ...action('RECEIVE','MUTE','tuner',{travel:.69}),mechanism:{kind:'tuning',phase},
  sound:{frequency,gain:.037,wave:'sine',pulse:rate},
  links:[{id:scope,effect:'trace',rate}]
});
const transport=id=>({...action('PLAY','PAUSE','transport'),links:[{id,effect:'transport'}]});
const passive={
  'mid-sound-tall':{kind:'speaker',source:'mid-wedge-sound',phase:3.4},
  'audio-east':{kind:'speaker',source:'reel-east',phase:7.2},
  'air-driver':{kind:'speaker',source:'air-tuner',phase:10.8},
  'vault-bass':{kind:'speaker',source:'vault-reel',phase:2.22},
  'relay-vu':{kind:'vu',source:'reel-east',phase:4.5,rate:1.46},
  'low-center-support':{kind:'vu',phase:2.6,rate:.925},
  'port-under':{kind:'vu',phase:15.9,rate:1.22},
  'return-loop':{kind:'reel',phase:45.5,rate:.73,brass:true},
};
export const interactionOverrides={
  'field-glass-11':screen('field-01',.97),
  'field-glass-00':channel('program','bars','snow','off'),
  'field-west-screen':screen('carrier-record',.94),
  'field-dial':tuner(130.81,'field-scope',5.1,1.62),
  'field-reel':reel(21,.87,true),
  'field-file':overlay('tape-sleeve'),
  'west-record':overlay('band-pass'),
  'west-transfer':transport('west-playback'),
  'field-bottom-screen':channel('four','meter','off','wave'),
  'field-spin':reel(73,1.07,false),
  'link-screen':channel('red','bars','index','off'),
  'east-sweep':channel('wave','red','bars','off'),
  'east-machine':reel(28.5,1.08,false),
  'under-404-radio':{...action('SEND PULSE','RESET','relay'),route:'start',mechanism:{kind:'tuning',phase:14.6}},
  'echo-base':{...action('SEND PULSE','RESET','relay'),route:'echo',mechanism:{kind:'tuning',phase:3.1}},

  'main-boom':reel(14.3,.86,false),
  'mid-wedge-sound':{...action('PLAY','PAUSE','vu'),idle:true,mechanism:{kind:'vu',phase:32,rate:.789}},
  'low-center-radio':{...action('TUNE','RESET','tuner',{travel:.61}),mechanism:{kind:'tuning',phase:9}},
  'reel-east':reel(39.56,1.19,true,[{id:'echo-index',effect:'trace',rate:1.45}]),
  'echo-master':screen('carrier-record',.97),
  'echo-log':overlay('dubbing'),
  'east-pocket':overlay('tape-sleeve'),
  'east-transport':transport('east-colour'),
  'air-tuner':tuner(146.83,'air-scope',1.44,2.25),
  'air-carrier':screen('field-01'),
  'air-vcr':transport('air-matrix'),
  'cue-log':overlay('band-pass'),
  'vault-screen':overlay('dubbing'),
  'vault-line':channel('meter','red','program','index'),
  'vault-reel':reel(95.27,1.01,false,[{id:'air-meter',effect:'meter',travel:.48}]),
  'vault-monitor':channel('snow','bars','echo','off'),
  'master-vcr':transport('splice-bars'),
  'end-right-rx':tuner(196,'end-right',5.32,1.57),
  'final-tape':overlay('master-card'),
  'terminal':screen('field-01',.96),
  'main-crt':screen('field-01'),
  'archive-crt':overlay('guestroom-record'),
  'large-404':screen('room-scan',.96),
  'low-center-crt':screen('carrier-record',.94),
  'splice-tape':overlay('tape-sleeve'),
  'field-notes-radio':overlay('tuner-log'),
  'channel-crt':channel('number','bars','program','wave'),
  'middle-low-right':channel('bars','meter','snow','off'),
  'mid-left-monitor':channel('off','wave','program'),
  'low-right-scope':channel('wave','meter','bars'),
  'play-deck':{
    ...action('PLAY','PAUSE','transport'),
    links:[{id:'archive-film',effect:'transport'},{id:'meter-console',effect:'meter',travel:.30}],
  },
  'meter-console':action('TEST','RESET','needle',{travel:.47}),
  'tune-radio':{mechanism:{kind:'tuning',phase:6.13},
    ...action('RECEIVE','MUTE','tuner',{travel:.55}),
    sound:{frequency:164,gain:.045,wave:'sine'},
    links:[{id:'scope-crt',effect:'trace',rate:1.8}],
  },
  'mid-left-tape':{
    ...action('PLAY','STOP','status'),
    sound:{frequency:110,gain:.035,wave:'triangle'},
  },
  'low-right-amp':action('PLAY','STOP','transport'),
  'low-right-radio':action('TEST BAND','RESET','tuner',{travel:.46}),
};

Object.assign(contents,records,programmes);
// Keep passive hardware, local animations and incoming signals intact.
// Each visible receiver has at most one click action, including its knobs.
const passiveControls=new Set([
  'main-boom','tune-radio','meter-console','east-sweep',
  'field-reel','mid-wedge-sound','mid-left-monitor','middle-low-right',
  'field-spin','west-record','link-screen','east-machine',
  'low-right-amp','low-center-radio','low-right-radio','low-right-scope',
  'echo-log','air-tuner','vault-monitor','vault-line','vault-reel',
  'master-vcr','splice-meter','end-right-rx','field-bottom-screen',
]);
export function configureDevice(id,model,screen){
  const configured=interactionOverrides[id];
  const linked=bindings[id],project=linked?.project??owners.get(id)??'ambient';
  const config={id,model,screen,project,number:numberOf(project),title:programmes[project]?.title,
    mechanism:passive[id],enabled:Boolean(configured||linked?.type),type:'none',label:'',...configured,...linked};
  if(passiveControls.has(id))config.enabled=false;
  return config;
}

export function needsHardware(id,kind){
  return kind==='radio'||((kind==='deck'||kind==='tape')&&(bindings[id]?.type??interactionOverrides[id]?.type)==='action');
}
