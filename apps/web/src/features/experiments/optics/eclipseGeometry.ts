export type EclipseMode = "solar" | "lunar" | "transit";
export type EclipsePhase = "none" | "penumbra" | "partial" | "central";

/** Similar triangles in the side projection. Treat the Sun and occluder as
 * luminous/opaque disks, not point sources. All distances are schematic. */
export function eclipseGeometry(mode: EclipseMode, offset: number) {
  const sunX = 105,
    sunRadius = 81,
    targetX = 850;
  const blockerX = mode === "transit" ? 545 : 470;
  const blockerRadius = mode === "lunar" ? 58 : mode === "solar" ? 46 : 14;
  const targetRadius = mode === "lunar" ? 32 : mode === "solar" ? 61 : 55;
  const section = (x: number) => {
    const k = (x - sunX) / (blockerX - sunX);
    return {
      x,
      axis: k * offset,
      inner: k * blockerRadius - (k - 1) * sunRadius,
      outer: k * blockerRadius + (k - 1) * sunRadius
    };
  };
  const tipX = sunX + (sunRadius * (blockerX - sunX)) / (sunRadius - blockerRadius);
  const target = section(targetX),
    delta = Math.abs(target.axis);
  let phase: EclipsePhase = "none";
  if (mode === "transit") {
    // The observation point is the centre of the Earth symbol. Beyond the tip,
    // an aligned planet only obscures a small part of the solar disk.
    if (delta <= -target.inner) phase = "central";
    else if (delta < target.outer) phase = "partial";
  } else if (delta < target.outer + targetRadius) {
    if (mode === "solar") phase = target.inner > 0 && delta < target.inner + targetRadius ? "central" : "partial";
    else if (delta + targetRadius <= target.inner) phase = "central";
    else if (delta < target.inner + targetRadius) phase = "partial";
    else phase = "penumbra";
  }
  const label =
    phase === "none"
      ? "未形成遮挡"
      : phase === "penumbra"
        ? "半影月食"
        : mode === "solar"
          ? phase === "central"
            ? "有日全食带"
            : "有日偏食区"
          : mode === "lunar"
            ? phase === "central"
              ? "月全食"
              : "月偏食"
            : phase === "central"
              ? "行星凌日"
              : "行星掠过日缘";
  return { sunX, sunRadius, blockerX, blockerRadius, targetX, targetRadius, offset, phase, label, mode, section, tipX, target };
}
