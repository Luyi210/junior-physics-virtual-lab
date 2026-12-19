import { memo, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Axis3D, ChevronRight, Rotate3D, Scan, ScanLine } from "lucide-react";
import { polarized, reflective, type OpticalSettings, type WaveKind } from "@physics-lab/physics/high-school/waveOptics";
import { paintField } from "./lightField";
import { View } from "../instruments/projection";
import { beamColor, renderBench } from "./bench/optics";
import "./OpticalBench.css";

const optics:Record<WaveKind,string> = {
  newton:"平凸透镜与平板", film:"肥皂膜", wedge:"空气劈尖", "double-slit":"双缝",
  slit:"单缝", aperture:"圆孔", grating:"光栅", polarizers:"检偏片", three:"中间偏振片"
};
function lightPath(id:WaveKind,p:OpticalSettings) {
  if (polarized(id)) return ["自然光","起偏片",...(id==="three" ? [optics.three] : []),"检偏片","光屏"];
  const source = p.rgb ? "三色合光" : p.wavelengthNm+" nm";
  if (reflective(id)) return [source,"分光镜",optics[id],"分光镜","目镜"];
  return [source,optics[id],...(id==="double-slit" ? ["光屏"] : ["汇聚透镜","焦平面"])];
}

interface Props { id:WaveKind; settings:OpticalSettings; boost:boolean; running:boolean }
const home = {angle:37, tilt:11};
const constrain = (angle:number,tilt:number) => ({
  angle:Math.max(10,Math.min(58,angle)), tilt:Math.max(4,Math.min(26,tilt))
});

export const OpticalBench = memo(function OpticalBench({id,settings,boost,running}:Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{x:number; y:number; angle:number; tilt:number; pointer:number} | null>(null);
  const [camera, setCamera] = useState(home);
  const [showPath, setPath] = useState(false);
  const intro = useRef<number | undefined>(undefined);
  const current = useRef({id,settings,running,camera,showPath});
  const requestPaint = useRef<(() => void) | null>(null);
  const texture = useRef<HTMLCanvasElement | null>(null);

  // Cache the interference pattern across camera movements. In particular the
  // probe can be dragged without invalidating this surface or the instrument.
  useLayoutEffect(()=>{
    if (!texture.current) texture.current = document.createElement("canvas");
    if (polarized(id)) return;
    const field = texture.current;
    const height=id==="newton" ? 248 : 180;
    if (field.width!==248 || field.height!==height) {field.width=248; field.height=height;}
    const ctx = field.getContext("2d",{alpha:false});
    if (ctx) paintField(ctx,id,settings,boost);
  },[id,settings,boost]);

  useLayoutEffect(()=>{
    current.current={id,settings,running,camera,showPath};
    requestPaint.current?.();
  },[id,settings,running,camera,showPath,boost]);

  useLayoutEffect(()=>{
    const element=canvas.current!;
    const ctx=element.getContext("2d");
    if (!ctx) return;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0, last=-Infinity, started=0;
    const paint=(time:number)=>{
      const {id,settings,running,camera,showPath}=current.current;
      if (running || reduce.matches) intro.current=-Infinity;
      intro.current ??= time;
      const progress=Math.min(1,Math.max(0,(time-intro.current)/3000));
      const moving=!reduce.matches && (progress<1 || running || showPath);
      if (!moving) started=0;
      else if (!started) started=time;
      const angle=camera.angle-13*(1-progress)**3;
      renderBench(new View(ctx,angle,camera.tilt),id,settings,texture.current!,moving ? ((time-started)/2400)%1 : null);
      if (moving && !frame) frame=requestAnimationFrame(tick);
    };
    const tick=(time:number)=>{
      frame=0;
      if (time-last<30) frame=requestAnimationFrame(tick);
      else {last=time; paint(time);}
    };
    // The observer and animation loop live once per mounted bench. Coalesce
    // camera gestures and dial changes without resetting the light path.
    requestPaint.current=()=>{if (!frame) frame=requestAnimationFrame(tick);};
    function resize() {
      const scale=Math.min(2,window.devicePixelRatio || 1);
      const width=Math.round(element.clientWidth*scale), height=Math.round(element.clientHeight*scale);
      if (!width || !height) return;
      if (element.width!==width || element.height!==height) {
        element.width=width; element.height=height;
      }
      paint(performance.now());
    }
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(element);
    reduce.addEventListener("change",resize);
    return ()=>{
      cancelAnimationFrame(frame);
      requestPaint.current=null;
      observer.disconnect();
      reduce.removeEventListener("change",resize);
    };
  },[]);

  function start(e:PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || e.button!==0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,...camera};
    intro.current=-Infinity;
  }
  function move(e:PointerEvent<HTMLCanvasElement>) {
    const last=drag.current;
    if (!last || last.pointer!==e.pointerId) return;
    setCamera(constrain(last.angle+(e.clientX-last.x)*85/e.currentTarget.clientWidth,last.tilt+(e.clientY-last.y)*.15));
  }
  function reset() {
    intro.current=-Infinity;
    setCamera({...home});
  }
  function keyboard(e:KeyboardEvent<HTMLCanvasElement>) {
    const {angle,tilt}=camera;
    if (e.key==="Home") reset();
    else if (e.key==="ArrowLeft" || e.key==="ArrowRight") setCamera(constrain(angle+(e.key==="ArrowLeft" ? -5 : 5),tilt));
    else if (e.key==="ArrowUp" || e.key==="ArrowDown") setCamera(constrain(angle,tilt+(e.key==="ArrowUp" ? 3 : -3)));
    else return;
    intro.current=-Infinity;
    e.preventDefault();
  }
  const path=lightPath(id,settings);
  return <div className="wo-bench">
    <div className="wo-hud">
      <span><Axis3D size={17}/>三维光具座</span>
      <div>
        <button type="button" aria-pressed={showPath} title="显示光路与传播方向（慢放示意）" onClick={()=>setPath(!showPath)}><ScanLine size={16}/>光路</button>
        <button type="button" aria-label="复位视角" title="复位视角" onClick={reset}><Scan size={17}/></button>
      </div>
    </div>
    <canvas ref={canvas} tabIndex={0} role="group" aria-label={"三维装置，"+path.join("，")+"。拖动或按方向键旋转，Home 复位。"}
      onPointerDown={start} onPointerMove={move} onLostPointerCapture={()=>{drag.current=null;}} onKeyDown={keyboard} onDoubleClick={reset}/>
    {showPath ? <div className="wo-beam-path">
      {path.map((label,i)=><span key={i}>{i ? <ChevronRight size={13}/> : <i style={{background:beamColor(id,settings)}}/>}{label}</span>)}
    </div> : <div className="wo-hint"><Rotate3D size={15}/>拖动旋转<span>{id==="newton" ? "中心局部放大" : "装置示意"} · 尺寸非等比</span></div>}
  </div>;
});
