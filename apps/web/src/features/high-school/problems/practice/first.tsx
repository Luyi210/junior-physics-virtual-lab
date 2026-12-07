import type { Activity } from "./activity";
import { arrow, box, dimension, dot, label, line, path } from "../plates/plateKit";
import { inductionAtSpeed, lastSpeed, fieldWidthInSides } from "../nationalInductionModel";
import { axes, bar, fmt, lesson, no, ring, show, yes } from "./firstKit";
import { collisionAndCoil } from "./firstCollisionCoil";
import { frictionAndPendulum } from "./firstFrictionPendulum";

function loopView(v:number) {
  const s=inductionAtSpeed(v), x=54+29*s.distance;
  return <>{box(54,32,29*fieldWidthInSides,78,"second")}{label(145,48,"磁场 ⊗ B","middle","second")}
    {box(x-29,61,29,29)}{dimension(x-29,102,x,102,"ℓ")}
    {label(x,57,"PQ")}{line(54,27,54,122,"second",true)}{line(54+29*fieldWidthInSides,27,54+29*fieldWidthInSides,122,"second",true)}
    {arrow(x,77,x+14+4*s.pull,77,"force")}{label(157,145,`x/ℓ = ${fmt(s.distance)}　 F/F₀ = ${fmt(s.pull)}`)}</>;
}

const national: Activity[] = [
  lesson("完全进入磁场的瞬间，线框从静止运动的位移是哪一段？",[
    no("整个磁区的宽度","看后边到达入场边界时的位置，前边此刻还没有到远端边界。"),
    yes("一个线框边长 ℓ","同一条入场边界先经过前边，再经过后边，位移正好等于边长。"),
    no("两条边长 2ℓ","两条边随线框同时平移，两者的位移不能相加。")],
  "从开始穿入到完全入场",["前边触边","v = v₀/2","后边触边"],
  t=>show(loopView(t),`v = ${fmt(t)} v₀　x = ${fmt(t*t)} ℓ`,t<1?"速度随时间均匀增加，位移随速度平方增长。留意后边何时到达下边界。":"框完全入场后磁通量不变，水平段 F₀ = ma。到该处 v₀² = 2aℓ，故 a = F₀/m，ℓ = mv₀²/(2F₀)。"),
  "磁通量与匀加速位移","v²−v初² = 2aΔx；F合 = ma。","磁场匀强、框面积与方向不变，整框入场后感应电流为零。","先用水平段求 a，再用完全入场的边界位置求 ℓ。"),
  lesson("拉力由水平段跃升至 6F₀ 时，应从哪里量磁区宽度 L？",[
    yes("从最初的 PQ 位置量到此刻的 PQ","同一前边连接磁区的两条边界，其累计位移就是 L。"),
    no("从后边完全入场才开始量","这样会漏去最初穿入的一个边长。"),
    no("用前后两次速度差的平方求位移","位移公式使用速度平方之差；本问从静止时刻起算。")],
  "扫描速度并读取跨界位置",["PQ 出发","整框在磁区内","PQ 到达远端"],
  t=>{const v=2.5*t;return show(loopView(v),`v/v₀ = ${fmt(v)}　x/ℓ = ${fmt(v*v)}`,t<.4?"入场段净阻力为 F−F₀，斜率 B²ℓ²/R = 2F₀/v₀。":t<1?"整框入场，拉力降到 F₀，仍在匀加速。":"穿出起点有 6F₀−F₀ = (2F₀/v₀)v₁。v₁ = 5v₀/2，L = 25mv₀²/(8F₀)，B = √(2F₀R/v₀)/ℓ。");},
  "动生电动势与安培阻力","E = Bℓv，I = E/R，f安 = B²ℓ²v/R。","有效切割边垂直速度与磁场；整框匀场平移时两个动生电动势抵消。","用入场直线的斜率求 B，再用穿出起点的拉力反求 v₁ 与 L。"),
  lesson("穿出时感应电流反向，出场的安培力冲量怎样并入总冲量？",[
    no("反向相减，总冲量为零","电流反向时，参与切割的边也换了；检查磁力相对运动的方向。"),
    no("只算完全浸入磁场的阶段","这一段电流为零，图上恰好没有阻力面积。"),
    yes("入、出两段都阻碍运动，大小相加","两段的阻力冲量同向。拉力峰值取最后离场前的值。")],
  "沿速度轴累加阻力冲量",["入场前","整框在场内","离场前一瞬"],
  (t,choice)=>{const v=lastSpeed*t, j=Math.min(1,v*v)+Math.max(0,v*v-6.25);
    const X=(u:number)=>42+83*u,Y=(f:number)=>128-17*f;
    const shade=(lo:number,hi:number)=>hi>lo?<polygon points={[[X(lo),128],[X(lo),Y(2*lo)],[X(hi),Y(2*hi)],[X(hi),128]].map(p=>p.join(",")).join(" ")} fill="var(--plate-signal)" opacity=".35"/>:null;
    return show(<>{axes(42,128,290,16,"v/v₀","|f安|/F₀")}{shade(0,Math.min(v,1))}{shade(2.5,v)}
      {path(`M42 128 L${X(1)} ${Y(2)} M${X(1)} 128 H${X(2.5)} M${X(2.5)} ${Y(5)} L${X(lastSpeed)} ${Y(2*lastSpeed)}`,"signal")}
      {dot(X(v),Y(inductionAtSpeed(v).pull-1),4,"force")}
      {label(X(1),148,"1")}{label(X(2.5),148,"2.5")}</>,
      `F/F₀ = ${fmt(inductionAtSpeed(v).pull)}　|J|/(mv₀) = ${fmt(j)}${choice===0 ? "　若误将两段相减："+fmt(Math.min(1,v*v)-Math.max(0,v*v-6.25)) : ""}`,
      t<1?"阴影是阻力对速度的积分，除以恒加速度才是冲量。中间段没有阻力。":"穿出末速 v₂ = √29 v₀/2，F峰 = (1+√29)F₀。两段阴影各对应 mv₀，|J安| = 2mv₀。");},
  "变力的冲量","J = ∫Fdt；当 a 恒定时 dt = dv/a。","取运动方向为正，入场与出场磁力都沿负方向。","图中要先从拉力减去 ma，再把 f–v 面积除以 a。")
];

const neutral: Activity[] = [
  lesson("碰后两粒子共速。固定入射质量 m 和速度 v，调大静止核的质量 M，哪条式子给出核的动能？",[
    no("½Mv²","v 属于碰前的中性粒子，碰后原子核的速度更小。"),
    yes("½M[mv/(M+m)]²","先以两粒子整体守恒动量，再以原子核的质量计算动能。"),
    no("½(M+m)[mv/(M+m)]²","这算的是整个共速系统，包含中性粒子。")],
  "改变靶核质量 M/m",["M = 0.5m","M = m","M = 1.5m"],
  (t,choice)=>{const r=.5+t,u=1/(1+r);return show(<>{label(49,29,"入射粒子")}{dot(52,80,6)}{arrow(52,59,112,59)}{label(81,51,"v")}
    {label(224,30,"碰后同速")}{dot(189,80,6)}{dot(203+3*r,80,5+3*r,"second")}{arrow(190,60,190+65*u,60)}
    {bar(131,r*u*u,.3,"E核/E入","second")}</>,`M/m = ${fmt(r)}　v共/v = ${fmt(u,3)}${choice===0 ? "　若错用入射速度，能量比为 "+fmt(r) : choice===2 ? "　若算整体，能量比为 "+fmt((1+r)*u*u,3) : ""}`,
    "由 mv = (m+M)v共，得核动能 E核 = Mm²v²/[2(m+M)²]。归一化的能量份额在质量相等时达到 1/4。");},
  "共速碰撞中的核反冲","mv = (m+M)u，E核 = Mu²/2。","外冲量可忽略；碰后同速是题设约束。","总动量由两粒子承担，只取质量 M 的动能作为核反冲信号。"),
  lesson("比较两种探测通道的最大信号。将探测阈值移到 1 keV，哪种通道仍有机会被探测到？",[
    no("只看原子核反冲","核反冲的上限只有 0.03 keV，低于给定阈值。"),
    no("两个通道都必然触发","图中标出最大可能信号；上限越过阈值不表示每一次都触发。"),
    yes("电子通道有机会，核反冲达不到","最大动能损失在碰后共速时取得；电子能量上限约 1.81 keV。")],
  "调节能量阈值（keV）",["0 keV","题设 1 keV","2 keV"],
  t=>{const threshold=2*t, electron=.03*(120.5)/(4*.5),x=68+95*threshold;
    return show(<>{bar(65,.03,2,"核上限","second")}{bar(111,electron,2,"电子上限")}
      {line(100+165*t,32,100+165*t,132,"force",true)}{label(Math.min(255,Math.max(85,x)),149,`阈值 ${fmt(threshold)} keV`,"middle","force")}</>,
      `核反冲 ≤ 0.03 keV　电子 ≤ ${fmt(electron)} keV`,
      threshold<=.03?"阈值足够低时，两种信号的上限都可达到它。":threshold<=electron?"碰后共速给出 E电,max = Mm v²/[2(M+m)]；与弹性核反冲上限之比为 (M+m)/(4m)。本题电子可越过 1 keV。":"阈值高于两种上限时，两种通道都无法触发。把阈值移回 1 keV 检查题设。");},
  "动量约束下的最大能量转移","总动能 = 质心动能 + 相对运动动能。","总动量固定时，碰后共速使相对动能为零；题设将损失的动能全给电子。","核反冲上限对应弹性碰撞，电子上限对应碰后共速。用同一入射速度比较这两种上限。")
];

function cage(t:number) {
  return <>{ring(80,80,45)}{[0,1,2].map(i=>{const a=(i+t)*2*Math.PI/3;
    return <g key={i}>{line(80,80,80+45*Math.cos(a),80+45*Math.sin(a),"muted")}{dot(80+45*Math.cos(a),80+45*Math.sin(a),5,i===0?"signal":"second")}</g>})}
    {label(80,150,`转角 ${fmt(120*t,0)}°`)}</>;
}
function cageCircuit(current: number) {
  const branches = [57,91,125];
  return <>{line(44,57,44,125)}{line(155,57,155,125)}
    {branches.map((y,index) => <g key={y}>
      {line(44,y,78,y)}{box(78,y-5,26,10,index===0?"force":"second")}{line(104,y,155,y)}
      {index===0 ? arrow(110,y,110+40*current,y,"force") : arrow(135,y,135-20*current,y,"second")}
    </g>)}
    {label(100,38,"两端面之间的三根细条")}
    {label(14,60,"切割","start","force")}
    {label(14,109,"回流","start","second")}
  </>;
}
const shanghai:Activity[]=[
  lesson("一根切割细条等效为带内阻 r 的电源，另两根并联。调高转速，哪一个电压关系保持不变？",[
    no("E = U","端电压未包含电源细条本身的内阻压降。"),
    yes("E = 3U","并联外阻为 r/2，电源内阻为 r，内、外压降之比是 2∶1。"),
    no("E = 2U","另两根细条并联分流，外电阻比一根细条更小。")],
  "扫描金属条切割速度",["速度为零","达到末速的一半","选定速度"],
  t=>show(<>{label(145,27,"同一根切割条位于磁区时的瞬时状态")}{bar(64,t*3,3,"总电动势 E")}{bar(97,t*2,3,"内阻压降","force")}{bar(130,t,3,"端电压 U","second")}</>,
  `以末端电压为单位，E = ${fmt(3*t)}，U = ${fmt(t)}`,"E = I(r+r/2)，而 U = I·r/2。两端表读出的是外电阻上的电压，故 E = 3U。"),
  "闭合电路的内外压降","E = U外 + Ir内；两相同电阻并联等效为 r/2。","三根相同细条并接在同一对端面上，只有一根产生电动势。","从测量端点找外电阻，避免把路端电压直接写成感应电动势。"),
  lesson("测得端电压 U 时，哪股电流决定切割细条受到的安培力？",[
    yes("两条回流支路之和","每条回路细条流过 U/r，切割条中电流为 2U/r。"),
    no("一条回流支路的电流","两条支路的电流最终都要从切割条通过。"),
    no("三个电阻串联后的电流","三条细条共用两个端面，连接方式不是串联。")],
  "改变测得的端电压",["U = 0","U 为末值的一半","U 为末值"],
  t=>show(<>{cageCircuit(t)}{label(243,59,`切割条　${fmt(2*t)}`,"middle","force")}
    {label(243,95,`回流一　${fmt(t)}`,"middle","second")}{label(243,128,`回流二　${fmt(t)}`,"middle","second")}
    {label(156,155,"箭头表示电流方向和相对大小；单位 U末/r")}</>,
  `I切 = ${fmt(2*t)} U末/r　F安 = ${fmt(2*t)} BLU末/r`,"两个回流都从同一对端面流过。切割细条的 F安 = BLI切 = 2BUL/r。"),
  "节点电流与安培力","节点电流守恒；导体与磁场垂直时 F安 = BIL。","计算哪段导体的力，就使用那一段导体中实际通过的电流。","用 U/r 算出每个回流，再在切割细条处将两路电流相加。"),
  lesson("每转过 120° 出现一个峰。若按比例取 U₁ = 1、U₂ = 2，第三峰是多少？",[
    no("3","匀加速使速度对时间等差，但相邻脉冲对应的是相等转角。"),
    no("4","峰值没有按固定倍率增长。看每次等转角之后，哪一个量增加了相同数值。"),
    yes("√7","U² 随转角线性增长，所以 U₃² = 2U₂² − U₁²。")],
  "从第一峰转到第三峰",["第一峰","第二峰","第三峰"],
  (t,choice)=>{const val=1+6*t;return show(<>{axes(48,126,285,16,"转角","峰值 U²")}{line(65,111,255,39,"signal",true)}
    {[0,.5,1].map((u,i)=><g key={i}>{dot(65+190*u,111-72*u,3,"second")}{label(65+190*u,145,`${120*i}°`)}</g>)}
    {dot(65+190*t,111-72*t,5)}</>,`在此角度采样时的峰值包络 U² = ${fmt(val)}，U = ${fmt(Math.sqrt(val))}${choice===0 ? "　若令 U 等差："+fmt(1+2*t) : choice===1 ? "　若令 U 等比："+fmt(2**(2*t)) : ""}`,"各脉冲在 0°、120°、240° 处采样。U ∝ ω，ω²−ω₁² = 2αΔθ，故第三峰为 √(2U₂²−U₁²)。");},
  "等角位移的平方差","ω末²−ω初² = 2αΔθ，且峰值 U = BLRω/3。","车轮做匀加速滚动，笼与车轮同轴；三个金属条相隔相同角度。","用 U² 对角度作图读出等差关系，不能将转角均分误作等时间隔。"),
  lesson("用相邻两峰求得笼的角加速度 α 后，怎样换算汽车加速度？",[
    no("a = αR","R 是传感笼半径；车轮的滚动半径另有给定。"),yes("a = αnR","角加速度相同，随车身平移速度的变化由车轮滚动半径 nR 换算。"),
    no("a = α/(nR)","角加速度乘以长度才有线加速度量纲。")],
  "测量两次脉冲之间的转角",["第一根条切割","转过 60°","下一根条切割"],
  t=>show(<>{cage(t)}{label(212,42,"笼半径 R → ω = 3U/(BLR)")}{label(211,83,`Δθ = ${fmt(2*t/3,3)}π rad`)}
    {label(206,120,"轮半径 nR → a = nRα")}</>,`转角读数 ${fmt(120*t,0)}°`,
    "相邻峰间 Δθ = 2π/3。代入 α = (ω₂²−ω₁²)/(2Δθ) 及 a = nRα，得 a = 27n(U₂²−U₁²)/(4πB²L²R)。"),
  "转动与纯滚动的换算","U = BLRω/3；a = nRα。","传感器半径 R 决定切割速率，轮半径 nR 决定车身平移速率。","两个峰值还原两个角速度；120° 转为弧度才可代入角运动方程。")
];
export const first:Record<number,Activity[]> = {1:national,2:neutral,3:shanghai,...collisionAndCoil,...frictionAndPendulum};
