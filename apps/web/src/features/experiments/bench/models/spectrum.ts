import type { TriangularPrismRayPath } from "@physics-lab/physics";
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
  tau,
  white,
  type Point,
  type Rig
} from "../rig";
import { carriage, lampHead, plate, rail } from "./rayBench";
import type { eclipseGeometry } from "../../optics/eclipseGeometry";

export function spectrum(
  s: Rig,
  p: { paths: TriangularPrismRayPath[]; colors: string[]; beam: string; slit: number; on: boolean }
) {
  s.centreY = 2.26;
  s.height = 5.349;
  s.width = 10.69;
  s.pitch = 13;
  s.yaw = -21;
  rail(s, 9.542);
  const scale = 0.0114,
    axis = 2.8;
  const world = ({ x, y }: { x: number; y: number }): Point => [(x - 425) * scale, axis + (225 - y) * scale, 0];
  const from = world({ x: 128, y: 225 }),
    ray = p.paths[0],
    entry = world(ray.entry);
  const screen = world(ray.landing)[0];
  const [a, b, c] = ray.vertices.map(world);
  s.wedge(a, b, c, 1.348, "#b4ecff");
  for (const d of [-1, 1]) {
    const border = [a, b, c, a].map(([x, y]): Point => [x, y, 0.674 * d]);
    s.wire(border, cyan, 0.017, "lit");
  }
  for (const [x, y] of [a, b, c]) s.rod([x, y, -0.674], [x, y, 0.674], 0.015, cyan, "lit");
  const center = mix(b, c, 0.5);
  carriage(s, center[0], center[1] - 0.071);
  s.cylinder([center[0], center[1] - 0.071, 0], 0.156, 0.143, brass, "alloy");
  const source = lampHead(s, from, entry, p.on ? p.beam : dark);
  carriage(s, (source[0] + from[0]) / 2, axis - 0.14, slate);
  carriage(s, screen, 0.984);
  plate(s, screen + 0.022, 2.445, 3.304, 1.983);
  const slitX = from[0] + 0.884;
  carriage(s, slitX, axis - 0.71, slate);
  for (const d of [-1, 1]) {
    s.casing([slitX, axis + d * (0.39 + p.slit * 0.0124), 0], [0.109, 0.78, 1.012], dark);
  }
  s.rod([slitX, axis - 0.615, 0.484], [slitX, axis + 0.673, 0.484], 0.055);
  if (p.on) {
    s.ray([from, entry], p.beam, 0, 0.011 + p.slit * 0.006);
    const spots = p.paths.map((r) => world(r.landing));
    const cy = (spots[0][1] + spots[spots.length - 1][1]) / 2;
    const closeup = 2.753;
    // A magnified strip on the edge of the screen keeps the narrow dispersion
    // legible without distorting the coordinates or angles of the optical rays.
    s.casing([screen - 0.062, closeup, 1.097], [0.253, 2.48, 0.258], ink);
    if (cy < closeup - 0.14) s.dashed([screen - 0.079, cy, 0.038], [screen - 0.079, closeup - 0.61, 1.097], slate, 5);
    p.paths.forEach((r, i) => {
      const end = spots[i],
        color = p.colors[i];
      s.ray([entry, world(r.exit), end], color, 0.31, 0.012);
      s.box([screen - 0.018, end[1], 0], [0.024, 0.022, 0.74], color, "lit");
      const dy = (end[1] - cy) * 7;
      const band = p.paths.length === 7 ? Math.max(0.057, (Math.abs(spots[0][1] - spots[6][1]) * 7) / 6) : 0.054;
      s.casing([screen - 0.193, closeup + dy, 1.136], [0.264, band + p.slit * 0.012, 0.257], color, "lit");
    });
  }
  s.point(0, source);
  s.point(1, a);
  s.point(2, [screen, 0.703, 0.543]);
  s.point(3, [slitX, axis - 0.541, 0.431]);
}

export function pinhole(
  s: Rig,
  p: { distance: number; aperture: number; screen: number; imageTop: number; imageBottom: number }
) {
  s.pitch = 11;
  s.yaw = -24;
  s.centreY = 2.325;
  s.height = 5.518;
  s.width = 10.596;
  rail(s, 9.423);
  const y = 2.625,
    k = 0.011,
    x = -0.284 - p.distance * k,
    sx = -0.284 + p.screen * k;
  const at: Point = [-0.284, y, 0],
    flame: Point = [x, y + 110 * k, 0],
    bottom: Point = [x, y - 60 * k, 0];
  const h = 153 * k,
    r = 0.031 + p.aperture * 0.0065;
  carriage(s, x, bottom[1], brass);
  s.cylinder([x, bottom[1] - 0.05, 0], 0.341, 0.093, brass);
  s.cylinder([x, y + 0.03, 0], 0.161, 1.38, red);
  s.rod([x, y + 0.685, 0], [x, y + 0.814, 0], 0.023, ink);
  s.ball([x, y + 0.956, 0], 0.139, gold, "lit", [1, 1.78, 1]);
  s.ball([x, y + 0.912, 0.069], 0.086, white, "lit", [1, 1.41, 1]);
  carriage(s, at[0], 0.76);
  for (const d of [-1, 1]) {
    s.box([at[0], y + d * (1.932 + r) * 0.5, 0], [0.112, 1.932 - r, 2.68], slate, "liquid");
    s.box([at[0], y, d * (1.34 + r) * 0.5], [0.112, r * 2, 1.34 - r], slate, "liquid");
    s.rod([at[0], y - 1.932, d * 1.34], [at[0], y + 1.932, d * 1.34], 0.048, steel);
  }
  s.ring(at, r, brass, "alloy", "x", true);
  s.ring(at, 0.158, cyan, "lit", "x");
  carriage(s, sx, y - h);
  plate(s, sx + 0.023, y, 2 * h, 2.215);
  // Stop the coloured image at the physical edges of the screen.
  const top = y + k * (225 - p.imageTop),
    low = y + k * (225 - p.imageBottom);
  const edge = Math.max(top, y - h),
    end = Math.min(low, y + h);
  const glow = p.aperture * 0.006;
  s.ray([flame, at, [sx, top, 0]], amber, 0);
  s.ray([bottom, at, [sx, low, 0]], cyan, 0.46);
  if (end > edge) {
    const span = end - edge;
    s.box([sx - 0.039, (end + edge) / 2, 0], [0.038, span, 0.225 + glow], p.aperture > 4 ? red : "#bf523c", "lit");
    if (top >= y - h) s.ball([sx - 0.062, top + 0.101, 0], 0.125, gold, "lit", [0.32, 1.593, 1]);
    if (glow > 0.028)
      for (const d of [-1, 1]) s.box([sx - 0.047, (end + edge) / 2, 0.175 * d], [0.022, span, 0.085 + glow], red, "veil");
  }
  s.point(0, bottom);
  s.point(1, [sx, y + h - 0.22, 0.858]);
  s.point(2, [at[0], y - 1.103, 0.603]);
}

export function mixer(s: Rig, channels: [number, number, number], mixedColor: string) {
  s.yaw = -29;
  s.pitch = 17;
  s.width = 10.47;
  s.height = 6.051;
  s.centreY = 2.35;
  rail(s, 8.414);
  carriage(s, 3.227, 0.621);
  plate(s, 3.246, 2.449, 3.772, 3.777);
  s.casing([-3.39, 2.141, 0], [0.249, 3.621, 0.477], slate);
  const aim: Point = [3.21, 2.444, 0];
  const tints = ["#ff3030", "#38ff5a", "#325bff"];
  channels.forEach((value, i) => {
    const from: Point = [-2.31, 2.444 + (1 - i) * 1.289, 0];
    const back = lampHead(s, from, aim, value ? tints[i] : ink);
    s.cylinder([back[0], back[1], 0.317], 0.173, 0.203, tints[i], "enamel", "z");
    if (value > 0) {
      s.ray([from, aim], tints[i], i * 0.227, 0.011 + value * 0.00056);
      for (let j = 0; j < 9; j++) {
        const a = (tau * j) / 9;
        s.rod(from, [3.21, 2.444 + 0.681 * Math.sin(a), 0.681 * Math.cos(a)], 0.007 + 0.00043 * value, tints[i], "veil");
      }
    }
    s.point(i, back);
  });
  s.cylinder([3.187, 2.444, 0], 0.765, 0.039, mixedColor, "lit", "x");
  // A front-facing sample lets a class see the actual RGB mix even in side view.
  s.casing([3.153, 1.607, 1.969], [1.017, 1.195, 0.166], ink);
  s.cylinder([3.153, 1.607, 2.068], 0.401, 0.047, mixedColor, "lit", "z");
  s.point(3, [3.319, 4.13, 0.594]);
}

function earth(s: Rig, c: Point, r: number, lunar: boolean) {
  s.ball(c, r, lunar ? steel : blue);
  const patches = lunar
    ? [
        [0, 0.4, 0.32],
        [-0.5, -0.23, 0.235],
        [0.54, 0.05, 0.226],
        [2, 0.38, 0.31],
        [3, -0.16, 0.29],
        [4, -0.5, 0.17]
      ]
    : [
        [-0.68, 0.67, 0.446],
        [-0.38, 0.545, 0.407],
        [-0.1, 0.563, 0.457],
        [0.245, 0.64, 0.451],
        [0.67, 0.569, 0.441],
        [0.597, 0.362, 0.35],
        [-0.32, 0.136, 0.425],
        [-0.523, 0.061, 0.383],
        [-0.293, -0.162, 0.411],
        [-0.146, -0.34, 0.332],
        [0.106, 0.311, 0.312],
        [0.406, 0.119, 0.212],
        [1.08, -0.45, 0.335],
        [2.615, 0.457, 0.396],
        [2.812, 0.512, 0.379],
        [3.17, 0.704, 0.368],
        [3, 0.22, 0.221],
        [3.17, -0.004, 0.261],
        [3.323, -0.147, 0.394],
        [3.233, -0.374, 0.351],
        [3.14, -0.57, 0.219]
      ];
  for (const [a, v, size] of patches) {
    const h = Math.sqrt(1 - v * v),
      t = a + s.time * 0.045;
    const d = r * (1 - size * 0.88);
    const pt: Point = [c[0] + Math.sin(t) * d * h, c[1] + v * d, c[2] + Math.cos(t) * d * h];
    s.ball(pt, r * size, lunar ? "#869097" : v > 0.44 ? "#5bb491" : "#87c692");
  }
  if (!lunar) for (const d of [-1, 1]) s.ball([c[0], c[1] + d * r * 0.945, c[2]], r * 0.314, white, "enamel", [1, 0.23, 1]);
}
export function eclipse(s: Rig, g: ReturnType<typeof eclipseGeometry>) {
  s.space = true;
  for (let i = 0; i < 88; i++)
    s.ball(
      [((i * 31.15) % 14) - 7, 0.18 + ((i * 4.43) % 6.015), -2.089 - (i % 3)],
      i % 7 ? 0.009 : 0.019,
      i % 4 ? steel : white,
      "lit"
    );
  s.yaw = -12;
  s.pitch = 8;
  s.centreY = 3.164;
  s.width = 11.465;
  s.height = 6.26;
  const at = (x: number, offset: number): Point => [(x - 470) * 0.0112, 3.087 - offset * 0.0112, 0];
  const sun = at(g.sunX, 0),
    blocker = at(g.blockerX, g.offset),
    target = at(g.targetX, 0);
  s.ball(sun, 0.907, "#ffce65", "lit");
  s.ball(sun, 1.021, gold, "veil");
  for (let j = 0; j < 27; j++) {
    const a = (tau * j) / 27,
      r = 1.153 + 0.071 * Math.sin(s.time * 2 + j);
    s.rod(
      [sun[0] + Math.cos(a) * 0.929, sun[1] + Math.sin(a) * 0.929, 0],
      [sun[0] + Math.cos(a) * r, sun[1] + Math.sin(a) * r, 0],
      0.016,
      amber,
      "lit"
    );
  }
  if (g.mode === "transit") s.ball(blocker, g.blockerRadius * 0.0112, brass);
  else earth(s, blocker, g.blockerRadius * 0.0112, g.mode === "solar");
  earth(s, target, g.targetRadius * 0.0112, g.mode === "lunar");
  s.dashed(sun, target, steel, 25);
  for (const d of [-1, 1]) {
    const edge = at(g.blockerX, g.offset + g.blockerRadius * d);
    for (const same of [-1, 1]) {
      const from = at(g.sunX, g.sunRadius * d * same);
      const b = at(g.targetX, g.target.axis + (same === 1 ? g.target.inner : g.target.outer) * d);
      const dy = b[1] - edge[1];
      const end = dy === 0 ? b : mix(edge, b, clamp((clamp(b[1], 0.157, 5.896) - edge[1]) / dy));
      s.ray([from, edge], same === 1 ? amber : white, 0.158 + 0.134 * d, 0.014);
      s.rod(edge, end, 0.016, same === 1 ? amber : white, "lit");
    }
  }
  // Distances and radii are illustrative. Both screens use one projected geometry.
  if (g.phase !== "none" && g.mode !== "transit") {
    const r = g.targetRadius * 0.0112;
    const dy = clamp(-g.target.axis * 0.0112, -r * 0.85, r * 0.85);
    const u = g.mode === "lunar" ? 0.864 : 0.171;
    s.ball([target[0], target[1] + dy, Math.sqrt(r * r - dy * dy)], r * u, ink, "veil", [1, 1, 0.28]);
  }
  s.point(0, [blocker[0], blocker[1] + 0.843, 0]);
  s.point(1, [target[0], target[1] - 0.81, 0]);
}

export function spectralDetector(
  s: Rig,
  p: {
    app: "remote" | "thermal" | "night" | "banknote" | "surface" | "protection";
    distance: number;
    filter: string;
    active: boolean;
    power: number;
    response: number;
    sample: string;
    palette: string[];
    warm: boolean;
    observable: boolean;
  }
) {
  s.pitch = 17;
  s.yaw = -22;
  s.centreY = 2.139;
  s.width = 10.42;
  rail(s, 9.32);
  const passive = p.app === "thermal" || p.app === "night",
    remote = p.app === "remote",
    uv = !passive && !remote;
  const color = uv ? "#b993ff" : "#ff7562";
  const y = 2.279,
    x = p.app === "night" || remote ? 1.54 + p.distance * 0.271 : 3.217;
  const start: Point = [-2.848, y, 0],
    end: Point = [x - 0.144, y, 0];
  carriage(s, x, 1.142);
  carriage(s, -3.351, 1.494, slate);
  if (passive) {
    s.casing([-3.428, 1.833, 0], [1.246, 1.379, 1.15], dark);
    s.ball([-3.446, 3.039, 0], 0.517, steel);
    for (const d of [-1, 1]) s.cylinder([-3.428, 1.61, d * 0.712], 0.194, 1.112, blue);
  } else if (remote) {
    s.casing([-3.623, y, 0], [1.736, 0.946, 0.578], dark);
    for (let j = 0; j < 4; j++)
      for (const d of [-1, 1])
        s.cylinder([-4.177 + j * 0.323, y + d * 0.19, 0.318], 0.085, 0.057, j === 0 ? gold : steel, "enamel", "z");
    s.ball([-2.783, y, 0], 0.15, p.active ? color : ink, "lit");
  } else lampHead(s, start, end, p.active ? color : dark);
  const hasFilter = p.filter !== "none";
  if (hasFilter) {
    carriage(s, -0.467, 0.968);
    const glass = p.filter === "glass" || p.filter === "sunglasses";
    s.casing(
      [-0.467, y, 0],
      [0.158, 2.793, 2.026],
      p.filter === "wood" ? brass : glass ? cyan : p.filter === "paper" ? white : slate,
      glass ? "glass" : "enamel"
    );
  }
  s.casing([x, y, 0], [0.235, 2.782, 2.49], slate);
  if (p.app === "banknote") {
    s.box([x - 0.122, y, 0], [0.068, 1.57, 2.21], p.sample === "fabric" ? white : p.sample === "mineral" ? slate : "#819c63");
    if (p.active && p.observable)
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        s.ring([x - 0.17, y + 0.26 * Math.sin(a), 0.28 * Math.cos(a)], 0.331, mint, "lit", "x");
      }
  } else if (passive) {
    s.casing([x - 0.138, y, 0], [0.031, 2.503, 2.268], p.active ? p.palette[p.warm ? 2 : 0] : ink, "lit");
    if (p.active && p.observable) {
      const tint = p.palette[p.warm ? 0 : 2];
      s.ball([x - 0.157, y + 0.595, 0], 0.358, tint, "lit", [0.22, 1, 1]);
      s.casing([x - 0.166, y - 0.361, 0], [0.091, 1.106, 1.272], tint, "lit");
    }
  } else {
    s.cylinder([x - 0.14, y, 0], 0.784, 0.083, ink, "rubber", "x");
    s.ring([x - 0.19, y, 0], 0.751, brass, "alloy", "x", true);
    if (p.active) s.cylinder([x - 0.208, y, 0], 0.211, 0.072, p.observable ? mint : gold, "lit", "x");
  }
  for (let j = 0; j < 10; j++)
    s.box([x, y - 0.83 + 0.188 * j, 1.265], [0.209, 0.127, 0.055], p.active && p.response > 10 * j ? mint : ink, "lit");
  if (p.active) {
    const factor = clamp((passive ? p.response : p.power) / 100);
    const mid: Point = [-0.467, y, 0];
    const route = hasFilter ? mid : end;
    s.ray([start, route], color, 0, 0.014 + factor * 0.034);
    if (hasFilter && p.response > 0) s.ray([mid, end], color, 0.5, 0.012 + p.response * 0.00032);
  }
  s.point(0, [-3.53, y, 0.334]);
  s.point(1, [x, 1.046, 0.661]);
  if (p.app === "remote" || p.app === "night" || p.app === "thermal")
    s.point(2, passive ? [x, 3.35, 0.788] : [-0.467, 1.717, 0.257]);
}
