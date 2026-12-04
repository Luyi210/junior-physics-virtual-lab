import { useEffect, useState } from "react";
import { InductionLessonStage } from "./InductionLessonStage";
import { inductionLesson, type InductionLessonScene } from "./inductionLesson";
import { ProblemLessonPlayer } from "./ProblemLessonPlayer";
import { loadGaokaoProblem } from "./gaokaoSource";

function AnswerRecap() {
  const [html, setHtml] = useState("");
  useEffect(() => {
    let active = true;
    loadGaokaoProblem(1).then(source => { if (active) setHtml(source.answerHtml); }, () => {});
    return () => { active = false; };
  }, []);
  return html && <details className="pl-recap"><summary>核对三问结果</summary>
    <div className="examfolio-prose" dangerouslySetInnerHTML={{__html: html}}/></details>;
}

function InductionFrame({ shot, progress, pause }: { shot: InductionLessonScene; progress: number; pause: () => void }) {
  const [revealAll, setRevealAll] = useState(false);
  // Leave the last quarter of each shot to read the result at the exact boundary.
  const travel = Math.min(1, progress / 0.75);
  const speed = shot.speedFrom + (shot.speedTo - shot.speedFrom) * travel;
  const visible = revealAll ? 3 : progress < 0.29 ? 1 : progress < 0.65 ? 2 : 3;
  const extraEquation = shot.id === "slope" || shot.id === "exit-speed";

  return <>
    <InductionLessonStage sceneId={shot.id} focus={shot.focus} speed={speed} progress={progress} annotation={shot.annotation}/>
    <div className="pl-induction-board">
      <section>
        <h4>看图思考</h4><p>{shot.caption}</p>
        {shot.id === "setup" && <p className="pl-aim"><strong>本题所求</strong> 从拉力–速度图求出加速度和边长，再求磁场强度与宽度，最后确定最大拉力和安培力的冲量。</p>}
        {visible < 3 && <button type="button" className="pl-reveal" onClick={() => { pause(); setRevealAll(true); }}>展开本步板书</button>}
      </section>
      <section aria-label="本步推导">
        <h4>推导</h4>
        <ol className="pl-equations">{shot.steps.map((line, i) =>
          <li key={line} className={i === visible - 1 ? "is-current" : ""} aria-hidden={i >= visible}>{line}</li>)}</ol>
        {extraEquation && visible === 3 && <p className="pl-result">{shot.equation}</p>}
      </section>
    </div>
    {shot.id === "impulse-exit" && visible === 3 && <AnswerRecap/>}
  </>;
}

export function InductionFilm() {
  return <ProblemLessonPlayer shots={inductionLesson} renderFrame={(shot, progress, _, pause) =>
    <InductionFrame key={shot.id} shot={shot} progress={progress} pause={pause}/>}/>;
}
