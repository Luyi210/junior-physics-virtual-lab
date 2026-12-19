import { describe, expect, it } from "vitest";
import { eclipseGeometry } from "./eclipseGeometry";

describe("finite-source shadow geometry shared by the two views", () => {
  for (const mode of ["solar", "lunar", "transit"] as const) {
    it(`constructs ${mode} from the same two tangents at every offset`, () => {
      const g = eclipseGeometry(mode, 14);
      const atDisk = g.section(g.blockerX);
      expect(atDisk.axis).toBe(14);
      expect(atDisk.inner).toBe(g.blockerRadius);
      expect(atDisk.outer).toBe(g.blockerRadius);
      expect(g.section(g.tipX).inner).toBeCloseTo(0, 10);
      expect(g.target.outer).toBeGreaterThan(g.blockerRadius);
      expect(g.target.inner < 0).toBe(mode === "transit");
      expect(eclipseGeometry(mode, 0).phase).toBe("central");
      expect(eclipseGeometry(mode, 124).phase).toBe("none");
      for (let offset = 0; offset <= 140; offset += 2) {
        expect(eclipseGeometry(mode, offset).phase).toBe(eclipseGeometry(mode, -offset).phase);
      }
    });
  }

  it("distinguishes a totality band on Earth from an entire Moon in umbra", () => {
    expect(eclipseGeometry("solar", 0).label).toBe("有日全食带");
    expect(eclipseGeometry("solar", 52).label).toBe("有日偏食区");
    expect(eclipseGeometry("lunar", 0).label).toBe("月全食");
    expect(eclipseGeometry("lunar", 18).label).toBe("月偏食");
    expect(eclipseGeometry("lunar", 52).label).toBe("半影月食");
    expect(eclipseGeometry("transit", 0).label).toBe("行星凌日");
    expect(eclipseGeometry("transit", 30).label).toBe("行星掠过日缘");
  });
});
