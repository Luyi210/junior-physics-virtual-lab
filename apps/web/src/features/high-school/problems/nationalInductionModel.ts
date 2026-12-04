// Quantities are in units of v₀, F₀ and the side length ℓ. With fixed acceleration,
// the reduced speed v/v₀ is also reduced time t/(v₀/a), and x/ℓ = (v/v₀)².
export const fieldWidthInSides = 25 / 4;
export const lastSpeed = Math.sqrt(fieldWidthInSides + 1);

export function inductionAtSpeed(speedRatio: number) {
  const speed = Math.min(lastSpeed, Math.max(0, speedRatio));
  const distance = speed * speed;
  const phase = speed < 1 ? "enter" : speed < 2.5 ? "inside" : "leave";
  // Use the new segment at each internal boundary and the limit immediately
  // before the trailing edge leaves at the final point, as in the exam graph.
  const drag = phase === "inside" ? 0 : 2 * speed;
  const overlap = Math.max(0, Math.min(1, distance, fieldWidthInSides + 1 - distance));
  return { speed, distance, phase, pull: 1 + drag, overlap,
    current: speed === 0 || phase === "inside" ? "零" : phase === "enter" ? "逆时针" : "顺时针" } as const;
}
