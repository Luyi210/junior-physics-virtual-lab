import type { Activity } from "./activity";
import { activity, arrow, axes, box, dot, knowledge, label, line, num, opt, path, trace } from "./middleDrawing";

const drive=(v:number)=>Math.min(7,1+3*v*v);
const cornerResistance=4*Math.SQRT2/7, tangentResistance=2/Math.sqrt(3);
function balances(r:number) {
  const slope=4/r, disc=slope*slope-12, threshold=Math.SQRT2;
  const roots:number[]=[];
  if(disc>=-1e-9) {
    const delta=Math.sqrt(Math.max(0,Math.abs(disc)<1e-9?0:disc));
    roots.push(...[(slope-delta)/6,(slope+delta)/6].filter(v=>v<=threshold+1e-8));
  }
  if(7/slope>=threshold-1e-8)roots.push(7/slope);
  return roots.filter((v,i)=>i===0||Math.abs(v-roots[i-1])>1e-7);
}
function forceDiagram(r:number,v0?:number) {
  const x=(v:number)=>34+104*v,y=(force:number)=>130-11*force,limit=2.32;
  const roots=balances(r), maxMag=Math.min(limit,9.4*r/4);
  return <>{axes(34,130,291,18,"v /(m/s)","F/N")}
    {trace(t=>[x(limit*t),y(drive(limit*t))],1,"signal")}{line(x(0),y(0),x(maxMag),y(4*maxMag/r),"force")}
    {roots.map(v=><g key={v}>{dot(x(v),y(drive(v)),4,"second")}</g>)}
    {label(281,46,"外力","end","signal")}{label(237,26,"安培力","end","force")}
    {v0!==undefined&&<>{line(x(v0),y(0),x(v0),y(Math.max(drive(v0),4*v0/r)),"muted",true)}
      {dot(x(v0),y(drive(v0)),3,"signal")}{dot(x(v0),y(4*v0/r),3,"force")}
      {label(x(v0),148,"v₀","middle","signal")}</>}</>;
}

export const rail: Activity[] = [
  activity("让导体棒从静止逐渐加速到题给速率。哪个箭头表示此时的安培力？",[
    opt("沿运动方向，大小 2 N","安培力若始终推动导体棒，反而会增强引起电流的磁通变化。"),
    opt("向左，大小 2 N","B=2 T、L=1 m、R=1 Ω，v=0.5 m/s 时 I=1 A，磁力阻碍运动。",true),
    opt("向左，大小 1 N","此时 1 是电流的安培数。还要乘 B 和 L 才能得到力的牛顿数。")
  ],"改变导体棒速率",["静止","0.25 m/s","0.50 m/s"],
  knowledge("动生电动势与安培力","ε=BLv，I=ε/R，F安=BIL=B²L²v/R","导轨间距等于棒长；棒、速度、磁场方向两两垂直，回路闭合且仅 R 有电阻。","俯视时 B 指入纸面。棒向右扩大回路，棒中感应电流向上，安培力向左。"),
  t=>{
    const v=.5*t,x=173+48*t;
    return {drawing:<>{path("M273 47 H57 V66 M57 98 V118 H273")}{box(51,66,12,32)}{label(38,88,"R")}
      {line(x,44,x,122,"second")}{arrow(x,101,x,101-41*t,"second")}
      {arrow(x,32,x+45*t,32,"signal")}{label(273,34,"v","start","signal")}
      {arrow(x,81,x-62*t,81,"force")}{label(101,78,"F安","end","force")}
      {label(145,148,"× B 穿入纸面")}</>,
      reading:`v = ${num(v)} m/s，ε = ${num(2*v)} V，I = ${num(2*v)} A，F安 = ${num(4*v)} N`,
      why:t<1?"先由棒切割磁感线的速率求电动势，电流与安培力也会随速率线性增加。":"到达 0.5 m/s 时 ε=1 V、I=1 A；F安=BIL=2 N，方向向左。"};
  }),
  activity("在图上调初速度，比较两个力。若从题给 5/6 m/s 出发，最终趋向哪一交点？",[
    opt("1/3 m/s","从 5/6 m/s 向左读图：安培力较大，棒减速，直到两力在 1/3 m/s 相等。",true),
    opt("1 m/s","1 m/s 虽为匀速解，但两根之间合力向左，速度从 5/6 m/s 离它越来越远。"),
    opt("7/4 m/s","该交点在恒力区。初速度小于 1 m/s 的运动无法越过中间的平衡速度。")
  ],"调节初速度 v₀",["从静止出发","题给 5/6 m/s","2 m/s"],
  knowledge("终速选择与合力做功","m dv/dt = F外−F安；W合=½m(v末²−v₀²)","R=1 Ω 时 F安=4v；外力随速度先按 1+3v² 增加，再保持 7 N。两力大小决定速度变化方向。","初速度低于 1 m/s 时最终是 1/3 m/s，高于 1 m/s 时最终是 7/4 m/s，恰为 1 m/s 时匀速。"),
  t=>{
    const v=t<=.6?5*t/3:1+(t-.6)/.4;
    const eq=Math.abs(v-1)<1e-10?1:v<1?1/3:7/4, force=drive(v)-4*v;
    return {drawing:forceDiagram(1,v),
      reading:`v₀ = ${num(v,3)} m/s，初始合力 ${num(force,3)} N，终速 ${num(eq,3)} m/s，W合 = ${num(eq*eq-v*v,3)} J`,
      why:t<.5?"外力高于安培力时，导体棒向右加速；外力低于安培力时，棒减速。把游标移到题给的初速度，读出对应终速。":t<1?"力的交点给候选终速，运动方向才能确定从这个初态能到哪一个。检查 v₀=1 m/s 两侧与恰好等于 1 的情况。":"m=2 kg。用 SI 数值，v₀<1 时 W/J=1/9−v₀²，v₀=1 时 W=0，v₀>1 时 W/J=49/16−v₀²。代入 5/6 可得 −7/12 J。"};
  }),
  activity("转动滑动变阻器，从两条曲线读出所有不同匀速解。哪两种临界情况都恰有两个交点？",[
    opt("只要抛物线方程有两个根","每个根还要满足 v≤√2，且高速水平段可能另给一个根。"),
    opt("第二种阻值取 2√2/3 Ω","把此值代回 (4/R)²−12，判别式不是零；相切时应为 2√3/3 Ω。"),
    opt("高速根落在折点，或低速曲线恰好相切","折点的同一速度只计一次；相切重根也只计一次。两种情形还各有另一个交点。",true)
  ],"调节 R 并数交点",["折点重合","R=1 Ω","低速段相切"],
  knowledge("分段平衡方程的交点","低速：3v²−(4/R)v+1=0；高速：v=7R/4","低速支 v≤√2，高速支 v≥√2。题中的稳定速度按合力为零、可保持匀速的解计，各解抗扰性可不同。","折点 v=√2 处两段给同一个根，R=4√2/7。二次方程判别式为零时相切，R=2√3/3。"),
  t=>{
    const r=t<=.5?cornerResistance+2*t*(1-cornerResistance):1+(2*t-1)*(tangentResistance-1);
    const roots=balances(r);
    return {drawing:forceDiagram(r),reading:`R = ${num(r,4)} Ω，${roots.length} 个交点，v = ${roots.map(v=>num(v,3)).join("、")} m/s`,
      why:t<.5?"先数折点两侧的交点。把电阻略调大，观察折点处的一个交点怎样分成两个。":t<1?"现在有三个不同速度。继续增大电阻，安培力直线斜率变小，留意低速支上两交点之间的距离。":"折点情形 R=4√2/7 Ω，速度 √2/6、√2 m/s；相切情形 R=2√3/3 Ω，速度 √3/3、7√3/6 m/s。"};
  })
];
