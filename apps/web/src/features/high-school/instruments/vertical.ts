import { mechanicalEnergyTapePoints } from "@physics-lab/physics/high-school/mechanicalEnergy";
import { brass, graphite, ramp, steel, tau, type Point } from "./projection";
import { amber, arc, cyan, dark, deg, dot, enamel, engrave, jade, porcelain, shift, type Painter, type Studio } from "./studio";

function pillar(v: Studio, x: number, top: number, bottom = -184, z = -27) {
  v.shadow([x, bottom, z], 96, 76);
  v.cylinder(x, bottom + 5, 12, 39, graphite, true, z);
  v.cylinder(x, bottom + 15, 8, 29, steel, true, z);
  v.cylinder(x, (top + bottom) / 2 + 8, top - bottom - 16, 10, steel, true, z);
  for (const y of [bottom + 32, top - 10]) {
    v.cylinder(x, y, 24, 17, graphite, true, z);
    v.cylinder(x, y + 6, 4, 18, brass, true, z);
    v.cylinder(x, y - 6, 2, 17, steel, true, z);
  }
}
function scale(v: Studio, x: number, top: number, bottom: number, steps: number, unit: number, z = 0, fromBottom = false) {
  const height = top - bottom;
  v.box(x, (top + bottom) / 2, z, 55, height + 18, 8, steel);
  v.front([x, top, z + 5], c => {
    c.fillStyle = ramp(c.createLinearGradient(-27, 0, 27, 0), ["#95b6cc", "#e4f0f4", "#bfd1dc"]);
    c.fillRect(-27, -8, 54, height + 16);
    for (let i = 0; i <= steps; i++) {
      const y = (height * i) / steps;
      c.fillStyle = "#163045";
      c.fillRect(27 - (i % 10 === 0 ? 17 : i % 5 === 0 ? 12 : 6), y, i % 10 === 0 ? 17 : i % 5 === 0 ? 12 : 6, i % 10 === 0 ? 2 : 1);
      if (i % 10 === 0) engrave(c, String(Number(((fromBottom ? steps - i : i) * unit).toFixed(2))), -8, y, 14, "#081c30", 31);
    }
  });
}
function columnDisplay(v: Studio, x: number, y: number, head: string, value: string, color: string) {
  v.box(x, y, -19, 148, 83, 42, graphite);
  v.box(x, y, 3, 143, 78, 4, dark);
  v.bolts([x, y, 6], 132, 66, 3);
  v.text([x, y + 22, 7], head, 14, "#e3f7ff", 108);
  v.screen([x, y - 10, 7], 126, 40, value, color);
}

export const pendulum: Painter = (v, { parameters: p, simulation: { state: s }, aids }) => {
  const pivot: Point = [0, 155, 18],
    k = 158,
    length = p.length * k,
    amplitude = p.amplitudeDegrees * deg;
  const pos = (angle: number, r = length): Point => shift(pivot, r * Math.sin(angle), -r * Math.cos(angle));
  const ball = shift(pivot, k * s.x, k * s.y),
    grip = pos(amplitude);
  v.base(800, 145, -206);
  for (const x of [348, -348]) pillar(v, x, 193, -197);
  v.cylinder(0, 180, 744, 11, steel, false, -27);
  for (const x of [348, -348]) {
    v.box(x, 180, -27, 45, 37, 43, graphite);
    v.bolts([x, 180, -5], 30, 16, 4);
    v.cylinder(x, 204, 12, 11, brass, true, -27);
  }
  scale(v, -308, 155, 155 - k * 2, 40, 0.05, -28);
  v.text([-308, 179, -11], "m", 15, "#fff");
  v.shadow([ball[0], -196, 18], 54, 32, 0.64);
  // The plumb line and protractor share the suspension plane with the bob.
  v.front([0, 155, -22], c => {
    c.beginPath();
    c.arc(0, 0, 116, 0, Math.PI);
    c.closePath();
    c.fillStyle = "#12405c96";
    c.fill();
    c.strokeStyle = "#82d7ff8a";
    c.lineWidth = 1.6;
    c.stroke();
    for (let i = -90; i <= 90; i += 5) {
      c.save();
      c.rotate(-i * deg);
      c.fillStyle = i % 15 ? "#649cb7" : "#dceffb";
      c.fillRect(-0.8, 116, 1.6, i % 15 ? -6 : -12);
      if (i % 30 === 0 && Math.abs(i) < 90) engrave(c, String(Math.abs(i)), 0, 92, 13, "#eaf7ff");
      c.restore();
    }
  });
  v.box(0, 177, -6, 56, 32, 70, graphite);
  v.box(0, 167, 24, 22, 31, 14, brass);
  if (aids) {
    v.line([pivot, pos(0, k * 2.05)], "#b3dcf2a0", 1.6, 7);
    v.line(arc(pivot, length, -Math.PI / 2 - amplitude, -Math.PI / 2 + amplitude), cyan, 2.3, 5);
    v.line([pivot, grip], amber + "a0", 1.8, 5);
    v.line(arc(pivot, 68, -Math.PI / 2, -Math.PI / 2 + s.angleRadians), amber, 3.4);
    for (const side of [-1, 1]) dot(v, pos(side * amplitude), 4, amber);
    if (Math.abs(s.angularVelocity) > 0.002) {
      const speed = s.angularVelocity * p.length * 24;
      v.arrow(ball, shift(ball, Math.cos(s.angleRadians) * speed, Math.sin(s.angleRadians) * speed), jade);
    }
  }
  v.rod(pivot, ball, 1.8, porcelain);
  v.ball(pivot, 8, brass);
  const r = 15 + Math.sqrt(p.mass) * 13;
  v.rod(pos(s.angleRadians, length - r - 4), ball, 4, brass);
  v.ball(ball, r, brass);
  v.front([348, 5, -6], c => {
    c.fillStyle = "#173047";
    c.fillRect(-21, -58, 42, 116);
    for (let i = 0; i < 2; i++) {
      c.fillStyle = "#07101b";
      c.fillRect(-14 + 17 * i, -50, 11, 100);
      const h = (100 * (i ? s.potentialEnergy : s.kineticEnergy)) / Math.max(1e-12, s.totalEnergy);
      c.fillStyle = i ? amber : cyan;
      c.fillRect(-14 + 17 * i, 50 - h, 11, h);
    }
    engrave(c, "K U", 0, -72, 15, "#e7f7fe");
  });
  const marker: Point = [-265, pivot[1] - length, -21];
  v.arrow(shift(marker, 24), shift(marker, -14), cyan, 9);
  return { ...v.turn(grip, pivot, 90), second: v.slide(marker, [0, 0, 0], [0, -k, 0], p.length, 1) };
};

export const spring: Painter = (v, { parameters: p, simulation: { state: s }, aids }) => {
  const k = 510,
    top = 152,
    bottom = top - s.length * k,
    natural = top - s.naturalLength * k;
  v.base(624, 158, -206);
  pillar(v, -215, 194, -197);
  v.cylinder(-82, 181, 331, 10, steel, false, -27);
  v.box(-215, 180, -27, 42, 33, 42, graphite);
  v.bolts([-215, 180, -5], 25, 15);
  v.box(0, 179, 0, 38, 33, 83, graphite);
  v.box(0, 164, 17, 14, 24, 15, brass);
  v.cylinder(191, -5, 369, 10, steel, true, -28);
  scale(v, 175, top, top - (60 * k) / 100, 60, 1, -4);
  v.text([173, 183, 2], "cm", 17);
  v.shadow([0, -196, 12], 108, 64);
  if (aids) {
    v.line(
      [
        [-125, natural, 17],
        [148, natural, 17],
      ],
      amber,
      2.1,
      6
    );
    v.text([-149, natural, 17], "L₀", 21, amber);
    if (s.extension > 0) {
      v.line(
        [
          [-84, natural, 17],
          [-84, bottom, 17],
        ],
        cyan,
        2.5
      );
      v.text([-111, (natural + bottom) / 2, 17], "x", 22, cyan);
    }
  }
  // A helix in world space. Rear half-turns are shaded separately.
  const turns = 14;
  const points = Array.from({ length: turns * 24 + 1 }, (_, i): Point => {
    const a = (tau * i) / 24;
    return [26 * Math.sin(a), top - (top - bottom) * (i / (turns * 24)), 17 - 26 * Math.cos(a)];
  });
  for (const side of [0, 1])
    for (let i = 0; i < turns; i++) {
      const start = i * 24 + (side === 0 ? 0 : 6);
      const coil = points.slice(start, start + (side ? 13 : 25));
      v.line(coil, "#06101c", 6);
      v.line(coil, side ? "#dae9f4" : "#7997ad", 4.4);
      if (side) v.line(coil.slice(3, 9), "#fff", 2);
    }
  v.rod([0, top, 17], points[0], 2.4);
  v.rod(points[points.length - 1], [0, bottom, 17], 2.4);
  v.rod([0, bottom, 17], [0, bottom - 34, 17], 4, brass);
  v.rod([0, bottom, 17], [123, bottom, 17], 2.3);
  v.arrow([114, bottom, 17], [151, bottom, 17], cyan);
  if (p.loadMassGrams) {
    const count = Math.ceil(p.loadMassGrams / 50);
    const h = 7 + p.loadMassGrams * 0.09;
    for (let i = 0; i < count; i++) v.cylinder(0, bottom - 37 + (h * i) / count, h / count - 0.4, 49, brass, true, 17);
    v.cylinder(0, bottom - 41, 5, 55, graphite, true, 17);
  } else v.line(arc([0, bottom - 31, 17], 8, -Math.PI, 0.5 * Math.PI), amber, 3);
  columnDisplay(v, -213, -115, "MASS", p.loadMassGrams + " g", amber);
  const marker: Point = [222, natural, 4];
  v.arrow(shift(marker, 23), shift(marker, -19), amber, 9);
  return {
    ...v.slide([0, bottom - 28, 17], [0, 0, 0], [0, (-k * 9.8 * 0.25) / p.stiffness, 0], p.loadMassGrams, 250),
    second: v.slide(marker, [0, 0, 0], [0, -k * 0.2, 0], p.naturalLength, 0.2),
  };
};

export const drop: Painter = (v, { experimentId: id, parameters: p, simulation: { state: s }, aids }) => {
  const energy = id === "mechanical-energy",
    maximum = energy ? 2 : 20;
  const k = 300 / maximum,
    foot = -155,
    top = foot + k * p.dropHeight;
  const y = foot + s.height * k,
    x = -48,
    z = 22;
  v.base(611, 171, -207);
  pillar(v, -230, 190, -198);
  v.box(-203, -5, -23, 16, 390, 48, graphite);
  scale(v, -168, 145, foot, 40, maximum / 40, 0, true);
  v.text([-168, 178, 6], "h / m", 17);
  v.shadow([x, -197, z], 82, 55);
  v.cylinder(x, -187, 17, 56, graphite, true, z);
  v.cylinder(x, -176, 6, 51, steel, true, z);
  v.rod([-230, top + 42, -26], [x, top + 42, -26], 9);
  v.box(-230, top + 42, -26, 42, 39, 54, graphite);
  v.box(x, top + 38, 0, 76, 36, 86, enamel);
  v.box(x, top + 17, z, 43, 10, 32, brass);
  v.bolts([x, top + 38, 45], 57, 20);
  if (energy) {
    // The attached strip moves with the mass, and dots already made move down
    // with it. Never anticipate a dot between two actual timer pulses.
    const offset = top - y;
    v.box(x, (top + y) / 2 + 16, z, 23, offset + 10, 2, porcelain);
    if (aids)
      for (const pt of mechanicalEnergyTapePoints(p, s.time)) {
        dot(v, [x, y + 17 + (pt.positionMm * k) / 1000, z + 1], 1.9, "#193048");
      }
  } else {
    v.cylinder(x, (top + foot) / 2, top - foot + 27, 44, ["#65a2c725", "#b8eeff3d", "#efffff6b", "#528ac90e", "#5d9cba30"], true, z);
    if (aids) {
      v.line(
        [
          [x, top, z],
          [x, foot, z],
        ],
        "#bbdaef61",
        1.5,
        6
      );
      for (let i = 0; i <= 10; i++)
        if ((i * s.durationSeconds) / 10 <= s.time) dot(v, [x, top - (top - foot) * (i / 10) ** 2, z], 4, cyan);
    }
  }
  if (aids) {
    v.line(
      [
        [-141, y, 14],
        [x, y, 14],
      ],
      amber,
      1.9,
      6
    );
    v.arrow([x + 44, y, z], [x + 44, y - Math.min(85, s.velocity * 8, Math.max(0, y - foot + 20)), z], cyan);
  }
  if (energy) {
    v.cylinder(x, y, 36, 21, brass, true, z);
    v.cylinder(x, y, 12, 23, graphite, true, z);
  } else v.ball([x, y, z], 18, brass);
  v.cylinder(185, -65, 256, 10, steel, true, -35);
  columnDisplay(v, 185, 51, energy ? "KINETIC" : "TIME", energy ? s.kineticEnergy.toFixed(2) + " J" : s.time.toFixed(3) + " s", cyan);
  columnDisplay(
    v,
    185,
    -55,
    energy ? "POTENTIAL" : "SPEED",
    energy ? s.potentialEnergy.toFixed(2) + " J" : s.velocity.toFixed(2) + " m/s",
    amber
  );
  return v.slide([x, top + 38, 45], [x, foot, 0], [x, 145, 0], p.dropHeight, maximum);
};
