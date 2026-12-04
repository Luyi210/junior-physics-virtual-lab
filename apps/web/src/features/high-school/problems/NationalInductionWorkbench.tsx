import { useEffect, useId, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { fieldWidthInSides, inductionAtSpeed, lastSpeed } from "./nationalInductionModel";
import "./NationalInductionWorkbench.css";

const phases = [
  { id: "enter", title: "进入磁场", sample: 0.63, text: "PQ 边先切割磁感线，穿入线框的磁通量增加。安培力阻碍运动，拉力随速度增大。" },
  { id: "inside", title: "完全进入", sample: 1.8, text: "整个线框都在匀强磁场内，磁通量保持不变。感应电流为零，拉力等于 F₀。" },
  { id: "leave", title: "穿出磁场", sample: 2.61, text: "PQ 边已越过上边界，MN 边仍在切割磁感线。感应电流反向，安培力依然阻碍运动。" }
] as const;
const plotX = (speed: number) => 35 + speed / lastSpeed * 222;
const plotY = (force: number) => 178 - force * 23;
const pullTrace = `M35 ${plotY(1)} L${plotX(1)} ${plotY(3)} M${plotX(1)} ${plotY(1)} H${plotX(2.5)} M${plotX(2.5)} ${plotY(6)} L257 ${plotY(1+2*lastSpeed)}`;

export function NationalInductionWorkbench({ active = true }: { active?: boolean }) {
  const [speed, setSpeed] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { if (!active) setPlaying(false); }, [active]);
  const id = useId();
  const drag = useRef<{ pointer: number; offsetY: number } | null>(null);
  useEffect(() => {
    if (!playing) return;
    let previous: number | undefined;
    let frame: number;
    const tick = (now: number) => {
      if (previous !== undefined) {
        const advance = Math.min(now - previous, 100) * lastSpeed / 13500;
        setSpeed(value => Math.min(lastSpeed, value + advance));
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  useEffect(() => { if (speed >= lastSpeed) setPlaying(false); }, [speed]);
  const state = inductionAtSpeed(speed);
  const phase = phases.find(item => item.id === state.phase)!;
  const side = 22, bottom = 175, top = bottom - fieldWidthInSides * side;
  const y = bottom - state.distance * side;
  const select = (value: number) => { setPlaying(false); setSpeed(value); };
  function figureY(event: PointerEvent<SVGRectElement>) {
    const svg = event.currentTarget.ownerSVGElement;
    const matrix = svg?.getScreenCTM();
    if (!matrix) return null;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()).y;
  }
  function startDrag(event: PointerEvent<SVGRectElement>) {
    const pointerY = figureY(event);
    if (pointerY === null || drag.current || event.button !== 0) return;
    setPlaying(false);
    drag.current = { pointer: event.pointerId, offsetY: pointerY - y };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function moveCoil(event: PointerEvent<SVGRectElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const pointerY = figureY(event);
    if (pointerY === null) return;
    const distance = Math.max(0, (bottom - pointerY + drag.current.offsetY) / side);
    setSpeed(Math.min(lastSpeed, Math.sqrt(distance)));
  }
  return <section className="gk-induction" aria-label="线框穿越磁场的定量演示">
    <div className="gk-induction-plots">
      <figure>
        <figcaption>线框位置 <span>磁场向里 · 可上下拖动线框</span></figcaption>
        <svg viewBox="0 0 280 214" role="img" aria-label={phase.title + "，感应电流" + state.current}>
          <defs><pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse"><path d="m7 7 6 6m0-6-6 6" stroke="currentColor" opacity=".35"/></pattern></defs>
          <rect x="20" y={top} width="238" height={bottom-top} fill="#1b4950"/>
          <rect x="20" y={top} width="238" height={bottom-top} fill={`url(#${id})`}/>
          {[top,bottom].map(h=><line key={h} x1="16" y1={h} x2="260" y2={h} stroke="#79d3eb" strokeDasharray="5 5"/>)}
          <rect x="118" y={Math.max(y,top)} width={side} height={side * state.overlap} fill="#71d9d1" opacity=".42"/>
          <rect x="118" y={y} width={side} height={side} rx=".6" fill="none" stroke="#ecaa77" strokeWidth="2.8"/>
          {state.current !== "零" && <path transform={`translate(129 ${y}) scale(${state.current === "逆时针" ? -1 : 1} 1)`}
            d="M-4 -4 L4 0 L-4 4 Z" fill="#fff1bf" stroke="#523f24" strokeWidth=".6"/>}
          <g fill="#fff"><text x="105" y={y+3}>Q</text><text x="146" y={y+3}>P</text><text x="104" y={y+side+6}>M</text><text x="146" y={y+side+6}>N</text></g>
          {state.speed > 0 && <g>
            <path d={`M169 ${y+side} v${-state.speed*10} m-3 4 3-4 3 4`} stroke="#9ed5ff" strokeWidth="2" fill="none"/>
            <text x="176" y={y+side-state.speed*5+3} fill="#9ed5ff">v</text>
          </g>}
          <rect className="gk-induction-grip" x="106" y={y-10} width="48" height={side+20} fill="transparent"
            onPointerDown={startDrag} onPointerMove={moveCoil}
            onLostPointerCapture={() => { drag.current = null; }}/>
        </svg>
      </figure>
      <figure>
        <figcaption>拉力与速度 <span>亮点对应当前时刻</span></figcaption>
        <svg viewBox="0 0 280 214" role="img" aria-label="拉力随速度的三段曲线，坐标按原题单位归一化">
          <path d="M35 10V178H268" fill="none" stroke="#98b6c0"/>
          <g fill="#c7dbe0"><text x="6" y="16">F/F₀</text><text x="238" y="208">v/v₀</text></g>
          {[1,3,6].map(f=><g key={f}><line x1="35" x2="257" y1={plotY(f)} y2={plotY(f)} stroke="#53727a" strokeDasharray="2 5"/><text x="19" y={plotY(f)+4}>{f}</text></g>)}
          {[0,1,2.5].map(v=><g key={v}><path d={`M${plotX(v)} 178v4`} stroke="#98b6c0"/><text textAnchor="middle" x={plotX(v)} y="196">{v}</text></g>)}
          <defs><clipPath id={id+"-swept"}><rect x="35" y="0" width={Math.max(0,plotX(state.speed)-35)} height="180"/></clipPath></defs>
          <path d={pullTrace} fill="none" stroke="#738f94" strokeDasharray="4 4" strokeWidth="1.5"/>
          <path d={pullTrace} fill="none" stroke="#79e6de" strokeWidth="2.7" clipPath={`url(#${id}-swept)`}/>
          <path d={`M35 ${plotY(state.pull)} H${plotX(state.speed)} V178`} fill="none" stroke="#ffd191" opacity=".48" strokeDasharray="2 4"/>
          <circle cx={plotX(state.speed)} cy={plotY(state.pull)} r="5" fill="#ffc676" stroke="#0a2431" strokeWidth="2"/>
        </svg>
      </figure>
    </div>
    <div className="gk-induction-readings">
      <span>速度 <b>{state.speed.toFixed(2)} v₀</b></span>
      <span>拉力 <b>{state.pull.toFixed(2)} F₀</b></span>
      <span>线框在磁场内的面积占比 <b>{Math.round(state.overlap * 100)}%</b></span>
      <span>感应电流 <b>{state.current}</b></span>
    </div>
    <div className="gk-induction-transport">
      <button type="button" onClick={() => { if (speed >= lastSpeed) setSpeed(0); setPlaying(!playing); }}>
        {playing ? <Pause size={16}/> : <Play size={16}/>} {playing ? "暂停" : speed >= lastSpeed ? "重播" : "播放"}</button>
      <input aria-label="线框运动进度" aria-valuetext={`${phase.title}，速度为参考速度 v₀ 的 ${speed.toFixed(2)} 倍`} type="range" min="0" max="1000" step="1" value={Math.round(speed/lastSpeed*1000)} onChange={e=>select(Number(e.target.value)/1000*lastSpeed)}/>
      <button aria-label="回到线框起点" type="button" onClick={()=>select(0)}><RotateCcw size={16}/></button>
    </div>
    <div className="gk-induction-stages" aria-label="观察阶段">
      {phases.map(item=><button type="button" key={item.id} aria-pressed={item===phase} onClick={()=>select(item.sample)}>{item.title}</button>)}
    </div>
    <p>{speed===0 ? "初始线框静止，PQ 边贴着磁场边界。播放或拖动时间轴，观察线框位置和图上的拉力。" : speed>=lastSpeed ? "定格在 MN 边刚离开前的极限，此时拉力最大，为 (1 + √29)F₀。完全离开后磁通量保持为零。" : phase.text}</p>
  </section>;
}
