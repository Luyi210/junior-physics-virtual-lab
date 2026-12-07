import { useEffect, useId, useRef, useState } from "react";
import { BookOpen } from "lucide-react";
import type { FrameEvidence } from "../practice/activity";
import { fieldConcepts } from "../practice/loadActivity";
import { useGaokaoPracticeScene, type PracticeIdentity } from "../gaokaoPracticeScene";
import { exercises, explanation, position, type QuestionStep } from "./fieldCheckpoints";
import type { BoardState, drawFieldBoard } from "./drawFieldBoard";
import "./FieldCheckpoint.css";

type FieldBoard = ReturnType<typeof drawFieldBoard>;

type KnowledgeHandler = (trigger: HTMLButtonElement, snapshot: FrameEvidence) => void;

function Checkpoint({identity, step, covered, onKnowledge}:{identity:PracticeIdentity; step:QuestionStep; covered:boolean; onKnowledge: KnowledgeHandler}) {
  const graph=useRef<HTMLDivElement>(null);
  const slider=useRef<HTMLInputElement>(null);
  const instance=useRef<FieldBoard | null>(null);
  const model=useRef<BoardState>({progress:0,mass:1});
  const [progress,setProgress]=useState(0);
  const [running,setRunning]=useState(false);
  useEffect(() => { if (covered) setRunning(false); }, [covered]);
  const [selected,setSelected]=useState<number|null>(null);
  const [loadError,setLoadError]=useState(false);
  const exercise=exercises[step];
  const choice=selected===null?undefined:exercise.choices[selected];
  const mass=choice?.mass??1;
  const heading=useId();

  useEffect(()=>{
    let alive=true;
    import("./drawFieldBoard").then(({drawFieldBoard})=>{
      if (!alive || !graph.current) return;
      instance.current=drawFieldBoard(graph.current,step,()=>model.current);
    }).catch(error=>{if(alive){console.warn("互动装置图加载失败",error);setLoadError(true);}});
    return ()=>{alive=false;instance.current?.dispose();instance.current=null;};
  },[step]);
  useEffect(()=>{
    model.current={progress,mass};
    instance.current?.update();
  },[progress,mass]);
  useEffect(()=>{
    if(!running)return;
    let frame=0, last=performance.now();
    let p=model.current.progress;
    const tick=(now:number)=>{
      p=Math.min(1,p+Math.min(100,now-last)/(step===2?18000:9000));
      last=now; setProgress(p);
      if(p<1)frame=requestAnimationFrame(tick);
      else setRunning(false);
    };
    const hide=()=>{if(document.hidden)setRunning(false);};
    document.addEventListener("visibilitychange",hide);
    frame=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(frame);document.removeEventListener("visibilitychange",hide);};
  },[running,step]);
  function seek(p:number) {setRunning(false);setProgress(p);}
  function answer(i:number){
    setSelected(i);
    seek(exercise.choices[i].evidenceProgress ?? (step===0 ? 0 : 1));
  }
  const coords=(particle:"a"|"b")=>position(step,progress,particle,mass)
    .map(n=>(Math.abs(n)<.0005?0:n).toFixed(3)).join(", ");
  const stop=exercise.stops.find(s=>Math.abs(s.progress-progress)<.0001);
  const observation = step===2 && progress===1 && choice
    ? choice.correct ? "在 x₁ = 34mv/(15qB) 处，圆点 a 与菱形 b 重合，两个速度箭头也同时竖直向上。"
      : "a 的速度箭头在 x 轴上竖直向上。比较 b 的坐标与箭头方向，两粒子还没有在这个时刻同地、同向。"
    : explanation(step,progress);
  const reading = `a (${coords("a")})` + (step === 2 ? `，b (${coords("b")})` : "") + (step === 0 ? "，坐标单位 h" : "，坐标单位 mv/(qB)");
  useGaokaoPracticeScene({
    ...identity, progress, reading, explanation: observation, equation: fieldConcepts[step].law,
    stops: exercise.stops.map(({name, progress}) => ({ label: name, progress }))
  }, seek, slider);
  return <section className="field-checkpoint" aria-labelledby={heading}>
    <h4 id={heading}>{exercise.title}</h4>
    <figure className="field-checkpoint-stage">
      <div className="field-checkpoint-board" ref={graph} role="img" aria-label={exercise.title+"的动态示意图"}/>
      {loadError && <p role="status">互动图暂未载入，下方坐标、步骤和答案仍可使用。</p>}
      <figcaption>
        <span className="field-key-a">● a ({coords("a")})</span>
        {step===2 && <span className="field-key-b">◇ b ({coords("b")})</span>}
        <span>坐标单位 {step===0?"h":"mv/(qB)"}</span>
      </figcaption>
    </figure>
    <div className="field-checkpoint-controls">
      <button type="button" onClick={()=>{
        if(progress===1){model.current.progress=0;setProgress(0);}
        setRunning(!running);
      }}>{running?"暂停验证动画":progress===1?"重播验证动画":"播放验证动画"}</button>
      <input ref={slider} type="range" min="0" max="1000" step="1" value={Math.round(progress*1000)}
        aria-label="验证动画进度" aria-valuetext={stop?.name??Math.round(progress*100)+"%"}
        onChange={e=>seek(Number(e.currentTarget.value)/1000)}/>
      <select aria-label="定位关键位置" value={stop?.name??""} onChange={e=>{
        const target=exercise.stops.find(s=>s.name===e.currentTarget.value);
        if(target)seek(target.progress);
      }}>
        <option value="" disabled>关键位置</option>
        {exercise.stops.map(s=><option key={s.name}>{s.name}</option>)}
      </select>
    </div>
    <p className="field-checkpoint-description">{observation}</p>
    <button type="button" className="practice-note-link" aria-haspopup="dialog"
      onClick={event => onKnowledge(event.currentTarget, { reading, why: observation })}><BookOpen size={16} aria-hidden="true"/>这一步用到的知识</button>
    <fieldset>
      <legend>{exercise.prompt}</legend>
      <div className="field-choices">{exercise.choices.map((item,i)=><button type="button"
        key={item.label} aria-pressed={i===selected} onClick={()=>answer(i)}>{item.label}</button>)}</div>
    </fieldset>
    <div className="field-feedback" role="status">
      {choice && <p><strong>{choice.correct?"与参考解一致":"再观察一次"}</strong> {choice.feedback}</p>}
    </div>
  </section>;
}

export default function FieldCheckpoint({identity, covered = false, onKnowledge}:{identity:PracticeIdentity; covered?:boolean; onKnowledge: KnowledgeHandler}){
  const {step} = identity;
  if(step!==0 && step!==1 && step!==2)return null;
  return <Checkpoint key={step} identity={identity} step={step} covered={covered} onKnowledge={onKnowledge}/>;
}
