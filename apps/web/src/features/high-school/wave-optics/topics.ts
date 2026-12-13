import type { WaveKind } from "@physics-lab/physics/high-school/waveOptics";

export const families = ["干涉", "衍射", "偏振"] as const;
export const opticsPath = "/high-school/wave-optics";
export const topics = [
  { id: "newton", family: "干涉", title: "牛顿环", keywords: "薄膜 空气膜 曲率半径 等厚 暗环" },
  { id: "film", family: "干涉", title: "肥皂膜干涉", keywords: "薄膜 等厚 彩色 膜厚" },
  { id: "wedge", family: "干涉", title: "空气劈尖", keywords: "薄膜 等厚 楔形 条纹间距 劈尖角" },
  { id: "double-slit", family: "干涉", title: "双缝干涉", keywords: "杨氏 双缝间距 光程差 波长" },
  { id: "slit", family: "衍射", title: "单缝衍射", keywords: "缝宽 中央亮纹 暗纹" },
  { id: "aperture", family: "衍射", title: "圆孔衍射", keywords: "艾里斑 爱里斑 Airy 孔径 分辨率" },
  { id: "grating", family: "衍射", title: "光栅衍射", keywords: "多缝干涉 缺级 缝数 光栅常数" },
  { id: "polarizers", family: "偏振", title: "双偏振片", keywords: "光的偏振 马吕斯定律 消光 检偏器 透光轴" },
  { id: "three", family: "偏振", title: "三偏振片", keywords: "光的偏振 马吕斯定律 正交偏振片 中间片" },
] as const satisfies readonly {id: WaveKind; family: string; title: string; keywords: string}[];
export type Topic = (typeof topics)[number];
export const extensions = topics.filter(item => item.id !== "double-slit");
export function matchesOptics(item: Topic, terms: string[]) {
  const words = ["光学 波动光学 选择性必修第一册", item.title, "光的" + item.family, item.keywords].join(" ").toLowerCase();
  return terms.every(term => words.includes(term));
}
