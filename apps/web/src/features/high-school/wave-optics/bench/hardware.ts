import { brass, disc, glass, graphite, ramp, steel, tau, View } from "../../instruments/projection";

export function rail(v:View) {
  const c=v.ctx;
  // Perforated optical table, rail shadow, machined channels and graduations.
  v.plane([0,-165,0],[1,0,0],[0,0,1],ctx=>{
    ctx.fillStyle="#7194b335";
    ctx.beginPath();
    for (let i=-24;i<=24;i++) for (let j=-11;j<=10;j++) {
      ctx.moveTo(38*i+4,38*j); ctx.arc(38*i,38*j,3.6,0,tau);
    }
    ctx.fill();
    ctx.fillStyle=ramp(ctx.createLinearGradient(0,-130,0,150),["#02081300","#000716c9","#01050c","#00040e9e","#00061000"]);
    ctx.fillRect(-500,-130,1000,280);
  });
  v.box(0,-149,0,982,24,112,graphite);
  v.box(0,-132,0,986,9,109,steel);
  v.box(0,-124,0,983,9,108,graphite);
  for (const z of [-43,43]) v.box(0,-117,z,975,7,16,steel);
  v.plane([-480,-132,55],[1,0,0],[0,-1,0],ctx=>{
    ctx.fillStyle="#e5edf8";
    ctx.fillRect(0,-5,960,14);
    ctx.fillStyle="#193349";
    for(let i=0;i<=192;i++) ctx.fillRect(i*5,-5,i%10 ? 1 : 1.6,i%10 ? i%5 ? 4 : 8 : 12);
  });
  c.lineCap="round";
  v.path([[-484,-151,57],[484,-151,57]],undefined,"#8ab3cf78",1.3);
  for(const x of [-466,466]) v.box(x,-139,0,11,43,118,graphite);
}

export function mount(v:View,x:number,top=-46) {
  v.box(x,-108,0,91,15,126,graphite);
  v.box(x,-98,0,79,6,111,steel);
  v.cylinder(x,-92,10,27,graphite,true);
  if (top > -90) v.cylinder(x,(-90+top)/2,top+90,11,steel,true);
  v.cylinder(x,-79,23,17,graphite,true);
  v.cylinder(x,-68,4,18,brass,true);
  v.cylinder(x,-75,17,8,steel,true,19);
  v.plane([x,-107,64],[1,0,0],[0,-1,0],c=>{
    for (const x0 of [-35,35]) {
      c.save(); c.translate(x0,0); disc(c,5,"#adbdc6"); disc(c,3,"#061220"); c.restore();
    }
    c.fillStyle="#63d9f9"; c.fillRect(-11,-1.5,22,3);
  });
}

export function source(v:View, color:string) {
  mount(v,-367,-30);
  // Draw from the emission aperture back towards the viewer. Successive
  // collars hide the flat end caps of the previous barrel segment.
  v.cylinder(-216,0,10,29,graphite);
  v.cylinder(-222,0,5,35,steel);
  v.cylinder(-239,0,33,35,graphite);
  v.cylinder(-259,0,10,42,brass);
  v.cylinder(-296,0,66,44,graphite);
  for (let i=6;i>=0;i--) v.cylinder(-320+i*8,0,5,49,graphite);
  v.cylinder(-330,0,8,47,steel);
  v.cylinder(-384,0,100,46,graphite);
  v.cylinder(-436,0,9,47,brass);
  v.cylinder(-447,0,16,46,graphite);
  v.cylinder(-459,0,8,45,steel);
  v.cylinder(-469,0,12,39,graphite);
  v.cylinder(-478,0,8,25,steel);
  v.cylinder(-484,0,6,18,graphite);
  v.face(-488,c=>{
    disc(c,13,"#030813","#587585");
    for(let n=0;n<6;n++) {
      c.rotate(tau/6); c.fillStyle="#dfb473"; c.fillRect(-1.7,5,3.4,4.2);
    }
  });
  v.plane([-414,2,47],[1,0,0],[0,-1,0],c=>{
    c.fillStyle="#0c1822"; c.fillRect(-7,-11,80,23);
    c.fillStyle="#e1eff8"; c.font="bold 13px monospace"; c.fillText("OPTICS",0,5);
    c.fillStyle=color; c.fillRect(57,-4,8,8);
  });
  v.glow([-208,0,0],52,color,.9);
  v.glow([-208,0,0],13,"#ffffff");
  v.glow([-352,0,47],14,color,.45);
}

export function rim(v:View,x:number,r:number,active=false) {
  mount(v,x,-r+11);
  v.cylinder(x,0,26,r,graphite);
  v.cylinder(x-7,0,6,r+1,active ? brass : steel);
  v.cylinder(x-15,0,8,r-3,graphite);
  v.cylinder(x,r+3,12,12,steel,true);
  v.cylinder(x,r+12,10,15,active ? brass : graphite,true);
  v.face(x-20,c=>{
    disc(c,r-3,"#122235","#9caec2",1.5);
    c.fillStyle=active ? "#ffe1ac" : "#c1d6ed";
    for (let i=0; i<72; i++) {
      c.fillRect(r-11,0,i%9 ? 4 : 8,i%9 ? 1 : 2);
      c.rotate(tau/72);
    }
    disc(c,r-15,"#04101c",active ? "#f7bb79" : "#9fbdca",2);
  });
}

export function lens(v:View,x:number,r:number,axis?:number,active=false) {
  rim(v,x,r,active);
  const inner = r-17;
  v.face(x-21,c=>{
    disc(c,inner,ramp(c.createLinearGradient(-inner,-inner,inner,inner),
      ["#7eccfc","#1c4359","#0b1d39","#154b78","#7ae3ff"]));
    disc(c,inner,ramp(c.createLinearGradient(-inner,0,inner,inner),glass));
    c.beginPath(); c.arc(0,0,inner-5,3.2,4.8);
    c.strokeStyle="#c5f9ffc4"; c.lineWidth=3; c.stroke();
    if (axis === undefined) return;
    c.rotate(-axis*tau/360);
    c.fillStyle=active ? "#ffcb80" : "#93f9ff";
    c.fillRect(-inner,-1.8,inner*2,3.6);
    for (const s of [-1,1]) {
      c.save(); c.translate(s*inner,0); disc(c,5,active ? "#ffbb5a" : "#78ebff"); c.restore();
    }
  });
}

export function detector(v:View,x:number,texture:HTMLCanvasElement | null,power=0) {
  mount(v,x,-84);
  v.box(x,0,0,19,201,262,graphite);
  v.face(x-10,c=>{
    c.fillStyle="#071324"; c.fillRect(-125,-94,250,188);
    c.strokeStyle="#95a9c4"; c.lineWidth=2; c.strokeRect(-120,-88,240,176);
    if (texture) c.drawImage(texture,-118,-86,236,172);
    c.fillStyle=ramp(c.createLinearGradient(-100,-80,100,90),["#c9dbfc38","#659ec100","#43629a0a"]);
    c.fillRect(-118,-86,236,172);
    if (power > 1e-10) {
      c.globalAlpha = Math.sqrt(power*2);
      disc(c,48,ramp(c.createRadialGradient(0,0,0,0,0,48),["#ffffff","#92faff","#2ecdff","#0088ff00"]));
    }
  });
}
