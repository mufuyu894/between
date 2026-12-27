import * as T from 'three';

// Labels are positioned in each source model's units, before the tower scale.
function print(group,width,height,x,y,z,rx,ry,paint){
  const paper=document.createElement('canvas');
  paper.width=1024;paper.height=Math.round(1024*height/width);
  const g=paper.getContext('2d'),h=paper.height;
  g.fillStyle='#e6d9bb';g.fillRect(0,0,1024,h);
  let seed=479;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  for(let j=0;j<8500;j++){
    g.fillStyle=j%2?'#753d2420':'#ffffef48';
    g.fillRect(rand()*1024,rand()*h,rand()*6,rand()*1.8);
  }
  g.scale(1,h/140);paint(g);
  const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const ink=new T.MeshStandardMaterial({map,roughness:.91,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const label=new T.Mesh(new T.PlaneGeometry(width,height),ink);
  label.position.set(x,y,z);label.rotation.set(rx,ry,0);label.name='Paper inlay';group.add(label);
}
function caption(g,index,title,memo,color){
  g.fillStyle=color;g.fillRect(0,0,120,140);
  g.fillStyle='#f3e9cf';g.font='bold 57px monospace';g.textAlign='center';g.fillText(index,60,91);
  g.textAlign='start';g.fillStyle='#645a4a70';
  g.fillRect(138,108,854,1.8);g.fillRect(701,14,2,111);
  g.save();g.translate(147,96);g.rotate(-.018);
  g.fillStyle='#2d2824';g.font='italic bold 83px Georgia, serif';g.fillText(title,0,0,530);g.restore();
  g.font='bold 28px monospace';g.fillText('BETWEEN    SP',729,54);
  g.fillStyle=color;g.font='bold 31px monospace';g.fillText(memo,729,96,272);
}
export function applySleeve(group,size,config){
  const {x:w,y:h,z:d}=size;
  const {title,side}=config.object;
  if(config.model==='vhs'){
    const accent={room:'#823726',wall:'#963e24',phones:'#7b5433',cane:'#265950'}[config.project];
    const label=config.project==='phones'?'Clinic':title;
    const time={'wall':'00:10','phones':'00:03','cane':'06:35'}[config.project];
    const draw=g=>caption(g,config.number,label,config.project==='wall'?'SET  / '+time:'REC  '+time,accent);
    print(group,.158,.0206,0,h/2-.0364,.01357-d/2,0,0,draw);
    print(group,.146,.0178,0,-.00012,-d/2-.0004,Math.PI/2,0,draw);
  }else if(config.model==='loose-tape'){
    for(const dir of [1,-1]){
      print(group,w*.808,h*.212,0,h*.778,d*(dir*.330-.5),0,dir===1?0:Math.PI,
        g=>caption(g,'B',dir===1?'Campsite':title,'TAKE  03 s','#8d3822'));
    }
  }else if(config.model==='portable'){
    for(const dir of [1,-1]){
      print(group,w*.43,h*.124,-w*.19,h*.165,d*(dir*.505-.5),0,dir===1?0:Math.PI,
        g=>caption(g,'04',dir===1?title:'Blind Cane',side,'#38483e'));
    }
  }
}
