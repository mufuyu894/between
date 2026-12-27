import * as T from 'three';

// A two-phase systole, a little later in the ventricle. The click track
// schedules its "lub" and "dub" on the same 790 ms period.
export function beatAt(time){
  const cycle=((time%.79)+.79)%.79;
  const peak=(at,width)=>Math.exp(-(((cycle-at)/width)**2));
  return {phase:cycle,lub:peak(.068,.06),dub:peak(.244,.053),squeeze:peak(.172,.121)};
}

// A small, animated anatomical plate, lit only by the receiving tube.
// Coordinates describe the anterior aspect. The atria, arch, ventricular
// mass and surface branches move on different phases of the same pulse.
export function makeHeart(){
  const paper=document.createElement('canvas');paper.width=512;paper.height=384;
  const c=paper.getContext('2d',{alpha:false});
  const tex=new T.CanvasTexture(paper);
  tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.colorSpace=T.SRGBColorSpace;
  let last=-1;
  const brush='#fee3ad',ember='#ba6646';
  function line(path,w,ink){
    c.lineWidth=w;c.strokeStyle=ink;c.stroke(typeof path==='string'?new Path2D(path):path);
  }
  const plate=(path,from,to,hatch=true)=>{
    const p=new Path2D(path);
    const g=c.createLinearGradient(125,117,359,243);
    g.addColorStop(0,from);g.addColorStop(.57,to);g.addColorStop(1,from);
    c.fillStyle=g;c.fill(p);line(p,3.1,brush);
    if(hatch){
      c.save();c.clip(p);
      c.beginPath();
      for(let i=-32;i<480;i+=6){
        c.moveTo(95,i);c.bezierCurveTo(164,i-52,220,i+56,396,i+31);
      }
      c.strokeStyle='#ffda983a';c.lineWidth=1.28;c.stroke();c.restore();
    }
  };
  function vessel(path,w,shade,lit){
    const d=new Path2D(path);
    line(d,w+3.4,'#f6cd93');line(d,w,shade);line(d,w*.54,lit);
    line(d,Math.max(1,w*.11),'#ffe0a989');
  }
  function coronary(branch,w=3){
    const p=new Path2D(branch);line(p,w+2.4,'#5d2b25');line(p,w,'#fdd595');line(p,1,'#fff7be');
  }
  const back=document.createElement('canvas');back.width=512;back.height=384;
  const sheet=back.getContext('2d');
  const ground=sheet.createRadialGradient(253,191,24,253,195,274);
  ground.addColorStop(0,'#49291f');ground.addColorStop(.55,'#281e22');ground.addColorStop(1,'#0c1218');
  sheet.fillStyle=ground;sheet.fillRect(0,0,512,384);
  sheet.strokeStyle='#b47a5645';sheet.lineWidth=1;
  sheet.beginPath();
  for(let x=16;x<512;x+=24){sheet.moveTo(x,0);sheet.lineTo(x,384);}
  for(let y=0;y<384;y+=24){sheet.moveTo(0,y);sheet.lineTo(512,y);}
  sheet.stroke();
  for(let r of [131,152,157]){
    sheet.strokeStyle='#dfa27229';sheet.beginPath();sheet.arc(256,195,r,0,Math.PI*2);sheet.stroke();
  }
  for(let i=0;i<=24;i++)for(let x of [46,450]){
    sheet.fillStyle=i%4===0?'#d6a565':'#b57856';sheet.fillRect(x,65+i*10,i%4===0?15:5,1.6);
  }
  return (time,reduced)=>{
    const frame=reduced?4:Math.floor(time*24);
    if(frame===last)return tex;last=frame;
    const {phase,lub,dub,squeeze:s}=beatAt(frame/24);
    const lift=5*s+3*lub;
    c.drawImage(back,0,0);
    c.lineJoin='round';c.lineCap='round';
    c.save();c.translate(0,-lift);
    // Vena cava, pulmonary veins and the three branches of the arch.
    vessel('M180 78 C184 113 176 147 185 177',26,'#372d2f','#746559');
    for(const y of [124,146])vessel('M360 '+y+' Q340 '+y+' 311 161',14,'#532c25','#bb704c');
    for(const [x,dx,h] of [[217,-9,51],[245,-2,39],[270,7,46]]){
      vessel('M'+x+' 87 Q'+x+' 66 '+(x+dx)+' '+h,14+lub*2,'#682e20','#a44d36');
    }
    vessel('M231 157 C192 81 230 66 263 74 C298 83 300 119 308 143',37+2.9*lub,'#7c3324','#b95636');
    plate('M190 160 C177 141 143 144 137 181 C124 214 145 259 176 267 L204 227 Q213 186 190 160Z','#673224','#ab5c43');
    // The apex lifts and turns inward at contraction while the base stays attached.
    c.save();c.translate(249,174);c.rotate(.041*s-.018*dub);c.scale(1-.086*s,1-.067*s);c.translate(-249,-174);
    const mass='M179 163 C200 122 243 134 275 147 C320 127 360 159 357 209 C355 249 347 302 314 337 Q299 351 275 336 C230 311 167 293 151 243 Q138 206 179 163 Z';
    c.shadowColor='#ee8854aa';c.shadowBlur=18+18*lub;plate(mass,'#63291f','#b2543d');c.shadowBlur=0;
    plate('M259 181 C292 150 330 142 348 176 C373 226 337 313 309 335 Q293 347 279 335 C310 313 265 264 274 221 Q272 195 259 181Z','#803426','#b95e42');
    const clip=new Path2D(mass);
    c.save();c.clip(clip);
    c.beginPath();
    for(let i=0;i<33;i++){
      c.moveTo(149+i*5.9,140);c.bezierCurveTo(89+i*6,236,230+i*2.6,343,334+i*1.8,360);
    }
    c.lineWidth=1.4;c.strokeStyle='#f9c98454';c.stroke();c.restore();
    // Anterior interventricular groove, marginal branches and a delicate venous return.
    coronary('M250 152 Q266 164 257 188 C249 214 290 230 283 256 Q279 273 296 289 Q312 311 302 336',6+2*lub);
    coronary('M251 175 Q216 164 194 180 C173 202 161 213 159 230',4.7);
    coronary('M228 172 Q190 197 201 227 L195 253 M198 214 Q178 225 179 241 M194 181 Q170 178 157 190',2.5);
    coronary('M261 209 Q231 219 239 247 Q246 269 238 282 M238 240 Q213 233 211 219 M244 262 Q260 275 257 295',3.1);
    coronary('M269 222 Q288 193 315 181 Q327 175 340 182 M295 195 Q304 203 325 194',3.9);
    coronary('M284 261 C292 244 325 251 336 217 M315 241 Q318 228 311 217 M294 286 Q312 289 327 266 M297 293 Q276 296 272 310',3);
    line('M249 190 C251 218 279 225 274 258 Q271 277 287 293 L294 319',2.4,'#efd8b5');
    c.restore();
    c.save();c.translate(-lub*3,3*dub);
    plate('M156 161 Q150 122 188 129 C216 130 233 142 223 167 Q215 178 206 171 C183 159 161 187 156 161Z','#773428','#c97148');
    plate('M301 151 Q331 115 356 150 Q363 161 345 169 Q328 169 317 187 Q301 185 301 151Z','#682f24','#ad533f');
    vessel('M225 162 C254 154 247 120 281 113 Q302 109 336 97',26+2*dub,'#583931','#917765');
    line('M209 151 C223 156 211 130 198 134 M183 130 Q207 138 205 155',1.8,'#e8af7b');
    c.restore();c.restore();
    // A short, unfurling trace reaches the plate from both sides.
    c.beginPath();
    for(let x=23;x<488;x++){
      const p=(phase*240+1030-x)%190-78;
      const y=227+Math.sin(x*.061)*2+13*Math.exp(-(((p+8)/4)**2))-47*Math.exp(-((p/3.5)**2))+17*Math.exp(-(((p-5)/4)**2))-8*Math.exp(-(((p-27)/9)**2));
      if(x===23||x===361)c.moveTo(x,y);else if(x<145||x>361)c.lineTo(x,y);
    }
    c.shadowBlur=8;c.shadowColor=ember;c.lineWidth=2.8;c.strokeStyle='#e4bf84';c.stroke();c.shadowBlur=0;
    tex.needsUpdate=true;return tex;
  };
}
