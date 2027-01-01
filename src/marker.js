import * as T from 'three';
import {markerKernel} from 'lab-marker-kernel';

const fullscreen = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
const blur = `
uniform sampler2D source;
uniform vec2 delta;
varying vec2 vUv;
void main(){
  // Adjacent texels form one Gaussian. Sparse taps produce doubled edges on tilted tubes.
  vec4 c=texture2D(source,vUv)*0.13357122;
  c+=(texture2D(source,vUv+delta*1.458430)+texture2D(source,vUv-delta*1.458430))*0.23330843;
  c+=(texture2D(source,vUv+delta*3.403985)+texture2D(source,vUv-delta*3.403985))*0.13592781;
  c+=(texture2D(source,vUv+delta*5.351806)+texture2D(source,vUv-delta*5.351806))*0.05138318;
  c+=(texture2D(source,vUv+delta*7.302941)+texture2D(source,vUv-delta*7.302941))*0.01259497;
  gl_FragColor=c;
}`;

export class MarkerOutline {
  constructor(renderer, scene, camera, depth, color) {
    this.renderer=renderer;
    this.scene=scene;
    this.camera=camera;
    this.mask=new T.WebGLRenderTarget(1,1);
    this.work=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
    this.field=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
    // Use the main render's depth to occlude ink. Only draw the hovered meshes.
    this.silhouette=new T.ShaderMaterial({
      uniforms:{surfaceZ:{value:depth},resolution:{value:new T.Vector2()}},
      vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform highp sampler2D surfaceZ;
        uniform vec2 resolution;
        void main(){
          float z=texture2D(surfaceZ,gl_FragCoord.xy/resolution).r;
          if(gl_FragCoord.z>z+.000033)discard;
          gl_FragColor=vec4(1.);
        }`,
      toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3
    });
    this.passes=new T.Scene();
    this.screen=new T.Camera();
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2));
    this.quad.frustumCulled=false;
    this.passes.add(this.quad);
    this.blurPass=new T.ShaderMaterial({
      vertexShader:fullscreen,fragmentShader:blur,depthWrite:false,depthTest:false,
      uniforms:{source:{value:this.mask.texture},delta:{value:new T.Vector2()}}
    });
    const values={sceneColor:color,uStrike:0,uLift:0,uReveal:0,dashes:0,aspect:1,distortion:0,bend:0,fieldTexture:this.field.texture,
      outlineColor:new T.Color(),uWidth:1,uOpacity:1,uSecondOpacity:0,uRatio:1,uCssSize:new T.Vector2(),
      uStep:0,uWobble:0,uPressure:0,uBreak:0,uSpacing:0,region:new T.Vector4(),coverage:.5,glow:0};
    this.ink=new T.ShaderMaterial({
      vertexShader:fullscreen,fragmentShader:markerKernel,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
      uniforms:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]))
    });
    this.size=new T.Vector2();
    this.lastMatrix=new T.Matrix4();
    this.tmp=new T.Matrix4();
    this.projectPanel=new T.Matrix4();
    this.box=new T.Box3();
    this.receiverBounds=new T.Box3();
    this.pt=new T.Vector2();
    this.savedClear=new T.Color();
  }

  render(time, settings, active, reduced, renderScene = true) {
    const {renderer,scene,camera}=this;
    if (renderScene) renderer.render(scene,camera);
    if (!settings.enabled || settings.opacity<=0 || !active){this.last=null;return;}
    renderer.getDrawingBufferSize(this.size);
    const [width,height]=[Math.round(this.size.x*.8),Math.round(this.size.y*.8)];
    const resized=this.mask.width!==width||this.mask.height!==height;
    this.tmp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const cached=!resized&&this.last===active&&!active.movingMount&&this.tmp.equals(this.lastMatrix);
    if(resized)for(const target of [this.mask,this.work,this.field])target.setSize(width,height);
    if(!cached){
    this.last=active;this.lastMatrix.copy(this.tmp);
    const layers=camera.layers.mask;
    const background=scene.background;
    renderer.getClearColor(this.savedClear);
    const clearAlpha=renderer.getClearAlpha();
    scene.background=null;
    const previousOverride=scene.overrideMaterial;
    this.silhouette.uniforms.resolution.value.set(width,height);
    renderer.setClearColor(0x000000,0);
    renderer.setRenderTarget(this.mask);
    const maskClear=renderer.autoClear;
    renderer.autoClear=true;
    camera.layers.set(1);
    scene.overrideMaterial=this.silhouette;
    renderer.render(scene,camera);
    renderer.autoClear=maskClear;
    renderer.setClearColor(this.savedClear,clearAlpha);
    camera.layers.mask=layers;
    scene.overrideMaterial=previousOverride;
    scene.background=background;

    this.quad.material=this.blurPass;
    this.blurPass.uniforms.source.value=this.mask.texture;
    this.blurPass.uniforms.delta.value.set(1/width,0);
    renderer.setRenderTarget(this.work);
    renderer.render(this.passes,this.screen);
    this.blurPass.uniforms.source.value=this.work.texture;
    this.blurPass.uniforms.delta.value.set(0,1/height);
    renderer.setRenderTarget(this.field);
    renderer.render(this.passes,this.screen);
    }
    this.quad.material=this.ink;
    const uniform=this.ink.uniforms;
    uniform.dashes.value=settings.style==='control'?1:0;
    uniform.uOpacity.value=settings.opacity;
    uniform.coverage.value=settings.coverage;
    uniform.glow.value=settings.glow;
    uniform.aspect.value=camera.aspect;uniform.distortion.value=settings.distortion;uniform.bend.value=settings.bend;
    // Animate only the ink, independently of the cached depth silhouette.
    const ratio=renderer.getPixelRatio();
    uniform.uRatio.value=ratio;
    uniform.uCssSize.value.copy(this.size).divideScalar(ratio);
    const shortEdge=Math.min(this.size.x,this.size.y)/ratio;
    const scale=Math.min(1,Math.max(.68,shortEdge/630));
    const fine=active.reelMeshes?.length||active.config.type==='inspect'||active.config.type==='print';
    const scaleInk=scale*(fine ? .92 : 1);
    uniform.uLift.value=settings.lift*(active.inkReceiver ? .26 : active.screen ? .44 : 1);
    uniform.uStrike.value=settings.strike;
    uniform.uReveal.value=settings.reveal;
    uniform.uWidth.value=settings.width*scaleInk;
    uniform.uWobble.value=settings.wobble*scaleInk;
    uniform.uPressure.value=settings.pressure;
    uniform.uBreak.value=settings.breakup;
    uniform.uSpacing.value=settings.spacing*scaleInk;
    uniform.uStep.value=reduced||!settings.wobble?0:Math.floor(time*settings.inkRate)%4096;
    uniform.uSecondOpacity.value=settings.secondary;
    const panel=active.screen?.panel;
    if(panel){
      if(!panel.geometry.boundingBox)panel.geometry.computeBoundingBox();
      this.projectPanel.multiplyMatrices(this.tmp,panel.matrixWorld);
      this.box.copy(panel.geometry.boundingBox).applyMatrix4(this.projectPanel);
    }else this.box.copy(active.bounds).applyMatrix4(this.tmp);
    if(active.inkReceiver){
      const glass=active.inkReceiver;
      if(!glass.geometry.boundingBox)glass.geometry.computeBoundingBox();
      this.projectPanel.multiplyMatrices(this.tmp,glass.matrixWorld);
      this.box.union(this.receiverBounds.copy(glass.geometry.boundingBox).applyMatrix4(this.projectPanel));
    }
    const {min,max}=this.box;
    uniform.region.value.set(.5+.25*(min.x+max.x),.5+.25*(min.y+max.y),
      .25*(max.x-min.x),.25*(max.y-min.y));
    renderer.setRenderTarget(null);
    const autoClear=renderer.autoClear;
    renderer.autoClear=false;
    // Clip to the projected glass or physical object, allowing for the lens.
    const rect=this.box;
    const margin=.10+Math.abs(settings.bend)*1.4+Math.abs(settings.distortion)*.08;
    const {x:w,y:h}=renderer.getSize(this.pt);
    const x=Math.max(0,Math.floor((1+rect.min.x-margin)*w/2));
    const y=Math.max(0,Math.floor((1+rect.min.y-margin)*h/2));
    renderer.setScissor(x,y,Math.max(1,Math.ceil((1+rect.max.x+margin)*w/2)-x),Math.max(1,Math.ceil((1+rect.max.y+margin)*h/2)-y));
    renderer.setScissorTest(true);
    renderer.render(this.passes,this.screen);
    renderer.setScissorTest(false);
    renderer.autoClear=autoClear;
  }
}
