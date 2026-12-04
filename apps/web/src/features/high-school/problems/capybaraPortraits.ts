export type CapybaraState = "idle" | "read" | "think" | "hint" | "explain" | "celebrate";

export function capybaraPortrait(state: CapybaraState) {
  return `${import.meta.env.BASE_URL}assets/gaokao-tutor/${state}.webp`;
}
