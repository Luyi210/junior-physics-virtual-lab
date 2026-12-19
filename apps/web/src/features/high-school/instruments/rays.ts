import { incidentLight } from "../experiments/photoelectricLight";
import { formatMeasurement } from "../experiments/workbench";
import { brass, disc, graphite, ramp, steel, type Point } from "./projection";
import { amber, arc, copper, cyan, deg, dot, enamel, engrave, jade, lerp, shift, type Painter, type Studio } from "./studio";
import { jack, live, moduleBody, neutral, pulse } from "./electrical";

function half(v: Studio, origin: Point, n: number, top: boolean) {
  v.front(origin, c => {
    c.save();
    c.scale(1, top ? -1 : 1);
    c.beginPath();
    c.arc(0, 0, 202, 0, Math.PI);
    c.closePath();
    c.globalAlpha = 0.24 + (n - 1) * 0.6;
    c.fillStyle = ramp(c.createLinearGradient(-50, 2, 70, 217), ["#59c6e0", "#175997", "#4da8c5"]);
    c.fill();
    c.restore();
  });
}
export const refraction: Painter = (v, { parameters: p, simulation: { state: s }, aids, phase }) => {
  const origin: Point = [0, -2, 28],
    r = 185;
  v.base(642, 137, -232);
  v.cylinder(0, -197, 66, 52, graphite, true, -19);
  v.cylinder(0, -219, 9, 67, steel, true, -19);
  v.front([0, -2, -17], c => disc(c, 215, "#243e56", "#54738d", 2));
  for (const z of [0, 9, 16, 23])
    v.front([0, -2, z], c => {
      disc(c, 214, ramp(c.createLinearGradient(-210, -210, 210, 210), steel), "#345472");
      disc(c, 204, "#0a223b", "#122b3f", 3);
    });
  half(v, origin, p.incidentIndex, true);
  half(v, origin, p.transmittedIndex, false);
  v.front(origin, c => {
    for (let i = 0; i < 360; i += 2) {
      c.save();
      c.rotate(i * deg);
      c.fillStyle = i % 10 === 0 ? "#ebfaff" : "#97cbe5";
      c.fillRect(-0.8, -202, i % 10 === 0 ? 2 : 1, i % 10 === 0 ? 14 : 6);
      if (i % 30 === 0) {
        const a = i % 180;
        c.translate(0, -176);
        if (i > 90 && i < 270) c.rotate(Math.PI);
        engrave(c, String(Math.min(a, 180 - a)), 0, 0, 14, "#e3f2ff");
      }
      c.restore();
    }
  });
  v.line([shift(origin, -205), shift(origin, 205)], "#cbf1ffbf", 2);
  v.text([264, 94, 30], "n₁ " + p.incidentIndex, 20, cyan);
  v.text([264, -98, 30], "n₂ " + p.transmittedIndex, 20, cyan);
  const i = p.incidentAngleDegrees * deg;
  const at = (d: number): Point => shift(origin, -d * s.incidentDirectionX, -d * s.incidentDirectionY);
  const from = at(r);
  const reflected = shift(origin, r * s.reflectedDirectionX, r * s.reflectedDirectionY);
  const through = shift(origin, r * s.transmittedDirectionX, r * s.transmittedDirectionY);
  if (aids) {
    v.line([shift(origin, 0, 199), shift(origin, 0, -199)], "#e8fbffb0", 1.7, 7);
    v.line(arc(origin, 76, Math.PI / 2, Math.PI / 2 + i), amber, 2.4);
    if (s.transmissionValid) v.line(arc(origin, 72, -Math.PI / 2, -Math.PI / 2 + s.refractedAngleDegrees * deg), cyan, 2.4);
  }
  function ray(a: Point, b: Point, color: string, weight: number) {
    v.beam([a, b], color, weight);
    if (aids) pulse(v, a, b, phase, color);
  }
  // Index-matched media have no reflected beam. At the critical angle the
  // transmitted direction is tangent. Beyond it no refracted ray is drawn.
  ray(from, origin, "#ffd994", 3.2);
  if (p.incidentIndex !== p.transmittedIndex) ray(origin, reflected, "#ffbc62", s.totalInternalReflection ? 3.2 : 1.8);
  if (s.transmissionValid) ray(origin, through, cyan, 2.8);
  v.glow(origin, 33, "#fff6d8", 0.95);
  v.rod(at(190), at(224), 19, graphite);
  for (const d of [193, 204, 215, 229, 241]) v.rod(at(d), at(d + 2), 21, d === 229 ? brass : steel);
  v.rod(at(221), at(242), 17, enamel);
  v.glow(from, 21, amber);
  return v.turn(at(228), origin, -90);
};

export const phototube: Painter = (v, { parameters: p, simulation: { state: s }, aids, phase }) => {
  const { code: band, color } = incidentLight(p.frequencyTHz);
  const y = 28,
    cathode = -189,
    anode = 191;
  v.base(823, 198, -170);
  for (const x of [305, -305]) {
    v.shadow([x, -159, 0], 100, 80);
    v.cylinder(x, -145, 31, 59, graphite, true);
    v.cylinder(x, -121, 20, 43, steel, true);
    v.cylinder(x, -72, 91, 16, steel, true);
    v.cylinder(x, -47, 35, 23, graphite, true);
    v.cylinder(x, -51, 6, 24, brass, true);
  }
  const socket = (x: number, d: number): Point => [x + d * 56, y, 0];
  v.wire([socket(305, 1), [407, -21, 0], [384, -141, 27], [185, -120, 40]], live);
  v.wire([socket(-305, -1), [-400, 6, 35], [-402, -139, 46], [-184, -123, 40]], neutral);
  for (const side of [1, -1]) {
    v.cylinder(side * 305, y, 109, 55, graphite);
    for (const i of [272, 286, 329, 349]) v.cylinder(i * side, y, 6, 59, i === 286 ? brass : steel);
    v.cylinder(225 * side, y, 92, 7, steel);
    v.cylinder(side * 256, y, 12, 75, steel);
    v.cylinder(side * 244, y, 8, 78, brass);
  }
  // Only two separate electrodes are wired out. The transparent vacuum gap is
  // crossed by emitted electrons, never by a wire or a current-direction dot.
  v.cylinder(0, y, 483, 81, ["#d0fbff91", "#679bd444", "#0827523b", "#57c3ea24", "#00315754", "#56c1e673", "#dbfbff4a"]);
  v.cylinder(cathode - 5, y, 14, 60, steel);
  v.cylinder(cathode, y, 5, 58, copper);
  v.cylinder(anode, y, 10, 54, brass);
  v.text([cathode - 34, y + 109, 1], "K", 23, "#dceeff");
  v.text([anode + 34, y + 109, 1], "A", 23, "#dceeff");
  const source: Point = [-39, 182, 12];
  v.rod(source, shift(source, -44, -45), 20, graphite);
  for (let i = 0; i < 4; i++)
    v.rod(shift(source, -i * 12, -i * 12), shift(source, -i * 12 - 4, -i * 12 - 4), 22, i === 3 ? brass : steel);
  v.text([78, 165, 12], band + " " + p.frequencyTHz + " THz", 19, "#cbeaff");
  if (p.opticalPowerMilliwatts > 0) {
    v.ctx.save();
    v.ctx.globalAlpha = 0.48 + (0.52 * p.opticalPowerMilliwatts) / 5;
    for (let i = -1; i <= 1; i++) {
      const a = shift(source, -44 + i * 7, -43),
        b: Point = [cathode, y - 16 * i, 4];
      v.beam([a, b], color, 2.6);
      if (phase !== null) dot(v, lerp(a, b, phase), 4, "#fff5e4");
    }
    v.glow([cathode, y, 4], 65, color, 0.8);
    v.ctx.restore();
  }
  if (s.emitting) {
    // Illustrative traces. The IV model alone determines current. When the
    // collecting voltage stops emission from reaching A, every trace turns back.
    const count = Math.ceil(4 + p.opticalPowerMilliwatts * 2);
    const reach = s.current > 0 ? Math.max(1, Math.round(count * s.collectionFraction)) : 0;
    for (let i = 0; i < count; i++) {
      const offset = (i / (count - 1) - 0.5) * 84,
        collected = i < reach;
      if (!collected && p.collectorVoltage >= 0) continue;
      const distance = collected ? 1 : Math.min(0.95, s.stoppingVoltage / -p.collectorVoltage) * (0.35 + (0.62 * (i + 1)) / count);
      const trace = (u: number): Point => {
        const progress = collected ? u : 4 * u * (1 - u);
        return [cathode + 5 + (anode - cathode - 10) * progress * distance, y + offset + (collected ? -offset * 0.17 : -12) * u, 9];
      };
      if (aids)
        v.line(
          Array.from({ length: 19 }, (_, j) => trace(j / 18)),
          collected ? "#91efff5c" : "#f7c98f60",
          1.3,
          6
        );
      const q = trace(((phase ?? 0.18) + i * 0.38197) % 1);
      v.glow(q, 17, cyan, 0.68);
      dot(v, q, 3.9, "#bafaff");
    }
  }
  v.line(
    [
      [-233, 87, 56],
      [233, 87, 56],
    ],
    "#c4f4ff8f",
    3
  );
  v.line(
    [
      [-226, -37, 45],
      [226, -37, 45],
    ],
    "#c4f4ff55",
    2
  );
  moduleBody(v, 0, -120, 405, 92, 46, 124);
  v.screen([-112, -119, 52], 145, 44, formatMeasurement(p.collectorVoltage, 2) + " V", amber);
  v.screen([107, -119, 52], 157, 44, formatMeasurement(s.current * 1e6, 2) + " μA", jade);
  const grip: Point = [-4, -119, 55];
  v.knob(grip, 25, (p.collectorVoltage + 5) / 10);
  jack(v, [185, -121, 56], live);
  jack(v, [-188, -121, 56], neutral);
  return { point: grip, second: { point: shift(source, -22, -22) } };
};
