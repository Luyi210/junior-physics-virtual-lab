import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type PointerEvent, type RefObject } from "react";

type Launcher = "guangguang" | "lili" | "teacher-guangguang" | "gaokao-capybara";
type Point = { x: number; y: number };
type Bounds = { left: number; top: number; travelX: number; travelY: number; avoid?: DOMRect; width: number; height: number };
type Gesture = { id: number; start: Point; origin: Point; previous: Point | null; moved: boolean };
const directions: Record<string, Point> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
const hint = "拖动可移动助手。键盘聚焦后，用方向键移动，按 Home 恢复默认位置。";

function measure(button: HTMLButtonElement, launcher: Launcher): Bounds {
  const doc = button.ownerDocument;
  const view = doc.defaultView!;
  const viewport = view.visualViewport;
  const width = viewport?.width ?? (doc.documentElement.clientWidth || view.innerWidth);
  const height = viewport?.height ?? (doc.documentElement.clientHeight || view.innerHeight);
  // Leave room for Lili’s ears, which extend above the button.
  const topMargin = launcher === "lili" ? 24 : 8;
  return {
    width: button.offsetWidth,
    height: button.offsetHeight,
    avoid: launcher === "lili" ? doc.querySelector?.(".feedback-contact-fab")?.getBoundingClientRect() : undefined,
    left: (viewport?.offsetLeft ?? 0) + 8,
    top: (viewport?.offsetTop ?? 0) + topMargin,
    travelX: Math.max(0, width - button.offsetWidth - 16),
    travelY: Math.max(0, height - button.offsetHeight - topMargin - 8)
  };
}

function relative(value: number, start: number, travel: number) {
  return travel > 0 ? Math.max(0, Math.min(1, (value - start) / travel)) : 0;
}

function loadPosition(key: string): Point | null {
  try {
    const point = JSON.parse(window.localStorage.getItem(key) ?? "null");
    const valid = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
    return valid(point?.x) && valid(point?.y) ? { x: point.x, y: point.y } : null;
  } catch { return null; }
}

/** The original button retains native click, Enter and Space activation. Positions are fractions of its available travel. */
export function useDraggableLauncher(launcher: Launcher, ref: RefObject<HTMLButtonElement | null>, active = true): ButtonHTMLAttributes<HTMLButtonElement> {
  const key = `physics-lab.launcher-position.v1.${launcher}`;
  const [position, setPosition] = useState<Point | null>(() => loadPosition(key));
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    const button = ref.current;
    const view = button?.ownerDocument?.defaultView;
    if (!active || !button || !view) return;
    const update = () => setBounds(measure(button, launcher));
    update();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
    observer?.observe(button);
    view.addEventListener("resize", update);
    view.visualViewport?.addEventListener("resize", update);
    view.visualViewport?.addEventListener("scroll", update);
    return () => {
      observer?.disconnect();
      view.removeEventListener("resize", update);
      view.visualViewport?.removeEventListener("resize", update);
      view.visualViewport?.removeEventListener("scroll", update);
      gesture.current = null;
    };
  }, [active, ref, launcher]);

  function save(next: Point | null) {
    setPosition(next);
    try {
      if (next) window.localStorage.setItem(key, JSON.stringify(next));
      else window.localStorage.removeItem(key);
    } catch { /* Moving still works without persistent storage. */ }
  }

  function fit(button: HTMLButtonElement, x: number, y: number) {
    const frame = measure(button, launcher);
    return { x: relative(x, frame.left, frame.travelX), y: relative(y, frame.top, frame.travelY) };
  }

  function drag(event: PointerEvent<HTMLButtonElement>, current: Gesture) {
    const dx = event.clientX - current.start.x, dy = event.clientY - current.start.y;
    if (!current.moved && Math.hypot(dx, dy) < 6) return null;
    current.moved = true;
    return fit(event.currentTarget, current.origin.x + dx, current.origin.y + dy);
  }

  function cancel(event: PointerEvent<HTMLButtonElement>) {
    const current = gesture.current;
    if (current?.id !== event.pointerId) return;
    gesture.current = null;
    if (current.moved) { suppressClick.current = true; setPosition(current.previous); }
  }

  if (!active) return {};
  const style: CSSProperties = { touchAction: "none", userSelect: "none", cursor: gesture.current?.moved ? "grabbing" : "grab" };
  if (position && bounds) {
    // Anchor at zero before translating so auto-width launchers keep their intrinsic width at the right edge.
    const x = bounds.left + position.x * bounds.travelX;
    let y = bounds.top + position.y * bounds.travelY;
    // A saved desktop position may land on the feedback control after rotation.
    // Reserve space for the avatar's ears as well as its clickable area.
    const rect = bounds.avoid;
    if (rect?.width && x < rect.right + 6 && x + bounds.width > rect.left - 6 &&
        y < rect.bottom + 18 && y + bounds.height > rect.top - 6) {
      const above = rect.top - bounds.height - 8;
      y = above >= bounds.top ? above : Math.min(bounds.top + bounds.travelY, rect.bottom + 20);
    }
    Object.assign(style, { position: "fixed", left: 0, top: 0, right: "auto", bottom: "auto", margin: 0, transform: `translate(${x}px, ${y}px)`, transition: "none" });
  }
  return {
    style, title: hint, "aria-description": hint,
    onDragStart: event => event.preventDefault(),
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0 || gesture.current) return;
      suppressClick.current = false;
      const button = event.currentTarget;
      const rect = button.getBoundingClientRect();
      try { button.setPointerCapture(event.pointerId); } catch { return; }
      gesture.current = { id: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin: { x: rect.left, y: rect.top }, previous: position, moved: false };
    },
    onPointerMove(event) {
      const current = gesture.current;
      if (current?.id !== event.pointerId) return;
      const next = drag(event, current);
      if (next) setPosition(next);
    },
    onPointerUp(event) {
      const current = gesture.current;
      if (current?.id !== event.pointerId) return;
      const next = drag(event, current);
      gesture.current = null;
      if (next) { suppressClick.current = true; save(next); }
    },
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
    onClickCapture(event) {
      if (suppressClick.current && event.detail !== 0) { event.preventDefault(); event.stopPropagation(); }
      suppressClick.current = false;
    },
    onKeyDown(event) {
      if (gesture.current || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Home") { event.preventDefault(); save(null); return; }
      const direction = directions[event.key];
      if (!direction) return;
      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      const step = event.shiftKey ? 40 : 12;
      save(fit(event.currentTarget, rect.left + direction.x * step, rect.top + direction.y * step));
    }
  };
}
