import type { LensResult } from "@physics-lab/physics";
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
  mix,
  red,
  slate,
  steel,
  white,
  type Point,
  type Rig
} from "../rig";
import { carriage, plate, rail } from "./rayBench";

function glass(s: Rig, x: number, y: number, r: number, thickness: number, frame = brass, negative = false) {
  const p: Point = [x, y, 0];
  if (negative) s.divergingLens(p, r);
  else s.ball(p, r, "#81e9ff", "glass", [thickness / r, 1, 1]);
  s.ring(p, r, frame, "alloy", "x", true);
  s.ring(p, r * 0.923, cyan, "lit", "x");
}
type LensParameters = {
  kind: "bench" | "magnifier" | "camera";
  result: LensResult;
  focal: number;
  screen: number;
  rays: boolean;
};

/** First-order ray transfer. The input and output coordinates share one longitudinal
 * scale, even when the full scene is fitted into a short phone viewport. */
export function rayHeight(sourceHeight: number, lensHeight: number, u: number, f: number, x: number) {
  return lensHeight + x * ((lensHeight - sourceHeight) / u - lensHeight / f);
}

export function imaging(s: Rig, p: LensParameters) {
  const { kind, result: g, focal: f, screen: v } = p;
  const camera = kind === "camera",
    magnifier = kind === "magnifier";
  const u = g.objectDistance,
    y = 2.816;
  const ahead = magnifier ? Math.max(29, f) : Math.max(v, f + 3);
  const behind = magnifier ? Math.max(30, u) : Math.max(f + 3, u);
  const k = 8.29 / (ahead + behind);
  const x = ((behind - ahead) * k) / 2;
  const source = x - u * k,
    screen = x + v * k;
  const h = magnifier ? 0.698 : camera ? 1.23 : 1.081;
  s.yaw = -21;
  s.pitch = 10;
  s.centreY = 2.446;
  s.width = 10.864;
  s.height = 5.631;
  rail(s, 9.133);
  carriage(s, source, y, gold);
  s.cylinder([source, y, 0], 0.097, 0.287, brass, "alloy", "z");
  s.arrow([source, y, 0], [source, y + h, 0], gold, 0.128);
  carriage(s, x, y - 1.569, blue);
  glass(s, x, y, 1.642, 0.139 + 0.236 * (camera ? (21 - f) / 9 : (30 - f) / 22), camera ? slate : brass);
  if (magnifier) {
    s.rod([x, 1.223, 0], [x, 0.546, 0], 0.183, ink, "rubber");
    s.ring([x, y, 0], 1.818, brass, "alloy", "x");
  }
  if (camera) {
    // Transparent cutaway through the barrel, with the sensor at a fixed 22 cm.
    const depth = screen - x;
    s.casing([x + depth / 2, y, 0], [depth, 3.197, 2.873], slate, "glass");
    for (const dz of [-1, 1])
      for (const dy of [-1, 1]) s.rod([x, y + dy * 1.579, dz * 1.429], [screen, y + dy * 1.579, dz * 1.429], 0.057, slate);
    s.cylinder([x + depth * 0.667, y + 1.69, 0.788], 0.207, 0.181, red);
    s.casing([x + depth * 0.527, y + 1.819, -0.138], [0.529, 0.426, 0.83], dark);
  }
  s.dashed([-4.655, y, 0], [4.655, y, 0], steel, 24);
  for (const d of [-1, 1]) {
    const fx = x + f * k * d;
    s.ball([fx, y, 0], 0.064, gold, "lit");
    s.box([fx, 0.362, 1.064], [0.046, 0.206, 0.053], gold, "lit");
  }
  if (!magnifier) {
    carriage(s, screen, y - 1.686, mint);
    plate(s, screen + 0.044, y, 3.31, 2.356, camera);
  }
  // Ray height is clipped at the field of view, never to a spurious finite focus.
  const end = magnifier ? (4.552 - x) / k : v;
  const clipped = (z: number, dist: number): Point => {
    const raw = rayHeight(h, z, u, f, dist),
      limited = clamp(raw, -2.285, 2.127);
    const along = raw === limited ? dist : (dist * (limited - z)) / (raw - z);
    return [x + k * along, y + limited, 0];
  };
  if (p.rays)
    for (const [index, z] of [h, 0, -h * 0.544].entries()) {
      const hit: Point = [x, y + z, 0],
        tint = [amber, cyan, mint][index];
      s.ray([[source, y + h, 0], hit, clipped(z, end)], tint, index * 0.263, 0.019);
      if (g.finite && !g.real) s.dashed(hit, clipped(z, Math.max(g.imageDistance, (-4.521 - x) / k)), tint, 10);
    }
  if (g.finite) {
    const imageX = x + g.imageDistance * k,
      imageHeight = h * g.magnification;
    if ((magnifier || !g.real || g.imageDistance < v - 1) && Math.abs(imageX) < 4.638 && Math.abs(imageHeight) < 2.216) {
      s.arrow([imageX, y, 0], [imageX, y + imageHeight, 0], g.real ? mint : cyan, 0.074);
      if (!g.real) s.ring([imageX, y + imageHeight, 0], 0.117, cyan, "lit", "z");
    }
    if (!magnifier && g.screenFocused) {
      const top = y + clamp(imageHeight, -1.55, 1.55);
      s.arrow([screen - 0.027, y, 0], [screen - 0.027, top, 0], red, 0.071);
      s.ball([screen - 0.033, top, 0], 0.068, red, "lit");
    }
  }
  if (!magnifier && !g.screenFocused) {
    const height = rayHeight(h, 0, u, f, v);
    const radius = Math.min(1.05, Math.abs(rayHeight(h, h, u, f, v) - height));
    if (Math.abs(height) < 1.59) s.ball([screen - 0.021, y + height, 0], Math.max(0.098, radius), red, "veil", [0.096, 1, 1]);
  }
  s.point(0, [source, 0.797, 0.267]);
  s.point(1, [x, y + 1.601, 0.072]);
  if (!magnifier) s.point(2, [screen, 0.797, 0.467]);
}

export function vision(
  s: Rig,
  p: {
    focus: number;
    objectDistance: number;
    focal: number;
    lens?: "none" | "convex" | "concave";
    clear: boolean;
  }
) {
  const correcting = p.lens !== undefined;
  s.width = 10.82;
  s.height = 5.647;
  s.centreY = 2.361;
  s.pitch = 10;
  s.yaw = -14;
  const x = -0.913,
    y = 2.558,
    k = 0.201,
    retina = x + 17 * k,
    center = (x + retina) * 0.5,
    r = (retina - x) * 0.5;
  s.base(center, 0, 4.997, 2.942);
  s.cylinder([center, 0.533, 0], 0.34, 0.752, steel, "alloy");
  // Translucent eyeball and equatorial section of the retina.
  s.ball([center, y, 0], r, "#c8ddef", "glass", [1, 1.037, 1.037]);
  s.ring([center, y, 0], r, steel, "alloy", "z");
  const retinaLine: Point[] = [];
  for (let i = -18; i <= 18; i++) retinaLine.push([center + Math.cos(i * 0.054) * r, y + Math.sin(i * 0.054) * r, 0]);
  s.wire(retinaLine, gold, 0.042, "lit");
  s.rod([center + r * 0.84, y - 0.879, 0], [center + r + 0.937, y - 1.293, 0], 0.17, brass);
  s.ball([x + 0.159, y, 0], 1.187, cyan, "glass", [0.41, 1, 1]);
  s.ring([x - 0.09, y, 0], 0.849, mint, "alloy", "x", true);
  s.ball([x, y, 0], 1.048, cyan, "glass", [correcting ? 0.269 : clamp(0.193 + (17.2 - p.focal) * 0.132, 0.17, 0.42), 1, 1]);
  const glassesX = -2.624;
  if (p.lens && p.lens !== "none") {
    glass(s, glassesX, y, 1.241, 0.235, slate, p.lens === "concave");
    s.rod([glassesX, y + 1.198, 0], [glassesX + 0.701, y + 1.168, -1.311], 0.047, slate);
    s.rod([glassesX + 0.701, y + 1.168, -1.311], [0.348, y + 1.149, -1.918], 0.053, slate);
  }
  const focus: Point = [x + k * p.focus, y, 0];
  s.dashed([-4.776, y, 0], [4.418, y, 0], steel, 16);
  for (const sign of [-1, 1]) {
    const dy = 0.746 * sign;
    const adjusted = dy * (p.lens === "convex" ? 0.76 : p.lens === "concave" ? 1.24 : 1);
    const incoming: Point = [-4.547, y + dy * (correcting ? 1 : 1 - (x + 4.547) / (p.objectDistance * k)), 0];
    const hit: Point = [x, y + adjusted, 0];
    const tint = sign === 1 ? amber : cyan;
    const line: Point[] = [incoming];
    if (correcting) line.push([glassesX, y + dy, 0]);
    line.push(hit, [retina, y + adjusted * (1 - 17 / p.focus), 0]);
    s.ray(line, tint, sign > 0 ? 0.12 : 0.638);
    // A point behind the retina is a geometric extension, not light through the eye.
    if (p.focus > 17) s.dashed(line[line.length - 1], focus, tint, 6);
  }
  s.ring(focus, 0.147, p.clear ? mint : red, "lit", "z", true);
  s.ball(focus, 0.061, p.clear ? mint : red, "lit");
  if (correcting) {
    s.point(0, [glassesX, y + 1.061, 0.036]);
    s.point(1, [center, y - 1.736, 0.318]);
  } else {
    s.point(0, [x, y + 1.079, 0.117]);
    s.point(1, [-4.244, y - 0.753, 0]);
  }
}

/** Objective and eyepiece with the intermediate image on the front focal plane
 * of the eyepiece. A 160 mm optical tube length sets the microscope magnification. */
export function compound(s: Rig, p: { scope: "telescope" | "microscope"; objective: number; eyepiece: number }) {
  const telescope = p.scope === "telescope",
    f = p.objective,
    fe = p.eyepiece;
  const v = telescope ? f : f + 160,
    u = telescope ? Infinity : (f * v) / (v - f);
  const k = 5.295 / (v + fe);
  const y = 2.545,
    x = -2.789,
    mid = x + v * k,
    ocular = mid + fe * k;
  s.width = 10.723;
  s.height = 5.846;
  s.yaw = -13;
  s.pitch = 12;
  s.centreY = 2.268;
  rail(s);
  carriage(s, x, y - 1.24);
  carriage(s, ocular, y - 0.947);
  glass(s, x, y, 1.298, 0.186 + 0.132 / (f / 10), brass);
  glass(s, ocular, y, 0.965, 0.16 + 0.928 / fe, steel);
  s.cylinder([(x + ocular) / 2, y, 0], 1.127, ocular - x, "#78b8c9", "glass", "x");
  for (const t of [0.073, 0.092, 0.811, 0.833]) s.ring([x + t * (ocular - x), y, 0], 1.145, slate, "alloy", "x");
  s.dashed([-4.66, y, 0], [4.71, y, 0], steel, 22);
  const h = telescope ? 0.051 * f * k : 0.421;
  if (!telescope) {
    const sx = x - u * k;
    s.casing([sx, y - 0.2, 0], [0.063, 1.55, 1.671], steel, "glass");
    s.casing([sx - 0.39, 0.976, 0], [1.51, 0.229, 2.14], dark);
    s.cylinder([sx - 0.469, 1.433, 0], 0.421, 0.729, steel, "alloy");
    s.ball([sx, y + h * (u / v), 0], 0.052, amber, "lit");
  } else {
    const star: Point = [-4.254, 4.43, 0];
    s.ball(star, 0.086, white, "lit");
    for (let i = 0; i < 4; i++)
      s.rod(
        star,
        [star[0] + 0.266 * Math.sin((i * Math.PI) / 2), star[1] + 0.266 * Math.cos((i * Math.PI) / 2), 0],
        0.014,
        white,
        "lit"
      );
  }
  for (const [i, z] of [-0.68, 0, 0.68].entries()) {
    const obj: Point = telescope ? [-4.589, y + z + (1.8 * h) / (v * k), 0] : [x - u * k, y + (h * u) / v, 0];
    const atObjective: Point = [x, y + z, 0],
      projected: Point = [mid, y - h, 0];
    const exitY = y - h - ((h + z) * fe) / v;
    const exit: Point = [ocular, exitY, 0],
      tip: Point = [4.595, exitY + ((4.595 - ocular) * h) / (k * fe), 0];
    const end = tip[1] > 4.817 ? mix(exit, tip, (4.817 - exitY) / (tip[1] - exitY)) : tip;
    s.ray([obj, atObjective, projected, exit, end], [amber, mint, cyan][i], i * 0.268, 0.017);
  }
  s.arrow([mid, y, 0], [mid, y - h, 0], red, 0.056);
  s.ring([mid, y - h, 0], 0.107, red, "lit", "z");
  s.point(0, [x, y + 1.274, 0]);
  s.point(1, [ocular, y + 0.979, 0]);
  s.point(2, [-0.132, 0.298, 0.733]);
}
