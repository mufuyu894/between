import * as T from 'three';

const clamp=x=>Math.min(1,Math.max(0,x));

// The contact is rigid. Instead of shrinking a prop, the receiving line eats
// through it from the wet end, leaving the actual cabinet visible in its wake.
// Work in object space so the edge never slides when the eye moves.
export function transfer(root,key){
  const origin=root.getWorldPosition(new T.Vector3());
  const cut={value:0},coords={value:origin},t={value:0},style={value:key==='grass'?1:key==='heart'?2:0};
  const shadows=[];
  root.traverse(o=>{
    const m=o.material;
    if(!m)return;
    if(!o.userData.grip){
      if(m.uniforms?.fade)shadows.push([m.uniforms.fade,'value',m.uniforms.fade.value]);
      else if(m.transparent)shadows.push([m,'opacity',m.opacity]);
      return;
    }
    m.customProgramCacheKey=()=> 'betweencut84';
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{fCut:cut,fClock:t,fOrigin:coords,fStyle:style});
      s.vertexShader='varying vec3 fPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        fPos=(modelMatrix*vec4(transformed,1.)).xyz;
      `);
      s.fragmentShader=`
        varying vec3 fPos;
        uniform vec3 fOrigin;
        uniform float fCut,fClock,fStyle;
        float fhash(vec2 q){
          vec3 p=fract(q.xyx*vec3(.1031,.103,.0973));
          p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
        }
      `+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(fCut>.0){
          vec3 q=fPos-fOrigin;
          float rain=1.-step(.5,fStyle),grass=step(.5,fStyle)*(1.-step(1.5,fStyle));
          float path=rain*(.05-1.13*q.y)+grass*q.y*.855+(1.-rain-grass)*length((q.xy+vec2(.043,.335))*vec2(1.85,2.25));
          float shard=fhash(floor(q.xy*vec2(27.,186.))+floor(fClock*11.)*.02);
          float fiber=fhash(floor(q.xy*95.));
          float d=path+.093*shard+.055*fiber+.038*sin(q.x*49.+q.y*13.+fClock*4.)+.014*sin(q.y*114.);
          float edge=d-mix(-.17,1.58,fCut);
          if(edge<.0)discard;
          vec3 live=mix(vec3(1.,.45,.29),vec3(.69,.95,.44),grass);
          live=mix(live,vec3(.63,.85,1.),rain);
          outgoingLight+=live*exp(-edge*26.)*(.21+.69*shard);
        }
        #include <opaque_fragment>
      `);
    };
  });
  return (amount,clock)=>{
    cut.value=clamp((amount-.24)/.58);
    t.value=clock;
    root.visible=cut.value<1;
    for(const [target,k,value] of shadows)target[k]=value*(1-cut.value);
    return cut.value;
  };
}
