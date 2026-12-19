import { clamp } from "./rig";

export type ScreenPoint = { x: number; y: number };

/** Projected handles can coincide at oblique viewing angles. Keep their 44 px hit areas
 * apart and draw a leader back to each true point. The side controls stay available
 * when an object is outside the zoom window. */
export function placeMarker(x: number, y: number, width: number, height: number, occupied: ScreenPoint[]): ScreenPoint | null {
  if (x < 0 || y < 0 || x > width || y > height || width < 46 || height < 46) return null;
  const limit = (u: number, v: number) => ({ x: clamp(u, 23, width - 23), y: clamp(v, 23, height - 23) });
  const clear = (p: ScreenPoint) => occupied.every((other) => Math.abs(p.x - other.x) >= 44 || Math.abs(p.y - other.y) >= 44);
  const projected = limit(x, y);
  if (clear(projected)) return projected;
  let best: ScreenPoint | null = null,
    cost = Infinity;
  for (const p of occupied) {
    for (const dx of [-45, 0, 45])
      for (const dy of [-45, 0, 45]) {
        const spot = limit(dx ? p.x + dx : x, dy ? p.y + dy : y);
        // The safe inset for an edge handle does not spend its collision budget.
        const d = (spot.x - projected.x) ** 2 + (spot.y - projected.y) ** 2;
        if (d < cost && d < 78 ** 2 && clear(spot)) {
          cost = d;
          best = spot;
        }
      }
  }
  return best;
}
