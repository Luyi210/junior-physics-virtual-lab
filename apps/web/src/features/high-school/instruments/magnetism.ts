import { poweredSeconds, windingBands } from "../experiments/apparatusMotion";
import { formatMeasurement } from "../experiments/workbench";
import { brass, disc, graphite, ramp, steel, tau, type Point } from "./projection";
import { amber, clamp, copper, cyan, enamel, jade, red, shift, type Painter } from "./studio";
import { dialGauge, jack, live, meter, moduleBody, neutral, panel, sense } from "./electrical";

export const induction: Painter = (v, { parameters: p, simulation: { state: s }, aids }) => {
  const a = s.angleRadians,
    cos = Math.cos(a),
    sin = Math.sin(a);
  const center: Point = [-85, 13, 0],
    poleX = 205;
  const side = Math.sqrt(p.areaCm2 / 200) * 77 + 32;
  const point = (u: number, y: number): Point => shift(center, u * sin, y, u * cos);
  v.base(824, 266, -181);
  // Rotate the entire apparatus relative to the table. The field is along
  // +X here; n=(cos θ, 0, -sin θ), so n·B = B cos θ for every camera pose.
  v.box(-85, -149, 0, 491, 35, 128, graphite);
  for (const d of [1, -1]) {
    const x = center[0] + d * poleX;
    v.box(x, -64, 0, 65, 148, 108, graphite);
    v.box(x, 19, 0, 80, 186, 169, d > 0 ? enamel : copper);
    v.box(x - d * 41, 19, 0, 8, 193, 176, steel);
    v.text([x, 25, 88], d > 0 ? "S" : "N", 42, "#fff");
    v.bolts([x, 19, 88], 56, 155, 5);
  }
  if (aids && s.field > 0) {
    for (const y of [-53, 16, 83])
      for (const z of [-56, 52]) {
        v.arrow(shift(center, -154, y, z), shift(center, 151, y, z), cyan + "ae", 15);
      }
    v.text([-186, 118, 34], "B", 22, cyan);
  }
  v.cylinder(-85, 7, 310, 7, steel, true);
  for (const y of [-120, -101]) v.cylinder(-85, y, 12, 17, brass, true);
  v.cylinder(-85, -141, 21, 32, graphite, true);
  // Far half of the copper frame first, near half last.
  const count = Math.ceil(2 + Math.sqrt(p.turns) * 0.37);
  const back = cos > 0 ? -1 : 1;
  for (let i = 0; i < count; i++) {
    const r = side + i * 2.2;
    const ends = [point(r * back, -r), point(r * back, r), point(-r * back, r), point(-r * back, -r)];
    for (let j = 0; j < 4; j++) v.rod(ends[j], ends[(j + 1) % 4], 2.6, copper);
  }
  if (aids) {
    const n = shift(center, 147 * cos, 0, -147 * sin);
    v.arrow(center, n, amber, 19);
    v.text(shift(n, 0, 16, 0), "n", 21, amber);
  }
  const handle = shift(center, 92 * cos, 147, -92 * sin);
  v.rod(shift(center, 0, 147, 0), handle, 7, steel);
  v.cylinder(handle[0], 183, 38, 11, brass, true, handle[2]);
  const plus: Point = [229, -62, 56],
    minus: Point = [337, -62, 56];
  v.wire([[-68, -101, 5], [34, -81, 104], [190, -124, 113], plus], live);
  const pivot: Point = [317, -128, 58],
    contact: Point = [247, -128, 58];
  v.wire([[-68, -120, 5], [80, -159, 99], contact], neutral);
  v.wire([minus, [360, -99, 55], pivot], neutral);
  moduleBody(v, 283, 18, 199, 203, 42, 96);
  const max = (p.turns * s.area * s.field * Math.abs(p.rotationFrequency) * tau) / p.resistance;
  dialGauge(v, [283, 42, 47], 70, max ? clamp(0.5 + (0.5 * s.current) / max) : 0.5, "I / A");
  v.screen([283, -33, 48], 144, 29, formatMeasurement(s.current * 1000) + " mA", jade);
  v.box(283, -121, 0, 133, 82, 86, graphite);
  v.rod(pivot, p.closed ? contact : [258, -89, 58], 6, brass);
  for (const t of [pivot, contact, plus, minus]) jack(v, t, steel[4]);
  return { point: [handle[0], 188, handle[2]] };
};

export const transformer: Painter = (v, { parameters: p, simulation: { state: s }, aids }) => {
  v.base(819, 196, -184);
  // Closed laminated yoke. Moving polarity marks refer to terminal voltage,
  // not the phase of magnetic flux or a flow of charge between windings.
  for (const x of [116, -116]) v.box(x, 0, 0, 52, 287, 53, steel);
  for (const d of [1, -1]) {
    v.box(0, d * 139, 0, 287, 48, 56, graphite);
    for (let i = 0; i < 9; i++)
      v.line(
        [
          [-141, d * 139 - 19 + i * 5, 29],
          [141, d * 139 - 19 + i * 5, 29],
        ],
        "#97acbf6e",
        1
      );
    v.bolts([0, d * 139, 30], 237, 22, 5);
    const x = d * 116,
      turns = d < 0 ? p.primaryTurns : p.secondaryTurns;
    v.cylinder(x, 0, 196, 47, graphite, true);
    const count = windingBands(turns);
    for (let i = 0; i < count; i++) {
      const y = -88 + ((i + 0.5) * 176) / count;
      v.cylinder(x, y, Math.min(13, 166 / count), 54, copper, true);
    }
    for (const y of [-99, 99]) v.cylinder(x, y, 11, 62, graphite, true);
    v.box(x, -8, 51, 90, 29, 12, graphite);
    v.text([x, -8, 59], "N" + (d < 0 ? "₁" : "₂") + " " + turns, 16, "#f3faef", 81);
    const supply = d < 0,
      current = supply ? s.primaryVoltage : s.secondaryVoltage;
    const value = supply ? s.primaryRmsVoltage : s.secondaryRmsVoltage;
    const center = d * 305;
    moduleBody(v, center, -39, 166, 248, 38, 109);
    v.text([center, 57, 46], supply ? (p.inputMode ? "DC" : "AC " + p.frequency + " Hz") : "R " + p.loadResistance + " Ω", 17);
    v.screen([center, 8, 44], 143, 45, s.readingValid ? formatMeasurement(value) + " V" : supply ? "DC" : "—", supply ? cyan : amber);
    v.knob([center, -85, 45], 34, supply ? p.primaryRmsVoltage / 24 : p.loadResistance / 1000);
    for (const sign of [-1, 1]) {
      const pin: Point = [center - 57 * d, -87 + sign * 47, 58];
      const start: Point = [x + 51 * d, sign * 82, 0];
      v.wire([start, shift(start, d * 52, sign * 6, 78), shift(pin, -41 * d, 26, 0), pin], sign > 0 ? live : neutral);
      jack(v, pin, sign > 0 ? live : neutral);
      if (aids && s.readingValid && Math.abs(current) > 1e-10) {
        v.text(shift(start, -7 * d, -12 * sign, 54), current * sign > 0 ? "+" : "−", 26, "#fbffff");
        v.glow(
          shift(start, 0, 0, 49),
          46,
          current * sign > 0 ? red : cyan,
          (0.63 * Math.abs(current)) / Math.max(0.001, 1.42 * value)
        );
      }
    }
  }
  return { point: [116, 49, 54], second: { point: [-116, 49, 54] } };
};

export const sensor: Painter = (v, { parameters: p, simulation: { state: s }, aids }) => {
  panel(v);
  const columnY = (t: number) => -114 + t * 2.95;
  moduleBody(v, -276, 0, 185, 311, 12, 48);
  const y = columnY(s.sensorTemperature);
  v.cylinder(-292, 4, 244, 16, graphite, true, 22);
  v.cylinder(-292, (-114 + y) / 2, Math.max(1, y + 114), 10, copper, true, 36);
  v.ball([-292, -116, 34], 17, copper);
  for (let i = 0; i <= 80; i += 5) {
    v.line(
      [
        [-314, columnY(i), 19],
        [-320 - (i % 20 === 0 ? 6 : 0), columnY(i), 19],
      ],
      "#d3eaee",
      1.7
    );
    if (i % 20 === 0) v.text([-343, columnY(i), 19], String(i), 14);
  }
  if (aids) {
    const h = s.upperThreshold,
      l = s.lowerThreshold;
    const a: Point = [-273, columnY(h), 24],
      b: Point = [-273, columnY(l), 24];
    v.path([a, shift(a, 65), shift(b, 65), b], "#6af1c56d");
    for (const point of [a, b]) v.line([point, shift(point, 65)], jade, 2);
  }
  const grip: Point = [-225, columnY(p.threshold), 37];
  v.arrow(grip, shift(grip, -49), amber);
  v.wire(
    [
      [-240, -114, 25],
      [-172, -159, 68],
      [-105, -64, 77],
      [-68, -76, 16],
    ],
    sense
  );
  meter(v, -4, 77, "SENSOR", formatMeasurement(s.outputVoltage) + " V", cyan);
  moduleBody(v, -4, -70, 184, 113, 15, 50);
  v.screen([-4, -47, 23], 153, 37, s.sensorTemperature.toFixed(2) + " °C", amber);
  v.text([-4, -90, 26], s.relayOn ? "ON" : "OFF", 19, s.relayOn ? jade : "#a6becf");
  v.ball([46, -92, 26], 8, s.relayOn ? enamel : graphite);
  if (s.relayOn) v.glow([46, -92, 26], 27, jade);
  v.wire(
    [
      [64, -95, 23],
      [135, -175, 65],
      [199, -102, 45],
    ],
    live
  );
  moduleBody(v, 252, 0, 244, 282, 31, 64);
  v.front([252, 19, 44], c => {
    disc(c, 115, ramp(c.createLinearGradient(0, -110, 0, 110), graphite));
    disc(c, 106, "#061525", "#729abb", 3);
    c.save();
    if (p.controlMode === 1) c.rotate(poweredSeconds(p, s.time) * 5);
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6);
      c.fillStyle = ramp(c.createLinearGradient(-20, 0, 40, -78), s.relayOn && p.controlMode === 1 ? enamel : steel);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-55, -55, -15, -113, 25, -92);
      c.quadraticCurveTo(51, -71, 0, 0);
      c.fill();
    }
    c.restore();
    disc(c, 26, ramp(c.createLinearGradient(-30, -22, 23, 19), steel));
    for (let i = 0; i < 5; i++) disc(c, 35 + i * 15, "transparent", "#526e82cc", 1.7);
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      c.fillStyle = "#536576a6";
      c.fillRect(-1, 26, 2, 79);
    }
  });
  v.text([252, -109, 47], p.controlMode ? "CLOSED LOOP" : "CALIBRATION", 15, "#e7f7ff");
  return v.slide(grip, [-225, columnY(10), 37], [-225, columnY(70), 37], p.threshold, 60);
};
