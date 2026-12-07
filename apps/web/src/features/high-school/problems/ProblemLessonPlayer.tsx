import { useContext, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useSimulationClock } from "../../../shared/hooks/useSimulationClock";
import { LessonActivity, LessonDestination, LessonPlaying } from "./lessonActivity";
import "./ProblemLessonPlayer.css";

export interface LessonShot {
  id: string;
  group: string;
  title: string;
  duration: number;
}

const formatTime = (seconds: number) =>
  Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
const frameRate = 30;

export function ProblemLessonPlayer<S extends LessonShot>({ shots, renderFrame }: {
  shots: readonly S[];
  renderFrame: (shot: S, progress: number, index: number, pause: () => void, seekInShot: (fraction: number) => void) => ReactNode;
}) {
  const timeline = useMemo(() => {
    let length = 0;
    const starts = shots.map(shot => { const start = length; length += shot.duration; return start; });
    return { starts, length };
  }, [shots]);
  const [rate, setRate] = useState(1);
  const [options, setOptions] = useState(false);
  const controlsId = useId();
  const clock = useSimulationClock(timeline.length, rate, 1 / frameRate);
  const active = useContext(LessonActivity);
  const destination = useContext(LessonDestination);
  const { pause, start, seek } = clock;
  const destinationIndex = destination ? shots.findIndex(shot => shot.id === destination.shotId) : -1;
  useEffect(() => {
    if (destinationIndex >= 0) seek(timeline.starts[destinationIndex]);
  }, [destination, destinationIndex, timeline, seek]);
  const firstView = useRef(true);
  useEffect(() => {
    if (!active) { pause(); return; }
    if (!firstView.current) return;
    firstView.current = false;
    if (destinationIndex === -1 && !document.hidden && window.matchMedia?.("(max-width: 640px) and (prefers-reduced-motion: no-preference)").matches) start();
  }, [active, pause, start, destinationIndex]);
  const followingIndex = timeline.starts.findIndex(start => start > clock.time);
  const index = followingIndex < 0 ? shots.length - 1 : followingIndex - 1;
  const shot = shots[index];
  const progress = Math.min(1, Math.max(0, (clock.time - timeline.starts[index]) / shot.duration));
  const finished = clock.time >= timeline.length;
  const playLabel = clock.running ? "暂停讲解" : finished ? "重播讲解" : "播放讲解";
  const PlayIcon = clock.running ? Pause : finished ? RotateCcw : Play;
  function seekInShot(fraction: number) {
    const target = timeline.starts[index] + shot.duration * fraction;
    clock.seek(Math.ceil(target * frameRate) / frameRate);
  }

  return <section className="problem-lesson" aria-label="全程动态讲解">
    <div className="pl-console" data-options={options}>
    <div className="pl-heading">
      <p className="pl-chapter"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" strokeWidth="2.5" aria-hidden="true">
        <circle cx="12" cy="12" r="8" stroke="currentColor" opacity=".27"/>
        <circle cx="12" cy="12" r="8" stroke="currentColor" pathLength="1" strokeDasharray={`${progress} 1`} transform="rotate(-90 12 12)"/>
      </svg>{shot.group}</p>
      <h3 key={shot.id}>{shot.title}</h3>
      <div className="pl-navigation" id={controlsId+"-steps"}>
        <button type="button" aria-label="上一步" title="上一步" disabled={index === 0} onClick={() => clock.seek(timeline.starts[index - 1])}><ChevronLeft size={17}/></button>
        <label className="pl-shot-picker">
          <span aria-hidden="true">镜头 <b>{String(index + 1).padStart(2, "0")}</b> / {String(shots.length).padStart(2, "0")} <ChevronDown size={13}/></span>
          <select aria-label="选择讲解步骤" value={index} onChange={e => clock.seek(timeline.starts[Number(e.target.value)])}>
            {shots.map((item, i) => <option key={item.id} value={i}>{i+1}. {item.group} · {item.title}</option>)}
          </select>
        </label>
        <button type="button" aria-label="下一步" title="下一步" disabled={index === shots.length - 1} onClick={() => clock.seek(timeline.starts[index + 1])}><ChevronRight size={17}/></button>
      </div>
    </div>
    <div className="pl-transport">
      <button type="button" className="pl-play" aria-label={playLabel} title={playLabel} onClick={clock.toggle}><PlayIcon size={17} aria-hidden="true"/><span>{playLabel}</span></button>
      <button type="button" className="pl-options" aria-label="播放设置" aria-controls={controlsId+"-steps "+controlsId+"-seek "+controlsId+"-rate"} aria-expanded={options} onClick={() => { if (!options) pause(); setOptions(!options); }}><SlidersHorizontal size={16} aria-hidden="true"/><small>设置</small></button>
      <label className="pl-scrubber" id={controlsId+"-seek"}>
        <span className="pl-track">
          <span className="pl-track-lines" aria-hidden="true">
            {timeline.starts.slice(1).map(start => <i key={start} style={{ left: (100 * start / timeline.length) + "%" }}/>)}
          </span>
          <input type="range" min="0" max={timeline.length} step="0.1" value={clock.time}
            style={{ "--pl-played": (100 * clock.time / timeline.length) + "%" } as CSSProperties}
            aria-label="讲解进度" aria-valuetext={formatTime(clock.time) + "，" + shot.title}
            onChange={e => clock.seek(Number(e.currentTarget.value))}/>
        </span>
        <span className="pl-time"><b>{formatTime(clock.time)}</b> / {formatTime(timeline.length)}</span>
      </label>
      <select className="pl-rate" id={controlsId+"-rate"} aria-label="讲解倍速" value={rate} onChange={e => setRate(Number(e.target.value))}>
        {[0.75, 1, 1.25, 1.5, 2].map(value => <option key={value} value={value}>{value}×</option>)}
      </select>
    </div>
    </div>
    <LessonPlaying.Provider value={clock.running}>{renderFrame(shot, progress, index, pause, seekInShot)}</LessonPlaying.Provider>
  </section>;
}
