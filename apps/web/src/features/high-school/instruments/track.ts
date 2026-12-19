import { collisionVelocityScale } from "../components/flagship/CollisionModelView";
import { velocityFraction } from "../experiments/apparatusMotion";
import { positionExtent } from "../experiments/workbench";
import { collisionExtent } from "../components/expanded/expandedGeometry";
import { observedMotionTrail, observedTimeMarkers } from "../components/motionTrail";
import { brass, disc, graphite, ramp, steel, tau, type Point } from "./projection";
import { amber, arc, copper, cyan, dark, deg, dot, enamel, jade, red, shift, tickStrip, type Painter, type Studio } from "./studio";

function rail(v: Studio, x: number, y: number, w: number, leg: number) {
  for (const sign of [1, -1]) {
    const cx = x + sign * (w / 2 - 72);
    v.shadow([cx, y - leg, 0], 113, 100);
    v.box(cx, y - leg + 10, 0, 75, 19, 148, graphite);
    v.box(cx, y - leg + 20, 0, 66, 6, 135, steel);
    for (const z of [-39, 39]) {
      v.cylinder(cx, y - leg / 2, leg - 35, 16, steel, true, z);
      v.cylinder(cx, y - leg + 31, 18, 24, graphite, true, z);
      v.cylinder(cx, y - leg + 39, 4, 24, brass, true, z);
    }
  }
  v.box(x, y - 38, 0, w, 38, 105, graphite);
  v.box(x, y - 19, 0, w + 2, 8, 108, steel);
  v.box(x, y - 11, 0, w, 10, 104, dark);
  for (const z of [-36, 36]) v.cylinder(x, y - 4, w, 5, steel, false, z);
  v.front([x - w / 2 + 19, y - 23, 54], c => tickStrip(c, w - 38, 140));
  for (const sign of [1, -1]) {
    const cx = x + sign * (w / 2 - 8);
    v.box(cx, y - 26, 0, 16, 64, 119, graphite);
    v.bolts([cx, y - 26, 60], 0, 32);
  }
}
function cart(v: Studio, x: number, y: number, distance: number, second = false, label = "A", mass = 0.5) {
  const color = second ? copper : enamel;
  v.shadow([x, y - 5, 0], 88, 54);
  for (const u of [x + 43, x - 43]) {
    v.rod([u, y + 20, -38], [u, y + 20, 38], 7);
    v.front([u, y + 20, -36], c => disc(c, 20, "#0b1521"));
  }
  v.box(x, y + 40, 0, 139, 31, 75, graphite);
  v.box(x, y + 52, 0, 142, 21, 79, color);
  v.box(x, y + 66, 0, 140, 7, 80, steel);
  v.box(x, y + 71, 0, 120, 4, 64, dark);
  for (const sign of [1, -1]) {
    v.box(x + 74 * sign, y + 42, 0, 8, 28, 64, graphite);
    v.box(x + 80 * sign, y + 42, 0, 4, 21, 49, steel);
  }
  v.text([x, y + 45, 42], label, 19, "#f4fcff", 109);
  const count = Math.ceil(mass * 2);
  for (let i = 0; i < count; i++) v.box(x, y + 77 + i * 7, 0, 86, 6, 53, i % 2 ? steel : brass);
  for (const u of [x + 43, x - 43]) {
    v.front([u, y + 20, 41], c => {
      disc(c, 20, "#08121e", "#395275", 2.5);
      disc(c, 15, ramp(c.createLinearGradient(-14, -12, 14, 12), steel));
      c.rotate(distance / 20);
      for (let i = 0; i < 5; i++) {
        c.rotate(tau / 5);
        c.fillStyle = "#182b39";
        c.fillRect(-2, 6, 4, 7);
      }
      disc(c, 6, "#223d50", "#e2edf5");
      disc(c, 3, "#d8aa6a");
    });
  }
}
export const linear: Painter = (v, { parameters: p, simulation, experimentId: id, aids }) => {
  const s = simulation.state;
  v.floor(-151);
  v.shadow([0, -151, 0], 515, 146);
  rail(v, 0, -18, 860, 132);
  if (id === "momentum-conservation") {
    const k = 240 / collisionExtent(simulation.series);
    const a = s.x1 * k - 82,
      b = s.x2 * k + 82;
    cart(v, b, -18, (s.x2 - p.separation / 2) * k, true, "B", p.mass2);
    cart(v, a, -18, (s.x1 + p.separation / 2) * k, false, "A", p.mass1);
    if (aids) {
      const factor = 99 * collisionVelocityScale(p, simulation.durationSeconds);
      v.arrow([a, 112, 0], [a + factor * s.velocity1, 112, 0], cyan);
      v.arrow([b, 133, 0], [b + factor * s.velocity2, 133, 0], amber);
      if (s.collided && Math.abs(s.x2 - s.x1) < 0.025) v.glow([s.x1 * k, 23, 25], 46, amber, 0.6);
    }
    return { point: [a, 53 + 7 * Math.ceil(p.mass1 * 2), 0], second: { point: [b, 53 + 7 * Math.ceil(p.mass2 * 2), 0] } };
  }
  const bounds = positionExtent(simulation);
  const k = 640 / (bounds.high - bounds.low);
  const origin = -320 - k * bounds.low,
    x = origin + k * s.position;
  if (aids) {
    const samples = simulation.series.find(series => series.key === "position")?.points ?? [];
    const reached = observedTimeMarkers(samples, s.time, simulation.durationSeconds, 10);
    for (const { point } of reached) dot(v, [origin + k * point.y, -63, 54], 4, jade);
    const velocity = velocityFraction(p, s.velocity);
    if (velocity) v.arrow([x - 68 * velocity, 110, 0], [x + 68 * velocity, 110, 0], cyan);
    else dot(v, [x, 110, 0], 5, cyan);
    v.text([origin, -85, 54], "0 m", 17);
    v.arrow([252, -112, 54], [372, -112, 54], amber);
    v.text([312, -134, 54], "+x", 18, amber);
  }
  cart(v, x, -18, s.position * k, false, "x");
  return { point: [x, 65, 0] };
};
export const pulley: Painter = (v, { simulation: { state: s }, parameters: p, aids }) => {
  const k = 156 / p.travelDistance,
    x = -139 + s.position * k,
    wheel: Point = [300, 92, 0];
  const weightY = 28 - k * s.position;
  v.floor(-210);
  v.shadow([-55, -209, 0], 409, 128);
  rail(v, -91, 22, 649, 230);
  cart(v, x, 22, s.position * k, false, "M", p.cartMass);
  v.box(256, 9, 0, 84, 19, 15, steel);
  v.rod([268, 12, -12], [300, 92, -12], 10, graphite);
  v.front(wheel, c => {
    disc(c, 32, ramp(c.createLinearGradient(-32, -32, 32, 32), brass), "#fff2c7", 2);
    disc(c, 25, "#142439");
    c.rotate((k * s.position) / 32);
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6);
      c.fillStyle = "#cb9153";
      c.fillRect(-3, 0, 6, 26);
    }
    disc(c, 9, "#233549", "#f3cd8b", 3);
    disc(c, 4, "#dbeefc");
  });
  v.rod([x + 48, 75, 0], [x + 48, 124, 0], 3);
  v.ball([x + 48, 124, 0], 5, brass);
  v.line([[x + 48, 124, 0], ...arc(wheel, 32, Math.PI / 2, 0, 20), [332, weightY, 0]], "#ffdda7", 2.6);
  v.cylinder(332, weightY + 4, 26, 5, steel, true);
  const count = Math.ceil(p.hangingMass * 10);
  for (let i = 0; i < count; i++) v.cylinder(332, weightY - 14 + i * 7, 6, 24, brass, true);
  v.cylinder(332, weightY - 20, 7, 28, graphite, true);
  if (aids) {
    // Equal rope tensions must remain equal even near the end of the rail.
    const sc = Math.min(120, 70 / s.drivingForce);
    v.arrow([x + 53, 149, 0], [x + 53 + sc * s.tension, 149, 0], cyan);
    v.arrow([x - 45, 149, 0], [x - 45 - sc * s.resistance, 149, 0], red);
    v.arrow([382, weightY, 0], [382, weightY + sc * s.tension, 0], cyan);
    v.arrow([382, weightY, 0], [382, weightY - sc * s.drivingForce, 0], amber);
  }
  return { point: [332, weightY - 6, 18], second: { point: [x, 93 + 7 * Math.ceil(p.cartMass * 2), 0] } };
};

export const projectile: Painter = (v, { parameters: p, simulation, trajectory, aids }) => {
  const s = simulation.state;
  const k = Math.min(607 / Math.max(1, s.range), 266 / Math.max(1, s.maximumHeight));
  const start = (-s.range * k) / 2 - 18;
  const ground = -137;
  const point = (x: number, y: number): Point => [start + k * x, ground + k * y, 0];
  const ball = point(s.x, s.y),
    launch = point(0, p.initialHeight);
  const angle = p.angleDegrees * deg;
  const tube = (d: number): Point => shift(launch, -d * Math.cos(angle), -d * Math.sin(angle));
  v.base(847, 160, ground - 23);
  v.front([-396, ground - 17, 82], c => tickStrip(c, 792, 160));
  if (launch[1] > ground + 12) {
    v.box(start, ground - 5, -38, 66, 20, 52, graphite);
    v.cylinder(start, (ground + launch[1]) / 2, launch[1] - ground, 10, steel, true, -40);
    v.cylinder(start, ground + 10, 22, 17, graphite, true, -40);
    v.cylinder(start, ground + 23, 5, 17, brass, true, -40);
  }
  v.front([start, launch[1], -30], c => {
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 88, -Math.PI / 2, 0);
    c.closePath();
    c.fillStyle = "#15405c77";
    c.fill();
    c.strokeStyle = "#b7edff66";
    c.stroke();
    for (let i = 0; i <= 90; i += 5) {
      c.save();
      c.rotate(-i * deg);
      c.fillStyle = i % 15 ? "#699ab8" : "#ccedff";
      c.fillRect(88, -1, i % 15 ? -6 : -13, 2);
      c.restore();
    }
  });
  // A short launch shoe behind a tall post, or a flush muzzle at floor level.
  const barrel = Math.min(78, Math.max(0, (p.initialHeight * k + 1) / Math.max(0.001, Math.sin(angle))));
  if (barrel > 10) {
    v.rod(tube(barrel), launch, 16, graphite);
    for (let i = 0; i < 4; i++) v.rod(tube(barrel * (0.2 + i * 0.2)), tube(barrel * (0.23 + i * 0.2)), 19, i === 0 ? brass : steel);
  }
  v.rod(shift(launch, 0, 0, -42), launch, 13, graphite);
  v.rod(launch, shift(launch, 0, 0, 6), 11, brass);
  v.shadow([ball[0], ground - 12, 0], 38, 28);
  const path = trajectory.map(q => point(q.x, q.y));
  const grip = shift(launch, 75 * Math.cos(angle), 75 * Math.sin(angle));
  v.line([launch, grip], amber, 2.2);
  dot(v, grip, 6, amber);
  if (aids) {
    v.line(path, "#8ae9ff85", 2, 7);
    v.line([ball, point(s.x, 0)], cyan + "72", 1.5, 5);
    for (const { point: q } of observedTimeMarkers(path, s.time, simulation.durationSeconds, 8)) dot(v, q, 4, "#d5fbff");
    const factor = Math.min(7, 75 / Math.max(1, s.speed));
    v.arrow(ball, shift(ball, s.vx * factor), cyan);
    v.arrow(ball, shift(ball, 0, s.vy * factor), amber);
  }
  v.beam(observedMotionTrail(path, ball, s.time, simulation.durationSeconds), jade, 2.4);
  v.ball(ball, 13, brass);
  return v.turn(grip, launch, 0);
};
