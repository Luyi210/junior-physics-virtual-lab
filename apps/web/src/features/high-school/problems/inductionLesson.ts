import { lastSpeed } from "./nationalInductionModel";

export type InductionLessonFocus = "apparatus" | "plot" | "geometry" | "slope" | "force" | "impulse";

export interface InductionLessonScene {
  id: string;
  group: string;
  title: string;
  caption: string;
  equation: string;
  duration: number;
  speedFrom: number;
  speedTo: number;
  focus: InductionLessonFocus;
  annotation: string;
  steps: readonly [string, string, string];
}

// The entrance segment ends at the left limit of v₀. At exactly v₀ the
// trailing edge enters the field and the model switches to its interior branch.
const justBeforeEntryEnds = 1 - 1e-6;

export const inductionLesson = [
  {
    id: "setup", group: "读图", title: "认出先过边界的那条边",
    caption: "俯视光滑桌面，磁场垂直纸面向里。以线框向上的运动方向为正，让 PQ 边从下边界出发。",
    equation: "F合 = ma",
    duration: 11, speedFrom: 0, speedTo: 0.35, focus: "apparatus",
    annotation: "PQ 在前，MN 在后",
    steps: ["初态 v = 0，PQ 边贴着下边界", "沿运动方向取正，线框的质量为 m", "题设给出恒定加速度，沿运动方向的合力 ma 恒定"]
  },
  {
    id: "enter", group: "读图", title: "看入场时拉力为何上升",
    caption: "PQ 边进入，框内向里的磁通量增加。从纸面上方看，逆时针感应电流产生向外的磁场，线框受到向下的安培力。",
    equation: "F拉 = ma + f安",
    duration: 14, speedFrom: 0.35, speedTo: justBeforeEntryEnds, focus: "plot",
    annotation: "入场末端，拉力趋近 3F₀",
    steps: ["穿入面积增大，逆时针感应电流出现", "向上为正，F拉 − f安 = ma", "入场越快，阻力越大，拉力沿第一段斜线升高"]
  },
  {
    id: "acceleration", group: "第 1 问", title: "从水平段读出加速度",
    caption: "MN 边也进入磁场，整个线框继续前进。被磁场覆盖的面积保持 ℓ²，此时的拉力由图中的水平段给出。",
    equation: "a = F₀/m",
    duration: 13, speedFrom: 1, speedTo: 1.65, focus: "force",
    annotation: "水平段的拉力 F₀ 就是合力",
    steps: ["框内磁通量恒定，感应电流为零", "水平段 F拉 = F₀，故 F₀ = ma", "得到恒定加速度 a = F₀/m"]
  },
  {
    id: "side", group: "第 1 问", title: "回看入场，量出一个边长",
    caption: "回到初态，从 PQ 边开始进入跟到 MN 边刚好进入。PQ 边一共前进一个边长 ℓ，此时速度刚好达到 v₀。",
    equation: "ℓ = mv₀²/(2F₀)",
    duration: 14, speedFrom: 0, speedTo: 1, focus: "geometry",
    annotation: "完全进入时，位移 x = ℓ",
    steps: ["初速为零，完全进入时 v = v₀、x = ℓ", "由匀加速运动得 v₀² = 2aℓ", "代入 a = F₀/m，得 ℓ = mv₀²/(2F₀)"]
  },
  {
    id: "slope", group: "第 2 问", title: "回看第一段斜率，解出磁场强度",
    caption: "只取 PQ 边切割磁感线的一段。拉力超过 F₀ 的部分正好等于安培力，速度趋近 v₀ 时这部分趋近 2F₀。",
    equation: "B = [2F₀/(mv₀²)]√(2F₀R/v₀)",
    duration: 19, speedFrom: 0, speedTo: justBeforeEntryEnds, focus: "slope",
    annotation: "斜率 k = (3F₀ − F₀)/v₀",
    steps: ["E = Bℓv，I = E/R，故 f安 = BIℓ = B²ℓ²v/R", "斜率 k = B²ℓ²/R = 2F₀/v₀", "B = √(2F₀R/v₀)/ℓ，代入第 1 问的边长即得"]
  },
  {
    id: "width", group: "第 2 问", title: "跟着 PQ 边量磁区宽度",
    caption: "PQ 边越过上边界时，拉力从水平段跳到第三段的 6F₀。此时从出发位置算起，PQ 边已经走了整个磁区宽度 L。",
    equation: "L = 25mv₀²/(8F₀)",
    duration: 17, speedFrom: 1, speedTo: 2.5, focus: "geometry",
    annotation: "PQ 到达上边界，累计位移 x = L",
    steps: ["刚开始穿出，F拉 − F₀ = 6F₀ − F₀ = kv₁", "用 k = 2F₀/v₀，算出 v₁ = 5v₀/2", "从静止起算，L = v₁²/(2a) = 25mv₀²/(8F₀)"]
  },
  {
    id: "exit-speed", group: "第 3 问", title: "穿出最后一个边长",
    caption: "PQ 边先离开，MN 边仍在切割磁感线。框内磁通量减小，感应电流变成顺时针，安培力仍沿运动反方向。",
    equation: "v₂ = (√29/2)v₀",
    duration: 15, speedFrom: 2.5, speedTo: lastSpeed, focus: "geometry",
    annotation: "从 PQ 离开到 MN 离开，位移 Δx = ℓ",
    steps: ["从刚开始穿出到 MN 即将离开，线框再前进 ℓ", "v₂² − v₁² = 2aℓ = v₀²", "代入 v₁ = 5v₀/2，得 v₂² = (29/4)v₀²"]
  },
  {
    id: "peak", group: "第 3 问", title: "回看穿出末端，取拉力峰值",
    caption: "沿第三段斜线跟到终点。MN 边刚离开前仍在切割磁感线，线框速度达到全过程最大值。取这一瞬间的左极限就得到峰值。",
    equation: "Fₘₐₓ = (1 + √29)F₀",
    duration: 13, speedFrom: 2.5, speedTo: lastSpeed, focus: "force",
    annotation: "MN 离开前，F拉 达到峰值",
    steps: ["穿出时 F拉 = F₀ + kv，仍随速度增加", "取 MN 刚离开前的 v₂ = (√29/2)v₀", "代入 k = 2F₀/v₀，得 Fₘₐₓ = (1 + √29)F₀"]
  },
  {
    id: "impulse-entry", group: "第 3 问", title: "回看入场，把面积换成冲量",
    caption: "图的横轴是速度。先取拉力曲线高出 F₀ 的部分，再利用 dt = dv/a，把这块三角形的面积换成安培力冲量的大小。",
    equation: "|J入| = F₀v₀/a = mv₀",
    duration: 17, speedFrom: 0, speedTo: justBeforeEntryEnds, focus: "impulse",
    annotation: "阴影高度 f安 = F拉 − F₀",
    steps: ["入场时，安培力大小从 0 线性增至 2F₀", "速度轴上的三角形面积为 (1/2)v₀·2F₀", "除以加速度 a，得入场冲量大小 |J入| = mv₀"]
  },
  {
    id: "impulse-exit", group: "第 3 问", title: "叠加入场和穿出的冲量",
    caption: "完全在场内的冲量为零。将穿出段的阴影也计入，两段安培力都向下，冲量方向相同，可以相加。",
    equation: "J安 = −2mv₀，|J安| = 2mv₀",
    duration: 19, speedFrom: 2.5, speedTo: lastSpeed, focus: "impulse",
    annotation: "两块阴影面积相等，两段冲量同向",
    steps: ["穿出段的梯形面积为 (k/2)(v₂² − v₁²)", "v₂² − v₁² = v₀²，除以 a 得 |J出| = mv₀", "取运动方向为正，J安 = −2mv₀，题求大小为 2mv₀"]
  }
] as const satisfies readonly InductionLessonScene[];
