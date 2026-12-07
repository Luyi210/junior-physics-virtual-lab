import { gaokaoSource, loadGaokaoProblem, type GaokaoSourceEntry } from "./gaokaoSource";
import { splitProvidedAnswer } from "./problemVisualization";

export interface GaokaoQuestionMatch {
  source: GaokaoSourceEntry;
  kind: "catalog" | "text" | "related";
  questionHtml: string;
  step?: number;
}

// Match copied, visible text. Keep case, signs, decimal points, and operators:
// the difference between m and M or +q and −q can change an answer.
const compact = (text: string) => text.normalize("NFC").replace(/\s+/gu, "").replace(/[！-～]/gu, char => String.fromCharCode(char.charCodeAt(0) - 0xfee0));

export function visibleQuestionText(html: string) {
  return html.replace(/<[^>]+>/gu, "").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">")
    .replace(/&nbsp;/gu, " ").replace(/&quot;/gu, '"').replace(/&amp;/gu, "&");
}

function catalogLookup(input: string) {
  const locator = input.replace(/^(?:2026年?)?(?:高考(?:物理)?)?/u, "").replace(/[《》【】·]/gu, "")
    .replace(/\(原卷(第[\d—]+题)\)/u, "原卷$1");
  const subquestion = /第([1-9])(?:小)?问$/u.exec(locator);
  const reference = locator.slice(0, subquestion?.index ?? locator.length);
  for (const entry of gaokaoSource) {
    const title = compact(entry.title);
    const no = entry.originalNo;
    const range = /^第(\d+)—(\d+)题$/u.exec(no);
    const aliases = range ? [no, `第${range[1]}题`, `第${range[2]}题`] : [no];
    const byTitle = reference === title || reference === entry.paper + title;
    const byPaper = aliases.some(n => reference === entry.paper + n || reference === entry.paper + "原卷" + n);
    if (!byTitle && !byPaper) continue;
    let step = subquestion ? Number(subquestion[1]) : undefined;
    // The Shanghai group contains original question 20 (three parts) and 21 (one).
    if (range && byPaper && reference.endsWith(`第${range[2]}题`)) {
      if (step !== undefined && step !== 1) return;
      step = 4;
    } else if (range && byPaper && reference.endsWith(`第${range[1]}题`) && step !== undefined && step > 3) return;
    return { entry, step };
  }
}

function grams(text: string) {
  const result = new Set<string>();
  for (let i = 0; i + 5 <= text.length; i++) result.add(text.slice(i, i + 5));
  return result;
}

export async function recognizeGaokaoQuestion(raw: string): Promise<GaokaoQuestionMatch | null> {
  const text = compact(splitProvidedAnswer(raw).question);
  if (!text) return null;
  const located = catalogLookup(text);
  if (located) {
    const { questionHtml, solutionSteps } = await loadGaokaoProblem(located.entry.index);
    if (located.step && located.step > solutionSteps.length) return null;
    return { source: located.entry, kind: "catalog", questionHtml, step: located.step };
  }
  if (text.length < 16) return null;
  const { questionIndex } = await import("./gaokaoQuestionIndex");
  const inputGrams = grams(text);
  const scores = [];
  for (const { index, html } of questionIndex) {
    const source = gaokaoSource.find(entry => entry.index === index)!;
    const stem = compact(visibleQuestionText(html));
    if (stem === text) return { source, kind: "text", questionHtml: html };
    const stemGrams = grams(stem);
    let common = 0;
    for (const gram of inputGrams) if (stemGrams.has(gram)) common++;
    // Fragments and near-copies can only suggest an original for comparison.
    // A formula flattened by clipboard copying also needs its original diagram.
    const score = common / Math.max(1, Math.min(inputGrams.size, stemGrams.size));
    if (common >= 10 && score >= .66) scores.push({ score, source, questionHtml: html });
  }
  scores.sort((a, b) => b.score - a.score);
  const [best, runnerUp] = scores;
  if (!best || (runnerUp && best.score - runnerUp.score < .14)) return null;
  return { source: best.source, kind: "related", questionHtml: best.questionHtml };
}
