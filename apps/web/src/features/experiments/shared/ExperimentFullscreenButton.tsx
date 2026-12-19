import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import { useHarnessStore } from "../../assistant/harnessStore";

interface ExperimentFullscreenButtonProps {
  targetSelector: string;
  experiment: string;
  className?: string;
  label?: string;
  hint?: string;
  title?: string;
}

export function ExperimentFullscreenButton({
  targetSelector,
  experiment,
  className = "experiment-fullscreen-trigger",
  label = "全屏工作台",
  hint = "画面与控制台一起放大",
  title = "全屏边操作边观察"
}: ExperimentFullscreenButtonProps) {
  const recordHarness = useHarnessStore((state) => state.record);
  const [fullscreenTarget, setFullscreenTarget] = useState<HTMLElement | null>(null);
  const [windowTarget, setWindowTarget] = useState<HTMLElement | null>(null);
  const activeTarget = fullscreenTarget ?? windowTarget;
  const trigger = useRef<HTMLButtonElement>(null);
  const exitButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sync = () => {
      const element = document.fullscreenElement;
      setFullscreenTarget(element instanceof HTMLElement && element.matches(targetSelector) ? element : null);
    };
    document.addEventListener("fullscreenchange", sync);
    sync();
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [targetSelector]);

  // Some mobile and embedded browsers cannot grant native fullscreen. Keep
  // the existing lab and its WebGL context mounted while filling the window.
  useEffect(() => {
    if (!windowTarget) return;
    const target = windowTarget;
    const opener = trigger.current;
    target.dataset.juniorWindow = "true";
    if (target.showPopover) {
      try {
        target.popover = "manual";
        target.showPopover();
      } catch {
        target.removeAttribute("popover");
      }
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setWindowTarget(null);
      recordHarness("view.changed", { experiment, view: "fullscreen", action: "exit" });
    };
    const keepFocus = (event: FocusEvent) => {
      if (event.target instanceof Node && !target.contains(event.target)) exitButton.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("focusin", keepFocus);
    exitButton.current?.focus({ preventScroll: true });
    target.scrollTop = 0;
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("focusin", keepFocus);
      if (target.popover === "manual") {
        if (target.isConnected) target.hidePopover();
        target.removeAttribute("popover");
      }
      delete target.dataset.juniorWindow;
      opener?.focus({ preventScroll: true });
    };
  }, [windowTarget, experiment, recordHarness]);

  useEffect(() => {
    setWindowTarget(null);
  }, [experiment]);

  const enter = async () => {
    const target = document.querySelector<HTMLElement>(targetSelector);
    if (!target) return;
    if (document.fullscreenEnabled && target.requestFullscreen) {
      try {
        await target.requestFullscreen();
        if (document.fullscreenElement === target) {
          recordHarness("view.changed", { experiment, view: "fullscreen", action: "enter" });
          return;
        }
      } catch {
        /* Fall through to the in-window lab. */
      }
    }
    if (target.isConnected && target.querySelector(":scope > .jr-bench")) {
      setWindowTarget(target);
      recordHarness("view.changed", { experiment, view: "fullscreen", action: "enter" });
    } else {
      recordHarness("view.changed", { experiment, view: "fullscreen", action: "unavailable" });
    }
  };

  const exit = async () => {
    if (windowTarget) setWindowTarget(null);
    else if (document.fullscreenElement) await document.exitFullscreen();
    recordHarness("view.changed", { experiment, view: "fullscreen", action: "exit" });
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`experiment-fullscreen-control ${className}`}
        onClick={enter}
        title={title}
        aria-label={title}
      >
        <Maximize2 size={18} />
        <span>
          <strong>{label}</strong>
          <small>{hint}</small>
        </span>
      </button>
      {activeTarget &&
        createPortal(
          <button type="button" ref={exitButton} className="experiment-fullscreen-exit" onClick={exit}>
            <Minimize2 size={18} />
            退出全屏
          </button>,
          activeTarget
        )}
    </>
  );
}
