import {
  amber,
  blue,
  brass,
  cyan,
  dark,
  gold,
  ink,
  mint,
  rad,
  red,
  slate,
  steel,
  water,
  white,
  type Point,
  type Rig
} from "../rig";
import { beaker, scale } from "./vessels";
import type { densityGeometry } from "../../measurement/densityGeometry";

export function tray(
  s: Rig,
  p: { rider: number; nut: number; tilt: number; loaded: boolean; weights: number[]; held: boolean }
) {
  s.width = 10.15;
  s.height = 5.9;
  s.centreY = 2.12;
  s.pitch = 16;
  s.yaw = 12;
  s.base(0, 0, 6.65, 2.56);
  s.casing([0, 0.42, 0], [6.25, 0.52, 1.96], blue);
  s.casing([0, 1.27, 0], [0.69, 1.64, 0.56], steel, "alloy");
  s.cylinder([0, 2, 0], 0.21, 0.92, brass, "alloy", "z");
  const a = -rad(p.tilt);
  const beam = (u: number, z: number): Point => [u * Math.cos(a), 2 + u * Math.sin(a), z];
  s.casing(beam(0, 0), [6.06, 0.24, 0.42], slate, "alloy", [0, 0, a]);
  s.rod(beam(2.87, 0), beam(3.83, 0), 0.051);
  const nut = 3.36 + p.nut * 0.26;
  s.rod(beam(nut - 0.1, 0), beam(nut + 0.1, 0), 0.166, gold);
  s.casing([0, 3.56, -0.29], [2.23, 0.92, 0.12], white);
  for (let i = -8; i <= 8; i++) s.box([i * 0.12, 3.69, -0.215], [0.025, i % 4 ? 0.19 : 0.38, 0.01], i ? dark : red);
  s.rod([0, 2, 0.05], [-Math.sin(a * 3.25) * 1.72, 2 + Math.cos(a * 3.25) * 1.72, 0.05], 0.036, red, "lit");
  for (const sign of [-1, 1]) {
    const [x, y] = beam(sign * 2.78, 0);
    s.rod([x, y, 0], [x, y + 0.62, 0], 0.09);
    s.cylinder([x, y + 0.62, 0], 1.2, 0.13, steel, "alloy");
    s.ring([x, y + 0.71, 0], 1.17, steel, "alloy");
    if (sign < 0) {
      if (p.loaded) s.casing([x, y + 1.04, 0], [1.32, 0.7, 0.82], "#aa7044", "alloy");
      else s.point(2, [x, y + 0.81, 0.21]);
    } else
      p.weights.forEach((mass, i) => {
        const cx = x + ((i % 3) - 1) * 0.58,
          z = i < 3 ? -0.29 : 0.31,
          r = 0.14 + Math.sqrt(mass) * 0.019;
        s.cylinder([cx, y + 0.71 + r, z], r, 2 * r, brass, "alloy");
        s.cylinder([cx, y + 0.79 + 2 * r, z], r * 0.48, 0.18, gold, "alloy");
      });
  }
  s.box([0, 0.99, 0.97], [5.45, 0.33, 0.11], white);
  s.ticks(-2.5, 1.11, 1.04, 5, 50, 5, ink);
  s.casing([p.rider - 2.5, 1.04, 1.09], [0.21, 0.49, 0.25], gold, "alloy");
  s.point(0, [p.rider - 2.5, 1.03, 1.22]);
  if (!p.loaded) s.point(1, beam(nut, 0.09));
  const tx = p.held ? 3.41 : 2.94,
    ty = p.held ? 4.32 : 0.34;
  for (const sign of [-1, 1]) s.rod([tx, ty, 1.11], [tx - 0.94, ty - 0.19 + sign * 0.115, 1.11], 0.044, steel);
  if (p.loaded) s.point(1, [tx, ty, 1.11]);
}

export function sampleScale(s: Rig, p: { volume: number; color: string; ready: boolean; onPan: boolean; stage: number }) {
  s.width = 9.72;
  s.pitch = 23;
  s.centreY = 1.36;
  s.height = 4.85;
  scale(s, -1.78, 0.18, p.onPan);
  s.base(2.38, 0, 3.21, 2.9);
  const edge = Math.cbrt(p.volume) * 0.344,
    x = p.onPan ? -1.78 : 2.18,
    y = p.onPan ? 0.956 : 0.174;
  s.ticks(0.96, 0.17, 1.46, 2.8, 40);
  s.casing([x, y + edge / 2, 0], [edge, edge, edge], p.color, p.ready ? "alloy" : "glass");
  if (!p.ready) s.dashed([x - 0.94, y + edge, 0], [x + 0.94, y + edge, 0], amber);
  s.point(0, p.stage === 0 || p.stage === 4 ? [-0.49, 0.48, 1.44] : [x, y + edge * 0.55, 0]);
  s.point(1, [2.6, 0.19, 1.46]);
}

function cylinder(s: Rig, amount: number, capacity: number, color: string, eye: string) {
  const x = 2.02,
    r = 0.65,
    bottom = 0.31;
  const y = bottom + (amount * 3.55) / capacity;
  s.base(x, 0, 1.84, 1.86);
  s.cylinder([x, 0.24, 0], 0.83, 0.14, steel, "alloy");
  s.cylinder([x, 2.204, 0], r, 3.79, "#aeeeff", "glass");
  s.ring([x, 4.099, 0], r, steel);
  for (let i = 0; i <= 40; i++)
    s.box(
      [x + 0.26, bottom + (i * 3.55) / 40, 0.608],
      [i % 4 === 0 ? 0.29 : i % 2 === 0 ? 0.16 : 0.085, 0.015, 0.013],
      white,
      "lit"
    );
  if (amount > 0) {
    s.cylinder([x, (y + bottom) / 2, 0], r - 0.02, y - bottom, color, "liquid");
    s.ring([x, y + 0.018, 0], r - 0.02, cyan, "lit");
    const watch: Point = [3.86, y + (eye === "high" ? 0.63 : eye === "low" ? -0.63 : 0), 0.46];
    s.dashed([x, y, 0.5], watch, eye === "level" ? mint : amber);
    s.ball(watch, 0.116, white);
  }
  return y;
}

export function density(
  s: Rig,
  p: {
    geometry: ReturnType<typeof densityGeometry>;
    color?: string;
    samples: readonly { color: string; volume: number }[];
    measured: boolean;
    immersed: boolean;
    eye: string;
  }
) {
  s.width = 9.6;
  s.centreY = 1.92;
  s.pitch = 12;
  s.yaw = -12;
  const g = p.geometry;
  scale(s, -1.86, 0, p.measured && !p.immersed);
  const line = cylinder(s, g.volumeMl, 100, water, p.eye);
  let spot: Point = [-1.85, 1.5, 0];
  if (g.object && p.color) {
    const top = p.immersed
      ? 0.31 + ((g.scale.bottom - g.object.top) * 3.55) / (g.scale.bottom - g.scale.top)
      : 0.956 + ((g.object.bottom - g.object.top) * 3.55) / 300;
    const h = ((g.object.bottom - g.object.top) * 3.55) / 300;
    const x = p.immersed ? 2.02 : -1.86;
    s.casing([x, top - h / 2, 0], [0.71, h, 0.63], p.color, "alloy");
    if (p.immersed) {
      s.rod([x, top, 0], [x, 4.34, 0], 0.013, white);
      if (g.bubbleVolumeMl)
        for (let j = 0; j < 5; j++) s.ball([x + 0.28 * Math.cos(2 * j), top - 0.15 * j, 0.369], 0.057, white, "glass");
      spot = [x, line, 0.57];
    } else spot = p.measured ? [2.02, 3.56, 0] : [x, top - 0.26, 0.32];
    s.point(0, spot);
  } else {
    s.base(-1.96, 1.95, 4.16, 1.03);
    p.samples.forEach(({ volume, color }, i) => {
      const h = (volume * 3.55) / 100;
      const pos: Point = [-3.29 + i * 1.33, 0.17 + h / 2, 1.95];
      s.casing(pos, [0.71, h, 0.63], color, "alloy");
      s.point(i, pos);
    });
  }
}

export function liquidScale(s: Rig, p: { liquid?: string; beakerVolume: number; amount: number; eye: string; step: number }) {
  s.width = 9.4;
  s.centreY = 1.88;
  s.pitch = 14;
  scale(s, -1.82, 0, !!p.beakerVolume);
  const color = p.liquid ?? water;
  beaker(s, -1.82, 0.96, 0, 1.02, 2.29, p.beakerVolume / 80, color);
  const y = cylinder(s, p.amount, 150, color, p.eye);
  s.point(
    0,
    p.step === 3
      ? [2.02, 3.85, 0]
      : p.step === 4
        ? [2.02, y, 0.53]
        : p.step === 2 || p.step === 5
          ? [-1.82, 0.43, 1.26]
          : [-1.82, 2.1, 0]
  );
  if (p.liquid && !p.beakerVolume) s.point(1, [2.02, 3.41, 0.52]);
}
