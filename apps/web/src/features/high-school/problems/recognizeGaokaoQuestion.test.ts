import { describe, expect, it } from "vitest";
import { gaokaoSource, loadGaokaoProblem } from "./gaokaoSource";
import { recognizeGaokaoQuestion, visibleQuestionText } from "./recognizeGaokaoQuestion";

describe("从粘贴的题目定位题库讲解", () => {
  it("完整题干、目录标题和卷名题号可逐一识别 22 组", async () => {
    for (const entry of gaokaoSource) {
      const source = await loadGaokaoProblem(entry.index);
      for (const input of [entry.title, `2026年${entry.paper}（原卷${entry.originalNo}）`]) {
        expect(await recognizeGaokaoQuestion(input)).toMatchObject({source: entry, kind: "catalog"});
      }
      const text = visibleQuestionText(source.questionHtml);
      expect(await recognizeGaokaoQuestion(text)).toMatchObject({source: entry, kind: "text", questionHtml: source.questionHtml});
    }
  });

  it("年份、题号和小问须与汇编一致，保留上海卷跨题编号", async () => {
    expect(await recognizeGaokaoQuestion("2026年高考物理山东卷第18题第2小问")).toMatchObject({source: {index: 6}, step: 2});
    expect(await recognizeGaokaoQuestion("上海卷第21题")).toMatchObject({source: {index: 3}, step: 4});
    expect(await recognizeGaokaoQuestion("上海卷第20题第3问")).toMatchObject({source: {index: 3}, step: 3});
    for (const wrong of ["2025年山东卷第18题", "山东卷第14题", "山东卷第18题第5问", "上海卷第20题第4问", "上海卷第21题第3问"]) {
      expect(await recognizeGaokaoQuestion(wrong)).toBeNull();
    }
  });

  it("局部原句、数值或方向有变只建议核对，不会自动套用参考答案", async () => {
    const source = await loadGaokaoProblem(6);
    const original = visibleQuestionText(source.questionHtml);
    for (const text of [original.slice(0, 80), original.replace("5B", "6B"), original.replace("负方向", "正方向"), original + "现改为负电荷"]) {
      expect(await recognizeGaokaoQuestion(text)).toMatchObject({kind: "related", source: {index: 6}});
    }
  });

  it("通用模型题和普通关键词交回现有的题型识别器", async () => {
    for (const input of ["", "带电粒子", "一个小球从高为2m的平台以8m/s的速度平抛，求落地时间和水平射程。", "轻弹簧劲度系数为20N/m，原长15cm，悬挂总质量100g并静止。"]) {
      expect(await recognizeGaokaoQuestion(input)).toBeNull();
    }
  });

  it("附带个人答案仍按题干识别，使用库内原题；答案中的题目引用不触发匹配", async () => {
    const source = await loadGaokaoProblem(6);
    const text = visibleQuestionText(source.questionHtml);
    expect(await recognizeGaokaoQuestion(text + "\n参考答案：随便填写的答案")).toMatchObject({kind: "text", source: {index: 6}, questionHtml: source.questionHtml});
    expect(await recognizeGaokaoQuestion("这是一道新题。\n参考答案：" + text)).toBeNull();
  });
});
