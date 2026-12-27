import * as T from 'three';

const existing=['#e1c6b3','#ada19e','#bda695','#aeaaa7','#acaab1','#c0a58c'];
const monitorFinishes={
  'right-over-film':['#896a50',.18],
  'mid-left-monitor':['#716255',.22],
};
const wornMonitors=[['#665347',.30],['#6e6358',.32],['#655657',.24],['#554944',.26],['#62513e',.26]];
const otherFinishes={
  arcade:['#ddd0bf',.58], twin:['#89786a',.52], walkman:['#b0a08a',.44],projector:['#ad9380',.31],
  'wood-radio':['#a08876',.16],
  'loose-tape':['#c4a78d',.14],
};
let wear;
function weatherTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  c.fillStyle='#160c0a';c.fillRect(0,0,512,512);
  let seed=8061;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<65;i++){
    const x=rnd()*512,y=rnd()*512,r=12+rnd()*48;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(119,52,26,.28)');g.addColorStop(1,'rgba(80,42,22,0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<700;i++){
    const x=rnd()*512,y=rnd()*512;
    c.fillStyle=i%3?'rgba(153,101,70,.16)':'rgba(111,53,103,.26)';
    c.fillRect(x,y,1+rnd()*4,1+rnd()*1.8);
  }
  for(let i=0;i<85;i++){
    const x=rnd()*512,y=rnd()*512,l=3+rnd()*30;
    c.strokeStyle=i%3?'rgba(84,190,216,.40)':'rgba(88,100,160,.32)';
    c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+l*(.63-rnd()*.46));c.stroke();
  }
  const result=new T.CanvasTexture(canvas);result.anisotropy=4;
  return result;
}
export function finishCabinet(source,kind,variant,id){
  const m=source.clone();
  const scuffed=kind==='monitor'?(monitorFinishes[id]??wornMonitors[variant%wornMonitors.length]):otherFinishes[kind];
  m.color.multiply(new T.Color(scuffed?.[0]??existing[variant%existing.length]));
  m.aoMapIntensity=.94;
  m.roughness=Math.min(1,m.roughness*1.09);
  if(m.normalMap)m.normalScale.multiplyScalar(scuffed?1:.77);
  if(kind==='deck'&&variant!==3&&m.name==='Clock')m.emissiveIntensity*=.35;
  if(!scuffed)return m;
  if(kind==='arcade'||kind==='walkman')m.metalness=.32;
  wear??=weatherTexture();
  m.onBeforeCompile=shader=>{
    shader.uniforms.towerWeather={value:wear};
    shader.uniforms.towerWear={value:scuffed[1]};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vTowerUv;')
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvTowerUv=uv;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec2 vTowerUv; uniform sampler2D towerWeather; uniform float towerWear;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 cabinetGrime=texture2D(towerWeather,vTowerUv).rgb;
        diffuseColor.rgb*=.91+cabinetGrime.r*.44;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.096,.067,.046),vec3(.25,.207,.156),cabinetGrime.r),
          towerWear*cabinetGrime.r*.86);
        diffuseColor.rgb+=vec3(.18,.122,.071)*max(0.,cabinetGrime.b-.07)*towerWear*.50;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+(cabinetGrime.r*.48-cabinetGrime.g*.50)*towerWear,.14,1.);`);
  };
  const aged=m.onBeforeCompile;
  if(kind==='arcade'||kind==='walkman'){
    m.onBeforeCompile=shader=>{
      aged(shader);
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float shell=smoothstep(.004,.06,diffuseColor.b-diffuseColor.g*1.13);
        float lum=dot(diffuseColor.rgb,vec3(.3,.47,.23));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.032,.024,.021)+vec3(.40,.259,.154)*lum,shell);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.76,.68,.62),smoothstep(.11,.54,lum));`);
    };
  }
  m.customProgramCacheKey=()=> 'tower-aged-cabinet-v2-'+kind;
  return m;
}
