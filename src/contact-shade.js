import * as T from 'three';

// The cases are fixed in world space. Bake one shallow contact field when
// they are installed, so orbiting or scrolling cannot displace the shadows.
// R is occlusion, GB delimit the shared depth interval, A marks coverage.
export function installContactShade(devices){
  const front=[...devices.values()].filter(d=>!d.lod&&!/^(back-|side-)/.test(d.id));
  if(!front.length)return;
  const area=new T.Box3();
  for(const d of front)area.union(d.bounds);
  area.expandByScalar(.22);
  const span=area.getSize(new T.Vector3()),origin=area.min;
  const width=192,height=1024,dx=span.x/width,dy=span.y/height;
  const pixels=new Uint8Array(width*height*4);
  const depth=z=>Math.round(255*T.MathUtils.clamp((z-origin.z)/span.z,0,1));

  // Follow the upper cabinet's actual lower plane, including its roll.
  // Fade across the lip and out to either side instead of drawing a line.
  function contact(d,base){
    const a=d.bounds,b=base?.bounds??a;
    const left=Math.max(a.min.x,b.min.x),right=Math.min(a.max.x,b.max.x);
    const back=Math.max(a.min.z,b.min.z),face=Math.min(a.max.z,b.max.z);
    if(right<=left||face<=back)return;
    const p=d.cabinet.position,n=new T.Vector3(0,1,0).applyQuaternion(d.cabinet.quaternion);
    const radius=T.MathUtils.clamp((right-left)*.139,.052,.139);
    const z0=depth(back),z1=depth(face),amount=base ? .64 : .39;
    const x0=Math.max(0,Math.floor((left-radius-origin.x)/dx));
    const x1=Math.min(width,Math.ceil((right+radius-origin.x)/dx));
    for(let i=x0;i<x1;i++){
      const x=origin.x+(i+.5)*dx;
      const y=p.y-((x-p.x)*n.x+(face-p.z)*n.z)/n.y;
      const edge=Math.max(0,left-x,x-right)/radius;
      const y0=Math.max(0,Math.floor((y-radius*1.5-origin.y)/dy));
      const y1=Math.min(height,Math.ceil((y+radius-origin.y)/dy));
      for(let j=y0;j<y1;j++){
        const offset=origin.y+(j+.5)*dy-y;
        const falloff=offset/(offset<0?radius*1.5:radius);
        const strength=1-Math.min(1,edge*edge+falloff*falloff);
        const shade=Math.round(255*amount*strength*strength);
        const k=4*(j*width+i);
        if(shade<=pixels[k])continue; // Never accumulate black bands.
        pixels[k]=shade;pixels[k+1]=z0;pixels[k+2]=z1;pixels[k+3]=255;
      }
    }
  }
  const materials=new Set();
  for(const d of front){
    const {on=[],fit}=d.mount??{};
    if(fit==='fitted support'||fit==='base'||fit==='floor')contact(d,null);
    else for(const id of on){
      const lower=devices.get(id);
      if(lower)contact(d,lower);
    }
    // Only the original GLB scene. The CRT, controls, tape reels, lights
    // and their animated materials are installed as separate siblings.
    d.cabinet.children[0].children[0].traverse(o=>{
      if(!o.isMesh||o===d.needle||o===d.dial?.mesh)return;
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(m.isMeshStandardMaterial&&!m.transparent&&!m.emissiveMap&&
           !m.emissive.getHex()&&!/glass/i.test(m.name))materials.add(m);
      }
    });
  }
  const atlas=new T.DataTexture(pixels,width,height);
  atlas.minFilter=atlas.magFilter=T.LinearFilter;
  atlas.needsUpdate=true;
  const scale=new T.Vector3(1/span.x,1/span.y,1/span.z);
  for(const m of materials){
    const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-tower-contact-63';
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      Object.assign(shader.uniforms,{
        seatMap:{value:atlas},seatOrigin:{value:origin},seatScale:{value:scale}
      });
      shader.vertexShader='uniform vec3 seatOrigin, seatScale; varying vec3 vSeat;\n'+
        shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
          vSeat=((modelMatrix*vec4(transformed,1.)).xyz-seatOrigin)*seatScale;`);
      shader.fragmentShader='uniform sampler2D seatMap; uniform vec3 seatScale; varying vec3 vSeat;\n'+
        shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec4 joint=texture2D(seatMap,vSeat.xy);
          vec2 limits=joint.gb/max(joint.a,.001);
          float outsideSeat=max(limits.x-vSeat.z,vSeat.z-limits.y);
          outgoingLight*=1.-joint.r*(1.-smoothstep(0.,.17*seatScale.z,outsideSeat));
          #include <opaque_fragment>`);
    };
  }
}

