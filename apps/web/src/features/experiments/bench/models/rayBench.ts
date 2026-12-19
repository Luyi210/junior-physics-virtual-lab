import {
  amber,
  blue,
  brass,
  cyan,
  dark,
  gold,
  ink,
  mint,
  mix,
  rad,
  red,
  slate,
  steel,
  white,
  type Point,
  type Rig
} from "../rig";
import { MIRROR_RADIUS, type curvedMirrorGeometry } from "../../optics/curvedMirrorGeometry";

export function rail(s: Rig, w = 8.88) {
  s.base(0, 0, w, 1.91);
  for (const dz of [-0.57, 0.57]) s.rod([-w / 2, 0.259, dz], [w / 2, 0.259, dz], 0.095, steel);
  s.casing([0, 0.257, 0.932], [w, 0.238, 0.156], dark);
  s.ticks(-w * 0.485, 0.364, 1.016, w * 0.97, 80, 5);
  for (const side of [-1, 1]) s.casing([side * w * 0.49, 0.244, 0], [0.166, 0.342, 1.8], slate);
}
export function carriage(s: Rig, x: number, h: number, color = blue) {
  s.casing([x, 0.424, 0], [0.594, 0.241, 1.556], color);
  s.cylinder([x, 0.448, 0.833], 0.091, 0.272, brass, "alloy", "z");
  s.rod([x, 0.524, 0], [x, h, 0], 0.058);
  s.cylinder([x, 0.632, 0], 0.128, 0.196, slate);
}
export function plate(s: Rig, x: number, y: number, h: number, w: number, transparent = false) {
  s.box([x, y, 0], [0.033, h, w], transparent ? "#90cbec" : white, transparent ? "glass" : "enamel");
  for (const d of [-1, 1]) {
    s.rod([x, y - h / 2, (w * d) / 2], [x, y + h / 2, (w * d) / 2], 0.053, dark);
    s.rod([x, y + (h * d) / 2, -w / 2], [x, y + (h * d) / 2, w / 2], 0.042, dark);
  }
}
export function lampHead(s: Rig, from: Point, direction: Point, color: string) {
  const back = mix(from, direction, -1 / Math.hypot(direction[0] - from[0], direction[1] - from[1], direction[2] - from[2]));
  s.rod(from, back, 0.235, slate);
  for (const i of [0.11, 0.18, 0.25, 0.82]) s.rod(mix(from, back, i), mix(from, back, i + 0.043), 0.256, steel);
  s.rod(mix(from, back, 0.004), mix(from, back, -0.074), 0.154, brass);
  s.ball(from, 0.177, color, "lit");
  return back;
}

type Boundary = {
  angle: number;
  rough?: number;
  refracted?: number | null;
  medium?: "air-water" | "air-glass" | "water-air";
};
export function boundary(s: Rig, p: Boundary) {
  const mirror = !p.medium,
    h = mirror ? 0.845 : 2.756,
    radius = mirror ? 3.09 : 2.05;
  s.pitch = mirror ? 13 : 8;
  s.yaw = mirror ? -17 : 14;
  s.width = mirror ? 9.45 : 8.49;
  s.height = mirror ? 5.89 : 6.41;
  s.centreY = mirror ? 2.41 : 2.805;
  s.base(0, 0, 7.926, 2.838);
  const origin: Point = [0, h, 0];
  const at = (a: number, d: number, side = 1, z = 0): Point => [d * Math.sin(rad(a)), h + side * d * Math.cos(rad(a)), z];
  const airAbove = p.medium !== "water-air";
  if (mirror) {
    s.casing([0, 0.409, 0], [7.22, 0.48, 1.896], dark);
    for (let j = -16; j <= 16; j++) {
      const tilt = (p.rough ?? 0) * 0.0033 * Math.sin(j * 2.681);
      s.box([j * 0.21, h - 0.079, 0], [0.21, 0.158, 1.767], steel, "alloy", [0, 0, tilt]);
    }
    s.cylinder([2.913, 0.46, 0.989], 0.197, 0.225, brass, "alloy", "z");
    s.point(1, [2.913, 0.46, 1.092]);
  } else {
    const colour = p.medium === "air-glass" ? "#70eceb" : "#4aace4";
    s.box([0, h + (airAbove ? -1 : 1) * 1.233, 0], [6.874, 2.466, 1.74], colour, "glass");
    s.box([0, h, 0], [6.89, 0.025, 1.753], cyan, "veil");
    for (const side of [-1, 1]) s.rod([3.437 * side, 0.18, -0.905], [3.437 * side, 5.287, -0.905], 0.064);
    s.point(1, [3.021, h + (airAbove ? -1 : 1) * 0.493, 0.675]);
  }
  s.rod([-3.48, h, -0.12], [3.48, h, -0.12], 0.02, steel);
  s.dashed([0, mirror ? h : 0.344, 0.018], [0, h + radius + 0.39, 0.018], white, 18);
  // Draw the same normal and a 5° scale on each side, with all angles measured from that normal.
  for (const sign of mirror ? [1] : [1, -1])
    for (let n = -18; n <= 18; n++) {
      const limit = radius * (n % 2 ? 0.876 : 0.818);
      s.rod(at(n * 5, limit, sign, -0.15), at(n * 5, radius * 0.909, sign, -0.15), n % 2 ? 0.012 : 0.021, steel, "lit");
    }
  const from = at(-p.angle, radius);
  const back = lampHead(s, from, origin, gold);
  s.rod([back[0], 0.186, -1.098], [back[0], back[1], -1.098], 0.037);
  s.rod(back, [back[0], back[1], -1.098], 0.053);
  const bounce = at(p.angle, radius + 0.314);
  s.ray([from, origin], amber, 0, 0.034);
  if (mirror || p.refracted === null) s.ray([origin, bounce], cyan, 0.51, 0.031);
  else {
    s.wire([origin, bounce], steel, 0.019, "lit");
    const out = p.refracted ?? 0;
    const endpoint = at(out, 2.31, -1);
    s.ray([origin, endpoint], cyan, 0.524, 0.033);
    s.arrow(mix(origin, endpoint, 0.47), mix(origin, endpoint, 0.696), cyan, 0.075);
  }
  if (mirror && p.rough) {
    for (const k of [-1.55, -0.82, 0.72, 1.42]) {
      const theta = Math.max(-78, Math.min(78, p.angle + (k * p.rough) / 2.7));
      s.ray([origin, at(theta, radius * 0.87)], mint, (k + 1.55) * 0.31, 0.014);
    }
  }
  s.arrow(mix(from, origin, 0.32), mix(from, origin, 0.54), amber, 0.083);
  s.arrow(mix(origin, bounce, 0.336), mix(origin, bounce, 0.556), mirror || p.refracted === null ? cyan : steel, 0.083);
  s.point(0, back);
}

export function flatMirror(s: Rig, p: { distance: number; observer: number; screen: boolean }) {
  s.pitch = 24;
  s.yaw = -23;
  s.width = 10.87;
  s.centreY = 1.8;
  s.height = 5.894;
  const d = p.distance * 0.0132,
    y = 2.43,
    z = -0.39;
  rail(s);
  carriage(s, 0, 1.2, slate);
  plate(s, 0, 2.266, 3.315, 3.926, true);
  const object: Point = [-d, y, z],
    image: Point = [d, y, z];
  s.dashed([-d, 0.716, z], [d, 0.716, z], white, 19);
  s.cylinder([-d, 0.673, z], 0.45, 0.235, brass, "alloy");
  s.cylinder([-d, 1.438, z], 0.174, 1.325, red);
  s.rod([-d, 2.099, z], [-d, 2.281, z], 0.019, ink);
  s.ball(object, 0.155, gold, "lit", [1, 1.823, 1]);
  if (p.screen) plate(s, d, 1.926, 2.698, 1.963);
  else {
    s.cylinder([d, 1.438, z], 0.174, 1.325, red, "veil");
    s.ball(image, 0.155, gold, "veil", [1, 1.823, 1]);
    s.ring([d, 0.805, z], 0.18, cyan, "lit");
  }
  const eye: Point = [-3.535, 1.49, 1.163 + p.observer * 0.0175];
  for (const delta of [-0.19, 0.19]) {
    const pupil: Point = [eye[0], eye[1] + delta, eye[2]];
    const hit = mix(image, pupil, d / (d - pupil[0]));
    s.ray([object, hit, pupil], amber, delta + 0.232);
    s.dashed(hit, image, cyan, 11);
  }
  s.ball(eye, 0.352, white);
  s.ball([eye[0] + 0.276, eye[1], eye[2]], 0.193, blue);
  s.ball([eye[0] + 0.408, eye[1], eye[2]], 0.094, ink);
  s.point(0, [-d, 1.41, z]);
  s.point(1, eye);
  s.point(2, [d, 0.646, 0.246]);
}

/** Keep the sphere and both traced normals in the physics package's units.
 * The image marker is the paraxial prediction. Rays are not snapped to it. */
export function curved(s: Rig, p: { concave: boolean; geometry: ReturnType<typeof curvedMirrorGeometry> }) {
  const g = p.geometry;
  const k = 0.0125,
    x = p.concave ? 2.06 : 1.178,
    y = 2.718;
  const map = ([u, v, z]: Point): Point => [x + u * k, y + v * k, z * k];
  s.pitch = 9;
  s.yaw = -16;
  s.width = 10.71;
  s.height = 5.986;
  s.centreY = 2.467;
  rail(s, 9.775);
  s.dashed([-4.751, y, 0], [4.644, y, 0], steel, 21);
  s.mirrorCap(map(g.center), MIRROR_RADIUS * k, p.concave);
  const edge = map(g.surface[0]);
  s.ring([edge[0], y, 0], 167 * k, slate, "alloy", "x");
  carriage(s, edge[0], edge[1], blue);
  const at = map(g.object);
  carriage(s, at[0], y, gold);
  s.arrow([at[0], y, 0], at, gold, 0.071);
  s.ball(map(g.focus), 0.062, white, "lit");
  const visible = g.image && Math.abs(map(g.image)[0]) < 4.68 && Math.abs(g.image[1] * k) < 2.2;
  if (visible && g.image) {
    const image = map(g.image);
    s.arrow([image[0], y, 0], image, g.result.real ? mint : cyan, 0.067);
    s.ring(image, 0.101, cyan, "lit", "z");
  }
  g.rays.forEach((ray, j) => {
    const hit = map(ray.hit),
      end = map(ray.end);
    const clip = (q: Point, bound: number) => mix(hit, q, Math.min(1, (bound - hit[0]) / (q[0] - hit[0])));
    s.ray([at, hit, clip(end, -4.77)], j ? cyan : amber, j * 0.33);
    if (!g.result.real && !g.result.atFocus) {
      const t = (4.702 - hit[0]) / ray.reflected[0];
      s.dashed(hit, [4.702, hit[1] + t * ray.reflected[1], hit[2] + t * ray.reflected[2]], steel, 15);
    }
  });
  s.point(0, [at[0], 0.683, 0.42]);
  s.point(1, [edge[0], y + 1.896, 0.548]);
}
