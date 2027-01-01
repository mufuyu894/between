import {fieldWaveGLSL} from './field-contours.js';
import {tr} from './locale.js';
import * as T from 'three';
import {createTransportFeed} from './transport-feed.js';
import {stationArtwork,liveReading} from './stations.js';

const vertex = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
void main(){
  vUv=uv;
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  vec4 pos=modelViewMatrix*vec4(position,1.);
  vNormal=normalize(normalMatrix*normal);
  vView=normalize(-pos.xyz);
  gl_Position=projectionMatrix*pos;
}`;
const fragment = `
uniform sampler2D art, film, entryStill, master;
uniform sampler2D cuePrint;
uniform vec4 cueCrop;
uniform vec3 cueLight;
uniform vec4 relay;
uniform float retune;
uniform float listen;
${fieldWaveGLSL}
uniform vec3 gate, spill;
uniform sampler2D legendPlate;
uniform float legendLight;
uniform vec4 filmWindow;
uniform vec3 aperture;
uniform float custom, clarity, fieldGate, mosaic, ignition, burst, lockIn, traceHead;
uniform vec3 tint;
uniform float clock, traceRate, mode, seed, power, lines, snow, shift, chroma, flicker, inside, filmOn, syncNoise, switchNoise, entryFilm;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
float rnd(vec2 p){return fract(sin(dot(p,vec2(39.346,71.459)))*7441.024);}
vec3 readFilm(vec2 p){return pow(max(vec3(0.),texture2D(film,clamp(p,0.,1.)).rgb),vec3(.68));}
vec3 artwork(vec2 p,float separate){
  p=clamp(p,0.,1.);
  return vec3(texture2D(art,p+vec2(separate,0)).r,texture2D(art,p).g,texture2D(art,p-vec2(separate,0)).b);
}
vec2 masterUV(vec2 drift){
  if(filmWindow.z>0.){
    // THE WALL follows each curved tube. Roll the deflection off at its
    // perimeter, so that even a near shot cannot stretch the last scan line.
    vec2 local=vUv-.5+drift*1.4*vUv*(1.-vUv);
    return filmWindow.xy+local*filmWindow.zw;
  }
  // Pulse transmissions still form a single picture across the whole tower.
  return .5+(vWorld.xy-gate.xy)*((gate.z-.55)/(gate.z-vWorld.z))/vec2(6.,4.)+drift*vec2(.081,.066);
}
void main(){
  vec2 q=vUv-.5;
  vec2 corner=abs(q)-vec2(.449,.432);
  float coverage=1.;
  if(aperture.x>0.){
    vec2 edge=abs(q)*aperture.xy-(aperture.xy*.5-vec2(aperture.z));
    float dist=length(max(edge,0.))+min(max(edge.x,edge.y),0.)-aperture.z;
    coverage=1.-smoothstep(-.009-max(fwidth(dist),.001),-.006,dist);
  }else{
    float dist=length(max(corner,0.))+min(max(corner.x,corner.y),0.)-.048;
    coverage=1.-smoothstep(-.005-max(fwidth(dist),.001),0.,dist);
    if(dist>0.)discard;
  }
  if(inside>.001){
    // Inside the glass, match the raster frequency to the viewport rather
    // than magnifying the phosphor grid with the physical screen.
    float speed=floor(clock*27.);
    float jog=(rnd(vec2(floor(vUv.y*75.),speed))-.5)*syncNoise*.045;
    vec2 videoUV=vec2(.5)+q*vec2(1.04,1.31)+vec2(jog,0.);
    vec3 clip=mix(texture2D(entryStill,clamp(vec2(.5)+q*vec2(.95,.97)+vec2(jog,0.),0.,1.)).rgb,
                  texture2D(film,clamp(videoUV,0.,1.)).rgb,entryFilm);
    vec3 title=texture2D(art,vUv).rgb;
    if(mosaic>.001){
      vec2 imageUV=masterUV(vec2(0.));
      title=mix(title,texture2D(master,imageUV).rgb*1.44,mosaic);
    }
    float raster=1.-lines*.18*(.5+.5*cos(gl_FragCoord.y*2.01));
    float grain=(rnd(floor(gl_FragCoord.xy)+vec2(speed*13.,speed*33.))-.5)*(snow*.09+syncNoise*.10);
    vec3 signal=mix(title+clip*.55*(1.-mosaic),clip*1.38,inside)*power*raster + grain;
    gl_FragColor=vec4(max(signal,0.),1.);
    return;
  }
  vec2 p=.5+q*(1.+.17*dot(q,q));
  float tick=floor(clock*25.);
  float sweep=fract(seed*.719+clock/(13.+mod(seed*7.,11.)));
  float unlocked=(1.-smoothstep(.001,.017,sweep))*min(shift*4.,1.)*step(.1,mode)*(1.-step(5.5,mode)*step(mode,6.5));
  if(mode>15.5)unlocked=0.;
  p.y+=unlocked*.016*sin(seed+tick*2.);
  p.x+=unlocked*.029*(rnd(vec2(floor(p.y*24.),tick))-.5);
  float stripeY=fract(clock*.42+seed)*1.4-.2;
  float band=exp(-abs(p.y-stripeY)*90.);
  float grouped=rnd(vec2(floor(p.y*63.)+seed,floor(clock*11.)));
  p.x+=(grouped-.5)*(.004*shift+.032*shift*band+.13*syncNoise*band);
  p.x+=.0018*syncNoise*sin(p.y*320.+clock*37.);
  // A change of station unlocks the two sync circuits briefly. Warp the
  // incoming raster only, so the cabinet, reflections and camera stay put.
  float driftLine=0.;
  if(retune>.001){
    float t=1.-retune;
    float sway=retune*retune;
    float edge=1.15-1.43*t;
    driftLine=exp(-abs(p.y-edge)*17.)*retune;
    p.x+=sway*(.019*sin(37.*p.y+31.*t)+.023*(grouped-.5))+
         driftLine*(.145+.036*sin(84.*p.y+tick));
    float roll=.092*sway*sin(t*19.+.32);
    p.y=fract(p.y+roll+.011*sway*sin(10.*p.y+45.*t)+.014*driftLine);
  }
  vec2 fine=vec2(518.,365.);
  vec2 cells=floor(p*fine)/fine;
  float separation=(chroma*.0017+syncNoise*.012)*(.4+1.6*abs(q.x));
  vec3 page=artwork(mix(cells,p,clarity),separation*(1.-.75*clarity)+.009*retune*retune+.015*driftLine);
  float movingNoise=rnd(floor(p*vec2(440.,350.))+vec2(tick*61.,seed*9.+tick*9.));
  float noiseStrength=snow+.48*unlocked;
  float beat=1.-flicker*(.14+.15*sin(clock*47.+seed)+.15*rnd(vec2(tick,seed)));
  vec3 light=page;
  if(custom>.5){ light=page; }else if(mode<.5){
    vec3 image=mix(vec3(.039,.039,.093),readFilm(p)*vec3(.71,.63,.96),filmOn);
    light=page+image*(1.-max(max(page.r,page.g),page.b))*.93;
    vec2 push=.5+(p-.5)*vec2(.97,1.32);
    light=mix(light,mix(page*.76,readFilm(push)*vec3(1.26,1.20,1.39),filmOn),inside);
  }else if(mode<1.5){
    float mixColor=step(.55,fract(seed*.73));
    vec2 videoUV=.5+(p-.5)*mix(vec2(1.),vec2(.69,.76),fract(seed))*vec2(1.,1.);
    videoUV.x += .10*sin(seed*2.);
    // Nine physical receivers take fixed, calibrated crops of one shared film.
    if(fieldGate>.5) {
      // The windmill hub sits inside the centre tube and the two smaller
      // hubs fall on the lower tubes, clear of the mechanical bezels.
      videoUV=vec2(.692,.472)+(vWorld.xy-gate.xy)*((4.15-.47)/(4.15-vWorld.z))/vec2(5.304,3.978)+(p-vUv)*.045;
    }
    mixColor=mix(mixColor,.32,fieldGate);
    light=mix(page,readFilm(videoUV)*mix(vec3(1.18,1.29,1.51),vec3(1.42,1.24,1.19),mixColor),filmOn);
    if(fieldGate>.5){
      // Route the film's own slate and advancing counter into the upper corners.
      light=pow(light,vec3(1.29)) * vec3(1.12,1.19,1.27);
      if(vWorld.y>gate.y+.41 && abs(vWorld.x-gate.x)>.49) {
        bool left=vWorld.x<gate.x;
        vec2 tc=vec2(.011,(left?.899:.036))+vec2(p.x-.06,p.y-.69)*vec2(.307,.304);
        if(p.x>.086 && p.x<.897 && p.y>.669 && p.y<.91) {
          float ink=smoothstep(.154,.354,readFilm(tc).r);
          light=mix(light,vec3(1.52,1.18,.92),ink);
        }
      }
    }
  }else if(mode>15.5){
    light=page*1.92;
    noiseStrength=.033;
  }else if(mode>14.5){
    float scan=.49+.365*sin(clock*.39+seed);
    float dy=p.y-scan;
    float core=exp(-abs(dy)*92.)*.72;
    float ion=exp(-abs(dy)*7.)*(.64+.27*sign(dy));
    light=vec3(.018,.064,.063)+vec3(.3,.76,.75)*ion+vec3(.71,1.,1.)*core;
    noiseStrength=.028;
  }else if(mode>3.5 && mode<4.5){
    float grid=(1.-smoothstep(.014,.05,abs(fract(p.y*8.)-.5)))*(1.-listen);
    float wave=.49+sin(p.x*25.*traceRate+clock*(.72+.3*fract(seed))+seed)*.11+sin(p.x*64.*traceRate-clock*(1.33+.4*fract(seed)))*.065;
    float trace=exp(-abs(p.y-wave)*260.);
    float ghost=exp(-abs(p.y-wave-.004)*95.);
    light=vec3(.009,.018,.013)+vec3(.045,.067,.034)*grid+vec3(.27,.61,.30)*(trace+.5*ghost);
  }else if(mode>4.5 && mode<5.5){
    light=vec3(pow(movingNoise,3.)*.58)*vec3(.83,.86,1.);
    noiseStrength=.06;
  }else if(mode>5.5 && mode<6.5){
    light=vec3(.008,.006,.009);
    noiseStrength=0.;
  }
  if(mosaic>.0001){
    vec2 gateUV=masterUV(p-vUv);
    float dx=.00054*chroma+.0019*burst;
    vec3 masterLight=vec3(texture2D(master,gateUV+vec2(dx,0.)).r,texture2D(master,gateUV).g,
                         texture2D(master,gateUV-vec2(dx,0.)).b);
    light=mix(light,masterLight*1.44,mosaic);
    noiseStrength=mix(noiseStrength,snow,mosaic);
  }
  if(custom>1.5&&mosaic>.9)light=mix(light,page,texture2D(art,p).a);
  if(lockIn>.001){
    float d=length((p-vec2(.5))*vec2(1.33,1.));
    float ping=fract(d*5.6-traceHead*3.5);
    float bar=abs(p.x-traceHead);
    float sweepLine=exp(-bar*24.);
    float modulator=exp(-bar*5.)*sin(32.*p.x+seed)*sin(83.*p.x+traceHead*6.);
    float carrier=exp(-abs(p.y-.5-.32*modulator)*140.);
    float grid=(1.-smoothstep(.008,.03,abs(fract(p.y*12.)-.5)))*(1.-listen);
    vec3 monitor=vec3(.024,.018,.024)+vec3(.89,.46,.18)*(.069*grid+.5*sweepLine+.58*pow(ping,9.)+.04);
    monitor+=vec3(1.,.86,.55)*(1.18*carrier+.39*exp(-bar*142.));
    light=mix(light,monitor,lockIn);
  }
  // Temporary prints never replace a receiver's tuned input or its playback clock.
  if(cueLight.x>.001){
    vec2 cuv=clamp((p-.5)*cueCrop.zw+cueCrop.xy,0.,1.);
    float edge=cueLight.z;
    // Only the active wall tube and its immediate successor slip out of lock.
    float slip=relay.z;
    float sync=fract(p.y+.63-relay.y*1.31);
    float bright=exp(-abs(sync-.47)*31.);
    if(slip>.001){
      float tear=rnd(vec2(floor(p.y*46.),floor(clock*17.)))-.5;
      cuv.x+=clamp(tear*.024*slip+.009*bright*slip,-.014,.014)*smoothstep(0.,.18,min(p.x,1.-p.x));
    }
    vec3 image=texture2D(cuePrint,cuv).rgb*cueLight.y;
    if(relay.x>.001){
      vec3 phosphor=mix(vec3(.76,.84,.91),vec3(.99,.81,.61),relay.w);
      float noise=.04+.32*movingNoise;
      image+=phosphor*relay.x*(bright*(.083+.46*slip)+noise*.5*slip);
      image+=phosphor*relay.x*.098*exp(-abs(abs(p.y-.5)-.405)*74.);
    }
    float tracking=smoothstep(.956,1.,1.-abs(fract(p.y+seed*.3+clock*.16)-.76));
    image+=edge*(.032*tracking+.029*(movingNoise-.34))*vec3(.81,.92,.94);
    light=mix(light,image,cueLight.x);
    noiseStrength=mix(noiseStrength,.084,cueLight.x);
  }
  if(listen>.001)light=fieldScan(light,vUv,listen,legendLight);
  if(legendLight>0.){
    vec4 cue=texture2D(legendPlate,p);
    light=mix(light,cue.rgb*1.56,clamp(legendLight*cue.a,0.,1.));
  }
  float line=.5+.5*cos(p.y*3.14159*2.*325.);
  float antiAlias=1.-smoothstep(.24,1.18,fwidth(p.y*325.));
  float shadow=1.-lines*mix(.22,line,antiAlias);
  float phosphorPhase=p.x*420.;
  float phosphor=1.-.028*(.5+.5*cos(phosphorPhase*6.283185))
                  *(1.-smoothstep(.25,.66,fwidth(phosphorPhase)));
  light*=phosphor;
  float glass=1.-smoothstep(.25,.61,length(q*vec2(1.,.90)));
  vec3 signal=max(vec3(0.),light*mix(tint,vec3(.98,.965,.98),max(step(.5,custom),max(max(mosaic,lockIn),inside)))+(movingNoise-.36)*(noiseStrength*.19+syncNoise*.16)+band*.10*(shift+syncNoise));
  float Fresnel=pow(1.-clamp(dot(normalize(vNormal),normalize(vView)),0.,1.),2.);
  vec2 glint=(q-vec2(-.21,.33))*vec2(1.2,4.5);
  vec2 streak=(q-vec2(.24,.32))*vec2(5.1,1.9);
  vec3 reflection=vec3(.34,.16,.065)*exp(-dot(glint,glint)*19.)*.34;
  reflection+=vec3(.07,.094,.155)*exp(-dot(streak,streak)*9.)*.29;
  reflection+=vec3(.031,.021,.034)*(.16+Fresnel);
  float dust=smoothstep(.992,1.,rnd(floor(vUv*vec2(312.,207.))+seed))*.026;
  reflection+=spill*(.016+.21*Fresnel+.074*exp(-dot(streak,streak)*10.)+.122*exp(-dot(glint,glint)*18.));
  vec3 col=signal*power*mix(.46,1.,glass)*shadow*beat+reflection+dust;
  if(retune>.001){
    float grains=pow(movingNoise,2.)*.56;
    float veil=retune*retune*.56+driftLine*.8;
    col=mix(col,vec3(.94,1.,.95)*grains,clamp(veil,0.,.86));
  }
  float crackle=max(burst,switchNoise);
  if(crackle>.001){
    float torn=step(.91,fract(p.y*17.+clock*19.));
    vec3 staticGrain=vec3(.72,.75,.72)*pow(movingNoise,1.7);
    col=mix(col,staticGrain,clamp(crackle*(.70+torn*.32),0.,1.));
  }
  if(ignition<1.){
    float filament=smoothstep(.02,.22,ignition)*(1.-smoothstep(.39,.79,ignition));
    float width=.021+.55*smoothstep(.02,.41,ignition);
    float height=.002+.56*smoothstep(.32,.91,ignition);
    vec2 outside=abs(q)-vec2(width,height);
    float windowMask=1.-smoothstep(-.009,.018,max(outside.x,outside.y));
    float hot=exp(-abs(q.y)*113.)*(1.-smoothstep(width-.06,width+.03,abs(q.x)));
    vec3 pilot=vec3(1.65,1.47,1.31)*filament*hot;
    vec3 warmup=mix(reflection*.55,col,windowMask*smoothstep(.20,.92,ignition));
    col=warmup+pilot+vec3(.62,.61,.63)*pow(movingNoise,3.)*filament*windowMask;
  }
  gl_FragColor=vec4(mix(vec3(.005,.004,.004),col,coverage),1.);
}`;

const signs={
  'CH.00  /  ON AIR':'CH.00  /  播出中','GAME & INTERACTION DESIGN':'游戏与交互设计',
  'PLAYBACK   ▶':'回放   ▶',SIGNAL:'信号','FIELD RECORDING / 01':'现场录音 / 01',
  GUESTROOM:'客房',RULES:'守则',CHANNEL:'频道','▶  INDEX':'▶  索引',
  '·  PROJECTS':'·  作品','·  ARCHIVE':'·  档案','CHANNEL / MONITOR':'频道 / 监听',
  'AUX  /  03       STEREO':'辅助输入  /  03   立体声',ECHO:'回声','AIR  /  04':'广播  /  04',
  'SHORTWAVE     87.6 MHz':'短波     87.6 MHz','SIDE B':'B 面','DUB 05  /  19 cm/s':'转录 05  /  19 cm/s',
  'END OF TAPE':'磁带播完','CH.06     MASTER   OUT':'CH.06   主输出'
};
function graphic(style,renderer,reuse){
  if(style==='ident'){
    if(reuse)return reuse;
    const ident=new T.CanvasTexture(window.stationIdent.tube);
    window.stationIdent.attach(ident);
    ident.colorSpace=T.SRGBColorSpace;
    ident.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    return ident;
  }
  const c=reuse?.image??document.createElement('canvas'); c.width=640;c.height=480;
  const g=c.getContext('2d');
  function text(label,x,y,px,ink='#dac7ad',bold=false){
    g.fillStyle=ink;g.font=`${bold?'bold ':''}${px}px "Courier New", monospace`;
    g.fillText(tr(label,signs[label]??label),x,y);
  }
  function lines(points,ink,width=2){
    g.beginPath();g.strokeStyle=ink;g.lineWidth=width;points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
  function crop(ink){
    for(const [x,y,sx,sy] of [[49,50,1,1],[590,50,-1,1],[49,426,1,-1],[590,426,-1,-1]])
      lines([[x+22*sx,y],[x,y],[x,y+22*sy]],ink,2.4);
  }
  g.fillStyle=style==='hero'?'#030305':'#1c1820';g.fillRect(0,0,640,480);
  stationArtwork(style,g,text,lines,crop);
  switch(style){
    case 'hero':
      crop('#b1a19f');
      break;
    case 'program':
      crop('#847491');text('PLAYBACK   ▶',79,102,26,'#c0bad4');
      text('SIGNAL',104,236,82,'#d4c6d8',true);
      text('FIELD RECORDING / 01',88,317,31,'#bda4b0');
      break;
    case 'four':
      g.fillStyle='#29213d';g.fillRect(0,0,640,480);
      for(let i=0;i<25;i++){
        let x=i*28,y=360+(Math.sin(i*9.*1.3)*.5-.5)*98;
        g.fillStyle=i%3?'#352d4a':'#3d3049';g.fillRect(x,y,22,480-y);
      }
      text('404',86,217,127,'#e6cce1',true);text('GUESTROOM',94,283,51,'#d0bad0');text('RULES',94,339,51,'#d0bad0');
      break;
    case 'bars': {
      const colors=['#b0a699','#b3a464','#749998','#708c68','#965782','#a05757','#52578b'];
      colors.forEach((color,i)=>{g.fillStyle=color;g.fillRect(i*92,0,92,327);});
      [...colors].reverse().forEach((color,i)=>{g.fillStyle=i%2?color:'#22212a';g.fillRect(i*92,327,92,48);});
      ['#2f3965','#c5bcb4','#58426a','#262a3b','#65646a','#38323b'].forEach((color,i)=>{g.fillStyle=color;g.fillRect(i*107,375,107,105);});
      break;}
    case 'number':
      g.fillStyle='#281a13';g.fillRect(0,0,640,480);
      text('CHANNEL',124,154,48,'#c28c4e');text('▶ 01',105,329,139,'#f5b677',true);
      lines([[150,375],[496,375]],'#bd8863',3);break;
    case 'menu':
      g.fillStyle='#202334';g.fillRect(0,0,640,480);
      text('▶  INDEX',65,148,58,'#e9d2d3',true);
      text('·  PROJECTS',65,237,55,'#c9bfd4');
      text('·  ARCHIVE',65,326,55,'#c9bfd4');break;
    case 'red':
      g.fillStyle='#2c1b25';g.fillRect(0,0,640,480);
      crop('#675158');text('REC',89,146,47,'#cb8073');text('00:26:17',83,280,87,'#ba796d',true);break;
    case 'meter':
      g.fillStyle='#211c1b';g.fillRect(0,0,640,480);
      text('CHANNEL / MONITOR',91,127,37,'#b89a7d');
      text('−12.4 dB',73,269,89,'#ddb88b',true);
      for(let i=0;i<21;i++){g.fillStyle=i>16?'#86464b':i>13?'#a27552':'#697d68';g.fillRect(72+i*24,348,14,31);}
      break;
  }
  if(reuse){reuse.needsUpdate=true;return reuse;}
  const result=new T.CanvasTexture(c);
  result.colorSpace=T.SRGBColorSpace;
  result.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
  return result;
}

export function createSignals(renderer, url, posterURL, stripURL){
  const video=document.createElement('video');
  video.loop=false;video.muted=true;video.defaultMuted=true;video.autoplay=true;video.playsInline=true;video.preload='auto';
  video.setAttribute('aria-hidden','true');
  video.setAttribute('tabindex','-1');
  video.style.cssText='position:fixed;width:1px;height:1px;left:0;top:0;opacity:.001;pointer-events:none';
  document.body.append(video);
  const poster=new T.TextureLoader().load(posterURL);
  poster.colorSpace=T.SRGBColorSpace;
  const carrier=document.createElement('canvas');carrier.width=512;carrier.height=384;
  const carrierContext=carrier.getContext('2d',{alpha:false});
  // Staging decoded video in a canvas also works on software WebKit, where
  // direct video-to-WebGL uploads can produce black textures.
  const film=new T.CanvasTexture(carrier);
  film.colorSpace=T.SRGBColorSpace;film.minFilter=T.LinearFilter;film.magFilter=T.LinearFilter;
  film.generateMipmaps=false;
  let uploaded=-1,lastUpload=0,rewindAt=-1,lastResync=-1,backup=null,useBackup=false;
  // Some WebKit decoders stall exactly on a zero seek. Jump to the first
  // complete frame and bridge a stalled decoder with the existing transport atlas.
  function rewind(time){
    rewindAt=time;
    video.currentTime=.044;
    if(video.paused)play();
  }
  const styles={hero:0, program:1, bars:2, number:3, wave:4, snow:5, off:6, four:7, menu:8, red:9, meter:10, echo:11, horizon:12, index:13, terminal:14,roll:15,ident:16};
  const textures=new Map();
  // Redraw in place to keep live video, channels and shared texture references.
  window.addEventListener('between-language',()=>{
    for(const [name,card] of textures)graphic(name,renderer,card);
  });
  const materials=[];
  function texture(name){
    if(!textures.has(name))textures.set(name,graphic(name,renderer));
    return textures.get(name);
  }
  function setChannel(material,name,color){
    material.userData.station=name;
    material.uniforms.art.value=texture(name);
    material.uniforms.mode.value=styles[name];
    if(color)material.uniforms.tint.value.set(color);
  }
  function make(name, color, seed){
    const values={retune:0,listen:0,echoTrack:null,echoDial:new T.Vector4(),relay:new T.Vector4(0,0,0,0),cuePrint:null,cueCrop:new T.Vector4(.5,.5,1,1),cueLight:new T.Vector3(),legendPlate:null,legendLight:0,custom:0,clarity:0,master:null,aperture:new T.Vector3(),filmWindow:new T.Vector4(0,0,0,0),fieldGate:0,mosaic:0,gate:new T.Vector3(0,-6.41,4.2),spill:new T.Color(0,0,0),ignition:1,burst:0,lockIn:0,traceHead:0,art:texture(name),film,traceRate:1,tint:new T.Color(color),mode:styles[name],seed,clock:0,power:1,lines:.27,snow:.12,shift:.16,chroma:.2,flicker:.09,inside:0,filmOn:0,syncNoise:0,switchNoise:0,entryStill:poster,entryFilm:1};
    const uniforms=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]));
    const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,toneMapped:false});
    material.userData.station=name;
    materials.push(material);
    return material;
  }
  let attempted=false;
  const play=()=>{if(!video.paused)return; attempted=true;video.play().catch(error=>console.info('Awaiting media gesture:',error.name));};
  fetch(url).then(response=>{
    if(!response.ok)throw new Error(`Video HTTP ${response.status}`);
    return response.blob();
  }).then(blob=>{
    const local=URL.createObjectURL(new Blob([blob],{type:blob.type.startsWith('video/')?blob.type:'video/webm'}));
    video.src=local;play();
    window.addEventListener('pagehide',()=>URL.revokeObjectURL(local),{once:true});
  }).catch(error=>console.warn('Signal loop unavailable',error));
  video.addEventListener('loadeddata',play,{once:true});
  for(const name of ['pointerdown','keydown'])addEventListener(name,play,{once:true});
  return {make,setChannel,video,materials,play, get attempted(){return attempted;},
    get uploaded(){return uploaded;},
    get backupFrame(){return useBackup?backup.index:null;},
    update(time,settings,entry,view,damage,reduced){
      const useFilm=entry?.film||materials.some(m=>m.visible&&!m.userData.transport&&(m.userData.needsField||m.uniforms.custom.value<.5&&m.uniforms.mosaic.value<.995&&m.uniforms.mode.value<1.5));
      const live=useFilm&&!document.hidden;
      if(!live){
        lastUpload=time;
        if(!video.paused)video.pause();
      }
      if(live&&video.readyState>=2){
        if(!video.seeking&&time-rewindAt>1.3&&(video.ended||video.duration-video.currentTime<.103))rewind(time);
        if(video.paused&&time>(this.retry||0)){play();this.retry=time+1;}
      }
      const mediaTime=video.currentTime;
      if(live&&!video.seeking&&video.readyState>=2&&Math.abs(mediaTime-uploaded)>.068&&mediaTime>.001){
        carrierContext.drawImage(video,0,0,carrier.width,carrier.height);
        film.needsUpdate=true;
        uploaded=mediaTime;lastUpload=time;
      }
      if(!lastUpload)lastUpload=time;
      const stalled=live&&time-lastUpload>.73;
      if(stalled){
        if(!backup){backup=createTransportFeed(stripURL);backup.play(true);}
        backup.update(Math.min(.2,time-(this.lastUpdate??time)));
        if(video.readyState>=1&&time-lastResync>4&&!video.seeking){
          lastResync=time;
          const t=video.currentTime+.105;
          video.currentTime=t>=video.duration-.09?.044:t;
          play();
        }
      }
      this.lastUpdate=time;
      useBackup=Boolean(stalled&&backup?.frame);
      const ready=uploaded>=0||useBackup;
      for(const material of materials){
        if(!material.visible&&material!==entry?.material)continue;
        const u=material.uniforms,station=material.userData.station;
        if(!reduced&&(station==='red'||(station==='number'&&material.userData.freeRun))){
          u.art.value=liveReading(station,u.seed.value,time);
        }
        u.clock.value=time;u.power.value=settings.strength;u.lines.value=settings.lines;u.snow.value=settings.snow;
        u.shift.value=settings.shift;u.chroma.value=settings.rgb;u.flicker.value=reduced?0:settings.flicker;
        const routed=material.userData.transport;
        u.film.value=routed?(routed.frame??poster):useBackup?backup.frame:ready?film:poster;
        u.filmOn.value=(ready||poster.image)?1:0;
        if(material===entry?.material){
          u.inside.value=view;u.syncNoise.value=damage;
          u.entryFilm.value=entry.film&&ready?1:0;
          u.entryStill.value=entry.still?.image?entry.still:poster;
        }else{
          u.inside.value=0;u.syncNoise.value=0;
        }
      }
    }};
}
