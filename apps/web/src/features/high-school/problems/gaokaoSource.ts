import catalog from "./gaokao-source/catalog.json";

export interface GaokaoSourceEntry {
  index: number;
  paper: string;
  originalNo: string;
  title: string;
}

export interface GaokaoSourceProblem extends GaokaoSourceEntry {
  questionHtml: string;
  answerHtml: string;
  solutionSteps: string[];
}

export const gaokaoSource: readonly GaokaoSourceEntry[] = catalog;

const loaders = import.meta.glob<GaokaoSourceProblem>("./gaokao-source/problem-*.json", { import: "default" });

export async function loadGaokaoProblem(index: number): Promise<GaokaoSourceProblem> {
  const key = `./gaokao-source/problem-${String(index).padStart(2, "0")}.json`;
  const load = loaders[key];
  if (!load) throw new Error("没有找到这道题。");
  return load();
}
