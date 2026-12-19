import { amber, brass, clamp, cyan, dark, ink, mint, red, slate, steel, water, white, type Rig } from "../rig";

export function beaker(s: Rig, x: number, base: number, z: number, r: number, h: number, level: number, color = water) {
  s.cylinder([x, base + h / 2, z], r, h, "#a3dffa", "glass");
  s.ring([x, base + h, z], r, steel);
  s.ring([x, base + 0.025, z], r, "#a5cce4");
  const d = clamp(level, 0, h - 0.04);
  if (d > 0) {
    s.cylinder([x, base + d / 2, z], r * 0.975, d, color, "liquid");
    s.ring([x, base + d, z], r * 0.973, color, "lit");
  }
  for (let j = 1; j <= 9; j++) {
    s.box([x + r * 0.48, base + (h * j) / 10, z + r * 0.89], [r * (j % 2 ? 0.15 : 0.32), 0.018, 0.016], white, "lit");
  }
  s.rod([x - r * 0.8, base + 0.08, z + r * 0.61], [x - r * 0.8, base + h - 0.08, z + r * 0.61], 0.012, cyan, "lit");
}

export function probe(s: Rig, x: number, bulb: number, z: number, level: number, color = red, length = 2.93) {
  const line = clamp(level) * (length - 0.46);
  s.cylinder([x, bulb + length / 2, z], 0.115, length, "#d2ecff", "glass");
  s.casing([x, bulb + length * 0.55, z - 0.066], [0.26, length * 0.87, 0.046], white);
  s.cylinder([x, bulb + length, z], 0.121, 0.095, brass, "alloy");
  s.ball([x, bulb, z], 0.13, color, "enamel", [1, 1.42, 1]);
  s.cylinder([x, bulb + (line + 0.24) / 2, z + 0.042], 0.035, line + 0.24, color, "lit");
  for (let i = 0; i <= 25; i++)
    s.box([x - 0.092, bulb + 0.24 + (i * (length - 0.46)) / 25, z + 0.026], [i % 5 === 0 ? 0.114 : 0.06, 0.012, 0.023], ink);
  return bulb + 0.24 + line;
}

export function scale(s: Rig, x: number, z: number, loaded: boolean, w = 3.8) {
  s.base(x, z, w, 2.55);
  s.casing([x, 0.44, z], [w - 0.05, 0.59, 2.49], white);
  s.casing([x, 0.49, z + 1.252], [w * 0.6, 0.38, 0.079], dark);
  for (let i = 0; i < 5; i++)
    s.box([x - w * 0.23 + i * w * 0.076, 0.48, z + 1.3], [w * 0.049, 0.138, 0.024], loaded ? mint : slate, "lit");
  s.cylinder([x + w * 0.34, 0.46, z + 1.254], 0.145, 0.046, loaded ? mint : amber, "enamel", "z");
  s.cylinder([x, 0.845, z], 1.12, 0.222, steel, "alloy");
  s.ring([x, 0.965, z], 1.09, steel);
}
