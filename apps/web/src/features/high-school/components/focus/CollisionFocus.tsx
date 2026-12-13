import { useEffect, useId, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { collisionComparison, collisionExamples } from "../flagship/CollisionModelView";
import { FIXED_TIME_STEP, formatMeasurement } from "../../experiments/workbench";
import { FocusStage, type FocusProps } from "./FocusStage";

interface CollisionProps extends FocusProps {
  running: boolean;
  onToggle: () => void;
  onReset: () => void;
  onSeek: (time: number) => void;
  speed: number;
}

// Position is the touching end of the cart. Both velocity vectors share a scale.
function Cart({ x, vector, number, color }: { x: number; vector: number; number: number; color: string }) {
  const id = useId();
  const end = vector;
  const y = number === 1 ? 84 : 58;
  return <g transform={`translate(${x} 0)`}>
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="#efffff" /><stop offset=".13" stopColor={color} />
        <stop offset=".73" stopColor={color} stopOpacity=".66" /><stop offset="1" stopColor="#173043" />
      </linearGradient>
    </defs>
    <rect x="-45" y="110" width="90" height="36" rx="6" fill={`url(#${id})`} stroke={color} />
    <path d="M-45 139H45M-33 110V101H33V110" fill="#203c52" stroke={color} strokeWidth={2} />
    {[-29, 29].map(offset => <g key={offset}>
      <circle cx={offset} cy="147" r="11" fill="#071421" stroke="#b2c6d5" strokeWidth="3" />
      <circle cx={offset} cy="147" r="4" fill={color} />
    </g>)}
    <text x="0" y="134" fill="#081b30" fontWeight="800" textAnchor="middle" fontSize="21">{number}</text>
    {Math.abs(end) > 1e-8 && <g stroke={color} fill={color}>
      <path d={`M0 ${y}h${end}`} strokeWidth="3" />
      <path transform={`translate(${end} ${y}) scale(${Math.sign(end) * Math.min(1, Math.abs(end) / 8)} 1)`} d="M0 0L-8 -5V5Z"/>
    </g>}
  </g>;
}

function Track({ parameters: p, simulation }: FocusProps) {
  const s = simulation.state;
  // A smoothly widening field of view keeps both carts moving on screen for the full run.
  const extent = Math.hypot(Math.max(p.separation * .85, .42), s.x1, s.x2);
  const position = (x: number) => 350 + 202 * x / extent;
  const left = position(s.x1) - 45;
  const right = position(s.x2) + 45;
  // Even if all kinetic energy goes to the lighter cart, its arrow fits the same scale.
  const speedBound = Math.sqrt(2 * s.initialKineticEnergy / Math.min(p.mass1, p.mass2));
  const arrowScale = 92 / Math.max(speedBound, 2);
  return <svg viewBox="0 0 700 214" className="hf-track" role="img" aria-label="碰撞导轨，箭头表示速度，向右为正，虚线框表示初始位置">
    <path d="M26 159H674V172H26ZM52 172H86V184H52ZM614 172H648V184H614Z" fill="#38526a" />
    <path d="M26 159H674M26 166H674" stroke="#9eb8c7" strokeWidth="2"/>
    <path d="M350 48V185" stroke="#798ca3" strokeDasharray="4 7"/>
    <g stroke="#7993ad" fill="none" strokeDasharray="6 5">
      <rect x={position(-p.separation/2)-90} y="110" width="90" height="36" rx="6"/>
      <rect x={position(p.separation/2)} y="110" width="90" height="36" rx="6"/>
    </g>
    <Cart x={left} number={1} vector={s.velocity1 * arrowScale} color="#64e5ee" />
    <Cart x={right} number={2} vector={s.velocity2 * arrowScale} color="#ffba70" />
    <g className="hf-velocity" fontSize="22" fontWeight="600">
      <text x="24" y="29" fill="#64e5ee">① {formatMeasurement(s.velocity1)} m/s</text>
      <text x="676" y="29" textAnchor="end" fill="#ffba70">② {formatMeasurement(s.velocity2)} m/s</text>
    </g>
    <g fontSize="18" fill="#adc2d4" textAnchor="middle">
      {[-1, 0, 1].map(t => <text key={t} x={position(extent*t)} y="201">{formatMeasurement(extent*t, 2)} m</text>)}
    </g>
  </svg>;
}

export function CollisionFocus(props: CollisionProps) {
  const { parameters: p, simulation, onChange, running, onReset, onSeek, onToggle, speed } = props;
  const s = simulation.state;
  const comparison = collisionComparison(p, s);
  const after = comparison.phase === "after";
  const [hold, setHold] = useState(true);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [saved, setSaved] = useState<{ e: number; energy: number } | null>(null);
  const lastTime = useRef(0);
  // Stop on the first real simulation tick after contact, never on a pre-impact frame.
  const contactTick = Math.floor(s.collisionTime / FIXED_TIME_STEP);
  const firstAfter = contactTick * FIXED_TIME_STEP < s.collisionTime ? contactTick + 1 : contactTick;
  const impact = firstAfter * FIXED_TIME_STEP;
  useEffect(() => {
    const crossed = lastTime.current < s.collisionTime && after;
    lastTime.current = s.time;
    if (hold && running && crossed) onSeek(impact);
  }, [after, hold, impact, running, s.collisionTime, s.time, onSeek]);

  const result = p.restitution === 1 ? "两车的总动能守恒。" :
    "部分动能转化为内能等其他形式。" + (p.restitution === 0 ? "两车碰后同速。" : "");
  const prompt = comparison.phase === "separating" ? "左车追不上右车。试试相向运动或同向追碰。" :
    comparison.phase === "outside" ? "两车会在 6 s 观察窗结束后才相遇。请缩短初始间距。" :
    `预计 ${formatMeasurement(s.collisionTime)} s 相碰。先猜一猜，再启动小车。`;
  const feedback = prediction === null ? "" : prediction === Number(p.restitution === 1) ? "预测正确。" : "再比较一下碰前和碰后的动能。";
  return <FocusStage question="动量守恒，动能也守恒吗？"
    scene={<>
      <Track {...props} />
      <div className="hf-cart-legend"><span>① {p.mass1} kg</span><span>向右为正 · 视野自动缩放</span><span>② {p.mass2} kg</span></div>
      <div className="hf-transport">
        <button type="button" className="hf-primary" onClick={onToggle}>
          {running ? <Pause size={16} /> : <Play size={16} />}
          {running ? "暂停" : s.time === 0 ? "启动小车" : s.time >= simulation.durationSeconds ? "重播" : "继续运动"}
        </button>
        <button type="button" aria-label="小车回到起点" onClick={onReset}><RotateCcw size={16} /></button>
        <input type="range" aria-label="回看双车运动" min={0} max={simulation.durationSeconds} step="any"
          value={s.time} onChange={event => onSeek(event.currentTarget.valueAsNumber)} />
        <output>{s.time.toFixed(3)} s</output>
      </div>
      <div className="hf-transport hf-keyframes">
        <label><input type="checkbox" checked={hold} onChange={event => setHold(event.target.checked)} />相碰时暂停</label>
        <button type="button" disabled={!s.collisionWithinWindow} onClick={() => onSeek((firstAfter-1)*FIXED_TIME_STEP)}>碰前一帧</button>
        <button type="button" disabled={!s.collisionWithinWindow} onClick={() => onSeek(impact)}>碰后首帧</button>
        <small>{speed}×</small>
      </div>
    </>}
    explanation={after ? feedback + "忽略外力冲量，两车总动量守恒。" + result : prompt}>
    <div className="hf-buttons">
      {collisionExamples.map(example => <button type="button" key={example.label}
        aria-pressed={Object.entries(example.patch).every(([key, value]) => p[key] === value)}
        onClick={() => onChange({ ...example.patch })}>{example.label}</button>)}
    </div>
    <div className="hf-label">恢复系数 e = {formatMeasurement(p.restitution)}</div>
    <div className="hf-buttons">
      {[0, .5, 1].map((e,i) => <button type="button" key={e} aria-pressed={p.restitution === e}
        onClick={() => { setPrediction(null); onChange({ restitution: e }); }}>{["0 · 粘合", "0.5 · 部分反弹", "1 · 弹性"][i]}</button>)}
    </div>
    <div className="hf-readout">
      <div><span>总动量 / kg·m/s</span><b>{formatMeasurement(comparison.initialMomentum)} → {after ? formatMeasurement(s.totalMomentum) : "?"}</b></div>
      <div><span>总动能 / J</span><b>{formatMeasurement(comparison.initialEnergy)} → {after ? formatMeasurement(s.kineticEnergy) : "?"}</b></div>
    </div>
    {comparison.initialEnergy > 0 && <div className="hf-energy">
      <div><span>当前动能占初始动能</span><b>{(s.kineticEnergy / comparison.initialEnergy * 100).toFixed(1)}%</b></div>
      <div aria-hidden="true"><i style={{ width: Math.min(100, s.kineticEnergy / comparison.initialEnergy * 100) + "%" }} /></div>
    </div>}
    {after ? <div className="hf-buttons">
      <button type="button" onClick={() => setSaved({e:p.restitution, energy:s.kineticEnergy})}>保留这次结果</button>
      <span>动能减少 {formatMeasurement(s.energyLoss)} J</span>
    </div> : !!s.collisionWithinWindow && <div className="hf-buttons">
      <span>预测碰后动能</span>
      {["减小", "不变"].map((label, i) => <button type="button" key={label}
        aria-pressed={prediction === i} onClick={() => setPrediction(i)}>{label}</button>)}
    </div>}
    {saved && <div className="hf-reference">同初始条件 · e = {saved.e} 时碰后动能 {formatMeasurement(saved.energy)} J
      <button type="button" onClick={() => setSaved(null)}>移除</button></div>}
  </FocusStage>;
}
