import { describe, expect, it } from "vitest";
import { buildPaperShots, splitPaperQuestion } from "./GaokaoPaperFilm";
import { gaokaoSource, loadGaokaoProblem } from "./gaokaoSource";
import { gaokaoSubquestionHint } from "./gaokaoSubquestionHints";

const compact = (richText: string) => richText.replace(/>\s+</gu, "><").trim();

describe("高考题的逐问放映顺序", () => {
  it("每段参考解答均可从板书逐块还原，分式、题图和表格没有丢失", async () => {
    for (const entry of gaokaoSource.slice(1)) {
      const source = await loadGaokaoProblem(entry.index);
      const shots = buildPaperShots(source);
      const original = splitPaperQuestion(source);
      expect(original.questions).toHaveLength(source.solutionSteps.length);
      expect(compact(original.stem + original.questions.join(""))).toBe(compact(source.questionHtml));
      expect(shots.slice(0, 2).map(shot => shot.kind)).toEqual(["intro", "model"]);
      expect(new Set(shots.map(shot => shot.id)).size).toBe(shots.length);
      const boards = shots.filter(shot => shot.kind === "derivation");
      for (const [step, html] of source.solutionSteps.entries()) {
        const pages = boards.filter(shot => shot.step === step);
        expect(pages.length).toBeGreaterThan(0);
        expect(pages[0].title).toBeTruthy();
        expect(gaokaoSubquestionHint(entry.index, step)).not.toContain("先圈出这一问要求");
        expect(pages.map(shot => shot.page)).toEqual(pages.map((_, i) => i));
        expect(compact(pages.flatMap(page => page.blocks).join(""))).toBe(compact(html));
        for (const page of pages) {
          expect(page.blocks.length).toBeLessThanOrEqual(4);
          expect(page.weights).toHaveLength(page.blocks.length);
          expect(page.duration).toBeGreaterThan(page.weights.reduce((a, b) => a + b, 0));
        }
      }
    }
  });

  it("保留上海卷两个原题号，并把含碰撞表格的长解按阅读节奏拆开", async () => {
    const shanghai = buildPaperShots(await loadGaokaoProblem(3));
    expect(shanghai.at(-1)?.group).toMatch(/原卷第 21 题/);
    const henan = buildPaperShots(await loadGaokaoProblem(13)).filter(shot => shot.kind === "derivation");
    const tables = henan.flatMap(page => page.blocks).filter(block => block.startsWith("<table"));
    expect(tables).toHaveLength(2);
    expect(tables.every(table => table.endsWith("</table>"))).toBe(true);
    expect(henan.filter(page => page.step === 2).length).toBeGreaterThan(1);
  });
});
