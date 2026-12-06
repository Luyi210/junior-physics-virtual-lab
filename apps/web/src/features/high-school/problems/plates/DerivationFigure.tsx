import { useId } from "react";
import { plates02to08 } from "./plates02to08";
import { plates09to15 } from "./plates09to15";
import { plates16to22 } from "./plates16to22";
import type { DerivationPlate } from "./plateKit";
import "./DerivationFigure.css";

export const paperPlates: Record<number, readonly DerivationPlate[]> = { ...plates02to08, ...plates09to15, ...plates16to22 };

export function frameAtBlock(plate: DerivationPlate, block: number) {
  let drawing = plate.drawing;
  let active = plate.cues[0];
  for (const cue of plate.cues) {
    if (cue.block > block) break;
    active = cue;
    if (cue.drawing !== undefined) drawing = cue.drawing;
  }
  return { drawing, active };
}

export function DerivationFigure({ plate, block }: { plate: DerivationPlate; block: number }) {
  const { drawing, active } = frameAtBlock(plate, block);
  const heading = useId(), note = useId();
  return <figure className="derivation-figure" data-cue={active.block} aria-labelledby={heading} aria-describedby={note}>
    <figcaption id={heading}>{plate.title}</figcaption>
    <svg viewBox="0 0 320 168" role="img" aria-labelledby={heading} aria-describedby={note}>
      {drawing}
      <g transform={`translate(${active.x} ${active.y})`} className="plate-target" fill="none" aria-hidden="true">
        <circle r="9.5" strokeDasharray="4 3"/><circle r="12" strokeOpacity=".24"/>
      </g>
    </svg>
    <div id={note} className="plate-note"><strong>{active.symbol}</strong><span>{active.description}</span></div>
  </figure>;
}
