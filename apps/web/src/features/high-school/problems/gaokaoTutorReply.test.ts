import { describe, expect, it } from "vitest";
import { gaokaoSource, loadGaokaoProblem } from "./gaokaoSource";
import { gaokaoSubquestionHint } from "./gaokaoSubquestionHints";
import { reviewedStep } from "./paperCorrections";
import { reviewedAnswer } from "./paperAnswers";
import { newTutorProgress, respondToStudyQuestion } from "./gaokaoTutorReply";

describe("题库解题助手", () => {
  it("每个解析段都有自己的一条提示，可以先思考再看推导", async () => {
    let count = 0;
    for (const entry of gaokaoSource) {
      const source = await loadGaokaoProblem(entry.index);
      for (const [index] of source.solutionSteps.entries()) {
        const { reply } = respondToStudyQuestion(source, `第${index + 1}问怎么入手`, newTutorProgress, "question");
        const hint = gaokaoSubquestionHint(source.index, index);
        expect(hint.length).toBeGreaterThan(5);
        expect(reply.text).toContain(hint);
        expect(reply.source).toBeUndefined();
        ++count;
      }
    }
    expect(count).toBe(65);
  });
  it("连续提示和连续解析分别推进，上海原卷第21题跳至正确段落", async () => {
    const s = await loadGaokaoProblem(3);
    const first = respondToStudyQuestion(s, "不给答案，给点提示", newTutorProgress, "question");
    const second = respondToStudyQuestion(s, "继续", first.progress, "question");
    expect(second.progress.hints).toBe(2);
    expect(second.reply.source).toBeUndefined();
    const result = respondToStudyQuestion(s, "看解析", second.progress, "solution");
    expect(result.reply.source?.html).toBe(s.solutionSteps[0]);
    expect(respondToStudyQuestion(s, "继续", result.progress, "solution").reply.source?.html).toBe(s.solutionSteps[1]);
    expect(respondToStudyQuestion(s, "原卷第21题怎么推导", newTutorProgress, "scene").reply.source?.html).toBe(reviewedStep(s, 3));
    expect(respondToStudyQuestion(s, "第8问", newTutorProgress, "scene").reply.text).toContain("共有 4 段");
  });
  it("助手讲解与讲解板使用同一版物理校订，并保留未校订段落的原始公式", async () => {
    const pendulum = await loadGaokaoProblem(8);
    const pendulumReply = respondToStudyQuestion(pendulum, "第三问怎么推导", newTutorProgress, "solution").reply;
    expect(pendulumReply.source?.html).toBe(reviewedStep(pendulum, 2));
    expect(pendulumReply.source?.html).toContain("碰板释放的一瞬张力为零");
    expect(reviewedStep(pendulum, 1)).toBe(pendulum.solutionSteps[1]);
    const resistance = await loadGaokaoProblem(15);
    const finalAnswer = respondToStudyQuestion(resistance, "参考答案", newTutorProgress, "solution").reply;
    expect(finalAnswer.source?.html).toBe(reviewedAnswer(resistance));
    expect(finalAnswer.source?.html).not.toBe(resistance.answerHtml);
  });
  it("采用本组图文与公式并区分物理滑块和界面操作", async () => {
    const s = await loadGaokaoProblem(18);
    const ask = (question:string) => respondToStudyQuestion(s, question, newTutorProgress, "scene").reply;
    expect(ask("读题").source?.html).toBe(s.questionHtml);
    expect(ask("不用提示，给我答案").source?.html).toBe(s.answerHtml);
    expect(ask("这个滑块的冲量和作用时间是什么关系").text).not.toContain("这段演示");
    expect(ask("怎么调节滑块").text).toContain("这段演示");
    for (const difficulty of ["没学会","不会了","没明白","没看懂"]) expect(ask(difficulty).state).toBe("hint");
    expect(ask("我明白了").state).toBe("celebrate");
    expect(ask("夏天有几个月").text).toMatch(/还没定位/);
  });
});
