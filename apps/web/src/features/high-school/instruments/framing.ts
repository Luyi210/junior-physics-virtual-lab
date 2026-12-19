import { clamp, type Camera } from "./studio";
import { guides, type BenchId } from "./guide";
import type { XY } from "./projection";

const defaultFrame = { width: 856, height: 413, depth: 204 };
export const frameFor = (id: BenchId) => guides[id].frame ?? defaultFrame;
export const homeFor = (id: BenchId): Camera => ({
  angle: guides[id].angle ?? 23,
  tilt: guides[id].tilt ?? 15,
});
export const limit = ({ angle, tilt }: Camera): Camera => ({
  angle: clamp(angle, 2, 51),
  tilt: clamp(tilt, 2, 62),
});

// Magnify the scene about its centre. If a control would move outside the
// viewport, translate the *whole* image just enough to keep it reachable.
// Values are CSS pixels, independent of the canvas backing resolution.
export function frameGrip([x, y]: XY, width: number, height: number, zoom: number) {
  function fit(value: number, span: number) {
    const position = span / 2 + (value - span / 2) * zoom;
    const margin = Math.min(23, span * 0.12);
    const room = ((zoom - 1) * span) / 2;
    const offset = clamp(clamp(position, margin, span - margin) - position, -room, room);
    return [position + offset, offset];
  }
  const [left, tx] = fit(x, width),
    [top, ty] = fit(y, height);
  return { left, top, tx, ty };
}
