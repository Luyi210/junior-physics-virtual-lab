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

function terminal(s: Rig, p: Point, positive: boolean, chosen = false) {
  const [x, y, z] = p;
  s.cylinder([x, y - 0.15, z], 0.139, 0.28, positive ? red : ink, "rubber");
  s.cylinder([x, y, z], 0.135, 0.057, brass, "alloy");
  s.cylinder([x, y + 0.03, z], 0.058, 0.012, ink);
  if (chosen) s.ring([x, y + 0.06, z], 0.255, gold, "lit", "y", true);
}

function lead(s: Rig, path: Point[], color: string, active: boolean) {
  s.wire(path, color, 0.049);
  if (active) {
    const travel = (s.time * 0.43) % 1;
    const n = path.length - 1,
      i = Math.min(Math.floor(n * travel), n - 1);
    s.ball(mix(path[i], path[i + 1], n * travel - i), 0.079, amber, "lit");
  }
}
function switchArm(s: Rig, x: number, z: number, closed: boolean, w = 1.8) {
  s.casing([x, 0.28, z], [w + 0.42, 0.25, 0.75], dark);
  const a: Point = [x - w / 2, 0.68, z],
    b: Point = [x + w / 2, 0.68, z];
  const tip: Point = closed ? b : [a[0] + w * 0.77, a[1] + w * 0.638, z];
  s.rod(a, tip, 0.073, brass);
  s.cylinder(a, 0.139, 0.321, steel, "alloy", "z");
  s.cylinder(tip, 0.122, 0.355, red, "rubber", "z");
  terminal(s, a, true);
  terminal(s, b, false);
  return { a, b, tip };
}
function battery(s: Rig, x: number, z: number, w = 1.76, tripped = false) {
  s.casing([x, 0.51, z], [w + 0.5, 0.68, 1.26], dark);
  s.casing([x, 0.872, z], [w + 0.53, 0.11, 1.23], steel, "alloy");
  const a: Point = [x + w / 2, 1.2, z],
    b: Point = [x - w / 2, 1.2, z];
  terminal(s, a, true);
  terminal(s, b, false);
  s.box([x - 0.48, 1, z], [0.28, 0.041, 0.047], ink);
  s.box([x + 0.48, 1, z], [0.28, 0.041, 0.047], red);
  s.box([x + 0.48, 1, z], [0.047, 0.041, 0.28], red);
  s.casing([x, 0.542, z + 0.633], [0.93, 0.261, 0.063], ink);
  if (tripped) {
    for (const sign of [-1, 1])
      s.rod([x - 0.14 * sign, 0.464, z + 0.68], [x + 0.14 * sign, 0.613, z + 0.68], 0.028, red, "lit");
  } else for (let j = -2; j <= 2; j++) s.box([x + j * 0.153, 0.549, z + 0.676], [0.106, 0.149, 0.025], mint, "lit");
  return { a, b };
}

function lamp(s: Rig, x: number, z: number, power: number, loose = false) {
  const lift = loose ? 0.5 : 0;
  s.cylinder([x, 0.54, z], 0.456, 0.3, white);
  s.cylinder([x, 0.748, z], 0.36, 0.2, slate, "alloy");
  for (let j = 0; j < 5; j++)
    s.cylinder([x, 0.812 + lift + j * 0.062, z], j % 2 ? 0.292 : 0.31, 0.066, j % 2 ? steel : brass, "alloy");
  s.ball([x, 1.543 + lift, z], 0.567, power > 0 ? gold : "#b5e8ff", "glass", [1, 1.165, 1]);
  for (const sign of [-1, 1]) s.rod([x + 0.08 * sign, 1.08 + lift, z], [x + 0.26 * sign, 1.652 + lift, z], 0.022);
  for (let i = 0; i < 8; i++) {
    const t = x - 0.26 + 0.065 * i;
    s.rod(
      [t, 1.65 + lift + (i % 2) * 0.067, z],
      [t + 0.065, 1.65 + lift + ((i + 1) % 2) * 0.067, z],
      0.021,
      power > 0 ? white : dark,
      power > 0 ? "lit" : "alloy"
    );
  }
  if (power > 0) {
    const energy = Math.sqrt(clamp(power / 4));
    s.ball([x, 1.665, z], 0.17 + energy * 0.335, power < 1 ? "#f59836" : amber, "veil");
    s.ball([x, 1.665, z], 0.084 + 0.18 * energy, power < 1 ? gold : white, "lit");
    s.ball([x, 1.665, z], 0.6 + 0.29 * energy, gold, "veil");
  }
}

type Terminal =
  | "battery-plus"
  | "battery-minus"
  | "switch-in"
  | "switch-out"
  | "lamp1-in"
  | "lamp1-out"
  | "lamp2-in"
  | "lamp2-out";
type Wiring = {
  keys: Terminal[];
  selected?: Terminal;
  closed: boolean;
  tripped: boolean;
  shorted: boolean;
  links: { terminals: [Terminal, Terminal]; active: boolean }[];
  wired: boolean;
  lamps: [boolean, boolean];
  powers: [number, number];
};
export function wiring(s: Rig, p: Wiring) {
  s.width = 10.42;
  s.height = 6.4;
  s.pitch = 37;
  s.yaw = -8;
  s.centreY = 0.92;
  s.base(0, 0, 9.19, 5.95);
  const source = battery(s, -2.02, -1.68, 2, p.tripped);
  const knife = switchArm(s, 2.02, -1.68, p.closed, 2);
  const posts: Record<Terminal, Point> = {
    "battery-plus": source.a,
    "battery-minus": source.b,
    "switch-in": knife.a,
    "switch-out": knife.b,
    "lamp1-in": [-3.02, 0.69, 1.19],
    "lamp1-out": [-1.02, 0.69, 1.19],
    "lamp2-in": [1.02, 0.69, 1.19],
    "lamp2-out": [3.02, 0.69, 1.19]
  };
  for (const [i, x] of [-2.02, 2.02].entries()) {
    s.casing([x, 0.288, 1.19], [2.59, 0.24, 1.41], blue);
    lamp(s, x, 1.19, p.powers[i], !p.lamps[i]);
  }
  p.keys.forEach((key, i) => {
    const at = posts[key];
    if (key.startsWith("lamp")) terminal(s, at, key.endsWith("in"));
    if (key === p.selected) s.ring([at[0], at[1] + 0.053, at[2]], 0.244, gold, "lit", "y", true);
    if (!p.wired) s.point(i, at);
  });
  for (const {
    terminals: [from, to],
    active
  } of p.links) {
    const a = posts[from],
      b = posts[to];
    const path: Point[] = [a];
    if (from === "switch-out" && to === "lamp1-in") path.push([3.22, 0.65, -0.48], [-3.02, 0.68, -0.48]);
    else if (from === "lamp2-out" && to === "battery-minus")
      path.push([3.02, 0.56, 2.52], [-4.02, 0.5, 2.52], [-4.02, 0.78, -1.68]);
    else if (from === "lamp1-out" && to === "battery-minus")
      path.push([-1.02, 0.53, 2.078], [-3.78, 0.53, 2.078], [-3.78, 0.75, -1.27]);
    else if (from === "switch-out") path.push([3.79, 0.54, -1.14], [3.79, 0.54, 0.16], [1.02, 0.54, 0.16]);
    else {
      const mid = mix(a, b, 0.5);
      mid[1] += 0.18;
      path.push(mid);
    }
    path.push(b);
    lead(s, path, to === "battery-minus" ? ink : from === "lamp1-out" ? gold : red, active);
  }
  if (p.shorted) lead(s, [knife.b, [3.02, 0.93, -2.68], [-3.02, 1.17, -2.68], source.b], gold, false);
  if (p.wired) {
    s.point(0, knife.tip);
    s.point(1, [-2.02, 1.15, 1.58]);
    s.point(2, [2.02, 1.15, 1.58]);
    s.point(3, [-2.02, 0.928, -1.02]);
  }
}

/** The pointer is scaled to the selected range and saturates at the end stop. */
function meter(s: Rig, x: number, z: number, level: number, connected: boolean, amps: boolean) {
  s.casing([x, 1, z], [2.18, 1.66, 0.89], connected ? blue : slate);
  s.casing([x, 1.167, z + 0.444], [1.96, 1.119, 0.04], white);
  const at = (v: number, r: number): Point => [x + r * Math.sin(v), 0.771 + r * Math.cos(v), z + 0.481];
  for (let j = -10; j <= 10; j++)
    s.rod(
      at(j * 0.09, j % 5 === 0 ? 0.702 : 0.79),
      at(j * 0.09, 0.864),
      j % 5 === 0 ? 0.022 : 0.011,
      j === 10 ? red : dark,
      "rubber"
    );
  s.rod(at(0, 0), at(clamp(level) * 1.8 - 0.9, 0.857), 0.023, red, "lit");
  s.cylinder(at(0, 0), 0.104, 0.111, ink, "alloy", "z");
  // A and V glyphs on the enclosure.
  const mark: Point = [x, 0.425, z + 0.47];
  for (const d of [-1, 1])
    s.rod(
      [x, 0.425 + (amps ? 0.132 : -0.132), mark[2]],
      [x + d * 0.113, 0.425 + (amps ? -0.132 : 0.132), mark[2]],
      0.023,
      white,
      "lit"
    );
  if (amps) s.rod([x - 0.065, 0.405, mark[2]], [x + 0.065, 0.405, mark[2]], 0.021, white, "lit");
  s.ball([x + 0.795, 0.447, z + 0.46], 0.062, !connected ? ink : level > 1 ? red : mint, "lit");
  const a: Point = [x - 0.782, 0.464, z + 0.733],
    b: Point = [x + 0.782, 0.464, z + 0.733];
  for (const q of [a, b]) {
    s.cylinder([q[0], 0.257, q[2]], 0.2, 0.17, dark);
    terminal(s, q, q === a);
  }
  return { a, b };
}

type Meters = {
  connected: readonly string[];
  current: number;
  voltage: number;
  closed: boolean;
  range: number;
  load: "fixed" | "lamp" | "motor" | "resistor";
  watts?: number;
  time?: number;
  duration?: number;
  mode?: "voltage" | "resistance";
};
export function meters(s: Rig, p: Meters) {
  s.pitch = 26;
  s.yaw = -12;
  s.centreY = 1.09;
  s.width = 10.64;
  s.height = 5.99;
  s.base(0, 0, 9.38, 5.53);
  const am = p.connected.includes("ammeter"),
    vm = p.connected.includes("voltmeter");
  const energy = p.connected.includes("energy"),
    ohm = p.load === "fixed",
    installed = !ohm || p.connected.includes("resistor");
  const source = battery(s, -3.15, -1.49, 1.63);
  const amps = meter(s, -0.46, -1.68, p.current / p.range, am, true);
  const volts = meter(s, 2.67, -1.68, p.voltage / 15, vm, false);
  const knife = switchArm(s, -2.98, 1.46, p.closed, 1.62);
  const left: Point = [1.58, 0.69, 1.12],
    right: Point = [3.73, 0.69, 1.12];
  s.casing([2.655, 0.283, 1.12], [2.78, 0.233, 1.4], installed ? blue : slate);
  terminal(s, left, true);
  terminal(s, right, false);
  if (p.load === "lamp") lamp(s, 2.655, 1.12, p.watts ?? 0);
  else if (p.load === "motor") {
    s.cylinder([2.67, 1.02, 0.98], 0.535, 0.886, steel, "alloy", "z");
    s.cylinder([2.67, 1.02, 1.562], 0.173, 0.39, brass, "alloy", "z");
    for (let j = 0; j < 4; j++) {
      const a = tau * (j / 4 + s.time * 0.53);
      s.rod([2.67, 1.02, 1.79], [2.67 + 0.596 * Math.sin(a), 1.02 + 0.596 * Math.cos(a), 1.79], 0.125, mint);
    }
  } else if (installed) {
    s.rod(left, right, 0.046);
    s.cylinder([2.655, 0.69, 1.12], 0.271, 1.19, ohm ? "#ead2a6" : p.closed ? "#ffa368" : "#9dafb5", "enamel", "x");
    for (let i = -3; i < 4; i++)
      s.ring(
        [2.656 + i * 0.149, 0.69, 1.12],
        0.277,
        ohm ? dark : p.closed ? red : ink,
        p.closed && !ohm ? "lit" : "rubber",
        "x",
        true
      );
  } else s.dashed(left, right, steel, 7);
  if (am) {
    lead(s, [source.a, [-1.85, 0.57, -0.83], amps.a], red, p.closed);
    if (installed) lead(s, [amps.b, [0.918, 0.44, -0.1], left], red, p.closed);
  }
  if (vm) {
    // An ideal voltmeter is connected in parallel. No travelling current dots on its leads.
    lead(s, [left, volts.a], red, false);
    lead(s, [right, volts.b], ink, false);
  }
  if (installed) lead(s, [right, [4.21, 0.55, 1.946], [4.21, 0.497, 2.37], [-1.79, 0.457, 2.37], knife.b], ink, p.closed);
  lead(s, [knife.a, [-4.27, 0.485, 1.17], [-4.27, 0.613, -1.26], source.b], ink, p.closed);
  const supply: Point = [-3.15, 0.911, -0.87];
  if (!ohm) {
    s.casing([-0.466, 0.66, 1.024], [1.91, 0.98, 1.04], energy ? dark : slate);
    s.casing([-0.466, 0.697, 1.554], [1.62, 0.593, 0.049], ink);
    for (let j = 0; j < 10; j++)
      s.box(
        [-1.14 + j * 0.15, 0.7, 1.591],
        [0.085, 0.371, 0.028],
        energy && j * (p.duration ?? 1) < 10 * (p.time ?? 0) ? mint : slate,
        "lit"
      );
    s.ball([-0.466, 1.15, 1.024], 0.075, energy ? mint : red, "lit");
  }
  s.point(0, amps.a);
  s.point(1, [2.67, 1.783, -1.27]);
  s.point(2, ohm ? [2.655, 0.746, 1.12] : [-0.5, 0.71, 1.593]);
  s.point(3, knife.tip);
  s.point(4, ohm && p.mode === "resistance" ? [2.655, 0.746, 1.12] : supply);
  if (ohm) {
    if (installed && p.mode === "resistance") delete s.anchors[2];
    if (!installed && p.mode === "resistance") delete s.anchors[4];
    s.point(5, [-0.46, 0.54, -1.18]);
  }
  if (!ohm && vm) s.point(6, [2.65, 0.752, 1.556]);
}

export function solenoid(
  s: Rig,
  p: {
    turns: number;
    assembled: boolean;
    core: boolean;
    powered: boolean;
    tested: boolean;
    count: number;
    north: number;
  }
) {
  s.width = 10.45;
  s.height = 6.1;
  s.pitch = 21;
  s.centreY = 1.53;
  s.yaw = -14;
  s.base(0, 0, 8.98, 4.42);
  const x = -0.62,
    y = p.assembled ? 2.01 : 1.34,
    z = -0.29;
  for (const d of [-1, 1]) {
    s.casing([x + 1.28 * d, 0.672, z], [0.425, 1.03, 0.91], blue);
    s.rod([x + 1.28 * d, 0.828, z], [x + 1.28 * d, 1.35, z], 0.144);
  }
  if (p.core) s.cylinder([x, y, z], 0.51, 4.49, steel, "alloy", "x");
  s.cylinder([x, y, z], 0.599, 3.42, "#95e2ff", "glass", "x");
  // Draw representative turns, reducing all three winding counts by the same factor.
  const turns = p.turns / 10;
  const coil: Point[] = [];
  for (let i = 0; i <= turns * 14; i++) {
    const a = (i / 14) * tau;
    coil.push([x - 1.6 + (3.2 * i) / (turns * 14), y + 0.665 * Math.cos(a), z + 0.665 * Math.sin(a)]);
  }
  for (let j = 1; j < coil.length; j++) s.rod(coil[j - 1], coil[j], 0.071, "#ef8840", "alloy");
  const knife = switchArm(s, -3.248, 1.182, p.powered, 1.39);
  const source = battery(s, -3.19, -1.35, 1.47);
  if (p.assembled) {
    const left = coil[0],
      right = coil[coil.length - 1];
    const first = p.north === 1 ? left : right,
      last = p.north === 1 ? right : left;
    lead(s, [source.a, [-2.32, 0.67, -1.89], [first[0], y + 0.71, -1.73], first], red, p.powered);
    lead(s, [last, [last[0], 0.46, 0.846], knife.b], ink, p.powered);
    lead(s, [knife.a, [-4.2, 0.52, 1.03], source.b], ink, p.powered);
  }
  if (p.powered) {
    for (const d of [-1, 1]) s.cylinder([x + 2.27 * d, y, z], 0.51, 0.082, d === p.north ? red : blue, "enamel", "x");
    for (const dz of [-1, 1]) {
      // Outside the solenoid, field lines run from N to S.
      const line: Point[] = [];
      for (let j = 0; j <= 30; j++) {
        const a = (j * Math.PI) / 30;
        line.push([
          x + p.north * (2.31 * Math.cos(a) + 0.52 * Math.sin(2 * a)),
          y + 1.45 * Math.sin(a),
          z + dz * 1.08 * Math.sin(a)
        ]);
      }
      s.ray(line, cyan, 0.27, 0.014);
      s.arrow(line[14], line[16], cyan, 0.087);
    }
  }
  const cx = 3.064;
  s.cylinder([cx, 1.066, z], 0.089, 1.79, steel, "alloy");
  s.cylinder([cx, y, z], 0.961, 0.183, brass, "alloy");
  s.cylinder([cx, y + 0.103, z], 0.864, 0.043, white);
  s.ring([cx, y + 0.176, z], 0.894, steel);
  for (let j = 0; j < 16; j++)
    s.rod(
      [cx + 0.714 * Math.cos((tau * j) / 16), y + 0.137, z + 0.714 * Math.sin((tau * j) / 16)],
      [cx + 0.829 * Math.cos((tau * j) / 16), y + 0.137, z + 0.829 * Math.sin((tau * j) / 16)],
      0.019,
      dark
    );
  for (const sign of [-1, 1])
    s.arrow(
      [cx, y + 0.15, z],
      p.powered ? [cx + 0.775 * p.north * sign, y + 0.15, z] : [cx, y + 0.15, z + 0.775 * sign],
      p.powered ? (sign > 0 ? red : blue) : slate,
      0.135
    );
  s.base(0.56, 1.32, 4.36, 1.21, ink);
  for (let j = 0; j < 12; j++) {
    const lifted = p.tested && j < p.count;
    const pos: Point = lifted ? [x - 1.62 + 0.298 * j, y - 0.638, z + 0.261] : [-1.43 + j * 0.36, 0.224, 1.003];
    const end: Point = lifted ? [pos[0], pos[1] - 0.763, pos[2]] : [pos[0], pos[1], pos[2] + 0.724];
    s.rod(pos, end, 0.035, steel);
    s.cylinder(pos, 0.089, 0.052, steel, "alloy", lifted ? "y" : "z");
  }
  s.point(0, knife.tip);
  s.point(1, [x, y + 0.642, z]);
  s.point(2, [cx, y + 0.232, z]);
  s.point(3, [x + 2.24, y, z]);
  s.point(4, [-3.04, 0.803, -1.3]);
}
