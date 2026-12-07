import { describe, expect, it } from "vitest";
import { mapPhysicsProblemToExperiment } from "./problemMapper";

describe("欧姆定律装置参数", () => {
  it("为单电阻题提取实际使用的电压和电阻", () => {
    expect(mapPhysicsProblemToExperiment("根据欧姆定律，电阻为10 Ω，电压为6 V，求电流", "junior")).toMatchObject({
      experimentId: "circuit-ohm",
      labParameterPatch: { voltage: 6, resistance: 10 }
    });
  });

  it("将千欧换算为欧姆，保留题给数值", () => {
    const mapping = mapPhysicsProblemToExperiment("题目：电阻为1.2 kΩ，电压为6伏，求电流", "junior");
    expect(mapping?.labParameterPatch).toEqual({ voltage: 6, resistance: 1200 });
  });

  it("不给多支路电路生成单电阻参数", () => {
    const mapping = mapPhysicsProblemToExperiment("两个电阻并联，总电阻为10 Ω，电压为6 V，求干路电流", "junior");
    expect(mapping?.experimentId).toBe("circuit-ohm");
    expect(mapping?.labParameterPatch).toBeUndefined();
  });
});
