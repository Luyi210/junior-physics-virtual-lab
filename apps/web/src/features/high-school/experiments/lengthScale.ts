// A jaw's physical gap must not include the instrument's zero error.
// Shift engraved marks instead so the aligned mark agrees with the
// quantized indication even for negative zero errors.
export function lengthScale(p: Record<string, number>, s: Record<string, number>) {
  const loose = p.contactMode === 0,
    closed = p.contactMode === 1;
  const part = closed ? 0 : p.objectLengthMm;
  const gap = part + (loose ? 3 : 0);
  const zero = loose ? p.zeroErrorMm : s.indicatedLengthMm - gap;
  return { part, gap, zero, loose };
}
