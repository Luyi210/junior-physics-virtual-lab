// Orthographic camera looking down and along the bench. X follows the rail,
// Y points up, Z runs across the table. Projecting the few
// machined surfaces directly keeps depth and rotation on phones without WebGL.
export type Point = [number, number, number];
export type XY = [number, number];
export type Frame = { width:number; height:number; depth:number; round?:boolean };
type Finish = string | CanvasGradient;
export const tau = Math.PI * 2;
export const steel = ["#17283c","#7996ae","#edfcff","#9ab6cf","#36516b","#182638","#314e62","#88a6bd"];
export const graphite = ["#090e16","#354c61","#718da3","#293e54","#152334","#080d15","#182637","#374657"];
export const brass = ["#5a321b","#d88b46","#fff1be","#e9ad5f","#a35f28","#613310","#ad692a","#ffce81"];
export const glass = ["#d0ffffa8","#4ea1d236","#081f3d84","#67e3fc50","#d5ffffbf"];

export function ramp(g: CanvasGradient, colors: string[]) {
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}

export class View {
  readonly ctx: CanvasRenderingContext2D;
  readonly scale: number;
  readonly project: (p:Point)=>XY;
  constructor(ctx:CanvasRenderingContext2D, angle:number, tilt:number, frame?:Frame) {
    this.ctx = ctx;
    const a = angle * tau/360, e = tilt * tau/360;
    const c = Math.cos(a), s = Math.sin(a), h = Math.sin(e), v = Math.cos(e);
    const {width, height} = ctx.canvas;
    if (frame) {
      // Keep the entire working volume in view at either end of a gesture.
      // The frame is fixed for a run. A moving mass must never move the ruler.
      // The silhouette of a circular platform is invariant under yaw.
      const span = frame.round ? frame.width : frame.width*c+frame.depth*s;
      const reach = frame.round ? frame.depth : frame.width*s+frame.depth*c;
      const k = this.scale = Math.min(width/(span+22), height/(frame.height*v+reach*h+18));
      this.project = ([x,y,z]) => [width/2 + (x*c+z*s)*k, height/2 + (-y*v+(z*c-x*s)*h)*k];
      return;
    }
    const bottom = 163*v + (497*s+65*c)*h;
    const top = Math.max(173*v, 111*v + (402*s+133*c)*h);
    const k = this.scale = Math.min(width/(Math.max(508*c+69*s,417*c+138*s)*2+44), height/(top+bottom+34));
    this.project = ([x,y,z]) => [width/2 + (x*c+z*s)*k, (height+(top-bottom)*k)/2 + (-y*v+(z*c-x*s)*h)*k];
  }

  // Local plane with unit basis u, v. Textures, circular edges, axes and ticks
  // share a transform so markings stay on the glass when the camera moves.
  plane(origin:Point, u:Point, v:Point, draw:(c:CanvasRenderingContext2D)=>void) {
    const [x,y] = this.project(origin);
    const offset = ([i,j,k]:Point) => this.project([origin[0]+i, origin[1]+j, origin[2]+k]);
    const [a,b] = offset(u), [d,e] = offset(v);
    const c = this.ctx;
    c.save();
    c.setTransform(a-x,b-y,d-x,e-y,x,y);
    draw(c);
    c.restore();
  }

  face(x:number, draw:(c:CanvasRenderingContext2D)=>void, y=0) {
    this.plane([x,y,0],[0,0,1],[0,-1,0],draw);
  }

  gradient(a:Point, b:Point, colors:string[]) {
    return ramp(this.ctx.createLinearGradient(...this.project(a), ...this.project(b)),colors);
  }

  path(points:Point[], fill?:Finish, stroke?:Finish, weight=1) {
    const c = this.ctx;
    c.beginPath();
    points.forEach((p,i)=>i ? c.lineTo(...this.project(p)) : c.moveTo(...this.project(p)));
    if (fill) { c.closePath(); c.fillStyle=fill; c.fill(); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=Math.max(.6,weight*this.scale); c.stroke(); }
  }

  box(x:number,y:number,z:number,w:number,h:number,d:number, colors:string[]) {
    const l=x-w/2, r=x+w/2, t=y+h/2, b=y-h/2, f=z+d/2, k=z-d/2;
    const front = this.gradient([l,t,f],[l,b,f],colors);
    this.path([[l,t,k],[r,t,k],[r,t,f],[l,t,f]],this.gradient([l,t,k],[l,t,f],[colors[1]!,colors[3]!,colors[2]!]),"#bddfff64");
    this.path([[l,t,k],[l,t,f],[l,b,f],[l,b,k]],colors[4],"#a4c7e65e");
    this.path([[l,t,f],[r,t,f],[r,b,f],[l,b,f]],front,"#0c152e8c");
  }

  // The common tangents of two projected circular rims bound the barrel.
  cylinder(x:number,y:number,length:number,r:number,colors:string[],vertical=false,z=0) {
    const c=this.ctx;
    const a:Point = vertical ? [x,y-length/2,z] : [x+length/2,y,z];
    const b:Point = vertical ? [x,y+length/2,z] : [x-length/2,y,z];
    const u:Point = vertical ? [1,0,0] : [0,1,0];
    const v:Point = [0,0,1];
    const [x0,y0]=this.project(a), [x1,y1]=this.project(b);
    const dx=x1-x0, dy=y1-y0, len=Math.hypot(dx,dy);
    if (!len) return;
    const nx=-dy/len*r*this.scale, ny=dx/len*r*this.scale;
    const finish = ramp(c.createLinearGradient(x0+nx,y0+ny,x0-nx,y0-ny),colors);
    this.plane(a,u,v,ctx=>disc(ctx,r,colors[3]!));
    c.beginPath(); c.moveTo(x0+nx,y0+ny); c.lineTo(x1+nx,y1+ny);
    c.lineTo(x1-nx,y1-ny); c.lineTo(x0-nx,y0-ny); c.closePath();
    c.fillStyle=finish; c.fill();
    this.plane(b,u,v,ctx=>disc(ctx,r,ramp(ctx.createLinearGradient(-r,0,r,r),[colors[4]!,colors[1]!,colors[4]!]),"#def5ff9c"));
  }

  glow(point:Point,r:number,color:string, power=1) {
    const c=this.ctx, [x,y]=this.project(point);
    c.save();
    c.globalCompositeOperation="lighter";
    c.globalAlpha *= power;
    c.fillStyle=ramp(c.createRadialGradient(x,y,0,x,y,r*this.scale),[color+"ff",color+"65",color+"20",color+"00"]);
    c.fillRect(x-r*this.scale,y-r*this.scale,2*r*this.scale,2*r*this.scale);
    c.restore();
  }
}

export function disc(c:CanvasRenderingContext2D, radius:number, fill:Finish, stroke?:Finish, width=1) {
  c.beginPath(); c.arc(0,0,radius,0,tau);
  c.fillStyle=fill; c.fill();
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}
