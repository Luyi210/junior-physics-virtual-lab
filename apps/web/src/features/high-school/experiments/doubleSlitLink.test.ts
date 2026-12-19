import { describe, expect, it } from "vitest";
import { initial } from "../wave-optics/lessons";
import { fringeSpacingMm } from "./measurementPresentation";
import { measure } from "../wave-optics/Notebook";
import { topics } from "../wave-optics/topics";
import { calculateDoubleSlit } from "@physics-lab/physics/high-school/electricityOptics";
import { readSlitQuery, slitDefaults, slitQuery, slitSettings, slitWorkbenchLink } from "./doubleSlitLink";

describe("双缝两种观察方式", () => {
  it("keeps the same starting optics", () => {
    expect(initial("double-slit")).toMatchObject(slitSettings(slitDefaults));
  });
  it.each([[551,.26,1.55,-.01],[537, .23, 1.65, -2.67], [400, .1, .5, -20], [700, .5, 3, 20]])(
    "round trips λ=%s, d=%s, L=%s, x=%s", (wavelengthNm, spacingMm, distanceM, x) => {
      const p = { ...initial("double-slit"), wavelengthNm, spacingMm, distanceM };
      const link = new URL(slitWorkbenchLink(p,x), "https://example.org");
      expect(link.pathname).toBe("/high-school/experiments/double-slit");
      const manual = readSlitQuery(link.search)!;
      expect(manual.screenPositionMm).toBe(x);
      const spacing = calculateDoubleSlit({wavelengthNm, slitSeparationMm:spacingMm, screenDistance:distanceM, screenPositionMm:x}).fringeSpacing;
      const topic = topics.find(t=>t.id==="double-slit")!;
      expect(measure({topic, settings:p,position:x})).toBe(fringeSpacingMm(spacing)+" mm");
      expect({...initial("double-slit"), ...slitSettings(readSlitQuery(slitQuery(manual))!)}).toEqual(p);
    });
  it("rejects partial, repeated or invalid input", () => {
    expect(readSlitQuery("?screenDistance=1")).toBeUndefined();
    expect(readSlitQuery(slitQuery(slitDefaults) + "&wavelengthNm=500")).toBeUndefined();
    for (const n of [NaN, Infinity, -21, 20.01]) {
      expect(readSlitQuery(slitQuery({...slitDefaults, screenPositionMm:n}))).toBeUndefined();
    }
  });
});
