import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import {
  Axis3D,
  ChartNoAxesColumn,
  Eye,
  Hand,
  Minus,
  Move3D,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scan,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { applyGrip, dialText, dialValue, guides, handleParameters, secondParameters, type Lab } from "./guide";
import { clamp, Studio, type Anchor, type Camera, type Grip } from "./studio";
import { frameFor, frameGrip, homeFor, limit } from "./framing";
import { InstrumentReadings } from "./InstrumentReadings";
import { pinReading, type Comparison } from "./comparison";
import { painters } from "./painters";
import "./InstrumentBench.css";

type Props = {
  lab: Lab;
  views: ReactNode;
  reference: Comparison | null;
  setReference: (ref: Comparison | null) => void;
  running: boolean;
  toggle: () => void;
  seek: (time: number) => void;
  onFailure: () => void;
};
type Gesture = {
  pointer: number;
  x: number;
  y: number;
  camera: Camera;
  width: number;
  ratio: number;
  grip?: Anchor;
  second: boolean;
  initial: number;
};
const arrows = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"];

// A small local camera, never a second simulation clock. The moving parts of a
// timed experiment are drawn exclusively from the page's current frame.
export function InstrumentBench({ lab, views, reference, setReference, seek, onFailure, running, toggle }: Props) {
  const { experimentId: id, parameters, simulation } = lab;
  const guide = guides[id],
    main = handleParameters[id],
    extra = secondParameters[id];
  const [selected, setSelected] = useState(false);
  const param = selected && extra ? extra : main;
  const hint = selected && guide.second ? guide.second.hint : guide.hint;
  const comparison = reference?.id === id;
  const home = homeFor(id);
  const value = dialValue(lab, param),
    shown = dialText(lab, param);
  const locked = guide.key === "mode" && lab.capacitorSwitchDisabled;
  const [aids, setAids] = useState(true);
  const [flow, setFlow] = useState(true);
  const [adjusting, setAdjusting] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [camera, setCamera] = useState(home);
  const [showNote, setNote] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<HTMLSpanElement>(null);
  const secondHandle = useRef<HTMLSpanElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const grip = useRef<Grip | null>(null);
  const visibleCamera = useRef(home);
  const intro = useRef<number | undefined>(undefined);
  const redraw = useRef<(() => void) | null>(null);
  const latest = useRef({ lab, aids, camera, flow, zoom, selected, onFailure });

  useLayoutEffect(() => {
    latest.current = { lab, aids, camera, flow, zoom, selected, onFailure };
    redraw.current?.();
  }, [lab, aids, camera, flow, zoom, selected, onFailure]);
  useLayoutEffect(() => {
    const element = canvas.current!,
      target = handle.current!;
    const ctx = element.getContext("2d");
    if (!ctx) {
      latest.current.onFailure();
      return;
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let request = 0,
      last = -Infinity,
      active = true,
      disposed = false,
      phase = 0,
      lastPhase = 0;
    let width = 0,
      height = 0;
    const schedule = () => {
      if (!request && !disposed && active && !document.hidden) request = requestAnimationFrame(draw);
    };
    function draw(now: number) {
      request = 0;
      if (disposed || !active || document.hidden || !width || !height) return;
      const { lab, aids, camera, flow, zoom, selected } = latest.current;
      const info = guides[lab.experimentId];
      const animated = !!info.flow && flow && aids && !motion.matches;
      if ((animated || lab.simulation.durationSeconds === 0) && now - last < 26 && !gesture.current) {
        schedule();
        return;
      }
      last = now;
      if (motion.matches || lab.simulation.state.time > 0) intro.current = -Infinity;
      intro.current ??= now;
      const entrance = 1 - clamp((now - intro.current) / 1450);
      const view = (visibleCamera.current = limit({
        angle: camera.angle + 12 * entrance ** 3,
        tilt: camera.tilt + 4 * entrance ** 3,
      }));
      // Draw at the magnified resolution, then move the canvas and its DOM
      // slider together. Never clamp only the slider to the viewport edge.
      const ratio = Math.min(2, window.devicePixelRatio || 1) * zoom;
      const w = Math.round(width * ratio),
        h = Math.round(height * ratio);
      if (element.width !== w || element.height !== h) {
        element.width = w;
        element.height = h;
      }
      if (animated && lastPhase) phase += Math.min(80, now - lastPhase) / 2450;
      lastPhase = animated ? now : 0;
      try {
        const studio = new Studio(ctx!, view, frameFor(lab.experimentId));
        const cycle = lab.experimentId === "gas-pressure-volume" ? phase : phase % 1;
        const next = painters[lab.experimentId](studio, { ...lab, aids, phase: motion.matches || !info.flow || !aids ? null : cycle });
        grip.current = next;
        const project = (anchor: Anchor) => {
          const [x, y] = studio.project(anchor.point);
          return frameGrip([(x * width) / w, (y * height) / h], width, height, zoom);
        };
        const primary = project(next),
          secondary = next.second ? project(next.second) : null;
        const { tx, ty } = selected && secondary ? secondary : primary;
        element.style.transform = zoom === 1 ? "none" : "translate(" + tx + "px," + ty + "px) scale(" + zoom + ")";
        const place = (button: HTMLElement, p: typeof primary) => {
          button.style.left = p.left - p.tx + tx + "px";
          button.style.top = p.top - p.ty + ty + "px";
        };
        place(target, primary);
        if (secondary && secondHandle.current) place(secondHandle.current, secondary);
      } catch {
        disposed = true;
        latest.current.onFailure();
        return;
      }
      if (animated || entrance > 0) schedule();
    }
    const resize = () => {
      width = element.clientWidth;
      height = element.clientHeight;
      last = -Infinity;
      schedule();
    };
    function motionChange() {
      setReduced(motion.matches);
      if (motion.matches) intro.current = -Infinity;
      schedule();
    }
    const observer = new ResizeObserver(resize);
    const visibility =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(entries => {
            active = entries.some(t => t.isIntersecting);
            if (active) schedule();
            else lastPhase = 0;
          });
    observer.observe(element);
    visibility?.observe(element);
    const syncVisibility = () => {
      lastPhase = 0;
      schedule();
    };
    document.addEventListener("visibilitychange", syncVisibility);
    motion.addEventListener("change", motionChange);
    motionChange();
    resize();
    redraw.current = schedule;
    return () => {
      disposed = true;
      cancelAnimationFrame(request);
      redraw.current = null;
      document.removeEventListener("visibilitychange", syncVisibility);
      motion.removeEventListener("change", motionChange);
      observer.disconnect();
      visibility?.disconnect();
    };
  }, []);

  function moveCamera(next: Camera) {
    intro.current = -Infinity;
    setCamera(limit(next));
  }
  function reset() {
    moveCamera(home);
    setZoom(1);
  }
  function start(event: PointerEvent<HTMLElement>, dial: boolean, second = false) {
    if (!event.isPrimary || gesture.current || event.button !== 0 || (dial && (locked || !grip.current))) return;
    const { clientWidth, width } = canvas.current!;
    if (!clientWidth) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const startCamera = visibleCamera.current;
    moveCamera(startCamera);
    if (dial) {
      setSelected(second);
      setAdjusting(true);
    }
    const anchor = second ? grip.current?.second : grip.current;
    gesture.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      camera: startCamera,
      width: clientWidth,
      ratio: width / (clientWidth * zoom),
      grip: dial ? (anchor ?? undefined) : undefined,
      second,
      initial: dialValue(lab, second ? extra : main),
    };
  }
  function move(event: PointerEvent<HTMLElement>) {
    const g = gesture.current;
    if (!g || event.pointerId !== g.pointer) return;
    const dx = event.clientX - g.x,
      dy = event.clientY - g.y;
    if (Math.hypot(dx, dy) < 2) return;
    if (!g.grip) {
      moveCamera({ angle: g.camera.angle + (dx * 95) / g.width, tilt: g.camera.tilt + (dy * 85) / g.width });
      return;
    }
    const active = g.second && extra ? extra : main;
    const delta = (g.second ? guide.second?.axis : guide.axis) === "y" ? dy : dx;
    const n = g.grip.valueAt
      ? g.grip.valueAt(dx * g.ratio, dy * g.ratio)
      : g.initial + (delta / Math.min(g.width * 0.42, 244)) * (active.max - active.min);
    applyGrip(lab, n, active);
  }
  function finish(event: PointerEvent<HTMLElement>) {
    if (event.pointerId !== gesture.current?.pointer) return;
    gesture.current = null;
    setAdjusting(false);
  }
  function keys(event: KeyboardEvent<HTMLElement>, dial: boolean, second = false) {
    const key = event.key;
    if (!arrows.includes(key) && key !== "Home" && key !== "End") return;
    event.preventDefault();
    const sign = key === "ArrowUp" || key === "ArrowRight" ? 1 : -1;
    if (dial) {
      const active = second && extra ? extra : main;
      if (!locked)
        applyGrip(
          lab,
          key === "Home"
            ? active.min
            : key === "End"
              ? active.max
              : dialValue(lab, active) + sign * active.step * (event.shiftKey ? 5 : 1),
          active
        );
    } else if (key === "Home") reset();
    else if (key === "End") moveCamera({ angle: 2, tilt: 2 });
    else
      moveCamera({
        angle: camera.angle + (arrows.indexOf(key) < 2 ? sign * 5 : 0),
        tilt: camera.tilt + (arrows.indexOf(key) > 1 ? sign * 4 : 0),
      });
  }
  const sliding = { onPointerMove: move, onLostPointerCapture: finish, onPointerCancel: finish, onPointerUp: finish };
  return (
    <section className="ib-bench" aria-label="立体实验台" data-instrument={id}>
      <div className="ib-head">
        {views}
        <div className="ib-tools">
          <button type="button" aria-pressed={aids} onClick={() => setAids(!aids)}>
            <Eye aria-hidden size={15} />
            {guide.aid}
          </button>
          {guide.flow && !reduced && (
            <button
              type="button"
              aria-label={(flow ? "暂停" : "播放") + guide.flow}
              title={(flow ? "暂停" : "播放") + guide.flow}
              disabled={!aids}
              onClick={() => setFlow(!flow)}
            >
              {flow ? <Pause aria-hidden size={15} /> : <Play aria-hidden size={15} />}
            </button>
          )}
          <button
            type="button"
            className="ib-compare"
            aria-pressed={comparison}
            title={comparison ? "清除对照，保留正式记录" : "暂存当前读数，调整条件后与新读数对比"}
            onClick={() => setReference(comparison ? null : pinReading(lab))}
          >
            <ChartNoAxesColumn size={15} aria-hidden />
            {comparison ? "清除对照" : "保留对照"}
          </button>
          <button
            type="button"
            aria-label="切换观察角度"
            title="近正面、俯视、立体视角"
            onClick={() => {
              if (camera.angle === 2 && camera.tilt === 2) moveCamera({ angle: 12, tilt: 56 });
              else if (camera.tilt === 56) reset();
              else moveCamera({ angle: 2, tilt: 2 });
            }}
          >
            <Axis3D aria-hidden size={17} />
          </button>
          <button type="button" aria-label="复位视角" title="复位视角" onClick={reset}>
            <RotateCcw aria-hidden size={16} />
          </button>
        </div>
      </div>
      <div className="ib-scene">
        <div className="ib-field">
          <canvas
            ref={canvas}
            tabIndex={0}
            role="group"
            aria-label={"旋转立体装置。拖动或按方向键，Home 复位。" + guide.note}
            onPointerDown={e => start(e, false)}
            {...sliding}
            onDoubleClick={reset}
            onKeyDown={e => keys(e, false)}
          />
          {[main, extra].map((control, index) => {
            if (!control) return null;
            const second = index === 1,
              settings = second && guide.second ? guide.second : guide;
            return (
              <span
                key={control.key}
                ref={second ? secondHandle : handle}
                role="slider"
                tabIndex={locked ? -1 : 0}
                className="ib-grip"
                data-adjusting={adjusting && second === selected}
                data-secondary={second}
                data-selected={second === selected}
                aria-label={"装置上调节" + control.label}
                aria-orientation={settings.axis === "y" ? "vertical" : "horizontal"}
                aria-valuemin={control.min}
                aria-valuemax={control.max}
                aria-valuenow={dialValue(lab, control)}
                aria-valuetext={dialText(lab, control)}
                aria-disabled={!!locked}
                title={settings.hint + "，方向键微调"}
                onFocus={() => setSelected(second)}
                onPointerDown={e => start(e, true, second)}
                {...sliding}
                onKeyDown={e => keys(e, true, second)}
              />
            );
          })}
          {adjusting && (
            <span className="ib-drag-value" aria-hidden>
              {param.label} · {shown}
            </span>
          )}
        </div>
        <div className="ib-note-row">
          {simulation.durationSeconds > 0 && (
            <button className="ib-launch" type="button" onClick={toggle} aria-label={running ? "暂停装置演示" : "启动装置演示"}>
              {running ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
              {running ? "暂停" : simulation.state.time >= simulation.durationSeconds ? "重播" : "播放"}
              <b>{simulation.state.time.toFixed(id === "transformer-ratio" ? 4 : 2)} s</b>
            </button>
          )}
          <span>
            <Move3D size={15} aria-hidden />
            拖动空白处转动视角
          </span>
          <button type="button" aria-expanded={showNote} onClick={() => setNote(!showNote)}>
            <Scan size={15} aria-hidden />
            装置说明
          </button>
          <button
            type="button"
            aria-label={zoom > 1 ? "还原画面" : "放大画面"}
            title={zoom > 1 ? "还原画面" : "放大画面"}
            onClick={() => setZoom(zoom > 1 ? 1 : 1.26)}
          >
            {zoom > 1 ? <ZoomOut size={16} aria-hidden /> : <ZoomIn size={16} aria-hidden />}
          </button>
        </div>
        {showNote && <p className="ib-note">{guide.note} 装置尺寸为示意，读数取自物理模型。</p>}
      </div>
      <InstrumentReadings lab={lab} reference={reference} />
      <div className="ib-actions">
        <div className="ib-adjust" data-secondary={selected}>
          {extra && guide.second ? (
            <button
              type="button"
              className="ib-select"
              title={"切换到" + (selected ? main.label : extra.label)}
              aria-label={hint + "，切换到" + (selected ? main.label : extra.label)}
              onClick={() => setSelected(!selected)}
            >
              <i aria-hidden />
              {hint}
              <span aria-hidden>⇄</span>
            </button>
          ) : (
            <span>
              <Hand size={16} aria-hidden />
              {locked ? "本轮已结束" : hint}
            </span>
          )}
          <button
            type="button"
            disabled={locked || value <= param.min}
            aria-label={"减小" + param.label}
            onClick={() => applyGrip(lab, value - param.step, param)}
          >
            <Minus size={15} aria-hidden />
          </button>
          <strong>{shown}</strong>
          <button
            type="button"
            disabled={locked || value >= param.max}
            aria-label={"增大" + param.label}
            onClick={() => applyGrip(lab, value + param.step, param)}
          >
            <Plus size={15} aria-hidden />
          </button>
        </div>
        <div className="ib-presets" role="group" aria-label="对照与定位">
          {guide.actions(parameters, simulation.state, simulation.durationSeconds).map((action, index) => {
            const pressed =
              "patch" in action
                ? Object.entries(action.patch).every(([k, n]) => parameters[k] === n)
                : "mode" in action
                  ? action.mode === lab.capacitorMode
                  : undefined;
            return (
              <button
                key={index}
                type="button"
                disabled={"time" in action ? action.disabled : !!locked}
                aria-pressed={pressed}
                onClick={() => {
                  if (pressed) return;
                  if ("time" in action) seek(action.time);
                  else if ("mode" in action) lab.onCapacitorModeChange?.(action.mode);
                  else lab.onParametersChange?.(action.patch);
                }}
              >
                {action.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
