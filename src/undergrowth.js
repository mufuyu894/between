import * as T from 'three';

// The roots live in front crevices and seams. Each tufty patch follows the
// roll of the supporting moulding. Right-to-left succession starts at the
// ferrule. Distances are in tower units, not fractions of a screen.
const beds=[
  // x, ledge y, depth, spread, height, roll, delay, count
  [2.12,-3.706,.50,.52,.88,.026,.00,168],
  [1.93,-3.71,.506,.31,.49,.026,.07,74],
  [1.50,-3.385,.73,.51,.41,-.053,.14,107],
  [1.13,-3.363,.728,.38,.22,-.053,.246,55],
  [1.62,-3.012,.694,.275,.28,-.067,.185,63],
  [1.73,-4.146,.644,.86,.29,.017,.22,95],
  [1.27,-4.14,.632,.45,.21,.017,.28,47],
  [.60,-3.819,1.044,.29,.27,.032,.31,57],
  [.504,-2.93,1.106,.32,.16,.027,.34,54],
  [-.61,-2.962,1.119,.168,.14,.033,.376,32],
  [-.658,-3.864,1.026,.37,.24,.033,.37,63],
  [-1.264,-3.642,.638,.57,.34,.086,.42,78],
  [-1.86,-3.649,.628,.42,.25,.04,.477,58],
  [-2.134,-2.649,.518,.427,.246,.028,.51,79],
  [-1.681,-2.621,.691,.26,.17,.053,.545,41]
];
export function makeMeadow(parent){
  let k=19357;
  const rand=()=>((k=(Math.imul(k,1664525)+1013904223)>>>0)/4294967296);
  const p=[],r=[],c=[],index=[];
  const palette=['#647642','#758b4a','#9ba456','#9f963f','#728b45','#5d783b','#adb663','#91a957'].map(h=>new T.Color(h));
  for(const [x,y,z,span,height,slope,lag,count] of beds){
    for(let i=0;i<count;i++){
      const cluster=i%13,dx=span*((cluster+rand())/13-.5);
      const a=x+dx,b=y+dx*slope-.012+rand()*.017,d=z+rand()*.058;
      const size=(.24+.82*rand()**1.57)*(.81+.19*Math.sin(cluster*27+lag*114))*(1-.53*(dx/span)**2);
      const ht=height*size,reach=(rand()-.52)*ht*1.06+dx*.43;
      const width=(.0038+rand()*.009)*(.57+.53*size),drop=rand()*.31;
      const tip=(i%7===0&&size>.45),arc=rand()-.5;
      const shade=palette[Math.floor(rand()*palette.length)];
      const wait=lag+rand()*.12+Math.abs(dx)*.056;
      function point(v,side,head=0){
        const m=v*v,spread=(1-.94*v)*(.94+.4*Math.sin(v*Math.PI));
        const x=reach*m+arc*ht*v*.22*Math.sin(4.1*v);
        const w=head?width*.95*Math.sin(Math.PI*head):width*spread;
        const y=ht*(v-drop*m);
        const light=(.16+v*.87)*(.91+side*.105)*(.73+size*.47);
        p.push(x+side*w+head*reach*.17,y+head*(.027+.084*ht),m*(.019+.11*ht)+side*.0027);
        r.push(a,b,d,wait);
        if(head)c.push(.59,.47,.186);else c.push(shade.r*light,shade.g*light,shade.b*light);
      }
      const start=p.length/3;
      const n=ht>.23?8:5;
      for(let j=0;j<=n;j++){point(j/n,-1);point(j/n,1);}
      if(tip){for(let j=1;j<=4;j++){point(1,-1,j/4);point(1,1,j/4);}}
      for(let j=0;j<(tip?n+4:n);j++){
        const q=start+2*j;index.push(q,q+1,q+2,q+1,q+3,q+2);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('root',new T.Float32BufferAttribute(r,4));
  geo.setAttribute('tint',new T.Float32BufferAttribute(c,3));geo.setIndex(index);
  const u={spring:{value:0},clock:{value:0}};
  const mat=new T.ShaderMaterial({
    uniforms:u,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 root;
      attribute vec3 tint;
      uniform float spring,clock;
      varying vec3 blade;
      void main(){
        float growth=smoothstep(root.w,root.w+.30,spring);
        float v=position.y;
        float bend=sin(root.x*6.4-clock*1.86+root.z*2.)+.4*sin(root.x*35.+clock*4.5);
        vec3 q=position*growth;
        q.x+=v*v*growth*bend*.28;
        q.y-=abs(bend)*.024*v*growth;
        blade=tint*vec3(.86,1.,.96)*(.7+.31*growth+.125*bend);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q+root.xyz,1.);
      }`,
    fragmentShader:`
      varying vec3 blade;
      void main(){gl_FragColor=vec4(blade,1.);}
    `
  });
  const plant=new T.Mesh(geo,mat);parent.add(plant);
  plant.frustumCulled=false;plant.visible=false;plant.name='01 / grass rooted in seams';
  return (v,time)=>{
    plant.visible=v>.003;
    u.spring.value=v;u.clock.value=time;
  };
}
