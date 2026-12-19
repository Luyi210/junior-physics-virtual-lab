import { wavelengthToVisibleHex } from "@physics-lab/physics/high-school/electricityOptics";

// THz to vacuum wavelength in nm. UV and IR are false colours, shared by
// the instrument, the 2-D reader, the free camera and the close-up.
export function incidentLight(frequencyTHz: number) {
  const wavelength = 299792.458 / frequencyTHz;
  if (wavelength < 380) return { band: "紫外", code: "UV", color: "#b497ff" };
  if (wavelength > 750) return { band: "红外", code: "IR", color: "#ff7959" };
  return { band: "可见", code: "", color: wavelengthToVisibleHex(wavelength) };
}
