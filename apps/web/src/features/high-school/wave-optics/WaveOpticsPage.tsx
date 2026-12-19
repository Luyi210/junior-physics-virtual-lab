import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, CircleDashed, Layers, Maximize2, Minimize2, Pause, Play, Plus, RotateCcw, SlidersHorizontal, Waves } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { readSlitQuery, slitSettings, slitWorkbenchLink } from "../experiments/doubleSlitLink";
import { polarized, reading, reflective, type OpticalSettings, type WaveKind } from "@physics-lab/physics/high-school/waveOptics";
import { getHighSchoolRecordScope, subscribeHighSchoolRecordScope } from "../../../data/highSchoolRecordScope";
import { HighSchoolHeader } from "../components/HighSchoolHeader";
import { scrollToWorkbenchSection } from "../components/WorkbenchChrome";
import { families, topics, opticsPath, type Topic } from "./topics";
import { describe, initial, lessons, pct, startProbe, trials, type Dial } from "./lessons";
import { Apparatus } from "./Apparatus";
import { OpticalBench } from "./OpticalBench";
import { Notebook, measure, type Note } from "./Notebook";
import { Screen, Profile, Polarimeter } from "./Screen";
import "../pages/HighSchoolPages.css";
import "../styles/HighSchoolTheme.css";
import "../styles/HighSchoolMobile.css";
import "./WaveOptics.css";

const icons = { 干涉: Waves, 衍射: CircleDashed, 偏振: Layers };

export default function WaveOpticsPage() {
  // A search result can be several screens below the fold in the catalogue.
  // Reset once on entry, leaving in-lab record replay and the probe undisturbed.
  useLayoutEffect(() => { window.scrollTo({top:0, behavior:"instant"}); }, []);
  const scope = useSyncExternalStore(subscribeHighSchoolRecordScope, getHighSchoolRecordScope, getHighSchoolRecordScope);
  const {topic = "newton"} = useParams();
  const current = topics.find(item => item.id === topic);
  if (!current) return <Navigate to={opticsPath} replace />;
  return <div className="hs-page hs-lab-theme hs-experiment-page hs-cosmic-theme wave-lab">
    <HighSchoolHeader experiment />
    <main className="wo-main">
      <div className="wo-head">
        <div className="wo-brand">
          <svg viewBox="0 0 50 46" fill="none" strokeWidth="2" aria-hidden="true">
            {["#6389ff","#69cfff","#65f9d3","#ffd68d","#ff8583"].map((color,i)=>
              <ellipse key={color} cx={13+6*i} cy="23" rx="8" ry="19" transform={"rotate(20 "+(13+6*i)+" 23)"} stroke={color}/>)}
          </svg>
          <h1>波动光学实验室</h1>
        </div>
        <nav className="wo-families" aria-label="光学现象">
          {families.map(name => {
            const choices = topics.filter(item => item.family === name);
            const Icon = icons[name];
            return <Link key={name} to={opticsPath + "/" + (name === current.family ? current : choices[0]!).id}
              aria-current={current.family === name ? "true" : undefined}>
              <Icon size={19}/>{name}<small>0{choices.length}</small>
            </Link>;
          })}
        </nav>
      </div>
      <nav className="wo-topics" aria-label={current.family + "实验"}>
        {topics.filter(item=>item.family === current.family).map(item =>
          <Link key={item.id} to={opticsPath + "/" + item.id} aria-current={current === item ? "page" : undefined}>{item.title}</Link>)}
      </nav>
      <Session key={scope.key ?? "blocked"} topic={current} />
    </main>
  </div>;
}

function Session({topic}: {topic: Topic}) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [replay, setReplay] = useState<Note>();
  const navigate = useNavigate();
  useEffect(() => {
    if (replay?.topic.id === topic.id) setReplay(undefined);
  }, [replay, topic.id]);
  function restore(note:Note) {
    setReplay({...note});
    if (topic.id !== note.topic.id) navigate(opticsPath + "/" + note.topic.id);
    scrollToWorkbenchSection("hs-stage");
  }
  return <>
    <Experiment key={topic.id} topic={topic} replay={replay} count={notes.length} record={note=>setNotes(rows=>[note, ...rows])}/>
    <Notebook notes={notes} restore={restore} remove={i=>setNotes(rows=>rows.filter((_,j)=>j!==i))}/>
  </>;
}

function Experiment({topic, replay, count, record}: {topic:Topic; replay?:Note; count:number; record:(n:Note)=>void}) {
  const {id} = topic;
  const lesson = lessons[id];
  const axis = polarized(id);
  const film = reflective(id);
  const { search } = useLocation();
  const [incoming] = useState(()=>id === "double-slit" ? readSlitQuery(search) : undefined);
  const [p, set] = useState(()=>incoming ? {...initial(id), ...slitSettings(incoming)} : initial(id));
  const [probe, setProbe] = useState(()=>incoming?.screenPositionMm ?? startProbe(id));
  const [reference, pin] = useState<OpticalSettings>();
  const [enlarged, enlarge] = useState(false);
  const [boost, brighten] = useState(topic.family === "衍射");
  const [motion, animate] = useState<{start:number; end?:number}>();
  const running = motion !== undefined;
  const [choice, choose] = useState<number>();
  const direction = useRef(1);
  const [mainKey, , , min, max, step] = lesson.controls[0]!;
  const position = axis ? p.angleDeg : probe;
  const note = {topic, settings:p, position};
  const light = pct(reading(id, p, position));
  const unit = axis ? "°" : "mm";
  const coordinate = axis ? "转角 θ" : id === "film" ? "探针 y" : "探针 x";
  const [lo, hi] = lesson.window;
  useEffect(() => {
    if (replay?.topic.id !== id) return;
    animate(undefined);
    set(replay.settings);
    setProbe(replay.position);
  }, [id, replay]);

  // Animate only the physical control. Never translate a stationary interference pattern.
  useEffect(() => {
    if (!motion) return;
    const {start, end} = motion;
    let frame = 0, last = 0, progress = 0, offset = start;
    function tick(time: number) {
      frame = requestAnimationFrame(tick);
      if (time - last < 40) return;
      const elapsed = last ? Math.min(100, time - last) : 0;
      last = time;
      if (end !== undefined) {
        progress = Math.min(1, progress + elapsed/5000);
        offset = start + (end-start) * progress;
        if (progress === 1) animate(undefined);
      } else {
        offset += direction.current * (max-min)*elapsed/8800;
        if (offset >= max || offset <= min) {
          offset = Math.min(max, Math.max(min, offset));
          direction.current = offset === max ? -1 : 1;
        }
      }
      const value = +(min + Math.round((offset-min)/step)*step).toFixed(5);
      set(old=>old[mainKey] === value ? old : {...old, [mainKey]:value});
    }
    frame = requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  }, [motion, mainKey, min, max, step]);

  function verify() {
    const [start, end] = trials[id];
    const baseline = {...initial(id), rgb:false, [mainKey]:start};
    pin(baseline);
    setProbe(startProbe(id));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    set(reduced ? {...baseline, [mainKey]:end} : baseline);
    animate(reduced ? undefined : {start, end});
    scrollToWorkbenchSection("hs-stage");
  }

  function change(next:Partial<OpticalSettings>) {
    animate(undefined);
    set(prev=>({...prev, ...next}));
  }
  function dial([key,label,suffix,low,high,increment]: Dial, quick=false) {
    if (key === "wavelengthNm" && p.rgb) return <p className="wo-lines" key={key}><i/>630 / 535 / 460 nm · 等强三色光</p>;
    return <label className={"wo-dial" + (quick ? " wo-quick" : key === mainKey ? " wo-primary" : "")} key={key}>
      <span className="wo-row"><span>{label}</span><output>{p[key]} {suffix}</output></span>
      <input aria-label={label} type="range" min={low} max={high} step={increment} value={p[key]} className={key === "wavelengthNm" ? "wo-spectrum" : undefined}
        onChange={e=>change({[key]:e.target.valueAsNumber})}/>
    </label>;
  }
  function move(value:number) {
    if (axis) change({angleDeg:Math.round(value)});
    else setProbe(+value.toFixed(2));
  }
  function reset() {
    animate(undefined);
    direction.current = 1;
    set(initial(id));
    setProbe(startProbe(id));
    pin(undefined);
    choose(undefined);
    brighten(topic.family === "衍射");
  }

  return <section id="hs-stage" className="wo-experiment" aria-labelledby="wo-title">
    <div className="wo-toolbar">
      <div><h2 id="wo-title">{topic.title}</h2><p>{lesson.intro}</p></div>
      <div className="wo-actions">
        <button type="button" className="wo-play" onClick={()=>animate(running ? undefined : {start:p[mainKey]})}>
          {running ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}{running ? "暂停演示" : lesson.action}
        </button>
        <button type="button" aria-label="重置实验" title="重置实验" onClick={reset}><RotateCcw size={17}/></button>
      </div>
    </div>
    <div className={"wo-table" + (enlarged ? " is-enlarged" : "")}>
      <div className={"wo-panel wo-observe" + (enlarged ? " is-enlarged" : "")}>
        {!enlarged && <OpticalBench id={id} settings={p} running={running} boost={boost}/>}
        <div className="wo-row wo-detector"><span><i className={running?"is-on":""}/>{axis ? "偏振片正视图" : film ? "反射光屏" : id === "double-slit" ? "干涉观察屏" : "衍射焦平面"}</span>
          <div>
            {!axis && <label><input type="checkbox" checked={boost} onChange={event=>brighten(event.target.checked)} />提亮弱纹</label>}
            <button type="button" aria-pressed={enlarged} onClick={()=>{
              enlarge(!enlarged);
              if (document.getElementById("hs-stage")!.getBoundingClientRect().top<0)
                scrollToWorkbenchSection("hs-stage");
            }}>{enlarged ? <><Minimize2 size={15}/>返回装置</> : <><Maximize2 size={15}/>放大观察</>}</button>
          </div>
        </div>
        {axis ? <Polarimeter id={id} settings={p} onMove={move}/> : <Screen id={id} settings={p} position={position} onMove={move} boost={boost}/>}
        <div className="wo-meters">
          <div><span>{coordinate}</span><strong>{axis ? position : position.toFixed(2)} <small>{unit}</small></strong></div>
          <div><span>{axis ? "末端 / 入射" : p.rgb ? "三色平均光强" : "相对光强"}</span><strong>{light}</strong></div>
          <div><span>{p.rgb ? "绿光 · " : ""}{lesson.measure}</span><strong>{measure(note)}</strong></div>
        </div>
        {dial(lesson.controls[0]!, true)}
      </div>
      <div className="wo-panel wo-profile">
        <div className="wo-row"><span>{axis ? "透射率" : "相对光强"} · {coordinate} ({unit})</span>
          <button type="button" aria-pressed={!!reference} onClick={()=>pin(reference ? undefined : p)}>{reference ? "移除对照" : axis ? "保留角度对照" : "保留曲线对照"}</button></div>
        <Profile id={id} settings={p} position={position} onMove={move} reference={reference}/>
        {!axis && <input className="wo-probe" aria-label="移动探针" type="range" min={lo} max={hi} step={0.01} value={position} onChange={e=>move(e.target.valueAsNumber)}/>}
        {reference && <p className="wo-reference">虚线 · {describe(id, reference)}{axis && " · 透射率 " + pct(reading(id, reference, reference.angleDeg))}</p>}
      </div>
      <div className="wo-panel wo-controls">
        <h3><SlidersHorizontal size={17}/>实验条件</h3>
        {film && <div className="wo-picks">{[false,true].map(rgb=><button type="button" key={String(rgb)} aria-pressed={p.rgb===rgb} onClick={()=>change({rgb})}>
          {rgb ? <><i/>三色合光</> : "单色光"}</button>)}</div>}
        {axis && <div className="wo-picks">{[0,45,60,90].map(deg=><button type="button" key={deg} aria-pressed={p.angleDeg===deg} onClick={()=>change({angleDeg:deg})}>{deg}°</button>)}</div>}
        {lesson.controls.map(control=>dial(control))}
        <Apparatus id={id} p={p} x={position}/>
        {id === "double-slit" && <Link className="wo-more" to={slitWorkbenchLink(p,position)}>进入双缝手动测量台 <ArrowUpRight size={16}/></Link>}
        {id === "three" && <p className="wo-help">首尾两片固定在 0° 和 90°。没有中间片时，透射率为零。</p>}
        {id === "polarizers" && <p className="wo-help">起偏片固定在 0°，检偏片角度相对水平方向逆时针计量。</p>}
        <button type="button" className="wo-save" onClick={()=>{animate(undefined);record(note);}}><Plus size={18}/>记录这一组 <span aria-live="polite">已记 {count} 组</span></button>
      </div>
    </div>
    <div className="wo-learning">
      <div className="wo-panel"><h3>从现象到公式</h3><strong>{lesson.formula}</strong>
        <p>{lesson.explanation}</p>
        <p className="wo-help">{boundary(id)}</p></div>
      <div className="wo-panel"><h3>动手验证</h3><p>{lesson.task}</p>
        <div className="wo-picks">{lesson.options.map((opt,i)=><button key={opt} type="button" aria-pressed={i===choice} onClick={()=>choose(i)}>{opt}</button>)}</div>
        <p aria-live="polite">{choice === undefined ? "先猜一猜，再保留对照，改变一个条件来检验。" :
          (choice === lesson.correct ? "判断正确。" : "再试一次。") + lesson.why}</p>
        <button type="button" className="wo-trial" onClick={verify}>
          <Play size={14}/>演示验证 · {lesson.controls[0]![1]} {trials[id].join(" → ")} {lesson.controls[0]![2]}
        </button>
      </div>
    </div>
  </section>;
}

function boundary(id: WaveKind) {
  if (reflective(id)) return "正入射、等振幅双光束近似，忽略多次反射和吸收。合光按三色光强取平均，特征量按绿光计算。颜色与亮度为显示示意。";
  if (polarized(id)) return "理想偏振片，沿透光轴的分量全部通过，垂直分量完全被阻挡。图中依次给出各片后的相对光强。";
  return (id === "double-slit" ? "屏坐标以双缝中垂线为零点。" : "单色平行光，夫琅禾费衍射。焦距 f = 500 mm，坐标 x = f sin θ。") +
    "曲线按中央峰值归一化，提亮弱纹仅改变显示。";
}
