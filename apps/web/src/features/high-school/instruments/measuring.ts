import { lengthScale } from "../experiments/lengthScale";
import { multimeterPresentation, multimeterWiring, multimeterDialDirection } from "../components/expanded/multimeterGeometry";
import { amber, cyan, enamel, engrave, jade, red, shift, type Painter, type Studio } from "./studio";
import { brass, graphite, ramp, steel, type Point } from "./projection";
import { jack, live, moduleBody, panel, resistor } from "./electrical";

export const multimeter: Painter = (v, { parameters: p, simulation: { state: s }, aids }) => {
  const display = multimeterPresentation(p, s),
    wiring = multimeterWiring(p);
  const xy = ({ x, y }: { x: number; y: number }): Point => [14 + (x - 430) * 1.72, (188 - y) * 1.08, 15];
  const dial: Point = [-251, -34, 61];
  panel(v, 829, 361);
  v.box(-251, 0, 7, 243, 352, 83, brass);
  moduleBody(v, -251, 0, 224, 333, 54, 19);
  v.screen([-251, 110, 61], 187, 61, display.valid ? display.display : s.overRange ? "OL" : "ERR", display.valid ? jade : red);
  for (let i = 0; i <= 2; i++) {
    const d = multimeterDialDirection(i);
    v.text(shift(dial, d.x * 91, -d.y * 91), ["V", "mA", "Ω"][i], 17, i === p.functionMode ? amber : "#d4eaff");
  }
  v.knob(dial, 58, 1 / 3 + p.functionMode / 6);
  v.text(shift(dial, 0, -73), display.rangeLabel, 14, cyan);
  v.text([134, 157, 10], "DC   " + p.supplyVoltage + " V", 19);
  for (const line of wiring.wires) {
    const pts = line.map(xy);
    v.line(pts, "#050e16", 10);
    v.line(pts, "#9cc5dd", 5);
  }
  for (const path of [wiring.powerSwitch, wiring.circuitSwitch]) {
    const [a, b] = path.map(xy);
    v.rod(a, b, 6, brass);
    v.ball(a, 9, steel);
    v.ball(b, 9, brass);
  }
  v.text([246, 150, 15], p.powerOn ? "ON" : "OFF", 14, p.powerOn ? jade : amber);
  v.text([344, 76, 15], "K", 17);
  for (const p0 of [
    { x: 580, y: 80 },
    { x: 620, y: 175 },
  ])
    v.ball(xy(p0), 7, steel);
  const cell = xy({ x: 500, y: 80 });
  v.box(...cell, 36, 41, 23, enamel);
  v.text(shift(cell, -23, 22, 15), "+", 19, red);
  v.text(shift(cell, 23, 22, 15), "−", 19, cyan);
  const part = xy(wiring.resistor);
  resistor(v, part[0], part[1], part[2], 111);
  v.text(shift(part, 0, 39, 17), p.resistanceOhms + " Ω", 18);
  const a: Point = [-313, -132, 64],
    b: Point = [-189, -132, 64];
  for (const [base, far, color] of [
    [a, xy(wiring.redProbe.at(-1)!), live],
    [b, xy(wiring.blackProbe.at(-1)!), "#253242"],
  ] as const) {
    const head = shift(far, -29, -16, 44);
    v.wire([base, shift(base, 13, -52, 0), [-74, -172, 87], shift(head, -82, -6), head], color, 5);
    v.rod(head, far, 3, steel);
    v.rod(shift(head, -54, -20), head, 8, color === live ? brass : graphite);
    v.line([shift(head, -54, -20), head], color, 10);
    for (const terminal of [base, far]) jack(v, terminal, color);
    if (aids) v.glow(far, 28, color === live ? live : cyan, 0.8);
  }
  v.text(shift(b, 0, -24), "COM", 13, "#d8e8f4");
  v.text([154, 33, 39], display.status, 21, display.valid ? jade : amber);
  return { point: dial };
};

function caliper(v: Studio, gap: number, object: number, zero: number, division: number | null) {
  const x0 = -322,
    k = 8.8,
    x = x0 + gap * k;
  const start = x0 - zero * k;
  v.box(0, 49, 0, 829, 85, 40, steel);
  v.box(-353, 55, 0, 61, 123, 51, graphite);
  v.box(-352, 136, 0, 29, 49, 34, steel);
  v.box(x + 22, 121, 10, 27, 64, 34, steel);
  v.front([start, 74, 21], c => {
    c.fillStyle = "#cee1ed";
    c.fillRect(-7, -15, 728, 59);
    for (let i = 0; i <= 81; i++) {
      c.fillStyle = "#14263a";
      c.fillRect(i * k, 42, 1.3, i % 10 === 0 ? -30 : i % 5 === 0 ? -24 : -15);
      if (i % 10 === 0) engrave(c, String(i), i * k, 1, 15, "#1c354b");
    }
  });
  for (const [edge, side] of [
    [x0, -1],
    [x, 1],
  ]) {
    v.box(edge + side * 19, -47, 3, 38, 128, 47, steel);
    v.box(edge + side * 7, -112, 3, 14, 51, 42, graphite);
    v.box(edge + side * 2, -108, 3, 4, 62, 46, steel);
  }
  if (object > 0) v.cylinder(x0 + (object * k) / 2, -105, object * k, 24, brass);
  v.box(x + 212, 5, 27, 468, 58, 19, graphite);
  v.cylinder(x + 370, 109, 25, 17, graphite, true, 26);
  v.cylinder(x + 370, 98, 6, 18, brass, true, 26);
  v.box(x + 365, 62, 20, 75, 62, 30, graphite);
  v.bolts([x + 365, 65, 36], 53, 30);
  v.front([x, 31, 38], c => {
    c.fillStyle = "#f1f6f8";
    c.fillRect(-7, 0, 446, 46);
    // A 50-division vernier spans exactly 49 main-scale millimetres.
    for (let i = 0; i <= 50; i++) {
      const pos = ((i * 49) / 50) * k;
      c.fillStyle = i === division ? "#bd4c11" : "#183147";
      c.fillRect(pos, i === division ? -13 : 0, i === division ? 3 : 1.3, i === division ? 39 : i % 5 === 0 ? 23 : 13);
      if (i % 10 === 0) engrave(c, String(i), pos, 34, 13, "#162b3e");
    }
  });
  v.text([x + 180, -47, 26], "0.02 mm", 17, cyan);
  return [x + 30, 0, 41] as Point;
}

function micrometer(v: Studio, gap: number, object: number, zero: number, division: number | null) {
  const fixed = -292,
    k = 8,
    tip = fixed + k * gap,
    thimble = 19 + k * gap;
  // C frame, fixed anvil, moving spindle, sleeve and ratchet.
  for (const dz of [-20, 2, 14])
    v.front([-200, 35, dz], c => {
      c.beginPath();
      c.arc(0, 0, 148, 0, Math.PI);
      c.strokeStyle = ramp(c.createLinearGradient(-164, -100, 163, 165), dz === 14 ? enamel : graphite);
      c.lineWidth = dz === 14 ? 39 : 54;
      c.stroke();
    });
  v.cylinder(-341, 35, 95, 32, graphite);
  v.cylinder(fixed - 13, 35, 26, 23, steel);
  v.cylinder((tip + 10) / 2, 35, 10 - tip, 20, steel);
  if (object > 0) v.cylinder(fixed + (object * k) / 2, 35, object * k, 43, brass);
  v.cylinder(-47, 35, 77, 51, graphite);
  v.cylinder((thimble - 11) / 2, 35, thimble + 11, 36, steel);
  v.front([19 - zero * k, 35, 37], c => {
    c.fillStyle = "#192f42";
    c.fillRect(-8, -1, Math.max(1, k * (gap + zero) + 8), 2);
    for (let i = 0; i <= Math.floor((gap + zero) * 2 + 1e-6); i++) {
      c.fillStyle = "#192f42";
      c.fillRect((i * k) / 2, 0, 1.1, i % 2 ? 14 : -17);
      if (i % 10 === 0) engrave(c, String(i / 2), (i * k) / 2, -24, 12, "#0d2336");
    }
  });
  v.cylinder(thimble + 62, 35, 124, 57, graphite);
  v.cylinder(thimble + 20, 35, 40, 54, steel);
  v.cylinder(thimble + 148, 35, 46, 27, graphite);
  for (let i = 0; i < 7; i++) v.cylinder(thimble + 131 + 5 * i, 35, 2.8, 30, steel);
  const active = division ?? 0;
  v.front([thimble, 35, 56], c => {
    for (let j = -6; j <= 6; j++) {
      const index = (active + j + 50) % 50,
        y = -Math.sin((j * Math.PI) / 25) * 54;
      c.fillStyle = j === 0 && division !== null ? "#a9460f" : "#0d1f30";
      c.fillRect(0, y, index % 5 ? 14 : 25, j === 0 ? 2.6 : 1.1);
      if (index % 5 === 0) engrave(c, String(index), 32, y, 11, "#081324", 14);
    }
  });
  v.text([-201, -113, 25], "0.01 mm", 16);
  return [thimble + 79, 35, 56] as Point;
}
export const precision: Painter = (v, { simulation: { state: s }, parameters: p, aids }) => {
  v.floor(-169);
  v.shadow([0, -169, 0], 529, 137);
  const { part, gap, zero, loose } = lengthScale(p, s);
  const point =
    p.instrument === 0
      ? caliper(v, gap, part, zero, aids && !loose ? s.vernierDivision : null)
      : micrometer(v, gap, part, zero, aids && !loose ? s.thimbleDivision : null);
  const axis = v.slide(point, [0, 0, 0], [p.instrument ? 200 : 220, 0, 0], gap, 25);
  return {
    point,
    valueAt: (dx, dy) => {
      const opening = axis.valueAt!(dx, dy);
      return opening > p.objectLengthMm + 1.5 ? 0 : opening <= p.objectLengthMm * 0.5 ? 1 : 2;
    },
  };
};
