import type { CapybaraState } from "./capybaraPortraits";
import { gaokaoSubquestionHint } from "./gaokaoSubquestionHints";
import { reviewedStep } from "./paperCorrections";
import { reviewedAnswer } from "./paperAnswers";
import { gaokaoSceneModel } from "./gaokaoSceneModels";
import type { GaokaoSourceProblem } from "./gaokaoSource";
import { getGaokaoTutorPrompts } from "@physics-lab/knowledge/gaokao-tutor";

export type StudyView = "scene" | "question" | "solution";
export interface TutorProgress { hints: number; step: number; mode: "hint" | "solution" }
export const newTutorProgress: TutorProgress = { hints: 0, step: -1, mode: "hint" };
export type StudyResponse = {
  state: CapybaraState;
  text: string;
  source?: { title: string; html: string; expanded?: boolean };
};
interface Turn { reply: StudyResponse; progress: TutorProgress }

const numberWords: Record<string, number> = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
export function gaokaoTutorStep(input: string, index: number) {
  const text = input.normalize("NFKC").replace(/\s+/gu, "");
  if (index === 3 && /(?:原卷)?第?21题/u.test(text)) return 3;
  const part = /第?([一二两三四五六七八九]|\d{1,2})(?:小问|问|步|段)/u.exec(text)?.[1] ?? /[（(]([1-9])[）)]/u.exec(text)?.[1];
  return part ? (numberWords[part] ?? Number(part)) - 1 : null;
}

export function respondToStudyQuestion(source: GaokaoSourceProblem, input: string, progress: TutorProgress, view: StudyView): Turn {
  const message = input.normalize("NFKC").replace(/\s+/gu, "");
  const prompts = getGaokaoTutorPrompts(source.index);
  const model = gaokaoSceneModel(source.index);
  const step = gaokaoTutorStep(message, source.index);
  const reply = (state: CapybaraState, text: string, extra?: StudyResponse["source"]): Turn => ({ reply: { state, text, source: extra }, progress });
  const later = /下一步|下一段|继续|再来/u.test(message);
  const wantsAnswer = /(?:不用|不要|不需要).{0,2}提示/u.test(message) && /答案|结果|解析/u.test(message);
  const hintOnly = !wantsAnswer && /提示|怎么入手|如何入手|一点思路|先别.{0,5}(答案|结果)|不(?:要|用|给).{0,5}(答案|结果)|不剧透/u.test(message);
  const askedForSolution = /解法|解析|推导|解答|步骤|怎么算|怎么做|怎么求|怎么解/u.test(message);
  if (step !== null && (step < 0 || step >= source.solutionSteps.length)) {
    return reply("read", `这组参考解析共有 ${source.solutionSteps.length} 段。你可以问“第 1 段怎么推导”，也可以先看题干里的小问。`, { title: "本组题干与配图", html: source.questionHtml });
  }
  if (/读题|题干|题意|已知|条件|求什么|看不懂题/u.test(message) && !askedForSolution && !hintOnly) {
    return reply("read", prompts.read, { title: "展开本组题干与配图", html: source.questionHtml });
  }
  if (/动画|场景|曲线|拖动滑块|调节滑块|拖动滑杆|坐标轴|怎么操作|观察什么/u.test(message) && !askedForSolution && !hintOnly) {
    return reply("think", model ? `在“全程讲解”的步骤菜单选择“${model.title}”这段演示。切到“自由探索”可以调节${model.xLabel}，再看${model.yLabel}如何变化。${model.scope}` : "先在“全程讲解”点播放，跟着镜头看电流和拉力如何对应。想自己试时，切到“自由探索”，把线框停在刚进入、完全进入和即将离开三个位置。每次先判断线框内的磁通量在怎样变化，再看感应电流和拉力曲线。一个位置可以停下来反复比较。");
  }
  if (hintOnly || (later && progress.mode === "hint")) {
    if (step !== null) return { reply: { state: "hint", text: `第 ${step + 1} 段可以从这里入手。${gaokaoSubquestionHint(source.index, step)}` }, progress: { ...progress, mode: "hint" } };
    const hints = [prompts.think, prompts.hint, model?.equation ?? "有电流时，先写 E = Bℓv，再由 I = E/R 和 F安 = BIℓ 把速度与阻力联系起来。"];
    if (progress.hints >= hints.length) return reply("think", "这组三条提示已经看完。你可以指定一小问，例如“第 2 问给个提示”，或点“看解析”核对推导。");
    return { reply: { state: "hint", text: `提示 ${progress.hints + 1} / ${hints.length}　${hints[progress.hints]}` }, progress: { ...progress, hints: progress.hints + 1, mode: "hint" } };
  }
  if (/参考答案|答案|最终结果/u.test(message) && !askedForSolution && step === null) {
    return reply("explain", "可以对照参考答案，重点核对单位、方向和适用条件。", { title: "本组参考答案", html: reviewedAnswer(source), expanded: true });
  }
  if (askedForSolution || step !== null || (later && progress.mode === "solution")) {
    const next = step ?? progress.step + 1;
    if (next >= source.solutionSteps.length) return reply("celebrate", "本组参考解析已经看完。把关键方程盖住试着复述，再回到动态场景核对其中一个结论。");
    const label = source.index === 3 && next === 3 ? "上海卷原卷第 21 题" : `参考解析 ${next + 1} / ${source.solutionSteps.length}`;
    return { reply: { state: "explain", text: label, source: { title: "查看这段推导", html: reviewedStep(source, next), expanded: true } }, progress: { ...progress, step: next, mode: "solution" } };
  }
  if (/公式|关系式|列式|方程/u.test(message)) return reply("explain", model ? `当前场景采用 ${model.equation}。${model.scope}` : "先用 Φ = BS 判断磁通量是否变化。只有一边切割时，再用 E = Bℓv、I = E/R 和 F安 = BIℓ 求安培力。整个线框都在匀强磁场内时，感应电流为零。");
  if (/(?:没|不|没有|还没).{0,2}(?:会|明白|懂|理解|做完)/u.test(message)) return reply("hint", prompts.terms.some(term => message.includes(term)) ? prompts.hint : prompts.think);
  if (/会了|明白了|懂了|做完了|谢谢/u.test(message)) return reply("celebrate", `试着合上解析，用自己的话回答这个问题。${prompts.think}`);
  if (/对不对|对吗|检查|核对/u.test(message)) return reply("think", "把你的方程、单位和方向与参考推导逐项核对。告诉我“第几问的解析”，我可以调出相应步骤。");
  if (prompts.terms.some(term => message.includes(term))) return reply("think", prompts.hint);
  if (/入手|思路|不会|没思路|卡住/u.test(message)) return reply("think", prompts.think);
  const example = view === "scene" ? "动画该观察什么" : view === "question" ? "题目有哪些已知条件" : "第 1 段怎么推导";
  return reply("think", `我还没定位到你问的这一步。可以说“${example}”，或写出你卡住的小问编号。`);
}

// Preserve the grouping of Word fractions and powers when providing text to the tutor.
function readableNode(node: Node): string {
  const parts = Array.from(node.childNodes, readableNode);
  const tag = node.nodeName.toLowerCase();
  if (node.nodeType === 3) return node.nodeValue ?? "";
  if (tag === "img") return "[题图]";
  if (tag === "mfrac") return `(${parts[0]})/(${parts[1]})`;
  if (tag === "msup") return `(${parts[0]})^(${parts[1]})`;
  if (tag === "msub") return `${parts[0]}_(${parts[1]})`;
  if (tag === "msubsup") return `${parts[0]}_(${parts[1]})^(${parts[2]})`;
  if (tag === "msqrt") return `√(${parts.join("")})`;
  return parts.join("") + (tag === "p" || tag === "tr" ? "\n" : "");
}
export function studyNetworkQuestion(source: GaokaoSourceProblem, question: string, view: StudyView) {
  const prompts = getGaokaoTutorPrompts(source.index);
  const stem = new DOMParser().parseFromString(source.questionHtml, "text/html");
  const text = readableNode(stem.body).replace(/\s+/gu, " ").trim();
  const model = gaokaoSceneModel(source.index);
  const context = [
    `高考动态题库第 ${source.index} 组，${source.paper}${source.originalNo}，${source.title}。`,
    `当前页是${studyViewNames[view]}。${prompts.read}`,
    `场景关系式：${model?.equation ?? "切割时 E=Bℓv，I=E/R，F安=BIℓ；整个线框在场内时磁通量恒定。"}`,
    "请依据所给题意解释物理过程，说明所选系统、阶段和适用条件。不要假设看到了学生操作或题图；信息不足时指出需补充的条件。"
  ].join("\n");
  const ending = `\n学生问题：${question.trim().slice(0, 700)}`;
  const prefix = `${context}\n题干摘录：`;
  const remaining = Math.max(0, 1600 - prefix.length - ending.length);
  const excerpt = text.length > remaining ? text.slice(0, Math.max(0, remaining - 1)) + "…" : text;
  return prefix + excerpt + ending;
}
export const studyViewNames: Record<StudyView,string> = { scene: "动态场景", question: "题干与配图", solution: "答案与解析" };
