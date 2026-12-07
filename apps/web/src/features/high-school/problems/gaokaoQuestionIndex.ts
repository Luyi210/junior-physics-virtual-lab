// Vite selects just the named question field. This separate, lazy chunk lets
// students search all the stems without fetching 22 sets of solutions.
const questions = import.meta.glob<string>("./gaokao-source/problem-*.json", {
  eager: true,
  import: "questionHtml",
  query: "?search-stems",
});

export const questionIndex = Object.entries(questions).map(([path, html]) => ({
  index: Number(/problem-(\d+)\.json$/u.exec(path)![1]),
  html,
}));
