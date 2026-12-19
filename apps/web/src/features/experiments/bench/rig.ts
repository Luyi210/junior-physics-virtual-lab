/**
 * Apparatus coordinates are in display units (+Y up, +Z towards the viewer).
 * Numerical readings always come from the experiment, never from a mesh.
 * The same small set of solids can be instanced, or inspected without a GPU.
 */
export type Point = [number, number, number];
export type Axis = "x" | "y" | "z";
export type Finish = "enamel" | "alloy" | "glass" | "liquid" | "lit" | "veil" | "rubber";
export type Form = "box" | "round" | "ball" | "drum" | "prism" | "ring" | "rim" | "tip" | "mirror" | "concave";
export type Emit = (
  form: Form,
  position: Point,
  scale: Point,
  color: string,
  finish: Finish,
  rotation?: Point,
  along?: Point
) => void;
export type Draw = (rig: Rig) => void;
export const steel = "#c1d3dc",
  dark = "#192d40",
  slate = "#3c546b",
  white = "#f4f3df";
export const gold = "#f8b94b",
  brass = "#cb8841",
  blue = "#228ace",
  mint = "#34d5bb",
  red = "#ef5743";
export const cyan = "#6de9ff",
  amber = "#ffda82",
  ink = "#081928",
  water = "#1b9ee7";
export const tau = Math.PI * 2;
export const rad = (degrees: number) => (degrees * Math.PI) / 180;
export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
export const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t
];

export class Rig {
  readonly anchors: Point[] = [];
  /** Secondary motion only (travel direction, vibrations, etc.), not a physics clock. */
  time = 0;
  space = false;
  /** Orthographic framing, centred at (0, centreY, 0). */
  width = 9.9;
  height = 5.5;
  centreY = 1.85;
  pitch = 18;
  yaw = 17;

  constructor(private emit: Emit) {}
  point(index: number, p: Point) {
    this.anchors[index] = p;
  }
  box(p: Point, size: Point, color: string, surface: Finish = "enamel", rotation?: Point) {
    this.emit("box", p, size, color, surface, rotation);
  }
  casing(p: Point, size: Point, color: string, surface: Finish = "enamel", rotation?: Point) {
    this.emit("round", p, size, color, surface, rotation);
  }
  ball(p: Point, radius: number, color: string, surface: Finish = "enamel", size: Point = [1, 1, 1]) {
    this.emit("ball", p, [radius * size[0], radius * size[1], radius * size[2]], color, surface);
  }
  cylinder(p: Point, radius: number, height: number, color: string, surface: Finish = "enamel", axis: Axis = "y") {
    this.emit(
      "drum",
      p,
      [radius, height, radius],
      color,
      surface,
      axis === "y" ? undefined : axis === "x" ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]
    );
  }
  ring(p: Point, radius: number, color: string, surface: Finish = "alloy", axis: Axis = "y", thick = false) {
    this.emit(
      thick ? "rim" : "ring",
      p,
      [radius, radius, radius],
      color,
      surface,
      axis === "y" ? [Math.PI / 2, 0, 0] : axis === "x" ? [0, Math.PI / 2, 0] : undefined
    );
  }
  prism(p: Point, radius: number, length: number, color: string, rotation: Point, surface: Finish = "glass") {
    this.emit("prism", p, [radius, length, radius], color, surface, rotation);
  }
  /** A triangular extrusion. The coordinates come from the two refracting faces. */
  wedge(apex: Point, right: Point, left: Point, depth: number, color: string) {
    const centre = mix(apex, mix(left, right, 0.5), 2 / 3);
    const width = Math.hypot(right[0] - left[0], right[1] - left[1]);
    const angle = Math.atan2(right[1] - left[1], right[0] - left[0]);
    const radius = Math.hypot(apex[0] - centre[0], apex[1] - centre[1]);
    this.emit("prism", centre, [width / Math.sqrt(3), depth, radius], color, "glass", [-Math.PI / 2, -angle, 0]);
  }
  mirrorCap(center: Point, radius: number, concave: boolean) {
    this.emit("mirror", center, [radius, radius, radius], steel, "glass", [0, 0, concave ? -Math.PI / 2 : Math.PI / 2]);
  }
  divergingLens(p: Point, r: number) {
    this.emit("concave", p, [r, r, r], cyan, "glass", [0, 0, Math.PI / 2]);
  }
  private segment(a: Point, b: Point, radius: number, color: string, finish: Finish, form: Form) {
    const v: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const length = Math.hypot(...v);
    if (length < 0.0001) return;
    this.emit(form, mix(a, b, 0.5), [radius, length, radius], color, finish, undefined, v);
  }
  rod(a: Point, b: Point, radius = 0.04, color = steel, finish: Finish = "alloy") {
    this.segment(a, b, radius, color, finish, "drum");
  }
  wire(points: Point[], color: string, radius = 0.035, surface: Finish = "rubber") {
    for (let i = 1; i < points.length; i++) {
      this.rod(points[i - 1], points[i], radius, color, surface);
      if (i < points.length - 1) this.ball(points[i], radius, color, surface);
    }
  }
  arrow(a: Point, b: Point, color: string, size = 0.095) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (!length) return;
    const tip = mix(b, a, Math.min(0.45, (size * 2.8) / length));
    this.rod(a, tip, size * 0.28, color, "lit");
    this.segment(tip, b, size, color, "lit", "tip");
  }
  dashed(a: Point, b: Point, color = steel, count = 12) {
    for (let i = 0; i < count; i++) this.rod(mix(a, b, i / count), mix(a, b, (i + 0.5) / count), 0.014, color, "lit");
  }
  ray(path: Point[], color: string, phase = 0, radius = 0.023) {
    this.wire(path, color, radius, "lit");
    const segment = ((this.time * 0.38 + phase) % 1) * (path.length - 1);
    const i = Math.floor(segment);
    this.ball(mix(path[i], path[i + 1], segment - i), radius * 2.9, white, "lit");
  }
  base(x: number, z: number, w: number, d: number, color = slate) {
    this.casing([x, 0.085, z], [w, 0.17, d], color, "alloy");
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        this.cylinder([x + dx * w * 0.39, 0.171, z + dz * d * 0.33], 0.045, 0.018, steel, "alloy");
      }
  }
  /** Horizontal reference marks on the front edge of a ruler. */
  ticks(x: number, y: number, z: number, length: number, n: number, major = 5, color = steel) {
    for (let i = 0; i <= n; i++) {
      const h = i % major === 0 ? 0.145 : 0.064;
      this.box([x + (i * length) / n, y - h / 2, z], [0.014, h, 0.012], color, "lit");
    }
  }
}
