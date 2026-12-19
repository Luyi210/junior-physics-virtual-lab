import { HIGH_SCHOOL_EXPERIMENTS } from "@physics-lab/physics/high-school";
import { formatParameterValue } from "../experiments/workbench";
import { dialText, readouts, type Lab } from "./guide";

// A single temporary reading, independent of the signed-in record store.
// Capture presentation strings, never a live reference to the trajectory,
// circuit history, callbacks, or the running experiment.
export function pinReading(lab: Lab) {
  const def = HIGH_SCHOOL_EXPERIMENTS.find(d => d.id === lab.experimentId)!;
  const parameters = def.parameters.map(p => ({
    key: p.key,
    raw: lab.parameters[p.key],
    text: p.label + " " + (formatParameterValue(p, lab.parameters[p.key]) + " " + p.unit).trim(),
  }));
  const time =
    lab.simulation.durationSeconds > 0
      ? lab.simulation.state.time.toFixed(lab.experimentId === "transformer-ratio" ? 4 : 2) + " s"
      : "";
  return {
    id: lab.experimentId,
    time,
    parameters,
    mode: lab.experimentId === "capacitor-charge" ? dialText(lab) : "",
    readings: readouts(lab),
  };
}
export type Comparison = ReturnType<typeof pinReading>;
export function referenceConditions(reference: Comparison, lab: Lab) {
  const changed = reference.parameters.filter(p => lab.parameters[p.key] !== p.raw);
  const concise = [reference.time, reference.mode, ...changed.slice(0, 2).map(p => p.text)].filter(Boolean);
  return {
    brief: concise.join(" · ") + (changed.length > 2 ? " …" : "") || "当前参数",
    full: [reference.time, reference.mode, ...reference.parameters.map(p => p.text)].filter(Boolean).join(" · "),
  };
}
