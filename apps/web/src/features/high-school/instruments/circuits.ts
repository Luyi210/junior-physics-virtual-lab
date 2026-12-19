import {
  CAPACITOR_BOARD as board,
  CAPACITOR_WIRES,
  capacitorCurrentArrow,
  capacitorPlateSigns,
  capacitorSwitchEnd,
  type CapacitorPoint,
} from "../components/capacitorGeometry";
import { formatMeasurement } from "../experiments/workbench";
import { brass, graphite, steel, type Point } from "./projection";
import { amber, copper, cyan, dark, enamel, jade, porcelain, red, shift, tickStrip, type Painter } from "./studio";
import { jack, live, meter, moduleBody, neutral, panel, pulse, resistor, sense } from "./electrical";

export const loadCircuit: Painter = (v, { experimentId: id, parameters: p, simulation: { state: s }, aids, phase }) => {
  const variable = id === "emf-internal-resistance",
    start = -287;
  const slider = start + 574 * (variable ? (p.loadResistance - 0.1) / 49.9 : p.length / 2);
  const positive: Point = [-334, 36, 19],
    negative: Point = [-234, 36, 19];
  const vp: Point = [-52, 36, 19],
    vn: Point = [52, 36, 19],
    ap: Point = [334, 36, 19],
    an: Point = [234, 36, 19];
  const left: Point = [start, -98, 30],
    right: Point = [variable ? 287 : slider, variable ? -98 : -91, 30];
  const grip: Point = [slider, -54, 46];
  panel(v);
  meter(v, 284, 76, "A", formatMeasurement(s.current) + " A", cyan);
  meter(v, 0, 76, "V", formatMeasurement(variable ? s.terminalVoltage : s.voltage) + " V", jade);
  meter(v, -284, 76, variable ? "E  ·  r = " + p.internalResistance + " Ω" : "DC", (variable ? s.emf : s.voltage) + " V", amber);
  v.box(0, -80, 2, 650, 112, 62, graphite);
  v.box(0, -80, 32, 643, 101, 4, dark);
  v.front([-287, -108, 36], c => tickStrip(c, 574, 100));
  if (variable) {
    v.cylinder(0, -82, 571, 18, porcelain, false, 36);
    for (let i = 0; i < 90; i++) {
      const x = -280 + i * 6.3;
      v.cylinder(x, -82, 4.8, 19, x < slider ? copper : graphite, false, 36);
    }
    v.cylinder(0, -43, 574, 5, steel, false, 37);
    v.rod([287, -43, 37], right, 6);
    v.rod([start, -82, 37], left, 6);
    v.rod([slider, -43, 37], [slider, -82, 37], 6, brass);
    v.box(slider, -43, 39, 34, 26, 49, brass);
    v.box(slider, -28, 39, 38, 11, 42, graphite);
    v.text([0, -143, 39], "R = " + p.loadResistance + " Ω", 18, amber);
  } else {
    v.rod([start, -72, 36], [287, -72, 36], 1.7 + 5 * p.diameterMm, steel);
    v.rod([start, -72, 36], [slider, -72, 36], 1.8 + 5 * p.diameterMm, brass);
    for (const x of [start, slider]) {
      v.box(x, -82, 36, 15, 44, 23, brass);
      v.box(x, -56, 36, 21, 21, 30, graphite);
    }
    if (aids) {
      v.line(
        [
          [start, -45, 38],
          [start, -27, 38],
          [slider, -27, 38],
          [slider, -45, 38],
        ],
        cyan,
        2
      );
      v.text([0, -142, 41], "L = " + p.length + " m", 18, cyan);
    }
  }
  // Voltage taps: across the source in the E,r bench and the selected wire
  // segment in the resistivity bench. Series current passes through A only.
  v.wire([positive, [-385, 22, 52], [-384, -135, 45], left], live, 5);
  v.wire([right, [375, -146, 75], [384, 9, 60], ap], live, 5);
  // Straight section between the bends keeps the moving marker on the lead.
  const u: Point = [190, 5, 19],
    w: Point = [-190, 5, 19];
  v.wire([an, [230, 5, 19], u, w, [-226, 5, 19], negative], neutral, 5);
  if (variable) {
    v.wire([vp, [-104, -18, 45], [-292, -15, 44], positive], sense, 3.2);
    v.wire([vn, [53, 18, 61], [-183, 3, 57], negative], sense, 3.2);
  } else {
    v.wire([vp, [-58, -33, 74], [-211, -34, 72], left], sense, 3.2);
    v.wire([vn, [103, -4, 87], [slider, -23, 95], right], sense, 3.2);
  }
  for (const tip of [positive, vp, ap, left, right]) jack(v, tip, live);
  for (const tip of [negative, vn, an]) jack(v, tip, neutral);
  if (variable && aids && s.current > 0) {
    pulse(v, u, w, phase);
    v.arrow([-357, -13, 63], [-357, -84, 63], amber);
    v.arrow([358, -78, 68], [358, -10, 68], amber);
  }
  return v.slide(grip, [start, -54, 46], [287, -54, 46], variable ? p.loadResistance : p.length, variable ? 49.9 : 2);
};

export const capacitor: Painter = (v, { simulation, parameters: p, capacitorMode, aids }) => {
  const s = simulation.state;
  const mode = capacitorMode ?? simulation.capacitor?.mode ?? "open";
  const at = ({ x, y }: CapacitorPoint, z = 12): Point => [(x - 353) * 1.18, (190 - y) * 1.13, z];
  const blade = at(capacitorSwitchEnd(mode), 28);
  panel(v, 838);
  for (const wire of CAPACITOR_WIRES) {
    const path = wire.points.map(q => at(q));
    v.line(path, "#050f18", 10);
    v.line(path, wire.branch === "voltmeter" ? sense : wire.branch === "charge" ? live : neutral, 6);
    v.line(path, "#e9fdff72", 1.5);
  }
  // Distinct charge and discharge contacts share the resistor and ammeter.
  for (const key of ["charge", "discharge"] as const) {
    const terminal = at(board.contacts[key], 23);
    v.text(shift(terminal, 0, key === "charge" ? 22 : -24), key === "charge" ? "充电" : "放电", 17, "#f3f6ff");
    jack(v, terminal, key === "charge" ? live : neutral);
  }
  v.text(shift(at(board.contacts.open), -29), "断开", 17);
  v.rod(at(board.common, 22), blade, 6, brass);
  v.ball(blade, 11, brass);
  jack(v, at(board.common, 24), amber);
  const x = (90 - 353) * 1.18;
  v.cylinder(x, -1, 89, 35, graphite, true, 10);
  v.cylinder(x, -1, 55, 36, enamel, true, 10);
  v.cylinder(x, 45, 10, 34, brass, true, 10);
  v.cylinder(x, 55, 11, 17, steel, true, 10);
  v.cylinder(x, -45, 7, 34, steel, true, 10);
  v.text([x, 1, 48], p.emf + " V", 17, "#f2f8ff", 60);
  v.text([x - 49, 51, 12], "+", 24, red);
  v.text([x - 49, -45, 12], "−", 24, cyan);
  const res = at({ x: 350, y: 135 });
  resistor(v, res[0], res[1], 12, 62);
  v.text(shift(res, 0, 35), p.resistanceKOhm + " kΩ", 16);
  const a = at({ x: 440, y: 135 }),
    u = at({ x: 650, y: 207 });
  for (const [point, name] of [
    [a, "A"],
    [u, "V"],
  ] as const) {
    v.front(point, c => {
      c.beginPath();
      c.arc(0, 0, 30, 0, Math.PI * 2);
      c.fillStyle = "#102739";
      c.fill();
      c.strokeStyle = "#b8d6e3";
      c.lineWidth = 4;
      c.stroke();
    });
    v.text(point, name, 27, jade);
  }
  const pos = at(board.plateP, 15),
    neg = at(board.plateN, 15);
  v.box(pos[0], (pos[1] + neg[1]) / 2, 14, 105, 32, 72, ["#9ac7d663", "#e3fbff69", "#a0d2fa6d", "#8ecbeb42", "#aedbf647"]);
  v.box(...neg, 117, 8, 82, enamel);
  v.box(...pos, 117, 8, 82, copper);
  v.text(shift(pos, -77, 0, 35), "P", 21, red);
  v.text(shift(neg, -77, 0, 35), "N", 21, cyan);
  v.text(shift(neg, 0, -60, 22), p.capacitanceMicrofarads + " μF", 16);
  if (aids) {
    const signs = capacitorPlateSigns(s.charge);
    if (signs.p && signs.n) {
      const count = Math.max(1, Math.round((6 * s.voltage) / p.emf));
      for (let i = 0; i < count; i++) {
        const dx = (i - (count - 1) / 2) * 17;
        v.text(shift(pos, dx, 12, 45), signs.p, 17, red);
        v.text(shift(neg, dx, -18, 45), signs.n, 17, cyan);
      }
    }
    const arrow = capacitorCurrentArrow(s.current);
    if (arrow) v.arrow(at(arrow.start, 32), at(arrow.end, 32), amber, 15);
  }
  moduleBody(v, 12, -49, 236, 96, 5, 39);
  v.screen([12, -30, 12], 214, 32, formatMeasurement(s.voltage) + " V", jade);
  v.screen([12, -68, 12], 214, 32, formatMeasurement(s.current * 1000) + " mA", amber);
  return v.slide(blade, at(board.contacts.charge), at(board.contacts.discharge), mode === "charge" ? 0 : mode === "open" ? 1 : 2, 2);
};
