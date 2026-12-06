import type { GaokaoSourceProblem } from "./gaokaoSource";

// Apply the same physics checks as the board to the short answer panel. All
// replacements are fixed fragments of the Word import. The original answer and
// the complete solution remain verbatim in gaokao-source/problem-NN.json.
export function reviewedAnswer(source: GaokaoSourceProblem): string {
  const html = source.answerHtml;
  switch (source.index) {
    case 5:
      // Third subquestion: retaining the small air-core field changes both values.
      return html.replace(
        /<p>（3）①[\s\S]*?<\/p>/u,
        "<p>（3）① I′ = 2nI(B′ − B)/(B′ + B) ≈ 59.8I（约 60I）。② P甲/P乙 = 2[(B′ + B)/(B′ − B)]² ≈ 2.01（约 2）。</p>",
      );
    case 8:
      return html + "<p>第（3）问的区间采用全程正张力。若允许碰板后释放的一瞬间张力为零，k = 3 也能沿圆弧运动，此时最大动能为 √3 mgd。</p>";
    case 11:
      // Third subquestion (ii): only 69 is under the radical; L is a length.
      return html.replace("<msqrt><mrow><mn>69</mn><mi>L</mi></mrow></msqrt>",
        "<msqrt><mn>69</mn></msqrt><mi>L</mi>");
    case 12:
      // Third subquestion: distinguish the collected current from the normal force.
      return html + "<p>第（3）问可测接收电流 I，得 m = I/(nk)。若测法向力，则 m = F⊥/[n sin α · √(2Uk)]。其中 n 为每秒收集的离子数。</p>";
    case 15:
      // Second subquestion: keep physical units in the work differences.
      // Third subquestion: the low-speed quadratic has a double root at 2√3/3 Ω.
      return html.replaceAll("<mi>J</mi><mo>−</mo><msubsup><mi>v</mi><mn>0</mn><mn>2</mn></msubsup>",
        "<mi>J</mi><mo>−</mo><mfrac><mn>1</mn><mn>2</mn></mfrac><mi>m</mi><msubsup><mi>v</mi><mn>0</mn><mn>2</mn></msubsup>")
        .replace("<mfrac><mrow><mn>2</mn><msqrt><mn>2</mn></msqrt></mrow><mn>3</mn></mfrac>",
          "<mfrac><mrow><mn>2</mn><msqrt><mn>3</mn></msqrt></mrow><mn>3</mn></mfrac>");
    case 22:
      // Third subquestion: use contact = absorption in the main ranges and
      // name the alternative convention of the original answer for comparison.
      return html.replace("<mn>0</mn><mo>&lt;</mo><mi>U</mi><mo>&lt;</mo>",
        "<mn>0</mn><mo>&lt;</mo><mi>U</mi><mo>≤</mo>")
        .replace("</mfrac><mo>≤</mo><mi>U</mi><mo>&lt;</mo>",
          "</mfrac><mo>&lt;</mo><mi>U</mi><mo>&lt;</mo>") +
        "<p>这里按接触即吸收计数。临界电压 U临 = 16mv₀²/(17q) 时，高轨恰与上金属板相切，只有低轨能留下撞击点。原稿把相切视为允许通过，在这个电压下计 2 个撞击点。其余电压的点数相同。</p>";
    default:
      return html;
  }
}
