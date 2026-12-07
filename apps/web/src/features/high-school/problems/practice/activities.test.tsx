import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { gaokaoSource, loadGaokaoProblem } from "../gaokaoSource";
import { subquestionAnswers } from "../lessonAnswers";
import { fieldConcepts, loadActivities } from "./loadActivity";

describe("逐问互动与汇编解析", () => {
  it("按动量定理核对气垫轨道上三问的实际读数", async () => {
    const [momentum, force, speed] = await loadActivities(18);
    expect(momentum.frame(1, null).reading).toContain("Δp=1 kg·m/s");
    expect(force.frame(.5, null).reading).toContain("累计冲量=0.5 N·s");
    expect(speed.frame(1, null).reading).toContain("v=1 m/s");
  });

  it("电阻的折点与相切点各计两个匀速解，两者之间有三个", async () => {
    const exercise = (await loadActivities(15))[2];
    expect([0, .5, 1].map(t => exercise.frame(t, null).reading.match(/(\d+) 个交点/u)?.[1]))
      .toEqual(["2", "3", "2"]);
  });

  it("接触上板被吸收时，分别核验擦板与两入射角合并的两侧", async () => {
    const exercise = (await loadActivities(22))[2];
    expect([.249, .25, .251, .749, .75, .751].map(t =>
      exercise.frame(t, null).reading.match(/落点 (\d+) 个/u)?.[1]
    )).toEqual(["1", "1", "2", "2", "1", "0"]);
  });

  it.each(gaokaoSource)("第 $index 组每一问都有完整的互动和本题知识", async ({ index }) => {
    const source = await loadGaokaoProblem(index);
    const answers = subquestionAnswers(source);
    expect(answers).toHaveLength(source.solutionSteps.length);
    const activities = index === 6 ? [] : await loadActivities(index);
    const concepts = index === 6 ? fieldConcepts : activities.map(item => item.concept);
    expect(concepts).toHaveLength(answers.length);
    for (const concept of concepts) {
      for (const part of [concept.title, concept.law, concept.condition, concept.application]) {
        expect(part.trim()).not.toBe("");
      }
    }
    for (const item of activities) {
      expect(item.prompt.trim()).not.toBe("");
      expect(item.options.length).toBeGreaterThanOrEqual(3);
      expect(item.options.filter(option => option.correct)).toHaveLength(1);
      expect(item.options.every(option => option.label.trim() && option.hint.trim())).toBe(true);
      expect(new Set(item.options.map(option => option.hint)).size).toBe(item.options.length);
      expect(new Set(item.options.map(option => option.label)).size).toBe(item.options.length);
      expect(new Set(item.stops).size).toBe(3);
      for (const choice of [null, ...item.options.keys()]) {
        const shots = [0, .25, .5, .75, 1].map(t => {
          const { drawing, reading, why } = item.frame(t, choice);
          const svg = renderToStaticMarkup(<svg>{drawing}</svg>);
          expect(svg, item.prompt).toMatch(/<(?:path|line|circle|rect|polygon|polyline|ellipse)\b/u);
          expect(svg, item.prompt).not.toMatch(/="[^"]*(?:NaN|Infinity|undefined)[^"]*"/u);
          expect(reading.trim()).not.toBe("");
          expect(why.trim()).not.toBe("");
          return svg;
        });
        expect(new Set(shots).size, item.prompt).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
