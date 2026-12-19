import { calculateLens, calculateRefraction } from "@physics-lab/physics";
import { describe, expect, it } from "vitest";
import { cyan, Rig, type Point } from "../rig";
import { compound, imaging, rayHeight, vision } from "./lenses";
import { boundary } from "./rayBench";

function lightPaths() {
  const rays: { path: Point[]; tint: string }[] = [];
  const stage = new Rig((form, p, size, _colour, _finish, rot, direction) => {
    if (![...p, ...size, ...(rot ?? []), ...(direction ?? [])].every(Number.isFinite) || size.some((x) => x <= 0)) {
      throw new Error(`Invalid ${form} at ${p}`);
    }
  });
  const line = stage.ray.bind(stage);
  stage.ray = (path, tint, phase, radius) => {
    rays.push({ path, tint });
    line(path, tint, phase, radius);
  };
  return { stage, rays };
}
const slope = (p: Point, q: Point) => (q[1] - p[1]) / (q[0] - p[0]);

describe("rays on the 3D workbench", () => {
  it("every aperture height gives the model's signed magnification at the conjugate plane", () => {
    for (const u of [6, 10, 14.9, 15, 15.1, 20, 30, 45, 75]) {
      const result = calculateLens({ objectX: -u, lensX: 0, objectHeight: 10, focalLength: 15, screenX: 30 });
      for (const z of [-5, 0, 10]) {
        if (result.finite) expect(rayHeight(10, z, u, 15, result.imageDistance)).toBeCloseTo(result.imageHeight, 8);
        else expect(rayHeight(10, z, u, 15, 20) - z).toBeCloseTo((-20 * 10) / 15, 8);
      }
      const { stage, rays } = lightPaths();
      imaging(stage, { kind: "bench", result, focal: 15, screen: 30, rays: true });
      expect(rays).toHaveLength(3);
      if (u === 30) {
        const endpoints = rays.map(({ path }) => path[2]);
        for (const [x, y] of endpoints) {
          expect(x).toBeCloseTo(stage.anchors[2][0], 9);
          expect(y).toBeCloseTo(endpoints[0][1], 9);
        }
      }
    }
  });

  it("places the refracted ray along the boundary at the critical angle and removes it above", () => {
    const critical = (Math.asin(1 / 1.33) * 180) / Math.PI;
    for (const angle of [0, 33, critical, 50]) {
      const { stage, rays } = lightPaths();
      const result = calculateRefraction(angle, 1.33, 1);
      boundary(stage, { angle, medium: "water-air", refracted: result.refractionAngle });
      const [start, end] = rays.find((r) => r.tint === cyan)!.path;
      const dy = end[1] - start[1];
      if (angle === 50) expect(dy).toBeGreaterThan(0);
      else if (angle === critical) expect(dy).toBeCloseTo(0, 6);
      else expect(dy).toBeLessThan(0);
    }
  });

  it("stops the physical light at the retina even if the theoretical image is behind it", () => {
    for (const focus of [12.8, 14.4, 17, 20.4, 22.2]) {
      const { stage, rays } = lightPaths();
      vision(stage, { focus, objectDistance: 3000, focal: 16.9, lens: "none", clear: focus === 17 });
      const [upper, lower] = rays.map((ray) => ray.path.at(-1)!);
      expect(upper[0]).toBe(lower[0]);
      expect(Math.sign(upper[1] - lower[1])).toBe(Math.sign(17 - focus));
    }
  });

  it("keeps the intermediate image at the front focal plane of the eyepiece", () => {
    for (const scope of ["telescope", "microscope"] as const) {
      for (const objective of scope === "telescope" ? [30, 60, 100] : [8, 16, 30]) {
        for (const eyepiece of [5, 10, 20]) {
          const { stage, rays } = lightPaths();
          compound(stage, { scope, objective, eyepiece });
          const [a, b, image, c, d] = rays[0].path;
          for (const { path } of rays) {
            expect(path[2]).toEqual(image);
            expect(slope(path[1], image)).toBeCloseTo(slope(image, path[3]), 8);
            expect(slope(path[3], path[4])).toBeCloseTo(slope(c, d), 8);
          }
          if (scope === "telescope") expect(slope(c, d) / slope(a, b)).toBeCloseTo(-objective / eyepiece, 8);
        }
      }
    }
  });
});
