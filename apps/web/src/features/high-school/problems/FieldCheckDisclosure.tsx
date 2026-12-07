import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { BookOpen, ChevronDown } from "lucide-react";
import type { GaokaoSourceProblem } from "./gaokaoSource";
import { subquestionAnswers, subquestionName } from "./lessonAnswers";
import { reviewedStep } from "./paperCorrections";
import { PracticePanel } from "./practice/PracticePanel";
import { ConceptDialog } from "./practice/ConceptDialog";
import { fieldConcepts, loadActivities } from "./practice/loadActivity";
import type { Activity, FrameEvidence } from "./practice/activity";
import "./practice/Practice.css";

const FieldCheckpoint = lazy(() => import("./field-checkpoint/FieldCheckpoint"));

export function FieldCheckDisclosure({ source, step, open, onToggle, pause, focus }: {
  source: GaokaoSourceProblem; step: number; open: boolean; onToggle: () => void; pause?: () => void; focus?: string;
}) {
  const id = useId();
  const knowledgeButton = useRef<HTMLButtonElement>(null);
  const [knowledge, setKnowledge] = useState(false);
  const [evidence, setEvidence] = useState<FrameEvidence>();
  const [data, setData] = useState<{index: number; activities: readonly Activity[] }>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const needed = open || knowledge;
  const {index} = source;
  useEffect(() => {
    if (!needed || index === 6 || data?.index === index) return;
    let current = true;
    setFailed(false);
    loadActivities(index).then(activities => { if (current) setData({index, activities}); },
      () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [index, needed, data, attempt]);
  const activity = data?.index === index ? data.activities[step] : undefined;
  const concept = index === 6 ? fieldConcepts[step] : activity?.concept;
  const name = subquestionName(index, step);
  const identity = { problemIndex: index, step, subquestion: name };
  function openKnowledge(trigger: HTMLButtonElement, snapshot?: FrameEvidence) {
    pause?.();
    knowledgeButton.current = trigger;
    setEvidence(snapshot);
    setKnowledge(true);
  }
  const loading = failed ? <p role="alert">本问互动资料暂时未加载。<button type="button" onClick={() => setAttempt(n => n + 1)}>重试</button></p>
    : <p role="status">正在加载本问讲解…</p>;
  return <div className="lesson-field-disclosure">
    <button type="button" aria-label={name + "，互动验证"} aria-expanded={open} aria-controls={id} onClick={onToggle}>
      {open ? "收起互动验证" : "互动验证本问"}<ChevronDown size={15} aria-hidden="true"/>
    </button>
    <button type="button" aria-label={name + "，核心知识"} aria-haspopup="dialog" onClick={event => openKnowledge(event.currentTarget)}>
      <BookOpen size={15} aria-hidden="true"/>核心知识
    </button>
    <div id={id} hidden={!open}>{open && (index === 6 ? <Suspense fallback={loading}>
      <FieldCheckpoint identity={identity} covered={knowledge} onKnowledge={openKnowledge}/>
    </Suspense> : activity ? <PracticePanel key={index + "/" + step} identity={identity} activity={activity} seed={index + step} covered={knowledge}
      answer={subquestionAnswers(source)[step] ?? reviewedStep(source, step)} onKnowledge={openKnowledge}/> : loading)}</div>
    {knowledge && <ConceptDialog name={name} focus={focus} evidence={evidence} concept={concept} onClose={() => {
      setKnowledge(false);
      knowledgeButton.current?.focus({ preventScroll: true });
    }}>{loading}</ConceptDialog>}
  </div>;
}
