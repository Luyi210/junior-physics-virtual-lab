type Curve = { name: string; at: (x: number) => number };
export interface SceneModel {
  title: string;
  scope: string;
  equation: string;
  xLabel: string;
  yLabel: string;
  xRange: [number, number];
  yRange: [number, number];
  curves: Curve[];
}
const c = (name: string, at: Curve["at"]): Curve => ({ name, at });
const deg = Math.PI / 180;
export const launchDelay = Math.PI / 5;
export const meetTime = 148 * Math.PI / 60;

// Units are mv/(qB) for lengths and m/(qB) for times. Each lower
// semicircle advances to the right and each upper semicircle returns left.
export function chargedTrack(time: number, mass: number) {
  const rLow = mass / 5;
  const rHigh = mass / 12;
  const period = Math.PI * (rLow + rHigh);
  const elapsed = Math.max(0, time);
  const cycles = Math.floor(elapsed / period);
  const local = elapsed - cycles * period;
  const origin = cycles * 2 * (rLow - rHigh);
  if (local <= Math.PI * rLow) {
    const angle = local / rLow;
    return [origin + rLow * (1 - Math.cos(angle)), -rLow * Math.sin(angle)];
  }
  const angle = (local - Math.PI * rLow) / rHigh;
  return [origin + 2 * rLow - rHigh * (1 - Math.cos(angle)), rHigh * Math.sin(angle)];
}

const massVelocity = (ratio: number) => (ratio - 1) / (ratio + 1);
const springExtension = (s: number) => Math.max(0, s - 0.1);
const freeTime = (a: number) => 1e6 * 0.6 / (0.02 * Math.sqrt(3) * 6e6 * Math.sin(a * deg));
const electricTime = (a: number) => 1e6 * 0.04 * Math.sqrt(3) * Math.sin(a * deg) / 1.8e4;
export const detachAngle = Math.acos(2 / 3) / deg;
const models: Record<number, SceneModel> = {
  2: {
    title: "共速碰撞后，能量去了哪里？", scope: "改变入射粒子与原子核的质量比。以下均为共速瞬间的能量占入射动能的比例，电子获得系统损失的动能。",
    equation: "V = mv/(m+M)　　E电子,max = E₀ M/(m+M)",
    xLabel: "质量比 m/M", yLabel: "能量占比", xRange: [1/240, 1], yRange: [0, 1],
    curves: [c("电子信号", r => 1/(1+r)), c("原子核动能", r => r/(1+r)**2), c("入射粒子剩余", r => (r/(1+r))**2)]
  },
  3: {
    title: "转过相同角度，下一次峰值多高？", scope: "取前两次峰值 U₁/U₁=1、U₂/U₁=√2 作示例。圆笼每转过 120° 出现一次峰值，图上三点标出峰值，连线为理论包络。演示按角度扫描。",
    equation: "U₃² − U₂² = U₂² − U₁²",
    xLabel: "转过角度 (°)", yLabel: "峰值包络 U/U₁", xRange: [0, 240], yRange: [0, 2],
    curves: [c("峰值包络", a => Math.sqrt(1+a/120))]
  },
  4: {
    title: "弹性正碰后，哪一颗球反向？", scope: "只取 B 第一次撞上静止 A 的瞬间。改变质量比，比较两球沿细杆方向的有符号速度。弹簧此时仍为原长。",
    equation: "v′B/v₀ = (M−m)/(M+m)　　v′A/v₀ = 2M/(M+m)",
    xLabel: "入射质量比 M/m", yLabel: "速度 / v₀", xRange: [0.25, 4], yRange: [-1, 2],
    curves: [c("B 球", massVelocity), c("A 球", r => 2*r/(1+r))]
  },
  5: {
    title: "电流怎样改变巡线装置的推力？", scope: "观察甲方案串联线圈，取原题的磁场、半径和匝数。合力沿 z 轴负方向，线圈发热可由 P=0.30 I² 求得。",
    equation: "F = nI(B′−B)(r₂−r₁)　　P = nR₀I²",
    xLabel: "线圈电流 I (A)", yLabel: "安培力大小 (N)", xRange: [0,10], yRange: [0,25],
    curves: [c("安培力", i => 30*i*(2.5-0.0046)*0.03)]
  },
  6: {
    title: "两粒子在何处第一次同向相遇？", scope: "从 a 经过 O 时开始，b 在 a 第一次离开下半平面时从 O 出发，取 M=1.7m。两个标点分别沿各自半圆轨迹前进。",
    equation: "r = mv/(qB区)　　T半 = πm/(qB区)",
    xLabel: "时间 t /(m/qB)", yLabel: "横坐标 x /(mv/qB)", xRange: [0,meetTime], yRange: [0,2.5],
    curves: [c("粒子 a", t => chargedTrack(t,1)[0]), c("粒子 b（出发前在 O）", t => chargedTrack(t-launchDelay,1.7)[0])]
  },
  7: {
    title: "松绳拉直后，两物体何时开始相滑？", scope: "从释放演示到相对滑动临界点。前 0.10 m 弹性绳松弛，此后拉伸，两物体仍同速，直到静摩擦力达到上限。",
    equation: "v² = 10s − 6.25[max(0,s−0.10)]²（SI）",
    xLabel: "共同位移 s (m)", yLabel: "共同速度 (m/s)", xRange: [0,0.5], yRange: [0,2.5],
    curves: [c("A、B 的速度", s => Math.sqrt(10*s-6.25*springExtension(s)**2))]
  },
  8: {
    title: "从 M 板到 N 板，动能如何改变？", scope: "取原恒定电压，在 M 板碰撞后从静止开始。θ 从竖直向下方向量起，向 N 为正；端点显示碰撞前的动能。",
    equation: "K/(mgd) = cosθ−cos30° + (sinθ+½)/√3",
    xLabel: "摆角 θ (°)", yLabel: "动能 K/(mgd)", xRange: [-30,30], yRange: [0,0.7],
    curves: [c("小球动能", a => Math.cos(a*deg)-Math.cos(30*deg)+(Math.sin(a*deg)+0.5)/Math.sqrt(3))]
  },
  9: {
    title: "向右移动，为什么这个外力做负功？", scope: "只观察 A 第一次向右移动的前 1 m。题图给出 F=−20x，外力向左，图线与横轴之间的有符号面积就是外力做功。",
    equation: "W = ∫F dx = −10x²（SI）",
    xLabel: "物块位移 x (m)", yLabel: "水平外力 F (N)", xRange: [0,1], yRange: [-20,0],
    curves: [c("外力 F", x => -20*x)]
  },
  10: {
    title: "首次碰撞如何在两物块间分配速度？", scope: "甲从 h 高处滑下，到达水平轨道的速率 v₀=√(2gh)。改变乙的质量 km，观察首次弹性正碰后瞬间的有符号速度。",
    equation: "v′甲/v₀ = (1−k)/(1+k)　　v′乙/v₀ = 2/(1+k)",
    xLabel: "质量比 k", yLabel: "速度 / v₀", xRange: [0.25,4], yRange: [-1,2],
    curves: [c("甲", k => -massVelocity(k)), c("乙", k => 2/(1+k))]
  },
  11: {
    title: "轻杆对球的支持力何时消失？", scope: "以竖直向上为零角。从极小扰动后的极限状态开始，只观察球与杆仍接触的阶段。",
    equation: "N/(mg) = 3cosβ−2　　脱离时 cosβ=⅔",
    xLabel: "倾角 β (°)", yLabel: "支持力 N/(mg)", xRange: [0,detachAngle], yRange: [0,1],
    curves: [c("杆的支持力", a => Math.max(0,3*Math.cos(a*deg)-2))]
  },
  12: {
    title: "接收器转动时，两段飞行时间如何权衡？", scope: "按题解的 k=6×10⁶ C/kg 计算随角度改变的两段时间。总飞行时间还含与角度无关的常量，时间和在 60° 最小。",
    equation: "t变 = 2d/(v sinα) + 2v sinα/(kE)",
    xLabel: "接收器转角 α (°)", yLabel: "时间 (μs)", xRange: [15,90], yRange: [0,14],
    curves: [c("无场段", freeTime), c("电场段", electricTime), c("两段之和", a => freeTime(a)+electricTime(a))]
  },
  13: {
    title: "在球壳内看两次弹性碰撞", scope: "从球壳与天花板反弹的瞬间计时，选球壳为参考。小球相对壳的速度大小为 2 m/s，两次相邻碰撞相隔 0.10 s。",
    equation: "D−d = 0.20 m　　Δt = (D−d)/|v相对|",
    xLabel: "经过时间 t (s)", yLabel: "离壳底间隙 (m)", xRange: [0,0.2], yRange: [0,0.2],
    curves: [c("球底与壳底之间", t => 0.2-Math.abs(0.2-2*t))]
  },
  14: {
    title: "追踪反冲离子飞往下方探测器", scope: "只投影反冲离子的 x–z 运动，按题意忽略磁场作用。由给定飞行时间可知初始轴向速度为零。示意取 x₀>0。",
    equation: "x/x₀ = t/T　　z/L = −(t/T)²",
    xLabel: "时间比 t/T", yLabel: "归一化坐标", xRange: [0,1], yRange: [-1,1],
    curves: [c("x/x₀", u => u), c("z/L", u => -u*u)]
  },
  15: {
    title: "比较导轨上相反的两种力", scope: "固定 R=1 Ω，逐个比较假设速度下的外力与安培力大小。两曲线交点对应匀速解，合力方向决定附近速度会趋近还是远离该解。",
    equation: "F外 = min(1+3v²,7) N　　F安 = 4v N（SI）",
    xLabel: "棒速 v (m/s)", yLabel: "力的大小 (N)", xRange: [0,2], yRange: [0,8],
    curves: [c("向右外力", v => Math.min(1+3*v*v,7)), c("向左安培力", v => 4*v)]
  },
  16: {
    title: "磁场中的速率和速度方向", scope: "截取Ⅰ区半径 2d 的圆弧，以起点切线作局部 x 轴，考察四分之一周。磁场向纸外，正电微粒顺时针偏转。",
    equation: "v = 2qBd/m　　vₓ/v = cosθ　　vᵧ/v = −sinθ",
    xLabel: "转过角度 θ (°)", yLabel: "速度分量 / v", xRange: [0,90], yRange: [-1,1],
    curves: [c("vₓ/v", a => Math.cos(a*deg)), c("vᵧ/v", a => -Math.sin(a*deg))]
  },
  17: {
    title: "入口高度怎样影响首碰的两颗弹球？", scope: "取 M=4m，改变入口高度 h₀。以任意固定参考高度 H 和参考速度 √(2gH) 归一化，比较首碰后瞬间的速度。",
    equation: "v′P = ⅗√(2gh₀)　　v′₁ = ⁸⁄₅√(2gh₀)",
    xLabel: "入口高度 h₀/H", yLabel: "速度 / √(2gH)", xRange: [0.1,2], yRange: [0,2.5],
    curves: [c("P 球", h => 0.6*Math.sqrt(h)), c("1 号球", h => 1.6*Math.sqrt(h))]
  },
  18: {
    title: "气垫导轨上的冲量与动量", scope: "课堂改编。质量 0.50 kg 的滑块从静止开始，在光滑水平导轨上受到向右的 2.0 N 恒力，持续 0.50 s。",
    equation: "I = Ft = Δp　　v = Ft/m",
    xLabel: "作用时间 t (s)", yLabel: "冲量 (N·s)", xRange: [0,0.5], yRange: [0,1],
    curves: [c("合力冲量", t => 2*t)]
  },
  19: {
    title: "进入三角形区域，安培力逐渐减小", scope: "示例电流取 BIl=2μmg。棒从磁场接缝处出发，运动中摩擦力恒定，在 x=h/2 达到最大速度，在 x=h 刚好停止。终点给出停前极限。",
    equation: "F安 = BIl(1−x/h)　　f滑 = μmg",
    xLabel: "位移 x/h", yLabel: "力的大小 / μmg", xRange: [0,1], yRange: [0,2],
    curves: [c("安培力", u => 2*(1-u)), c("滑动摩擦力", () => 1)]
  },
  20: {
    title: "磁场增强时，液态合金的稳态流速", scope: "保持压强差恒定。取 B* = √(kρ/abd)，此时电磁阻力与黏滞阻力大小相等；v₀ 为无磁场时的稳态流速。",
    equation: "Δp·ab = (k+B²abd/ρ)v　　v/v₀ = 1/[1+(B/B*)²]",
    xLabel: "磁场强度 B/B*", yLabel: "稳态速度 v/v₀", xRange: [0,3], yRange: [0,1],
    curves: [c("稳态流速", b => 1/(1+b*b))]
  },
  21: {
    title: "从偏转板到荧光屏，偏移如何累积？", scope: "对固定偏转电压下的一个电子脉冲，沿偏转方向量取正位移。以板长 L、出板偏移 y₁ 为单位，显出板内的抛物线与板外的切线。",
    equation: "板内 y/y₁ = (s/L)²　　板外 y/y₁ = 1+2(s/L−1)",
    xLabel: "水平距离 s/L", yLabel: "偏移 y/y₁", xRange: [0,6], yRange: [0,11],
    curves: [c("电子偏移", u => u<=1 ? u*u : 1+2*(u-1))]
  },
  22: {
    title: "两种发射方向，如何都通过小孔？", scope: "只考察原电压下从粒子源到小孔的电场段。横坐标是从源头起算的水平位移，纵坐标取向下为正；两束粒子在同一横坐标处的时刻可以不同。",
    equation: "y/L = tanθ (u²−u)　　u = (x+L)/L",
    xLabel: "水平位移 u", yLabel: "向下位移 y/L", xRange: [0,1], yRange: [-0.4,0],
    curves: [c("tanθ=¾", u => 0.75*(u*u-u)), c("tanθ=⁴⁄₃", u => (4/3)*(u*u-u))]
  }
};
export function gaokaoSceneModel(index: number): SceneModel | undefined { return models[index]; }
export function formatSceneValue(n: number) {
  return Number((Math.abs(n) < 0.0005 ? 0 : n).toFixed(3)).toString();
}
