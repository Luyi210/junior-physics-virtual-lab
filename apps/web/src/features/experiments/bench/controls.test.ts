import { describe, expect, it, vi } from "vitest";
import { dial, dragValue, formatDial, snap, stops } from "./controls";
import { placeMarker, type ScreenPoint } from "./markers";

describe("direct manipulation of apparatus", () => {
  it("supports both coordinate directions and keeps the dial on its detents", () => {
    for (const direction of ["left", "right", "down", "up"] as const) {
      const c = dial("位置", 3, 1, 5, 0.2, "cm", () => {}, direction);
      const dx = direction === "left" ? -4 : direction === "right" ? 4 : 99;
      const dy = direction === "up" ? -4 : direction === "down" ? 4 : -99;
      expect(dragValue(c, 3, dx, dy, 100)).toBe(3.2);
      expect(dragValue(c, 3, 100 * dx, 100 * dy, 100)).toBe(5);
      expect(dragValue(c, 3, -100 * dx, -100 * dy, 100)).toBe(1);
      expect(snap(c, 1.29)).toBe(1.2);
    }
  });

  it("presents physical values rather than selector indices", () => {
    const set = vi.fn();
    const c = stops("量程", 0.6, [0.6, 3], "A", set);
    expect(formatDial(c)).toBe("0.6 A");
    c.change(dragValue(c, 0, 70, 0, 100));
    expect(set).toHaveBeenCalledWith(3);
  });

  it("keeps exact angles for the model and rounds only the display", () => {
    const angle = (Math.asin(1 / 1.33) * 180) / Math.PI;
    const c = dial("入射角", angle, 0, 78, 1, "°", () => {});
    expect(formatDial(c)).toBe("48.7535 °");
    expect(c.value).toBe(angle);
    const lens = dial("镜头", 2200 / 122, 12, 21, 0.01, "cm", () => {});
    expect(formatDial(lens)).toBe("18.03 cm");
  });

  it("keeps four overlapping camera projections reachable on a narrow phone", () => {
    for (const [x, y] of [
      [0, 0],
      [304, 220],
      [152, 110]
    ]) {
      const occupied: ScreenPoint[] = [];
      for (let i = 0; i < 4; i++) {
        const spot = placeMarker(x, y, 304, 220, occupied);
        expect(spot).not.toBeNull();
        expect(spot!.x).toBeGreaterThanOrEqual(22);
        expect(spot!.x).toBeLessThanOrEqual(282);
        expect(spot!.y).toBeGreaterThanOrEqual(22);
        expect(spot!.y).toBeLessThanOrEqual(198);
        expect(occupied.every((p) => Math.abs(p.x - spot!.x) >= 44 || Math.abs(p.y - spot!.y) >= 44)).toBe(true);
        occupied.push(spot!);
      }
    }
    expect(placeMarker(401, 30, 400, 220, [])).toBeNull();
    expect(placeMarker(16, 11, 30, 20, [])).toBeNull();
  });
});
