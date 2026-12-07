import { describe, expect, it } from "vitest";
import { buildPaperShots } from "./GaokaoPaperFilm";
import { gaokaoSource, loadGaokaoProblem } from "./gaokaoSource";
import { inductionLesson } from "./inductionLesson";
import { firstShotForStep, subquestionAnswers, subquestionName } from "./lessonAnswers";
import { reviewedAnswer } from "./paperAnswers";

describe("从每个参考答案定位动态推导", () => {
  it("65 个小问各有完整答案，与该问第一个镜头对应，所有 MathML 和原图都保留", async () => {
    let count = 0;
    const mathAndImages = (html: string) => html.match(/<math\b[\s\S]*?<\/math>|<img\b[^>]*>/gu) ?? [];
    for (const { index } of gaokaoSource) {
      const source = await loadGaokaoProblem(index);
      const answers = subquestionAnswers(source);
      expect(answers, String(index)).toHaveLength(source.solutionSteps.length);
      expect(mathAndImages(answers.join(""))).toEqual(mathAndImages(reviewedAnswer(source)));
      const shots = index === 1 ? inductionLesson : buildPaperShots(source);
      for (const [step, answer] of answers.entries()) {
        count++;
        expect(answer).toMatch(/^<p>[\s\S]+<\/p>$/u);
        const first = shots.find(shot => shot.group.split(" · 板书")[0] === subquestionName(index, step));
        expect(first?.id).toBe(firstShotForStep(index, step));
      }
    }
    expect(count).toBe(65);
  });

  it("保留上海卷第二十题③选择和第二十一题计算结果", async () => {
    const answers = subquestionAnswers(await loadGaokaoProblem(3));
    expect(answers[2]).toBe("<p>D</p>");
    expect(answers[3]).toContain("<mi>a</mi>");
  });

  it("临界轨迹的两种计数约定只显示在对应的小问", async () => {
    const answers = subquestionAnswers(await loadGaokaoProblem(22));
    expect(answers[2]).toContain("相切");
    expect(answers.slice(0, 2).join("")).not.toContain("相切");
  });
});
