import { defaultHighSchoolParameters, validatedHighSchoolParameters } from "@physics-lab/physics";
import type { OpticalSettings } from "@physics-lab/physics/high-school/waveOptics";

const keys = ["wavelengthNm", "slitSeparationMm", "screenDistance", "screenPositionMm"] as const;
export const slitDefaults = defaultHighSchoolParameters("double-slit");

export function slitQuery(parameters: Record<string,number>) {
  const search = new URLSearchParams();
  for (const key of keys) search.set(key, String(parameters[key]));
  return "?" + search.toString();
}

// Accept complete, in-range readings only. Never silently clamp a copied condition.
export function readSlitQuery(search: string) {
  const query = new URLSearchParams(search);
  const raw: Record<string,number> = {};
  for (const key of keys) {
    const values = query.getAll(key);
    if (values.length !== 1 || !values[0].trim()) return undefined;
    raw[key] = Number(values[0]);
  }
  try { return validatedHighSchoolParameters("double-slit", raw); }
  catch { return undefined; }
}

export function slitWorkbenchLink(p: OpticalSettings, probe: number) {
  return "/high-school/experiments/double-slit" + slitQuery({
    wavelengthNm:p.wavelengthNm, slitSeparationMm:p.spacingMm, screenDistance:p.distanceM, screenPositionMm:probe
  });
}

export function slitSettings(parameters: Record<string, number>) {
  return { wavelengthNm:parameters.wavelengthNm, spacingMm:parameters.slitSeparationMm, distanceM:parameters.screenDistance };
}
