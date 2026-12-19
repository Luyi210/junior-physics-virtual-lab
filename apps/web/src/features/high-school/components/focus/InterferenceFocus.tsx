import { memo, useEffect, useRef, useState, type PointerEvent } from "react";
import { Ruler } from "lucide-react";
import { simulateHighSchoolExperiment, wavelengthToVisibleHex, type HighSchoolSeries } from "@physics-lab/physics/high-school";
import { Dial, FocusStage, Illustration, type FocusProps } from "./FocusStage";
import type { ManualMeasurementRecord } from "../../experiments/useManualMeasurements";
import { formatMeasurement } from "../../experiments/workbench";
import { fringeSpacingMm } from "../../experiments/measurementPresentation";

interface Exposure {
  points: HighSchoolSeries["points"];
  wavelength: number;
  separation: number;
  distance: number;
  spacing: number;
  probe: number;
}

// Resample only the display. Both exposures use the same physical screen (±20 mm).
const Screen = memo(function Screen({ points, wavelength }: Pick<Exposure, "points" | "wavelength">) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, points.length, 1);
    ctx.fillStyle = wavelengthToVisibleHex(wavelength);
    points.forEach(({ y }, i) => {
      ctx.globalAlpha = y;
      ctx.fillRect(i, 0, 1, 1);
    });
  }, [points, wavelength]);
  return <canvas ref={canvas} width={points.length} height="1" aria-hidden="true" />;
});

function ExposureStrip({ exposure, records, pinned }: { exposure: Exposure; records: ManualMeasurementRecord[]; pinned?: boolean }) {
  const last = records.slice().reverse().find(record => record.manual.kind === "double-slit-positions" &&
    record.parameters.slitSeparationMm === exposure.separation &&
    record.parameters.wavelengthNm === exposure.wavelength && record.parameters.screenDistance === exposure.distance);
  return <div className="hf-strip">
    <div className="hf-caption">
      <span>{pinned ? "参照" : "当前"} · {exposure.wavelength} nm · d = {exposure.separation} mm · L = {exposure.distance} m</span>
      <b>≈ {fringeSpacingMm(exposure.spacing)} mm</b>
    </div>
    <div className="hf-film">
      <Screen points={exposure.points} wavelength={exposure.wavelength} />
      <i style={{ left: `${(exposure.probe + 20) * 2.5}%` }} />
      {last && [last.manual.readings.leftPositionMm, last.manual.readings.rightPositionMm].map((x, index) =>
        <span key={index} className="hf-mark" style={{ left: `${(x + 20) * 2.5}%` }}>{index ? "B" : "A"}</span>)}
    </div>
    {last && <small>最近一次手动读尺 · A {last.manual.readings.leftPositionMm} mm，B {last.manual.readings.rightPositionMm} mm，跨 {last.manual.readings.intervalCount} 个间隔</small>}
  </div>;
}

function PhaseDisplay({ phase, intensity }: { phase: number; intensity: number }) {
  const wave = (offset: number) => Array.from({ length: 181 }, (_, i) => {
    const y = 33 - 22 * Math.sin(i / 30 * Math.PI * 2 + offset);
    return `${i === 0 ? "M" : "L"}${i * 2},${y.toFixed(2)}`;
  }).join(" ");
  return <div className="hf-phase">
    <svg viewBox="0 0 240 66" role="img" aria-label="探针处两束光的电场振动，时间放慢示意">
      <path d="M0 33H240" stroke="#526779"/>
      <g className="hf-oscillation" fill="none" strokeWidth="2.6">
        <path d={wave(0)} stroke="#64e5ee"/>
        <path d={wave(phase)} stroke="#ffba70" strokeDasharray="5 3"/>
      </g>
    </svg>
    <div>探针处两路振动<br/><b>相对光强 {(intensity * 100).toFixed(2)}%</b></div>
  </div>;
}

export function InterferenceFocus({ parameters: p, simulation, onChange, onMeasure, records }: FocusProps & { onMeasure: () => void; records: ManualMeasurementRecord[] }) {
  const s = simulation.state;
  const [reference, setReference] = useState<Exposure | null>(null);
  const current = {
    points: simulation.series[0].points, wavelength: p.wavelengthNm, separation: p.slitSeparationMm,
    distance: p.screenDistance, spacing: s.fringeSpacing, probe: p.screenPositionMm,
  };
  const sameControls = reference && reference.wavelength === current.wavelength && reference.distance === current.distance;
  function moveProbe(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const offset = Math.min(1, Math.max(0, (event.clientX - left) / width));
    const position = Math.round((offset * 40 - 20) * 100) / 100;
    if (position !== p.screenPositionMm) onChange({ screenPositionMm: position });
  }
  return <FocusStage question="缝距加倍，亮纹会挤得更近吗？"
    scene={<>
      <div className="hf-probe" onPointerDown={event => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        moveProbe(event);
      }} onPointerMove={event => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) moveProbe(event);
      }}>
        {reference && <ExposureStrip exposure={reference} records={records} pinned />}
        <ExposureStrip exposure={current} records={records}/>
        <div className="hf-ruler">{[-20,-15,-10,-5,0,5,10,15,20].map(value => <span key={value}>{value}</span>)}</div>
      </div>
      <Dial name="拖动光屏探针" value={p.screenPositionMm} unit="mm" min={-20} max={20} step={.01}
        onChange={screenPositionMm => onChange({ screenPositionMm })} />
      <Illustration caption="振动为慢放示意，光强取决于相位差">
        <PhaseDisplay phase={s.phaseDifference} intensity={s.intensity} />
      </Illustration>
    </>}
    action={<button type="button" onClick={onMeasure}><Ruler size={16} />手动量条纹</button>}
    explanation={reference ? `当前近轴间距是参照的 ${formatMeasurement(current.spacing / reference.spacing)} 倍。` +
      (sameControls ? "波长和屏距相同，条纹间距与缝距成反比。" : "波长或屏距也变了，恢复相同条件再比较缝距的影响。")
      : "点按或拖动光屏，观察两路振动叠加。光程差为波长的整数倍时出现亮纹，半整数倍时出现暗纹。"}>
    <div className="hf-buttons">
      <button type="button" className="hf-primary" onClick={() => {
        const baseline = simulateHighSchoolExperiment("double-slit", { ...p, slitSeparationMm: .25 });
        setReference({ ...current, separation: .25, spacing: baseline.state.fringeSpacing, points: baseline.series[0].points });
        onChange({ slitSeparationMm: .5 });
      }}>对照 0.25 和 0.50 mm</button>
      <button type="button" onClick={() => setReference(current)}>保留当前</button>
    </div>
    {reference && <div className="hf-reference">参照线固定在 {reference.probe} mm
      <button type="button" onClick={() => setReference(null)}>清除参照</button></div>}
    <Dial name="缝间距 d" value={p.slitSeparationMm} unit="mm" min={.1} max={.5} step={.01}
      onChange={slitSeparationMm => onChange({ slitSeparationMm })} />
    <Dial name="波长 λ" value={p.wavelengthNm} unit="nm" min={400} max={700} step={1}
      onChange={wavelengthNm => onChange({ wavelengthNm })} />
    <Dial name="屏距 L" value={p.screenDistance} unit="m" min={.5} max={3} step={.05}
      onChange={screenDistance => onChange({ screenDistance })} />
    <div className="hf-readout">
      <div><span>近轴间距 λL/d</span><b>{fringeSpacingMm(s.fringeSpacing)} mm</b></div>
      <div><span>探针光程差</span><b>{formatMeasurement(s.pathDifference / s.wavelength)} λ</b></div>
    </div>
  </FocusStage>;
}
