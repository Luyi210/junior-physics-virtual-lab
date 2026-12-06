import { notes02to08 } from "./plates/notes02to08";
import { notes09to15 } from "./plates/notes09to15";
import { notes16, notes17, notes22 } from "./plates/notes16";
import type { GaokaoSourceProblem } from "./gaokaoSource";

// The Word importer emits paragraphs and tables. Keep the MathML in each block intact.
export const sourceBlocks = (html: string) => html.match(/<p\b[^>]*>[\s\S]*?<\/p>|<table\b[^>]*>[\s\S]*?<\/table>/gu) ?? [];

const notes: Record<string, string> = { ...notes02to08, ...notes09to15 };
for (const [group, step, entries] of [[16, 2, notes16], [17, 1, notes17], [22, 2, notes22]] as const) {
  for (const [block, text] of Object.entries(entries)) notes[`${group}/${step}/${block}`] = text;
}
export const paperCorrection = (group: number, step: number, block: number) => notes[`${group}/${step}/${block}`];
const correctedSteps = new Set(Object.keys(notes).map(key => key.slice(0, key.lastIndexOf("/"))));
export const hasPaperCorrection = (group: number, step: number) => correctedSteps.has(`${group}/${step}`);

export function reviewedStep(source: GaokaoSourceProblem, step: number) {
  const html = source.solutionSteps[step];
  if (!hasPaperCorrection(source.index, step)) return html;
  return sourceBlocks(html).map((block, i) => {
    const note = paperCorrection(source.index, step, i);
    if (!note) return block;
    const text = note.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    return `<p><small class="paper-film-correction">讲解校订</small> ${text}</p>`;
  }).join("");
}
