import { describe, expect, it } from "vitest";
import { inductionLesson } from "./inductionLesson";
import { fieldWidthInSides, inductionAtSpeed, lastSpeed } from "./nationalInductionModel";

function shot(id: (typeof inductionLesson)[number]["id"]) {
  return inductionLesson.find(scene => scene.id === id)!;
}

describe("全国卷线框全程讲解", () => {
  it("为三问提供可播放镜头，板书有依据、方程和结果", () => {
    expect([...new Set(inductionLesson.map(scene => scene.group))]).toEqual(["读图", "第 1 问", "第 2 问", "第 3 问"]);
    expect(new Set(inductionLesson.map(scene => scene.id)).size).toBe(inductionLesson.length);
    for (const scene of inductionLesson) {
      expect(scene.duration).toBeGreaterThan(0);
      expect(scene.speedFrom).toBeGreaterThanOrEqual(0);
      expect(scene.speedFrom).toBeLessThan(scene.speedTo);
      expect(scene.speedTo).toBeLessThanOrEqual(lastSpeed);
      expect(scene.steps.every(line => line.trim().length > 0)).toBe(true);
    }
  });

  it("区分同一边界处的左极限和新阶段，且几何镜头端点满足原题位移", () => {
    const before = inductionAtSpeed(shot("slope").speedTo);
    const after = inductionAtSpeed(shot("acceleration").speedFrom);
    expect(before.current).toBe("逆时针");
    expect(before.pull).toBeCloseTo(3, 5);
    expect(after).toMatchObject({ current: "零", pull: 1 });
    expect(inductionAtSpeed(shot("side").speedTo).distance).toBe(1);
    const atUpperEdge = inductionAtSpeed(shot("width").speedTo);
    expect(atUpperEdge).toMatchObject({ distance: fieldWidthInSides, pull: 6, current: "顺时针" });
    const beforeExit = inductionAtSpeed(shot("peak").speedTo);
    expect(beforeExit.distance - atUpperEdge.distance).toBeCloseTo(1, 12);
    expect(beforeExit.pull).toBeCloseTo(1 + Math.sqrt(29), 12);
  });

  it("两块阴影分别给出 mv₀ 的冲量，方向始终与运动相反", () => {
    const mass = 0.24, initialForce = 0.36, referenceSpeed = 0.75;
    const acceleration = initialForce / mass;
    // On either sloping segment the midpoint value is the exact mean force.
    for (const id of ["impulse-entry", "impulse-exit"] as const) {
      const { speedFrom, speedTo } = shot(id);
      const meanSpeed = (speedFrom + speedTo) / 2;
      const forceAlongMotion = (1 - inductionAtSpeed(meanSpeed).pull) * initialForce;
      const elapsedTime = (speedTo - speedFrom) * referenceSpeed / acceleration;
      expect(forceAlongMotion * elapsedTime).toBeCloseTo(-mass * referenceSpeed, 5);
    }
  });
});
