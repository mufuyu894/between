// Edit here. The ID of each screen and its linked equipment stays fixed when
// reordering. Use the same four project keys once each. Numbers follow the order.
export const order=['phones','room','wall','cane'];
// Relative to public/assets/. Keep null/empty fields empty until approved.
export const field='field-test.mp4', still='field-still.jpg', tone='content/calibration.wav';
const homeMedia=name=>'content/home/'+name;
const ch=name=>'content/channels/'+name;
const screenCRT={clarity:.9,lines:.94,snow:.67,power:.76};
const picture=(src,options={})=>({kind:'image',src,fit:'cover',crt:screenCRT,...options});
const clip=(name,poster,options={})=>({
  kind:'video',src:ch(name+'.mp4'),poster:ch(poster+'.jpg'),fit:'cover',fps:30,crt:screenCRT,...options
});
const caneSound={src:ch('cane.mp3'),gain:.92,loop:true,resume:true,meterScale:9};
// Frame the same film print locally on each glass surface. Each tuple is
// [centre X, centre Y, width] on the 854 × 480 source, before / after the cut.
// The four bottom apertures partition one continuous strip in capture order.
export const filmPrint={
  cut:172/30, // First matted frame, original 30 fps transfer starts at source frame 121.
  windows:{
    'low-center-crt':[[425,215,684],[294,230,278]],
    'low-left-crt-tail':[[107,327,213.5],[107,210,213.5]],
    'low-center-crt-last':[[320,327,213.5],[320,210,213.5]],
    'low-right-monitor':[[534,327,213.5],[534,210,213.5]],
    'relay-clock':[[747,327,213.5],[747,210,213.5]]
  }
};
export const programmes={
  home:{title:'BETWEEN',short:'Origin',main:'main-crt',art:'home',image:still,video:field,
    module:'index',tag:'BETWEEN',type:'Programme guide',accent:'#e5c29c'},
  phones:{title:'Put on Your Headphones and Collapse This World',short:'Headphones',main:'field-west-screen',
    art:'phones',tag:'BETWEEN',poster:ch('listen.jpg'),image:ch('study.jpg'),imageAlt:'Praat study / rain and frying',
    display:clip('listen','listen',{art:'coin-op',fit:'cover'}),
    video:ch('listen.mp4'),audio:ch('audition.wav'),module:'arcade',type:'Game / Sound',accent:'#ef976c',
    note:'Choose a scene or compare two recordings in the Sound Lab.'},
  room:{title:'404 Guestroom Rules',short:'Guestroom',main:'large-404',art:'room',tag:'BETWEEN',
    image:ch('floor-four.png'),alternate:ch('change.jpg'),imageAlt:'Guestroom corridor',video:ch('corridor.mp4'),
    module:'guestroom',type:'Game / Observation',accent:'#edb971',
    note:'Switch between inputs A and B to compare the same corridor. Watch the lights in the recording.'},
  wall:{title:'THE WALL',short:'The Wall',main:'low-center-crt',art:'wall',tag:'BETWEEN',
    poster:ch('table.jpg'),image:ch('four.jpg'),imageAlt:'Four figures at the table',video:ch('film.mp4'),
    module:'cinema',type:'Experimental film',accent:'#ebbb80',
    link:'https://pan.quark.cn/s/fefcccf23e7c',linkText:'Full film  ↗',
    note:'Two people sit across a table. Watch the space between them as the frame divides. This preview is silent.'},
  cane:{title:'THE EAR OF THE BLIND CANE',short:'Blind Cane',main:'echo-master',art:'cane',tag:'BETWEEN',
    display:{kind:'video',src:homeMedia('cane-journal.mp4'),poster:homeMedia('cane-journal.jpg'),fit:'cover',
      fps:24,art:'fieldRecording',crt:{...screenCRT,power:.72}},
    image:ch('body.jpg'),imageAlt:'Field recording with the cane',audio:caneSound.src,module:'listening',type:'Sound art',accent:'#a4c6a6',
    note:'Play the full sound piece. Use the tape deck above the screen to listen with the meters and speaker in view.'},
  about:{title:'Tape index',short:'Tape index',main:'terminal',art:'about',tag:'BETWEEN',module:'archive',type:'Archive',accent:'#e8ac73'}
};
export const numberOf=id=>id==='home'?'00':id==='about'?'05':!order.includes(id)?'–':String(order.indexOf(id)+1).padStart(2,'0');
// The programme guide keeps a separate short listening sample.
const frame=(id,description,kind='Game still')=>({image:homeMedia(id+'.jpg'),description,kind});
// Use normal looping. Only restart a decoded journal preview when its decoder
// has actually stalled (some WebKit builds stall on their first loop seek).
export function journalLoop(video){
  let timer=0,last=-1,rescued=false;
  const stop=()=>{clearInterval(timer);timer=0;};
  video.loop=true;
  video.addEventListener('pause',stop);
  video.addEventListener('playing',()=>{
    if(timer||video.paused)return;
    last=video.currentTime;
    timer=setInterval(()=>{
      if(video.paused||video.error||!video.isConnected){stop();return;}
      if(document.hidden)return;
      const now=video.currentTime;
      if(Math.abs(now-last)>.012){last=now;rescued=false;return;}
      if(rescued||video.duration<1||!Number.isFinite(video.duration))return;
      rescued=true;stop();
      video.load();video.play().catch(()=>{});
    },1150);
  });
}
export const previewURL=(video,path)=>path&&path.endsWith('-journal.mp4')&&video.canPlayType('video/webm; codecs="vp8"')?path.replace(/mp4$/,'webm'):path;
const journal=(id,description)=>({...frame(id+'-journal',description,'Video journal'),clip:homeMedia(id+'-journal.mp4')});
// Public work notes. "I" refers to the creator of each work, not the website tools.
export const workNotes={
  phones:'I built this game in Unity. A hiss can belong to a frying pan or to rain. Choosing a new source changes what you see.',
  room:'I made this game on my own. Compare two views of the same corridor and watch for a change in the light.',
  wall:'I made the film and worked with performers on screen. A dividing line cuts through a table the two characters share.',
  cane:'I made the sound work and recorded the walk. Another person filmed the third-person views. Listen for the cane moving from one surface to another.'
};
export const previews={
  phones:{name:'Headphones',genre:'Sound puzzle',frames:[
    frame('phones-listen','Listening mode'),frame('phones-choose','Sound selection'),
    frame('phones-calibrate','Calibration'),frame('phones-confirmed','The rain cloud'),
    frame('phones-meadow','Outside the clinic')]},
  room:{name:'404 Guestroom',genre:'Narrative puzzle',frames:[
    frame('room-reception','Reception'),frame('room-desk','The front desk'),
    frame('room-anomaly','The altered lobby'),frame('room-mirror','The mirror')]},
  wall:{name:'The Wall',genre:'Experimental film',frames:[
    {image:programmes.wall.poster,description:'Across the table',kind:'Film excerpt',clip:programmes.wall.video},frame('wall-title','Title sequence','Film still'),
    frame('wall-turn','Four figures','Film still'),frame('wall-double','The double','Film still')]},
  cane:{name:'Blind Cane',genre:'Sound art',audio:homeMedia('cane-excerpt.mp3'),frames:[
    journal('cane','Field recording'),frame('cane-stairs','Concrete stairs','Journal still')]}
};
export const records={
  'home-room':{title:programmes.room.title,index:'CH '+numberOf('room')+'  /  GAME STILL',approved:true,
    image:previews.room.frames[2].image,imageAlt:'The darkened hotel lobby in 404 Guestroom Rules',
    intro:'The front desk after the lights change.'},
  'listening':{title:'Rain and frying',imageFit:'contain',index:'HEADPHONES / LISTENING STUDY',approved:true,
    image:ch('study.jpg'),imageAlt:'Two Praat windows showing waveforms and spectrograms for rain and frying',
    intro:'Compare the two recordings in Praat. The upper traces show the changes in amplitude. The lower plots show how the sound spreads across frequencies.',
    audio:ch('audition.wav'),note:'Audio below is a short in-game sound from the clinic recording.'},
  'room-test':{title:'404 Guestroom Rules',index:'CCTV  /  HALLWAY',approved:true,
    image:ch('passage.jpg'),imageAlt:'Hotel corridor before the lights change',video:ch('corridor.mp4'),
    intro:'Watch the corridor, then compare the two stills on the centre monitor.'},
  'wall-test':{title:'Across the table',index:'THE WALL  /  VIDEO JOURNAL',approved:true,
    image:homeMedia('wall-journal.jpg'),imageAlt:'Production recording for The Wall',
    intro:'A production excerpt from the video journal. The central set and the four linked screens below share the finished film.',
    video:homeMedia('wall-journal.mp4')},
  'cane-test':{title:'Field recording',index:'BLIND CANE  /  RECORDING LOG',approved:true,
    image:ch('contact.jpg'),imageAlt:'The recording device in contact with grass',video:homeMedia('cane-journal.mp4'),
    intro:'The tip of the cane meets the ground. Listen to the full recording on the reel deck.'},
  'asset-test':{title:'Transmission notes',index:'STUDIO / TEST MEDIA',image:still,intro:'Media slot reserved for an additional project preview.'}
};
// Screen kind: plate, image, video or motion. Omit display for the physical
// receiver's native channel. Main receivers inherit each programme's title.
// Native mechanisms still live in device-config.js. These overrides win.
const main=(project,display)=>({project,enabled:true,type:'screen-enter',label:'ENTER',target:project,
  display:{kind:'plate',art:programmes[project].art,fit:'contain',crt:{lines:.84,snow:.6,clarity:.86},...(display??programmes[project].display)}});
const file=(project,target,label='VIEW FILE')=>({project,enabled:true,type:'overlay',label,target,overlay:{size:target==='listening'?'wide':'record'}});
const object=(project,title,side,track,deck,screen)=>({type:'inspect',enabled:true,project,label:'PICK UP',object:{title,side,track,deck,screen}});
// The picture on a device is independent of its role as an input.
const ambient=project=>({project,enabled:false,type:'none'});
const watch=project=>({project,enabled:true,type:'close-up',label:'WATCH'});
// Two independent moving feeds. CAM 01 is the only tuning set.
// 21 is cued by the VCR directly below it. All feeds still use the CRT shader.
const monitors={
  '00':picture(homeMedia('room-reception.jpg')), '01':picture(ch('stair.jpg')), '02':picture(ch('writing.jpg')),
  '10':picture(ch('guest.jpg')), '11':clip('corridor','passage',{fit:'contain'}), '12':picture(homeMedia('room-desk.jpg')),
  '20':picture(ch('bath.jpg')), '21':clip('set','screen',{controlled:true,fit:'contain'}), '22':picture(homeMedia('room-mirror.jpg'))
};
const cameraBank=Object.fromEntries(Object.entries(monitors).map(([key,input])=>[
  'field-glass-'+key,{project:'room',display:{...input,ident:'CAM 0'+(Number(key[0])*3+Number(key[1])+1)},
    ...(input.kind==='video'?watch('room'):key==='00'?{}:ambient('room'))}
]));
export const bindings={
  'studio-phones':{...object('phones','Monitor headphones'),label:'INSPECT'},
  'hotel-key':{...object('room','Key  /  404'),label:'INSPECT'},
  'film-disc':{...object('wall','The Wall  /  Final cut'),label:'INSPECT'},
  'hotel-horn':{enabled:true,project:'room',type:'action',label:'PLAY  78',activeLabel:'STOP',animation:{preset:'status'},
    record:'After Checkout',sound:{src:'content/records/after-checkout.m4a',sample:true,gain:.76,lead:.80}},
  'night-lp':{enabled:true,project:'about',type:'action',label:'PLAY  33⅓',activeLabel:'STOP',animation:{preset:'status'},
    record:'Windows Lit',sound:{src:'content/records/windows-lit.m4a',sample:true,gain:.79,lead:.80}},
  ...Object.fromEntries(Object.entries(programmes).map(([id,p])=>[p.main,{...main(id),onGlass:order.includes(id)}])),
  'field-west-screen':{...main('phones'),label:'PLAY GAME'},
  'large-404':{...main('room'),onGlass:true,label:'COMPARE'},
  'archive-index':{project:'home',enabled:true,type:'directory',display:{kind:'plate',art:'directory',crt:{clarity:1,lines:.82,snow:.44}},label:'PROJECTS'},
  'archive-film':{...ambient('phones'),display:picture(homeMedia('phones-meadow.jpg'),{
    deck:[homeMedia('phones-meadow.jpg'),ch('tree.jpg')],crt:{...screenCRT,power:.62}})},
  'archive-crt':{...ambient('room'),display:picture(previews.room.frames[0].image,{
    ident:'404',crt:{...screenCRT,power:.66}})},
  // Native wind farm and channel number on the two upper sets.
  'tune-radio':{project:'cane',label:'LISTEN',activeLabel:'MUTE',sound:{src:previews.cane.audio,gain:.86,loop:true}},
  'field-am':{project:'phones',display:{kind:'plate',art:'phones',crt:screenCRT}},
  'mid-wedge-monitor':{...ambient('phones'),display:picture(homeMedia('phones-confirmed.jpg'))},
  'field-notes-radio':{project:'phones',type:'action',label:'CAMP',activeLabel:'PAUSE',animation:{preset:'status'},sound:{src:'content/arcade/camp.flac',gain:.75,loop:true}},
  'field-log':{...ambient('phones'),display:picture(ch('selection.jpg'),{ident:'B   /   CAMP'})},
  'inside-right-screen':{...ambient('phones'),display:picture(ch('rain.jpg'),{
    pair:ch('fry.jpg'),labels:['RAIN','FRYING'],crt:{...screenCRT,power:.46}})},
  'field-dial':{project:'phones',label:'LISTEN',activeLabel:'PAUSE',sound:{src:ch('audition.wav'),gain:.94,loop:true,sample:true,meterScale:10},
    links:[{id:'field-scope',effect:'trace',rate:1.86},{id:'mid-wedge-sound',effect:'meter',travel:.36}]},
  'mid-left-tape':{project:'phones',label:'PLAY',activeLabel:'PAUSE',sound:{src:ch('meadow.wav'),gain:.8,loop:true,sample:true,meterScale:7},
    links:[{id:'field-scope',effect:'trace',rate:2.37}]},
  'middle-left-crt':{...ambient('room'),display:picture(ch('screen.jpg'),{ident:'ROOM TV'})},
  'west-record':{project:'room',type:'action',label:'TUNE',activeLabel:'MUTE',animation:{preset:'tuner'},sound:{src:'content/channels/meadow.wav',gain:.55,sample:true}},
  ...cameraBank,
  'east-transport':{label:'SLIDES',activeLabel:'HOLD'},
  'air-vcr':{label:'SLIDES',activeLabel:'HOLD'},
  'west-playback':{...ambient('room'),display:picture(ch('floor-four.png'),{deck:[ch('floor-four.png'),ch('change.jpg')],ident:'A / B'})},
  'west-transfer':{project:'room',links:[{id:'field-glass-21',effect:'transport'},{id:'west-playback',effect:'transport'}]},
  'low-left-crt':{...ambient('wall'),display:picture(homeMedia('wall-title.jpg'),{deck:[homeMedia('wall-title.jpg'),homeMedia('wall-double.jpg')],interval:7,fit:'contain'})},
  'low-right-snow':{project:'wall',type:'action',label:'WIND',projector:true,enabled:true},
  'low-right-number':{...ambient('wall'),display:picture(homeMedia('wall-turn.jpg'),{ident:'TAKE   03',aperture:[.69,.50,.418]})},
  'low-left-screen':{project:'wall',screen:'red'},
  'low-right-crt-tail':{project:'wall',screen:'off'},
  'low-right-red':{...watch('wall'),display:{kind:'video',src:records['wall-test'].video,poster:records['wall-test'].image,
    fit:'contain',controlled:true,ident:'JOURNAL',fps:30,crt:screenCRT}},
  'low-center-radio':{project:'wall'},
  'reel-east':{project:'cane',idle:false,label:'LISTEN',activeLabel:'PAUSE',sound:caneSound},
  'east-micro':{...ambient('cane'),display:picture(ch('contact.jpg'),{deck:[ch('contact.jpg'),ch('grass.jpg')],ident:'CONTACT',interval:6})},
  'east-colour':{...ambient('cane'),display:picture(ch('path.jpg'),{deck:[ch('path.jpg'),ch('road.jpg')],ident:'FIELD'})},
  'echo-log':{project:'cane',type:'action',label:'LISTEN',activeLabel:'PAUSE',animation:{preset:'status'},sound:{src:previews.cane.audio,gain:.86,loop:true}},
  'east-pocket':object('cane','Field log','WALK   /   32 SEC',previews.cane.audio),
  'air-carrier':{...watch('cane'),label:'LISTEN',display:{kind:'plate',art:'cane',crt:screenCRT},recording:caneSound.src},
  'air-matrix':{...ambient('cane'),display:picture(ch('body.jpg'),{deck:[ch('body.jpg'),homeMedia('cane-stairs.jpg')]})},
  'air-tuner':{project:'cane',label:'LISTEN',activeLabel:'PAUSE',sound:caneSound,
    links:[{id:'air-scope',effect:'trace',rate:2.52},{id:'air-meter',effect:'meter',travel:.48}]},
  'vault-screen':{...ambient('about'),display:{kind:'motion',art:'scope',title:'TAPE LOG'}},
  'vault-reel':{links:[{id:'splice-meter',effect:'trace',rate:1.79}]},
  'end-right-rx':{links:[{id:'splice-meter',effect:'trace',rate:2.32}]},
  'splice-meter':{screen:'wave',project:'about',type:'channel',channels:['wave','bars','number','snow','off'],label:'TUNE',enabled:true},
  'field-core':{mechanism:{kind:'speaker',source:'field-dial',phase:2.3}},
  ...Object.fromEntries(['end-left','port-return','end-right','star-return'].map((id,i)=>{
    const key=order[i];
    return [id,{project:'about',type:'recall',enabled:true,label:'REVISIT',target:key,
      display:picture(previews[key].frames[0].image,{ident:'CH '+numberOf(key)})}];
  })),
  'final-tape':object('phones','Headphones','A    /    CLINIC','content/arcade/take-a.wav','master-vcr'),
  'field-file':object('wall','The Wall','ON SET   /   10 SEC',null,'low-right-amp','low-right-red'),
  'loop-bottom':{project:'about',display:{kind:'plate',art:'end'},enabled:true,type:'recall',target:'home',label:'REWIND'},
  'splice-tape':object('phones','Headphones','B    /    CAMPSITE','content/arcade/take-b.wav','archive-reels'),
  'cue-log':object('cane','Blind Cane','FIELD   /   06:35',caneSound.src,'air-vcr'),
  'link-screen':{project:'room'},
  'low-left-crt-tail':ambient('wall'),'low-center-crt-last':ambient('wall'),
  'low-right-monitor':ambient('wall'),'relay-clock':ambient('wall'),
  'main-over-film':ambient('home'),'right-over-film':ambient('home'),'star-base':ambient('about')
};
