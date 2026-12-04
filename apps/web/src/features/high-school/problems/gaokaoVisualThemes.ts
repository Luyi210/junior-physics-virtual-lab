// Use high-luminance inks on the dark figures. Line styles and particle shapes
// distinguish series at the same time as hue, including on monochrome displays.
const colors = {
  water: "#76e1da",
  copper: "#ffb475",
  iris: "#bfadff",
  ice: "#8dc9ff",
  gold: "#f4cd79"
} as const;
type Inks = readonly [string, string, string];
type TopicId = "induction" | "mechanics" | "electric" | "particles" | "fluid";
interface GaokaoVisualTheme {
  id: TopicId;
  label: string;
  accent: string;
  series: Inks;
}
const field: GaokaoVisualTheme = {
  id: "induction", label: "电磁感应", accent: colors.water, series: [colors.water, colors.copper, colors.iris]
};
const force: GaokaoVisualTheme = {
  id: "mechanics", label: "力与运动", accent: colors.copper, series: [colors.copper, colors.ice, colors.iris]
};
const particle: GaokaoVisualTheme = {
  id: "particles", label: "粒子探测", accent: colors.iris, series: [colors.iris, colors.gold, colors.water]
};
const electric: GaokaoVisualTheme = {
  id: "electric", label: "电场与运动", accent: colors.ice, series: [colors.ice, colors.copper, colors.water]
};
const topics: Record<number, GaokaoVisualTheme> = {
  1: field,
  2: { ...particle, label: "碰撞与能量" },
  3: field,
  4: force,
  5: { ...field, label: "电流与磁场" },
  6: { ...particle, label: "带电粒子运动" },
  7: electric,
  8: electric,
  9: { ...force, label: "功与能" },
  10: force,
  11: force,
  12: particle,
  13: force,
  14: particle,
  15: { ...field, series: [colors.copper, colors.water, colors.iris] },
  16: { ...particle, label: "带电粒子运动" },
  17: force,
  18: { ...force, label: "动量与冲量" },
  19: { ...field, label: "电流与磁场" },
  20: { id: "fluid", label: "电磁流体", accent: colors.ice, series: [colors.ice, colors.water, colors.copper] },
  21: particle,
  22: { ...electric, label: "电场偏转" }
};

export function gaokaoVisualTheme(index: number): GaokaoVisualTheme {
  return topics[index] ?? force;
}
