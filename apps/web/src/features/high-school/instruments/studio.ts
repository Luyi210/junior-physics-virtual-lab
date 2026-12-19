import { View, graphite, steel, brass, ramp, disc, tau, type Point, type Frame } from "./projection";
import type { ExperimentSceneProps } from "../components/ExperimentDiagram2D";

export const cyan = "#6ce5ff",
  jade = "#70f7cd",
  amber = "#ffbf69",
  red = "#ff7d68";
export const enamel = ["#071d30", "#16749b", "#91f7ff", "#2378a2", "#10466a", "#0d2b49", "#19486a", "#4694ad"];
export const copper = ["#512119", "#bf4d29", "#ffdfad", "#e17237", "#983c1c", "#591b15", "#d66636", "#ffbb85"];
export const porcelain = ["#425466", "#9db9c7", "#f8fffe", "#c5d9df", "#7897ae", "#455e72", "#92a5b0"];
export const dark = ["#101c28", "#253951", "#49667a", "#263f55", "#182635", "#0c1722", "#1e3349"];
export const deg = Math.PI / 180;
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const lerp = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const arc = (center: Point, r: number, start = 0, end = tau, n = 64): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => [
    center[0] + r * Math.cos(start + ((end - start) * i) / n),
    center[1] + r * Math.sin(start + ((end - start) * i) / n),
    center[2],
  ]);
export type Camera = { angle: number; tilt: number };
export type Anchor = {
  point: Point;
  // An instrument can convert a pointer displacement back into a physical value.
  // The inverse belongs to the frozen projection at the start of the gesture.
  valueAt?: (dx: number, dy: number) => number;
};
export type Grip = Anchor & { second?: Anchor };
export type Scene = ExperimentSceneProps & { aids: boolean; phase: number | null };
export type Painter = (v: Studio, scene: Scene) => Grip;

export class Studio extends View {
  constructor(ctx: CanvasRenderingContext2D, camera: Camera, frame: Frame) {
    super(ctx, camera.angle, camera.tilt, frame);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }
  // Project onto the line of travel. This works on a sloped rail as well as
  // on a vertical ruler, regardless of screen density, tilt and camera yaw.
  slide(point: Point, from: Point, to: Point, current: number, span: number): Grip {
    const [x, y] = this.project(from),
      [a, b] = this.project(to),
      u = a - x,
      v = b - y;
    return { point, valueAt: (dx, dy) => current + (span * (dx * u + dy * v)) / Math.max(1, u * u + v * v) };
  }
  // Invert the 2 x 2 projection of an instrument's front plane.
  turn(point: Point, origin: Point, offset: number, sign = 1): Grip {
    const [x, y] = this.project(origin);
    const [tx, ty] = this.project([origin[0] + 1, origin[1], origin[2]]);
    const [, by] = this.project([origin[0], origin[1] + 1, origin[2]]);
    const [px, py] = this.project(point);
    return {
      point,
      valueAt: (dx, dy) => {
        const u = (dx + px - x) / (tx - x),
          v = (dy + py - y - u * (ty - y)) / (by - y);
        const value = (sign * Math.atan2(v, u)) / deg + offset;
        return value > 180 ? value - 360 : value <= -180 ? value + 360 : value;
      },
    };
  }
  front(p: Point, draw: (c: CanvasRenderingContext2D) => void) {
    this.plane(p, [1, 0, 0], [0, -1, 0], draw);
  }
  top(p: Point, draw: (c: CanvasRenderingContext2D) => void) {
    this.plane(p, [1, 0, 0], [0, 0, 1], draw);
  }
  shadow(p: Point, w: number, d: number, alpha = 0.78) {
    this.top(p, c => {
      c.scale(w, d);
      c.globalAlpha = alpha;
      c.fillStyle = ramp(c.createRadialGradient(0, 0, 0, 0, 0, 1), ["#00040a", "#000610b5", "#00051100"]);
      c.fillRect(-1, -1, 2, 2);
    });
  }
  floor(y: number) {
    this.top([0, y, 0], c => {
      c.fillStyle = "#98c5f333";
      c.beginPath();
      for (let i = -21; i <= 21; i++)
        for (let j = -10; j <= 13; j++) {
          c.moveTo(i * 34 + 3, j * 34);
          c.arc(i * 34, j * 34, 2.6, 0, tau);
        }
      c.fill();
    });
  }
  base(width = 810, depth = 195, y = -156) {
    this.floor(y - 24);
    this.shadow([0, y - 24, 5], width * 0.69, depth * 1.08);
    const w = width / 2 - 42;
    for (const x of [w, -w])
      for (const z of [-1, 1]) {
        this.cylinder(x, y - 16, 14, 19, graphite, true, z * (depth / 2 - 25));
      }
    this.box(0, y - 7, 0, width, 16, depth, dark);
    this.box(0, y + 2, 0, width + 2, 4, depth + 2, steel);
    this.box(0, y + 6, 0, width, 6, depth, graphite);
    this.top([0, y + 9, 0], c => {
      c.fillStyle = "#102437cc";
      c.fillRect(-width / 2 + 3, -depth / 2 + 3, width - 6, depth - 6);
      for (const x of [-w - 20, w + 20])
        for (const z of [-depth / 2 + 16, depth / 2 - 16]) {
          c.save();
          c.translate(x, z);
          screw(c, 6);
          c.restore();
        }
    });
    this.path(
      [
        [-w, y - 5, depth / 2 + 1],
        [w, y - 5, depth / 2 + 1],
      ],
      undefined,
      "#6edafa88",
      1.8
    );
  }
  rod(a: Point, b: Point, r: number, finish = steel) {
    const [x, y] = this.project(a),
      [tx, ty] = this.project(b);
    const d = Math.hypot(tx - x, ty - y);
    if (d < 0.01) return;
    const nx = ((ty - y) / d) * r * this.scale,
      ny = ((x - tx) / d) * r * this.scale;
    const c = this.ctx;
    c.save();
    c.strokeStyle = ramp(c.createLinearGradient(x + nx, y + ny, x - nx, y - ny), finish);
    c.lineWidth = Math.max(1, r * this.scale * 2);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(tx, ty);
    c.stroke();
    c.restore();
  }
  ball(p: Point, r: number, color = brass) {
    const c = this.ctx,
      [x, y] = this.project(p),
      size = r * this.scale;
    c.save();
    c.translate(x, y);
    disc(
      c,
      size,
      ramp(c.createRadialGradient(-size * 0.35, -size * 0.49, 0, 0, 0, size), [
        "#ffffff",
        color[2],
        color[3],
        color[1],
        color[4],
        color[0],
        "#101727",
        color[4],
      ]),
      "#fffeeca6",
      0.8
    );
    c.beginPath();
    c.ellipse(-0.26 * size, -0.48 * size, 0.26 * size, 0.08 * size, -0.48, 0, tau);
    c.fillStyle = "#ffffffa6";
    c.fill();
    c.restore();
  }
  line(points: Point[], color = cyan, weight = 2, dash = 0) {
    if (points.length < 2) return;
    const c = this.ctx;
    c.save();
    if (dash) c.setLineDash([dash * this.scale, dash * 0.8 * this.scale]);
    this.path(points, undefined, color, weight);
    c.restore();
  }
  beam(points: Point[], color: string, width = 2.5) {
    for (const [k, a] of [
      [7, "0f"],
      [3, "30"],
      [1, "ff"],
    ] as const)
      this.line(points, color + a, width * k);
  }
  arrow(a: Point, b: Point, color: string, size = 12) {
    const [x, y] = this.project(a),
      [tx, ty] = this.project(b);
    const len = Math.hypot(tx - x, ty - y);
    if (len < 0.5) return;
    const c = this.ctx,
      h = Math.min(len * 0.75, Math.max(5, size * this.scale));
    this.line([a, lerp(a, b, 1 - (h * 0.45) / len)], color, Math.max(3, 1.45 / this.scale));
    c.save();
    c.translate(tx, ty);
    c.rotate(Math.atan2(ty - y, tx - x));
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-h, h * 0.44);
    c.lineTo(-h * 0.8, 0);
    c.lineTo(-h, -h * 0.44);
    c.closePath();
    c.fill();
    c.restore();
  }
  text(p: Point, label: string, size = 18, color = "#d4ecfa", maxWidth = 240) {
    this.front(p, c => engrave(c, label, 0, 0, size, color, maxWidth));
  }
  screen(p: Point, w: number, h: number, reading: string, tint = jade) {
    this.front(p, c => {
      c.fillStyle = ramp(c.createLinearGradient(0, -h / 2, 0, h / 2), ["#020a11", "#152b37", "#07131d"]);
      c.strokeStyle = "#82a6bd9e";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-w / 2, -h / 2, w, h, 5);
      c.fill();
      c.stroke();
      c.shadowColor = tint + "99";
      c.shadowBlur = 6;
      engrave(c, reading, 0, 1, h * 0.61, tint, w - 14);
    });
  }
  bolts(p: Point, w: number, h: number, r = 4) {
    this.front(p, c => {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          c.save();
          c.translate((i * w) / 2, (j * h) / 2);
          screw(c, r);
          c.restore();
        }
    });
  }
  knob(p: Point, r: number, fraction: number) {
    this.front(p, c => {
      for (let i = 0; i <= 20; i++) {
        c.save();
        c.rotate((-135 + (270 * i) / 20) * deg);
        c.fillStyle = i % 5 ? "#7592a7" : "#eaf4fb";
        c.fillRect(-1, -r - 11, 2, i % 5 ? 4 : 8);
        c.restore();
      }
      disc(c, r + 3, "#000916");
      disc(c, r, ramp(c.createLinearGradient(-r, -r, r, r), steel), "#bcd5ed");
      disc(c, r * 0.85, ramp(c.createLinearGradient(-r, -r, r, r), graphite), "#152335");
      c.rotate((-135 + 270 * clamp(fraction)) * deg);
      c.fillStyle = amber;
      c.fillRect(-2.5, -r * 0.96, 5, r * 0.5);
    });
  }
  // Flexible leads have dark insulation, a lit rim and a narrow highlight.
  wire(points: Point[], color: string, r = 4) {
    const c = this.ctx,
      projected = points.map(p => this.project(p));
    c.save();
    c.beginPath();
    c.moveTo(...projected[0]);
    for (let i = 1; i < projected.length - 1; i++) {
      const [x, y] = projected[i],
        [a, b] = projected[i + 1];
      c.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2);
    }
    c.lineTo(...projected[projected.length - 1]);
    c.strokeStyle = "#020913";
    c.lineWidth = (2 * r + 2) * this.scale;
    c.stroke();
    c.strokeStyle = color;
    c.lineWidth = r * 2 * this.scale;
    c.stroke();
    c.strokeStyle = "#ffffff5c";
    c.lineWidth = r * 0.55 * this.scale;
    c.stroke();
    c.restore();
  }
}

export function engrave(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, maxWidth = 240) {
  c.fillStyle = color;
  c.font = "600 " + size + "px ui-monospace, Menlo, monospace";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, x, y, maxWidth);
}
export function screw(c: CanvasRenderingContext2D, r: number) {
  disc(c, r + 1, "#08111d");
  disc(c, r, ramp(c.createLinearGradient(-r, 0, r, r), steel));
  c.fillStyle = "#091720";
  c.rotate(0.6);
  c.fillRect(-0.65 * r, -r * 0.16, 1.3 * r, r * 0.32);
}
export function tickStrip(c: CanvasRenderingContext2D, w: number, n: number, step = 10) {
  c.fillStyle = "#d9e5eb";
  c.fillRect(0, 0, w, 16);
  c.fillStyle = "#18304b";
  for (let i = 0; i <= n; i++)
    c.fillRect((i * w) / n, 0, i % step === 0 ? 1.8 : 1, i % step === 0 ? 13 : i % (step / 2) === 0 ? 9 : 5);
}
export function dot(v: View, p: Point, r: number, color: string) {
  const c = v.ctx;
  c.save();
  c.translate(...v.project(p));
  disc(c, r * v.scale, color);
  c.restore();
}
export function shift([x, y, z]: Point, dx: number, dy = 0, dz = 0): Point {
  return [x + dx, y + dy, z + dz];
}
