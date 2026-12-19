import { brass, disc, glass, graphite, ramp, steel, tau, type Point } from "./projection";
import { amber, cyan, dot, enamel, engrave, jade, shift, type Painter } from "./studio";
import { dialGauge, moduleBody } from "./electrical";
import { formatMeasurement } from "../experiments/workbench";

export const oilFilm: Painter = (v, { parameters: p, simulation: { state: s }, aids }) => {
  const center: Point = [40, -52, 0],
    k = 24;
  const radius = Math.sqrt(p.filmAreaCm2 / Math.PI) * k;
  v.base(768, 488, -126);
  v.shadow([40, -116, 0], 342, 270);
  v.cylinder(40, -106, 21, 235, graphite, true);
  v.cylinder(40, -94, 6, 233, steel, true);
  v.cylinder(40, -70, 46, 228, glass, true);
  v.top(center, c => {
    disc(c, 224, ramp(c.createRadialGradient(-75, 65, 0, 0, 0, 226), ["#489cad", "#236f91", "#163c5c", "#609eb2"]), "#a1e8ff", 3);
    c.save();
    c.clip();
    if (aids) {
      c.fillStyle = "#c7f2ff57";
      for (let i = -10; i <= 10; i++) {
        c.fillRect(k * i, -225, 1.3, 450);
        c.fillRect(-225, k * i, 450, 1.3);
      }
    }
    disc(
      c,
      radius,
      ramp(c.createLinearGradient(-radius, -radius, radius, radius), ["#f8f39de0", "#ffca649e", "#d48349c2", "#ffe483bc"]),
      "#ffe8a0",
      2.3
    );
    c.restore();
  });
  // Crop the centimetre overlay to the film itself for an area estimate.
  if (aids) {
    v.top(center, c => {
      disc(c, radius, "transparent");
      c.clip();
      c.fillStyle = "#fff0ba7d";
      for (let i = -9; i <= 9; i++) {
        c.fillRect(k * i, -radius, 1.4, radius * 2);
        c.fillRect(-radius, k * i, radius * 2, 1.4);
      }
      c.fillStyle = "#fff5ce";
      c.fillRect(0, -1, radius, 2);
    });
    v.top([40, -45, -201], c => engrave(c, "1 cm × 1 cm", 0, 0, 16, "#d0f7ff"));
  }
  v.top([40, -34, 0], c => {
    disc(c, 229, "transparent", "#bbf4ff99", 5);
    c.beginPath();
    c.arc(0, 0, 223, 1.75, 3.75);
    c.strokeStyle = "#c6f8ff";
    c.lineWidth = 3;
    c.stroke();
  });
  // Graduated glass pipette and rubber bulb. Drop count is an independent
  // input, so changing it does not silently resize the measured film.
  v.cylinder(-282, 20, 246, 10, steel, true, -28);
  v.cylinder(-282, -100, 32, 36, graphite, true, -28);
  v.rod([-282, 90, -28], [-169, 90, 0], 8);
  v.box(-282, 90, -28, 29, 36, 34, brass);
  v.cylinder(-169, 63, 139, 18, glass, true);
  v.cylinder(-169, 41, 85, 10, brass, true);
  v.cylinder(-169, 97, 22, 21, graphite, true);
  v.cylinder(-169, 153, 53, 23, enamel, true);
  v.ball([-169, 177, 0], 23, enamel);
  v.cylinder(-169, 4, 44, 6, steel, true);
  v.ball([-169, -29, 0], 7, brass);
  for (let i = 0; i <= 6; i++)
    v.line(
      [
        [-184, 16 + i * 11, 16],
        [-175, 16 + i * 11, 16],
      ],
      "#e8fbff",
      2
    );
  moduleBody(v, -280, -42, 132, 98, 137, 63);
  v.screen([-280, -27, 144], 111, 33, formatMeasurement(s.thicknessNm) + " nm", amber);
  for (let i = 0; i < 5; i++) dot(v, [-320 + i * 20, -69, 144], 5, i < p.usedDrops ? amber : "#3e5262");
  const grip = shift(center, radius);
  const axis = v.slide(grip, center, shift(center, k), radius, k);
  return {
    point: grip,
    second: { point: [-169, 139, 0] },
    valueAt: (dx, dy) => Math.PI * (Math.max(0, axis.valueAt!(dx, dy)) / k) ** 2,
  };
};

const bounce = (u: number) => 1 - Math.abs(1 - (((u % 2) + 2) % 2));
export const gas: Painter = (v, { parameters: p, simulation: { state: s }, aids, phase }) => {
  const x0 = -251,
    y = -12,
    width = p.volumeMl * 4.7,
    piston = x0 + width;
  v.base(864, 185, -164);
  for (const x of [-246, 220]) {
    v.box(x, -130, 0, 56, 53, 125, graphite);
    v.box(x, -145, 0, 78, 19, 154, steel);
    v.box(x, -136, 0, 70, 10, 149, graphite);
    v.bolts([x, -144, 79], 46, 0, 4);
  }
  // Transparent barrel, fixed end and telescoping drive on the dry side.
  v.cylinder(326, y, 173, 16, steel);
  v.cylinder(387, y, 58, 34, graphite);
  v.cylinder(416, y, 12, 43, brass);
  v.cylinder((piston + 269) / 2, y, 269 - piston, 12, steel);
  v.cylinder(247, y, 26, 97, graphite);
  v.cylinder(230, y, 10, 92, steel);
  v.cylinder((x0 + piston) / 2, y, width, 76, ["#3dbbfc46", "#45cdfb30", "#9adcff33", "#15548133", "#71eff23a"]);
  if (aids) {
    // Representative particles, bounded by the current piston. Only the
    // equation of state yields a pressure. The motion has no laboratory clock.
    const count = Math.ceil(12 + 28 * Math.sqrt(p.amountMilliMol));
    const t = (phase ?? 0.45) * Math.sqrt(s.temperatureKelvin / 293.15);
    for (let i = 1; i <= count; i++) {
      const a = i * 2.399963,
        r = 61 * Math.sqrt((i * 0.618) % 1);
      const x = x0 + 6 + (width - 12) * bounce(i * 0.739 + t * 2 * (1 + (i % 3)));
      const part: Point = [x, y + r * Math.cos(a + t * tau), r * Math.sin(a + t * tau)];
      dot(v, part, 3.6, i % 4 ? "#93edff" : "#ffdb9f");
    }
  }
  v.cylinder(piston + 9, y, 18, 78, graphite);
  for (const dx of [2, 14]) v.cylinder(piston + dx, y, 5, 80, brass);
  v.cylinder(-10, y, 490, 87, glass);
  v.cylinder(x0 - 8, y, 17, 93, steel);
  v.cylinder(x0 - 22, y, 14, 96, graphite);
  v.cylinder(x0 - 29, y, 7, 78, brass);
  for (const z of [-82, 82]) {
    v.cylinder(-19, y - 57, 525, 4, steel, false, z);
    v.cylinder(-19, y + 55, 525, 4, steel, false, z);
  }
  v.front([x0, y + 31, 90], c => {
    c.fillStyle = "#d8f6ffdc";
    c.fillRect(0, -17, 470, 36);
    for (let i = 0; i <= 100; i++) {
      c.fillStyle = "#0b314a";
      c.fillRect(i * 4.7, 19, 1.4, i % 10 === 0 ? -17 : i % 5 === 0 ? -12 : -6);
      if (i % 20 === 0) engrave(c, String(i), i * 4.7, -7, 13, "#071f30");
    }
  });
  v.box(piston, y + 89, 0, 32, 22, 45, graphite);
  v.cylinder(piston, y + 106, 20, 13, brass, true);
  v.arrow([piston, y + 83, 92], [piston, y + 51, 92], amber, 12);
  const max = Math.pow(10, Math.ceil(Math.log10(Math.max(10, s.pressureKPa))));
  v.rod([-308, -29, 0], [-354, -29, 0], 13, steel);
  v.rod([-354, -29, 0], [-354, 97, 0], 12, brass);
  dialGauge(v, [-354, 92, 20], 76, s.pressureKPa / max, "kPa", cyan);
  v.text([-354, 192, 21], "0 – " + formatMeasurement(max), 15);
  v.cylinder(326, -116, 75, 12, steel, true);
  moduleBody(v, 326, -87, 159, 87, 62, 84);
  v.screen([326, -74, 69], 141, 35, formatMeasurement(s.pressureKPa, 2) + " kPa", jade);
  v.text([298, -109, 69], p.temperatureCelsius + " °C", 17);
  const knob: Point = [370, -108, 69];
  v.knob(knob, 13, (p.temperatureCelsius + 50) / 150);
  return { ...v.slide([piston, y + 117, 0], [x0, y, 0], [x0 + 470, y, 0], p.volumeMl, 100), second: { point: knob } };
};
