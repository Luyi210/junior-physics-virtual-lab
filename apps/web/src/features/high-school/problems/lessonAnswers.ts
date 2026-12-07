import type { GaokaoSourceProblem } from "./gaokaoSource";
import { reviewedAnswer } from "./paperAnswers";
import { sourceBlocks } from "./paperCorrections";

export function subquestionName(index: number, step: number) {
  if (index === 3) return step === 3 ? "原卷第 21 题" : `原卷第 20 题 · 第 ${step + 1} 问`;
  return `第 ${step + 1} 问`;
}

// The source numbers the answers in the text between complete MathML trees.
// Retain multi-paragraph conclusions, including boundary cases and corrections.
export function subquestionAnswers(source: GaokaoSourceProblem): readonly string[] {
  const answers: string[] = [];
  const blocks = sourceBlocks(reviewedAnswer(source));
  const marker = source.index === 3 ? /(?:^|\s)([①②③])\.\s*/gu : /(?:^|\s)（([1-9])）/gu;
  for (const [i, block] of blocks.entries()) {
    if (!block.startsWith("<p>")) return [];
    const content = block.slice(3, -4).trim().replace(/^答案[：:]\s*/u, "");
    // The fourth Shanghai section is an independently numbered original question.
    if (source.index === 3 && i === 1 && answers.length === 3) answers.push("");
    let offset = 0;
    const append = (part: string) => {
      if (part.trim() && answers.length) answers[answers.length - 1] += `<p>${part.trim()}</p>`;
    };
    for (const match of content.matchAll(marker)) {
      const number = source.index === 3 ? "①②③".indexOf(match[1]) + 1 : Number(match[1]);
      if (number !== answers.length + 1) continue;
      append(content.slice(offset, match.index));
      answers.push("");
      offset = match.index + match[0].length;
    }
    append(content.slice(offset));
  }
  return answers.length === source.solutionSteps.length && answers.every(Boolean) ? answers : [];
}

export function firstShotForStep(index: number, step: number) {
  return index === 1 ? ["acceleration", "slope", "exit-speed"][step] : `work-${step + 1}-1`;
}
