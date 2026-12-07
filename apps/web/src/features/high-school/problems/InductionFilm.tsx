import { useEffect, useState } from "react";
import { InductionLessonStage } from "./InductionLessonStage";
import { inductionLesson, type InductionLessonScene } from "./inductionLesson";
import { ProblemLessonPlayer } from "./ProblemLessonPlayer";
import { loadGaokaoProblem, type GaokaoSourceProblem } from "./gaokaoSource";
import { LessonAnswerReference } from "./LessonAnswerReference";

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
  </>;
}

export function InductionFilm() {
  const [source, setSource] = useState<GaokaoSourceProblem | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setFailed(false);
    loadGaokaoProblem(1).then(data => { if (active) setSource(data); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);
  return <ProblemLessonPlayer shots={inductionLesson} renderFrame={(shot, progress, _, pause) => {
    const step = ["第 1 问", "第 2 问", "第 3 问"].indexOf(shot.group);
    return <><InductionFrame key={shot.id} shot={shot} progress={progress} pause={pause}/>
      {source && step >= 0 && <LessonAnswerReference key={step} source={source} step={step} pause={pause} focus={shot.annotation}/>}
      {failed && step >= 0 && <button onClick={() => setAttempt(n => n + 1)}>重新加载本问答案</button>}
      {source && shot.id === "impulse-exit" && progress >= .65 && <details className="pl-recap" onToggle={e => { if (e.currentTarget.open) pause(); }}>
        <summary>核对三问结果</summary><div className="examfolio-prose" dangerouslySetInnerHTML={{ __html: source.answerHtml }}/>
      </details>}
    </>;
  }}/>;
}
