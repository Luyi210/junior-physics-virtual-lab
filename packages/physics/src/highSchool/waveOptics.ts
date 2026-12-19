import { calculateDoubleSlit } from "./electricityOptics";

export type WaveKind = "newton" | "film" | "wedge" | "double-slit" | "slit" | "aperture" | "grating" | "polarizers" | "three";
export interface OpticalSettings {
  wavelengthNm: number;
  rgb: boolean;
  curvatureM: number;
  gapNm: number;
  slopeNmPerMm: number;
  widthMm: number;
  spacingMm: number;
  distanceM: number;
  slitCount: number;
  duty: number;
  angleDeg: number;
}

export const rgbLines = [630, 535, 460] as const;
export const focalLengthMm = 500;
export const firstAiryZero = 3.8317059702075125;
const pi = Math.PI;
const square = (x: number) => x * x;
const sinc = (x: number) => Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x;
export const polarized = (id: WaveKind) => id === "polarizers" || id === "three";
export const reflective = (id: WaveKind) => id === "newton" || id === "film" || id === "wedge";
export const radial = (id: WaveKind) => id === "newton" || id === "aperture";

// Unpolarized input, ideal lossless transmission along each pass axis.
export function transmission(axesDeg: readonly number[]) {
  let value = axesDeg.length ? 0.5 : 1;
  for (let i = 1; i < axesDeg.length; i++) {
    value *= square(Math.cos((axesDeg[i]! - axesDeg[i - 1]!) * pi / 180));
  }
  return value;
}

export function thicknessNm(id: WaveKind, p: OpticalSettings, mm: number) {
  if (id === "newton") return p.gapNm + 500 * square(mm) / p.curvatureM;
  return (id === "wedge" ? 0 : p.gapNm) + mm * p.slopeNmPerMm;
}

// Reflected light at normal incidence, one phase inversion, equal two-beam amplitudes.
export function reflectedIntensity(thickness: number, index: number, wavelengthNm: number) {
  return square(Math.sin(2 * pi * index * thickness / wavelengthNm));
}

// J1(q) = integral_0^π sin(t) sin(q sin(t)) dt / π. Midpoint rule on a
// periodic integrand, with symmetry about π/2. Increase order for large q.
const nodes = (n: number) => Float64Array.from({ length: n }, (_, i) => Math.sin((i + 0.5) * pi / (2 * n)));
const pupil = nodes(48);
export function airyIntensity(q: number) {
  if (Math.abs(q) < 1e-6) return 1 - q * q / 4;
  const weights = Math.abs(q) <= 130 ? pupil : nodes(Math.ceil(Math.abs(q) / 2));
  let sum = 0;
  for (const s of weights) sum += s * Math.sin(q * s);
  return square(2 * sum / (weights.length * q));
}

export function gratingIntensity(phase: number, count: number, duty: number) {
  // Reduce about the closest order before division. The slit envelope uses the full angle.
  const delta = phase - Math.round(phase / pi) * pi;
  return square(sinc(phase * duty) * sinc(count * delta) / sinc(delta));
}

// x in mm on the indicated plane, or angle in degrees for the Malus scan.
// Diffraction uses a Fourier lens with x=f sin θ, not a fixed-distance near-field screen.
export function intensityAt(id: WaveKind, p: OpticalSettings, x: number, nm = p.wavelengthNm): number {
  switch (id) {
    case "polarizers": return transmission([0, x]);
    case "three": return transmission([0, x, 90]);
    case "newton": case "film": case "wedge":
      return reflectedIntensity(thicknessNm(id, p, x), id === "film" ? 1.33 : 1, nm);
    case "double-slit":
      return calculateDoubleSlit({ wavelengthNm: nm, slitSeparationMm: p.spacingMm, screenDistance: p.distanceM, screenPositionMm: x }).intensity;
    default: {
      const scale = pi * x / (nm * 1e-6 * focalLengthMm);
      if (id === "grating") return gratingIntensity(scale * p.spacingMm, p.slitCount, p.duty);
      const q = scale * p.widthMm;
      return id === "aperture" ? airyIntensity(q) : square(sinc(q));
    }
  }
}

export function reading(id: WaveKind, p: OpticalSettings, x: number) {
  return p.rgb && reflective(id)
    ? rgbLines.reduce((sum, nm) => sum + intensityAt(id, p, x, nm), 0) / rgbLines.length
    : intensityAt(id, p, x);
}

export function characteristic(id: WaveKind, p: OpticalSettings) {
  const nm = p.rgb && reflective(id) ? rgbLines[1] : p.wavelengthNm;
  const scale = nm * 1e-6 * focalLengthMm;
  switch (id) {
    case "newton": return nm * p.curvatureM / 1000; // Δr² (mm²)
    case "film": return nm / (2 * 1.33 * p.slopeNmPerMm);
    case "wedge": return nm / (2 * p.slopeNmPerMm);
    case "double-slit": return calculateDoubleSlit({wavelengthNm:nm, slitSeparationMm:p.spacingMm,
      screenDistance:p.distanceM, screenPositionMm:0}).fringeSpacing * 1000;
    case "slit": return 2 * scale / p.widthMm;
    case "aperture": return firstAiryZero / pi * scale / p.widthMm;
    case "grating": return scale / p.spacingMm;
    // This readout is the intensity just before the final analyzer.
    case "polarizers": return transmission([0]);
    case "three": return transmission([0, p.angleDeg]);
  }
}
