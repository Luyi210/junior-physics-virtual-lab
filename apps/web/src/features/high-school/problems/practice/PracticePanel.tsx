import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, Pause, Play, RotateCcw } from "lucide-react";
import { useSimulationClock } from "../../../../shared/hooks/useSimulationClock";
import type { Activity, FrameEvidence } from "./activity";
import { useGaokaoPracticeScene, type PracticeIdentity } from "../gaokaoPracticeScene";

const playbackSeconds = 9;
const sliderMaximum = 1000;
export function PracticePanel({ identity, activity, seed, answer, covered, onKnowledge }: {
  identity: PracticeIdentity;
  activity: Activity; seed: number; answer: string; covered: boolean;
  onKnowledge: (trigger: HTMLButtonElement, evidence: FrameEvidence) => void;
}) {
  const [choice, setChoice] = useState<number | null>(null);
  const [comparing, setComparing] = useState(false);
  // The slider and clock share integer ticks so a critical value reached by
  // touch or keyboard is exactly the same value used by the physics model.
  const clock = useSimulationClock(sliderMaximum, sliderMaximum / playbackSeconds, 1);
  const id = useId();
  const slider = useRef<HTMLInputElement>(null);
  const progress = clock.time / sliderMaximum;
  const stops = activity.stops.map((label, i) => ({ label, progress: i / 2 }))
    .concat(activity.extraStops ?? []).sort((a, b) => a.progress - b.progress);
  const correctIndex = activity.options.findIndex(option => option.correct);
  const { drawing, reading, why } = activity.frame(progress, comparing ? correctIndex : choice);
  useGaokaoPracticeScene({
    ...identity, progress, reading, explanation: why, equation: activity.concept.law, stops
  }, p => clock.seek(p * sliderMaximum), slider);
  const verdict = choice === null ? undefined : activity.options[choice];
  const { pause } = clock;
  useEffect(() => { if (covered) pause(); }, [covered, pause]);
  function replay() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) clock.seek(0);
    else clock.start();
  }
  function predict(index: number) {
    setChoice(index);
    setComparing(false);
    replay();
  }
  const finished = clock.time === sliderMaximum;
  const Action = clock.running ? Pause : finished ? RotateCcw : Play;
  const playLabel = clock.running ? "暂停验证动画" : finished ? "重播验证动画" : "播放验证动画";
  return <section className="practice-panel" aria-labelledby={id}>
    <fieldset className="practice-predict"><legend id={id}>{activity.prompt}</legend>
      <div>{activity.options.map((_, pos) => {
        const i = (pos + seed) % activity.options.length;
        return <button type="button" key={i} aria-pressed={choice === i} onClick={() => predict(i)}>{activity.options[i].label}</button>;
      })}</div>
    </fieldset>
    {verdict && <p className="practice-feedback" role="status" data-correct={Boolean(verdict.correct)}>
      <strong>{verdict.correct ? "判断正确" : "再想一步"}</strong> {verdict.hint}
    </p>}
    {verdict && !verdict.correct && <div className="practice-compare">
      <button type="button" onClick={() => { setComparing(!comparing); replay(); }}>
        {comparing ? "重试我的判断" : "回放参考解"}
      </button>
      {comparing && <span role="status">参考解采用的判断：{activity.options[correctIndex].label}</span>}
    </div>}
    <figure className="practice-graph">
      <figcaption>{activity.control}</figcaption>
      <svg viewBox="0 0 320 168" role="img" aria-label={activity.control + "，" + reading}>{drawing}</svg>
      <p>{reading}</p>
    </figure>
    <div className="practice-transport">
      <button type="button" aria-label={playLabel} title={playLabel} onClick={clock.toggle}><Action size={18}/></button>
      <input ref={slider} type="range" min="0" max={sliderMaximum} step="1" value={clock.time} aria-label={activity.control} aria-valuetext={reading}
        onChange={event => clock.seek(Number(event.currentTarget.value))}/>
    </div>
    <div className="practice-stops" role="group" aria-label="关键状态">
      {stops.map(stop => <button type="button" key={stop.progress} aria-pressed={progress === stop.progress}
        onClick={() => clock.seek(sliderMaximum * stop.progress)}>{stop.label}</button>)}
    </div>
    <p className="practice-explanation">{why}</p>
    <button className="practice-note-link" type="button" aria-haspopup="dialog"
      onClick={event => onKnowledge(event.currentTarget, { reading, why })}><BookOpen size={16} aria-hidden="true"/>这一步用到的知识</button>
    {finished && (!verdict || verdict.correct || comparing) && <section className="practice-answer"><h4>对照本问参考答案</h4>
      <div className="examfolio-prose" dangerouslySetInnerHTML={{ __html: answer }}/>
    </section>}
  </section>;
}
