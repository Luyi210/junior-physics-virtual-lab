import { useId, useState } from "react";
import type { InductionLessonFocus } from "./inductionLesson";
import { fieldWidthInSides, inductionAtSpeed, lastSpeed } from "./nationalInductionModel";
import "./InductionLessonStage.css";

type Focus = InductionLessonFocus;
type Frame = ReturnType<typeof inductionAtSpeed>;
type FigureView = "apparatus" | "plot";
interface StageProps {
  speed: number;
  progress: number;
  focus: Focus;
  annotation: string;
  sceneId?: string;
}

const phaseLabels = { enter: "进入磁场", inside: "框在场内", leave: "穿出磁场" };
const positionLabel = (state: Frame) => state.speed === 0 ? "初始静止" : phaseLabels[state.phase];
const fmt = (n: number) => Number(n.toFixed(2)).toString();
const side = 21;
const lower = 184;
const upper = lower - fieldWidthInSides * side;
const field = "#65dcd7";
const pullColor = "#ffcf83";
const dragColor = "#b5c8ff";
const trace = "#79e6de";
// With constant acceleration, Δ(v/v₀) = ½ also gives equal physical time
// intervals Δt = v₀/(2a). Mark their positions using x/ℓ = (v/v₀)².
const halfTimePositions = Array.from({ length: Math.floor(lastSpeed * 2) + 1 }, (_, i) => i / 2);

function Dimension({ x, start, end, label }: { x: number; start: number; end: number; label: string }) {
  return <g className="ils-dimension">
    <path d={`M${x} ${start} V${end} M${x-4} ${start} h8 M${x-4} ${end} h8`} />
    <text x={x-5} y={(start+end)/2+4} textAnchor="end">{label}</text>
  </g>;
}

function CurrentArrow({ x, y, direction }: { x: number; y: number; direction: 1 | -1 }) {
  return <path transform={`translate(${x} ${y}) scale(${direction} 1)`} d="M-4.8 -4 L5.3 0 L-4.8 4 Z" fill="#ffe7b0" stroke="#675043" strokeWidth=".65" strokeLinejoin="round" />;
}

function Coil({ x, y, size, state, labels = false }: { x: number; y: number; size: number; state: Frame; labels?: boolean }) {
  const direction = state.current === "逆时针" ? -1 : 1;
  // Along the clockwise SVG perimeter. For each active edge I ∝ v, so the
  // accumulated flow is proportional to the change in v² on that branch.
  const swept = state.phase === "leave" ? state.distance - fieldWidthInSides : state.distance;
  return <g>
    <rect x={x} y={y} width={size} height={size} rx="1.1" className="ils-wire-shadow" strokeWidth={labels ? 5.7 : 4} />
    <rect x={x} y={y} width={size} height={size} rx="1.1" className="ils-wire" strokeWidth={labels ? 3.8 : 2.4} />
    {state.current !== "零" && <>
      {labels && <path d={`M${x} ${y} h${size} v${size} h${-size} Z`} pathLength="100"
        className="ils-current-flow" strokeDasharray="1.4 23.6" strokeDashoffset={-direction * swept * 54} />}
      <CurrentArrow x={x+size/2} y={y} direction={direction} />
      {labels && <CurrentArrow x={x+size/2} y={y+size} direction={direction === -1 ? 1 : -1} />}
    </>}
    {labels && <g className="ils-coil-letters">
      <text x={x-7} y={y-4} textAnchor="end">Q</text><text x={x+size+7} y={y-4}>P</text>
      <text x={x-7} y={y+size+12} textAnchor="end">M</text><text x={x+size+7} y={y+size+12}>N</text>
    </g>}
  </g>;
}

function Lens() {
  return <g aria-hidden="true">
    <circle cx="232" cy="115" r="66.5" className="ils-lens-bezel" />
    <circle cx="232" cy="115" r="62" className="ils-window" />
  </g>;
}

function ForceInset({ state, id }: { state: Frame; id: string }) {
  const origin = 114;
  const scale = 9;
  const drag = state.pull - 1;
  const up = origin-state.pull*scale;
  const down = origin+drag*scale;
  return <g>
    <text className="ils-inset-title" x="232" y="35" textAnchor="middle">线框受力</text>
    <Lens />
    <path d="M178 114 H285 M207 63 V167" className="ils-guide" />
    <line x1="207" x2="207" y1={origin} y2={up} stroke={pullColor} strokeWidth="3.1" markerEnd={`url(#${id}-up)`} />
    {drag > 0 && <line x1="207" x2="207" y1={origin} y2={down} stroke={dragColor} strokeWidth="2.7" strokeDasharray="4 2.4" markerEnd={`url(#${id}-down)`} />}
    <circle cx="207" cy={origin} r="3.7" fill="#f8f5e9" stroke="#19323e" />
    <text x="218" y={Math.max(78, up+2)} className="ils-pull">拉力 F</text>
    <text x="218" y={Math.min(149,Math.max(133, down+1))} className="ils-drag">{drag === 0 ? "安培力为零" : "安培力 f"}</text>
  </g>;
}

function MagnifiedCoil({ state, id }: { state: Frame; id: string }) {
  const size = 56;
  const x = 204, y = 87;
  // Put the field boundaries in the translating frame, in side lengths.
  const bottom = y + state.distance * size;
  const top = bottom - fieldWidthInSides * size;
  return <g>
    <text className="ils-inset-title" x="232" y="35" textAnchor="middle">线框局部放大</text>
    <Lens />
    <g clipPath={`url(#${id}-zoom)`}>
      <rect x="168" y={top} width="128" height={bottom-top} fill={`url(#${id}-flux)`} />
      <rect x="168" y={top} width="128" height={bottom-top} fill={`url(#${id}-field)`} />
      {[top, bottom].map(h => <path key={h} d={`M168 ${h} H296`} className="ils-field-line" />)}
      {state.overlap > 0 && <rect x={x} y={Math.max(top,y)} width={size} height={state.overlap*size} fill={field} fillOpacity=".25" />}
      <Coil x={x} y={y} size={size} state={state} labels />
    </g>
  </g>;
}

function Apparatus({ state, focus, sceneId, id }: { state: Frame; focus: Focus; sceneId?: string; id: string }) {
  const y = lower - state.distance * side;
  const showForce = focus === "force";
  const totalWidth = sceneId === "width" || (focus === "geometry" && !sceneId && state.distance > 1 && state.distance <= fieldWidthInSides);
  const finalSide = sceneId === "exit-speed";
  let measureFrom = lower, measureTo = lower-side, measureName = "ℓ";
  if (totalWidth) {
    measureTo = upper;
    measureName = "L";
  } else if (finalSide) {
    measureFrom = upper;
    measureTo = upper - side;
  }
  const atEntryLimit = state.phase === "enter" && state.speed > .99999;
  const coverage = atEntryLimit ? "趋近 100%" : state.speed === lastSpeed ? "趋近 0%" : `${Math.round(state.overlap * 100)}%`;
  const velocity = atEntryLimit ? "趋近 v₀" : state.speed === 0 ? "0" : `${fmt(state.speed)} v₀`;
  const showTimes = sceneId === "acceleration" || sceneId === "side" || sceneId === "width";
  return <figure id={`${id}-apparatus`} className="ils-figure" data-figure="apparatus" data-emphasis={["apparatus","geometry","force"].includes(focus) || undefined}>
    <figcaption><strong>线框与磁场</strong><span className="ils-phase">{positionLabel(state)}</span></figcaption>
    <svg viewBox="0 0 312 218" role="img" aria-label={`${positionLabel(state)}，磁场垂直纸面向里，框内覆盖率 ${Math.round(100*state.overlap)}%，感应电流${state.current}`}>
      <defs>
        <linearGradient id={`${id}-flux`} x2="1" y2=".36" gradientUnits="objectBoundingBox">
          <stop stopColor="#1c545f" /><stop offset=".62" stopColor="#16444e" /><stop offset="1" stopColor="#193c47" />
        </linearGradient>
        <pattern id={`${id}-field`} width="15" height="15" patternUnits="userSpaceOnUse"><path d="m5.5 5.5 4 4m0-4-4 4" fill="none" stroke="#9ee1e0" strokeWidth="1" opacity=".67" /></pattern>
        <clipPath id={`${id}-zoom`}><circle cx="232" cy="115" r="61.5" /></clipPath>
        {[["up",pullColor],["down",dragColor]].map(([name,color]) =>
          <marker key={name} id={`${id}-${name}`} viewBox="0 0 6 6" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="userSpaceOnUse">
            <path d="M0 0 L6 3 L0 6 Z" fill={color} />
          </marker>)}
      </defs>
      <text x="28" y="21" className="ils-inset-title">× 磁场向里</text>
      <rect x="27" y={upper} width="114" height={lower-upper} fill={`url(#${id}-flux)`} />
      <rect x="27" y={upper} width="114" height={lower-upper} fill={`url(#${id}-field)`} />
      <path d={Array.from({length: 26}, (_, i) => `M142 ${lower - i * side / 4} h${i % 4 === 0 ? 5 : 2}`).join(" ")} className="ils-scale" />
      {[upper,lower].map(h => <path key={h} d={`M23 ${h} H145`} className="ils-field-line" />)}
      {showTimes && <g aria-label="等时间隔的线框前沿位置">
        <path d={`M47 ${lower} V${y}`} className="ils-strobe-line" />
        {halfTimePositions.filter(v => v <= state.speed).map(v =>
          <circle key={v} cx="47" cy={lower-v*v*side} r="2.25" className="ils-strobe-dot"/>)}
        <path d={`M42 ${y} h10`} stroke="#fff1ba" strokeWidth="1.5"/>
        <text x="44" y="214" textAnchor="middle" className="ils-strobe-key">等时位点</text>
      </g>}
      {focus === "geometry" && <>
        <Dimension x={21} start={measureFrom} end={measureTo} label={measureName} />
        <path d={`M26 ${measureTo} H70`} className="ils-measure-guide" />
      </>}
      <path d={`M78 ${lower} V${y}`} className="ils-travel" />
      <path d={`M92 ${y+side/2} H111 L158 115 H166`} className="ils-lens-leader" />
      {state.overlap>0 && <rect x="67" y={Math.max(upper,y)} height={side*state.overlap} width={side} fill={field} fillOpacity=".56" />}
      <Coil x={67} y={y} size={side} state={state} />
      {state.speed>0 && <g stroke="#ecf3f5" strokeWidth="1.6" fill="none">
        <path d={`M100 ${y+side*.8} v${-(8+4*state.speed)} m-3 4 3-4 3 4`} />
      </g>}
      {showForce ? <ForceInset state={state} id={id} /> : <MagnifiedCoil state={state} id={id} />}
      <text x="232" y="202" textAnchor="middle" className="ils-subtext">
        {showForce ? "合力恒定 · 向上" : state.speed===lastSpeed ? "MN 离场前的极限" : state.current==="零" ? "感应电流为零" : `电流${state.current}`}
      </text>
    </svg>
    <div className="ils-readout"><span>速度 <b>{velocity}</b></span><span className="ils-coverage">场内面积 <b>{coverage}</b>
      <i aria-hidden="true" style={{transform: `scaleX(${state.overlap})`}}/></span></div>
  </figure>;
}

const plotLeft = 36, plotRight = 281, baseline = 177, verticalScale = 22.1;
const plotX = (speed: number) => plotLeft + speed / lastSpeed * (plotRight-plotLeft);
const plotY = (force: number) => baseline - force*verticalScale;
const point = (speed: number, force: number) => `${plotX(speed)},${plotY(force)}`;

/** Draw the portion of an ideal-limit segment actually swept by the playhead. */
function segment(start: number, end: number, limit: number, value: (u: number) => number) {
  if (limit <= start) return "";
  const stop = Math.min(end,limit);
  return `M${point(start,value(start))} L${point(stop,value(stop))}`;
}

function partialArea(start: number, end: number, speed: number) {
  if (speed <= start) return "";
  const stop = Math.min(speed,end);
  return `M${point(start,0)} L${point(start,2*start)} L${point(stop,2*stop)} L${point(stop,0)} Z`;
}

function ForcePlot({ state, focus, progress, sceneId, id }: { state: Frame; focus: Focus; progress: number; sceneId?: string; id: string }) {
  const impulse = focus === "impulse";
  const value = (v: number) => (impulse ? 0 : 1) + 2*v;
  const plateau = impulse ? 0 : 1;
  const lines = (limit: number) => [segment(0,1,limit,value),segment(1,2.5,limit,()=>plateau),segment(2.5,lastSpeed,limit,value)].join(" ");
  const yValue = impulse ? state.pull-1 : state.pull;
  const areaEntry = Math.min(1,state.speed**2);
  const areaExit = Math.max(0,state.speed**2-fieldWidthInSides);
  const rightTick = sceneId === "width" || sceneId === "exit-speed" || sceneId === "peak" || impulse;
  const slope = focus === "slope";
  const signalColor = impulse ? dragColor : pullColor;
  const cx = plotX(state.speed), cy = plotY(yValue);
  return <figure id={`${id}-plot`} className="ils-figure" data-figure="plot" data-emphasis={!["apparatus","geometry"].includes(focus) || undefined}>
    <figcaption><strong>{impulse ? "安培力与速度" : "拉力与速度"}</strong><span>{impulse ? "面积 ÷ a → 冲量" : slope ? "读斜率" : "图线随线框描出"}</span></figcaption>
    <svg viewBox="0 0 312 218" role="img" aria-label={impulse ? "安培力大小随速度的分段图，阴影表示两段安培力对速度的积分" : "拉力随速度的原题图像，亮点表示线框此刻的状态"}>
      <defs>
        <pattern id={`${id}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse"><path d="m-1 1 2-2 m-1 7 6-6 m-1 7 2-2" stroke={pullColor} strokeWidth="1" opacity=".92" /></pattern>
      </defs>
      {[.5,1,1.5,2,2.5].map(v => <path key={v} d={`M${plotX(v)} 26 V${baseline}`} className="ils-graph-grid" />)}
      <text x="12" y="17" className="ils-axis-title">{impulse ? "|f| / F₀" : "F / F₀"}</text>
      {(impulse ? [2,5] : [1,3,6]).map(val => <g key={val}>
        <path d={`M${plotLeft} ${plotY(val)} H${plotRight}`} className="ils-guide" />
        {Math.abs(plotY(val) - cy) > 15 && <text x={plotLeft-8} y={plotY(val)+4} textAnchor="end">{val}</text>}
      </g>)}
      <path d={`M${plotLeft} 24 V${baseline} H303 m-6 -3 6 3 -6 3 M${plotLeft-3} 30 l3 -6 3 6`} className="ils-axes" />
      {[0,1,2.5].map(v => <g key={v}>
        <path d={`M${plotX(v)} ${baseline} v4`} className="ils-axes" />
        <text textAnchor="middle" x={plotX(v)} y={baseline+17}>{v===2.5 && !rightTick ? "v₁/v₀" : v}</text>
      </g>)}
      <text x="298" y="211" textAnchor="end" className="ils-axis-title">v / v₀</text>
      <path d={lines(lastSpeed)} className="ils-trace-base" />
      {impulse && <g>
        <path d={partialArea(0,1,state.speed)} fill={field} opacity=".4" />
        <path d={partialArea(2.5,lastSpeed,state.speed)} fill={pullColor} opacity=".35" />
        <path d={partialArea(2.5,lastSpeed,state.speed)} fill={`url(#${id}-hatch)`} />
      </g>}
      {slope && <g opacity={Math.min(1,progress*4)}>
        <path d={`M${point(0,1)} L${point(1,1)} L${point(1,3)} Z`} fill={dragColor} fillOpacity=".12" stroke={dragColor} strokeWidth="1.4" strokeDasharray="4 3" />
        <text x={plotX(1)+7} y={plotY(2)+4} className="ils-blue">ΔF = 2F₀</text>
        <text x={plotX(.5)} y={plotY(1)+15} textAnchor="middle" className="ils-blue">Δv = v₀</text>
      </g>}
      <path d={lines(state.speed)} className="ils-trace-active" />
      {[1,2.5].filter(v => v <= state.speed).map(v => <g key={v} className="ils-branch-ends">
        <circle cx={plotX(v)} cy={plotY(v === 1 ? value(v) : plateau)} r="2.8" fill="#132935" stroke={trace} />
        <circle cx={plotX(v)} cy={plotY(v === 1 ? plateau : value(v))} r="2.5" fill={trace} />
      </g>)}
      <g style={{color: signalColor}}>
        <path d={`M${plotLeft} ${cy} H${cx} V${baseline}`} className="ils-scanner" />
        <rect x="1" y={cy-9} width="32" height="18" rx="3" className="ils-probe-badge"/>
        <text x="17" y={cy+4} textAnchor="middle" className="ils-probe-value">{fmt(yValue)}</text>
        <path d={`M${cx} ${baseline+1} l-3 5 h6 z`} fill={signalColor}/>
        <circle cx={cx} cy={cy} r="7.6" fill={signalColor} fillOpacity=".15" stroke={signalColor} strokeWidth="1.2" />
        <circle cx={cx} cy={cy} r="4" fill={signalColor} stroke="#152a34" strokeWidth="1.3" />
      </g>
    </svg>
    <div className="ils-readout">{impulse
      ? <><span>入场冲量 <b className="ils-entry">{fmt(areaEntry)} mv₀</b></span><span>出场冲量 <b className="ils-exit">{fmt(areaExit)} mv₀</b></span></>
      : <><span>拉力 <b className="ils-pull">{fmt(state.pull)} F₀</b></span><span>安培力大小 <b className="ils-drag">{fmt(state.pull-1)} F₀</b></span></>}
    </div>
  </figure>;
}

export function InductionLessonStage({ speed, progress, focus, annotation, sceneId }: StageProps) {
  const id = useId();
  const state = inductionAtSpeed(speed);
  const scene = sceneId ?? focus;
  const [selection, setSelection] = useState<{ scene: string; view: FigureView } | null>(null);
  const primaryView = focus === "plot" || focus === "slope" || focus === "impulse" ? "plot" : "apparatus";
  const selectedView = selection?.scene === scene ? selection.view : primaryView;
  return <div className="ils-stage">
    <div className="ils-view-switch" role="group" aria-label="切换讲解图">
      {(["apparatus", "plot"] as const).map(view =>
        <button type="button" key={view} aria-pressed={selectedView === view} aria-controls={`${id}-${view}`}
          onClick={() => setSelection({ scene, view })}>{view === "apparatus" ? "装置" : "图像"}</button>)}
    </div>
    <div className="ils-pair" data-selected={selectedView}>
      <Apparatus state={state} focus={focus} sceneId={sceneId} id={id} />
      <ForcePlot state={state} focus={focus} progress={progress} sceneId={sceneId} id={id} />
    </div>
    <p className="ils-caption">{annotation}</p>
  </div>;
}
