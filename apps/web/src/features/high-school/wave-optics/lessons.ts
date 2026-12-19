import type { OpticalSettings, WaveKind } from "@physics-lab/physics/high-school/waveOptics";
import { slitDefaults, slitSettings } from "../experiments/doubleSlitLink";

export type Variable = Exclude<keyof OpticalSettings, "rgb">;
export type Dial = [key: Variable, title: string, unit: string, min: number, max: number, step: number];
interface Lesson {
  intro: string;
  action: string;
  controls: Dial[];
  window: [number, number];
  setup: Partial<OpticalSettings>;
  measure: string;
  formula: string;
  explanation: string;
  task: string;
  options: [string, string, string];
  correct: number;
  why: string;
}

const wavelength: Dial = ["wavelengthNm", "波长 λ", "nm", 400, 700, 1];
const angle = (name: string): Dial => ["angleDeg", name, "°", 0, 180, 1];
const base: OpticalSettings = {
  wavelengthNm: 535, rgb: false, curvatureM: 1.6, gapNm: 0, slopeNmPerMm: 120,
  widthMm: 0.12, spacingMm: 0.25, distanceM: 1.5, slitCount: 6, duty: 0.2, angleDeg: 45,
};

export const lessons: Record<WaveKind, Lesson> = {
  newton: {
    intro: "抬起平凸透镜，观察暗环向哪里移动。", action: "升降透镜",
    controls: [["gapNm", "中心间隙 t₀", "nm", 0, 600, 1], ["curvatureM", "曲率半径 R", "m", 1, 3, 0.05], wavelength],
    window: [-3.6, 3.6], setup: { rgb: true }, measure: "相邻暗环 Δr²",
    formula: "t ≈ t₀ + r²/(2R)　·　2t = mλ（暗）",
    explanation: "透镜和平板夹着一层空气。正入射时，两束反射光中有一束发生半波损失。接触处膜厚为零，中心呈暗色。环越靠外越密，连续暗环的半径平方差为 λR。",
    task: "增加中心间隙时，同一级暗环怎么移动？", options: ["向外扩张", "向内收缩", "位置不变"], correct: 1,
    why: "固定级次要求膜厚不变。t₀ 增大，r² 就必须减小，直到这一圈在中心消失。把间隙调回 0 nm 可恢复接触暗心。",
  },
  film: {
    intro: "改变厚度梯度，看三种色光的亮纹怎样错开。", action: "改变梯度",
    controls: [["slopeNmPerMm", "厚度梯度 k", "nm/mm", 35, 220, 1], ["gapNm", "上缘膜厚 t₀", "nm", 0, 650, 1], wavelength],
    window: [0, 12], setup: { gapNm: 80, rgb: true }, measure: "条纹间距",
    formula: "t = t₀ + ky　·　2nt = (m + ½)λ（亮）",
    explanation: "以竖直肥皂膜为例，假定膜厚向下线性增加，折射率 n = 1.33。空气到膜的反射有半波损失，膜到空气的反射没有。不同波长在不同高度加强，形成彩色横纹。",
    task: "固定单色光，膜厚梯度翻倍，亮纹间距怎样变化？", options: ["减半", "翻倍", "不变"], correct: 0,
    why: "相邻亮纹对应的厚度差是 λ/(2n)。每毫米的厚度变化翻倍，只需走过原来一半的距离。",
  },
  wedge: {
    intro: "调整两块玻璃的夹角，测量等厚条纹。", action: "开合劈尖",
    controls: [["slopeNmPerMm", "劈尖角 α", "μrad", 25, 250, 1], wavelength],
    window: [0, 24], setup: { slopeNmPerMm: 100 }, measure: "条纹间距",
    formula: "t ≈ αx　·　Δx ≈ λ/(2α)",
    explanation: "从左端接触线开始，空气层厚度近似正比于水平距离。两束反射光有一次相对半波损失，接触线始终是暗纹。反过来测出纹距，就能估计垫片厚度。",
    task: "角度从 100 增至 200 μrad，接触线旁第一条暗纹会怎样？", options: ["远离接触线", "固定不动", "靠近接触线"], correct: 2,
    why: "第一条非零级暗纹对应 t = λ/2。夹角翻倍，达到这个厚度所需的距离减半。",
  },
  "double-slit": {
    intro: "调整双缝间距，在屏上比较相邻亮纹。", action: "改变缝距",
    controls: [["spacingMm", "双缝间距 d", "mm", 0.1, 0.5, 0.01], ["distanceM", "屏距 L", "m", 0.5, 3, 0.05], wavelength],
    window: [-20, 20], setup: slitSettings(slitDefaults), measure: "近轴纹距",
    formula: "I/Iₘₐₓ = cos²(πΔℓ/λ)　·　Δx ≈ λL/d",
    explanation: "两条理想窄缝是等强同相的相干光源。用两条实际路程之差 Δℓ 计算光强，忽略单缝包络。近轴处，光程差每改变一个波长就出现下一条亮纹。",
    task: "保持波长和屏距，缝距从 0.25 增至 0.50 mm，近轴纹距会怎样？", options: ["翻倍", "减半", "不变"], correct: 1,
    why: "同样的屏上位移会产生约两倍的光程差，因此相邻亮纹距离减半。试着保留原曲线再调整缝距。",
  },
  slit: {
    intro: "收窄狭缝，找出中央亮纹两侧的第一暗纹。", action: "调节缝宽",
    controls: [["widthMm", "单缝宽度 a", "mm", 0.05, 0.35, 0.005], wavelength],
    window: [-9, 9], setup: {}, measure: "中央亮纹宽度",
    formula: "I/I₀ = (sin β / β)²　·　β = πa sin θ / λ",
    explanation: "远场中，缝内不同位置发出的波相互叠加。两侧第一暗纹满足 a sin θ = ±λ。中央亮纹宽度取这两个暗纹之间的距离，近轴时约是侧边亮纹宽度的两倍。",
    task: "固定波长，将缝宽减半，中央亮纹宽度怎样变化？", options: ["翻倍", "减半", "不变"], correct: 0,
    why: "第一暗纹的坐标为 ±λf/a。缝越窄，第一个相消方向离光轴越远。这里按各自中心强度归一化，不能用峰高比较总通光量。",
  },
  aperture: {
    intro: "改变光阑直径，观察艾里斑和外侧暗环。", action: "开合光阑",
    controls: [["widthMm", "圆孔直径 D", "mm", 0.08, 0.4, 0.005], wavelength],
    window: [-7, 7], setup: { widthMm: 0.19, wavelengthNm: 490 }, measure: "第一暗环半径",
    formula: "I/I₀ = [2J₁(u)/u]²　·　u = πD sin θ / λ",
    explanation: "均匀照明的理想圆孔形成艾里图样。J₁ 是一阶贝塞尔函数，第一零点约为 3.8317，对应暗环半径约 1.22λf/D。望远镜口径越大，衍射极限下越能分开相近的星点。",
    task: "同样的波长，增大孔径会让第一暗环怎样变化？", options: ["扩大", "不变", "缩小"], correct: 2,
    why: "第一暗环对应固定的 u。增大 D，需要更小的衍射角才能达到同一个零点。",
  },
  grating: {
    intro: "增加透光缝数，比较主峰宽度和位置。", action: "改变缝数",
    controls: [["slitCount", "透光缝数 N", "条", 2, 12, 1], ["spacingMm", "光栅常数 d", "mm", 0.05, 0.15, 0.005], ["duty", "缝宽比 a/d", "", 0.1, 0.7, 0.05], wavelength],
    window: [-11, 11], setup: { spacingMm: 0.1, wavelengthNm: 580, duty: 0.5 }, measure: "相邻级理论间距",
    formula: "I/I₀ = sinc²(β) · [sin(Nδ)/(N sin δ)]²",
    explanation: "δ = πd sin θ/λ，β = (a/d)δ，sinc β = sin β/β。等宽多缝在 d sin θ = mλ 方向同相。单缝包络会压低主峰，a/d = 0.5 时非零偶数级恰好缺失。",
    task: "只增加缝数，中央主峰将怎样变化？", options: ["变宽", "变窄", "中心偏移"], correct: 1,
    why: "中央峰两侧的第一零点在 ±λf/(Nd)。增大 N 时主峰变尖，光栅方程给出的各级方向不变。把缝宽比改为 0.25，二级亮纹会重新出现。",
  },
  polarizers: {
    intro: "拖动检偏片的透光轴，寻找完全消光的位置。", action: "转动检偏片",
    controls: [angle("检偏片角度 θ")], window: [0, 180], setup: {}, measure: "起偏后 / 入射",
    formula: "I₁ = I₀/2　·　I₂ = I₁ cos²θ",
    explanation: "理想起偏片让自然光变成线偏振光。检偏片只透过沿其透光轴的电场分量，振幅乘 cos θ，光强正比于振幅平方。这就是马吕斯定律。",
    task: "两片的透光轴相差 60°，末端剩下入射自然光的多少？", options: ["25%", "50%", "12.5%"], correct: 2,
    why: "第一片透过一半，再乘 cos²60° = 1/4，剩下 1/8。注意图中以入射自然光为基准。",
  },
  three: {
    intro: "首尾两片正交。旋转中间片，让光重新通过。", action: "转动中间片",
    controls: [angle("中间片角度 θ")], window: [0, 180], setup: {}, measure: "中间片后 / 入射",
    formula: "I₃/I₀ = ½ cos²θ sin²θ = ⅛ sin²(2θ)",
    explanation: "第一片和最后一片的透光轴相互垂直。中间片将透射光的偏振方向改为它自己的透光轴方向，光在最后一片上就可以有非零投影。",
    task: "中间片放在哪个角度时透光最多？", options: ["45°", "0°", "90°"], correct: 0,
    why: "45° 和 135° 时两次投影各保留一半光强，最终为入射自然光的 1/8。抽走中间片，正交的两片完全消光。",
  },
};

export const initial = (id: WaveKind): OpticalSettings => ({ ...base, ...lessons[id].setup });
// Single-variable trials for the prediction prompts. End points use the first
// dial's native units. Reflected-light trials use a monochromatic source.
export const trials: Record<WaveKind, [number, number]> = {
  newton: [0, 134], film: [80, 160], wedge: [100, 200], "double-slit": [0.25, 0.50],
  slit: [0.20, 0.10], aperture: [0.10, 0.20], grating: [3, 12], polarizers: [0, 60], three: [0, 45],
};
export const startProbe = (id: WaveKind) => id === "film" ? 4 : id === "wedge" ? 6 : 0;
export const pct = (fraction: number) => (fraction * 100).toFixed(2) + "%";
export const describe = (id: WaveKind, p: OpticalSettings) => lessons[id].controls.map(([key, label, unit]) =>
  key === "wavelengthNm" && p.rgb ? "三色合光" : label + " " + p[key] + unit
).join(" · ");
