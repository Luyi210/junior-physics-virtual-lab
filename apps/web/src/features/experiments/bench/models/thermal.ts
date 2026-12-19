import { amber, blue, brass, clamp, cyan, dark, gold, ink, mint, red, slate, steel, tau, white, type Rig } from "../rig";
import { beaker, probe, scale } from "./vessels";

export function thermometer(
  s: Rig,
  p: { level: number; liquid?: string; column?: string; position: string; eye: string; stable: boolean }
) {
  s.width = 8;
  s.height = 6.6;
  s.centreY = 2.71;
  s.pitch = 11;
  s.base(-0.7, 0, 5.25, 3.3);
  beaker(s, 0, 0.18, 0, 1.33, 2.59, p.liquid ? 1.86 : 0, p.liquid);
  s.rod([-2.48, 0.12, 0], [-2.48, 5.46, 0], 0.09);
  s.cylinder([-2.48, 0.41, 0], 0.21, 0.58, slate);
  const x = p.position === "wall" ? -1.19 : 0;
  const y = p.position === "correct" || p.position === "wall" ? 1.01 : p.position === "bottom" ? 0.36 : 2.59;
  const h = y + 2.44;
  s.rod([-2.8, h, 0], [x + 0.14, h, 0], 0.055);
  s.casing([-2.48, h, 0], [0.42, 0.42, 0.36], blue);
  s.cylinder([x, h, 0], 0.183, 0.14, brass, "alloy");
  if (p.column) {
    const top = probe(s, x, y, 0, p.level, p.column);
    const eye = top + (p.eye === "level" ? 0 : p.eye === "high" ? 0.78 : -0.78);
    s.dashed([x, top, 0.12], [2.4, eye, 0.3], p.eye === "level" ? mint : amber);
    s.ball([2.52, eye, 0.3], 0.182, white);
    s.ball([2.37, eye, 0.34], 0.092, blue);
    s.point(0, p.stable ? [2.52, eye, 0.3] : [x, y, 0.25]);
  } else s.point(0, [0, 3.25, 0]);
  s.point(1, [1.25, 1.35, 0.56]);
}

type Heat = {
  waterAdded: boolean;
  thermometerPlaced: boolean;
  mass: number;
  temperature: number;
  time: number;
  power: number;
  running: boolean;
  boilingPoint?: number;
  melted?: number;
  bath?: boolean;
};
export function heating(s: Rig, p: Heat) {
  s.pitch = 13;
  s.width = 8.3;
  s.height = 6.45;
  s.centreY = 2.77;
  const ice = p.melted !== undefined;
  const x = 0.35;
  s.base(-0.5, 0, 6, 3.5);
  s.rod([-2.67, 0.15, 0], [-2.67, 5.47, 0], 0.096);
  s.cylinder([-2.67, 0.43, 0], 0.225, 0.53, slate, "alloy");
  s.rod([-2.67, 1.7, 0], [x, 1.7, 0], 0.08);
  s.casing([-2.67, 1.68, 0], [0.39, 0.36, 0.44], blue);
  s.ring([x, 1.69, 0], 1.12, slate, "alloy", "y", true);
  s.casing([x, 1.797, 0], [2.63, 0.09, 2.61], dark, "alloy");
  for (let i = -5; i <= 5; i++) {
    s.box([x, 1.85, i * 0.219], [2.55, 0.017, 0.018], steel, "alloy");
    s.box([x + i * 0.219, 1.85, 0], [0.018, 0.017, 2.55], steel, "alloy");
  }
  // Alcohol burner, wick and a flame that follows the experiment's elapsed time.
  s.cylinder([x, 0.486, 0], 0.65, 0.58, "#9ccde4", "glass");
  s.cylinder([x, 0.416, 0], 0.615, 0.42, "#468ecd", "liquid");
  s.ring([x, 0.221, 0], 0.65, steel);
  s.cylinder([x, 0.79, 0], 0.365, 0.14, brass, "alloy");
  s.cylinder([x, 0.892, 0], 0.098, 0.18, white);
  if (p.running) {
    const size = 0.47 + 0.31 * clamp(p.power / (ice ? 140 : 1100)) + 0.048 * Math.sin(p.time * 0.62);
    s.ball([x, 0.953 + size * 0.5, 0], 0.214, gold, "lit", [1, size / 0.41, 1]);
    s.ball([x, 1.11, 0.134], 0.12, cyan, "lit", [1, 1.66, 1]);
  }
  const base = 1.86,
    level = ice ? 1.22 : p.waterAdded ? 0.006 * p.mass : 0;
  beaker(s, x, base, 0, 1.14, 2.1, level);
  const tx = ice && !p.bath ? -1.63 : x;
  if (ice) {
    const melt = p.melted ?? 0,
      sample = p.mass / 40;
    beaker(s, tx, 2.09, 0, 0.399, 2.22, p.waterAdded ? melt * sample * 1.67 : 0, "#6fc6fa");
    if (p.waterAdded && melt < 1) {
      const size = 0.33 * Math.cbrt(1 - melt);
      for (let i = 0; i < Math.round(sample * 8); i++) {
        s.casing(
          [tx + (i % 2 ? 0.18 : -0.18), 2.28 + sample * melt * 1.46 + Math.floor(i / 2) * size, 0.06],
          [size, size, size],
          i % 2 ? "#cbf5ff" : "#9cdeff",
          "enamel",
          [0.16, i * 0.4, 0.12]
        );
      }
    }
  } else if (p.waterAdded && p.time && p.temperature >= (p.boilingPoint ?? 100) - 0.2) {
    for (let i = 0; i < 32; i++) {
      const fraction = (i * 0.17 + p.time * 0.026) % 1,
        r = 0.26 + (i % 6) * 0.121;
      s.ball(
        [x + r * Math.cos(i * 4.32), base + 0.075 + fraction * (level - 0.085), r * Math.sin(i * 4.32)],
        0.033 + fraction * 0.065,
        "#c5f2ff",
        "glass"
      );
    }
  }
  const grip = ice ? 4.53 : 4.22;
  s.casing([-2.67, grip, 0], [0.43, 0.38, 0.48], blue);
  s.rod([-2.9, grip, 0], [tx + 0.3, grip, 0], 0.057);
  s.cylinder([tx, grip, 0], 0.175, 0.12, brass, "alloy");
  if (p.thermometerPlaced) probe(s, tx, ice ? 2.46 : 2.28, 0.01, (p.temperature + 20) / 140, red, 3.02);
  s.point(
    0,
    !p.waterAdded ? [tx, 3.2, 0] : !p.thermometerPlaced ? [tx, grip, 0.15] : ice && !p.bath ? [tx, 3.2, 0] : [x, 0.66, 0.52]
  );
  // The power control is on the stand so the burner can be used independently.
  s.casing([-1.67, 0.38, 0.89], [1.16, 0.42, 0.84], slate);
  s.cylinder([-1.67, 0.643, 0.89], 0.278, 0.15, steel, "alloy");
  const a = (p.power / (ice ? 140 : 1100) - 0.67) * 5.6;
  s.rod([-1.67, 0.722, 0.89], [-1.67 + Math.sin(a) * 0.246, 0.722, 0.89 - Math.cos(a) * 0.246], 0.025, ink);
  s.point(1, [-1.67, 0.71, 0.89]);
  s.point(2, [tx, 4.68, 0.17]);
}

export function evaporation(s: Rig, p: { airflow: number; mass: number; area: number; temperature: number; time: number }) {
  s.centreY = 1.53;
  s.yaw = 22;
  s.pitch = 24;
  scale(s, 1, 0.14, true, 4.95);
  const r = Math.sqrt(p.area / 100) * 1.23;
  beaker(s, 1, 0.965, 0, r, 1.02, (0.39 * (p.mass / 50) * 100) / p.area);
  s.base(-2.97, 0, 1.86, 2.01);
  s.cylinder([-3.16, 0.99, 0], 0.096, 1.72, steel, "alloy");
  s.ring([-2.93, 2.12, 0], 1.06, steel, "alloy", "x", true);
  s.cylinder([-3.1, 2.12, 0], 0.28, 0.6, blue, "enamel", "x");
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + p.time * p.airflow * 0.22;
    s.rod([-2.91, 2.12, 0], [-2.91, 2.12 + 0.85 * Math.cos(a), 0.85 * Math.sin(a)], 0.145, mint, "enamel");
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    s.rod([-2.7, 2.12, 0], [-2.88, 2.12 + 1.06 * Math.cos(a), 1.06 * Math.sin(a)], 0.012);
  }
  if (p.airflow) for (const z of [-0.6, 0, 0.6]) s.arrow([-2.34, 2.32, z], [-1.49 + p.airflow * 0.5, 2.32, z], cyan);
  if (p.time > 0)
    for (let i = 0; i < 12; i++) {
      const v = (p.time * 0.018 + i * 0.29) % 1;
      s.ball(
        [
          1 + r * 0.74 * Math.cos(5 * i) + v * p.airflow * 0.84,
          1.55 + v * (0.81 + p.temperature * 0.026),
          r * 0.72 * Math.sin(i * 5)
        ],
        0.036,
        cyan,
        "lit"
      );
    }
  s.point(0, [-2.85, 2.12, 0.2]);
  s.point(1, [1, 1.91, r]);
  s.point(2, [1, 0.42, 1.4]);
}
