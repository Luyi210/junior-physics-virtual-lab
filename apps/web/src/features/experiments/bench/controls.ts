import type { ScienceModuleMeta } from "../catalog/scienceCatalog";
import type { ExploreMode } from "../optics/catalog";
import { clamp, type Draw } from "./rig";

export type JuniorId = ScienceModuleMeta["key"] | Exclude<ExploreMode, "overview">;
export type Direction = "right" | "left" | "up" | "down";
export type Reading = readonly [string, string];
export interface Knob {
  type: "dial";
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  change: (next: number) => void;
  direction: Direction;
  /** For a selector, value is an index and each physical detent has its own label. */
  stops?: readonly (string | number)[];
  disabled: boolean;
}
export interface Action {
  type: "button";
  label: string;
  run: () => void;
  symbol?: string;
  disabled: boolean;
}
export type Control = Knob | Action;
export interface BenchProps {
  id: JuniorId;
  title: string;
  hint: string;
  draw: Draw;
  readings: [Reading, Reading, Reading];
  controls: Control[];
  /** Enable illustrative direction markers. Real experiments use their own clock. */
  motion?: boolean;
  /** A legacy optics viewer should never compete for a second live context. */
  detailed3D?: boolean;
  returnToDiagram?: () => void;
}

export function dial(
  label: string,
  value: number,
  min: number,
  max: number,
  step: number,
  unit: string,
  change: (next: number) => void,
  direction: Direction = "right",
  disabled = false
): Knob {
  return { type: "dial", label, value, min, max, step, unit, change, direction, disabled };
}
export function stops<T extends string | number>(
  label: string,
  value: T,
  options: readonly T[],
  unit: string,
  change: (next: T) => void,
  direction: Direction = "right",
  disabled = false
): Knob {
  return {
    ...dial(label, options.indexOf(value), 0, options.length - 1, 1, unit, (i) => change(options[i]!), direction, disabled),
    stops: options
  };
}
export const action = (label: string, run: () => void, disabled = false, symbol?: string): Action => ({
  type: "button",
  label,
  run,
  disabled,
  symbol
});
export function snap(control: Knob, value: number) {
  const { min, max, step } = control;
  return Number(clamp(min + Math.round((value - min) / step) * step, min, max).toFixed(6));
}
export function dragValue(control: Knob, start: number, dx: number, dy: number, travel: number) {
  const { direction, min, max } = control;
  const movement = direction === "up" ? -dy : direction === "down" ? dy : direction === "left" ? -dx : dx;
  return snap(control, start + (movement * (max - min)) / Math.max(1, travel));
}
export function formatDial(c: Knob) {
  const places = (n: number) => String(n).split(".")[1]?.length ?? 0;
  // Dynamic lenses have many decimal places during autofocus. Preserve precision
  // for exact critical angles without displaying noisy animation intermediates.
  const precision = Math.max(places(c.step), Math.min(places(c.value), c.unit === "°" ? 4 : 2));
  return (c.stops?.[c.value] ?? c.value.toFixed(precision)) + (c.unit ? " " + c.unit : "");
}
