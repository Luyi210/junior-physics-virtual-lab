import { createContext, useContext, useLayoutEffect, useRef, type RefObject } from "react";
import type { GaokaoSceneTelemetry } from "@physics-lab/harness/agent";

export interface ActivePracticeScene {
  id: symbol;
  telemetry: GaokaoSceneTelemetry;
  seek: (progress: number) => void;
}

export type PracticeIdentity = Required<Pick<GaokaoSceneTelemetry, "problemIndex" | "step" | "subquestion">>;

export const GaokaoPracticeScene = createContext<RefObject<ActivePracticeScene | null> | null>(null);

// Read the latest committed frame when a student asks. Playback should not
// rerender the whole question bank or send background traffic.
export function useGaokaoPracticeScene(
  telemetry: GaokaoSceneTelemetry,
  seek: (progress: number) => void,
  slider: RefObject<HTMLInputElement | null>
) {
  const active = useContext(GaokaoPracticeScene);
  const id = useRef(Symbol("practice"));
  useLayoutEffect(() => {
    if (!active) return;
    const frame = { id: id.current, telemetry, seek: (progress: number) => {
      seek(progress);
      requestAnimationFrame(() => {
        slider.current?.focus({ preventScroll: true });
        slider.current?.scrollIntoView({ block: "nearest" });
      });
    } };
    active.current = frame;
    return () => { if (active.current === frame) active.current = null; };
  });
}
