import type { ReactNode } from "react";
import { chargedTrack, detachAngle, formatSceneValue as fmt, launchDelay, type SceneModel } from "./gaokaoSceneModels";

const first = "var(--gk-first)", second = "var(--gk-second)", third = "var(--gk-third)";
const field = "#73cfcf", copper = "#eaa277", steel = "#76949e", faint = "#41606d", plate = "#2a4855";
const rad = Math.PI / 180;
type Point = [number, number];

function line(x1: number, y1: number, x2: number, y2: number, color = steel, width = 2) {
  return <line {...{x1,y1,x2,y2}} stroke={color} strokeWidth={width} strokeLinecap="round"/>;
}
function label(x: number, y: number, text: string, anchor: "start" | "middle" | "end" = "middle") {
  return <text x={x} y={y} textAnchor={anchor}>{text}</text>;
}
function bead(x: number, y: number, r: number, ink = first) {
  return <g fill={ink}><circle cx={x} cy={y} r={r}/>
    {r > 7 && <><circle cx={x} cy={y} r={r-.7} stroke="#fff" opacity=".25" fill="none"/>
      <ellipse cx={x-r*.29} cy={y-r*.34} rx={r*.28} ry={r*.15} fill="#fff" opacity=".62" transform={`rotate(-28 ${x-r*.29} ${y-r*.34})`}/></>}
  </g>;
}
function box(x: number, y: number, w: number, h: number, ink: string) {
  return <g><rect x={x} y={y} width={w} height={h} rx="2" fill={ink} fillOpacity=".45" stroke={ink} strokeWidth="1.8"/>
    {w > 16 && h > 8 && line(x+4,y+3,x+w-4,y+3,ink,1)}</g>;
}
function arrow(x: number, y: number, dx: number, dy: number, ink: string) {
  const length = Math.hypot(dx,dy);
  if (length < .8) return null;
  const tip = Math.min(7, length * .52), angle = Math.atan2(dy,dx) / rad;
  return <g transform={`translate(${x} ${y}) rotate(${angle})`} fill={ink}>
    {line(0,0,length-tip*.55,0,ink,2.7)}
    <path d={`M ${length} 0 l ${-tip} ${-tip*.5} v ${tip} z`}/></g>;
}
function rail(x1: number, x2: number, y: number) {
  return <g><rect x={x1} y={y} width={x2-x1} height="5" rx="2" fill={plate}/>
    {line(x1,y,x2,y,steel,1.6)}
    {Array.from({length:Math.floor((x2-x1)/16)}, (_,i) => <path key={i} d={`M ${x1+5+i*16} ${y+1} l -3 4`} stroke={steel} opacity=".55"/>)}</g>;
}
function trace(map: (u: number) => Point, end: number, ink: string, guide = false) {
  const steps = 128;
  const points = Array.from({length: steps+1},(_,i) => map(i*end/steps).map(n => n.toFixed(2)).join(",")).join(" ");
  return <polyline points={points} fill="none" stroke={ink} strokeWidth={guide?1.4:2.7} strokeDasharray={guide?"3 5":undefined} strokeLinejoin="round" strokeLinecap="round"/>;
}
function trail(map: (u: number) => Point, value: number, maximum: number, ink: string) {
  // Equally spaced samples of this model's independent variable. No frame-time animation.
  const delta = maximum/34;
  return <>{[4,3,2,1].map(k => value-k*delta >= 0 &&
    <circle key={k} cx={map(value-k*delta)[0]} cy={map(value-k*delta)[1]} r={3.3-k*.3} fill={ink} opacity={.76-k*.12}/>)}</>;
}
function fieldMarks(x: number, y: number, cols: number, rows: number, spacingX: number, spacingY: number, outward = false) {
  return <g stroke={field} opacity=".44" strokeWidth="1.1">{Array.from({length: cols*rows}, (_,i) => {
    const cx = x+(i%cols)*spacingX, cy = y+Math.floor(i/cols)*spacingY;
    return outward ? <g key={i}><circle cx={cx} cy={cy} r="3.4" fill="none"/><circle cx={cx} cy={cy} r="1.1" fill={field} stroke="none"/></g>
      : <path key={i} d={`M ${cx-2} ${cy-2} l 4 4 m -4 0 l 4 -4`}/>;
  })}</g>;
}
function pair(a: string, b: string, va: number, vb: number, blocks = false) {
  return <>{rail(24,276,101)}
    {blocks ? <>{box(100,77,28,23,first)}{box(130,77,28,23,second)}</> :
      <>{bead(112,86,14,first)}{bead(141,86,14,second)}</>}
    {arrow(112,58,va*45,0,first)}{arrow(141,39,vb*45,0,second)}
    {label(111,124,a)}{label(146,124,b)}{label(150,152,"碰后瞬间 · 向右为正")}</>;
}

function apparatus(i: number, x: number, m: SceneModel): ReactNode {
  const values = m.curves.map(c => c.at(x));
  switch (i) {
    case 2: {
      const v = x/(1+x);
      let edge = 24;
      return <>{bead(110,62,11,third)}{bead(139,62,17,second)}{arrow(111,37,114*v,0,third)}{arrow(140,22,114*v,0,second)}
        {label(150,98,"两者共速　V/v = "+fmt(v))}
        <rect x="24" y="112" width="252" height="13" rx="2" fill={plate}/>
        {values.map((share,k) => {
          const start = edge; edge += 252*share;
          return <rect key={k} x={start} y="112" width={252*share} height="13" fill={[first,second,third][k]}/>;
        })}{label(150,150,"入射动能的分配")}</>;
    }
    case 3: {
      const cx = 124, cy = 83, r = 48;
      return <><path d="M160 51 H197 V115 H160" fill={field} fillOpacity=".13" stroke={field}/>{label(201,34,"小磁场区")}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={steel} strokeWidth="4"/>
        {[0,120,240].map(phase => {
          const angle = (x+phase)*rad, px = cx+r*Math.cos(angle), py = cy+r*Math.sin(angle);
          const inside = px>=160 && py>=51 && py<=115;
          return <g key={phase}>{line(cx,cy,px,py,faint,1.4)}{inside && <circle cx={px} cy={py} r="10" stroke={first} fill="none"/>}
            {bead(px,py,5.5,inside ? first : copper)}</g>;
        })}{bead(cx,cy,4,steel)}{label(150,155,"转角 "+fmt(x)+"°")}</>;
    }
    case 4: return pair("B","A",values[0],values[1]);
    case 5: {
      const heat = x*x/100;
      return <>{rail(20,277,87)}<rect x="114" y="61" width="67" height="56" rx="15" fill={plate} stroke={steel}/>
        <rect x="118" y="64" width="59" height="50" rx="12" fill="#ff8849" opacity={.13 + heat*.54}/>
        {[123,134,145,156,167].map(z => <path key={z} d={`M ${z} 63 q 10 25 -2 52`} fill="none" stroke={copper} strokeWidth="2.5"/>)}
        {arrow(147,45,-values[0]*3.6,0,first)}{label(146,25,"线圈所受安培力")}
        {label(265,106,"+z")}{label(150,151,"热功率 "+fmt(0.30*x*x)+" W")}</>;
    }
    case 6: {
      const map = (t: number, mass: number): Point => { const [xx,yy] = chargedTrack(t,mass); return [26+100*xx,80-100*yy]; };
      const a = (u: number) => map(u,1), b = (u: number) => map(u,1.7);
      return <><rect x="19" y="27" width="263" height="53" fill={field} fillOpacity=".12"/>
        <rect x="19" y="80" width="263" height="47" fill={field} fillOpacity=".055"/>
        {fieldMarks(34,39,13,2,20,20)}{fieldMarks(34,96,9,2,29,22)}{line(18,80,283,80,steel,1)}
        {trace(a,x,first)}{trail(a,x,m.xRange[1],first)}{bead(...a(x),5,first)}
        {x>=launchDelay && <>{trace(b,x-launchDelay,second)}{bead(...b(x-launchDelay),3.7,second)}</>}
        {label(279,21,"Ⅲ · 12B","end")}{label(279,148,"Ⅱ · 5B","end")}{label(22,100,"O")}</>;
    }
    case 7: {
      const front = 96+155*x;
      const rope = (u: number): Point => [20+(front-20)*u,90+Math.sin(Math.PI*u)*Math.max(0,17-170*x)];
      return <>{line(19,67,19,115,steel,4)}{rail(18,281,111)}{trace(rope,1,copper)}
        {box(front,89,82,21,steel)}{box(front+8,65,27,24,first)}
        {label(front+59,106,"A")}{label(front+22,58,"B")}{arrow(195,36,45,0,"#94c7ef")}{label(254,40,"E")}
        {label(150,151,x<0.10?"弹性绳松弛":x<0.4999?"弹性绳拉伸":"达到相滑临界")}</>;
    }
    case 8: {
      const cx=149, cy=25, r=96;
      const point=(a: number): Point => [cx+r*Math.sin(a*rad),cy+r*Math.cos(a*rad)];
      return <><path d="M102 50 V135 M196 50 V135" fill="none" stroke={copper} strokeWidth="4"/>
        <path d="M149 28 V132" stroke={faint} strokeDasharray="3 4"/>
        {trace(u=>point(-30+60*u),1,steel,true)}{trace(u=>point(-30+60*u),(x+30)/60,first)}
        {line(cx,cy,...point(x),steel,2.5)}{bead(cx,cy,4,steel)}{bead(...point(x),7.5,first)}
        {label(86,95,"M")}{label(213,95,"N")}{label(150,157,"沿横杆轴向观察")}</>;
    }
    case 9: {
      const bx=48+48*x, hy=76+40*x;
      return <><rect x="19" y="78" width="156" height="19" rx="9.5" fill={plate} stroke={steel}/>
        {[30,164].map(z=><circle key={z} cx={z} cy="87.5" r="5.7" fill="none" stroke={steel}/>)}
        {box(bx,54,32,23,second)}{arrow(bx+13,43,-42*x,0,first)}
        {line(bx+32,65,218,65)}<circle cx="218" cy="73" r="8" fill={plate} stroke={steel}/>
        {line(226,73,226,hy)}{box(215,hy,22,14,steel)}{line(226,hy+14,226,hy+21)}{box(217,hy+21,18,13,copper)}
        {label(91,143,"W = "+fmt(-10*x*x)+" J")}</>;
    }
    case 10: return pair("甲","乙",values[0],values[1],true);
    case 11: {
      const point=(a: number): Point => [112+96*Math.sin(a*rad),128-96*Math.cos(a*rad)];
      const [px,py]=point(x);
      return <>{rail(36,269,131)}{trace(u=>point(detachAngle*u),1,steel,true)}{trace(u=>point(detachAngle*u),x/detachAngle,copper)}
        {line(112,128,px,py,steel,4)}{bead(112,128,5,steel)}{bead(px,py,7.5,second)}
        {arrow(px,py,25*values[0]*Math.sin(x*rad),-25*values[0]*Math.cos(x*rad),first)}
        {label(245,114,"β = "+fmt(x)+"°","end")}{label(151,157,"箭长表示支持力大小")}</>;
    }
    case 12:
      return <>{label(22,34,"无场段","start")}{label(22,88,"电场段","start")}
        {[0,1].map((k) => <g key={k}><path d={`M22 ${51+54*k} h233`} stroke={plate} strokeWidth="11"/>
          <path d={`M22 ${51+54*k} h${values[k]*17}`} stroke={k===0?first:second} strokeWidth="9"/>
          {label(273,55+54*k,fmt(values[k]),"end")}</g>)}
        {label(150,151,"两段计时共 "+fmt(values[2])+" μs")}</>;
    case 13: {
      const cx=144, cy=79, r=52, br=r*.2;
      const point=(t: number): Point => [cx,cy+r-br-2*(r-br)*m.curves[0].at(t)/.2];
      return <><circle cx={cx} cy={cy} r={r} fill={plate} fillOpacity=".4" stroke={steel} strokeWidth="3"/>
        <circle cx={cx} cy={cy} r={r+4} fill="none" stroke={faint} strokeWidth="1"/>
        <path d={`M ${cx} ${cy-r+br} v ${2*(r-br)}`} stroke={faint} strokeDasharray="3 4"/>
        {trail(point,x,.2,first)}{bead(...point(x),br,first)}
        {label(150,157,x<.1?"球相对壳上行":x<.2?"球相对壳下行":"第二次碰壁")}</>;
    }
    case 14: {
      const point=(u: number): Point=>[45+181*u,42+77*u*u];
      const [px,py]=point(x);
      return <>{line(26,42,271,42)}{line(45,24,45,129)}{rail(26,271,120)}
        {trace(point,1,steel,true)}{trace(point,x,first)}{trail(point,x,1,first)}
        <path d={`M ${px} 42 V ${py} H45`} fill="none" stroke={second} strokeWidth="1" strokeDasharray="3 4"/>
        {bead(px,py,5.5,first)}{label(43,31,"O")}{label(262,34,"x")}{label(150,151,"下探测器　z = −L")}</>;
    }
    case 15:
      return <>{fieldMarks(65,71,10,2,19,27)}{rail(24,274,59)}{rail(24,274,117)}
        {line(39,61,39,118)}{box(32,79,14,19,copper)}{line(149,56,149,121,copper,5)}
        {arrow(149,76,values[0]*12,0,first)}{arrow(148,99,-values[1]*12,0,second)}
        {label(149,32,"R = 1 Ω")}{label(150,151,"向右为正　合力 "+fmt(values[0]-values[1])+" N")}</>;
    case 16: {
      const point=(a: number): Point=>[65+79*Math.sin(a*rad),41+79*(1-Math.cos(a*rad))];
      return <>{fieldMarks(43,29,10,4,23,27,true)}{trace(u=>point(90*u),1,steel,true)}
        {line(65,120,...point(x),faint,1.3)}{trace(u=>point(90*u),x/90,first)}{trail(point,x,90,first)}
        {bead(...point(x),5.8,first)}{arrow(...point(x),32*values[0],-32*values[1],copper)}
        {label(234,113,"r = 2d")}{label(150,153,"速度沿圆弧切线")}</>;
    }
    case 17: return pair("P","1 号",values[0],values[1]);
    case 18: {
      const point=(t: number): Point => [50+173*(2*t*t)/.5,81];
      const [bx,by]=point(x);
      return <>{rail(23,278,100)}
        {[0,.1,.2,.3,.4,.5].filter(t=>t<x).map(t=><g key={t}>{line(point(t)[0],105,point(t)[0],110,copper,1.8)}</g>)}
        {box(bx-17,by,34,18,steel)}{arrow(bx,66,37,0,first)}{label(bx+18,51,"2 N")}
        {label(151,150,"v = "+fmt(4*x)+" m/s")}</>;
    }
    case 19: {
      const bx=86+171*x, ry=36*(1-x);
      return <><polygon points="23,43 86,43 257,79 86,115 23,115" fill={field} fillOpacity=".11" stroke={field} strokeDasharray="4 4"/>
        {fieldMarks(35,56,4,3,20,22)}{fieldMarks(115,65,3,2,24,22)}{fieldMarks(186,79,3,1,20,20)}
        {rail(18,278,43)}{rail(18,278,115)}{line(bx,37,bx,122,steel,4.5)}
        {ry>.1 && line(bx,79-ry,bx,79+ry,first,5)}
        {label(150,151,"有效长度 / ℓ = "+fmt(1-x))}</>;
    }
    case 20: {
      const v=values[0];
      return <><rect x="28" y="54" width="243" height="57" rx="5" fill={field} fillOpacity={.05+.14*x/3} stroke={steel}/>
        {[62,88].map(y=><g key={y}>{[47,121,195].map(z=><g key={z}>{arrow(z,y+8,54*v,0,first)}</g>)}</g>)}
        {line(29,54,269,54,copper,3)}{line(29,111,269,111,copper,3)}
        {label(149,33,"保持压强差恒定")}{label(150,151,"箭长表示稳态流速")}</>;
    }
    case 21: {
      const point=(u: number): Point=>[35+36*u,95-5*m.curves[0].at(u)];
      return <><rect x="34" y="67" width="37" height="51" fill={field} fillOpacity=".1"/>
        {line(34,67,71,67,copper,3)}{line(34,118,71,118,copper,3)}{line(251,24,251,124,steel,4)}
        {trace(point,6,steel,true)}{trace(point,x,first)}{trail(point,x,6,first)}{bead(...point(x),5,first)}
        {x>=6 && <ellipse cx="251" cy={point(6)[1]} rx="4" ry="10" fill={first} opacity=".55"/>}
        {label(53,150,"偏转板")}{label(250,150,"荧光屏")}</>;
    }
    case 22: {
      const point=(u: number,k: number): Point=>[34+220*u,92+154*m.curves[k].at(u)];
      return <>{line(254,25,254,84,steel,4)}{line(254,100,254,126,steel,4)}
        {line(29,91,251,91,faint,1)}
        {[0,1].map(k=><g key={k}>{trace(u=>point(u,k),1,steel,true)}{trace(u=>point(u,k),x,k===0?first:second)}
          {trail(u=>point(u,k),x,1,k===0?first:second)}{bead(...point(x,k),k===0?6:3.6,k===0?first:second)}</g>)}
        {label(254,150,"小孔 O")}{label(41,150,"粒子源")}</>;
    }
    default: return null;
  }
}

export function GaokaoApparatusDiagram({index, x, model}: {index: number; x: number; model: SceneModel}) {
  return <svg className="gk-apparatus" viewBox="0 0 300 165" role="img" aria-label={model.title+"的过程示意"}>
    {apparatus(index,x,model)}
  </svg>;
}
