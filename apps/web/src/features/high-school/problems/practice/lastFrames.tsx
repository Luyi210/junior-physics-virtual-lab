import { Fragment, type ReactNode } from "react";
import { arrow, box, dimension, dot, label, line, path, type Tone } from "../plates/plateKit";

type Point = [number, number];
const pi = Math.PI;
const num = (x: number, digits = 2) => Number(x.toFixed(digits)).toString();
const frame = (drawing: ReactNode, reading: string, why: string) => ({ drawing, reading, why });
function trace(at: (s: number) => Point, end = 1, tone: Tone = "signal", dashed = false) {
  const points = Array.from({ length: 121 }, (_, i) => at(end * i / 120).map(n => n.toFixed(2)).join(","));
  return path("M" + points.join(" L"), tone, dashed);
}
function bar(y: number, length: number, name: string, tone: Tone) {
  return <>{label(90,y+4,name,"end",tone)}{line(100,y,284,y,"muted",true)}
    <rect x={100} y={y-5} width={length} height={10} fill={`var(--plate-${tone})`} /></>;
}

export function orbitSpeed(t: number) {
  const angle = t * pi/2, x = 71 + 64*Math.sin(angle), y = 105-64*Math.cos(angle);
  return frame(<>
    {trace(s=>[71+64*Math.sin(s*pi/2),105-64*Math.cos(s*pi/2)],1,"muted",true)}
    {trace(s=>[71+64*Math.sin(s*pi/2),105-64*Math.cos(s*pi/2)],t)}
    {line(71,105,x,y,"second",true)}{dot(71,105,3)}{dot(x,y,4)}
    {arrow(x,y,x+41*Math.cos(angle),y+41*Math.sin(angle),"signal")}
    {arrow(x,y,x-23*Math.sin(angle),y+23*Math.cos(angle),"force")}
    {label(216,42,"Ⅰ区  B ⊙")}{label(216,69,"半径 2d","middle","second")}
    {label(216,95,"速度沿切线","middle","signal")}{label(216,121,"磁力沿半径向内","middle","force")}
  </>,`转角 ${num(90*t,0)}°　速率 v/(qBd/m) = 2`,
  "速度箭头在转向、长度不变。磁力始终垂直于速度，qvB = mv²/(2d)，因此 v = 2qBd/m。");
}

const orbitLength = 4 + 3*pi;
function closedPath(t: number): Point {
  let s = t*orbitLength;
  if (s <= 2) return [134+34*s,81];
  s -= 2;
  if (s <= 1.5*pi) return [202+34*Math.sin(s),47+34*Math.cos(s)];
  s -= 1.5*pi;
  if (s<=2) return [168,47+34*s];
  s -= 2;
  return [134+34*Math.cos(s),115+34*Math.sin(s)];
}
export function closedOrbit(t: number) {
  const [x,y] = closedPath(t);
  return frame(<>
    {line(72,19,215,162,"muted")}{line(140,19,283,162,"muted")}
    {trace(closedPath,1,"muted",true)}{trace(closedPath,t)}{dot(x,y,4,"force")}
    {label(74,110,"Ⅰ ⊙")}{label(259,47,"Ⅱ ⊗")}{label(104,75,"(d,0)")}
  </>,`累计路程 s/d = ${num(t*orbitLength)}　已走 ${num(t*100,0)}% 周期`,
  "两个直段各长 2d，两个磁区中各转 270°、半径 d。以 v′=qBd/m 走过 (4+3π)d，周期为 (4+3π)m/(qB)。");
}

const threshold = (6*pi+1+2*Math.sqrt(9*pi*pi+4))/3;
export function accelerator(t: number) {
  const k = t<=.5 ? 4+2*t*(threshold-4) : threshold+(2*t-1)*(18-threshold);
  const r1=2*(k-1)/(k+1), r2=r1+2;
  const xTube=1-r1, timeOut=2*pi+2*(k+1)/(3*k-1);
  const xb=1+4*timeOut/(1+k);
  const X=(v:number)=>98+15*v, Y=(v:number)=>144-15*v;
  const tube:Point=[X(xTube),Y(r2)];
  const arc=(s:number):Point=>[X(3-r2*Math.cos(1.5*pi*s)),Y(r2+r2*Math.sin(1.5*pi*s))];
  return frame(<>
    {line(X(-2),Y(0),X(10),Y(0),"muted")}{line(X(0),Y(0),X(0),28,"muted",true)}
    {trace(s=>[X(1-r1*Math.sin(pi*s/2)),Y(r1*(1-Math.cos(pi*s/2)))])}
    {line(X(xTube),Y(r1),...tube,"second")}{trace(arc)}
    {dot(X(3),Y(0),5,"signal")}{dot(X(xb),Y(0),3,"force")}
    {label(X(3),161,"3d")}{label(40,82,"加速管","middle","second")}
    {label(235,42,"甲出场时","middle")}{label(235,65,`乙在 ${num(xb)}d`,"middle","force")}
    {label(235,88,xb<=3+1e-10?"仍可相碰":"乙已越过 3d","middle",xb<=3+1e-10?"signal":"force")}
  </>,`k = ${num(k,3)}　x管/d = ${num(xTube,3)}　x乙/d = ${num(xb,3)}`,
  "碰后甲反向，管轴 x加=(3−k)d/(k+1)。甲出管向上，经 ¾ 圈在 3d 向左出场；此刻乙必须尚未越过 3d。联立管内时间与两段回旋时间得 k≥(6π+1+2√(9π²+4))/3。");
}

export function firstElastic(t:number) {
  const before=t<.5, s=2*t-1, p=before?145+60*s:145+36*s, b=before?161:161+96*s;
  return frame(<>
    {line(30,107,292,107)}{dot(p,97,9,"signal")}{dot(b,99,7,"second")}
    {arrow(p,74,p+(before?37.5:22.5),74)}{arrow(b,47,b+(before?0:60),47,"second")}
    {label(p,129,"P · 4m","middle","signal")}{label(b,26,"1号 · m","middle","second")}
  </>,before?"碰前　vP/u = 1　v₁/u = 0":"碰后　v′P/u = 3/5　v′₁/u = 8/5",
  "初速度 u=√(2gh₀)。弹性正碰中 4m 与 m 的动量和动能都守恒，联立后 P 和 1 号的速度分别为 3u/5、8u/5，均向右。");
}

export function stages(t:number) {
  // The source groups (i), (ii) and (iii) within the same second subquestion.
  if(t<1/3) {
    const s=3*t, before=s<.5, u=2*s-1, x1=before?147+69*u:147, x2=before?161:161+69*u;
    return frame(<>{line(26,102,291,102)}{dot(x1,95,7,"signal")}{dot(x2,95,7,"second")}
      {arrow(before?x1:x2,70,(before?x1:x2)+48,70,before?"signal":"second")}
      {label(x1-5,126,"1 号","end","signal")}{label(x2+5,126,"2 号","start","second")}
      {label(160,36,"(i) 第二平台上，同质量正碰")}</>,
      before?"1 号以 w 入射，2 号静止":"1 号静止，2 号以 w 运动",
      "1 号在两平台间净下降 h₂−h₁，到达第二平台时 w=√[128gh₀/25+2g(h₂−h₁)]。两轻球质量相同，弹性碰撞交换速度，所以碰后 v₁=0、v₂=w。");
  }
  const q=9/25, h0=2, h1=t<2/3?.36:.24+.24*(3*t-2), delta=1-h1;
  const height=(k:number)=>q**k*h0+(q*delta/(1-q))*(1-q**(k-1));
  const limit=q*delta/(1-q);
  if(t<2/3) {
    const s=3*t-1, pos=7*s, k=Math.min(8,1+Math.floor(pos)), f=pos-(k-1);
    const peakU=0.38;
    const drop=f<peakU?-h1*f/peakU:-h1+(f-peakU)/(1-peakU);
    const E=height(k)+drop;
    const x=49+198*f,y=103-65*(-drop);
    return frame(<>{path("M49 103 L124.24 79.6 L247 144.6","muted")}
      {dot(x,y-7,6,"signal")}{label(52,124,"平台 k")}{label(271,153,"k+1")}
      {label(152,33,`(ii) 第 ${k} 次碰后：Hₖ/h₂ = ${num(height(k),4)}`)}
      {label(161,55,`途中动能高度 v²/(2gh₂) = ${num(E,4)}`)}</>,
      `h₁/h₂=0.36　k=${k}　v′Pk/√(2gh₂)=${num(Math.sqrt(height(k)),4)}`,
      "把碰后速度写成 v′Pk=√(2gHₖ)。下一次碰前的动能高度先增加 h₂−h₁，碰撞令速度乘 3/5，因此 Hₖ₊₁=(9/25)(Hₖ+h₂−h₁)。拖动可观察各级速度递推。");
  }
  return frame(<>
    {line(31,132,298,132,"muted")}
    {Array.from({length:8},(_,i)=><Fragment key={i}>
      {box(36+31*i,132-119*height(i+1),17,119*height(i+1),height(i+1)>h1?"signal":"muted")}
      {label(45+31*i,148,String(i+1))}
    </Fragment>)}
    {line(30,132-119*h1,299,132-119*h1,"force",true)}
    {line(30,132-119*limit,299,132-119*limit,"second",true)}
    {label(154,24,"第 k 次碰后动能高度 / h₂")}
    {label(282,132-119*h1-5,"h₁","start","force")}
    {label(282,132-119*limit+13,"极限","start","second")}
  </>,`取 h₀=2h₂　h₁/h₂=${num(h1)}　H∞/h₂=${num(limit,4)}　${h1<=.36?"可持续越峰":"后续会遇阻，灰柱为递推外推"}`,
  "1、2 号等质量，碰后分别静止和以 √[128gh₀/25+2g(h₂−h₁)] 运动。令 Hₖ=v′Pk²/(2g)，则 H₁=9h₀/25，Hₖ₊₁=(9/25)(Hₖ+h₂−h₁)，即 Hₖ=(9/25)ᵏh₀+(9/16)(h₂−h₁)[1−(9/25)ᵏ⁻¹]。每一级需 Hₖ>h₁；由题给初高，序列从上方趋于极限，因而 h₁≤9h₂/25。");
}

export function cart(t:number, step:number) {
  const sec=t*(step===2?.25:.5), v=4*sec, x=2*sec**2, px=44+400*x;
  const track=<>{line(24,111,287,111)}{box(px-12,92,24,17,"signal")}
    {dot(px-6,109,3,"second")}{dot(px+6,109,3,"second")}
    {arrow(px,78,px+20*v,78)}{label(147,145,`x = ${num(x,3)} m　v = ${num(v)} m/s`)}</>;
  if(step===1) return frame(<>
    {arrow(41,127,284,127,"muted")}{arrow(41,127,41,26,"muted")}
    {box(41,55,Math.max(0,208*t),72,"signal")}{line(41,55,249,55,"force")}
    {label(51,34,"F合 / N","start")}{label(33,59,"2","end")}
    {label(239,147,"0.50 s")}{label(125,92,"面积 = 冲量")}
  </>,`t=${num(sec)} s　累计冲量=${num(2*sec)} N·s`,
  "矩形面积 F平均×0.50 s 等于动量增量 1.0 kg·m/s。矩形高度给出 F平均=2.0 N，沿轨道正方向。");
  return frame(<>{track}{label(151,36,step===0?"动量增量 Δp = m(v−v₀)":"从静止开始的恒加速运动")}</>,
    `t=${num(sec)} s　${step===0?`Δp=${num(.5*v)} kg·m/s`:`v=${num(v)} m/s`}`,
    step===0?"向右取正，滑块质量 0.50 kg、速度由 0 增至 2.0 m/s，Δp=+1.0 kg·m/s。":"合力恒定，a=2.0/0.50=4.0 m/s²。0.25 s 时 v=1.0 m/s 向右，位移只占 0.50 s 末位移的四分之一。");
}

function rail(u:number) {
  const x=42+167*u, upper=35+40*u, lower=115-40*u;
  return <>{path("M28 35 H42 L209 75 L42 115 H28 Z","second",true)}
    {line(28,35,283,35)}{line(28,115,283,115)}{line(x,31,x,120,"muted")}
    {line(x,upper,x,lower,"signal")}{label(143,25,"三角形磁区 B ⊗")}
    {dimension(42,145,209,145,"h","muted")}</>;
}
export function railForce(t:number) {
  return frame(<>{rail(0)}{arrow(42,48,42,91,"second")}{label(58,100,"I")}
    {arrow(46,75,46+134*t,75,"force")}{label(245,83,"F安 →","middle","force")}</>,
    `I/I₀ = ${num(t)}　F安/(BI₀ℓ) = ${num(t)}`,
    "起点处整段 ℓ 在场中。电流向下、磁场向纸内，F安=BI₀ℓ，方向水平向右。");
}
export function railPeak(t:number) {
  const kinetic=t-t*t, x=42+167*t;
  return frame(<>{rail(t)}{arrow(x,64,x+65*(1-t),64,"force")}{arrow(x,84,x-32.5,84,"second")}
    {label(265,61,"F安 →","middle","force")}{label(265,82,"← 摩擦","middle","second")}
    {label(259,105,`v/v峰 ${num(2*Math.sqrt(kinetic))}`)}</>,
    `取 BI₀ℓ=2μmg　x/h=${num(t)}　F安/(μmg)=${num(2*(1-t))}`,
    "棒的有效长度为 ℓ(1−x/h)，到 x₀=h[1−μmg/(BI₀ℓ)] 时两力相等，动能达到峰值。对左侧净力三角形求功，得 v最大=(BI₀ℓ−μmg)√[h/(BI₀ℓm)]。");
}
export function railStop(t:number) {
  const j=1+t, u=2*(1-1/j), x=42+167*u;
  return frame(<>{rail(u)}{dot(x,75,4,"force")}{label(265,65,"棒的终点","middle","force")}
    {label(261,91,`x/h=${num(u)}`)}{line(42,127,x,127,"signal")}</>,
    `I/I下=${num(j)}　停止位移/h=${num(u)}　W安/(μmgh)=${num(u)}`,
    "启动需 I>I下=μmg/(Bℓ)。按 W安=BIℓ(x−x²/2h)=μmgx，非零停止位移为 2h(1−I下/I)。要求 x≤h，故 I≤2I下；W安=2μmgh(1−I下/I)。");
}

export function pressure(t:number) {
  const x=58+166*t;
  return frame(<>{box(40,49,237,61,"muted")}{box(58,50,166*t,59,"signal")}
    {line(x,46,x,113,"second")}{arrow(48,82,99,82,"force")}
    {label(52,37,"p入口")}{label(259,37,"p出口")}{label(174,139,"流经体积 = ab·v∆t")}</>,
    `经过时间为演示时段的 ${num(100*t,0)}%　流经体积同步增加`,
    "压差作用在横截面 ab 上，驱动力 F=∆pab。∆t 内推进 v∆t，驱动功为 ∆pabv∆t，除以时间得到功率 P=∆pabv。");
}
export function dragBalance(t:number) {
  const b=2*t, visc=1/(1+b*b), mag=1-visc;
  return frame(<>{label(168,29,"稳态阻力占压差驱动力的比例")}{bar(60,175*visc,"黏滞阻力","second")}
    {bar(89,175*mag,"磁阻力","force")}{bar(118,175,"驱动力","signal")}
    {label(185,148,`v / v无场 = ${num(visc)}`)}</>,
    `B/B*= ${num(b)}　黏滞 ${num(100*visc,0)}%　磁阻 ${num(100*mag,0)}%（B*=√[kρ/(abd)]）`,
    "E=Bbv、R=ρb/(ad)，故 F磁=BIb=B²abdv/ρ。与黏滞阻力 kv 相加等于 ∆pab，得到 v=∆pabρ/(B²abd+kρ)。");
}
export function wasteHeat(t:number) {
  const r=.5+t;
  return frame(<>{label(161,29,"每单位流过体积的能量收支")}{bar(58,106,"温升所需","signal")}
    {bar(86,106*r,"压差功","force")}{bar(115,106*Math.abs(1-r),"交换热量","second")}
    {label(180,147,r<1?"器件 → 合金":r>1?"合金 → 器件":"器件净热流为零")}</>,
    `∆p/(cρ₀∆T)=${num(r)}　器件散热份额=${num(100*(1-r),0)}%`,
    "流体温升中扣除自身耗散的压差功，器件单位时间传出的热量是 (cρ₀∆T−∆p)abv。器件得到冷却要求 ∆p<cρ₀∆T。");
}

export function filtered(t:number) {
  const b=.5+t;
  return frame(<>{label(175,34,"固定 U₁、R，比较通过筛选的电子")}{bar(68,75,"入样动能","second")}
    {bar(101,75*b*b,"出样动能","signal")}{label(184,140,`ΔK / (eU₁) = ${num(b*b-1)}`)}</>,
    `B₀/B*=${num(b)}　B* 对应出、入样动能相等`,
    "入样动能为 eU₁，筛选器规定出样速度 v₂=eB₀R/m。出减入，得到 ΔK=e²B₀²R²/(2m)−eU₁；正负由两者的实际大小决定。");
}
export function deflect(t:number) {
  const u=t<.5?2*t:1+10*(t-.5), Y=(s:number)=>s<=1?s*s:1+2*(s-1);
  const at=(s:number):Point=>[39+39*s,50+7.5*Y(s)];
  const [x,y]=at(u);
  return frame(<>{line(33,29,78,29)}{line(33,87,78,87)}{line(273,37,273,151,"second")}
    {line(32,50,275,50,"muted",true)}{trace(s=>at(6*s),1,"muted",true)}{trace(s=>at(u*s))}
    {dot(x,y,4,"force")}{label(162,28,"离开极板后沿切线飞行")}
    {dimension(40,145,78,145,"L")}{dimension(78,145,272,145,"5L")}</>,
    `轴向距离/L=${num(u)}　偏移/板内末端偏移=${num(Y(u))}`,
    "板内用时 L/v₂，横向位移 y₁=eU₂L²/(2mdv₂²)。出板横向速度再维持 5 倍时间，增加 10y₁；总偏移 x₀=11mL²U₂/(2dR²B₀²e)。");
}
export function halfLife(t:number) {
  const px=(k:number)=>264-48*k, py=(v:number)=>134-(v/8408)*90;
  const marks=[8408,7071,5946,5000,4204], x=px(4*t), y=py(8408*2**(-t));
  return frame(<>{arrow(40,131,294,131,"muted")}{arrow(40,131,40,24,"muted")}
    {trace(s=>[px(4*s),py(8408*2**(-s))])}
    {marks.map((v,i)=><Fragment key={v}>{line(px(i),129,px(i),134)}{dot(px(i),py(v),3,"second")}</Fragment>)}
    {line(x,131,x,y,"force",true)}{dot(x,y,4,"force")}{label(264,33,"8408")}{label(74,81,"4204")}
    {label(176,154,"← 扫描时间增加　　位置 x →")}</>,
    `扫描经过 ${num(4*t)} 个刻度　相对强度约 ${Math.round(8408*2**(-t))}`,
    "强度 8408→4204 跨过四个 Δx。令 α=x₀/U₂=11mL²/(2dR²B₀²e)，扫描速率为 |αβ|。半衰期 τ=4Δx/(α|β|)=−8dR²eB₀²Δx/(11βmL²)，其中 β<0。");
}

export function entryAngles(t:number) {
  const low=.75, high=4/3;
  const at=(s:number,slope:number):Point=>[57+170*s,111-170*slope*s*(1-s)];
  const mark=(slope:number,tone:Tone)=>{const [x,y]=at(t,slope);
    return <>{trace(s=>at(s,slope),1,tone,true)}{trace(s=>at(s,slope),t,tone)}
      {dot(x,y,3,tone)}{arrow(x,y,x+23,y-23*slope*(1-2*t),tone)}</>;};
  return frame(<>{line(40,111,227,111,"muted",true)}
    {arrow(227,111,281,111,"muted")}{label(289,114,"+x","start","muted")}
    {arrow(227,117,227,151,"muted")}{label(232,153,"+y","start","muted")}
    {arrow(34,43,34,77,"force")}{label(26,54,"E","end","force")}
    {mark(low,"signal")}{mark(high,"second")}
    {label(150,33,"两轨道取同一水平位置")}{label(48,134,"源")}{label(216,135,"孔 O","end")}</>,
    `x/L=${num(t)}　两支竖直速度在中点换向`,
    "同高度射程 L=v₀²sin(2θ)/a 给出 sin(2θ)=24/25，两发射角互余。原题取向下为 +y。穿孔速度向右下，vᵧ=+v₀sinθ，入射角的正弦为 3/5 或 4/5。");
}
export function reflect(t:number) {
  const map=(x:number,y:number):Point=>[61+65*x,27+65*y];
  function position(s:number, sn:number):Point {
    const a=Math.asin(sn), cs=Math.cos(a), q=2.95;
    if(s<=.25){const th=a*(1-4*s);return map(sn-Math.sin(th),Math.cos(th)-cs);}
    if(s<=.5)return map(sn+(q-sn)*(4*s-1),1-cs);
    if(s<=.75)return map(q-(q-sn)*(4*s-2),1-cs);
    const th=a*(4*s-3);return map(sn-Math.sin(th),2-cs-Math.cos(th));
  }
  const branch=(sn:number,tone:Tone)=>{
    const [x,y]=position(t,sn);
    const [tx,ty]=position(t<1?t+Math.min(.001,1-t):t-.001,sn);
    const d=Math.hypot(tx-x,ty-y);
    return <>{trace(s=>position(s,sn),1,tone,true)}{trace(s=>position(s,sn),t,tone)}
      {d>0&&(t<1?arrow(x,y,x+12*(tx-x)/d,y+12*(ty-y)/d,tone):arrow(x+12*(tx-x)/d,y+12*(ty-y)/d,x,y,tone))}
      {dot(x,y,3.5,tone)}</>;
  };
  return frame(<>{line(61,14,61,22)}{line(61,33,61,153)}{line(...map(2.95,0),...map(2.95,2))}
    {arrow(61,27,201,27,"muted")}{label(204,28,"+x","start","muted")}
    {arrow(61,138,61,159,"muted")}{label(57,156,"+y","end","muted")}
    {dot(...map(0,1),2,"muted")}{label(55,96,"O′","end","muted")}
    {label(92,113,"⊗ B","middle","muted")}{label(31,125,"P")}
    {trace(s=>map(Math.sin(pi*s),1-Math.cos(pi*s)),1,"muted",true)}
    {branch(.6,"signal")}{branch(.8,"second")}{label(44,30,"O")}{label(263,139,"Q")}
    {label(144,152,"同一阶段的两支轨迹")}</>,
    t<.25?"第一段圆弧：出场切线转为水平":t<.5?"无场直线：水平飞向 Q":t<.75?"碰 Q 弹回：水平返回场边":"第二段圆弧：再下移一个出场高度",
    "磁场指向纸内，R=L 时两支均水平出场。反射后沿原水平线回到场边，再向下（+y）弯转并下移 L(1−cosβ)，落点 y=2L(1−cosβ)，分别为 2L/5 和 4L/5。");
}
export function countHits(t:number) {
  const kc=8/17, levels=[.25,kc,.75,1,1.2], i=Math.min(3,Math.floor(4*t));
  const k=levels[i]+(4*t-i)*(levels[i+1]-levels[i]), low=.5*Math.asin(Math.min(1,k));
  const highSlope=1/Math.tan(low), touch=k<=kc+1e-10;
  const hiEnd=touch?(1-Math.sqrt(Math.max(0,1-4/highSlope)))/2:1;
  const at=(u:number,m:number):Point=>[57+190*u,113-77*m*u*(1-u)];
  const n=k>1?0:(k===1||touch?1:2);
  return frame(<>{line(48,36,252,36)}{label(150,26,"上极板：接触即吸收")}
    {line(48,113,247,113,"muted",true)}{arrow(247,113,285,113,"muted")}{label(288,115,"+x","start","muted")}
    {arrow(247,119,247,149,"muted")}{label(254,150,"+y","start","muted")}{label(251,106,"O","start")}
    {k<=1&&trace(s=>at(s,Math.tan(low)))}
    {k<1&&trace(s=>at(s,highSlope),hiEnd,"second")}{k<1&&touch&&dot(...at(hiEnd,highSlope),4,"force")}
    {label(150,149,k>1?"sin(2θ) 无实角解":`可入孔轨迹：${n} 支`)}</>,
    `k=qU/(2mv₀²)=${num(k,4)}　屏上落点 ${n} 个`,
    "令 k=qU/(2mv₀²)=sin(2θ)。高轨最高点 Ltanθ/4 达到上板时 tanθ=4、k=8/17。按接触吸收，0<k≤8/17 为一个，8/17<k<1 为两个，k=1 合并为一个，k>1 为零；若约定相切仍通行，仅 k=8/17 改为两个。");
}
