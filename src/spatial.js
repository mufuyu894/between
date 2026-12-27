// AngularSpring ported from kivvng's motion-spatial-parallax/references/Spring.ts (MIT).
import {Vector2, Vector3, MathUtils} from 'three';

export class AngularSpring {
  value = 0;
  velocity = 0;
  target = 0;
  min = -0.26;
  max = 0.26;
  stiffness = 280;
  damping = 29;
  step(dt, bounce) {
    const acceleration=this.stiffness*(this.target-this.value)-this.damping*this.velocity;
    this.velocity+=acceleration*dt;
    this.value+=this.velocity*dt;
    if (this.value<this.min) {this.value=this.min;this.velocity*=bounce;}
    if (this.value>this.max) {this.value=this.max;this.velocity*=bounce;}
  }
}

export class SpatialResponse {
  constructor() {
    this.pointer = new Vector2();
    this.camera = new Vector3();
    this.background = new Vector2();
    this.hud = new Vector2();
    this.yaw = new AngularSpring();
    this.pitch = new AngularSpring();
    this.remainder = 0;
  }
  point(x,y) {this.pointer.set(x,y);}
  frame(dt,settings,rotor,inner,grid,label,reduced) {
    const strength = settings.enabled&&!reduced ? settings.strength : 0;
    const x=this.pointer.x*strength, y=this.pointer.y*strength;
    this.camera.x=MathUtils.lerp(this.camera.x,x*.32,1-Math.exp(-6.5*dt));
    this.camera.y=MathUtils.lerp(this.camera.y,-y*.20,1-Math.exp(-6.5*dt));
    const blend=(layer, weight, speed) => {
      layer.x=MathUtils.lerp(layer.x,x*weight,1-Math.exp(-speed*dt));
      layer.y=MathUtils.lerp(layer.y,y*weight,1-Math.exp(-speed*dt));
    };
    blend(this.background,-8,4.5);
    blend(this.hud,6,7);
    grid.style.transform=`translate(${this.background.x}px,${this.background.y}px)`;
    label.style.transform=`translate(${this.hud.x}px,${this.hud.y}px)`;
    for(const spring of [this.yaw,this.pitch]) {
      spring.stiffness=settings.stiffness;
      spring.damping=settings.damping;
    }
    this.yaw.target=x*.2;
    this.pitch.target=y*.13;
    this.remainder+=Math.min(dt,.05);
    const step=1/120;
    while(this.remainder>=step) {
      this.yaw.step(step,-.30);
      this.pitch.step(step,-.30);
      this.remainder-=step;
    }
    rotor.rotation.y=this.yaw.value;
    inner.rotation.x=this.pitch.value;
  }
}
