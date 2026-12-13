import { memo, useEffect, useId, useRef, type PointerEvent } from "react";
import { wavelengthToVisibleHex } from "@physics-lab/physics/high-school/electricityOptics";
import { intensityAt, radial, reading, rgbLines, transmission, type OpticalSettings, type WaveKind } from "@physics-lab/physics/high-school/waveOptics";
import { lessons, pct } from "./lessons";

interface Frame { id: WaveKind; settings: OpticalSettings }
interface Probe { position: number; onMove: (value: number) => void }

function drag(e: PointerEvent, move: () => void) {
  if (!e.isPrimary || (e.type === "pointermove" && !e.currentTarget.hasPointerCapture(e.pointerId))) return;
  if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
  move();
}

function axisDrag(e: PointerEvent, id: WaveKind, move: Probe["onMove"], vertical = false) {
  drag(e, () => {
    const box = e.currentTarget.getBoundingClientRect();
    const fraction = vertical ? (e.clientY - box.top) / box.height : (e.clientX - box.left) / box.width;
    const [lo, hi] = lessons[id].window;
    move(lo + Math.max(0, Math.min(1, fraction)) * (hi - lo));
  });
}

// Render in physical screen coordinates. One lookup table per frame suffices
// even for the circular aperture. The probe is a separate, non-raster layer.
const LightField = memo(function LightField({ id, settings: p, boost }: Frame & { boost: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext("2d", { alpha: false });
    if (!ctx) return;
    function paint() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2, 1600 / Math.max(1, element.clientWidth));
      const w = Math.round(element.clientWidth * ratio), h = Math.round(element.clientHeight * ratio);
      if (!w || !h || !ctx) return;
      if (element.width !== w || element.height !== h) { element.width = w; element.height = h; }
      const image = ctx.createImageData(w, h);
      const pixels = new Uint32Array(image.data.buffer);
      const [lo, hi] = lessons[id].window;
      const color = Number.parseInt(wavelengthToVisibleHex(p.wavelengthNm).slice(1), 16);
      const gamma = boost ? 0.29 : 0.5;
      const vertical = id === "film";
      const circular = radial(id);
      const size = vertical ? h : w;
      const count = circular ? 2048 : size;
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
    paint();
    let width = element.clientWidth, height = element.clientHeight;
    const observer = new ResizeObserver(() => {
      if (width === element.clientWidth && height === element.clientHeight) return;
      width = element.clientWidth;
      height = element.clientHeight;
      paint();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [id, p, boost]);
  return <canvas ref={canvas} aria-hidden="true" />;
});

export function Screen({id, settings, position, onMove, boost}: Frame & Probe & {boost: boolean}) {
  const vertical = id === "film";
  const [lo, hi] = lessons[id].window;
  const cursor = (position - lo) / (hi - lo) * 100 + "%";
  const track = (event: PointerEvent) => axisDrag(event, id, onMove, vertical);
  return <div className={"wo-screen" + (vertical ? " wo-vertical" : "")}
    role="img" aria-label="观察屏，可在下方移动探针测量相对光强" onPointerDown={track} onPointerMove={track}>
    <LightField id={id} settings={settings} boost={boost} />
    <div className="wo-reticle" style={vertical ? {top: cursor} : {left: cursor}}><i /></div>
    <span className="wo-glass">{vertical ? "↓ 沿竖直方向探测" : "↔ 拖动探针"}</span>
    <span className="wo-scale">{vertical ? "y" : "x"} = {position.toFixed(2)} mm</span>
  </div>;
}

export function Polarimeter({id, settings: p, onMove}: Frame & Pick<Probe, "onMove">) {
  const ref = useRef<SVGSVGElement>(null);
  const name = useId().replaceAll(":", "");
  const three = id === "three";
  const angles = three ? [0, p.angleDeg, 90] : [0, p.angleDeg];
  const xs = three ? [104, 320, 536] : [168, 472];
  function rotate(e: PointerEvent) {
    drag(e, () => {
      const matrix = ref.current?.getScreenCTM();
      if (!matrix) return;
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
      const dx = point.x - xs[1]!, dy = 145 - point.y;
      if (Math.hypot(dx, dy) > 9) onMove(Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 180) % 180));
    });
  }
  return <svg className="wo-polar" viewBox="0 0 640 306" ref={ref} role="img" aria-label="各偏振片正视图，拖动金色透光轴可旋转">
    <defs>
      <radialGradient id={name + "light"}><stop stopColor="#efffff"/><stop offset=".54" stopColor="#64ebff"/><stop offset="1" stopColor="#1e7bd5"/></radialGradient>
      <linearGradient id={name + "metal"} x2=".6" y2=".9"><stop stopColor="#aec9d9"/><stop offset=".45" stopColor="#1a3044"/><stop offset=".74" stopColor="#3e5f77"/><stop offset="1" stopColor="#98b5c5"/></linearGradient>
    </defs>
    {angles.map((deg, i) => {
      const fraction = transmission(angles.slice(0, i + 1));
      const active = i === 1;
      const tint = active ? "#ffd391" : "#a5efff";
      return <g key={i} transform={"translate(" + xs[i] + " 145)"} textAnchor="middle" fill="#e4f4ff">
        {i > 0 && <path d="M -118 0 h20 m-6 -6 l6 6 -6 6" stroke="#81cddc" fill="none" strokeWidth="2" />}
        <text y="-105" fontSize="21" fill={tint}>{i === 0 ? "起偏片" : three && i === 1 ? "中间片" : "检偏片"} · {deg}°</text>
        <circle r="82" fill={"url(#" + name + "metal)"}/><circle r="76" fill="#061325"/>
        <circle r="66" fill={"url(#" + name + "light)"} opacity={Math.sqrt(2 * fraction)}/>
        {Array.from({length:36},(_, j) => <path key={j} transform={"rotate(" + j*10 + ")"} d={j%9 ? "M70 0h4" : "M67 0h8"} stroke={tint} />)}
        <g transform={"rotate(" + -deg + ")"} stroke={tint} strokeWidth="3">
          <path d="M-62 0H62" stroke="#092544" strokeWidth="6"/><path d="M-62 0H62"/>
          {active && [-1, 1].map(sign => <circle key={sign} cx={sign*63} r="10" fill="#543318"/>)}
        </g>
        <text y="119" fontSize="24" fill={tint}>{pct(fraction)}</text>
        {active && <circle className="wo-drag" r="95" fill="transparent" onPointerDown={rotate} onPointerMove={rotate}/>}
      </g>;
    })}
    <text x="320" y="297" textAnchor="middle" fontSize="18" fill="#a6bccf">拖动金色轴旋转 · 百分比相对于入射自然光</text>
  </svg>;
}

const curve = (id: WaveKind, settings: OpticalSettings, max: number) => {
  const [lo, hi] = lessons[id].window;
  return Array.from({length: 901}, (_, i) =>
    i + "," + (100 - reading(id, settings, lo + i * (hi - lo) / 900) / max * 100).toFixed(3)
  ).join(" ");
};
const Trace = memo(function Trace({id, settings, max, saved}: Frame & {max:number; saved?:boolean}) {
  const points = curve(id, settings, max);
  return <>
    {!saved && <polygon points={"0,100 " + points + " 900,100"} fill="#3ce5ec" opacity=".12"/>}
    <polyline points={points} vectorEffect="non-scaling-stroke" fill="none" stroke={saved ? "#ffc47a" : "#5ce9f0"} strokeDasharray={saved ? "5 5" : undefined} strokeWidth={saved ? 1.6 : 2} />
  </>;
});

export function Profile({id, settings, position, onMove, reference}: Frame & Probe & {reference?:OpticalSettings}) {
  const [lo, hi] = lessons[id].window;
  const max = id === "three" ? 0.125 : id === "polarizers" ? 0.5 : 1;
  const x = (position - lo) / (hi - lo) * 100;
  const y = 100 - reading(id, settings, position) / max * 100;
  const track = (e: PointerEvent) => axisDrag(e, id, onMove);
  return <div className="wo-chart" onPointerDown={track} onPointerMove={track} role="img" aria-label="光强曲线，可拖动定位读数">
    <svg viewBox="0 0 900 100" preserveAspectRatio="none">
      <Trace id={id} settings={settings} max={max} />
      {reference && max === 1 && <Trace id={id} settings={reference} max={max} saved />}
      {reference && max < 1 && <line x1={reference.angleDeg*5} x2={reference.angleDeg*5} y1="0" y2="100" stroke="#ffc47a" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeDasharray="5 4"/>}
    </svg>
    <div className="wo-marker" style={{left:x+"%"}}><i style={{top:y+"%"}}/></div>
    <span className="wo-top">{max * 100}%</span><span className="wo-bottom">0</span>
    {[0, 1, 2, 3, 4].map(n => <span key={n} style={{left:n*25+"%"}}>{Number((lo + (hi-lo)*n/4).toFixed(2))}</span>)}
  </div>;
}
