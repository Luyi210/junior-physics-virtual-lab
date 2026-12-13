import { describe, expect, it } from "vitest";
import { characteristic, polarized, reading } from "@physics-lab/physics/high-school/waveOptics";
import { initial, lessons, startProbe, trials } from "./lessons";
import { extensions, topics } from "./topics";

describe("wave optics stations", () => {
  it("offers nine independent stations without recounting the double-slit workbench", () => {
    expect(new Set(topics.map(item => item.id)).size).toBe(9);
    expect(extensions).toHaveLength(8);
    expect(extensions.some(item => String(item.id) === "double-slit")).toBe(false);
  });

  it.each(topics)("uses valid control ranges and physical readings in $title", ({id}) => {
    const lesson = lessons[id];
    const defaults = initial(id);
    const [lo, hi] = lesson.window;
    const position = polarized(id) ? defaults.angleDeg : startProbe(id);
    expect(position).toBeGreaterThanOrEqual(lo);
    expect(position).toBeLessThanOrEqual(hi);
    expect(lesson.options[lesson.correct]).toBeTruthy();
    for (const [key,, , min, max, step] of lesson.controls) {
      const values = [min, max, defaults[key]];
      if (lesson.controls[0]![0] === key) values.push(...trials[id]);
      for (const value of values) {
        expect(value).toBeGreaterThanOrEqual(min);
        expect(value).toBeLessThanOrEqual(max);
        const ticks = (value-min)/step;
        expect(ticks).toBeCloseTo(Math.round(ticks), 6);
        const p = { ...defaults, [key]:value };
        expect(Number.isFinite(characteristic(id,p))).toBe(true);
        for (const x of [lo, (lo+hi)/2, position, hi]) {
          const intensity = reading(id,p,x);
          expect(intensity).toBeGreaterThanOrEqual(0);
          expect(intensity).toBeLessThanOrEqual(1 + 1e-12);
        }
      }
    }
  });

  it("sets up the exact variable changes used in the guided measurements", () => {
    for (const id of ["film", "wedge", "double-slit", "slit", "aperture"] as const) {
      const key = lessons[id].controls[0]![0];
      const [before, after] = trials[id].map(value => characteristic(id, {...initial(id),rgb:false,[key]:value}));
      expect(after! / before!).toBeCloseTo(id === "slit" ? 2 : 0.5, 10);
    }
    for (const id of ["polarizers","three"] as const) {
      expect(reading(id,initial(id),trials[id][1])).toBeCloseTo(0.125, 10);
    }
  });
});
