import { useId, useState, type ReactNode } from "react";
import type { HighSchoolSimulation } from "@physics-lab/physics/high-school";
import { ArrowDown, Pause, Play } from "lucide-react";
import { scrollToWorkbenchSection } from "../WorkbenchChrome";

export interface FocusProps {
  parameters: Record<string, number>;
  simulation: HighSchoolSimulation;
  onChange: (patch: Record<string, number>) => void;
}

export function Illustration({ children, caption }: { children: ReactNode; caption: string }) {
  const [paused, setPaused] = useState(() => typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true);
  return <div data-paused={paused}>
    {children}
    <div className="hf-legend">
      <span>{caption}</span>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? <Play size={14}/> : <Pause size={14}/>}{paused ? "继续示意" : "暂停示意"}
      </button>
    </div>
  </div>;
}

interface StageProps {
  question: string;
  scene: ReactNode;
  children: ReactNode;
  explanation: ReactNode;
  action?: ReactNode;
}

export function FocusStage({ question, scene, children, explanation, action }: StageProps) {
  const heading = useId();
  return (
    <section className="hs-focus" aria-labelledby={heading}>
      <div className="hf-display">
        <h2 id={heading}>{question}</h2>
        {scene}
      </div>
      <div className="hf-instruments">{children}</div>
      <div className="hf-result">
        <p>{explanation}</p>
        <div className="hf-buttons">
          {action}
          <button type="button" onClick={() => scrollToWorkbenchSection("hs-stage")}>
            装置与图像 <ArrowDown size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}

interface DialProps {
  name: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

export function Dial({ name, value, unit, min, max, step, onChange }: DialProps) {
  return <label className="hf-dial">
    <span>{name}</span><strong>{value} {unit}</strong>
    <input type="range" aria-label={name} aria-valuetext={value + " " + unit}
      min={min} max={max} step={step} value={value}
      onChange={event => onChange(event.currentTarget.valueAsNumber)} />
  </label>;
}
