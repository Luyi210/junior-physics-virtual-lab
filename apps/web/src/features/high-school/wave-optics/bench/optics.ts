import { wavelengthToVisibleHex } from "@physics-lab/physics/high-school/electricityOptics";
import { polarized, reflective, transmission, type OpticalSettings, type WaveKind } from "@physics-lab/physics/high-school/waveOptics";
import { detector, lens, mount, rail, rim, source } from "./hardware";
import { brass, disc, glass, graphite, ramp, steel, type Point, View } from "../../instruments/projection";

export function beamColor(id:WaveKind, p:OpticalSettings) {
  return polarized(id) ? "#9deaff" : p.rgb ? "#fff9e4" : wavelengthToVisibleHex(p.wavelengthNm);
}

interface Scene {
  v:View; id:WaveKind; p:OpticalSettings; texture:HTMLCanvasElement;
  phase:number | null; color:string; stages:number;
}

// Luminous volumes and advancing glints indicate path and direction only.
// They never move the fringes or produce numerical measurements.
function beam({v,id,color,phase,stages}:Scene, stage:number, a:Point, b:Point, power=1, spread=0) {
  if (power < 1e-10) return;
  const c = v.ctx;
  c.save();
  c.globalCompositeOperation="lighter";
  c.globalAlpha = Math.sqrt(power);
  const [x,y,z]=a, [endX,endY,endZ]=b;
  if (spread) {
    const side = (sign:number):Point => [endX,endY+sign*spread,endZ];
    v.path([a,side(-1),side(1)],v.gradient(side(-1),side(1),[color+"04",color+"4a",color+"04"]));
    for (const s of [-1,1]) v.path([a,side(s)],undefined,color+"58",1);
  }
  // Do not wash out the dark centre of the reflected pattern. Taper the
  // guide ray at the plate while preserving the underlying field texture.
  for (const [w,opacity] of [[33,"09"],[16,"17"],[7,"36"],[2.4,"e6"]] as const) {
    const ink=color+opacity;
    let stroke:string|CanvasGradient=ink;
    if (reflective(id) && (stage===1 || stage===2)) {
      const [from,to]=stage===1 ? [a,b] : [b,a];
      const taper=c.createLinearGradient(...v.project(from),...v.project(to));
      taper.addColorStop(.82,ink); taper.addColorStop(1,color+"00");
      stroke=taper;
    }
    v.path([a,b],undefined,stroke,w);
  }
  const k=phase===null ? -1 : phase*stages-stage;
  if (k>=0 && k<1) {
    const at = (t:number):Point=>[x+(endX-x)*t,y+(endY-y)*t,z+(endZ-z)*t];
    const tail=at(Math.max(0,k-.24)), point=at(k);
    if (k>0) v.path([tail,point],undefined,v.gradient(tail,point,[color+"00","#ffffff"]),4);
    v.glow(point,17,color,.82);
  }
  c.restore();
}

function reflection(scene:Scene) {
  const {v,id,p,texture}=scene;
  const splitter = 8;
  let target = 350;
  if (id === "newton") {
    // Optical stack seen along the normal. Separation is exaggerated.
    rim(v,378,106,true);
    const airGap=p.gapNm*.081;
    target = 353-airGap-22;
    v.cylinder(356-airGap/2,0,airGap+5,89,glass);
    v.cylinder(target+11,0,22,96,steel);
    v.face(target,c=>{
      disc(c,92,"#071527","#c4eeff",2);
      c.save();
      disc(c,87,"#04101c");
      c.clip();
      // This small inclined surface only resolves the central part. Show the
      // inner ±1.8 mm here and the full ±3.6 mm on the calibrated screen.
      const side=texture.width/2;
      c.drawImage(texture,side/2,side/2,side,side,-87,-87,174,174);
      c.fillStyle=ramp(c.createLinearGradient(-85,-85,70,70),["#f0ffff56","#d9fcff05","#7dcdfa09","#d5ffff38"]);
      c.fillRect(-87,-87,174,174); c.restore();
      c.beginPath(); c.arc(0,0,89,3.22,4.98); c.strokeStyle="#fff"; c.lineWidth=2; c.stroke();
    });
  } else {
    mount(v,357,-79);
    const wedge=id==="wedge";
    const gap=wedge ? p.slopeNmPerMm*.32 : 0;
    v.box(364,0,0,14,189,239,wedge ? steel : brass);
    v.face(356,c=>{
      c.fillStyle="#0c263c"; c.fillRect(-109,-85,218,170);
      c.drawImage(texture,-103,-81,206,162);
    });
    if (wedge) {
      // Pivot at the left contact line, opening toward positive screen x.
      v.plane([356,0,-108],[-gap/216,0,1],[0,-1,0],c=>{
        c.fillStyle=ramp(c.createLinearGradient(0,0,217,128),glass);
        c.fillRect(0,-86,216,172); c.strokeStyle="#abf2ff"; c.lineWidth=3; c.strokeRect(0,-86,216,172);
      });
      v.box(356-gap/2,0,111,gap,170,9,brass);
      target=356-gap/2;
    }
  }

  mount(v,splitter,-66);
  // 45° beam splitter transmits the incident beam. Light travelling back
  // along -X is reflected into the microscope on +Y.
  const plate:Point[]=[[splitter-64,64,-62],[splitter+64,-64,-62],[splitter+64,-64,62],[splitter-64,64,62]];
  v.box(splitter,-91,-51,53,14,70,graphite);
  v.cylinder(splitter,26,242,8,steel,true,-76);
  v.cylinder(splitter,-82,19,15,graphite,true,-76);
  v.box(splitter,146,-42,20,17,75,graphite);
  v.box(splitter+29,-69,0,76,9,16,steel);
  v.box(splitter+63,-64,0,13,9,131,graphite);
  v.path(plate,v.gradient(plate[0]!,plate[2]!,glass),"#bcfaff",2);
  v.path([plate[2]!,plate[3]!],undefined,"#86c9e8",6);
  v.path([plate[2]!,plate[3]!],undefined,"#fff",1.4);
  v.cylinder(splitter,134,73,29,graphite,true);
  v.cylinder(splitter,148,8,32,steel,true);
  v.cylinder(splitter,109,7,30,brass,true);
  v.cylinder(splitter,96,11,24,steel,true);
  beam(scene,0,[-211,0,0],[splitter,0,0],1,17);
  beam(scene,1,[splitter,0,0],[target,0,0],.54,45);
  // Offset the return path slightly in depth to keep both arrows legible.
  beam(scene,2,[target,0,16],[splitter,0,16],.22);
  beam(scene,3,[splitter,0,16],[splitter,91,16],.22);
  v.glow([splitter,0,0],43,scene.color,.64);
}

function polarization(scene:Scene) {
  const {v,id,p}=scene;
  const angles=id==="three" ? [0,p.angleDeg,90] : [0,p.angleDeg];
  const stations=id==="three" ? [-93,64,220,415] : [-44,179,415];
  detector(v,415,null,transmission(angles));
  for (let i=angles.length-1;i>=0;i--) {
    const x=stations[i]!;
    beam(scene,i+1,[x+13,0,0],[stations[i+1]!-19,0,0],transmission(angles.slice(0,i+1)));
    lens(v,x,72,angles[i],i===1);
  }
  beam(scene,0,[-211,0,0],[stations[0]!-20,0,0]);
}

function openings(scene:Scene) {
  const {v,id,p,color,texture}=scene;
  const double=id==="double-slit";
  const stop=double ? -22 : -72;
  const end=double ? 213+64*p.distanceM : 408;
  const count=double ? 2 : id==="grating" ? p.slitCount : 1;
  const pitch=double ? p.spacingMm*124 : p.spacingMm*63;
  const width=double ? 5 : count===1 ? p.widthMm*124 : pitch*p.duty;
  const centers=Array.from({length:count},(_,i)=>(i-(count-1)/2)*pitch);
  detector(v,end,texture);
  if (!double) {
    beam(scene,2,[161,0,0],[end-11,0,0],.36,24);
    lens(v,149,76);
  }
  for (const z of centers) {
    beam(scene,1,[stop+10,0,z],[double ? end-11 : 129,0,0],.65/count, double ? 63 : 48);
  }
  rim(v,stop,81,true);
  v.face(stop-21,c=>{
    disc(c,64,ramp(c.createLinearGradient(-65,-65,65,65),["#445469","#050c16","#223d4c"]));
    c.fillStyle=color; c.shadowColor=color; c.shadowBlur=7*v.scale;
    if(id==="aperture") disc(c,width/2,color,"#e0ffff");
    else for (const z of centers) c.fillRect(z-width/2,-33,width,66);
  });
  beam(scene,0,[-211,0,0],[stop-21,0,0],1,35);
}

export function renderBench(v:View,id:WaveKind,p:OpticalSettings,texture:HTMLCanvasElement,phase:number|null) {
  const c=v.ctx;
  c.imageSmoothingQuality="high";
  c.clearRect(0,0,c.canvas.width,c.canvas.height);
  const stages = reflective(id) || id==="three" ? 4 : id==="double-slit" ? 2 : 3;
  const scene = {v,id,p,texture,phase,color:beamColor(id,p),stages};
  rail(v);
  if (reflective(id)) reflection(scene);
  else if (polarized(id)) polarization(scene);
  else openings(scene);
  source(v,scene.color);
}
