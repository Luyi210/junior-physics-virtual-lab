import { arrow, box, cue, dimension, dot, label, line, path, plate, type DerivationPlate, type Tone } from "./plateKit";
import { chargedTrack, launchDelay, meetTime } from "../gaokaoSceneModels";

function ring(x: number, y: number, radius: number, tone: Tone = "structure") {
  return path(`M ${x - radius} ${y} a ${radius} ${radius} 0 1 0 ${2 * radius} 0 a ${radius} ${radius} 0 1 0 ${-2 * radius} 0`, tone);
}

const collision = <>
  {label(24, 28, "碰前", "start")}{label(190, 28, "碰后共速", "start")}
  {line(18, 103, 146, 103, "muted")}{line(178, 103, 301, 103, "muted")}
  {dot(43, 92, 6, "signal")}{dot(120, 88, 13, "second")}
  {arrow(45, 68, 91, 68, "signal")}{label(66, 57, "v")}
  {label(43, 127, "m")}{label(121, 127, "M")}
  {dot(203, 92, 6, "signal")}{dot(221, 88, 13, "second")}
  {arrow(210, 68, 252, 68, "signal")}{label(232, 57, "v共")}
  {label(219, 128, "m、M")}
</>;
const energyTransfer = <>
  {label(24, 28, "中性粒子入射", "start")}{dot(58, 77, 7, "signal")}{arrow(70, 77, 137, 77)}
  {ring(177, 77, 27)}{dot(177, 77, 10, "second")}{dot(195, 57, 4, "force")}
  {arrow(200, 56, 263, 33, "force")}{label(270, 58, "E电", "middle", "force")}
  {arrow(192, 84, 248, 104, "second")}{label(247, 123, "碰后总动能")}
  {label(59, 110, "E₀ = ½mv²")}
</>;
const threshold = <>
  {label(26, 36, "核反冲", "start")}{label(26, 88, "电子信号", "start")}
  {line(27, 54, 294, 54, "muted")}{line(27, 107, 294, 107, "muted")}
  {line(27, 54, 31, 54, "second")}{dot(31, 54, 3, "second")}
  {line(27, 107, 266, 107, "signal")}{dot(266, 107, 4, "signal")}
  {line(160, 23, 160, 127, "force", true)}{label(160, 145, "阈值 1 keV", "middle", "force")}
  {label(42, 72, "0.03 keV", "start", "second")}{label(254, 91, "≈ 1.8 keV", "middle", "signal")}
</>;

const cageCircuit = <>
  {line(45, 41, 258, 41)}{line(45, 130, 258, 130)}
  {line(53, 41, 53, 55)}{box(46, 55, 14, 22, "signal")}{line(53, 77, 53, 91)}
  {line(40, 91, 66, 91, "force")}{line(46, 97, 60, 97, "force")}{line(53, 97, 53, 130)}
  {label(74, 71, "r", "start")}{label(74, 104, "E", "start", "force")}
  {[145, 213].map(x => <g key={x}>{line(x, 41, x, 68)}{box(x-6, 68, 12, 34)}{line(x, 102, x, 130)}{label(x+12, 91, "r", "start")}</g>)}
  {dot(258, 41, 2)}{dot(258, 130, 2)}{dimension(269, 42, 269, 129, "U")}
  {label(76, 151, "切割细条")}{label(183, 151, "另两条并联")}
</>;
const cageForce = <>
  {label(18, 25, "沿细条方向通电", "start")}
  {line(49, 51, 199, 108, "signal")}{line(51, 48, 201, 105, "signal")}
  {arrow(105, 72, 152, 90, "signal")}{label(135, 64, "I", "middle", "signal")}
  {dimension(45, 70, 186, 124, "L")}{arrow(113,75,129,34,"force")}{label(144,33,"Fₐ","middle","force")}
  {label(246, 57, "示意：B 向纸内")}{label(247, 89, "Fₐ = BIL", "middle", "force")}
  {label(148, 150, "I 为切割细条的总电流")}
</>;
const cagePeaks = <>
  {arrow(39, 129, 297, 129)}{arrow(39, 129, 39, 22)}{label(23, 28, "U²")}{label(297, 149, "θ")}
  {line(59, 104, 256, 40, "signal")}
  {[{x:59,y:104,t:"U₁²"},{x:157,y:72,t:"U₂²"},{x:255,y:40,t:"U₃²"}].map(p=><g key={p.t}>{line(p.x,p.y,p.x,129,"muted",true)}{dot(p.x,p.y,4,"signal")}{label(p.x+5,p.y-8,p.t,"start")}</g>)}
  {label(106, 148, "120°")}{label(206, 148, "120°")}
</>;
const wheel = <>
  {ring(86, 83, 53)}{ring(86, 83, 25, "signal")}{dot(86, 83, 3)}
  {line(86, 83, 136, 66, "second")}{label(132, 53, "nR", "middle", "second")}
  {line(86, 83, 72, 103, "signal")}{label(64, 112, "R", "middle", "signal")}
  {line(27, 137, 144, 137, "muted")}
  {label(176, 53, "圆笼　U ∝ Rω", "start", "signal")}{label(176, 85, "相邻峰 Δθ = 120°", "start")}
  {label(176, 116, "车轮　a = α·nR", "start", "second")}
</>;

function spring(x1:number,y1:number,x2:number,y2:number) {
  const length=Math.hypot(x2-x1,y2-y1), nx=-(y2-y1)/length, ny=(x2-x1)/length;
  const points=Array.from({length:15},(_,i)=>{
    const t=i/14, offset=i===0||i===14?0:(i%2?2.7:-2.7);
    return (i===0?"M":"L")+(x1+t*(x2-x1)+nx*offset).toFixed(1)+" "+(y1+t*(y2-y1)+ny*offset).toFixed(1);
  });
  return path(points.join(" "), "second");
}
function springFrame(ax:number, railX:number) {
  return <>{line(24, 38, 292, 38, "muted")}{line(24, 134, 292, 134, "muted")}
    {spring(railX,40,ax,83)}{spring(ax,89,railX,132)}
    {dot(railX,38,6,"second")}{dot(railX,134,6,"second")}{dot(ax,86,8,"signal")}
    {label(railX-10,31,"A₁","end")}{label(railX-10,151,"A₂","end")}{label(ax+12,83,"A","start")}
  </>;
}
const springImpact = <>
  {springFrame(180,180)}{dot(64,86,8,"force")}{label(64,109,"B")}
  {arrow(77,86,143,86,"force")}{label(103,73,"v₀")}
  {label(245,62,"弹簧原长")}{label(240,102,"A 初始静止")}
</>;
const afterImpact = <>
  {springFrame(197,197)}{dot(98,86,8,"force")}{label(98,107,"B")}
  {arrow(208,86,269,86,"signal")}{label(241,72,"v₁")}
  {label(101,66,"B 的速度 v₂")}{label(155,155,"以 B 的入射方向为正")}
</>;
const stretched = <>
  {springFrame(190,101)}
  {[38,134].map(y=><g key={y}>{arrow(110,y,157,y,"signal")}</g>)}
  {arrow(206,86,253,86,"signal")}{label(250,71,"v共")}{label(181,49,"Eₚ","middle","second")}{label(181,132,"Eₚ","middle","second")}
</>;
const remeet = <>
  {springFrame(222,222)}{line(78,30,78,137,"muted",true)}
  {dot(206,86,8,"force")}{label(201,109,"B")}{label(78,22,"初始位置")}
  {dimension(78,116,222,116,"x = v₂t")}{label(171,156,"再相碰时，四球位移相同")}
</>;

const wireField = <>
  {[23,39,54].map(r=><g key={r}>{ring(111,85,r,"signal")}{arrow(104,85-r,119,85-r,"signal")}</g>)}
  {path("M105 79l12 12m0-12-12 12","force")}
  {label(194,59,"沿 +z 方向看","start")}{label(194,88,"I₀ 指向纸内","start","force")}{label(194,116,"B 顺时针","start","signal")}
</>;
const coilForce = <>
  {arrow(32,125,286,125,"muted")}{label(284,146,"+z")}
  {box(100,47,105,57)}{line(100,47,100,104,"signal")}{line(205,47,205,104,"second")}
  {arrow(101,72,128,72,"force")}{arrow(204,72,134,72,"force")}
  {label(98,33,"B")}{label(204,33,"B′ > B")}{dimension(77,47,77,104,"r₂−r₁")}
  {label(162,152,"合安培力沿 −z", "middle","force")}
</>;
const serialCoils = <>
  {line(24,84,48,84)}{box(48,72,40,24,"signal")}{line(88,84,107,84)}{box(107,72,40,24,"signal")}
  {line(147,84,166,84)}{line(166,84,208,84,"muted",true)}{line(208,84,220,84)}{box(220,72,40,24,"signal")}{line(260,84,292,84)}
  {arrow(26,53,70,53,"force")}{label(48,42,"I")}
  {[69,126,240].map(x=><g key={x}>{label(x,110,"R₀")}</g>)}{label(160,146,"n 匝串联　R = nR₀")}
</>;
const parallelCoils = <>
  {line(49,44,249,44,"signal")}{line(49,121,249,121,"second")}
  {[68,116,201,245].map(x=><g key={x}>{line(x,44,x,70)}{box(x-6,70,12,22)}{line(x,92,x,121)}</g>)}
  {label(158,85,"⋯")}{label(22,49,"I′","start","force")}{arrow(25,44,46,44,"force")}
  {label(156,30,"内筒")}{label(156,145,"外筒")}{label(273,86,"R₀/4")}
</>;

const selector = <>
  {line(22,44,131,44,"muted")}{line(22,118,131,118,"muted")}{dot(65,80,4)}
  {arrow(65,77,65,49,"second")}{arrow(65,84,65,113,"force")}{arrow(71,80,119,80,"signal")}
  {label(76,63,"qvB₀","start","second")}{label(77,107,"qE","start","force")}{label(118,73,"v")}
  {label(78,141,"速度选择器")}
  {path("M169 41 A72 72 0 0 1 241 113","signal")}{line(169,41,169,113,"muted",true)}{line(169,113,241,113,"muted",true)}
  {dot(169,41,3)}{dot(241,113,3)}{label(170,27,"(−h, h)")}{label(255,118,"O")}{label(202,130,"R₁ = h")}{label(255,59,"Ⅰ  ⊙B₁")}
</>;
const halfOrbits = <>
  {arrow(22,83,298,83,"muted")}{label(298,101,"x")}
  {path("M41 83 a46 46 0 0 0 92 0","signal")}
  {path("M133 83 a19.17 19.17 0 0 0 -38.33 0","second")}
  {path("M94.67 83 a46 46 0 0 0 92 0","force")}
  {dot(41,83,3)}{label(36,72,"O")}{label(135,72,"A")}{label(90,73,"B")}{label(190,76,"P")}
  {label(85,147,"Ⅱ · R₂")}{label(118,48,"Ⅲ · R₃")}{label(219,120,"Ⅱ 再走半周","start","force")}
</>;
function particlePath(mass: number, t: number) {
  return path(Array.from({length:390},(_,i)=>{
    const [x,y]=chargedTrack(t*i/389,mass);
    return (i?"L":"M")+(29+x*111).toFixed(2)+" "+(80-y*111).toFixed(2);
  }).join(" "),mass===1?"signal":"second");
}
const meeting = <>
  {line(22,80,303,80,"muted")}{particlePath(1,meetTime)}{particlePath(1.7,meetTime-launchDelay)}
  {arrow(281,78,281,49,"force")}{label(282,40,"共点 ↑")}
  {label(28,69,"O")}{label(22,147,"a　质量 m","start","signal")}{label(133,147,"b　质量 M","start","second")}
  {label(172,34,"Ⅲ · 12B")}{label(173,129,"Ⅱ · 5B")}
</>;

function boardAndBlock(edge: number, blockLeft: number, rope: "slack"|"stretched"|"cut") {
  return <>
    {line(18,106,300,106,"muted")}{box(edge,87,277-edge,16)}{box(blockLeft,61,39,26,"second")}
    {label(257,101,"A")}{label(blockLeft+20,80,"B")}{dot(25,94,3,"force")}{label(25,80,"O")}
    {rope === "slack" && path(`M25 94 Q40 109 53 96 T${edge} 94`,"signal")}
    {rope === "stretched" && line(25,94,edge,94,"signal")}
    {rope === "cut" && <>{line(25,94,edge-13,94,"signal")}{path(`M${edge-10} 90 l5 8m-2-8-4 8`,"force")}</>}
  </>;
}
const slack = <>
  {boardAndBlock(88,92,"slack")}{arrow(135,71,201,71,"force")}{label(170,58,"qE","middle","force")}
  {dimension(25,123,88,123,"0.4 m")}{label(190,139,"绳原长 0.5 m，尚松弛")}
</>;
const slipping = <>
  {boardAndBlock(115,126,"stretched")}
  {arrow(170,70,229,70,"force")}{label(211,57,"qE")}{arrow(124,70,83,70,"second")}{label(94,56,"μmg")}
  {arrow(112,94,68,94,"signal")}{label(79,82,"kx")}{arrow(179,93,216,93,"second")}
  {dimension(25,127,115,127,"L₀ + x")}{label(217,140,"临界时仍共速")}
</>;
const cut = <>
  {boardAndBlock(105,151,"cut")}
  {arrow(193,73,253,73,"force")}{label(237,57,"qE")}{arrow(149,74,113,74,"second")}{label(123,57,"f")}
  {arrow(180,94,232,94,"second")}{label(245,92,"f")}
  {label(160,145,"剪绳瞬间　vB = 3 m/s，vA = 1 m/s")}
</>;
const relativeTravel = <>
  {label(26,40,"开始滑动 → 剪绳","start")}{line(26,83,141,83,"signal")}{line(26,100,109,100,"second")}
  {dot(141,83,3,"signal")}{dot(109,100,3,"second")}{dimension(109,120,141,120,"Δx₁")}
  {label(175,40,"剪绳 → 再共速","start")}{line(181,83,291,83,"signal")}{line(181,100,238,100,"second")}
  {dot(291,83,3,"signal")}{dot(238,100,3,"second")}{dimension(238,120,291,120,"Δx₂")}
  {label(160,153,"每组上方为 B 位移，下方为 A 位移")}
</>;

const pendulum = <>
  {line(91,40,91,123,"muted")}{line(171,40,171,123,"muted")}{label(91,31,"M")}{label(171,31,"N")}
  {dot(131,44,3)}{line(131,44,131,124,"muted",true)}{line(131,44,171,113,"signal")}
  {path("M91 113 A80 80 0 0 0 171 113","second",true)}{dot(171,113,5,"second")}
  {label(140,85,"θ")}{label(155,75,"d","start","signal")}{dimension(131,50,171,50,"d/2")}{dimension(92,139,170,139,"d")}
</>;
const equilibrium = <>
  {pendulum}{arrow(171,113,219,113,"force")}{label(227,116,"qE","start","force")}
  {arrow(171,118,171,154,"second")}{label(184,150,"mg","start","second")}
  {arrow(167,107,147,73,"signal")}{label(194,68,"两绳合力","start","signal")}
</>;
const reachM = <>
  {line(63,42,63,128,"muted")}{line(153,42,153,128,"muted")}{label(62,29,"M")}{label(153,29,"N")}
  {dot(108,42,3)}{line(108,42,63,120,"signal")}{path("M153 120 A90 90 0 0 1 63 120","second",true)}{dot(63,120,5,"force")}
  {arrow(60,118,32,102,"signal")}{label(27,96,"v","middle","signal")}{arrow(64,117,80,89,"signal")}{arrow(60,121,28,121,"force")}{arrow(63,126,63,151,"second")}
  {label(209,49,"N → M 等高")}{label(226,80,"切向速度 v")}{label(225,110,"径向 2T cos45°","middle","signal")}
  {label(224,138,"电场力向左","middle","force")}
</>;
const maxEnergy = <>
  {line(73,42,73,128,"muted")}{line(163,42,163,128,"muted")}{label(73,28,"M")}{label(163,28,"N")}
  {dot(118,41,3)}{line(118,41,118,131,"muted",true)}{line(118,41,140,128,"signal")}{label(131,91,"α")}
  {path("M73 119 A90 90 0 0 0 163 119","second")}{dot(140,128,4,"signal")}{dot(163,119,4,"force")}
  {arrow(140,128,147,155,"second")}{arrow(142,127,170,120,"signal")}
  {label(184,65,"0 < k ≤ 1","start","signal")}{label(184,87,"等效最低点","start")}
  {label(184,117,"1 < k < 3","start","force")}{label(184,139,"碰 N 前最大","start")}
</>;

const orbitCycle = <>
  {line(22,78,294,78,"muted")}
  {path("M46 78 a49 49 0 0 0 98 0", "signal")}{path("M144 78 a20.4 20.4 0 0 0 -40.8 0","second")}
  {line(95,78,95,127,"muted",true)}{label(100,110,"r₂","start","signal")}
  {line(124,78,124,58,"muted",true)}{label(129,53,"r₃","start","second")}
  {dimension(46,146,103,146,"Δx")}{dot(46,78,3)}{dot(103,78,3)}{dot(144,78,3)}
  {label(175,55,"上半周　τ₃","start","second")}{label(175,89,"下半周　τ₂","start","signal")}
  {label(176,121,"Δt = τ₂ + τ₃","start")}
</>;
const delayedStart = <>
  {line(18,84,295,84,"muted")}{path("M61 84a48 48 0 0 0 96 0","signal")}
  {dot(61,84,5,"second")}{dot(157,84,5,"signal")}
  {arrow(61,88,61,117,"second")}{arrow(157,80,157,47,"signal")}
  {label(42,70,"b · O","start","second")}{label(169,58,"a · 首次向上","start","signal")}
  {dimension(61,147,157,147,"2r₂")}{label(237,118,"b 延迟 τ₂ 出发")}
</>;
const tautLimit = <>
  {line(81,42,81,127,"muted")}{line(171,42,171,127,"muted")}{label(81,29,"M")}{label(171,29,"N")}
  {dot(126,42,3)}{line(126,42,81,120,"signal")}{path("M81 120 A90 90 0 0 0 171 120","muted",true)}
  {dot(81,120,5,"second")}{arrow(84,121,134,121,"force")}{arrow(81,125,81,153,"second")}
  {label(115,109,"qkU/d","middle","force")}{label(69,151,"mg","end","second")}
  {label(190,66,"从 M 静止释放","start")}{label(190,94,"k = 3 时","start")}{label(190,119,"初始张力为零","start","signal")}
</>;

export const plates02to08: Record<number, readonly DerivationPlate[]> = {
  2: [
    plate("中性粒子与原子核共速", collision,
      cue(0,"mv","碰前只有入射粒子携带动量。",67,68),
      cue(1,"v共","碰后两物体一起向右，动量为 (M+m)v共。",234,68),
      cue(2,"½Mv共²","只取图中质量 M 的原子核计算动能。",221,88)),
    plate("碰撞损失与探测阈值", energyTransfer,
      cue(0,"E电","向上的分支表示碰撞损失转移给电子的能量。",223,48),
      cue(1,"E₀","入射粒子带来的初始动能为 ½mv²。",59,77),
      cue(2,"v共","固定总动量时，共速使余下的总动能最小。",205,89),
      cue(3,"E电,max","初始动能减去两物体共速后的动能。",244,40),
      cue(4,"1 keV","竖虚线标出探测器可以分辨的最小能量。",160,57,threshold),
      cue(5,"E核,max","比较通道中的核反冲上限取弹性正碰。",31,54),
      cue(7,"E电,max","用两种碰撞的最大能量之比消去未知入射速度。",265,107),
      cue(9,"1.8 > 1","电子信号可越过阈值，0.03 keV 的核反冲没有越过。",160,107))
  ],
  3: [
    plate("三根金属细条的等效电路",cageCircuit,
      cue(0,"E、r","左支是正在切割磁感线的细条，其电动势与内阻串联。",53,69),
      cue(2,"r ∥ r","另两根细条跨接在同一对圆形端面间，合电阻 r/2。",180,41),
      cue(3,"U","测的是上下两端面之间的路端电压。",269,93),
      cue(4,"E = 3U","分压比为 (r/2)/(r+r/2)，所以 E 为 U 的三倍。",53,94)),
    plate("切割细条内的电流",cageForce,
      cue(0,"L","磁场垂直细条，用整条导体长度 L 计算安培力大小。",112,75),
      cue(1,"I","切割条流过总电流，外面两条支路分别分流。",133,83),
      cue(2,"Fₐ","将 I = 2U/r 代入 Fₐ = BIL。",127,44)),
    plate("等角位移处的电压峰值",cagePeaks,
      cue(0,"U ∝ ω","每一亮点是细条进入磁区的电压峰值，纵轴画其平方。",59,104),
      cue(1,"U₃²−U₂²","相邻细条夹角相等，因此 U²–θ 图上每一步的纵向增量相同。",255,40)),
    plate("区分圆笼半径与车轮半径",wheel,
      cue(0,"R","细条切割速率为 Rω，用圆笼半径由 U 还原 ω。",77,97),
      cue(1,"Δθ","相邻两根细条依次经过同一磁区，转角为 2π/3。",247,84),
      cue(2,"α","用角速度平方差除以两倍转角得到角加速度。",110,79),
      cue(4,"nR","车轮与笼同轴转动，轮缘线加速度要乘车轮半径 nR。",125,69))
  ],
  4: [
    plate("B 与 A 的首次弹性正碰",springImpact,
      cue(0,"Mv₀","碰前 B 向右，A 和两根原长弹簧均静止。",102,86),
      cue(1,"v₁、v₂","碰撞时间很短，联立 B、A 的动量和动能守恒。",181,85),
      cue(2,"v₂","取向右为正；B 的碰后速度符号随质量关系而变。",98,86,afterImpact),
      cue(3,"v₁","A 沿原入射方向运动，其速度为 2Mv₀/(M+m)。",239,86)),
    plate("三球共速时的两根弹簧",stretched,
      cue(0,"v共","A₁、A₂ 与 A 的水平速度相等，两根弹簧达到最大伸长。",232,86),
      cue(1,"2Eₚ,max","两根相同弹簧对称储能，动能差要均分。",148,64),
      cue(2,"v₁","用于比较的起始动能是 A 在首次碰撞后独自获得的动能。",191,86),
      cue(3,"Eₚ,max","公式所求是其中一根弹簧的最大弹性势能。",149,111)),
    plate("第二次相碰与共同位移",remeet,
      cue(0,"A、A₁、A₂","取三个 A 球与两根弹簧作系统，沿杆方向的总动量守恒。",222,40),
      cue(2,"ΣvΔt","各自的瞬时速度乘微小时段再累加，得到水平位移。",119,116),
      cue(4,"x = v₂t","B 在两次碰撞之间匀速前进。",207,86),
      cue(5,"x","弹簧恢复原长、B 恰好再撞 A 时，四球水平位移相同。",222,116),
      cue(8,"m/M","把同一位移代回两种碰后速度，解出质量比 1/11。",218,84))
  ],
  5: [
    plate("沿输电导线正方向观察",wireField,
      cue(0,"I₀、B","电流沿视线指入纸面；右手定则给出顺时针的同心圆磁场。",115,31)),
    plate("强弱磁场中两条径向边",coilForce,
      cue(0,"B、B′","正方形线圈的两条径向边处在不同强度的磁场中。",204,55),
      cue(1,"轴向边","上下两段沿 z 方向，安培力相互抵消。",150,103),
      cue(2,"r₂−r₁","每条径向边的有效长度等于外、内半径之差。",77,70),
      cue(3,"Fₐ","强场边受力更大，单匝合力指向 −z。",150,72),
      cue(4,"nF单匝","将一匝的力差乘匝数 n。",176,72),
      cue(6,"R = nR₀","转到供电回路；甲方案各匝串联，流过相同电流。",127,83,serialCoils),
      cue(7,"P = I²nR₀","电流为 10 A，30 匝的总热功率为 30 W。",239,84)),
    plate("两圆筒间并联的径向导线",parallelCoils,
      cue(0,"2n","圆筒将同侧顶点相连，共有 2n 条径向电阻并联。",116,81),
      cue(1,"F甲 = F乙","甲的径向力相减；乙两条径向边电流同向，安培力相加。",202,83),
      cue(2,"I′/(2n)","每条并联边分担相同电流；单边受力用支路电流。",68,81),
      cue(3,"I′ ≈ 60I","保持推力相同且 B 远小于 B′ 时，电源电流约为 2nI。",39,44),
      cue(4,"R₀/4","每条保留的边是原正方形一匝的四分之一。",245,81),
      cue(6,"P甲/P乙","比较相同推力时两方案的焦耳热功率，约为 2。",197,121))
  ],
  6: [
    plate("速度选择器与Ⅰ区四分之一圆",selector,
      cue(0,"qE、qvB₀","选择器中向下的电场力与向上的洛伦兹力平衡。",65,80),
      cue(1,"B₀ = E/v","满足条件的粒子水平向右穿过选择器。",96,80),
      cue(2,"R₁ = h","从 (−h,h) 到 O 两速度互相垂直，Ⅰ区圆弧的半径为 h。",212,113),
      cue(3,"B₁","Ⅰ区中洛伦兹力提供向心力 qvB₁ = mv²/h。",228,70)),
    plate("从 O 到 P 的三段半圆",halfOrbits,
      cue(0,"R₂、R₃","同一粒子在 5B 的区域半径大，在 12B 的区域半径小。",115,63),
      cue(3,"O → A","第一段在Ⅱ区下方前进一个大半圆。",85,129),
      cue(4,"t₁ = πm/(5qB)","一段半圆对应所在区域的半个回旋周期。",105,118),
      cue(5,"A → B","第二段在Ⅲ区上方沿小半圆向左返回。",115,64),
      cue(6,"B → P","第三段在Ⅱ区再次沿大半圆向右。",141,129),
      cue(7,"t₁+t₂+t₃","到达 P 时，三段半圆各自的飞行时间相加。",186,83)),
    plate("分区轨道与两粒子的相遇",meeting,
      cue(0,"a、b","两粒子等速、同电荷，在两个磁区中反复走半圆。",127,88),
      cue(2,"r₂","Ⅱ区半圆半径为 mv/(5qB)，换成粒子 b 时质量改用 M。",95,115,orbitCycle),
      cue(4,"τ₂","在Ⅱ区，下半圆用时是该区的半个周期。",81,124),
      cue(6,"r₃","Ⅲ区磁场较强，同一粒子在上半场的回旋半径更小。",124,59),
      cue(8,"τ₃","在Ⅲ区走完上半圆的时间也随质量成正比。",136,61),
      cue(10,"Δx","一个循环向右前进 2r₂，再向左退 2r₃。",84,146),
      cue(12,"Δt","一个循环的用时为两个半周期之和。",227,117),
      cue(14,"a 首次向上","粒子 a 从 O 先走一个下半圆，此时粒子 b 正要出发。",157,66,delayedStart),
      cue(17,"xₐ,ₙ、tₐ,ₙ","a 此后每多走一个循环，就再向上穿过一次 x 轴。",281,76,meeting),
      cue(20,"b 延迟 τ₂","为 b 计算绝对时刻时，要计入它出发前的等待时间。",61,83,delayedStart),
      cue(24,"xᵦ,ₖ、Tᵦ,ₖ","对 b 也逐次累计循环位移和时间。",170,95,meeting),
      cue(27,"x₁","相遇须同时、同地且速度都向上；终点旁的箭头标出共同方向。",281,80),
      cue(28,"n = 9，k = 5","取最早的一组正整数，a 第九次向上与 b 第五次向上重合。",281,57))
  ],
  7: [
    plate("松绳释放时的整体",slack,
      cue(0,"qE","只有带正电的 B 直接受到向右的电场力。",169,71),
      cue(1,"mA + mB","绳还松弛，对 A、B 整体列式时内部摩擦力抵消。",128,92),
      cue(2,"a = 5 m/s²","此时仍无相对滑动，两物体一起向右加速。",188,71)),
    plate("将要滑动时的木板与滑块",slipping,
      cue(0,"μmg","B 有相对向右运动趋势，所受静摩擦力向左且达到最大值。",102,70),
      cue(2,"kx","A 受向右摩擦和向左绳力。在相对滑动前两者加速度相等。",85,94),
      cue(3,"x = 0.4 m","弹力用伸长量 x，整段绳长为 L₀+x。",73,127),
      cue(4,"s","从释放到临界的共同位移还包括绳子由松弛到刚好拉直的 0.1 m。",115,126),
      cue(5,"½kx²","电场力做功一部分转为弹性势能，其余转为 A、B 的动能。",68,94)),
    plate("滑动、剪绳与摩擦热",cut,
      cue(0,"aB","滑动时 B 的水平合力为 qE−μmg。",220,73),
      cue(1,"aA","剪绳后 A 仅靠摩擦加速，直到两者再次共速。",211,94),
      cue(3,"vA、vB","由剪绳后 0.4 s 的加速倒推 A 在剪绳时的速度。",135,93),
      cue(4,"xB₁−xA₁","分别求开始滑动到剪绳时两物体的位移。",117,84,relativeTravel),
      cue(6,"xA₁","绳未剪断时，求板的位移还要计入弹性势能的变化。",92,100),
      cue(8,"Δx₁","第一段相对位移等于滑块和板两段位移之差。",126,120),
      cue(9,"Δx₂","剪绳后的相对位移可由两物体平均速度之差乘时间得到。",265,120),
      cue(10,"Q","滑动摩擦力乘两段相对路程之和，得到总摩擦热。",158,147))
  ],
  8: [
    plate("球刚接触右板时的平衡",equilibrium,
      cue(0,"qE、mg","缓慢加压时小球始终平衡，在 N 板处电场力向右、重力向下。",171,113),
      cue(2,"d/2、d","横向偏离中线 d/2，球到横杆的距离为 d，故 sinθ = 1/2。",151,81),
      cue(4,"mg tanθ","两绳合力沿球到转轴的半径；用力的水平、竖直分量消去绳力。",154,85),
      cue(5,"E = U/d","平行板间场强等于电压除以板间距。",131,139)),
    plate("第一次到达 M 板前的径向力",reachM,
      cue(0,"qU","球在 N 板反号后从静止出发，到等高的 M 板，电场力做功 qU。",109,132),
      cue(1,"v","M 左端取碰板前瞬间，速度沿圆弧切线。",63,120),
      cue(3,"2T cos45°","两绳夹角 90°，合张力沿径向指向横杆；不能把单绳张力直接当作合力。",77,96),
      cue(4,"T","在半径 d 的圆弧端点列径向方程，解出单绳张力。",91,74)),
    plate("变压后的绷紧条件与动能峰值",tautLimit,
      cue(0,"kU","在 M 处碰板后小球从静止再释放，电场力向右。",115,121),
      cue(2,"T > 0","M 端由重力与电场力的径向分量求绳张力；k=3 是零张力边界。",95,96),
      cue(4,"1 < k < 3","有效最低点在 N 之外时，速率一直增长到碰 N 前。",163,119,maxEnergy),
      cue(6,"kqU","端点 M、N 等高，最大动能等于横穿整个板间距的电场力做功。",163,119),
      cue(8,"0 < k ≤ 1","较小电压时，动能最大的位置在弧内或恰在 N 端。",140,128),
      cue(10,"tanα = k/√3","在等效最低点，重力与电场力的合力正交于切向速度。",140,128),
      cue(12,"mgΔh + qEΔx","从 M 到等效最低点，重力与电场力分别按竖直、水平位移做功。",130,91))
  ]
};
