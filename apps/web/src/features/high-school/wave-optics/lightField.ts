import { wavelengthToVisibleHex } from "@physics-lab/physics/high-school/electricityOptics";
import { intensityAt, radial, rgbLines, type OpticalSettings, type WaveKind } from "@physics-lab/physics/high-school/waveOptics";
import { lessons } from "./lessons";

// One physical rasterizer for the projected instrument surface and the measurement screen.
export function paintField(ctx: CanvasRenderingContext2D, id: WaveKind, p: OpticalSettings, boost: boolean) {
  const {width:w, height:h} = ctx.canvas;
  const image = ctx.createImageData(w, h);
  const pixels = new Uint32Array(image.data.buffer);
  const [lo, hi] = lessons[id].window;
  const color = Number.parseInt(wavelengthToVisibleHex(p.wavelengthNm).slice(1), 16);
  const gamma = boost ? 0.29 : 0.5;
  const vertical = id === "film";
  const circular = radial(id);
  const size = vertical ? h : w;
  const count = circular ? Math.min(2048, w * 2) : size;
  const maxRadius = Math.hypot(w, h) / 2;
  const palette = new Uint8ClampedArray(4 * count);
  const lookup = new Uint32Array(palette.buffer);
  for (let i = 0; i < count; i++) {
    const x = circular ? maxRadius * i / (count - 1) * (hi - lo) / w : lo + (hi - lo) * (i + 0.5) / size;
    const v = p.rgb ? 0 : intensityAt(id, p, x) ** gamma;
    for (let c = 0; c < 3; c++) {
      const channel = p.rgb ? 255 * intensityAt(id, p, x, rgbLines[c]) ** gamma : v * ((color >> (16 - 8 * c)) & 255);
      palette[4 * i + c] = [3, 7, 16][c]! + channel * 0.97;
    }
    palette[4 * i + 3] = 255;
  }
  for (let j = 0; j < h; j++) {
    if (vertical) pixels.fill(lookup[j]!, j * w, (j + 1) * w);
    else if (!circular) pixels.set(lookup, j * w);
    else {
      const y2 = (j + 0.5 - h / 2) ** 2;
      for (let i = 0; i < w; i++) {
        const radius = Math.sqrt((i + 0.5 - w / 2) ** 2 + y2);
        pixels[j * w + i] = lookup[Math.round(radius / maxRadius * (count - 1))]!;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
