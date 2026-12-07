import { memo, useContext, useEffect, useState } from "react";
import type { GaokaoSourceProblem } from "./gaokaoSource";
import { subquestionAnswers, subquestionName } from "./lessonAnswers";
import { hasPaperCorrection, reviewedStep } from "./paperCorrections";
import { LessonActivity, LessonPlaying } from "./lessonActivity";
import { FieldCheckDisclosure } from "./FieldCheckDisclosure";

function FilmFieldCheck({ source, step, pause, focus }: { source: GaokaoSourceProblem; step: number; pause: () => void; focus?: string }) {
  const [open, setOpen] = useState(false);
  const active = useContext(LessonActivity);
  const playing = useContext(LessonPlaying);
  useEffect(() => { if (playing || !active) setOpen(false); }, [active, playing]);
  return <FieldCheckDisclosure source={source} step={step} focus={focus} pause={pause} open={open && active && !playing} onToggle={() => {
    pause();
    setOpen(!open);
  }}/>;
}

export const LessonAnswerReference = memo(function LessonAnswerReference({ source, step, pause, focus }: {
  source: GaokaoSourceProblem; step: number; pause: () => void; focus?: string;
}) {
  const answer = subquestionAnswers(source)[step];
  const corrected = hasPaperCorrection(source.index, step);
  return <><FilmFieldCheck key={step} source={source} step={step} pause={pause} focus={focus}/>
  <details className="pl-recap lesson-answer-reference" onToggle={event => { if (event.currentTarget.open) pause(); }}>
    <summary>{subquestionName(source.index, step)} · 核对本问答案与推导</summary>
    {answer && <><h4>参考答案</h4><div className="examfolio-prose" dangerouslySetInnerHTML={{ __html: answer }}/></>}
    <h4>本问完整解析</h4>
    <div className="examfolio-prose" dangerouslySetInnerHTML={{ __html: reviewedStep(source, step) }}/>
    {corrected && <details><summary>对照本问原稿</summary>
      <div className="examfolio-prose" dangerouslySetInnerHTML={{ __html: source.solutionSteps[step] }}/>
    </details>}
  </details></>;
});
