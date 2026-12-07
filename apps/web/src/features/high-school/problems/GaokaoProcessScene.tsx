import { useContext, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Crosshair, Pause, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { NationalInductionWorkbench } from "./NationalInductionWorkbench";
import { InductionFilm } from "./InductionFilm";
import { GaokaoPaperFilm } from "./GaokaoPaperFilm";
import { LessonActivity, LessonDestination } from "./lessonActivity";
import { GaokaoApparatusDiagram } from "./GaokaoApparatusDiagram";
import { formatSceneValue as fmt, gaokaoSceneModel, type SceneModel } from "./gaokaoSceneModels";
import { gaokaoVisualTheme } from "./gaokaoVisualThemes";
import "./GaokaoProcessScene.css";

const readingUnits: Record<number, string> = {
  5: "N", 6: "mv/(qB)", 7: "m/s", 8: "mgd", 9: "N", 11: "mg",
  12: "μs", 13: "m", 15: "N", 18: "N·s", 19: "μmg"
};
function playbackMode(index: number) {
  if ([6,13,14,18].includes(index)) return "时间回放";
  if ([7,9,19,21,22].includes(index)) return "沿位移扫描";
  if ([3,8,11,16].includes(index)) return "沿角度扫描";
  return "参数扫描";
}

const lineStyles = [undefined, "6 3", "2 3"] as const;
const figureTitles: Record<number, string> = {
  2: "碰后共速与能量分配", 3: "圆笼端视图", 4: "弹性碰撞", 5: "串联线圈",
  6: "分区磁场中的轨迹", 7: "绳与叠放物体", 8: "平行板间的摆球", 9: "滑轮与传送带",
  10: "水平轨道上的两物块", 11: "轻杆上的小球", 12: "两段飞行计时", 13: "球壳参考系",
  14: "离子飞向探测器", 15: "导体棒受力", 16: "磁场中的圆弧", 17: "弹球首次碰撞",
  18: "气垫导轨", 19: "三角形磁区", 20: "液态合金流动", 21: "电子束偏转", 22: "粒子束与小孔"
};
function sceneStyle(index: number): CSSProperties {
  const theme = gaokaoVisualTheme(index);
  return {
    "--gk-signal": theme.accent,
    "--gk-first": theme.series[0],
    "--gk-second": theme.series[1],
    "--gk-third": theme.series[2]
  } as CSSProperties;
}

function RelationshipGraph({ model, x, index, tracked }: { model: SceneModel; x: number; index: number; tracked: number }) {
  const id = useId();
  const [xmin, xmax] = model.xRange;
  const [ymin, ymax] = model.yRange;
  const { series } = gaokaoVisualTheme(index);
  const left = 56, top = 15, width = 217, height = 113, bottom = top + height;
  const px = (value: number) => left + width * (value - xmin) / (xmax - xmin);
  const py = (value: number) => bottom - height * (value - ymin) / (ymax - ymin);
  const cx = px(x);
  const y = model.curves[tracked].at(x);
  const cy = py(y);
  const yText = fmt(y), xText = fmt(x);
  const xBadgeWidth = 12 + xText.length * 7.3;
  const badgeX = Math.max(left, Math.min(284 - xBadgeWidth, cx - xBadgeWidth / 2));
  const ink = series[tracked];
  const paths = useMemo(() => model.curves.map(curve => Array.from({ length: 257 }, (_, i) => {
    const value = xmin + (xmax - xmin) * i / 256;
    return (left + width * i / 256).toFixed(2) + "," + (bottom - height * (curve.at(value) - ymin) / (ymax - ymin)).toFixed(2);
  }).join(" ")), [model, xmin, xmax, ymin, ymax, bottom]);
  return <svg className="gk-relationship" viewBox="0 0 286 156" role="img" aria-label={model.yLabel + "随" + model.xLabel + "的变化，当前追踪" + model.curves[tracked].name}>
    <defs><clipPath id={id}><rect x={left - 1} y="0" width={px(x) - left + 1} height="150"/></clipPath></defs>
    {[0,.25,.5,.75,1].map((t, i) => <g key={t}>
      <line x1={left} y1={top + t * height} x2={left + width} y2={top + t * height} className="gk-draw-grid"/>
      <line x1={left + t * width} y1={top} x2={left + t * width} y2={bottom} className="gk-draw-grid"/>
      {i % 2 === 0 && Math.abs(top + t * height - cy) > 15 && <text x={left - 7} y={top + t * height + 4} textAnchor="end">{fmt(ymax - t * (ymax - ymin))}</text>}
    </g>)}
    {badgeX > left + 6 + 7.4 * fmt(xmin).length && <text x={left} y="147">{fmt(xmin)}</text>}
    {badgeX + xBadgeWidth < left + width - 6 - 7.4 * fmt(xmax).length && <text x={left + width} y="147" textAnchor="end">{fmt(xmax)}</text>}
    <line x1={left} y1={py(0)} x2={left + width} y2={py(0)} className="gk-zero-axis"/>
    <line x1={left} y1={top} x2={left} y2={bottom} className="gk-zero-axis"/>
    {index === 9 && <polygon points={`${left},${py(0)} ${px(x)},${py(0)} ${px(x)},${py(model.curves[0].at(x))}`} fill={series[0]} opacity=".22"/>}
    {paths.map((points, i) => <g key={i} fill="none" stroke={series[i]} strokeDasharray={lineStyles[i]} strokeLinejoin="round">
      <polyline points={points} strokeWidth="1.3" opacity=".33"/>
      <polyline points={points} strokeWidth="2.6" clipPath={`url(#${id})`}/>
    </g>)}
    {index === 3 && [0,120,240].map(a => <circle key={a} cx={px(a)} cy={py(model.curves[0].at(a))} r="3" fill={series[0]}/>)}
    <path d={`M${left} ${cy} H${cx} V${bottom}`} fill="none" stroke={ink} strokeWidth="1.15" strokeDasharray="2 3" opacity=".85"/>
    <g className="gk-probe" style={{color: ink}}>
      <rect x="1" y={cy-9} width={left-7} height="18" rx="3"/>
      <path d={`M${left-7} ${cy-3} l4 3 -4 3 z`} fill={ink}/>
      <text x={(left-6)/2} y={cy+4} textAnchor="middle">{yText}</text>
      <path d={`M${cx} ${bottom+2} l-3 5 h6 z`} fill={ink}/>
      <rect x={badgeX} y={bottom+7} width={xBadgeWidth} height="18" rx="3"/>
      <text x={badgeX + xBadgeWidth/2} y={bottom+20} textAnchor="middle">{xText}</text>
    </g>
    {model.curves.map((curve, i) => {
      const cx = px(x), cy = py(curve.at(x));
      return <g key={curve.name} fill={series[i]} stroke="#152a35" strokeWidth="1.6">
        {i === tracked && <circle cx={cx} cy={cy} r="7.5" stroke={ink} strokeWidth="1.3" fill={ink} fillOpacity=".22"/>}
        {i === 1 ? <path d={`M ${cx} ${cy-5} l 5 5 -5 5 -5 -5 z`}/> : <circle cx={cx} cy={cy} r={i === 0 ? 3.7 : 3}/>}
      </g>;
    })}
  </svg>;
}

function ModelViews({ index, model, x }: { index: number; model: SceneModel; x: number }) {
  const [tracked, setTracked] = useState(0);
  const { series } = gaokaoVisualTheme(index);
  return <>
    <div className="gk-process-displays">
      <figure className="gk-apparatus-figure">
        <figcaption>{figureTitles[index]}</figcaption>
        <GaokaoApparatusDiagram index={index} x={x} model={model}/>
      </figure>
      <figure className="gk-graph-figure">
        <figcaption>{model.yLabel}</figcaption>
        <RelationshipGraph model={model} x={x} index={index} tracked={tracked}/>
        <div className="gk-axis-label">{model.xLabel}</div>
      </figure>
    </div>
    <div className="gk-process-readings" role="group" aria-label="曲线读数">
      {model.curves.map((curve,i) => {
        const value = <><span className="gk-reading-name"><i aria-hidden="true" style={{borderColor: series[i]}}/>{curve.name}</span>
          <strong>{fmt(curve.at(x))}{readingUnits[index] && " " + readingUnits[index]}</strong></>;
        if (model.curves.length === 1) return <div key={curve.name} className="gk-reading">{value}</div>;
        return <button key={curve.name} type="button" className="gk-reading" aria-pressed={tracked === i}
          aria-label={"追踪" + curve.name} title={"在坐标轴上读取" + curve.name} style={{"--probe-color": series[i]} as CSSProperties}
          onClick={() => setTracked(i)}>{value}<Crosshair aria-hidden="true" size={14}/></button>;
      })}
    </div>
  </>;
}

function Player({ index, model, active }: { index: number; model: SceneModel; active: boolean }) {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { if (!active) setPlaying(false); }, [active]);
  const position = useRef(0);
  const seek = (p: number) => { position.current=p; setProgress(p); };
  useEffect(() => {
    if (!playing) return;
    let last: number | undefined;
    let frame = 0;
    const tick = (now: number) => {
      const delta = last === undefined ? 0 : Math.min(100, now-last);
      last=now;
      const p=Math.min(1,position.current+delta/11500);
      position.current=p;
      setProgress(p);
      if (p<1) frame=requestAnimationFrame(tick);
      else setPlaying(false);
    };
    frame=requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  },[playing]);
  const x=model.xRange[0]+progress*(model.xRange[1]-model.xRange[0]);
  return <section className="gk-process" style={sceneStyle(index)} aria-label="可操作的物理模型">
    <h3>{model.title}</h3><p className="gk-process-intro">{model.scope}</p>
    <div className="gk-process-controls">
      <div className="gk-process-actions">
        <button type="button" onClick={()=>{if(progress>=1) seek(0);setPlaying(!playing);}}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?"暂停":progress>=1?"重播":"播放"}</button>
        <button type="button" onClick={()=>{setPlaying(false);seek(0);}} aria-label="重置演示"><RotateCcw size={16}/></button>
      </div>
      <label className="gk-process-seek"><span>{playbackMode(index)} · {model.xLabel}<b>{fmt(x)}</b></span><input type="range" min="0" max="1000" step="1" value={Math.round(progress*1000)} aria-label={model.xLabel} aria-valuetext={fmt(x)} onChange={e=>{setPlaying(false);seek(Number(e.currentTarget.value)/1000);}}/></label>
    </div>
    <ModelViews index={index} model={model} x={x}/>
    <p className="gk-process-equation">{model.equation}</p>
  </section>;
}

export function GaokaoProcessScene({index, active = true, modeHost}:{index:number; active?:boolean; modeHost?: HTMLElement | null}) {
  const [free, setFree] = useState(false);
  const [visitedFree, setVisitedFree] = useState(false);
  const destination = useContext(LessonDestination);
  useEffect(() => { if (destination) setFree(false); }, [destination]);
  const model=gaokaoSceneModel(index);
  const modeControls = <div role="group" aria-label="动态场景模式" className="gk-experience-modes">
      <button type="button" aria-pressed={!free} onClick={() => setFree(false)}><BookOpen size={16}/>全程讲解</button>
      <button type="button" aria-pressed={free} onClick={() => { setVisitedFree(true); setFree(true); }}><SlidersHorizontal size={16}/>自由探索</button>
    </div>;
  return <>
    {modeHost ? createPortal(modeControls, modeHost) : modeControls}
    <div hidden={free}>
      <LessonActivity.Provider value={active && !free}>
        {index === 1 ? <InductionFilm/> : model && <GaokaoPaperFilm index={index} renderModel={(progress, apparatusOnly) => {
          const x = model.xRange[0] + progress * (model.xRange[1] - model.xRange[0]);
          if (apparatusOnly) return <div className="gk-process-displays paper-opening-model" style={sceneStyle(index)}>
            <figure className="gk-apparatus-figure">
              <figcaption>{figureTitles[index]}</figcaption>
              <GaokaoApparatusDiagram index={index} x={x} model={model}/>
              <div className="paper-opening-reading">{playbackMode(index)} · {model.xLabel} <b>{fmt(x)}</b></div>
            </figure>
          </div>;
          return <div className="gk-process" style={sceneStyle(index)}>
            <p className="gk-process-intro">{model.scope}</p>
            <ModelViews index={index} model={model} x={x}/>
            <div className="pl-model-readout">{playbackMode(index)} · {model.xLabel} <b>{fmt(x)}</b></div>
            <p className="gk-process-equation">{model.equation}</p>
          </div>;
        }}/>}
      </LessonActivity.Provider>
    </div>
    {visitedFree && <div hidden={!free}>{index === 1
      ? <NationalInductionWorkbench active={active && free}/>
      : model && <Player index={index} model={model} active={active && free}/>}</div>}
  </>;
}
