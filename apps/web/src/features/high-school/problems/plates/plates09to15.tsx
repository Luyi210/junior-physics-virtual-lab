import { arrow, box, cue, dimension, dot, label, line, path, plate, type DerivationPlate } from "./plateKit";

// Positions in these teaching sketches are schematic except for the force graphs.
function belt(withC: boolean, slack = false) {
  return <>
    {box(24,64,145,15)}{dot(33,71,5)}{dot(160,71,5)}
    {box(69,43,27,21,"second")}{label(82,58,"A")}
    {path(slack ? "M96 52 Q137 79 169 64 Q195 42 204 56 Q209 62 207 70 V84" : "M96 52 H195 Q207 52 207 64 V84")}
    {dot(197,62,8)}{box(194,84,26,21)}{label(207,99,"B")}
    {withC && <>{line(207,105,207,121)}{box(194,121,26,21)}{label(207,136,"C")}</>}
    {arrow(90,91,144,91,"signal")}{label(102,111,"带速向右","middle","signal")}
  </>;
}
const beltWork = <>
  {arrow(47,41,276,41)}{arrow(49,145,49,17)}{label(279,61,"x / m")}{label(56,21,"F / N","start")}
  <path d="M49 41 L202 41 L202 117 Z" fill="currentColor" opacity=".15"/>
  {line(49,41,240,136,"force")}{line(202,41,202,117,"second",true)}{line(49,117,202,117,"muted",true)}
  {label(34,46,"0")}{label(203,32,"1")}{label(42,121,"−20","end")}
  {label(127,68,"W₁ < 0","middle","force")}
  {box(217,75,52,6,"muted")}{box(228,65,13,10,"second")}
  {path("M241 69 H272 Q279 69 279 77 V89","muted")}{box(273,89,12,8,"muted")}{line(279,97,279,103,"muted")}{box(273,103,12,8,"muted")}
</>;
const beltSegments = <>
  {belt(true)}{label(114,25,"外力 F = −20x","middle","force")}{arrow(80,37,46,37,"force")}
  {arrow(225,99,225,134,"second")}{label(234,96,"(mʙ + mᴄ)g","start","second")}
  {line(29,132,160,132,"muted")}{arrow(30,127,49,127,"force")}{arrow(110,127,67,127,"force")}{arrow(125,127,153,127,"force")}
  {label(28,152,"0")}{label(54,152,"1")}{label(116,152,"4")}{label(162,152,"6 m")}{label(257,127,"f 的分段方向")}
</>;
function beltReturn(slack = false) {
  return <>
  {belt(false,slack)}{arrow(76,39,38,39,"signal")}{label(54,28,"v")}
  {arrow(94,54,143,54,"force")}{label(126,43,"f")}
  {line(34,132,267,132,"muted")}{dot(51,132,3,"second")}{dot(115,132,3,"force")}{dot(183,132,3)}
  {label(49,152,"x₅")}{label(114,152,"x₄ = −0.5 m")}{label(183,152,"0")}{label(250,120,"x 向右")}
  </>;
}
const slopes = <>
  {path("M20 50 L94 93 H222 L298 49","structure")}{dot(94,93,2)}{dot(222,93,2)}
  {label(92,111,"A")}{label(225,111,"B")}{label(57,99,"30°")}{label(264,99,"30°")}
</>;
function slopeReturn(leftFirst: boolean, meetingX: number) {
  return <>
    {slopes}
    {path(leftFirst ? "M152 86 L92 86 L45 59 M46 64 L95 91 L185 91" : `M164 86 L222 86 L271 58 M268 65 L225 91 L${meetingX} 91`,"signal",true)}
    {leftFirst ? arrow(56,70,88,87,"signal") : arrow(261,73,233,89,"signal")}
    {dot(157,89,3,"muted")}{dot(meetingX,89,5,"second")}{label(meetingX,62,"再次相碰")}
    {dimension(94,132,157,132,"h")}{dimension(160,132,222,132,"h")}
    {label(158,27,leftFirst ? "甲上左坡并返回" : "乙上右坡并返回","middle","signal")}
  </>;
}
const releaseTrack = <>
  {slopes}{dot(30,53,5,"signal")}{label(45,41,"甲 · m")}{dot(158,87,5,"second")}{label(159,72,"乙 · km")}
  {dimension(20,56,20,92,"h")}{arrow(97,84,129,84,"signal")}{label(117,71,"v₀")}
</>;
const firstImpact = <>
  {slopes}{dot(150,86,8,"signal")}{dot(168,86,8,"second")}
  {arrow(91,58,140,58,"signal")}{label(113,45,"甲入射 v₀")}{arrow(174,63,224,63,"second")}{label(215,47,"乙碰后 v₂")}
  {label(158,135,"乙的初动量为 0")}
</>;

const fallingBall = <>
  {line(31,132,284,132)}{dot(77,132,4)}{line(77,132,77,36,"muted",true)}
  {dot(77,36,6,"second")}{line(77,132,149,68,"muted",true)}{dimension(40,37,40,130,"L")}{label(86,29,"初态","start")}
  {path("M77 36 A96 96 0 0 1 148.6 68 Q166.8 88.4 185 132","signal")}
  {dot(149,68,4,"signal")}{label(162,57,"脱离","start")}
  {arrow(175,109,191,147,"force")}{label(202,146,"v","start","force")}
</>;
const detachState = <>
  {line(28,136,292,136)}{line(83,134,83,29,"muted",true)}{line(83,134,155,70,"signal")}
  {dot(83,134,4)}{dot(155,70,6,"second")}{path("M83 109 A25 25 0 0 1 102 117","muted")}{label(93,106,"β")}{label(127,105,"L")}
  {arrow(158,72,196,115,"force")}{label(202,118,"v₁","start","force")}
  {line(155,70,197,70,"muted",true)}{line(197,70,197,115,"muted",true)}
  {label(179,61,"vₓ₁")}{label(205,88,"vᵧ₁","start")}
  {dimension(265,71,265,135,"L cosβ")}
</>;
const detachForces = <>
  {line(28,136,286,136)}{line(83,134,83,31,"muted",true)}{line(83,134,155,70,"structure")}
  {dot(83,134,4)}{dot(155,70,6,"second")}{label(132,51,"脱离瞬间")}
  {arrow(155,72,155,123,"force")}{label(164,124,"mg","start","force")}
  {arrow(153,71,128,93,"signal")}{label(112,85,"mg cos β","end","signal")}
  {line(155,123,128,93,"muted",true)}
  {label(207,70,"杆弹力 = 0","start")}
</>;
const impactComponents = <>
  {line(38,127,276,127)}{path("M114 28 Q139 45 172 124","signal")}
  {arrow(132,28,172,124,"force")}{arrow(132,28,172,28,"second")}{arrow(172,28,172,124,"second")}
  {label(149,20,"vₓ₁")}{label(183,75,"vᵧ","start")}{label(139,91,"v")}
  {label(163,119,"α")}{dot(172,125,4)}{label(235,148,"接触地面瞬间")}
</>;
const twoMomenta = <>
  {arrow(67,93,259,93,"structure")}{label(262,112,"反弹速度方向","end")}
  {arrow(67,93,177,44,"signal")}{arrow(67,93,177,142,"second")}
  {label(195,38,"km₀ v₂","start","signal")}{label(195,147,"m₀ v₃","start","second")}
  {label(102,87,"θ")}{label(102,110,"θ")}{line(177,45,177,141,"muted",true)}{dot(67,93,4)}
</>;
const impactSites = <>
  {label(155,24,"地面俯视 · 等质量情形")}{dot(50,86,5)}
  {line(50,86,238,86,"muted",true)}
  {line(50,86,228,48,"signal")}{line(50,86,228,124,"second")}
  {dot(228,48,5,"signal")}{dot(228,124,5,"second")}{dimension(258,48,258,124,"d")}
  {label(48,108,"分裂点")}{label(174,42,"落点 1")}{label(174,142,"落点 2")}
</>;

const mechanicsPlates: Record<number, readonly DerivationPlate[]> = {
  9: [
    plate("传送带上的 A 与外力做功", belt(true),
      cue(0,"x₁","A 向右走 1 m，外力沿负方向。",81,53),
      cue(1,"W₁","F–x 图在横轴下方的三角形给出外力的负功。",142,65,beltWork),
      cue(2,"F₁","末端纵坐标为 −20 N，面积的大小是 10 J。",202,117)),
    plate("摩擦方向与悬挂物的下降", beltSegments,
      cue(0,"f","标尺上三个箭头依次表示 A 所受摩擦力的方向。",91,127),
      cue(1,"(mʙ + mᴄ)g","A 向右时 B、C 同时下降，重力对系统做正功。",225,119),
      cue(2,"F₃","到 6 m 时，外力 F₃ 为 −120 N。",160,132),
      cue(3,"mᴄ","将 B 和 C 的重力功一同计入系统。",207,131),
      cue(4,"x₂ − x₁","从 1 m 到 4 m，A 比带面快，摩擦力向左。",94,127)),
    plate("剪绳后向左，绳从张紧变为松弛", beltReturn(),
      cue(0,"T = 0","B、C 间绳已剪断；A 向左运动，摩擦力向右。",118,54),
      cue(1,"x₄","A 到 x₄ 时，连接 A、B 的绳刚要松弛。",115,132),
      cue(2,"v","在绳张紧阶段，A 和 B 的速率相同。",56,39),
      cue(5,"x₅","继续左行时只对 A 列功与动能关系，最左端速度为零。",51,132,beltReturn(true))),
  ],
  10: [
    plate("从释放点下滑至 A", releaseTrack,
      cue(0,"h","释放点与水平轨道的竖直高度差决定重力功。",20,73),
      cue(1,"v₀","在 A 点，重力势能的减少量等于甲的动能增量。",120,84)),
    plate("第一次弹性正碰", firstImpact,
      cue(0,"m，km","甲与初始静止的乙碰撞，水平方向动量守恒。",160,86),
      cue(1,"v₂","向右为正，碰后乙沿轨道向右。",198,63),
      cue(2,"I","乙的冲量等于自己的动量改变量 kmv₂。",168,86)),
    plate("用回程轨迹判断第二次碰撞", firstImpact,
      cue(0,"v₁，v₂","先由质量比 k 判断碰后速度方向，再判断哪一块先上坡。",159,86),
      cue(1,"v₂","当 0 < k ≤ 1，乙上右坡再返回，甲仍在水平段。",252,74,slopeReturn(false,185)),
      cue(3,"B","再次相碰要发生在甲先到 B 之前；k = 1 时甲静止。",222,93),
      cue(4,"|v₁|","当 1 < k < 3，乙上右坡返回后向左追及甲。",253,73,slopeReturn(false,130)),
      cue(6,"A","相遇时甲须仍未上左坡。",94,93),
      cue(7,"|v₁|","当 k > 3，改由甲先上左坡，返回后向右追及乙。",64,74,slopeReturn(true,185)),
      cue(9,"B","此时的时间界限由乙抵达 B 决定。",222,93),
      cue(10,"k","分类标准是碰后速度的方向和大小。",159,86,firstImpact)),
  ],
  11: [
    plate("从杆顶运动到地面", fallingBall,
      cue(0,"L","脱离前后重力做功合计为 mgL。",40,85),
      cue(1,"v","落地时的速率由起点和地面的总高度差确定。",187,138)),
    plate("由脱杆切线求触地速度方向", detachState,
      cue(0,"β","杆与竖直方向的夹角决定脱离点的高度。",95,111),
      cue(2,"v₁","脱离点的速度沿圆弧切线。",176,92),
      cue(3,"L","弹力为零，重力的径向分量提供瞬时向心力。",140,82,detachForces),
      cue(5,"vₓ₁","水平方向的切向速度分量在脱离后保持。",177,70,detachState),
      cue(6,"vᵧ₁","脱离瞬间已有向下的竖直分速度。",197,92),
      cue(7,"L cosβ","由脱离点向下到地面还有 L cosβ 的高度差。",265,103),
      cue(8,"tan α","在触地点用竖直和水平速度分量求入射角。",165,118,impactComponents)),
    plate("沿反弹速度方向分解两部分动量", twoMomenta,
      cue(0,"θ","图中用分裂前反弹速度作轴，两支动量与轴夹角均为 θ。",106,81),
      cue(2,"p⊥","轴两侧的动量垂直分量相抵，沿轴分量相加。",177,97),
      cue(3,"E","释放的能量等于两部分总动能相对分裂前的增加量。",155,54),
      cue(5,"k = 1","能量最小时质量相等，两个速度也等大。",160,133),
      cue(7,"t","同时落地意味着竖直分速度相同，飞行时间相等。",228,49,impactSites),
      cue(9,"d","沿横向相反的速度分量在同一时间内造成落点间距。",258,86),
      cue(11,"L tan θ","代入共同的飞行时间，间距 d 与杆长 L 成正比。",258,86)),
  ],
};

const ionSource = <>
  {box(20,78,47,26,"structure")}{label(44,95,"激光")}
  {path("M67 91 Q75 66 83 91 T99 91 T115 91 T131 91 T147 91 T163 91 T179 91","signal")}
  {dimension(83,54,115,54,"λ")}{box(201,51,91,76)}{dot(242,87,8,"second")}
  {label(248,39,"电离室")}{label(242,113,"分子")}
  {arrow(165,91,222,91,"signal")}{label(126,135,"ε = hc / λ","middle","signal")}
</>;
const ionFlight = <>
  {path("M21 28 H126 L96 80 H51 Z","structure")}{label(52,46,"B ⊙")}
  {line(65,143,102,143)}{line(65,129,102,129)}{arrow(84,123,84,86,"second")}
  {label(48,122,"U")}{path("M84 82 Q84 54 111 54","signal")}
  {line(84,82,111,82,"muted",true)}{line(111,82,111,54,"second",true)}{label(100,73,"R")}
  {dot(111,54,3,"signal")}{label(108,42,"O")}
  {line(111,54,171,158,"muted",true)}{line(132,90.4,171,158,"structure")}
  {line(157,30,215,130.5,"muted",true)}{label(171,28,"PQ")}{label(195,154,"MN")}
  {path("M111 54 H171 Q231 54 201 106 L171 158","signal")}
  {dimension(128,83.45,173,57.47,"d","second")}
  {path("M133 54 A22 22 0 0 1 122 73","muted")}{label(135,71,"α")}
  {arrow(265,52,244,62,"force")}{label(269,43,"E")}
  {label(143,49,"t₂")}{label(230,89,"t₃")}{label(201,135,"t₂")}
</>;
// PQ and MN are parallel. In the field's normal/tangent frame the incoming
// normal component is reversed, while its tangential component is unchanged.
const ionTime = <>
  {arrow(44,130,287,130)}{arrow(45,132,45,22)}
  {label(28,29,"t")}{label(288,149,"α")}{path("M76 36 Q114 111 155 112 Q186 113 251 64","signal")}
  {line(155,112,155,130,"second",true)}{dot(155,112,4,"second")}{label(156,151,"60°")}
  {label(183,66,"t 最小","middle","second")}
  {path("M201 32 H216 L225 49 H210 Z","muted")}{path("M210 43 Q210 36 217 36 H238 Q248 36 243 45 L237 54","signal")}
  {line(217,36,231,60,"muted")}{line(235,31,249,55,"muted")}
</>;
const plateCurrent = <>
  {arrow(59,62,181,62,"signal")}{dot(81,62,4,"second")}{dot(112,62,4,"second")}{dot(143,62,4,"second")}
  {label(112,44,"每秒 n 个正离子")}{line(182,35,182,96,"structure")}
  {path("M183 83 H240 V109","structure")}{path("M240 109 a12 12 0 1 1 0 24 a12 12 0 1 1 0 -24")}{label(240,126,"A")}
  {line(240,134,240,145)}{line(229,145,251,145)}{line(233,150,247,150)}
  {label(179,117,"接收板")}{label(267,91,"电流 I","middle","second")}
</>;
const plateImpact = <>
  {line(72,115,260,115)}{label(238,139,"接收板 MN")}
  {arrow(91,51,189,113,"signal")}{line(91,51,189,51,"muted",true)}
  {arrow(189,51,189,111,"force")}{label(204,75,"v sin α","start","force")}
  {label(128,73,"v")}{label(160,108,"α")}{dot(190,114,4,"second")}
  {label(113,148,"F⊥ = n m v sin α","middle","force")}
</>;

function shell(x: number, cy: number, radius: number, ballAt: "top" | "bottom" | "falling") {
  const small = radius * .2;
  const offset = ballAt === "falling" ? -.24 : (ballAt === "top" ? -1 : 1);
  return <><circle cx={x} cy={cy} r={radius} fill="none" stroke="var(--plate-structure)" strokeWidth={2}/>
    {dot(x,cy+offset*(radius-small),small,"second")}</>;
}
const ascent = <>
  {line(38,26,225,26)}{line(38,141,225,141)}{label(241,30,"天花板","start")}
  {shell(89,118,22,"bottom")}{arrow(119,119,119,76,"signal")}{label(132,89,"v₀","start")}
  {line(50,96,121,96,"muted",true)}{dimension(48,28,48,96,"h")}
  {shell(186,48,22,"bottom")}{label(182,90,"初次碰顶")}
</>;
const innerFlight = <>
  {shell(87,81,45,"bottom")}{shell(233,81,45,"top")}
  {arrow(136,30,180,30,"signal")}
  {label(85,148,"碰顶反弹瞬间")}{label(233,148,"第一次碰上内壁")}
  {dimension(150,46,150,118,"D−d")}
</>;
const shellFirstContact = <>
  {shell(105,81,46,"top")}{label(102,147,"第①次碰前")}
  {line(113,43,175,44,"muted",true)}{label(182,48,"小球 u₁₀ = 0","start","second")}
  {arrow(173,70,173,115,"signal")}{label(184,94,"球壳 v₁₀ 向下","start","signal")}
</>;
const insideShell = <>
  {shell(103,80,48,"top")}{arrow(104,55,104,100,"second")}{label(119,88,"Δu","start","second")}
  {dimension(176,43,176,119,"D−d")}
  {label(245,63,"球壳参考系")}{label(241,100,"Δt₁ = (D−d)/Δu","middle","signal")}
  {label(113,149,"内顶 → 内底")}
</>;
const eighthHit = <>
  {shell(72,74,33,"top")}{shell(162,74,33,"bottom")}{shell(253,74,33,"top")}
  {arrow(112,74,126,74,"signal")}{arrow(200,74,215,74,"signal")}
  {label(72,128,"① 内顶")}{label(161,128,"② 内底")}{label(251,128,"③ 内顶")}
  {label(159,151,"每隔 0.10 s 交替碰壁")}
</>;
const groundHit = <>
  {line(36,139,283,139)}
  {shell(105,46,27,"top")}{shell(230,111,27,"falling")}
  {dot(105,46,3,"signal")}{dot(230,111,3,"signal")}{line(106,46,183,46,"muted",true)}
  {line(180,111,230,111,"muted",true)}{dimension(164,46,164,111,"Δh")}
  {arrow(104,80,104,116,"signal")}{label(62,98,"9 m/s")}
  {label(101,25,"⑪ 碰后")}{label(238,64,"壳首次触地")}{label(255,155,"地面")}
</>;

const ionChamber = <>
  {line(38,31,224,31)}{line(38,137,224,137)}{label(237,35,"z = +L","start")}{label(237,141,"z = −L","start")}
  {dot(90,76,4,"second")}{label(80,70,"O")}
  {path("M90 76 Q129 76 166 137","signal")}{dot(166,136,4,"signal")}
  {arrow(90,75,135,75,"signal")}{label(127,65,"vₓ")}
  {line(90,76,90,137,"muted",true)}{dimension(92,151,165,151,"x₀")}
  {arrow(51,68,51,111,"force")}{label(39,91,"E")}
</>;
const ionMomentum = <>
  {arrow(47,103,126,103,"signal")}{arrow(126,103,169,63,"second")}{arrow(169,63,169,127,"force")}
  {arrow(47,103,169,127,"structure")}{label(82,93,"Mvₓ","middle","signal")}
  {label(143,65,"Mvᵧ","end","second")}{label(177,96,"Mvz","start","force")}
  {label(93,132,"p")}{label(211,44,"向下抵达离子探测器")}
</>;
const electronAxial = <>
  {line(44,32,265,32)}{line(44,107,265,107,"muted",true)}
  {dot(129,107,5,"second")}{label(116,126,"O")}{arrow(129,100,129,39,"signal")}
  {dimension(210,33,210,107,"L")}{label(87,70,"a = eE/m")}{label(153,24,"电子探测器")}
</>;
const electronOrbit = <>
  {arrow(42,78,274,78,"muted")}{arrow(105,145,105,20,"muted")}{label(279,73,"x")}{label(93,22,"y")}
  {path("M105 78 A49 49 0 0 0 189.87 127","signal")}
  {line(105,78,189.87,127,"second",true)}{dot(147.44,102.5,3,"second")}{label(157,101,"r")}
  {arrow(105,78,84,115,"force")}{label(75,124,"u")}
  {dot(105,78,3,"signal")}{dot(189.87,127,5,"signal")}{label(115,70,"O")}{label(218,134,"落点")}
  {label(220,37,"xy 平面 · B ⊙")}
</>;

const spectroscopyPlates: Record<number, readonly DerivationPlate[]> = {
  12: [
    plate("激光经电离室照射分子", ionSource,
      cue(0,"λ","波长是相邻同相点间的一个完整周期。",98,54),
      cue(1,"ε","用 442 nm 对应的频率计算一个光子的能量。",196,91)),
    plate("正离子的磁偏转、电偏转与飞行计时", ionFlight,
      cue(0,"O","离子先走磁区圆弧，再由 O 进入无场区。",111,54),
      cue(2,"R","四分之一圆弧的半径由原图几何关系确定。",111,68),
      cue(3,"qvB","磁力指向圆心，连接圆弧半径、速率和比荷。",94,63),
      cue(6,"t₂","沿电场区外的两段直线飞行，法向跨度各为 d。",145,54),
      cue(7,"t₃","进入 PQ 后法向速度先减到零再反向，直到再次穿过 PQ。",208,69),
      cue(10,"t","计时包括加速场之后的全部弧线与直线段。",111,54),
      cue(12,"α = 60°","从 t–α 曲线最低点读取最短飞行时间对应的转角。",155,112,ionTime),
      cue(14,"kBR","再由磁区曲率联系 v 与 k。",111,68,ionFlight),
      cue(16,"U","回到加速区，电场做功 qU 等于离子增加的动能。",84,125)),
    plate("接收板的电流与法向受力", plateCurrent,
      cue(0,"I","电流计串在接地支路中，测收集正离子产生的电流。",240,121),
      cue(1,"n","n 是单位时间到达接收板的粒子数。",113,62),
      cue(4,"k","用每个离子的电荷 q = I/n 与已知比荷 k = q/m 求质量。",182,64),
      cue(6,"F⊥","另一种做法测平均法向力，读出法向动量的传递率。",190,114,plateImpact),
      cue(10,"v sin α","将入射速度分解，取垂直于板的分量计算法向动量。",189,83),
      cue(14,"I","电流法直接利用电荷计数；实际微小法向力更难测量。",240,121,plateCurrent)),
  ],
  13: [
    plate("壳碰顶后，球与壳内顶相遇", ascent,
      cue(0,"h","壳上端到顶板的初始间距就是共同上抛的位移。",48,63),
      cue(1,"v","碰顶前球和壳以相同速率向上。",185,48),
      cue(2,"D − d","碰顶时壳反向，球继续上升；两者需接近一个净直径。",150,81,innerFlight),
      cue(3,"d","由球心相对壳移动的净距离确定球直径。",232,45)),
    plate("第一次撞内顶，再穿过球壳", shellFirstContact,
      cue(0,"v₁₀，u₁₀","首碰前壳向下而球瞬时静止。",103,42),
      cue(1,"v₁₁，u₁₁","极短碰撞改变两者速度，球随即向内底运动。",104,65,insideShell),
      cue(4,"Δu","弹性正碰前后相对速率相等，碰后球相对壳向下。",104,88),
      cue(6,"D − d","球和壳有相同重力加速度，相对速率恒定。",176,82)),
    plate("从交替碰壁递推到球壳触地", eighthHit,
      cue(0,"①","第一次碰撞发生在内顶。",72,49),
      cue(2,"Δvₛ","每次碰撞给球壳一个速度突变，奇偶次方向相反。",162,99),
      cue(4,"Δt","相邻两次碰撞间，重力使向下的速度分量增加 1 m/s。",119,74),
      cue(5,"奇数次","第①、③等奇数次撞内顶，碰撞使壳的向下速度分量减少。",72,49),
      cue(6,"偶数次","第②、④等偶数次撞内底，碰撞使壳的向下速度分量增加。",162,99),
      cue(7,"③","第三次回到内顶，重力与上一次碰撞共同决定此时的壳速。",253,49),
      cue(8,"④","第四次到达内底。",162,99),
      cue(9,"⑤","第五次回到内顶，碰前壳速为向下 6 m/s。",72,49),
      cue(10,"⑥","第六次撞内底。",162,99),
      cue(11,"⑦","第七次撞内顶。",253,49),
      cue(12,"⑧","第八次碰内底，已知的壳速 6 m/s 指碰前。",162,99),
      cue(17,"vₛ","原表改用向上为正，要先统一符号再累计位移。",161,74),
      cue(21,"⑪","第十一次撞内顶后，壳向下 9 m/s。",105,46,groundHit),
      cue(22,"Δh","首次触地时壳心仍离地 D/2，最后一段只下降 0.35 m。",164,80)),
  ],
  14: [
    plate("从离子落点反推电子横向动量", ionChamber,
      cue(0,"−L","在 z 轴方向用离子从中心到下探测器的位移。",166,137),
      cue(2,"vz₀ = 0","由给定飞行时间知离子初速度无轴向分量。",90,76),
      cue(3,"x₀","取 xz 投影；x 方向匀速，从落点横向距离反推 vₓ。",130,151),
      cue(5,"pₑₓ","初始系统横向总动量为零，电子和离子的 x 动量相反。",111,75)),
    plate("离子抵达探测器的三个动量分量", ionMomentum,
      cue(0,"Mvᵧ","由 y 方向匀速运动确定第二个横向分量。",147,84),
      cue(2,"Mvz","离子的轴向速度在电场中向下增大。",169,97),
      cue(4,"p","三条箭头代表沿三个正交轴的分量，合动量取平方和的平方根。",104,115)),
    plate("电子的轴向计时与横向回旋", electronAxial,
      cue(0,"t′","电子受力向上，从中心沿 z 方向加速到上探测器。",129,65),
      cue(2,"uₓ，uᵧ","图示 x₀ > 0 的方向；电子初始横向动量与反冲离子相反。",94,96,electronOrbit),
      cue(4,"θ","初速度指向左下方，与负 y 轴成 30°。",84,114),
      cue(6,"r","洛伦兹力使电子在 xy 投影中绕圆心运动。",147.44,102.5),
      cue(8,"11T/2","经过五周半，落点在起点的直径对端。图中画出净半周。",189.87,127),
      cue(9,"(x, y)","直径在 x、y 轴上的投影决定探测板上的两个坐标。",189.87,127)),
  ],
};

const conductingRod = <>
  {line(49,45,267,45)}{line(49,119,267,119)}
  {path("M57 45 V63 L53 67 L61 72 L53 77 L61 82 L53 87 L61 92 L57 97 V119")}
  {arrow(38,100,61,76,"muted")}{label(41,79,"R")}{label(109,98,"B ⊗")}
  {line(168,42,168,122,"second")}{arrow(169,106,169,68,"second")}{label(178,102,"I","start","second")}
  {arrow(172,29,227,29,"signal")}{label(243,33,"v")}
  {arrow(164,64,116,64,"force")}{label(104,66,"F安","end","force")}
  {arrow(174,84,230,84,"signal")}{label(237,88,"F","start","signal")}
  {dimension(265,47,265,117,"L")}{label(161,150,"俯视 · 磁场垂直纸面向里")}
</>;
function forceGraph(resistance: number, roots: readonly number[]) {
  const x = (v: number) => 43 + 103*v;
  const y = (f: number) => 131 - 11.7*f;
  const join = Math.SQRT2;
  const last = Math.min(2.26, 8.9*resistance/4);
  return <>
    {arrow(x(0),y(0),292,y(0),"muted")}{arrow(x(0),y(0),x(0),18,"muted")}
    {label(32,23,"F/N","end")}{label(293,154,"v/(m/s)","end")}
    {label(37,146,"0")}{line(x(0),y(7),x(join),y(7),"muted",true)}{label(36,y(7)+4,"7","end")}
    {path(`M${x(0)} ${y(1)} Q${x(join/2)} ${y(1)} ${x(join)} ${y(7)} H${x(2.26)}`,"signal")}
    {line(x(0),y(0),x(last),y(4*last/resistance),"force")}
    {line(x(join),y(7),x(join),y(0),"muted",true)}{label(x(join),147,"√2")}
    {path("M72 66 H114 M72 82 H114 M74 66 V82","muted")}{line(98,65,98,83,"second")}{arrow(101,73,110,73,"signal")}
    {label(73,43,"F 外","start","signal")}{label(x(last)-8,23,"F 安","end","force")}
    {roots.map(v => <g key={v}>{dot(x(v),y(4*v/resistance),3.4,"second")}</g>)}
  </>;
}
const normalRailGraph = forceGraph(1,[1/3,1,7/4]);
const tangentResistance = 2*Math.sqrt(3)/3;
const cornerResistance = 4*Math.SQRT2/7;
const tangentGraph = forceGraph(tangentResistance,[1/Math.sqrt(3),7*Math.sqrt(3)/6]);
const cornerGraph = forceGraph(cornerResistance,[Math.SQRT2/6,Math.SQRT2]);

export const plates09to15: Record<number, readonly DerivationPlate[]> = {
  ...mechanicsPlates,
  ...spectroscopyPlates,
  15: [
    plate("导体棒切割磁感线，感应电流产生安培力", conductingRod,
      cue(0,"BLv","棒向右切割垂直轨道平面的磁场，有效长度就是两轨间距 L。",265,81),
      cue(1,"I","棒内感应电流向上，经过左侧电阻构成闭合回路。",169,85),
      cue(2,"F 安","安培力向左。此刻 I = 1 A，安培力大小为 BIL = 2 N。",136,64)),
    plate("比较外力曲线与安培力直线", conductingRod,
      cue(0,"F 安","由棒长、磁场和回路电阻得到 F 安 = B²L²v/R。",140,64),
      cue(1,"v₀","初速度为 5/6 m/s，对应动能 25/36 J，在外力的上升段。",201,29),
      cue(2,"F 外","低速段外力随速度按抛物线增长，达到 7 N 后保持恒定。",115,102,normalRailGraph),
      cue(5,"1/3，1","低速段两个交点分别是 1/3 和 1 m/s。",146,84),
      cue(6,"v₀ = 5/6","初始位置处安培力的线在上方，棒先减速。",129,92),
      cue(9,"W","末速度趋向 1/3 m/s，对整段运动用合力功等于动能变化。",77,115),
      cue(11,"F 外 = F 安","初速度正好取交点数值，合力为零。",146,84),
      cue(13,"1/3","在 1/3 的左侧外力较大，在其右邻安培力较大，都趋向这一交点。",77,115),
      cue(16,"√2","越过 1 m/s 的交点后向右加速，经过 √2 m/s 进入恒力段。",189,49),
      cue(19,"7/4","外力平台与安培力直线在 7/4 m/s 相交。",223,49),
      cue(23,"W","比较初速度与所属区间的末速度，再取动能之差。",223,49)),
    plate("改变电阻，寻找恰有两个匀速解的图形", normalRailGraph,
      cue(0,"F 外 = F 安","每个交点代表一个能保持匀速的初速度，改变电阻会改变直线斜率。",146,84),
      cue(2,"4/R","电阻越小，安培力随 v 增长越快，直线越陡。",185,66),
      cue(4,"Δ = 0","第一种可能是直线恰与抛物线相切，同时仍与恒力段相交。",102,108,tangentGraph),
      cue(6,"R = 2√3/3 Ω","低速切点对应 v = √3/3 m/s。",102,108),
      cue(8,"v = √2","第二种可能是直线通过外力曲线的接合点，接合点只计一次。",189,49,cornerGraph),
      cue(10,"R = 4√2/7 Ω","此时另一个交点仍在抛物线上，v = √2/6 m/s。",67,117),
      cue(11,"F = 7 N","恒力段上求交，还要检验该解是否在 v ≥ √2 的范围内。",248,49),
      cue(14,"√2","把折点对应的电阻代入恒力段方程，两段解在 √2 m/s 处重合。",189,49),
      cue(16,"7√3/6","对照相切的情形，直线与平台相交给出另一速度 7√3/6 m/s。",251,49,tangentGraph)),
  ],
};
