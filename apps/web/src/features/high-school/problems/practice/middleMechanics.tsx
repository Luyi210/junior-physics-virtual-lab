import type { Activity } from "./activity";
import { activity, arrow, box, dot, knowledge, label, line, num, opt, path, trace } from "./middleDrawing";

const belt = [
  activity("A 从原点右移 1 m，逐步涂出 F–x 图的面积。外力做了多少功？",[
    opt("−20 J","−20 N 是最后一刻的力。从原点拖到终点，涂色部分只占外接矩形的一半。"),
    opt("−10 J","从 0 到 −20 N 的力随位移线性变化，平均力是 −10 N。",true),
    opt("+10 J","力在横轴下方，位移向右。先用力与位移的方向判断功的符号。")
  ],"右移距离",["原点","0.50 m","1.00 m"],
  knowledge("变力的功","W = ∫ Fₓ dx","横轴须为位移；纵轴取沿该轴的有符号力。","F = −20x，每一小段位移对应一条有符号的窄条，累加得到三角形面积。"),
  (t,c)=>{
    const x=49+218*t, y=46+84*t;
    return {drawing:<>{arrow(43,46,285,46,"muted")}{line(49,29,49,139,"muted")}{label(40,26,"F/N")}
      {line(49,46,267,130,"signal")}{path(`M49 46 H${x} V${y} Z`,"signal")}
      <path d={`M49 46 H${x} V${y} Z`} fill="var(--plate-signal)" opacity=".23"/>
      {c===0&&path(`M49 46 H${x} V${y} H49 Z`,"force",true)}{dot(x,y)}
      {label(282,36,"x/m")}{label(38,133,"−20","end")}{label(267,151,"1.00")}</>,
      reading:`x = ${num(t)} m，F = ${num(-20*t)} N，累计功 ${num(-10*t*t)} J`,
      why:t<1?"随位移加宽的阴影记录从起点到游标的功。":"W = ½ × 1 m × (−20 N) = −10 J。虚拟终点读数与原题第一问一致。"};
  }),
  activity("移动 A 越过两次共速位置。三段滑动摩擦对 A 做功的符号依次是什么？",[
    opt("正、负、正","0–1 m、4–6 m 带面比 A 快；中间一段 A 更快。",true),
    opt("全为负","用带面作参照。A 虽始终向右，前后两段却在相对带面向左滑。"),
    opt("正、正、负","比较 v–x 图与带速水平线。超过带速的恰是 1–4 m 这一段。")
  ],"沿传送带移动 A",["x = 0","x = 3 m","x = 6 m"],
  knowledge("相对滑动与系统动能","f = μmₐg；ΣW外 = ΔK系统","轻绳张紧使三个物体速率相同。摩擦方向由 A 对带面的相对速度确定。","全程摩擦净功为零，可以先算 C 的质量。再截取两个共速点之间的过程确定 μ。"),
  t=>{
    const x=6*t, px=43+x*36, right=x<1||x>=4;
    const signedDistance=Math.min(x,1)-Math.max(0,Math.min(3,x-1))+Math.max(0,x-4);
    return {drawing:<>{line(25,94,285,94)}{box(px-12,69,24,24)}{label(px,85,"A")}
      {arrow(44,126,99,126,"signal")}{label(112,130,"带面向右","start")}
      {arrow(px,60,px+(right?36:-36),60,"force")}{label(px,47,"f","middle","force")}
      {[0,1,4,6].map(v=><g key={v}>{line(43+36*v,93,43+36*v,99)}{label(43+36*v,113,String(v))}</g>)}
      {label(285,113,"m")}</>,reading:`x = ${num(x)} m，累计摩擦功 = f × (${num(signedDistance)} m)`,
      why:t===1?"全程 f(1−3+2)=0，重力功抵消外力 −360 J，得 mC=3 kg。1–4 m 两端动能相等，−3f+180−150=0，得 f=10 N、μ=0.5。":"观察带面与 A 的速度次序，共速点两侧的摩擦箭头会换向。箭头标示各开区间方向。"};
  }),
  activity("剪断 B、C 间的绳后向左回放。A、B 间绳何时松弛，接下来如何找最左端？",[
    opt("剪断即松，始终只算 A","剪断的是 B 与 C。起初 B 仍被 A 与 B 之间的绳牵引。"),
    opt("到 x=0 才松，再令速度为零","外力在原点为零，不等于张力为零。观察张力读数消失的位置。"),
    opt("从 T=0 处分段，只给 A 算余下的功","T 降为零时 A 还有动能，之后应单独追踪 A。",true)
  ],"向左追踪 A 的位置",["6 m 剪绳","刚松绳","首次到最左端"],
  knowledge("单边绳约束","张紧时 T≥0；刚松时 T=0","绳只能拉。A 向左、B 向上时，绳若将要求负张力，两者就各自运动。","从 6 m 到 −0.5 m 先用 A+B 的动能定理，再用 A 的独立功–能关系求停止坐标。"),
  t=>{
    const end=.5-.7*Math.sqrt(10);
    const x=t<=.5?6-13*t:-.5+(end+.5)*(2*t-1);
    const taut=t<.5, px=80+(x+2)*12;
    const omega=Math.sqrt(10), amplitude=Math.sqrt(4.9);
    const dt=taut?0:(Math.acos(1/amplitude)-Math.acos(Math.min(1,(.5-x)/amplitude)))/omega;
    const bRise=taut?6-x:6.5+Math.sqrt(39)*dt-5*dt*dt, by=143-12*bRise;
    const slack=Math.max(0,bRise-(6-x));
    const ka=taut?.4*(40*(x-6)-10*(x*x-36)):39+10*(x+.5)-10*(x*x-.25);
    return {drawing:<>{line(21,46,259,46)}{dot(260,38,5)}{box(px-10,24,20,20)}
      {path(`M${px+10} 33 Q${(270+px)/2} ${33+32*Math.sqrt(slack)} 260 33 Q265 33 265 38 V${by}`,taut?"structure":"muted")}
      {box(257,by,16,15)}{label(284,by+10,"B")}{label(px,20,"A")}
      {line(104,45,104,53,"muted")}{label(104,71,"x=0")}{label(116,120,taut?"绳拉直 · B 随 A 上升":"T = 0 · B 继续上升","middle","force")}</>,
      reading:`x = ${num(x)} m，T = ${num(Math.max(0,6+12*x))} N，A 的动能 ${num(Math.max(0,ka))} J`,
      why:t<.5?"张紧时 a=(40−20x)/5，T=3(g−a)。A 返回时，张力逐渐降到零。":t<1?"x=−0.5 m 时 A 有 39 J 动能。继续向左，摩擦和外力对 A 做负功。":"动能归零给出 (x−½)² = 4.9。取小于 −0.5 m 的根，x = ½ − 7√10/10 m。"};
  })
];

function sliderBlock(x:number,y:number,id:string) {
  return <>{box(x-7,y-10,14,10)}{label(x,y-15,id)}</>;
}
function collideProbe(t:number,choice:number|null) {
  // In units h=g=1, the horizontal speed scale is sqrt(2gh).
  const k=choice===0?.9:choice===2?24:2;
  const u=(1-k)*Math.SQRT2/(1+k), v=2*Math.SQRT2/(1+k);
  const leftFirst=Math.abs(u)>v;
  const lead=leftFirst?-u:v, other=leftFirst?v:u;
  const meet=(2+4*lead**2)/(leftFirst?lead-other:lead+other);
  const otherArrival=other===0?Infinity:1/Math.abs(other);
  const duration=Math.min(meet,otherArrival);
  function point(speed:number) {
    const dt=duration*t, entry=1/Math.abs(speed);
    if(dt<=entry) return [160+46*speed*dt,110];
    const side=Math.sign(speed), elapsed=dt-entry, abs=Math.abs(speed);
    if(elapsed<4*abs){
      const s=abs*elapsed-.25*elapsed**2;
      return [160+side*46*(1+s*Math.cos(Math.PI/6)),110-46*s/2];
    }
    return [160+side*46*(1-abs*(elapsed-4*abs)),110];
  }
  const a=point(u),b=point(v);
  return {drawing:<>{path("M32 63 L114 110 H206 L288 63")}
    {sliderBlock(a[0],a[1],"甲")}{dot(b[0],b[1]-3,5,"second")}{label(b[0],b[1]+17,"乙","middle","second")}
    {label(108,145,"A")}{label(213,145,"B")}</>,reading:`核验质量比 k=${k}，碰后经过 ${num(t*duration)} √(h/g)`,
    why:t<1?"水平段匀速，斜面段加速度大小 g/2。观察谁先返回、谁先触及另一个坡脚。":`${meet<otherArrival?"本例先在水平段追及":"本例另一物块已先到坡脚，不合条件"}。由两事件的先后，0<k≤1 要求 k³+3k²+35k−31>0；1<k<3 要求 3k³+k²+25k−37<0；k>3 要求 k³−21k²+19k−23>0，k=3 不合。 `};
}
const slopes = [
  activity("释放高度相同，沿 30° 光滑斜面下滑。到 A 点的速率由哪个长度决定？",[
    opt("沿面路程 2h","重力与沿面位移不平行。看小球高度下降了多少。"),
    opt("竖直落差 h","重力做功只取决于竖直高度差。",true),
    opt("水平间距 h","水平段重力不做功；将滑块拖到 A，读取清空的势能。")
  ],"下滑过程",["释放","下滑半程时间","抵达 A"],
  knowledge("重力势能转化","½mv² = mgΔh","支持力垂直光滑轨道；物块从静止释放。","斜面长 2h，沿面重力只有 mg/2，相乘仍为 mgh。"),
  t=>{
    const s=t*t,x=44+175*s,y=25+101*s;
    return {drawing:<>{path("M44 25 L219 126 H292")}{line(44,25,44,126,"muted",true)}
      {label(32,82,"h")}{dot(x,y-5,6)}{arrow(x,y-5,x+(t===1?36:31)*t,y-5+(t===1?0:18*t),"signal")}
      {label(221,147,"A")}</>,reading:`已下降 ${num(s)}h，速率 ${num(t)}√(2gh)`,
      why:t<1?"下滑越久，高度损失越大，重力势能连续转化为动能。":"从释放到 A，mgh=½mv₀²，v₀=√(2gh)。"};
  }),
  activity("改变乙的质量比 k，碰撞后乙得到多大的冲量？",[
    opt("2kmv₀/(1+k)","乙开始静止，碰后动量就是所获冲量。",true),
    opt("2mv₀/(1+k)","这个速度表达式要乘乙的质量 km；只乘 m 用错了研究对象。"),
    opt("两物块内力抵消，所以为零","系统内力总冲量抵消，乙单独受到的冲量仍可非零。")
  ],"调整质量比 k",["k = ½","k = 1","k = 3"],
  knowledge("弹性正碰的冲量","I乙=kmv₂；v₂=2v₀/(1+k)","碰撞时间短且轨道光滑，取水平动量守恒；弹性碰撞还满足相对分离速率等于接近速率。","先解出乙速度，再由它从静止开始确定所获冲量，而非对整体列动量增量。"),
  t=>{
    const k=t<=.5?.5+t:1+4*(t-.5),a=(1-k)/(1+k),b=2/(1+k);
    return {drawing:<>{line(28,94,289,94)}{sliderBlock(104,93,"甲 m")}{sliderBlock(182,93,"乙 km")}
      {arrow(104,56,104+52*a,56,"signal")}{arrow(182,56,182+52*b,56,"second")}
      {label(160,133,"碰后速度箭头 · 向右为正")}</>,reading:`k = ${num(k)}，v甲/v₀ = ${num(a)}，I乙/(mv₀) = ${num(k*b)}`,
      why:t<1?"改变乙的质量会同时改变碰后速度。把乙的质量乘以它的速度增量，再比较各个 k。":"取向右为正，两守恒式给 v乙 = 2v₀/(1+k)，所以 I乙 = 2km√(2gh)/(1+k)。"};
  }),
  activity("判断只有一块上过斜坡的第二次碰撞，应检查哪个事件先发生？选择后回放对应的 k。",[
    opt("先上斜坡就一定满足（试 k=0.9）","这个样本能追及，但仅看谁先上坡不足以判断所有质量比。用另外两组反查。"),
    opt("回程追及须早于另一块到坡脚（试 k=2）","该样本虽有一块先上坡，另一块却先到坡脚。两事件必须比较。",true),
    opt("一定是乙先上右坡（试 k=24）","k>3 时甲反弹后的速率大于乙，甲先上左坡。")
  ],"碰后追踪至首次关键事件",["碰后分开","比较位置","追及或另一块到坡脚"],
  knowledge("分段追及的边界","单个物块上坡往返耗时 4|v|/g","两坡角相同且光滑，碰后先按两速度的方向和大小区分 0<k≤1、1<k<3、k>3。","找到先上坡的物块，计入其往返时间；若第二次接触之前另一块也已到坡脚，剔除该质量比。"),collideProbe)
];

const angle=Math.acos(2/3), leaveV=Math.sqrt(2/3), vx=leaveV*Math.cos(angle), down=leaveV*Math.sin(angle);
const fallTime=Math.sqrt(down**2+2*Math.cos(angle))-down;
function rodFlight(u:number):[number,number] {
  if(u<=.5){const a=angle*2*u;return [Math.sin(a),Math.cos(a)];}
  const time=fallTime*(2*u-1);
  return [Math.sin(angle)+vx*time,Math.max(0,Math.cos(angle)-down*time-time*time/2)];
}
function falling(t:number,velocity:boolean){
  const [,y]=rodFlight(t), project=(u:number):[number,number]=>{const [px,py]=rodFlight(u);return [62+97*px,131-97*py];};
  const [px,py]=project(t), a=angle*Math.min(1,2*t);
  const speed=Math.sqrt(2*(1-y)),hVel=t<=.5?speed*Math.cos(a):vx;
  const vDown=t<=.5?speed*Math.sin(a):down+(2*t-1)*fallTime;
  return {drawing:<>{line(25,131,292,131)}{line(62,131,62+97*Math.sin(a),131-97*Math.cos(a))}
    {trace(project,1,"muted",true)}{trace(project,t)}{dot(px,py,5,"second")}
    {velocity&&<>{arrow(px,py,px+22*hVel,py,"signal")}{arrow(px+22*hVel,py,px+22*hVel,py+22*vDown,"force")}</>}
    {label(47,153,"支点")}{label(240,45,t<.5?"沿杆端圆弧":"脱杆后抛物线")}</>,
    reading:velocity?`以 √(gL) 为单位，vₓ = ${num(hVel)}，向下分量 = ${num(vDown)}`:`高度 = ${num(y)}L，动能 = ${num(1-y)}mgL`,
    why:t<1?(velocity?"把速度沿水平、竖直方向分解。查看脱杆后的两根分量箭头，哪个分量还在改变？":"把球从初始位置移到脱杆点，再移至地面。每下降相同高度，重力都做同样多的功。"):velocity?"脱杆时 cosβ=2/3，v₁²=2gL/3。此后水平速度不变，竖直速度继续增加，触地时 |vᵧ|/vₓ = √23/2。":
      "杆的约束力与瞬时速度垂直，脱杆前后都可连用机械能守恒。落地时 mgL = ½mv²，v = √(2gL)。"};
}
const rod = [
  activity("拖动球经过脱杆点直到触地，在哪一段能用机械能守恒？",[
    opt("仅脱杆后的抛物段","检查杆端圆弧的切线与杆力方向：两者垂直。"),
    opt("两段都可，全程共下降 L","约束力不做功，重力在两段做功之和为 mgL。",true),
    opt("在脱杆点额外增加动能","弹力变到零时没有冲量跳变；脱杆前后速度连续。")
  ],"沿实际路径移动",["杆竖直","刚脱杆","触地"],
  knowledge("理想约束与能量","½mv² + mgy = 常量","在固定轴无摩擦、忽略空气阻力的模型中，杆对球的径向力不做功。","速度大小可用全程高度差求得，不必先知道脱杆点。"),t=>falling(t,false)),
  activity("观察脱杆前后的速度分量。求触地角 α 时，哪一项在脱杆后保持不变？",[
    opt("竖直分速度","脱杆后重力仍沿竖直方向，竖直分速度随时间变化。"),
    opt("速度方向","画面中的抛物轨迹逐渐变陡，速度始终沿切线。"),
    opt("水平分速度","水平方向无外力，vₓ = v₁cosβ 保持不变。",true)
  ],"追踪切向速度",["释放","零杆力","触地速度"],
  knowledge("脱杆条件与抛体分解","mg cosβ = mv₁²/L；vᵧ² = vᵧ₁² + 2gL cosβ","前式只在杆力恰为零时成立；后式适用于脱杆至触地。","先用脱杆临界条件求 β，再把沿切线的初速度分成水平和竖直分量。"),t=>falling(t,true)),
  activity("调节质量比找释放能量的最低点，再看两部分同时落地时，哪个速度分量决定落点间距？",[
    opt("k=1，横向分离速率决定间距","等质量时所需能量最低。两者有相同的竖直速度和飞行时间，横向分离速率为 2v tanθ。",true),
    opt("质量差越大越省能，间距看竖直速度差","横向动量必须相消。很轻的一部分需要很大速率；同时落地还要求两者的竖直分速度相同。"),
    opt("能量与 k 无关，落点重合","动能 p²/(2m) 随质量变化。第二段动画中，两球同高但横向速度方向相反。")
  ],"先调质量比，再追踪落点（θ=30°）",["k = ¼","k = 1 · 能量最小","两球同时落地"],
  knowledge("矢量动量守恒与能量极值","E/(mgL)=(1+k)²/(4k cos²θ)−1","分裂时间极短，外力冲量可忽略。两碎片动量与原速度夹角相等，垂直于原速度的分量相抵。","k=1 时 E 最小；同时落地要求竖直分速度相同。横向分离速率乘相同的飞行时间就是落点间距。"),
  t=>{
    const k=4**(Math.min(1,2*t)-1),e=(1+k)**2/(3*k)-1;
    if(t<.5) {
      const speed=(ratio:number)=>42*(1+ratio)/(2*ratio);
      return {drawing:<>{line(35,84,245,84,"muted",true)}
        {arrow(63,84,63+speed(k),84-speed(k)/Math.sqrt(3),"signal")}
        {arrow(63,84,63+speed(1/k),84+speed(1/k)/Math.sqrt(3),"second")}
        {label(183,41,"速度 · 质量 km₀","start","signal")}{label(183,126,"速度 · 质量 m₀","start","second")}
        {dot(63,84)}{label(91,150,"虚线为共同反弹方向")}</>,reading:`k = ${num(k)}，E/(mgL) = ${num(e,3)}（θ = 30°）`,
        why:"两部分动量大小相等。(1+k)²/k=k+2+1/k≥4，k=1 时释放能量最小，E最小=mgL tan²θ。"};
    }
    const u=2*t-1, y=124-67*4*u*(1-u),distance=8*Math.sqrt(69)/9/Math.sqrt(3);
    const position=(s:number,side:number):[number,number]=>[155+side*85*s,124-67*4*s*(1-s)];
    return {drawing:<>{line(24,130,291,130)}
      {trace(s=>position(s,-1),u,"signal")}{trace(s=>position(s,1),u,"second")}
      {dot(155-85*u,y,5,"signal")}{dot(155+85*u,y,5,"second")}
      {line(155-85*u,140,155+85*u,140,"force")}{label(155,158,"沿反弹方向的水平投影观察")}
      {label(155,28,"等质量 · 竖直分速度相同")}</>,
      reading:`k=1，t/T = ${num(u)}，横向间距 = ${num(distance*u)}L（θ = 30°）`,
      why:"两球横向速度分别为 ±v tanθ，飞行时间 T=2v sinα/g。故 d=2v tanθ·T=(8√69/9)L tanθ，量纲为长度。"};
  })
];
export const mechanical:Record<number,Activity[]>={9:belt,10:slopes,11:rod};
