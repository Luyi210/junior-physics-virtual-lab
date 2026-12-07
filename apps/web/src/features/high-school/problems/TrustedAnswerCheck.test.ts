import { describe, expect, it } from "vitest";
import { compareReference, suppliedReading } from "./TrustedAnswerCheck";
import { evaluateProblem, parsePastedProblem, splitProvidedAnswer } from "./problemVisualization";

describe("用原题条件核对参考答案", () => {
  it("按明确标记分开题干和答案，避免用答案里的数补齐缺失的题设", () => {
    const example = "小球从高为2m的平台平抛。\n【参考答案】初速度为8m/s，落地时间 T=0.64 s。";
    expect(splitProvidedAnswer(example).question).not.toContain("8m/s");
    expect(parsePastedProblem(example).status).toBe("unsupported");
    expect(suppliedReading(splitProvidedAnswer(example).answer, "落地时间 T", "s")).toEqual({ raw:"0.64", unit:"s" });
    expect(suppliedReading("ΔL=49.0 mm；L=0.199 m", "伸长量 ΔL", "cm")).toEqual({ raw:"49.0", unit:"mm" });
    expect(suppliedReading("ΔL=49.0 mm；L=0.199 m", "弹簧总长 L", "cm")).toEqual({ raw:"0.199", unit:"m" });
    expect(suppliedReading("R=5 m/s", "水平射程 R", "m")).toBeUndefined();
    expect(suppliedReading("R=5 m；R=7 m", "水平射程 R", "m")).toBeUndefined();
  });
  it("按书写精度比较数值，能区分舍入和答案不符", () => {
    expect(compareReference("０.６", Math.sqrt(4 / 9.8))?.matches).toBe(true);
    expect(compareReference("0.60", Math.sqrt(4 / 9.8))?.matches).toBe(false);
    expect(compareReference("0.64", Math.sqrt(4 / 9.8))?.matches).toBe(true);
    for (const raw of ["", "0.64 m", "2/3", "NaN", "−1"]) expect(compareReference(raw, 1)).toBeNull();
  });
  it.each([9.8, 9.81, 10])("轨迹、弹力和校对读数使用题设 g=%s", g => {
    const ball = parsePastedProblem(`小球从高为2m的平台以8m/s的速度平抛，取g=${g}m/s²，求落地时间。`);
    const load = parsePastedProblem(`弹簧原长15cm，劲度系数为20N/m，挂上质量为0.1kg的物体，g取${g}，求伸长量。`);
    if (ball.status !== "matched" || load.status !== "matched") throw new Error("题干应当可识别");
    const landing = evaluateProblem("projectile", ball.parameters, Math.sqrt(4 / g));
    expect(landing.y).toBeCloseTo(0);
    expect(landing.range).toBeCloseTo(8 * Math.sqrt(4 / g));
    expect(evaluateProblem("spring", load.parameters).extension).toBeCloseTo(.1 * g / 20);
  });
  it("不以默认 g 代替不同的重力条件", () => {
    expect(parsePastedProblem("小球从高为2m的平台以8m/s的速度平抛，取g=1.6m/s²，求落地时间。").status).toBe("unsupported");
  });
});
