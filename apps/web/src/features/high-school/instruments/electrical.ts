import { brass, disc, graphite, ramp, steel, type Point } from "./projection";
import { amber, cyan, dark, dot, jade, lerp, type Studio } from "./studio";

export const live = "#e36452",
  neutral = "#4fa9ea",
  sense = "#52cdae";
export const jack = (v: Studio, point: Point, color: string) => {
  v.front(point, c => {
    disc(c, 11, "#05111b", "#b6d6e6", 1);
    disc(c, 8, color, "#0e202e");
    disc(c, 4, ramp(c.createLinearGradient(-4, -3, 4, 3), brass));
  });
};

export function moduleBody(v: Studio, x: number, y: number, w: number, h: number, z = 0, d = 66, color = graphite) {
  v.box(x, y, z - d / 2, w, h, d, color);
  v.box(x, y, z - 4, w + 2, h + 2, 6, steel);
  v.box(x, y, z + 1, w - 5, h - 5, 5, dark);
  v.bolts([x, y, z + 4], w - 20, h - 20, 3.8);
}
export function panel(v: Studio, width = 808, h = 348) {
  v.floor(-h / 2 - 21);
  v.shadow([0, -h / 2 - 19, -10], width * 0.76, 181);
  for (const sign of [-1, 1]) {
    v.box((width / 2 - 69) * sign, -h / 2 - 9, -7, 96, 18, 154, graphite);
    v.box((width / 2 - 69) * sign, -h / 2 + 2, -7, 87, 5, 148, steel);
  }
  moduleBody(v, 0, 0, width, h, -38, 38);
  v.front([0, 0, -33], c => {
    c.fillStyle = ramp(c.createLinearGradient(-width / 2, -h / 2, width / 2, h / 2), ["#1e384b", "#263e50", "#112336", "#233c50"]);
    c.fillRect(-width / 2 + 16, -h / 2 + 15, width - 32, h - 30);
    c.fillStyle = "#091a2e98";
    for (let i = -width / 2 + 28; i < width / 2 - 26; i += 20)
      for (let j = -h / 2 + 29; j < h / 2 - 18; j += 20) c.fillRect(i, j, 2.5, 2.5);
  });
}
export function meter(v: Studio, x: number, y: number, title: string, reading: string, color = jade, z = 12, width = 191) {
  moduleBody(v, x, y, width, 119, z, 49);
  v.text([x, y + 36, z + 5], title, 16, "#d4ebfc", width - 42);
  v.screen([x, y - 1, z + 6], width - 30, 46, reading, color);
  v.front([x, y - 43, z + 5], c => {
    for (let i = -4; i <= 4; i++) {
      c.fillStyle = "#020d15";
      c.fillRect(i * 6, -6, 3, 10);
    }
  });
}
export function resistor(v: Studio, x: number, y: number, z: number, width = 89) {
  v.cylinder(x, y, width, 17, ["#6e5124", "#d9c08c", "#fff8cd", "#e6c88e", "#926b44"], false, z);
  for (const side of [-1, 1]) v.cylinder(x + side * (width / 2 - 4), y, 11, 20, steel, false, z);
  v.text([x, y, z + 18], "R", 23, "#482913");
}

// Only highlight a conductive branch. No animated markers traverse gaps,
// insulating plates or the sensing leads of an ideal voltmeter.
export function pulse(v: Studio, a: Point, b: Point, phase: number | null, color = amber) {
  if (phase === null) v.arrow(lerp(a, b, 0.32), lerp(a, b, 0.68), color);
  else {
    const p = lerp(a, b, phase);
    v.glow(p, 21, color, 0.7);
    dot(v, p, 4, "#fffbda");
  }
}
export function dialGauge(v: Studio, center: Point, r: number, fraction: number, label: string, color = cyan) {
  v.front(center, c => {
    disc(c, r + 5, "#071220");
    disc(c, r, ramp(c.createLinearGradient(-r, -r, r, r), steel));
    disc(c, r * 0.9, ramp(c.createLinearGradient(0, -r, 0, r), ["#0d243a", "#132f44", "#07111e"]));
    for (let i = 0; i <= 36; i++) {
      c.save();
      c.rotate((i / 36 - 0.5) * Math.PI * 1.45);
      c.fillStyle = i % 6 === 0 ? color : "#89a5ba";
      c.fillRect(-1, -r * 0.82, i % 6 === 0 ? 2.6 : 1.6, r * (i % 6 === 0 ? 0.15 : 0.08));
      c.restore();
    }
    c.save();
    c.rotate((fraction - 0.5) * Math.PI * 1.45);
    c.fillStyle = amber;
    c.beginPath();
    c.moveTo(-3, 11);
    c.lineTo(0, -r * 0.75);
    c.lineTo(3, 11);
    c.fill();
    c.restore();
    disc(c, 6, "#162436", "#d9bd8f", 2);
  });
  v.text([center[0], center[1] - r * 0.52, center[2]], label, 14, "#e7f7ff", r * 0.92);
}
