import { statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { gaokaoSource, loadGaokaoProblem } from "./gaokaoSource";

const publicDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../public");

describe("高考专题的按题加载与原稿保真", () => {
  it("从目录进入任一题都能取得对应题干、参考答案和分步解析", async () => {
    expect(gaokaoSource.map(entry => entry.index)).toEqual(Array.from({ length: 22 }, (_, n) => n + 1));
    for (const entry of gaokaoSource) {
      const problem = await loadGaokaoProblem(entry.index);
      expect(problem).toMatchObject(entry);
      expect(problem.questionHtml).toContain("<p>");
      expect(problem.answerHtml).toMatch(/[①（]/u);
      expect(problem.solutionSteps.length).toBeGreaterThan(1);
      expect(problem.solutionSteps.every(step => step.includes("<p>"))).toBe(true);
    }
  });

  it("上海卷保留两个原题的答案，贵州教学改编使用与演示相同的题设", async () => {
    const shanghai = await loadGaokaoProblem(3);
    expect(shanghai.originalNo).toBe("第20—21题");
    expect(shanghai.answerHtml.match(/答案：/gu)).toHaveLength(2);
    expect(shanghai.solutionSteps).toHaveLength(4);

    const rail = await loadGaokaoProblem(18);
    expect(rail.title).toContain("教学改编");
    expect(rail.questionHtml).toContain("气垫轨道");
    expect(rail.questionHtml).toContain("0.50 kg");
    expect(rail.answerHtml).toContain("2.0 N");
    expect(rail.solutionSteps).toHaveLength(3);
  });

  it("保留原稿的数学结构、河南卷碰撞表格和所有配图", async () => {
    let formulaCount = 0;
    const imagePaths = new Set<string>();
    for (const entry of gaokaoSource) {
      const problem = await loadGaokaoProblem(entry.index);
      const markup = [problem.questionHtml, problem.answerHtml, ...problem.solutionSteps].join("");
      const mathElements = markup.match(/<math\b/gu)?.length ?? 0;
      expect(markup.match(/<\/math>/gu)?.length ?? 0).toBe(mathElements);
      formulaCount += mathElements;
      for (const [image] of markup.matchAll(/<img\b[^>]*>/gu)) {
        const src = image.match(/\bsrc="([^"]+)"/u)?.[1] ?? "";
        expect(src).toMatch(/^\.\/assets\/gaokao-2026\/image\d+\.png$/u);
        expect(statSync(resolve(publicDirectory, src)).isFile()).toBe(true);
        imagePaths.add(src);
      }
      if (entry.index === 1) {
        expect(problem.answerHtml).toContain("<mfrac>");
        expect(problem.answerHtml).toContain("<msqrt>");
      }
      if (entry.index === 13) {
        expect(problem.solutionSteps.join("").match(/<table\b/gu)).toHaveLength(2);
      }
    }
    // Counted directly from the 21 retained problems in the source DOCX.
    expect(formulaCount).toBe(1101);
    expect(imagePaths.size).toBe(40);
  });
});
