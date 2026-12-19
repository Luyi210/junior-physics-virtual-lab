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
  red,
  slate,
  steel,
  tau,
  white,
  type Point,
  type Rig
} from "../rig";

function speaker(s: Rig, x: number, z: number, stroke: number) {
  s.base(x, z, 1.83, 1.84);
  s.casing([x, 1.8, z], [1.55, 3.25, 1.43], dark);
  for (const [y, r] of [
    [1.27, 0.61],
    [2.69, 0.376]
  ]) {
    s.cylinder([x, y, z + 0.73], r, 0.158, steel, "alloy", "z");
    s.cylinder([x, y, z + 0.827], r * 0.928, 0.112, ink, "rubber", "z");
    s.ring([x, y, z + 0.898], r * 0.728, slate, "rubber", "z", true);
    s.ball([x, y, z + 0.896 + stroke * 0.124], r * 0.424, gold, "alloy", [1, 1, 0.56]);
  }
}
function condenser(s: Rig, x: number, z: number) {
  s.cylinder([x, 0.113, z], 0.736, 0.225, slate, "alloy");
  s.cylinder([x, 0.744, z], 0.095, 1.34, brass, "alloy");
  s.cylinder([x, 1.9, z], 0.433, 1.36, blue);
  s.cylinder([x, 2.79, z], 0.519, 0.773, steel, "alloy");
  s.ball([x, 3.18, z], 0.519, steel, "alloy", [1, 0.557, 1]);
  for (let i = 0; i < 8; i++) s.ring([x, 2.48 + i * 0.094, z], 0.519, ink, "rubber", "y", true);
  s.cylinder([x, 1.79, z + 0.431], 0.13, 0.082, red, "rubber", "z");
  for (const d of [-1, 1]) {
    s.cylinder([x + 0.49 * d, 1.581, z], 0.132, 0.214, brass, "alloy", "x");
    s.rod([x + 0.55 * d, 1.58, z], [x + 0.55 * d, 1.113, z], 0.052);
    s.rod([x + 0.55 * d, 1.113, z], [x, 1.113, z], 0.052);
  }
}

// Both displays use the same sampled trace. The screen shows signal versus time,
// not a transverse displacement of the air.
export function scope(
  s: Rig,
  p: { audio: boolean; wave: string; baseline?: string; level: number; live?: boolean; active: boolean; phase?: number }
) {
  s.width = 10.32;
  s.centreY = 1.995;
  s.yaw = 11;
  s.pitch = 12;
  if (p.live) condenser(s, -3.52, 0);
  else speaker(s, -3.52, 0, p.active ? p.level * Math.sin((p.phase ?? 0) * tau) * 0.004 : 0);
  s.wire(
    [
      [-3.48, 0.21, 0.13],
      [-3.06, 0.08, 1.31],
      [-1.92, 0.064, 1.565],
      [0.137, 0.081, 1.029],
      [0.14, 0.786, 0.65]
    ],
    ink,
    0.057
  );
  s.base(1.09, 0, 6.39, 1.96);
  s.casing([1.09, 2.05, 0], [6.642, 3.768, 1.568], slate);
  s.casing([1.09, 2.363, 0.814], [6.25, 2.75, 0.157], ink, "rubber");
  for (let i = -5; i <= 5; i++) s.box([1.09 + i * 0.586, 2.358, 0.899], [0.011, 2.377, 0.007], slate, "lit");
  for (let i = -4; i <= 4; i++) s.box([1.09, 2.358 + i * 0.296, 0.899], [5.86, 0.011, 0.007], i ? slate : steel, "lit");
  function trace(polyline: string, color: string, back = false) {
    const h = p.live ? 90 : 120;
    const points: Point[] = polyline.split(" ").map((pair) => {
      const [x, y] = pair.split(",").map(Number);
      return [-1.84 + (x / (p.live ? 760 : 780)) * 5.86, 2.358 + ((h - y) * 1.22) / h, back ? 0.91 : 0.946];
    });
    for (let j = 1; j < points.length; j++) s.rod(points[j - 1], points[j], back ? 0.018 : 0.027, color, "lit");
  }
  if (p.baseline) trace(p.baseline, gold, true);
  trace(p.wave, cyan);
  for (let j = 0; j < 12; j++)
    s.box([-0.02 + j * 0.18, 0.597, 0.809], [0.102, 0.271, 0.069], j < p.level * 0.12 ? (j > 9 ? red : mint) : ink, "lit");
  for (const [i, x] of [-1.185, 3.32].entries()) {
    s.cylinder([x, 0.597, 0.871], 0.283, 0.229, i ? mint : gold, "alloy", "z");
    s.box([x, 0.705, 0.987], [0.04, 0.15, 0.021], dark);
    s.point(i, [x, 0.597, 1]);
  }
  s.ball([-0.523, 0.61, 0.826], 0.068, p.audio ? gold : ink, "lit");
  if (p.live) s.point(0, [-3.52, 1.79, 0.444]);
  else s.point(2, [-3.52, 2.69, 0.954]);
}

export function bellJar(s: Rig, p: { air: number; distance: number; strength: number; pumping: boolean }) {
  const x = -1.95,
    y = 1.758;
  s.yaw = 13;
  s.pitch = 14;
  s.centreY = 2.03;
  s.height = 5.76;
  s.cylinder([x, 0.225, 0], 1.96, 0.445, blue);
  s.cylinder([x, 0.462, 0], 1.89, 0.085, dark, "rubber");
  s.cylinder([x, 1.966, 0], 1.635, 2.936, "#bafaff", "glass");
  s.ball([x, 3.419, 0], 1.635, "#bafaff", "glass", [1, 0.579, 1]);
  s.ring([x, 3.427, 0], 1.637, steel);
  s.cylinder([x, 4.442, 0], 0.276, 0.195, brass, "alloy");
  s.wire(
    [
      [x, 0.246, 0],
      [-0.061, 0.254, 0.016],
      [0.56, 0.295, 0.475],
      [1.124, 0.531, 1.071]
    ],
    ink,
    0.089
  );
  s.casing([1.164, 0.624, 1.24], [1.35, 1.247, 1.183], slate);
  s.cylinder([1.164, 0.73, 1.88], 0.414, 0.179, white, "enamel", "z");
  const angle = (p.air / 100 - 0.5) * 3.7;
  s.rod([1.164, 0.73, 1.983], [1.164 + 0.33 * Math.sin(angle), 0.73 + 0.33 * Math.cos(angle), 1.983], 0.027, red);
  s.ball([1.164, 1.278, 1.26], 0.084, p.pumping ? mint : red, "lit");
  // Only the hammer vibrates when the jar is evacuated.
  s.cylinder([x, y, 0], 1.015, 0.713, red, "alloy", "z");
  s.cylinder([x, y, 0.361], 0.893, 0.043, white, "enamel", "z");
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    s.rod(
      [x + 0.695 * Math.cos(a), y + 0.695 * Math.sin(a), 0.393],
      [x + 0.826 * Math.cos(a), y + 0.826 * Math.sin(a), 0.393],
      0.033,
      dark
    );
  }
  s.rod([x, y, 0.399], [x + 0.574, y + 0.336, 0.399], 0.038, dark);
  s.rod([x, y, 0.403], [x - 0.362, y + 0.26, 0.403], 0.053, dark);
  for (const d of [-1, 1]) {
    s.rod([x + 0.57 * d, 0.517, 0], [x + 0.37 * d, 1.041, 0], 0.113);
    s.rod([x + 0.58 * d, 2.495, 0], [x + 0.766 * d, 2.902, 0], 0.058);
    s.ball([x + 0.766 * d, 2.943, 0], 0.46, brass, "alloy", [1, 0.62, 0.93]);
  }
  const hammer: Point = [x + 0.345 * Math.sin(12 * s.time), 2.946, 0];
  s.rod([x, 2.589, 0], hammer, 0.037);
  s.ball(hammer, 0.157, steel, "alloy");
  for (let i = 0; i < Math.ceil(p.air * 0.48); i++) {
    const a = i * 2.397;
    s.ball(
      [x + 1.31 * Math.cos(a) + 0.05 * Math.sin(7 * s.time - i), 0.749 + 2.572 * ((i * 0.331) % 1), 1.33 * Math.sin(a)],
      0.036,
      cyan,
      "lit"
    );
  }
  const rx = 1.383 + 0.223 * p.distance;
  s.base(rx, -0.695, 1.079, 1.02);
  s.rod([rx, 0.157, -0.695], [rx, 1.907, -0.695], 0.068);
  s.casing([rx, 2.096, -0.695], [0.799, 1.578, 0.69], dark);
  s.cylinder([rx - 0.413, 2.127, -0.696], 0.322, 0.23, brass, "alloy", "x");
  for (let i = 0; i < 7; i++)
    s.box(
      [rx, 1.589 + 0.172 * i, -0.33],
      [0.454, 0.11, 0.028],
      p.strength > 0 && i < Math.log1p(p.strength) ? mint : slate,
      "lit"
    );
  if (p.air > 0)
    for (let i = 0; i < 4; i++) {
      const t = (i * 0.25 + s.time * 0.43) % 1;
      s.ring([-0.26 + t * (rx - 0.81), 2.096, -0.695], 0.132 + (0.31 + 0.38 * t) * Math.sqrt(p.air * 0.01), cyan, "lit", "x");
    }
  s.point(0, [x, 4.446, 0]);
  s.point(1, [rx, 2.062, -0.303]);
  s.point(2, [1.161, 0.74, 1.916]);
}

export function echo(s: Rig, p: { distance: number; time: number; running: boolean }) {
  s.centreY = 1.566;
  s.pitch = 21;
  s.yaw = -15;
  s.width = 10.68;
  const x = -3.03,
    target = -0.942 + Math.sqrt(p.distance / 90) * 5.149;
  s.base(0, 0, 9.55, 2.83);
  s.ticks(-4.41, 0.174, 1.423, 8.834, 50);
  s.rod([-4.28, 0.288, 0], [4.39, 0.288, 0], 0.112);
  s.casing([-3.71, 1.532, 0], [1.219, 2.726, 1.866], blue);
  s.casing([-3.71, 1.72, 0.951], [0.96, 1.114, 0.095], ink);
  for (let i = 0; i < 5; i++)
    s.box([-4.018 + i * 0.153, 1.729, 1.009], [0.088, 0.18 + 0.114 * i, 0.037], p.running ? mint : slate, "lit");
  s.cylinder([-3.71, 0.772, 1.019], 0.211, 0.182, gold, "alloy", "z");
  s.cylinder([x, 1.886, 0], 0.51, 0.32, brass, "alloy", "x");
  s.cylinder([x + 0.17, 1.886, 0], 0.428, 0.057, dark, "rubber", "x");
  s.casing([target + 0.09, 1.902, 0], [0.18, 3.23, 2.65], steel, "alloy");
  s.casing([target + 0.082, 0.447, 0], [0.886, 0.445, 1.91], gold);
  const at = (d: number): Point => [x + 0.2 + d * (target - x - 0.2), 1.886, 0];
  s.dashed(at(0), at(1), steel, 14);
  s.arrow([x + 0.43, 2.843, 0], [target - 0.176, 2.843, 0], amber);
  s.arrow([target - 0.176, 0.933, 0], [x + 0.43, 0.933, 0], cyan);
  if (p.running) {
    const progress = (s.time / (2.46 + p.time * 0.016)) % 1;
    const step = progress < 0.5 ? progress * 2 : 2 - 2 * progress;
    for (let i = 0; i < 3; i++) {
      const d = step - (progress < 0.5 ? 1 : -1) * i * 0.038;
      if (d >= 0 && d <= 1) s.ring(at(d), 0.351 + 0.292 * d, progress < 0.5 ? amber : cyan, "lit", "x", true);
    }
  }
  s.point(0, [target, 3.05, 1.126]);
  s.point(1, [-3.73, 2.566, 0.944]);
  s.point(2, [-3.71, 0.772, 1.12]);
}

function listener(s: Rig, x: number, shield: boolean) {
  s.casing([x, 0.592, 0], [1.14, 1.138, 0.898], blue);
  s.ball([x, 1.751, 0], 0.638, "#f3c692");
  s.ball([x + 0.12, 1.998, 0], 0.665, dark, "enamel", [0.938, 0.74, 1.05]);
  s.ball([x - 0.562, 1.639, 0], 0.147, "#efb885");
  s.ball([x - 0.506, 1.817, 0.335], 0.06, ink);
  if (shield) {
    s.ring([x, 1.826, 0], 0.791, gold, "rubber", "x", true);
    for (const d of [-1, 1]) s.cylinder([x, 1.758, d * 0.702], 0.357, 0.23, gold, "rubber", "z");
  }
}

function traffic(s: Rig, x: number, muted: boolean) {
  s.casing([x, 0.874, 0], [2.31, 0.745, 1.38], red);
  s.casing([x - 0.223, 1.398, 0], [1.318, 0.69, 1.293], slate);
  for (const sign of [-1, 1]) {
    s.box([x - 0.225, 1.41, sign * 0.647], [1.01, 0.401, 0.036], cyan);
    for (const dx of [-0.677, 0.677]) {
      s.cylinder([x + dx, 0.517, sign * 0.657], 0.344, 0.286, ink, "rubber", "z");
      s.cylinder([x + dx, 0.517, sign * 0.812], 0.188, 0.051, steel, "alloy", "z");
    }
    s.casing([x + 1.143, 0.908, sign * 0.429], [0.106, 0.221, 0.321], amber, "lit");
  }
  s.cylinder([x - 1.153, 0.676, 0], muted ? 0.202 : 0.071, 0.38, muted ? mint : steel, "alloy", "x");
}
type Noise = {
  screen: boolean;
  headset: boolean;
  quiet: boolean;
  source: number;
  sourceLoss: number;
  pathLoss: number;
  campus?: string;
  decisions?: readonly string[];
};
export function noise(s: Rig, p: Noise) {
  s.pitch = 20;
  s.width = 10.793;
  s.yaw = 15;
  s.centreY = 1.46;
  s.base(0, 0, 9.6, 3.97);
  const x = -3.043;
  if (!p.campus || p.campus === "road") traffic(s, x, p.quiet);
  else {
    s.casing([x, 0.986, 0], [2.47, 0.218, 1.32], brass);
    for (const dx of [-1, 1])
      for (const dz of [-0.5, 0.5]) {
        s.rod([x + dx, 0.17, dz], [x + dx, 0.95, dz], 0.071);
        if (p.decisions?.includes("equipment")) s.cylinder([x + dx, 0.259, dz], 0.158, 0.18, mint);
      }
    if (p.campus === "canteen")
      for (let i = -1; i <= 1; i++) {
        s.cylinder([x + i * 0.726, 1.14, 0], 0.352, 0.091, white);
        s.cylinder([x + i * 0.726, 1.286, 0], 0.241, 0.234, blue);
      }
    else if (p.campus === "library") {
      for (let j = 0; j < 8; j++)
        s.casing([x - 0.823 + j * 0.226, 1.58, 0], [0.209, 0.921, 0.682], [blue, red, white, mint][j % 4]);
    } else {
      s.casing([x, 1.798, -0.37], [1.6, 1.251, 0.083], ink);
      s.box([x, 1.79, -0.312], [1.42, 1, 0.029], p.quiet ? mint : blue);
      s.casing([x, 1.135, 0.19], [1.616, 0.079, 0.853], steel);
    }
  }
  listener(s, 3.17, p.headset);
  for (const sign of [-1, 1]) {
    s.cylinder([0, 0.221, sign * 1.39], 0.276, 0.107, slate);
    if (p.screen) s.rod([0, 0.236, sign * 1.39], [0, 3.271, sign * 1.39], 0.077);
  }
  if (p.screen)
    for (let i = 0; i < 7; i++)
      s.casing([0, 0.485 + i * 0.421, 0], [0.166, 0.396, 2.798], i >= 4 ? "#c7f4ff" : mint, i >= 4 ? "glass" : "enamel");
  else s.dashed([0, 0.19, -1.39], [0, 0.19, 1.39], amber, 9);
  if (p.decisions?.includes("green-belt"))
    for (let i = -1; i <= 1; i++) {
      s.cylinder([-0.77, 0.739, i * 0.838], 0.116, 1.139, brass);
      s.ball([-0.77, 1.252, i * 0.838], 0.482, mint, "enamel", [0.91, 1.26, 0.91]);
    }
  if (p.decisions?.includes("absorber"))
    for (let i = 0; i < 6; i++) s.casing([1.61 + i * 0.497, 3.524, -0.02], [0.436, 0.181, 2.51], steel);
  if (p.decisions?.includes("quiet-rule")) s.ring([x, 2.659, 0], 0.418, mint, "lit", "z", true);
  for (let i = 0; i < 7; i++) {
    const t = (s.time * 0.36 + i / 7) % 1,
      cx = -1.813 + t * 4.187;
    // Ear defenders affect reception only. They do not attenuate waves in the room.
    const level = clamp((p.source - p.sourceLoss - (cx > 0 ? p.pathLoss : 0)) / 110);
    s.ring([cx, 1.67, 0], 0.132 + level * (0.634 + 0.259 * t), level > 0.62 ? amber : cyan, "lit", "x", true);
  }
  if (!p.campus) {
    s.point(0, [x - 1.063, 0.689, 0.603]);
    s.point(1, [0, p.screen ? 2.846 : 0.448, 0.862]);
    s.point(2, [3.174, 1.824, 0.721]);
    s.point(3, [x, 1.753, 0]);
  } else {
    s.point(0, [x, 2.465, 0.332]);
    s.point(1, [x, 0.297, 0.798]);
    s.point(2, [-0.791, 1.143, 0.86]);
    s.point(3, [0, p.screen ? 2.72 : 0.324, 1.207]);
    s.point(4, [2.59, 3.483, 0]);
    s.point(5, [3.26, 1.742, 0.652]);
  }
}

export function hall(s: Rig, p: { audience: number; volume: number; lining: string; pulse: boolean; rt: number }) {
  s.yaw = -22;
  s.pitch = 24;
  s.centreY = 1.85;
  s.width = 11.2;
  s.height = 6.635;
  const height = 2.778 + (1.794 * (p.volume - 500)) / 2300;
  s.base(0, 0, 9.19, 4.361);
  s.casing([0, height / 2, -2.136], [9.181, height, 0.165], slate);
  s.casing([4.503, height / 2, 0], [0.171, height, 4.352], slate);
  for (let i = 0; i < 16; i++) {
    const x = -4.13 + i * 0.546;
    if (p.lining === "curtain") s.cylinder([x, height / 2, -2], 0.294, height, red, "rubber");
    else if (p.lining === "panel" || p.lining === "hybrid")
      s.casing(
        [x, height / 2, -1.995],
        [0.508, height - 0.58, p.lining === "panel" ? 0.201 : 0.12 + (i % 3) * 0.229],
        i % 2 ? mint : blue
      );
    else s.box([x, height / 2, -2.044], [0.028, height - 0.581, 0.041], steel);
  }
  s.casing([-3.376, 0.381, 0], [2.24, 0.465, 4.043], brass);
  s.cylinder([-3.083, 1.338, 0.387], 0.038, 1.496, steel, "alloy");
  s.rod([-3.083, 2.082, 0.387], [-2.678, 2.206, 0.387], 0.147, dark);
  for (let i = 0; i < 9; i++) {
    const x = -1.65 + i * 0.695,
      y = 0.191 + i * 0.065;
    s.casing([x, y, 0], [0.69, 0.106 + i * 0.13, 3.88], slate);
    for (let j = 0; j < 5; j++) {
      const z = -1.384 + j * 0.698,
        top = y + 0.054 + i * 0.065;
      s.casing([x, top + 0.193, z], [0.536, 0.21, 0.585], red);
      s.casing([x + 0.236, top + 0.391, z], [0.12, 0.639, 0.585], red);
      if (i * 5 + j < p.audience / 10) {
        s.cylinder([x - 0.029, top + 0.498, z], 0.166, 0.39, blue);
        s.ball([x - 0.029, top + 0.866, z], 0.181, white);
      }
    }
  }
  if (p.pulse) {
    const source: Point = [-2.667, 2.197, 0.382];
    const destination: Point = [3.37, 2.004, 0.382];
    s.ray([source, destination], amber, 0, 0.027);
    const dt = height - 2.197,
      t = dt / (dt + height - 2.004);
    s.ray([source, [-2.667 + 6.037 * t, height, 0.382], destination], cyan, 0.19, 0.013 + 0.017 * clamp(p.rt / 2));
    s.ray([source, [0.351, 2.101, -1.936], destination], mint, 0.37, 0.021);
  }
  s.point(0, [4.374, height - 0.14, -1.623]);
  s.point(1, [0.658, 1.17, 1.069]);
  s.point(2, [0, height * 0.838, -1.849]);
  s.point(3, [-2.707, 2.24, 0.417]);
}
