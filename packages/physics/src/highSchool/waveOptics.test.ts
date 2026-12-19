import { describe, expect, it } from "vitest";
import { airyIntensity, characteristic, gratingIntensity, intensityAt, reading, reflectedIntensity, transmission, type OpticalSettings } from "./waveOptics";

const p: OpticalSettings = {
  wavelengthNm: 500, rgb: false, curvatureM: 2, gapNm: 0, slopeNmPerMm: 100,
  widthMm: 0.1, spacingMm: 0.25, distanceM: 1.5, slitCount: 8, duty: 0.5, angleDeg: 45,
};

describe("reflection with one phase reversal", () => {
  it("gives a dark contact point, a bright quarter-wave step, and displaced Newton rings", () => {
    expect(intensityAt("newton", p, 0)).toBe(0);
    expect(intensityAt("newton", p, Math.sqrt(0.5))).toBeCloseTo(1, 12);
    expect(characteristic("newton", p)).toBe(1);
    for (const order of [1,2,3,4]) {
      expect(intensityAt("newton", p, Math.sqrt(order))).toBeCloseTo(0, 12);
      expect(intensityAt("newton", {...p,gapNm:125}, Math.sqrt(order-0.5))).toBeCloseTo(0, 12);
    }
  });
  it("uses the film index once and the round trip twice", () => {
    expect(reflectedIntensity(500/4/1.33,1.33,500)).toBeCloseTo(1, 12);
    expect(characteristic("film", p)).toBeCloseTo(2.5 / 1.33);
    expect(intensityAt("film",p,2.5/1.33)).toBeCloseTo(0,12);
    expect(characteristic("wedge", p)).toBe(2.5);
    expect(intensityAt("wedge",p,1.25)).toBeCloseTo(1,12);
  });
  it("adds intensities for distinct spectral lines and reports green spacing", () => {
    const rgb = {...p, rgb:true};
    expect(reading("wedge",rgb,1.4)).toBeCloseTo([630,535,460].reduce((a,nm)=>a+Math.sin(280*Math.PI/nm)**2,0)/3,12);
    expect(characteristic("wedge",rgb)).toBeCloseTo(2.675, 12);
  });
});

describe("diffraction and interference", () => {
  it("gets single-slit central width, symmetry and the first minimum in mm", () => {
    expect(characteristic("slit", p)).toBeCloseTo(5);
    expect(intensityAt("slit",p,0)).toBe(1);
    expect(intensityAt("slit",p,-2.5)).toBeCloseTo(0,12);
    expect(intensityAt("slit",p,1.25)).toBeCloseTo(4/Math.PI**2,12);
  });
  it("matches independent J1 values, first Airy minimum and first ring peak", () => {
    expect(airyIntensity(0)).toBe(1);
    expect(airyIntensity(1)).toBeCloseTo((2*0.4400505857449335)**2,12);
    expect(airyIntensity(-5.1356223)).toBeCloseTo(0.01749786,7);
    expect(airyIntensity(80)).toBeCloseTo((2*0.0560572966757126/80)**2,12);
    expect(characteristic("aperture",p)).toBeCloseTo(3.049175,5);
    expect(intensityAt("aperture",p,3.049174728)).toBeCloseTo(0,12);
  });
  it("resolves principal maxima, missing orders and the N-dependent first zero", () => {
    expect(gratingIntensity(0, 12, .5)).toBe(1);
    expect(gratingIntensity(-Math.PI, 6, .5)).toBeCloseTo(4/Math.PI**2,12);
    expect(gratingIntensity(2*Math.PI, 6, .5)).toBeCloseTo(0,12);
    expect(gratingIntensity(2*Math.PI, 6, .25)).toBeCloseTo(4/Math.PI**2,12);
    expect(intensityAt("grating",p,1/8)).toBeCloseTo(0,12);
    expect(intensityAt("grating",p,1)).toBeCloseTo(4/Math.PI**2,12);
  });
  it("keeps double-slit near-axis spacing and exact intensity consistent", () => {
    expect(characteristic("double-slit", p)).toBeCloseTo(3,12);
    expect(characteristic("double-slit", {...p,spacingMm:0.5})).toBeCloseTo(1.5,12);
    expect(intensityAt("double-slit",p,1.5)).toBeCloseTo(0,9);
  });
});

describe("unpolarized input", () => {
  it("halves intensity at the first sheet and projects at each subsequent sheet", () => {
    expect(transmission([0])).toBe(0.5);
    expect(transmission([0,60])).toBeCloseTo(.125,12);
    expect(transmission([0,90])).toBeCloseTo(0,12);
    for (const angle of [0,15,45,60,90,135,180]) {
      const settings = {...p, angleDeg: angle};
      expect(characteristic("polarizers", settings)).toBe(0.5);
      expect(characteristic("three", settings)).toBeCloseTo(reading("polarizers", settings, angle), 12);
      expect(reading("three",p,angle)).toBeCloseTo(Math.sin(angle*Math.PI/90)**2/8,12);
    }
  });
});
