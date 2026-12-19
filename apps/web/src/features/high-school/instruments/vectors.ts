import { observedMotionTrail } from "../components/motionTrail";
import { brass, disc, graphite, ramp, steel, tau, type Point } from "./projection";
import { amber, cyan, dark, deg, dot, engrave, jade, red, shift, type Painter, type Studio } from "./studio";

function board(v: Studio, w: number, h: number) {
  v.floor(-h / 2 - 18);
  v.shadow([0, -h / 2 - 18, 0], w * 0.78, 156);
  for (const sign of [-1, 1]) {
    v.box(sign * (w / 2 - 74), -h / 2 - 7, 0, 92, 20, 120, graphite);
    v.box(sign * (w / 2 - 74), -h / 2 + 4, 0, 79, 5, 106, steel);
  }
  v.box(0, 0, -18, w, h, 35, graphite);
  v.box(0, 0, -1, w - 8, h - 8, 5, steel);
  v.box(0, 0, 3, w - 15, h - 15, 4, dark);
  v.front([0, 0, 6], c => {
    c.fillStyle = ramp(c.createLinearGradient(0, -h / 2, 0, h / 2), ["#15354d", "#081c32", "#122c41"]);
    c.fillRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24);
  });
  v.bolts([0, 0, 8], w - 35, h - 35, 5);
}

export const forces: Painter = (v, { parameters: p, simulation: { state: s }, aids }) => {
  board(v, 607, 464);
  const k = 20,
    origin: Point = [0, 0, 11];
  const end = (x: number, y: number): Point => shift(origin, x * k, y * k);
  const f = end(s.force1X, s.force1Y),
    g = end(s.force2X, s.force2Y);
  const sum = end(s.resultantX, s.resultantY),
    trial = end(s.trialX, s.trialY);
  v.front(origin, c => {
    c.fillStyle = "#6dadcf45";
    for (let i = -10; i <= 10; i++) {
      c.fillRect(-226, i * k, 452, 1);
      c.fillRect(i * k, -215, 1, 430);
    }
    for (let i = 0; i < 360; i += 5) {
      c.save();
      c.rotate(i * deg);
      c.fillStyle = i % 30 ? "#71aac7" : "#edfaff";
      c.fillRect(213, -0.9, i % 30 ? -6 : -13, 1.8);
      c.restore();
    }
    engrave(c, "1 N", 248, 181, 16, "#a2dff8");
    c.fillStyle = "#a2dff8";
    c.fillRect(238, 195, k, 2);
    engrave(c, "F₁", -244, -118, 23, cyan);
    engrave(c, "F₂", -244, -74, 23, amber);
    engrave(c, "R", -244, -30, 22, jade);
  });
  v.arrow(end(-12, 0), end(12, 0), "#bde6ff7e");
  v.arrow(end(0, -10.5), end(0, 10.5), "#bde6ff7e");
  v.text([261, 0, 11], "+x", 18);
  if (aids) {
    v.path([origin, f, sum, g], "#2aedae1e");
    v.line([f, sum, g], "#9ce5ffbb", 2, 6);
    v.line([trial, sum], "#f4d7a897", 1.4, 5);
  }
  v.line([origin, trial], "#fafbff", 2.7, 5);
  if (s.trialForceN) v.front(trial, c => disc(c, 5, "#dcecfa", "#102235", 2));
  v.arrow(origin, sum, jade, 14);
  v.arrow(origin, f, cyan);
  v.arrow(origin, g, amber);
  v.ball(origin, 7, steel);
  // A direction ring remains operable even when the second force is zero.
  const handle = shift(origin, 141 * Math.cos(p.angle2Degrees * deg), 141 * Math.sin(p.angle2Degrees * deg));
  v.line([g, handle], amber + "8d", 1.6, 4);
  v.ball(handle, 6, brass);
  return v.turn(handle, origin, 0);
};

export const circular: Painter = (v, { parameters: p, simulation: { state: s }, aids }) => {
  const k = 198,
    center: Point = [0, 13, 0],
    body: Point = [s.x * k, 13, -s.y * k];
  v.floor(-77);
  v.shadow([0, -77, 0], 334, 328);
  v.cylinder(0, -61, 31, 224, graphite, true);
  v.cylinder(0, -42, 9, 244, steel, true);
  v.cylinder(0, -26, 26, 246, graphite, true);
  v.cylinder(0, -12, 5, 242, brass, true);
  v.top([0, -9, 0], c => {
    disc(c, 239, ramp(c.createRadialGradient(0, 0, 0, 0, 0, 239), ["#1d3d54", "#0d1c35", "#14384d", "#0d1a27"]));
    for (let i = 1; i <= 10; i++) disc(c, (i * k) / 10, "transparent", "#68b0ce48", 1.3);
    for (let i = 0; i < 120; i++) {
      c.save();
      c.rotate((i * tau) / 120);
      c.fillStyle = i % 10 === 0 ? "#d3ebf6" : "#6295b6";
      c.fillRect(233, -1, i % 10 === 0 ? -20 : -8, 2);
      c.restore();
    }
    if (aids) disc(c, p.radius * k, "transparent", cyan + "b0", 2.2);
  });
  v.shadow([body[0], -8, body[2]], 38, 36);
  v.cylinder(0, 2, 24, 17, steel, true);
  v.cylinder(0, 17, 10, 12, brass, true);
  v.rod(center, body, 4, steel);
  v.ball(body, 13 + 9 * Math.sqrt(p.mass), brass);
  // These are directions. Lift the overlay clear of the brass arm and draw
  // after the mass so a small but nonzero force does not vanish inside it.
  if (aids && s.speed > 0) {
    const origin = shift(body, 0, 23);
    const toCenter = k * p.radius,
      velocityScale = 103 / s.speed;
    v.arrow(origin, shift(origin, s.vx * velocityScale, 0, -s.vy * velocityScale), cyan, 17);
    v.arrow(origin, shift(origin, (-toCenter * s.x) / p.radius, 0, (toCenter * s.y) / p.radius), amber, 17);
  }
  const rim = shift(center, (s.x * k) / p.radius, 0, (-s.y * k) / p.radius);
  return v.slide(body, center, rim, p.radius, 1);
};

export const particle: Painter = (v, { simulation: { series, state: s }, parameters: p, aids }) => {
  board(v, 721, 439);
  const path = series.find(line => line.key === "y" && line.xKey === "x")?.points ?? [];
  const xs = path.map(a => a.x),
    ys = path.map(a => a.y);
  const left = Math.min(0, ...xs),
    right = Math.max(0, ...xs),
    low = Math.min(0, ...ys),
    high = Math.max(0, ...ys);
  const k = Math.min(404 / Math.max(0.001, right - left), 282 / Math.max(0.001, high - low));
  const point = (x: number, y: number): Point => [-72 + (x - (left + right) / 2) * k, (y - (low + high) / 2) * k, 14];
  const now = point(s.x, s.y),
    trail = path.map(q => point(q.x, q.y));
  if (s.magneticField)
    for (let i = 0; i <= 10; i++)
      for (let j = -3; j <= 3; j++) {
        v.front([-302 + 46 * i, j * 51, 9], c => {
          disc(c, 8, "#438caf0c", "#5d9abe7e", 1.6);
          if (s.magneticField > 0) disc(c, 2.4, "#98ccedb0");
          else {
            c.rotate(Math.PI / 4);
            c.fillStyle = "#7dcffc90";
            c.fillRect(-5, -1, 10, 2);
            c.fillRect(-1, -5, 2, 10);
          }
        });
      }
  if (aids) {
    v.line(trail, "#8bc3e97c", 2, 7);
    if (s.radiusDefined && s.radius * k < 184) {
      const center = point(s.centerX, s.centerY);
      v.line([center, now], amber + "91", 2, 6);
      dot(v, center, 4, amber);
    }
    v.arrow(now, shift(now, (48 * s.vx) / s.speed, (48 * s.vy) / s.speed), cyan);
    const a = Math.hypot(s.ax, s.ay);
    if (a > 0) v.arrow(now, shift(now, (41 * s.ax) / a, (41 * s.ay) / a), amber);
  }
  v.beam(observedMotionTrail(trail, now, s.time, 1), jade, 3.5);
  const color = s.chargeToMass > 0 ? red : s.chargeToMass < 0 ? cyan : "#e3e9ea";
  v.glow(now, 38, color);
  dot(v, now, 9, color);
  v.box(265, 0, 17, 137, 379, 16, graphite);
  v.bolts([265, 0, 27], 113, 348);
  v.text([265, 122, 27], "B / μT", 19);
  v.screen([265, 76, 27], 110, 43, String(p.magneticFieldMicrotesla), cyan);
  const grip: Point = [265, -14, 28];
  v.knob(grip, 38, (p.magneticFieldMicrotesla + 20) / 40);
  v.text([265, -120, 27], s.magneticField > 0 ? "⊙ +z" : s.magneticField < 0 ? "⊗ −z" : "B = 0", 20, cyan);
  return { point: grip };
};
