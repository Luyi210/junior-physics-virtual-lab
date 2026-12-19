import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type CSSProperties } from "react";
import {
  ArrowDown,
  Box,
  Camera,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Focus,
  Hand,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SplitSquareHorizontal
} from "lucide-react";
import { useHarnessStore } from "../../assistant/harnessStore";
import { dragValue, formatDial, snap, type BenchProps, type Control, type Knob } from "./controls";
import { clamp } from "./rig";
import type { CameraPose } from "./camera";
import type { Display, Viewer } from "./render";
import "./JuniorBench.css";

const initial = (): CameraPose => ({ yaw: 0, pitch: 0, zoom: 1 });
const colors = ["#ffcd74", "#65e6df", "#95c3ff", "#ffacac"];
const accent = (index: number) => ({ "--jb-tint": colors[index % colors.length] }) as CSSProperties;
const prefersStill = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
type Compare = Pick<BenchProps, "readings"> & { conditions: string };
type Gesture = { id: number; x: number; y: number; pose: CameraPose; control?: Knob; span: number; index: number };
const angleKeys: Record<string, [number, number]> = {
  ArrowLeft: [-10, 0],
  ArrowRight: [10, 0],
  ArrowUp: [0, 10],
  ArrowDown: [0, -10]
};

export function JuniorBench(props: BenchProps) {
  return <Workbench key={props.id} {...props} />;
}

function Workbench({ id, title, hint, draw, controls, readings, motion = false, detailed3D, returnToDiagram }: BenchProps) {
  const [expanded, setExpanded] = useState(true);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(prefersStill);
  const [marks, setMarks] = useState(true);
  const [comparison, setComparison] = useState<Compare>();
  const [dragged, setDragged] = useState(-1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<Viewer | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const [zoom, setZoom] = useState(1);
  const live = useRef<Display>({ draw, motion: false, anchors: [], pose: initial() });
  // Hiding the apparatus keeps the same canvas. Release it only on failure,
  // route change or opening a separate detailed WebGL viewer.
  const mounted = !failed && !detailed3D;
  const open = expanded && mounted;
  useEffect(() => {
    // A hash-route change may retain the previous experiment's scroll position.
    const root = canvas.current?.closest(".science-stage");
    if (root && window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
    const tab = root?.querySelector<HTMLElement>(".science-module-bar nav button.active");
    if (!tab || !tab.parentElement) return;
    const nav = tab.parentElement;
    const centreActiveTab = () => {
      const offset = tab.getBoundingClientRect().left - nav.getBoundingClientRect().left;
      nav.scrollLeft += offset - Math.max(0, (nav.clientWidth - tab.offsetWidth) / 2);
    };
    centreActiveTab();
    if (typeof ResizeObserver === "undefined") return;
    const resize = new ResizeObserver(centreActiveTab);
    resize.observe(nav);
    return () => resize.disconnect();
  }, []);
  useEffect(() => {
    live.current.draw = draw;
    live.current.motion = open && motion && !still;
    view.current?.refresh();
  });
  useEffect(() => {
    if (!mounted) {
      setReady(false);
      return;
    }
    let stale = false;
    const fail = () => {
      if (!stale) {
        setFailed(true);
        setReady(false);
      }
    };
    import("./render")
      .then(({ createViewer }) => {
        if (stale || !canvas.current) return;
        view.current = createViewer(canvas.current, () => live.current, fail);
        setReady(true);
      })
      .catch(fail);
    return () => {
      stale = true;
      gesture.current = null;
      view.current?.dispose();
      view.current = null;
    };
  }, [mounted]);

  function setPose(pose: CameraPose) {
    live.current.pose = pose;
    setZoom(pose.zoom);
    view.current?.refresh();
  }
  function magnify(delta: number) {
    const pose = live.current.pose;
    setPose({ ...pose, ease: true, zoom: clamp(Math.round((pose.zoom + delta) * 10) / 10, 0.7, 1.8) });
  }
  function rotate(pose: CameraPose, dx: number, dy: number) {
    setPose({
      ...pose,
      ease: false,
      yaw: pose.yaw + dx,
      pitch: clamp(
        pose.pitch + dy,
        pose.preset === "above" ? -77 : pose.preset === "front" ? 0 : -44,
        pose.preset === "above" ? 8 : pose.preset === "front" ? 85 : 68
      )
    });
  }

  // Keep view gestures out of the tutor's evidence. Reuse the original callback
  // and only add an operation if the lab hasn't already reported it.
  function operate(c: Control, next?: number) {
    if (c.disabled) return;
    const previous = useHarnessStore.getState().session?.events;
    if (c.type === "dial") {
      if (next === undefined || next === c.value) return;
      c.change(next);
    } else c.run();
    const store = useHarnessStore.getState();
    if (store.activeModule === id && store.session?.events === previous) {
      if (c.type === "dial")
        store.record("control.changed", { experiment: id, control: c.label, value: c.stops?.[next!] ?? next!, unit: c.unit });
      else store.record("configuration.changed", { experiment: id, control: c.label, value: "已操作" });
    }
  }

  function start(e: PointerEvent<HTMLElement>, index: number, control?: Knob) {
    if (e.button !== 0 || !e.isPrimary || control?.disabled || !canvas.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const vertical = control?.direction === "up" || control?.direction === "down";
    const span = (vertical ? canvas.current.clientHeight : canvas.current.clientWidth) * 0.54;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, pose: live.current.pose, control, index, span };
    setDragged(index);
  }
  function move(e: PointerEvent<HTMLElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.control) return rotate(g.pose, -dx * 0.34, dy * 0.28);
    const c = controls[g.index];
    if (c?.type === "dial" && c.label === g.control.label) operate(c, dragValue(c, g.control.value, dx, dy, g.span));
  }
  function end(e: PointerEvent<HTMLElement>) {
    if (gesture.current?.id !== e.pointerId) return;
    gesture.current = null;
    setDragged(-1);
  }
  const dragEvents = { onPointerMove: move, onLostPointerCapture: end, onPointerCancel: end, onPointerUp: end };
  function keyDial(e: KeyboardEvent, c: Knob) {
    const up = e.key === "ArrowRight" || e.key === "ArrowUp";
    if (!angleKeys[e.key] && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    operate(c, e.key === "Home" ? c.min : e.key === "End" ? c.max : snap(c, c.value + (up ? c.step : -c.step)));
  }
  function compare() {
    setComparison(
      comparison
        ? undefined
        : {
            readings,
            conditions: controls.flatMap((c) => (c.type === "dial" ? [c.label + " " + formatDial(c)] : [])).join(" · ")
          }
    );
  }

  return (
    <section className="jr-bench" data-bench={id} aria-label={title + "立体实验台"} data-open={open}>
      <div className="jb-bar">
        <h2>
          <Box size={19} aria-hidden="true" />
          {title}
        </h2>
        {open && (
          <button type="button" aria-pressed={!!comparison} onClick={compare}>
            <SplitSquareHorizontal size={16} />
            {comparison ? "清除对照" : "保留对照"}
          </button>
        )}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            if (detailed3D) returnToDiagram?.();
            gesture.current = null;
            setFailed(false);
            setExpanded(!open);
            setDragged(-1);
          }}
        >
          {open ? <ChevronDown size={17} /> : <ChevronUp size={17} />}
          {failed ? "重试三维" : open ? "原实验" : "立体实验台"}
        </button>
      </div>
      {failed && (
        <p className="jb-offline" role="status">
          暂时无法加载三维装置。当前条件已保留，请用下方原实验继续操作。
        </p>
      )}
      {mounted && (
        <div className="jb-body" hidden={!open}>
          <div className="jb-view">
            <div className="jb-tools" role="group" aria-label="观察角度和缩放">
              <button
                type="button"
                onClick={() => setPose({ ...initial(), ease: true })}
                title="复位视角"
                aria-label="复位视角"
              >
                <RotateCcw size={16} />
              </button>
              <button type="button" onClick={() => setPose({ yaw: 0, pitch: 0, zoom, ease: true, preset: "front" })}>
                正视
              </button>
              <button type="button" onClick={() => setPose({ yaw: 0, pitch: 0, zoom, ease: true, preset: "above" })}>
                俯视
              </button>
              <button
                type="button"
                onClick={() => setMarks(!marks)}
                aria-label="装置操作点"
                title="显示或隐藏操作点"
                aria-pressed={marks}
              >
                <CircleDot size={17} />
              </button>
              <span />
              <button type="button" title="缩小" aria-label="缩小装置" onClick={() => magnify(-0.1)} disabled={zoom <= 0.7}>
                <Minus size={16} />
              </button>
              <button type="button" title="放大" aria-label="放大装置" onClick={() => magnify(0.1)} disabled={zoom >= 1.8}>
                <Plus size={16} />
              </button>
            </div>
            <div className="jb-stage" data-drag={dragged === -2}>
              <canvas
                ref={canvas}
                tabIndex={0}
                role="group"
                aria-label={title + "三维装置，拖动画面或按方向键旋转，Home 复位"}
                onPointerDown={(e) => start(e, -2)}
                {...dragEvents}
                onKeyDown={(e) => {
                  const step = angleKeys[e.key];
                  if (step) {
                    e.preventDefault();
                    rotate(live.current.pose, ...step);
                  }
                  if (e.key === "Home") {
                    e.preventDefault();
                    setPose({ ...initial(), ease: true });
                  }
                }}
              />
              {!ready && (
                <span className="jb-loading" role="status">
                  正在装配仪器…
                </span>
              )}
              {ready &&
                marks &&
                controls.map((c, i) => {
                  if (c.disabled) return null;
                  const common = {
                    className: "jb-point",
                    style: accent(i),
                    hidden: true,
                    "aria-label": "装置上" + c.label,
                    title: c.label
                  };
                  return c.type === "dial" ? (
                    <span
                      {...common}
                      key={c.label}
                      ref={(node) => {
                        live.current.anchors[i] = node;
                      }}
                      role="slider"
                      tabIndex={0}
                      data-held={dragged === i}
                      aria-valuemin={c.min}
                      aria-valuemax={c.max}
                      aria-valuenow={c.value}
                      aria-valuetext={formatDial(c)}
                      aria-orientation={c.direction === "up" || c.direction === "down" ? "vertical" : "horizontal"}
                      onKeyDown={(e) => keyDial(e, c)}
                      onPointerDown={(e) => start(e, i, c)}
                      {...dragEvents}
                    >
                      <i aria-hidden="true">{c.direction === "up" || c.direction === "down" ? "↕" : "↔"}</i>
                      <b aria-hidden="true">
                        {c.label} · {formatDial(c)}
                      </b>
                    </span>
                  ) : (
                    <button
                      type="button"
                      {...common}
                      key={c.label}
                      ref={(node) => {
                        live.current.anchors[i] = node;
                      }}
                      onClick={() => operate(c)}
                    >
                      <i aria-hidden="true">{c.symbol ?? <Hand size={13} />}</i>
                      <b aria-hidden="true">{c.label}</b>
                    </button>
                  );
                })}
            </div>
            <div className="jb-foot">
              <span>
                <Focus size={14} />
                拖动画面旋转{marks ? "，彩色圆环可操作" : ""}
              </span>
              {motion && (
                <button type="button" title={still ? "播放示意" : "定格示意"} onClick={() => setStill(!still)}>
                  {still ? <Play size={13} /> : <Pause size={13} />}
                  {still ? "播放示意" : "定格示意"}
                </button>
              )}
            </div>
            <dl className="jb-readings">
              {readings.map(([name, value], i) => {
                const old = comparison?.readings.find(([label]) => label === name);
                return (
                  <div key={i}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                    {comparison && <dd className="jb-before">{old ? "原值 " + old[1] : "原值未记录"}</dd>}
                  </div>
                );
              })}
            </dl>
            {comparison && (
              <p className="jb-baseline" role="status">
                对照已保留{comparison.conditions && " · " + comparison.conditions}。离开本实验时清除。
              </p>
            )}
          </div>
          <div className="jb-panel">
            <p className="jb-hint">
              <Camera size={17} aria-hidden="true" />
              {hint}
            </p>
            {controls.map(
              (c, i) =>
                c.type === "dial" && (
                  <label key={c.label} className="jb-adjust" style={accent(i)}>
                    <span>
                      {c.label}
                      <output>{formatDial(c)}</output>
                    </span>
                    <input
                      type="range"
                      min={c.min}
                      max={c.max}
                      step={c.step}
                      value={c.value}
                      disabled={c.disabled}
                      aria-label={"调节" + c.label}
                      aria-valuetext={formatDial(c)}
                      onChange={(e) => operate(c, snap(c, Number(e.currentTarget.value)))}
                    />
                  </label>
                )
            )}
            <div className="jb-actions">
              {controls.map(
                (c, i) =>
                  c.type === "button" && (
                    <button key={c.label} type="button" style={accent(i)} disabled={c.disabled} onClick={() => operate(c)}>
                      {c.label}
                    </button>
                  )
              )}
            </div>
            <button
              type="button"
              className="jb-more"
              onClick={(e) => {
                const target = e.currentTarget.closest(".jr-bench")?.nextElementSibling;
                target?.scrollIntoView({ block: "start", behavior: prefersStill() ? "instant" : "smooth" });
              }}
            >
              完整操作与实验记录 <ArrowDown size={14} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
