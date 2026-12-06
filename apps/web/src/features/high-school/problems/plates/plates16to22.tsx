import { arrow, box, cue, dimension, dot, label, line, path, plate, type DerivationPlate } from "./plateKit";

const cyclotronSpeed = <>
  {path("M36 117 A71 71 0 0 1 107 46","signal")}
  {line(107,117,107,46,"muted",true)}{dot(107,117,3)}{dot(107,46,5,"signal")}
  {arrow(107,46,171,46,"signal")}{label(175,49,"v","start","signal")}
  {arrow(107,53,107,93,"force")}{label(119,84,"qvB","start","force")}
  {label(95,102,"r = 2d","end")}{label(180,126,"Ⅰ区   B ⊙","start")}
</>;

const periodicOrbit = <>
  {line(72,19,215,162,"muted")}{line(140,19,283,162,"muted")}
  {path("M134 81 H202 A34 34 0 1 0 168 47 V115 A34 34 0 1 1 134 81","signal")}
  {line(134,115,134,81,"muted",true)}{label(122,113,"R")}
  {arrow(142,81,160,81,"signal")}{arrow(168,65,168,77,"signal")}
  {dot(134,81,3,"force")}{label(129,77,"(d,0)","end")}
  {label(68,148,"Ⅰ ⊙")}{label(258,37,"Ⅱ ⊗")}
  {label(183,96,"2d","start")}{label(255,146,"两段直线","middle")}
</>;

const approachingCollision = <>
  {line(25,99,291,99,"muted")}{dot(100,89,8,"signal")}{dot(173,88,9,"second")}
  {arrow(93,68,147,68,"signal")}{label(112,54,"甲  v₀","middle","signal")}
  {label(175,65,"乙静止","middle","second")}{label(173,118,"(d,0)")}
</>;
const firstCollision = <>
  {line(25,99,291,99,"muted")}{dot(141,88,8,"signal")}{dot(159,88,9,"second")}
  {arrow(134,72,64,72,"signal")}{arrow(167,72,222,72,"second")}
  {label(86,59,"甲  v₁","middle","signal")}{label(201,59,"乙  v₂","middle","second")}
  {label(151,123,"(d,0)")}{label(151,146,"正电微粒甲与中性微粒乙")}
</>;
const tubeOrbit = <>
  {line(57,137,286,137,"muted")}{line(110,148,110,45,"muted",true)}
  {path("M125 137 A27 27 0 0 1 98 110 V80 A57 57 0 1 1 155 137","signal")}
  {box(93,80,10,30,"second")}{arrow(98,110,98,88,"second")}
  {dot(125,137,3,"force")}{dot(155,137,3,"force")}{dot(155,80,2,"muted")}
  {line(155,80,155,137,"muted",true)}{label(166,112,"R₂","start")}
  {label(80,100,"管长 2d","end","second")}
  {label(123,151,"d")}{label(162,151,"3d")}{label(225,65,"Ⅱ区 · B ⊙","start")}
  {arrow(153,137,135,137,"signal")}{label(230,127,"甲出场向左","middle","signal")}
</>;

const firstBall = <>
  {path("M45 33 L101 105 Q110 119 126 119 H224 Q239 119 252 103 L283 72")}
  {line(28,33,46,33,"muted",true)}{dimension(30,33,30,119,"h₀")}
  {dot(51,33,8,"signal")}{label(70,29,"P = 4m","start","signal")}
  {dot(140,110,8,"signal")}{dot(157,111,7,"second")}
  {arrow(141,87,177,87,"signal")}{arrow(160,67,248,67,"second")}
  {label(179,98,"v′P1","start","signal")}{label(204,55,"v′11","middle","second")}
  {label(149,146,"第 1 个平台")}
</>;
const nextCrest = <>
  {path("M23 94 H65 Q76 94 84 84 L119 39 Q126 31 133 40 L193 112 Q203 128 219 128 H235 Q249 128 259 111 L280 82")}
  {line(29,35,128,35,"muted",true)}{line(138,36,265,36,"muted",true)}
  {dimension(43,36,43,94,"h₁")}{dimension(246,36,246,128,"h₂")}
  {dot(66,85,7,"signal")}{dot(218,120,7,"second")}
  {label(67,110,"1 号","middle","signal")}{label(217,148,"2 号","middle","second")}
</>;
const kthCollision = <>
  {path("M22 86 H55 L91 44 L152 105 H183 L219 63 L278 125 H300")}
  {dot(57,79,7,"signal")}{dot(156,96,9,"signal")}{dot(174,99,6,"second")}
  {arrow(150,74,199,74,"signal")}{label(164,61,"v′Pk","middle","signal")}
  {line(32,86,31,105,"force")}{label(34,132,"落差 h₂ − h₁","start","force")}
  {dimension(252,63,252,105,"h₁")}{label(172,145,"第 k 个平台")}{label(222,47,"顶点")}
</>;

function cartFrame(mode: "momentum" | "impulse" | "half") {
  const middle = mode === "half";
  const pos = middle ? 94 : 221;
  return <>
    {line(24,108,293,108)}{line(24,116,293,116,"muted")}
    {box(39,90,27,17,"muted")}{box(pos-14,89,29,18,"signal")}
    {label(51,137,"t = 0","middle")}{label(pos,139,middle ? "0.25 s" : "0.50 s")}
    {mode === "impulse"
      ? <>{arrow(pos,76,pos+65,76,"force")}{label(245,61,"F合 = 2 N","middle","force")}
        {label(150,38,"作用时间 Δt = 0.50 s","middle","second")}</>
      : <>{arrow(pos,75,pos+(middle?31:63),75,"signal")}
        {label(pos,56,middle?"v = 1.0 m/s":"v = 2.0 m/s","middle","signal")}
        {label(42,75,"v₀ = 0","start")}</>}
  </>;
}

function railField(atPeak: boolean) {
  const bar = atPeak ? 167 : 85;
  const half = atPeak ? 20 : 40;
  return <>
    {line(27,40,288,40)}{line(27,120,288,120)}
    {path("M38 40 H85 L249 80 L85 120 H38 Z","second",true)}
    {label(49,86,"⊗","start","second")}{label(65,155,"B 向里")}
    {line(bar,32,bar,128,"muted")}{line(bar,80-half,bar,80+half,"signal")}
    {arrow(bar,77,bar,80+half-2,"signal")}{label(bar-8,82,atPeak?"L₀":"I₀","end","signal")}
    {arrow(bar+3,69,bar+50,69,"force")}{label(bar+34,58,"F安","middle","force")}
    {atPeak && <>{arrow(bar-3,96,bar-50,96,"second")}{label(bar-31,112,"μmg","middle","second")}
      {dimension(85,138,bar,138,"x₀")}</>}
    {!atPeak && dimension(260,40,260,120,"ℓ")}
    {dot(249,80,2,"second")}{label(249,102,"O")}
  </>;
}

const railLimit = <>
  {arrow(42,125,278,125)}{arrow(42,125,42,21)}{label(27,27,"F")}{label(288,131,"x")}
  <path d="M42 125 V41 L235 125 Z" fill="var(--plate-force)" opacity=".14"/>
  {line(42,41,235,125,"force")}{label(51,33,"BIℓ","start","force")}
  {line(42,83,250,83,"second",true)}{label(252,87,"μmg","start","second")}
  {label(235,145,"x停 = h")}{label(93,107,"W安","middle","force")}
</>;

const railWork = <>
  {arrow(41,125,285,125)}{arrow(41,125,41,20)}{label(25,27,"F")}{label(292,130,"x")}
  <path d="M41 125 V39 L170 96 V125 Z" fill="currentColor" opacity=".14"/>
  {line(41,39,236,125,"force")}{label(49,30,"BIℓ","start","force")}
  {line(41,67,248,67,"second",true)}{label(247,71,"μmg","start","second")}
  {line(170,96,170,125,"muted",true)}{label(170,143,"x停")}{label(236,143,"h")}
  {label(91,109,"W安","middle","force")}
</>;

const pressureChannel = <>
  {path("M70 65 H211 L244 40 H104 Z")}{path("M70 65 V108 H211 V65 M211 108 L244 83 V40")}
  {path("M70 108 L104 83 V40","muted",true)}
  {dimension(57,65,57,108,"b")}{line(73,56,101,36,"second")}{label(81,37,"a","end","second")}
  {dimension(70,133,211,133,"d")}
  {arrow(125,84,197,84,"force")}{label(163,78,"F = Δp S","middle","force")}
  {arrow(236,104,270,104,"signal")}{label(274,109,"v","start","signal")}
</>;
const flowBalance = <>
  {line(63,59,233,59,"second")}{line(63,114,233,114,"second")}
  {path("M206 59 V34 H259 V134 H206 V114","muted")}
  {label(225,26,"外部短接","middle")}{label(73,89,"⊗ B","middle")}
  {arrow(139,101,139,71,"signal")}{label(145,89,"I","start","signal")}
  {arrow(95,48,180,48,"force")}{label(133,36,"Δpab","middle","force")}
  {arrow(171,128,97,128,"second")}{label(137,149,"F安 + kv","middle","second")}
  {dimension(44,59,44,114,"b")}
</>;
const flowHeat = <>
  {path("M34 66 H281 M34 112 H281")}
  {arrow(36,89,97,89,"signal")}{arrow(198,89,271,89,"signal")}
  {label(58,131,"入口 T","middle")}{label(246,131,"出口 T + ΔT","middle")}
  {box(111,19,85,25,"force")}{label(154,36,"高功率器件","middle","force")}
  {arrow(154,47,154,72,"force")}{label(163,60,"Q′","start","force")}
  {label(151,101,"阻尼生热 W","middle","second")}
</>;

const energyFilter = <>
  {path("M35 122 H60 M70 122 H94 M35 142 H60 M70 142 H94","second")}
  {dot(65,150,3,"signal")}
  {arrow(65,140,65,99,"signal")}{line(39,92,90,92,"force")}{label(98,98,"样品","start","force")}
  {path("M65 89 V79 A62 62 0 0 1 189 79 V102","signal")}
  {line(127,79,189,79,"muted",true)}{dot(127,79,2)}{label(150,72,"R")}
  {label(198,50,"B₀","start")}{label(39,124,"v₁","end","signal")}
  {arrow(189,83,189,121,"signal")}{label(202,116,"v₂","start","signal")}
  {label(102,143,"加速电压 U₁","start")}
</>;
const electronScreen = <>
  {line(64,38,97,38,"second")}{line(64,78,97,78,"second")}
  {dimension(36,38,36,78,"d")}{dimension(64,22,97,22,"L")}
  {line(26,58,262,58,"muted",true)}{line(262,32,262,144)}
  {path("M26 58 H64 Q80.5 58 97 63 L262 113","signal")}
  {dot(262,113,3,"force")}{dimension(284,58,284,113,"x₀","force")}
  {dimension(97,151,262,151,"5L")}
  {label(111,115,"电压 U₂","middle","second")}{label(226,48,"荧光屏","middle")}
</>;
const decayTrace = <>
  {arrow(43,122,275,122)}{arrow(43,122,43,21)}
  {label(50,20,"相对强度","start")}{label(281,129,"x")}
  {[8408,7071,5946,5000,4204].map((counts,i)=><g key={counts}>
    {line(72+i*39,122,72+i*39,122-81*counts/8408,i===0||i===4?"force":"signal")}
    {dot(72+i*39,122-81*counts/8408,3,i===0||i===4?"force":"signal")}
  </g>)}
  {label(74,34,"8408","middle","force")}{label(230,72,"4204","middle","force")}
  {dimension(72,143,228,143,"4Δx")}
</>;

const entryParabolas = <>
  {line(30,26,236,26,"second")}{line(30,145,236,145,"second")}
  {path("M236 26 V81 M236 90 V145")}{line(35,86,291,86,"muted",true)}
  {path("M116 86 Q176 41 236 86","signal")}{path("M116 86 Q176 6 236 86","force")}
  {dot(116,86,4)}{label(114,108,"粒子源","middle")}{label(238,103,"O","start")}
  {arrow(236,86,261,105,"signal")}{arrow(236,86,254,110,"force")}
  {dimension(116,132,236,132,"L")}{arrow(60,58,60,83,"second")}{label(69,77,"a","start","second")}
  {label(261,77,"+x")}{label(36,44,"+","middle","second")}
</>;

const reflectedOrbit = <>
  {line(66,27,66,147)}{line(235,25,235,147)}{label(245,40,"Q","start")}
  {line(42,36,42,56.4,"force")}{label(39,53,"y出","end","force")}{label(54,39,"O","end")}{label(55,141,"P","end")}
  {path("M66 36 A51 51 0 0 1 66 138","muted",true)}
  {path("M66 36 A51 51 0 0 0 106.8 56.4 H235","signal")}
  {path("M235 56.4 H106.8 A51 51 0 0 0 66 76.8","second",true)}
  {arrow(147,56.4,180,56.4,"signal")}{arrow(212,56.4,189,56.4,"second")}
  {dot(106.8,56.4,3,"force")}{dot(66,76.8,4,"second")}
  {label(131,46,"出场","start","signal")}{label(134,81,"原路返回至场边","start","second")}
  {line(68,76.8,112,97,"muted")}{label(117,106,"落点 y = 2y出","start","second")}
  {line(66,87,102,123,"muted",true)}{label(107,122,"R = L","start")}{label(101,146,"⊗ B","middle")}
</>;
function grazingPlate(state: "touch" | "cross" | "clear") {
  const controlY = state === "touch" ? -33 : state === "cross" ? -65 : 1;
  const apexY = (107 + controlY)/2;
  const lowControlY = 107 - 2 * 70 * 4.375 / (107 - apexY);
  // At low voltages the high trajectory terminates on first contact with the metal.
  const hit = (1 - Math.sqrt(1 - 2*70/(107 + 65))) / 2;
  const impactX = 77 + 164*hit;
  const highTrack = state === "cross"
    ? `M77 107 Q${77+82*hit} ${107-172*hit} ${impactX} 37`
    : `M77 107 Q159 ${controlY} 241 107`;
  return <>
  {line(40,37,241,37,"second")}{path("M241 37 V102 M241 112 V146")}
  {line(45,107,281,107,"muted",true)}{path(highTrack,"force")}
  {path(`M77 107 Q159 ${lowControlY} 241 107`,"signal")}
  {dot(77,107,4)}{dot(state === "cross" ? impactX : 159,state === "cross" ? 37 : apexY,3,"force")}
  {label(110,26,state === "touch" ? "高轨临界相切" : state === "cross" ? "高轨遇上板" : "高轨通过","middle","force")}{label(252,110,"O","start")}
  {label(121,129,"低轨","middle","signal")}
  {dimension(266,37,266,107,"L")}
  </>;
}

const peakWork = <>
  {arrow(45,131,278,131)}{arrow(45,131,45,22)}{label(28,29,"F")}{label(288,136,"x")}
  <path d="M45 40 L155 80 H45 Z" fill="var(--plate-force)" opacity=".18"/>
  {line(45,40,263,119,"force")}{label(53,33,"BI₀ℓ","start","force")}
  {line(45,80,265,80,"second",true)}{label(268,84,"μmg","start","second")}
  {line(155,80,155,131,"muted",true)}{dot(155,80,3,"signal")}{label(155,147,"x₀")}
  {label(79,73,"ΔK","middle","force")}
</>;
const voltageRamp = <>
  {arrow(47,124,274,124)}{arrow(47,124,47,24)}
  {label(28,28,"U₂")}{label(283,130,"t")}
  {line(47,43,242,101,"second")}{label(38,48,"U₀","end","second")}
  {line(94,57,190,57,"muted",true)}{line(190,57,190,86,"muted",true)}
  {label(155,42,"斜率 β < 0","middle","second")}
  {label(156,148,"屏上位移随 U₂ 线性变化")}
</>;
function angleRange(state: "below" | "tangent" | "above") {
  const levelY = state === "below" ? 86 : state === "tangent" ? 43 : 30;
  return <>
  {arrow(39,126,284,126)}{arrow(39,126,39,22)}
  {path("M43 126 C83 74 119 43 156 43 C193 43 229 74 269 126","signal")}
  {line(39,levelY,269,levelY,"force",true)}{label(284,levelY + 4,"k","middle","force")}
  {label(47,21,"sin(2θ)","start")}{label(156,32,"k = 1")}
  {label(43,147,"0°")}{label(156,147,"45°")}{label(269,147,"90°")}
  {dot(156,43,3,"signal")}
  </>;
}

export const plates16to22: Record<number, readonly DerivationPlate[]> = {
  16: [
    plate("洛伦兹力与轨道半径", cyclotronSpeed,
      cue(0,"qvB","力指向圆心，速度沿该点的切线。",107,74),
      cue(1,"r = 2d","把圆心到轨迹的距离代入 mv = qBr。",107,103)),
    plate("一次闭合回旋", periodicOrbit,
      cue(0,"BⅠ ⊙，BⅡ ⊗","两个磁区的弯转方向相反，沿轨迹绕行可回到起点。",178,25),
      cue(2,"R = d","弯曲段半径为 d，直线段各长 2d。",134,99),
      cue(4,"s = 4d + 3πd","累加两段直线和两段各占四分之三圆周的弧长。",202,81),
      cue(5,"T = s/v′","粒子再次以原方向经过 (d,0)，才完成一个周期。",134,81)),
    plate("弹性碰撞与细管加速", approachingCollision,
      cue(0,"v₀","首次相碰处为 (d,0)。选沿 x 轴向右为正。",124,68),
      cue(1,"v₁，v₂","甲反弹向左，乙向右。两箭头分别表示碰后的速度。",137,72,firstCollision),
      cue(2,"R₁ = mv₁/(qB)","甲在Ⅰ区沿四分之一圆弧向上转弯，横向移动一个 R₁。",106,131,tubeOrbit),
      cue(3,"x管 = d − R₁","管轴位于 y 轴左侧，要求 R₁ > d，由此得到 k > 3。",98,104),
      cue(5,"管口高度 2d + R₁","甲从高度 R₁ 处沿 +y 进入竖直管，再上升 2d。",98,80),
      cue(6,"R₂ = 2d + R₁","出管速度向上，圆心在出管点右方，轨迹最低点须与 x 轴相切。",155,108),
      cue(8,"x出 = 3d","甲在 (3d,0) 处沿切线向左出场。",155,137),
      cue(11,"a t = v₀","管内始终向上，末速与入管速度之差等于加速度乘时间。",98,90),
      cue(14,"¼T + ¾T","两磁区的总弧段用时等于一个回旋周期，再加上管内用时。",206,59),
      cue(15,"v₂t出 ≤ 2d","甲到达 3d 时，乙至多走过 2d，两者才可在中间相向碰撞。",144,137)),
  ],
  17: [
    plate("下滑与第一个弹性碰撞", firstBall,
      cue(0,"h₀","P 球从静止下滑，第一平台为本段的势能参考面。",30,73),
      cue(2,"vP₁ = √(2gh₀)","由重力势能下降求碰前速度。",140,110),
      cue(3,"4m 与 m","在水平平台上，P 球与静止的 1 号球弹性正碰。",149,111),
      cue(4,"3vP₁/5，8vP₁/5","两球碰后同向，较轻的 1 号球速度更大。",212,67)),
    plate("平台间的落差与逐次越峰", nextCrest,
      cue(0,"h₂ − h₁","1 号球从第一平台到第二平台，净下降量等于两段高度之差。",246,88),
      cue(2,"两球等质量","1 号球抵达第二平台后与静止的 2 号球相碰，碰后速度交换。",218,120),
      cue(5,"第 k 个平台","从一个平台到下个平台，P 球的重力势能再下降 Mg(h₂−h₁)。",122,77,kthCollision),
      cue(6,"v′Pk = 3vPk/5","第 k 次碰撞后，P 球以碰前速度的五分之三继续向右运动。",179,74),
      cue(8,"q = 9/25","递推的是速度平方，将每次碰后的系数 3/5 平方。",156,96),
      cue(11,"½Mv′Pk² > Mgh₁","每次从平台上坡时，都用碰后的动能与下一峰的势垒比较。",218,64),
      cue(15,"h₁ ≤ 9h₂/25","取平台数趋于无穷时的速度平方下界，得到持续越峰的条件。",219,63)),
  ],
  18: [
    plate("气垫导轨上的动量变化", cartFrame("momentum"),
      cue(0,"Δp = m(v − v₀)","小车从静止加速到 2.0 m/s，动量增加 1.0 kg·m/s，方向向右。",249,75)),
    plate("恒力的冲量", cartFrame("impulse"),
      cue(0,"F合 Δt = Δp","向右的合力持续 0.50 s，合力为 2.0 N。",251,76)),
    plate("0.25 s 时的小车速度", cartFrame("half"),
      cue(0,"v = at","经过 0.25 s，速度为 1.0 m/s。恒加速运动在前半段时间只走完总位移的四分之一。",113,75)),
  ],
  19: [
    plate("通电棒的有效长度与安培力", railField(false),
      cue(0,"F安 = BI₀ℓ","初始时有电流的整段 ℓ 都在磁场内。",85,77),
      cue(1,"F安 向右","电流向下、磁感应强度指向纸内，安培力沿导轨向右。",117,69)),
    plate("最大速度对应的平衡点", railField(true),
      cue(0,"BI₀L₀ = μmg","棒受到的安培力逐渐减小，到两水平力抵消时速度最大。",188,69),
      cue(1,"L₀/ℓ = (h−x₀)/h","三角形场区向右收窄，棒移动 x₀ 时，场中的有效长度缩为 L₀。",167,89),
      cue(2,"x₀","从三角形底边量到此时的棒，得到平衡点的位移。",129,138),
      cue(3,"ΔK = W安 − μmgx₀","力–位移图中，两条力线在 x₀ 左侧围成的三角形面积就是动能增量。",83,65,peakWork),
      cue(5,"v最大","到 x₀ 时合力为零，继续右移就会开始减速。",155,80)),
    plate("电流范围与停止位置", railLimit,
      cue(0,"W安 = ½BIℓh","假设棒恰好到达磁场尖端，安培力做功等于从 0 到 h 的整个三角形面积。",235,125),
      cue(1,"I上限 = 2μmg/(Bℓ)","在尖端恰好停下时，整个三角形面积与摩擦功的大小相等。",138,83),
      cue(3,"I下限 = μmg/(Bℓ)","要从静止开始运动，起点的安培力须超过摩擦力。",85,80,railField(false)),
      cue(6,"W安 = ∫F安 dx","一般情况下棒在 x停 停下。着色梯形只累计已走路段的安培力功。",116,99,railWork),
      cue(7,"W安 = μmg x停","初末动能均为零，用摩擦功与梯形面积相等求停止点。",170,119),
      cue(9,"W安(I)","把停止位移代回功的表达式即可得到与电流的关系。",139,113)),
  ],
  20: [
    plate("压差驱动的合金流道", pressureChannel,
      cue(0,"F = Δp S","进、出口的压强差在端面产生沿流道的驱动力。",155,84),
      cue(1,"S = ab","端面宽 a、高 b，轴向长度 d 不进入横截面积。",77,83),
      cue(3,"P = Fv","驱动力沿着流速方向，功率等于 Δpabv。",253,104)),
    plate("短接流道中的磁阻尼", flowBalance,
      cue(0,"Δpab = F安 + kv","稳定流动时，右向的压差驱动力和两项向左阻力平衡。",134,128),
      cue(1,"E = Bbv","电荷在垂直于流速和磁场的 b 方向上分离。",44,87),
      cue(2,"R = ρb/(ad)","电流穿过液态合金的长度为 b，垂直于电流的截面积为 ad。",139,85),
      cue(3,"I = E/R","外部短接后形成闭合回路，电流流过合金并沿外接导线返回。",259,76),
      cue(4,"F安 = BIb","电流向上、磁场向里，合金受到向左的安培力。",130,128),
      cue(6,"v 与 Δp、B","压差越大，驱动力越大；磁阻尼随 B² 增长。",162,48)),
    plate("阻尼生热与器件散热", flowHeat,
      cue(0,"W = Δpabv Δt","稳定流动中，驱动功经黏滞与电阻耗散，成为流体的内能。",151,101),
      cue(1,"Q = cρ₀abv Δt ΔT","流出液体相对入口的温升为 ΔT，流经的体积为 abv Δt。",246,89),
      cue(2,"Q′ = (Q − W)/Δt","液体总吸热量扣除自身耗散，剩下的能量来自上方器件。",154,60),
      cue(4,"Δp < cρ₀ΔT","箭头所示从器件流入合金的热流为正时，器件才能被冷却。",154,72)),
  ],
  21: [
    plate("样品前后的电子能量", energyFilter,
      cue(0,"eU₁ = ½mv₁²","电子经加速电压 U₁ 加速后，以 v₁ 入射样品。",65,116),
      cue(1,"mv₂ = eB₀R","筛选器只让与半圆半径 R 匹配的透射电子通过。",155,79),
      cue(2,"ΔEₖ = ½m(v₂²−v₁²)","用离开样品的动能减去进入样品的动能，保留差值符号。",65,92)),
    plate("极板弯曲段与离场直线段", electronScreen,
      cue(0,"t = L/v₂","电子水平穿过长为 L 的偏转场。",81,22),
      cue(1,"x = at²/2","板间轨迹为抛物线，位移从入场时的水平虚线量起。",92,61),
      cue(2,"a = eU₂/(md)","板间距 d 与电压 U₂ 决定电子横向加速度的大小。",36,59),
      cue(3,"离场距离 5L","离场后沿切线匀速飞到屏上，位移继续增加。",203,95),
      cue(4,"x₀","屏上读数包含板间偏转和离场后的直线偏移。",284,94)),
    plate("用扫描位移读取半衰期", voltageRamp,
      cue(0,"U₂ = U₀ + βt","偏转电压随时间线性减小。",164,77),
      cue(1,"x₀ ∝ U₂","电压随时间等速扫描，屏上距离可换算为时间间隔。",95,57),
      cue(2,"4Δx","相对强度由 8408 降到 4204，两个位置之间相差四个刻度。",149,143,decayTrace),
      cue(3,"τ","强度减半对应一个半衰期，用四个刻度的距离除以扫描速率的大小。",228,82)),
  ],
  22: [
    plate("双发射角与入孔速度", entryParabolas,
      cue(0,"两条抛物线","上下极板间的正粒子先上升再下降，两条轨迹均通过小孔 O。",176,55),
      cue(2,"a = qU/(2mL)","正粒子的加速度沿图中向下的 +y 方向。",60,70),
      cue(3,"Δx = L，Δy = 0","粒子源与小孔等高，水平方向的距离为 L。",175,132),
      cue(5,"sin(2θ) = 24/25","由同高度抛射的水平射程求发射角，互余的两角给出同一射程。",174,65),
      cue(7,"vᵧ = v₀sinθ","穿孔时速率与发射时相同，竖直速度已经转为向下。",246,99),
      cue(10,"sinβ = 3/5 或 4/5","两个入射角对应图中两条切向速度箭头。",253,104)),
    plate("出场、反射与第二次入场", reflectedOrbit,
      cue(0,"R = L","粒子轨迹半径与半圆形磁区的半径相同。虚线弧是磁区边界。",115,87),
      cue(1,"出场切线水平","初次通过磁区后，向右的出射速度垂直于 Q 板。",150,56),
      cue(3,"y出 = L(1−cosα)","从 O 的高度向下量到出场点。图示 sinα = 4/5 的一支。",107,56),
      cue(5,"y出 = 2L/5","较大入射角对应较低的出场点，另一支的出场高度为 L/5。",107,56),
      cue(6,"弹性反射","粒子撞到 Q 板后反向，沿原水平线回到场边，随后再走一段圆弧。",235,56),
      cue(8,"y = 2y出","第二段圆弧再向下平移同样高度，两支最终分别落在 2L/5、4L/5。",66,77)),
    plate("发射角数与上极板的限制", angleRange("below"),
      cue(0,"k = qU/(2mv₀²)","改变电压时，要重新令 sin(2θ) = k。",240,86),
      cue(2,"k > 1","sin(2θ) 最大为 1，超过此值就没有能通过 O 的发射角。",156,30,angleRange("above")),
      cue(3,"高轨与低轨","有两个发射角时，还要检查最高点是否碰上极板。",159,37,grazingPlate("touch")),
      cue(5,"tanθ = 4","最高点在水平中点，临界时上升高度恰好等于上板距中线的 L。",159,37),
      cue(7,"k临 = 8/17","高轨在这个电压处与上板接触，端点取值取决于相切时的吸收约定。",159,37),
      cue(9,"低轨","电压较低时，较陡的轨迹会碰上板，只有平缓轨迹能进入磁场。",159,103,grazingPlate("cross")),
      cue(10,"双轨通过","高于相切临界且低于轨迹合并电压时，两条轨迹均在极板之间。",159,54,grazingPlate("clear")),
      cue(11,"k = 1","两条轨迹在 45° 合并，恰有一个撞击位置。",156,43,angleRange("tangent")),
      cue(12,"k > 1","电压继续升高，图中的水平线高于曲线的峰值，撞击点消失。",156,30,angleRange("above"))),
  ],
};
