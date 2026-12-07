import type { Activity, CoreConcept } from "./activity";

export async function loadActivities(group: number): Promise<readonly Activity[]> {
  if (group <= 8) return (await import("./first")).first[group];
  if (group <= 15) return (await import("./middle")).middle[group];
  return (await import("./last")).last[group];
}

// The Shandong lesson has its own calibrated two-particle simulator.
export const fieldConcepts: readonly CoreConcept[] = [
  { title: "速度选择与洛伦兹力", law: "直线通过选择器时 qE = qvB₀。进入单一磁场后，qvB₁ = mv²/r。", condition: "电场、磁场和速度两两垂直；在选择器中两力反向，在Ⅰ区只有磁力提供向心力。", application: "分别画两个区域的受力。选择器给出 B₀ = E/v；Ⅰ区轨道由 (−h, h) 转至 O，半径为 h，故 B₁ = mv/(qh)。" },
  { title: "匀强磁场中的回旋时间", law: "角速度 ω = |q|B/m，每段用时由转角除以角速度得到。", condition: "每一段内磁场均匀、速度与磁场垂直。进入另一磁区时须换成当地的 B 值。", application: "O 到 P 走下、上、下三个半圆。分别用 5B、12B、5B 计算半周期，相加得 29πm/(60qB)。" },
  { title: "两粒子相遇的时空条件", law: "相遇要求位置相同、时刻相同；本题还要求两速度都沿 +y。", condition: "仅统计向上穿轴的时刻，b 的计时要加上它比 a 晚出发的时间。", application: "先用质量比比较两条轨迹的半径，再比较过轴时刻。M/m = 17/10 时，a 第 9 次和 b 第 5 次向上穿轴重合。" }
];
