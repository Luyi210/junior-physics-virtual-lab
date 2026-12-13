import { useId, type CSSProperties } from "react";
import { wavelengthToVisibleHex } from "@physics-lab/physics/high-school";
import { formatMeasurement } from "../../experiments/workbench";
import { Dial, FocusStage, Illustration, type FocusProps } from "./FocusStage";

function Phototube({ simulation, parameters: p }: FocusProps) {
  const glass = useId();
  const metal = useId();
  const s = simulation.state;
  const wavelength = 299792.458 / p.frequencyTHz;
  const band = wavelength < 380 ? "紫外" : wavelength > 750 ? "红外" : "可见";
  const color = band === "可见" ? wavelengthToVisibleHex(wavelength) : band === "红外" ? "#ff7959" : "#b497ff";
  const lit = p.opticalPowerMilliwatts > 0;
  const collecting = s.current > 0;
  const status = !lit ? "光源关闭" : !s.emitting ? "无电子逸出" : collecting ? "有电子到达收集极" : "电子折返，电流为零";
  // Only illustrate representative trajectories. The model's collection fraction sets the meter.
  const count = s.emitting ? 4 + Math.round(p.opticalPowerMilliwatts * 2) : 0;
  const arrivals = collecting ? Math.max(1, Math.round(s.collectionFraction * count)) : 0;
  return <svg viewBox="0 0 680 245" className="hf-tube" role="img" aria-label={status}>
    <defs>
      <linearGradient id={glass} x2="0" y2="1">
        <stop stopColor="#7dc9ed" stopOpacity=".36"/><stop offset=".19" stopColor="#38779d" stopOpacity=".18"/>
        <stop offset=".75" stopColor="#072239" stopOpacity=".55"/><stop offset="1" stopColor="#87d1ee" stopOpacity=".28"/>
      </linearGradient>
      <linearGradient id={metal}>
        <stop stopColor="#536e89"/><stop offset=".7" stopColor="#e2f5ff"/><stop offset="1" stopColor="#85a4bf"/>
      </linearGradient>
    </defs>
    <path d="M105 125H23V210H195M485 210H657V125H550" fill="none" stroke="#7097b5" strokeWidth="3"/>
    <rect x="49" y="53" width="582" height="129" rx="64" fill={`url(#${glass})`} stroke="#76a5be" strokeWidth="2"/>
    <path d="M90 65H545" stroke="#bfedff" strokeWidth="3" opacity=".4"/>
    <path d="M68 129Q67 83 107 74M580 169Q615 160 614 115" stroke="#a6def5" strokeWidth="4" fill="none" opacity=".42"/>
    <rect x="105" y="75" width="22" height="87" rx="5" fill={`url(#${metal})`}/>
    <rect x="550" y="75" width="22" height="87" rx="5" fill={`url(#${metal})`}/>
    {lit && <g stroke={color} opacity={.42 + .58 * p.opticalPowerMilliwatts / 5}>
      <path d="M260 6L128 94V134L300 6Z" fill={color} opacity=".19" />
      {[0,1,2].map(index => <path key={index} d={`M${260+index*20} 6L128 ${94+index*20}`}
        strokeWidth="3.5" strokeDasharray="13 12" className="hf-photons"/>)}
    </g>}
    {Array.from({length:count}, (_, i) => {
      const returns = i >= arrivals && p.collectorVoltage < 0;
      const distance = returns ? 418 * Math.min(.94, s.stoppingVoltage / Math.abs(p.collectorVoltage)) * (.35 + .6 * (i+1)/count) : 418;
      if (!returns && i >= arrivals) return null;
      const style = { "--flight": `${distance}px`, animationDelay: `-${i * .37 + .13}s`,
        animationDuration: `${(returns ? 2.5 : 1.6) + (i%3)*.19}s` } as CSSProperties;
      return <g key={i} transform={`translate(130 ${81 + (i*23 % 54)})`}>
        <g className={returns ? "hf-return" : "hf-arrive"} style={style}>
          <circle r="8.5" fill="#51dfff" opacity=".2"/><circle r="4.3" fill="#9bfafa"/>
        </g>
      </g>;
    })}
    <g fill="#e3f4ff" fontSize="21">
      <text x="44" y="34">光阴极</text>
      <text x="526" y="34">收集极</text>
      <text x="326" y="30" fill={lit ? color : "#bbcbd7"}>{lit ? band + "光" : "关灯"}</text>
    </g>
    <rect x="195" y="190" width="290" height="42" rx="9" fill="#102537" stroke="#40718a"/>
    <text textAnchor="middle" x="340" y="218" fontSize="23" fill="#8bf4e8">U = {p.collectorVoltage} V</text>
    <text textAnchor="middle" x="340" y="166" fontSize="20" fill="#f0f8ff">{status}</text>
  </svg>;
}

function CurrentCurve({ simulation }: FocusProps) {
  const s = simulation.state;
  const points = simulation.series.find(series => series.key === "current")!.points;
  const x = (voltage: number) => 216 + 38 * voltage;
  const ceiling = s.saturationCurrent > 0 ? Math.ceil(s.saturationCurrent * 1e6 / 50) * 50 : 50;
  const y = (current: number) => 68 - 58 * (current * 1e6) / ceiling;
  return <div className="hf-current">
    <svg viewBox="0 0 435 96" role="img" aria-label="收集电流随电压变化的曲线，圆点为当前工作点">
      <path d="M26 68H406 M216 7V71" stroke="#728fa3" fill="none"/>
      <polyline points={points.map(point => x(point.x) + "," + y(point.y)).join(" ")} fill="none" stroke="#67dded" strokeWidth="2.5" />
      {s.emitting === 1 && <path d={`M${x(-s.stoppingVoltage)} 9V68`} stroke="#ffba70" strokeDasharray="4 4"/>}
      <circle cx={x(s.collectorVoltage)} cy={y(s.current)} r="5" stroke="#fff" fill="#ffad65" strokeWidth="2"/>
      <g fontSize="16" fill="#bfdaeb" textAnchor="middle">
        <text x="26" y="19" textAnchor="start">{ceiling} μA</text>
        <text x="26" y="89">−5 V</text><text x="216" y="89">0</text><text x="406" y="89">5 V</text>
      </g>
    </svg>
    <div>收集电流<br/><b>{formatMeasurement(s.current * 1e6)} μA</b></div>
  </div>;
}

export function PhotoelectricFocus(props: FocusProps) {
  const { simulation, parameters: p, onChange } = props;
  const s = simulation.state;
  // Choose one metal throughout. Both frequencies lie on the actual 10 THz control grid.
  const low = Math.floor(s.thresholdFrequencyTHz / 10) * 10 - 80;
  const high = Math.ceil(s.thresholdFrequencyTHz / 10) * 10 + 160;
  const lowLight = { frequencyTHz: low, collectorVoltage: 1, opticalPowerMilliwatts: 1 };
  const brightLight = { ...lowLight, opticalPowerMilliwatts: 5 };
  const above = { ...brightLight, frequencyTHz: high };
  const cases = [
    { label: "低频弱光", patch: lowLight },
    { label: "低频强光", patch: brightLight },
    { label: "高频强光", patch: above },
    { label: "高频反压", patch: { ...above, collectorVoltage: -1 } },
  ];
  const explanation = !p.opticalPowerMilliwatts ? "光源已关闭。打开光源再判断能否发射电子。" :
    !s.emitting ? "单个光子的能量未超过逸出功。仅增加光功率会增加光子数，无法越过阈频。" :
    !s.current ? "光电子仍在逸出。反向电压的绝对值达到或超过遏止电压，收集电流降为零。" :
    "光子能量超过逸出功，部分电子到达收集极。试着把电压调到橙色虚线处，观察电流。";
  return <FocusStage question="电流为零，金属就没有放出电子吗？"
    scene={<Illustration caption="光束与电子为慢放示意，电流按稳态模型计算">
      <Phototube {...props} />
      <CurrentCurve {...props} />
    </Illustration>}
    explanation={explanation}>
    <div className="hf-label">同一金属 · 逸出功 {p.workFunctionEv} eV · 阈频 {s.thresholdFrequencyTHz.toFixed(1)} THz</div>
    <div className="hf-buttons">
      {cases.map(({label,patch}) => <button type="button" key={label} aria-pressed={Object.entries(patch).every(([key,value]) => p[key] === value)}
        onClick={() => onChange(patch)}>{label}</button>)}
    </div>
    <Dial name="光频率" min={100} max={1500} step={10} value={p.frequencyTHz} unit="THz"
      onChange={frequencyTHz => onChange({ frequencyTHz })}/>
    <Dial name="入射功率" min={0} max={5} step={.1} value={p.opticalPowerMilliwatts} unit="mW"
      onChange={opticalPowerMilliwatts => onChange({ opticalPowerMilliwatts })}/>
    <Dial name="收集电压" min={-5} max={5} step={.1} value={p.collectorVoltage} unit="V"
      onChange={collectorVoltage => onChange({ collectorVoltage })}/>
    <div className="hf-readout">
      <div><span>单光子能量</span><b>{s.photonEnergyEv.toFixed(3)} eV</b></div>
      <div><span>遏止电压大小</span><b>{s.emitting ? s.stoppingVoltage.toFixed(3) + " V" : "无出射电子"}</b></div>
    </div>
  </FocusStage>;
}
