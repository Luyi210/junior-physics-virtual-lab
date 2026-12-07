import type { Activity } from "./activity";
import { arrow, box, dot, label, line, path } from "../plates/plateKit";
import { bar, fmt, lesson, no, show, trace, yes } from "./firstKit";

function board(x:number, sag:number) {
  return <>{line(24,42,24,111)}{line(21,95,288,95,"muted")}
    {path(`M24 83 Q${(24+x)/2} ${83+sag} ${x} 83`,"second")}
    {box(x,75,92,18)}{box(x+28,54,32,20,"signal")}
    {label(x+72,89,"A")}{label(x+44,69,"B")}{arrow(x+61,62,x+105,62,"force")}
    {label(x+73,48,"qE")}</>;
}

const friction:Activity[]=[
  lesson("A、B 由静止出发，绳子还松弛。对哪个系统列水平方向的运动方程，能直接求初始加速度？",[
    no("只看 B，并把摩擦力取为零","若 B 不受摩擦，A 就没有水平驱动力。两物体仍在一起加速。"),
    yes("把 A、B 合在一起，水平外力为 qE","板块间静摩擦力大小相等、方向相反。在整体方程中相消。"),
    no("把 A、B 合在一起，再减去 7.5 N 摩擦力","7.5 N 是板块之间的最大静摩擦力。这对内力应在整体方程中相消。")],
    "让板块一起走完绳子张紧前的路程",["由静止释放","移动 5 cm","绳刚拉直"],
    t=>{const s=.1*t;
      return show(<>{board(72+65*t,26*(1-t))}{label(158,133,`绳拉力 0 N　共同位移 ${fmt(100*s,1)} cm`)}</>,
        `共同速度 = ${fmt(Math.sqrt(10*s))} m/s　a = 5 m/s²`,
        "qE = 10 N 作用于总质量 2 kg，初始共同加速度为 5 m/s²。张紧前，A 所受静摩擦力为 5 N。");},
    "选系统与牛顿第二定律","F外,合 = (mA+mB)a。","绳松弛且两物体无相对滑动。地面对 A 的摩擦忽略。","对整体先求 a，再单独看 A，求出维持共同加速需要的静摩擦。"),
  lesson("绳刚张紧后继续向右走，调大伸长量。A 与 B 在怎样的条件下开始相对滑动？",[
    no("弹性绳刚有拉力","静摩擦力有可调范围，绳开始拉伸时仍能一起运动。"),
    no("绳的拉力等于 7.5 N","要比较的是 B 维持共同加速度需要的接触面摩擦力与最大静摩擦力。"),
    yes("维持共速需要的摩擦力达到 7.5 N","绳拉力不断增加，整体加速度减小。B 所需的向左静摩擦力因此变大。")],
    "调节绳伸长量，观察 B 所需静摩擦力",["刚张紧","伸长 0.20 m","临界 0.40 m"],
    t=>{const x=.4*t, s=.1+x, f=5+6.25*x;
      return show(<>{board(78+64*t,0)}{arrow(100+64*t,56,100+64*t-4*f,56,"second")}
        {bar(126,f,7.5,"所需 f / N","second")}{label(171,154,"右端为最大静摩擦力 7.5 N")}</>,
        `x = ${fmt(x)} m　a = ${fmt(5-6.25*x)} m/s²　v = ${fmt(Math.sqrt(10*s-6.25*x*x))} m/s`,
        t<1?"对 B 有 f = qE−ma。观察给定伸长量下所需静摩擦力是否已到极限。":"f = 7.5 N 时 a = 2.5 m/s²、x = 0.40 m。算电场功要用总位移 0.50 m，扣除绳的势能后得 v = 2 m/s。");},
    "临界静摩擦与能量","共同运动时 qE−kx = (mA+mB)a，qE−f = mB a。","直到 f 达到上限的瞬间，A、B 仍具有相同速度。","电场力做功 qEs，绳储能 kx²/2。s 包含起初走过的 0.10 m，x 只计伸长。"),
  lesson("剪绳后 B 继续领先，A 逐渐追到同速。算从释放到再次共速的摩擦热，应把哪段长度乘以滑动摩擦力？",[
    yes("前后两段板块之间的相对滑动路程之和","标记每个物体自己的起点。同段 B 的位移减 A 的位移，才是接触面滑动路程。"),
    no("B 从释放到共速的对地位移","一起运动期间接触面没有滑动，这一段对地位移不能计热。"),
    no("只用剪绳后的相对位移","在剪绳前，B 已从 2 m/s 加速到 3 m/s，那段相对滑动也产生了热。")],
    "推进剪绳后的时间，比较各自位移",["剪断绳子","再过 0.20 s","再过 0.40 s，共速"],
    (t,choice)=>{const u=.4*t, sa=u+3.75*u*u,sb=3*u+1.25*u*u,pre=(4-Math.sqrt(7))/5;
      return show(<>{label(159,31,"剪绳时分别把两者位移置零")}{bar(66,sa,1.4,"A 位移 / m","second")}
        {bar(108,sb,1.4,"B 位移 / m")}{label(159,148,`剪后相对滑动 ${fmt(sb-sa)} m`)}</>,
        `vA = ${fmt(1+7.5*u)} m/s　vB = ${fmt(3+2.5*u)} m/s　累计 Q = ${fmt(7.5*(pre+sb-sa))} J${choice===2 ? "　若漏去剪前，只计 "+fmt(7.5*(sb-sa))+" J" : ""}`,
        t<1?"由 0.40 s 后共速反推剪绳时 vA = 1 m/s。剪前动能定理给相对位移 (4−√7)/5 m。":"剪绳后两速度在 4 m/s 相遇，新增相对位移 0.40 m。总热量 7.5[(4−√7)/5+0.40] = 9−3√7/2 J。");},
    "相对滑动与摩擦生热","Q = f滑 × 两接触面相对滑动的总路程。","摩擦大小恒定，题中两段滑动方向相同；相对静止阶段不计滑动热。","剪断前用动能定理算 A、B 各自的位移。剪断后用速度差随时间图像的三角形面积求 0.40 m。")
];

const limit=Math.PI/6, root3=Math.sqrt(3);
const ball=(angle:number):[number,number]=>[145+108*Math.sin(angle),22+108*Math.cos(angle)];

function swing(angle:number) {
  const [x,y]=ball(angle);
  return <>{line(91,34,91,151,"second")}{line(199,34,199,151,"second")}
    {label(78,39,"M")}{label(212,39,"N")}{line(145,22,145,138,"muted",true)}
    {trace(s=>ball(-limit+2*limit*s),1,"muted",true)}{line(145,22,x,y)}
    {dot(145,22,3,"structure")}{dot(x,y,5,"signal")}</>;
}
const pendulum:Activity[]=[
  lesson("缓慢增大正向电压，小球刚好碰到右板 N。此时电场力该与重力的哪一个量比较？",[
    no("直接令 qE = mg","两力相互垂直，大小一般不同。合力方向必须与悬线合张力反向。"),
    yes("取比值 qE/(mg) = tanθ","重力竖直向下，电场力水平向右，这个比值给出摆线偏离竖直方向的角。"),
    no("取 qE/(mg) = sinθ","力三角形中 mg 是相邻直角边。图中的 d 才是位置三角形的斜边。")],
    "缓慢改变偏角，到达 N 板",["竖直平衡","偏转 15°","触板 30°"],
    t=>{const a=limit*t,[x,y]=ball(a);
      return show(<>{swing(a)}{arrow(x,y,x+27*Math.tan(a),y,"force")}{arrow(x,y,x,y+27,"second")}
        {label(249,77,"平衡位置")}{label(249,100,`θ = ${fmt(a*180/Math.PI,1)}°`)}</>,
        `水平位移 = ${fmt(Math.sin(a),3)} d　qE/(mg) = ${fmt(Math.tan(a),3)}`,
        "双绳等效圆弧半径为 d。到 N 时水平偏移 d/2，所以 θ = 30°。由 qU/d = mg tan30°，得 U = mgd/(√3 q)。");},
    "准静态平衡与几何","静止时水平、竖直分量各自平衡，qE/(mg) = tanθ。","电压变化足够慢，可将小球视为依次经过平衡位置。","用 sinθ = (d/2)/d 求触板位置，再用力三角形的 tanθ 求电压。"),
  lesson("在 N 碰板后电荷变号，小球由静止到 M。沿圆弧观察两根等大张力的合力应怎样计入向心方程。",[
    no("直接把 2T 作为合张力","两根绳的方向之间有 90° 夹角，要先投影到合力方向。"),
    no("用一根绳的 T 充当全部向心力","绳有两根，重力、电场力也有径向分量。"),
    yes("合张力为 √2 T，再合成重力和电场力的径向分量","对称的两根绳各提供 T cos45°。M 前瞬间，重力及向左的电场力均有向外分量。")],
    "跟随小球由 N 摆向 M",["N 处静止","跨过正下方","碰 M 前一瞬"],
    t=>{const a=limit*(1-2*t),[x,y]=ball(a),kin=Math.cos(a)-Math.cos(limit)+(.5-Math.sin(a))/root3,
      single=(2*kin+Math.cos(a)-Math.sin(a)/root3)/Math.SQRT2;
      return show(<>{swing(a)}{arrow(x,y,x-25/root3,y,"force")}{arrow(x,y,x,y+25,"second")}
        {arrow(x,y,x-25*Math.SQRT2*single*Math.sin(a),y-25*Math.SQRT2*single*Math.cos(a))}{label(248,63,"向内合张力")}
        {label(248,88,`√2 T`)}</>,`θ = ${fmt(a*180/Math.PI,0)}°　K/(mgd) = ${fmt(kin,3)}　T/(mg) = ${fmt(single,3)}`,
        t<1?"在各位置先用电场功与重力功求速度，再沿指向转轴方向投影。小球的速率与张力均随位置变化。":"M、N 等高，碰 M 前 mv²/2 = qU。径向有 √2T−mg cos30°−qE sin30° = mv²/d，单根 T = 2√6 mg/3。");},
    "功与圆周运动的径向方程","ΣF向心 = mv²/d。张力的合力指向轴，沿切向不做功。","碰 N 后电荷反号，电场力改向 M。取碰 M 前一瞬，绳仍张紧。","先用等高排除两端的重力势能差，再把两个向外的力分量从合张力中减去。"),
  lesson("碰 M 后从静止释放，改用 k 倍电压。最大动能总在同一个位置吗？",[
    yes("先找合场的等效最低点，再看 N 是否截断轨迹","当 k≤1，该点位于弧段内；当 k>1，该点落到 N 外，弧段内最大值就在 N 前。"),
    no("始终在竖直正下方","这里重力没有切向分量，但电场力仍能做正功。改变 k，观察最大速度位置偏向哪一侧。"),
    no("每次一定到 N 才有最大动能","小电压时沿途先加速后减速。找到等效最低点并比较它与 N 的位置。")],
    "改变电压倍数 k，寻找动能峰值",["k = 0.25","分界 k = 1","张力临界 k = 3"],
    (t,choice)=>{const k=t<=.5?.25+1.5*t:1+4*(t-.5),peak=Math.min(Math.atan(k/root3),limit),
      energy=Math.cos(peak)-Math.cos(limit)+k/root3*(.5+Math.sin(peak)),[x,y]=ball(peak);
      return show(<>{swing(peak)}{trace(s=>ball(-limit+(peak+limit)*s),1,"force")}
        {(choice===1 || choice===2) && <circle cx={ball(choice===1?0:limit)[0]} cy={ball(choice===1?0:limit)[1]} r="8" fill="none" stroke="var(--plate-muted)" strokeDasharray="3 2"/>}
        {dot(x,y,5,"force")}{(choice===1 || choice===2) && label(155,154,"虚圈：所选位置　实点：动能峰值")}
        {label(251,62,"动能最大处")}{label(251,86,`θ = ${fmt(peak*180/Math.PI,1)}°`)}
        {label(249,119,k<1?"两板之间":"N 板前")}</>,
        `k = ${fmt(k)}　K最大/(mgd) = ${fmt(energy,3)}`,
        k<1?"0 < k ≤ 1 时，tanα = k/√3 的位置在两板之间或刚好在 N。K最大/(mgd) = k√3/6 + √(1+k²/3) − √3/2。":k<3?"k = 1 时两种结果一致；1 < k < 3 时，小球向 N 运动期间电场与重力的合功一直增大，到 N 前 K最大 = kmgd/√3。":"k = 3 时在 M 释放的瞬间张力恰为零。若要求全程张力为正，范围为 0 < k < 3；若允许该临界瞬时，则上端可取等号。");},
    "等效重力与受限弧段的极值","动能增加量等于重力和电场力的总功。等效最低点满足 tanα = k/√3。","只在两板限定的弧段内求极值。M 刚释放时的张力给出电压范围的上界。","0 < k ≤ 1 时最大值为 [k√3/6+√(1+k²/3)−√3/2]mgd；1 < k < 3 时最大值为 kmgd/√3。")
];
export const frictionAndPendulum:Record<number,Activity[]>={7:friction,8:pendulum};
