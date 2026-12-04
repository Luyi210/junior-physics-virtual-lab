import { describe, expect, it } from "vitest";
import { fieldWidthInSides, inductionAtSpeed, lastSpeed } from "./nationalInductionModel";

describe("全国卷线框过磁场", () => {
  it("PQ 起步时电流为零，完全进入后磁通量不再变化，穿出时电流反向", () => {
    expect(inductionAtSpeed(0)).toMatchObject({ current: "零", overlap: 0, pull: 1 });
    expect(inductionAtSpeed(.5)).toMatchObject({ phase: "enter", current: "逆时针", overlap: .25, pull: 2 });
    expect(inductionAtSpeed(1)).toMatchObject({ phase: "inside", overlap: 1, pull: 1 });
    expect(inductionAtSpeed(2.5)).toMatchObject({ phase: "leave", current: "顺时针", overlap: 1, pull: 6 });
    expect(inductionAtSpeed(lastSpeed).overlap).toBeCloseTo(0, 10);
    expect(inductionAtSpeed(lastSpeed).pull).toBeCloseTo(1 + Math.sqrt(29), 10);
  });

  it("末端位移跨过磁区和一个边长，两段安培力积分还原参考冲量", () => {
    expect(inductionAtSpeed(lastSpeed).distance).toBeCloseTo(fieldWidthInSides + 1, 10);
    let impulse = 0;
    for (const [start, end] of [[0,1],[1,2.5],[2.5,lastSpeed]] as const) {
      const midpoint = (start + end) / 2;
      impulse += (inductionAtSpeed(midpoint).pull - 1) * (end - start);
    }
    expect(impulse).toBeCloseTo(2, 10); // In units of m v₀.
  });
});
