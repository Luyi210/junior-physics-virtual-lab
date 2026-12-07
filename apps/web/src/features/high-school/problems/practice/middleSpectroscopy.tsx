import type { Activity } from "./activity";
import { activity, arrow, axes, box, dot, knowledge, label, line, num, opt, path, trace } from "./middleDrawing";

const spectrometer = [
  activity("把波长从 884 nm 调到题给的 442 nm，观察相同空间内的波峰数。单个光子的能量怎样变？",[
    opt("减半","相同距离内的波峰增多了。用 ν=c/λ 判断频率的变化方向。"),
    opt("加倍","波长减半，频率加倍，所以每个光子的能量 hν 加倍。",true),
    opt("不变，只改变光子总数","本问固定看单个光子。改变波长就改变了每个光子的频率。")
  ],"激光波长",["884 nm","663 nm","442 nm"],
  knowledge("单个光子的能量","ε = hν = hc/λ","λ 为真空波长，代入 SI 单位前将 nm 换成 m。","单个光子能量由波长决定。光束总能量还取决于光子数。"),
  t=>{
    const wavelength=884-442*t, scale=125*wavelength/884;
    return {drawing:<>{line(21,81,298,81,"muted")}
      {trace(u=>[22+276*u,81-30*Math.sin(2*Math.PI*276*u/scale)],1,"signal",false,120)}
      {line(22,126,22+scale,126,"second")}{line(22,120,22,132,"second")}{line(22+scale,120,22+scale,132,"second")}
      {label(22+scale/2,148,"λ","middle","second")}{label(165,32,"相同的观察范围")}</>,
      reading:`λ = ${num(wavelength,0)} nm，ε = ${num(6.63*3*100/wavelength)} × 10⁻¹⁹ J`,
      why:t<1?"相同长度内，连续两个波峰越近，频率就越高。拖到题给的波长，检查每个光子的能量。":"将题给 442 nm 写成 4.42×10⁻⁷ m，代入 hc/λ，得到每个光子 4.5×10⁻¹⁹ J。"};
  }),
  activity("转动接收器，找总飞行时间最低的角度。此处哪两段时间相等？",[
    opt("磁场时间与电场时间","磁场中的四分之一周用时 π/(2kB)，转动接收器并不会改变它。"),
    opt("往、返两段无场时间","两段无场时间始终相等，这无法选出唯一最小值。还要看电场中的时间。"),
    opt("无场往返的总时间与偏转电场时间","两者随 sinα 一减一增，乘积恒定。相等时它们的和最小。",true)
  ],"转动接收器",["30°","60° · 最小值","90°"],
  knowledge("两段飞行时间的最小值","t₂ = 2d/(v sinα)，t₃ = 2v sinα/(kE)","PQ 与接收器平行且间距 d 不变；有场段法向速度先减至零再返回边界。","图中 60° 为时间最小点。令 t₂=t₃，联合 v=kBR，解出 k，再由 v²=2kU 求 U。"),
  t=>{
    const k=6e6, v=k*.4*.05*Math.sqrt(3), angle=30+60*t, s=Math.sin(angle*Math.PI/180);
    const free=.6/(v*s)*1e6,field=2*v*s/(k*18000)*1e6;
    const baseline=126,scale=14, end=(u:number)=>{const sn=Math.sin((30+60*u)*Math.PI/180);return .6/(v*sn)*1e6+2*v*sn/(k*18000)*1e6;};
    return {drawing:<>{line(18,baseline,137,baseline,"muted")}
      {box(28,baseline-free*scale,28,free*scale,"signal")}{box(86,baseline-field*scale,28,field*scale,"second")}
      {label(42,147,"无场 t₂")}{label(102,147,"电场 t₃")}{label(77,27,"时间 / μs")}
      {axes(158,126,300,38,"α","t₂+t₃")}
      {trace(u=>[165+127*u,116-48*(end(u)-6.5)],1,"force")}
      {dot(165+127*t,116-48*(end(t)-6.5),4,"force")}{label(225,147,"60°")}</>,
      reading:`α = ${num(angle,0)}°，无场合计 ${num(free)} μs，电场 ${num(field)} μs`,
      why:t<.5?"转大角度，无场穿越距离变短，但入电场的法向速度变大。检查两段时间之和的最低点。":t<1?"过了 60°，电场用时增加抵消了无场用时的缩短。两者在 60° 恰好相等。":"在 60° 两段各约 3.33 μs，得 v²=4kEd/3。磁偏转半径 R=0.05√3 m，联立 v=kBR 得 k=6×10⁶ C/kg、U=3600 V。图中用求得的 k 回验。"};
  }),
  activity("每秒到达的粒子数 n 已知。数一遍电荷进入接地接收板的过程，哪项额外测量可直接反推质量？",[
    opt("接收板的平均电流 I","一个计数贡献电荷 q，I=nq。结合 k=q/m 即可求 m。",true),
    opt("再测一次激光波长","激光用于电离，波长可以给出光子能量，但不能给出已收集离子的 q。"),
    opt("只重复计数 n","计数给出粒子数率，接收的总电荷还随单个离子电荷量变化。")
  ],"累计采集时间（示例每秒 5 个）",["开始采集","半秒","一秒"],
  knowledge("微观粒子流与电流","I = ΔQ/Δt = nq，m = I/(nk)","束流稳定、离子同种且完全收集，用足够长时间内的平均电流。","也可测板受力的法向分量 F⊥，得 m=F⊥/[n sinα √(2Uk)]；这是另一种可行测量。"),
  t=>{
    const count=Math.floor(5*t+1e-9);
    return {drawing:<>{box(250,42,9,71)}{path("M255 113 V136 M239 136 H272 M244 141 H267 M249 146 H262","muted")}
      {label(251,29,"接收板")}{arrow(28,79,233,79,"muted")}
      {[0,1,2,3,4].map(i=>{const x=250+(t-(i+1)/5)*210;return x>=25&&t<(i+1)/5?<g key={i}>{dot(x,78,6,"second")}{label(x,65,"+")}</g>:null;})}
      {label(31,118,`进入接收板的电荷  ${count}q`,"start","signal")}</>,
      reading:`采集 ${num(t)} s，已接收 ${count} 个粒子，累计电荷 ${count}q`,why:t<1?"一个正离子到板上，累计收集电荷就增加一个 q。把整秒的到达次数与电流定义联系起来。":"每秒 n 个粒子使接地导线通过电荷 nq。测得平均电流 I 后，q=I/n，故 m=I/(nk)。"};
  })
];

function enclosedBall(u:number) {
  const top=37,span=79, r=span/10;
  const y=top+r+(span-2*r)*(1-u);
  return <><circle cx="136" cy={top+span/2} r={span/2} fill="none" stroke="var(--plate-structure)" strokeWidth="1.8"/>{dot(136,y,r,"second")}
    {line(186,top,186,top+span,"muted")}{label(194,80,"D=0.25 m","start")}
    {label(134,148,"随球壳一起观察")}</>;
}
const shellAfter=(j:number)=>j%2===0?j+1:j-2;
function shellState(time:number) {
  const count=Math.min(11,Math.floor(time*10+1e-8));
  let height=6;
  for(let j=0;j<count;j++)height-=.1*shellAfter(j)+.05;
  const delta=Math.max(0,time-count/10), v=shellAfter(count);
  return {count,height:Math.max(0,height-v*delta-5*delta*delta),down:v+10*delta};
}
const shell = [
  activity("跟着球壳看小球从底端移到顶端。0.1 s 内小球中心走过了多远？",[
    opt("D，即 0.25 m","中心从离下端一个半径处到离上端一个半径处，两端各留出一个半径。"),
    opt("D−d，即 0.20 m","壳以 1 m/s 向下、球以 1 m/s 向上起步，两者相对速率始终为 2 m/s。",true),
    opt("½gΔt²，即 0.05 m","球与壳的加速度都是 g，相减后相对加速度为零。")
  ],"壳撞顶后的时间",["碰天花板","中心过中点","球首次碰壳"],
  knowledge("同加速度物体的相对运动","Δy相对 = (v球−v壳)Δt","竖直向上抛出后，两者撞天花板前共同上升。壳与天花板弹性碰撞，球在该瞬间不改变速度。","到顶速率由 11²−2×10×6=1 求出。两个反向的 1 m/s 给相对速率 2 m/s。"),
  t=>({drawing:<>{enclosedBall(t)}{arrow(75,110,75,110-60*t,"signal")}</>,reading:`碰顶后 ${num(.1*t)} s，相对位移 ${num(.20*t)} m`,
    why:t<1?"比较球心的起点、终点与壳的上下端。球心移动距离比壳直径少了多少？":"相对位移 2×0.1=0.20 m 正是 D−d。因此球直径 d=0.25−0.20=0.05 m。"})),
  activity("从第一次内碰开始，向后拖到下一次内碰。弹性碰撞究竟保留了什么？",[
    opt("壳在地面参考系的速度","壳受到小球的撞击，地面系速度发生跳变。观察球与壳的相对运动。"),
    opt("相对速度的方向","球从壳的顶端折返向底端，相对速度方向已经反转。"),
    opt("相对速率 2 m/s","一维弹性碰撞反转相对速度；两次碰撞间相对加速度又为零。",true)
  ],"首次内碰后的时间",["第一次碰壳","向底端移动","第二次碰壳"],
  knowledge("弹性碰撞的恢复系数","e = 分离速率/接近速率 = 1","适用于一维完全弹性碰撞；只比较两者沿碰撞方向的相对速度。","两次碰撞间需走过 0.20 m，恢复系数确定离开时相对速率仍是 2 m/s。"),
  t=>({drawing:<>{enclosedBall(1-t)}{arrow(75,47,75,47+60*t,"force")}</>,reading:`距第一次内碰 ${num(.1*t)} s，球心相对向下 ${num(.2*t)} m`,
    why:t<1?"在壳的参考系中观察小球。内碰使相对速度反向，之后球与壳的重力加速度相同。":"两者碰后速度差大小仍为 2 m/s，反向穿过 D−d 后再次相碰，间隔 0.20/2=0.10 s。"})),
  activity("把时间移到第八次内碰，再追到落地。应从哪一刻单独用球壳的匀加速公式求触地速度？",[
    opt("第十一次内碰之后","此后壳底仅余 0.35 m，再过约 0.038 s 即触地，早于下一次内碰。",true),
    opt("第八次内碰之前","第八次的 6 m/s 是碰前速度。之后还有内碰，壳速仍会跳变。"),
    opt("壳撞天花板瞬间","球壳在内碰瞬间受冲量，不能用一段连续自由落体描述整个下落。")
  ],"从碰顶追踪到着地",["天花板反弹","第八次内碰","首次碰地"],
  knowledge("有瞬时碰撞的分段运动","Δv壳的大小=4m/(M+m)；Δy = v后Δt+gΔt²/2","取向下为正。每隔 0.10 s 发生一次内碰，相邻碰撞给壳的冲量方向交替。","第八次碰前有 9−Δv壳=6，故 Δv壳=3 m/s，M:m=1:3。随后逐段累计壳底的位移。"),
  t=>{
    const end=1.1+(Math.sqrt(88)-9)/10, time=t<=.5?1.6*t:.8+(end-.8)*(2*t-1);
    const state=shellState(time), x=(tm:number)=>33+250*tm/end, y=(v:number)=>121-6*v;
    return {drawing:<>{axes(27,121,300,23,"t","向下速度")}{label(20,124,"0")}
      {Array.from({length:12},(_,i)=>{const s=i/10;if(time<s-1e-9)return null;const e=Math.min(s+.1,time);
        return <g key={i}>{i>0&&line(x(s),y(shellAfter(i-1)+1),x(s),y(shellAfter(i)),"force")}{line(x(s),y(shellAfter(i)),x(e),y(shellAfter(i)+10*(e-s)),"signal")}</g>;})}
      {dot(x(time),y(state.down),4,"second")}{label(200,149,"内碰时壳速跳变")}</>,
      reading:`t = ${num(time,3)} s，已内碰 ${state.count} 次，壳底距地 ${num(state.height)} m，向下速度 ${num(state.down)} m/s`,
      why:t<.5?"内碰之间壳速每 0.10 s 增加 1 m/s。第八次碰前为 6 m/s，碰后为 9 m/s。":"第十一次碰后壳速为 9 m/s，离地 0.35 m。v²=9²+2×10×0.35=88，触地速率 √88 m/s。"};
  })
];

const ion = [
  activity("把离子落点 x₀ 从 O 的左边移到右边。在产生两粒子的瞬间，电子的 x 动量怎样改变？",[
    opt("与离子始终同向","初总动量可忽略，产生瞬间两者的 x 动量和应为零。"),
    opt("始终是负数","试把离子落点拖到负 x 一侧。此时离子沿负 x，电子初动量就沿正 x。"),
    opt("与离子相反，大小 M|x₀|/tᵢ","离子在 x 方向匀速，vᵢₓ=x₀/tᵢ，电子的 x 动量与其相反。",true)
  ],"移动探测器上的落点",["x₀=−L","x₀=0","x₀=+L"],
  knowledge("用飞行时间反推初动量","pₑₓ = −Mx₀/tᵢ，tᵢ=√(2ML/eE)","忽略离子的磁偏转。x 方向无加速度，题给的飞行时间对应离子初始轴向速度为零。","大小要取绝对值，|pₑₓ|=|x₀|√(eEM/(2L))；电子产生后的磁偏转不影响产生瞬间的动量守恒。"),
  t=>{
    const offset=(2*t-1)*79;
    return {drawing:<>{line(32,125,287,125)}{line(153,45,153,125,"muted",true)}
      {trace(u=>[153+offset*u,53+72*u*u],1)}{dot(153+offset,125,5)}
      {arrow(153,53,153+offset*.67,53,"signal")}{arrow(153,41,153-offset*.67,41,"force")}
      {label(148,22,"电子初动量（x 分量）","middle","force")}{label(153,148,"离子探测器  z=−L")}</>,
      reading:`x₀/L = ${num(2*t-1)}，pₑₓ/(ML/tᵢ) = ${num(1-2*t)}`,
      why:t<1?"离子在 x 方向作匀速运动。对产生粒子的瞬间列动量守恒，观察两个箭头随落点移动的方向。":"离子初动量 Mx₀/tᵢ 与电子初动量相抵。代入 tᵢ，得到题求的大小 |x₀|√(eEM/(2L))。"};
  }),
  activity("离子飞向底部探测器时，拖动查看动量三角形。末动量的轴向分量大小是哪一个？",[
    opt("ML/tᵢ","L/tᵢ 是平均速率。轴向从静止做匀加速运动，末速率是平均值的两倍。"),
    opt("2ML/tᵢ","从纵向静止开始，L=(0+|v_z|)tᵢ/2。碰板前 |p_z|=2ML/tᵢ。",true),
    opt("0","初始轴向速度为零；电场力随后持续改变纵向动量。")
  ],"离子飞行时间",["从 O 出发","飞行半程时间","刚到探测板"],
  knowledge("三维动量的合成","p² = pₓ²+pᵧ²+p_z²","横向两分量保持不变，纵向在电场中匀变；三个方向相互垂直。","pₓ=Mx₀/tᵢ、pᵧ=My₀/tᵢ、p_z=−2ML/tᵢ。平方相加时出现 4L²。"),
  t=>{
    const x=53+68*t,y=49+71*t*t, leg=59*t;
    return {drawing:<>{line(27,120,148,120)}{trace(u=>[53+68*u,49+71*u*u],1,"muted",true)}
      {trace(u=>[53+68*u,49+71*u*u],t)}{dot(x,y)}{label(78,146,"ρ–z 投影")}
      {arrow(169,55,228,55,"signal")}{arrow(228,55,228,55+leg,"force")}{arrow(169,55,228,55+leg,"second")}
      {label(196,40,"p横")}{label(240,78,"p_z","start","force")}{label(224,145,"动量矢量")}</>,
      reading:`t/tᵢ = ${num(t)}，|p_z|/(ML/tᵢ) = ${num(2*t)}；图示横向落距 ρ=2L`,
      why:t<1?"电场只改变 z 分量。把不变的横向分量和增加的轴向分量按直角三角形合成。":"p = (M/tᵢ)√(x₀²+y₀²+4L²) = √[eEM(x₀²+y₀²+4L²)/(2L)]。"};
  }),
  activity("从 +z 端俯视，跟随电子飞行 5½ 圈。到达 +L 探测器时，xy 投影停在哪里？",[
    opt("初始点相对圆心的对径点","5 个整周期回到起点，再经半周期到对径点。",true),
    opt("原点 O","整整五圈后电子还未到达 z=+L，剩余半圈给出非零横向位移。"),
    opt("初速度延长线上的点","磁场持续转动横向速度；点到圆心的距离保持为半径。")
  ],"电子回旋的飞行时间",["从 O 出发","2¾ 圈","5½ 圈 · 抵达 +L"],
  knowledge("轴向加速与横向回旋","t′=√(2mL/eE)=11T/2，T=2πm/(eB)","B 沿 +z，电子带负电。电子初始横向动量与离子相反，uᵧ=√3uₓ，两个分量同号。","圆心相对 O 的方向决定落点符号，终点为两倍圆心坐标。用 r=2|x₀|√(M/m)/(11π) 还原长度。"),
  t=>{
    const ox=88,oy=71,r=36,cx=Math.sqrt(3)/2,cy=-.5;
    const position=(u:number):[number,number]=>{const angle=11*Math.PI*u;return [ox+r*(cx*(1-Math.cos(angle))-.5*Math.sin(angle)),oy-r*(cy*(1-Math.cos(angle))-Math.sqrt(3)/2*Math.sin(angle))];};
    const [x,y]=position(t);
    return {drawing:<>{arrow(34,oy,193,oy,"muted")}{arrow(ox,144,ox,22,"muted")}{label(193,60,"x")}{label(75,25,"y")}
      <circle cx={ox+r*cx} cy={oy-r*cy} r={r} fill="none" stroke="var(--plate-muted)" strokeDasharray="4 4"/>
      {trace(position,t,"signal",false,160)}{line(ox+r*cx,oy-r*cy,x,y,"muted",true)}
      {arrow(x,y,x+17*(cx*Math.sin(11*Math.PI*t)-.5*Math.cos(11*Math.PI*t)),y-17*(cy*Math.sin(11*Math.PI*t)-Math.sqrt(3)/2*Math.cos(11*Math.PI*t)),"second")}
      {dot(ox,oy,3)}{dot(ox+r*cx,oy-r*cy,3,"muted")}{dot(x,y,5,"second")}
      {line(241,118,241,37,"muted")}{dot(241,118-81*t*t,5,"force")}{label(255,40,"+L","start")}{label(255,120,"0","start")}
      {label(110,151,"俯视示例 x₀>0")}{label(249,151,"z 位置")}</>,reading:`已转 ${num(5.5*t)} 圈，z/L = ${num(t*t)}`,
      why:t<1?"轨迹横向每转一整圈回到 O 的投影，轴向高度却连续增加。先估计剩下半圈的落点。":"xy 落点是以 O 为起点的直径另一端，最终坐标 (2√3 x₀√(M/m)/(11π), −2x₀√(M/m)/(11π), L)。"};
  })
];
export const spectroscopy:Record<number,Activity[]>={12:spectrometer,13:shell,14:ion};
