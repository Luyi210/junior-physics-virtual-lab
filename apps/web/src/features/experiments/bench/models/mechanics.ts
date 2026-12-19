import {
  amber,
  blue,
  brass,
  clamp,
  cyan,
  dark,
  gold,
  ink,
  mint,
  rad,
  red,
  slate,
  steel,
  white,
  type Point,
  type Rig
} from "../rig";
import type { buoyancyGeometry } from "../../mechanics/buoyancyGeometry";

function hanger(s: Rig, x: number, y: number, force: number, color: string) {
  const n = Math.round(force * 2);
  s.ring([x, y, 0.04], 0.17, brass, "alloy", "x", true);
  s.rod([x, y - 0.14, 0], [x, y - 0.54 - n * 0.112, 0], 0.026, steel);
  for (let i = 0; i < n; i++) {
    const h = y - 0.48 - i * 0.112;
    s.cylinder([x, h, 0], 0.22, 0.102, brass, "alloy");
    s.ring([x, h, 0], 0.22, color, "lit");
  }
  s.cylinder([x, y - 0.45 - n * 0.112, 0], 0.24, 0.07, steel, "alloy");
}

export function lever(
  s: Rig,
  p: { calibrated: boolean; tilt: number; leftForce: number; rightForce: number; leftArm: number; rightArm: number }
) {
  const a = -rad(p.tilt),
    h = 3.08;
  s.yaw = 10;
  s.pitch = 13;
  s.width = 10.2;
  s.base(0, -0.25, 3.25, 2);
  s.casing([0, 0.25, -0.26], [2.75, 0.16, 1.55], blue, "enamel");
  for (const sign of [-1, 1]) {
    s.rod([sign * 1.14, 0.32, -0.44], [0, h, -0.44], 0.075, steel);
    s.rod([sign * 0.91, 0.32, 0.25], [0, 1.9, -0.44], 0.043, slate);
  }
  s.rod([0, 0.28, -0.44], [0, 3.68, -0.44], 0.11, steel);
  s.casing([0, h, -0.41], [0.56, 0.65, 0.32], dark);
  const point = (x: number, y: number, z: number): Point => [
    x * Math.cos(a) - y * Math.sin(a),
    h + x * Math.sin(a) + y * Math.cos(a),
    z
  ];
  s.dashed([-4.47, h, -0.65], [4.47, h, -0.65], "#7dbccb", 36);
  s.casing(point(0, 0, 0), [8.26, 0.35, 0.26], "#b97a32", "alloy", [0, 0, a]);
  s.box(point(0, 0.008, 0.138), [8.1, 0.263, 0.01], "#ffe0a3", "enamel", [0, 0, a]);
  for (let i = -45; i <= 45; i++) {
    const length = i % 5 ? 0.075 : 0.196;
    s.box(point(i * 0.088, 0.139 - length / 2, 0.15), [0.017, length, 0.014], ink, "rubber", [0, 0, a]);
    if (i % 5 === 0) s.cylinder(point(i * 0.088, -0.084, 0.16), 0.035, 0.023, dark, "rubber", "z");
  }
  for (const sign of [-1, 1]) {
    s.rod(point(sign * 4.05, 0, 0), point(sign * 4.66, 0, 0), 0.045);
    const nut = sign * 4.27 + (p.calibrated ? 0 : p.tilt * 0.079);
    s.rod(point(nut - 0.09, 0, 0), point(nut + 0.09, 0, 0), 0.22, sign < 0 ? brass : mint);
    if (!p.calibrated && sign > 0) s.point(0, point(nut, 0, 0.24));
  }
  s.cylinder([0, h, 0], 0.175, 0.8, slate, "alloy", "z");
  s.cylinder([0, h, 0.42], 0.116, 0.06, gold, "alloy", "z");
  s.rod([0, h + 0.1, 0.24], point(0, 0.58, 0.24), 0.024, red, "lit");
  if (p.calibrated) {
    [-p.leftArm, p.rightArm].forEach((arm, i) => {
      const [x, y] = point(0.44 * arm, 0, 0);
      hanger(s, x, y, i ? p.rightForce : p.leftForce, i ? cyan : amber);
      s.point(i, [x, y, 0.26]);
    });
  }
}

export function track(
  s: Rig,
  p: { length: number; height: number; startGate: boolean; finishGate: boolean; cartPlaced: boolean; progress: number }
) {
  const a = -Math.asin(p.height / p.length),
    len = p.length * 4.5,
    distance = len * Math.cos(a);
  const point = (u: number, y: number, z: number): Point => [
    (u - 0.5) * distance - y * Math.sin(a),
    0.55 + (1 - u) * p.height * 4.5 + y * Math.cos(a),
    z
  ];
  s.yaw = 15;
  s.pitch = 15;
  s.centreY = 1.55;
  s.height = 4.9;
  s.width = Math.max(7.2, len + 2.75);
  const at = (u: number, y: number, z: number, size: Point, color: string) =>
    s.box(point(u, y, z), size, color, "alloy", [0, 0, a]);
  for (const u of [0, 1]) {
    const [x, y] = point(u, 0, 0);
    s.base(x, 0, 0.84, 1.85);
    s.cylinder([x, y / 2, 0], 0.115, y, steel, "alloy");
    s.cylinder([x, 0.25, 0], 0.18, 0.36, dark);
    if (u ? p.finishGate : p.startGate) {
      for (const z of [-0.82, 0.82]) at(u, 0.68, z, [0.14, 1.58, 0.15], blue);
      at(u, 1.45, 0, [0.38, 0.16, 1.86], steel);
      s.rod(point(u, 0.93, -0.8), point(u, 0.93, 0.8), 0.015, red, "lit");
    }
  }
  at(0.5, -0.1, 0, [len + 1.45, 0.2, 1.6], slate);
  for (const sign of [-1, 1]) at(0.5, 0.018, sign * 0.453, [len + 1.45, 0.08, 0.105], steel);
  for (let i = 0; i <= p.length * 50; i++)
    at(i / (p.length * 50), -0.09, 0.806, [0.018, i % 5 === 0 ? 0.14 : 0.065, 0.012], white);
  const u = p.cartPlaced ? p.progress : -0.05;
  // The waiting trolley stays off the rail until both gates have been fitted.
  const car = (x: number, y: number, z: number): Point =>
    p.cartPlaced ? point(u + x / len, y, z) : [x + 0.52, y - 0.05, 1.75 + z];
  const angle = p.cartPlaced ? a : 0;
  s.casing(car(0, 0.46, 0), [1.13, 0.32, 0.87], gold, "enamel", [0, 0, angle]);
  s.box(car(0, 0.83, 0), [0.087, 0.52, 0.42], dark, "rubber", [0, 0, angle]);
  for (const x of [-0.35, 0.35])
    for (const sign of [-1, 1]) {
      s.cylinder(car(x, 0.249, sign * 0.45), 0.19, 0.14, ink, "rubber", "z");
      s.cylinder(car(x, 0.249, sign * 0.528), 0.095, 0.03, steel, "alloy", "z");
    }
  s.point(0, point(0, -0.12, 0.8));
  s.point(1, point(1, -0.12, 0.8));
  s.point(2, !p.startGate ? point(0, 1.1, 0) : !p.finishGate ? point(1, 1.1, 0) : car(0, 0.7, 0));
}

export function friction(
  s: Rig,
  p: { pull: number; weights: number[]; sliding: boolean; force: number; surface: string; zeroed: boolean }
) {
  s.centreY = 1.48;
  s.height = 4.5;
  s.pitch = 20;
  s.yaw = -15;
  s.base(0, 0, 8.6, 2.8);
  s.casing([0, 0.35, 0], [8.32, 0.36, 2.37], p.surface === "wood" ? "#b77e4c" : p.surface === "towel" ? "#a8bbc5" : "#567782");
  for (let i = 0; i < 42; i++) {
    const x = (((i + 42 - (p.sliding ? (s.time * 5) % 42 : 0)) % 42) - 21) * 0.196;
    s.box([x, 0.54, 0], [0.015, 0.012, 2.26], p.surface === "wood" ? "#875c36" : "#ced7c6");
  }
  const x = -1.67;
  s.casing([x, 1.06, 0], [2.15, 1.06, 1.36], "#d99b55");
  for (const y of [0.78, 1.32]) s.box([x, y, 0.686], [1.9, 0.017, 0.01], "#a56b34");
  p.weights.forEach((weight, i) => s.cylinder([x, 1.706 + i * 0.23, 0], 0.36 + weight / 100, 0.223, brass, "alloy"));
  s.rod([-0.65, 1, 0], [0.63, 1, 0], 0.03, steel);
  s.ring([0.54, 1, 0], 0.115, steel, "alloy", "z", true);
  s.casing([2.17, 1, 0], [2.98, 0.72, 0.48], blue);
  s.box([2.17, 1, 0.248], [2.69, 0.47, 0.018], white);
  s.ticks(0.95, 1.21, 0.265, 2.44, 40, 5, ink);
  const slider = 0.95 + (p.zeroed ? p.pull : 0) * 0.122;
  s.box([slider, 0.985, 0.29], [0.049, 0.4, 0.035], red, "lit");
  s.ring([3.88, 1, 0], 0.24, steel, "alloy", "z", true);
  if (p.pull > 0 && p.zeroed) s.arrow([x, 1.08, 0.86], [x + p.pull * 0.17, 1.08, 0.86], amber);
  if (p.force > 0) s.arrow([x, 0.64, 0.86], [x - p.force * 0.17, 0.64, 0.86], cyan);
  s.point(0, [slider, 1.08, 0.33]);
  if (p.zeroed) s.point(2, [x, 1.71 + p.weights.length * 0.22, 0]);
}

export function pressure(s: Rig, p: { area: number; foam: boolean; depth: number; weights: number[]; pressed: boolean }) {
  s.pitch = 17;
  s.yaw = 21;
  s.width = 8.8;
  s.centreY = 2.14;
  s.height = 5.8;
  s.base(0, 0, 6.8, 3.2);
  const [w, h, d] = p.area === 60 ? [3.48, 0.87, 1.74] : p.area === 30 ? [3.48, 1.74, 0.87] : [1.74, 3.48, 0.87];
  const sink = p.pressed ? p.depth * 0.032 : 0,
    top = p.foam ? 1.08 : 0.19;
  if (p.foam) {
    // Build the indentation around the footprint, not a block floating over an intact pad.
    for (const sign of [-1, 1]) {
      s.casing([(sign * (5.65 + w)) / 4, 0.63, 0], [(5.65 - w) / 2, 0.9, 2.7], mint);
      s.casing([0, 0.63, (sign * (2.7 + d)) / 4], [w, 0.9, (2.7 - d) / 2], mint);
    }
    s.box([0, 0.63 - sink / 2, 0], [w, 0.9 - sink, d], mint);
  }
  const y = top - sink + (p.pressed ? 0 : 0.23);
  s.casing([0, y + h / 2, 0], [w, h, d], "#db944a");
  s.box([0, y + 0.042, d / 2], [w, 0.055, 0.029], amber, "lit");
  p.weights.forEach((_, i) => s.cylinder([0, y + h + 0.095 + i * 0.2, 0], 0.39, 0.19, steel, "alloy"));
  s.casing([3.03, 1.09, 0], [0.32, 1.85, 0.24], white);
  for (let i = 0; i <= 18; i++) s.box([2.99, 1.08 - i * 0.032, 0.122], [i % 5 === 0 ? 0.21 : 0.11, 0.012, 0.03], dark);
  s.box([2.985, top - sink, 0.18], [0.44, 0.048, 0.054], red, "lit");
  s.point(0, p.foam ? [2.98, 1.32, 0.12] : [-2.17, 0.56, 0]);
  s.point(1, [0, y + h / 2, d / 2]);
  s.point(2, [0, y + h + 0.19, 0]);
}

export function buoyancy(
  s: Rig,
  p: {
    geometry: ReturnType<typeof buoyancyGeometry>;
    color: string;
    liquid: string;
    force: number;
    suspended: boolean;
    zeroed: boolean;
  }
) {
  s.pitch = 11;
  s.yaw = 18;
  s.width = 7.65;
  s.height = 6;
  s.centreY = 2.5;
  const { object, vessel, surfaceY } = p.geometry;
  const y = (v: number) => 0.28 + (vessel.bottom - v) * 0.009;
  const height = y(vessel.top) - 0.28,
    fluid = y(surfaceY) - 0.28;
  s.base(0, 0, 5.4, 3.22);
  s.rod([-1.9, 0.17, 0], [-1.9, 4.96, 0], 0.09);
  s.cylinder([-1.9, 0.45, 0], 0.215, 0.55, slate, "alloy");
  s.casing([-1.9, 4.85, 0], [0.48, 0.31, 0.45], blue);
  s.rod([-2.29, 4.85, 0], [0.8, 4.85, 0], 0.063);
  const x = 0.42,
    r = 1.27;
  s.cylinder([x, 0.25, 0], r, 0.14, steel, "alloy");
  s.cylinder([x, 0.28 + height / 2, 0], r, height, "#96def8", "glass");
  s.cylinder([x, 0.28 + fluid / 2, 0], r - 0.028, fluid, p.liquid, "liquid");
  s.ring([x, 0.28 + fluid, 0], r - 0.022, p.liquid, "lit");
  s.ring([x, 0.28 + height, 0], r, steel);
  for (let i = 0; i < 21; i++) s.box([x + 0.68, 0.5 + i * 0.088, 1.09], [i % 5 === 0 ? 0.26 : 0.12, 0.017, 0.02], white, "lit");
  s.rod([x, 4.84, 0], [x, 4.61, 0], 0.035);
  s.casing([x, 4.04, 0], [0.69, 1.21, 0.46], blue);
  s.box([x, 4.04, 0.245], [0.48, 1.03, 0.032], white);
  for (let i = 0; i <= 10; i++) s.box([x - 0.08, 4.48 - i * 0.09, 0.27], [i % 2 === 0 ? 0.24 : 0.12, 0.014, 0.02], ink);
  s.box([x, 4.48 - clamp(p.force / 5) * 0.9, 0.286], [0.42, 0.036, 0.024], red, "lit");
  const top = y(object.top),
    bottom = y(object.bottom);
  s.rod([x, 3.48, 0], [x, top, 0], 0.019, white);
  s.cylinder([x, (top + bottom) / 2, 0], 0.345, top - bottom, p.color, "alloy");
  s.ring([x, top - 0.04, 0], 0.35, brass);
  s.point(0, p.suspended ? [x, (top + bottom) / 2, 0.36] : [x, 4, 0.34]);
}
