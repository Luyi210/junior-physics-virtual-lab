import { useMemo, useState } from "react";
import { evaluateProblem, formatQuantity, splitProvidedAnswer, type ParsedProblem } from "./problemVisualization";
import "./TrustedAnswerCheck.css";

type Imported = Extract<ParsedProblem, { status: "matched" }>;
interface Reading { label: string; unit: string; value: number; why: string }

// Accept explicitly named final quantities with units. Derivations and other
// answer formats remain readable as supplied and can be entered by hand.
const quantities: Record<string, string> = {
  "落地时间 T": "落地时间|飞行时间|T|t", "水平射程 R": "水平射程|射程|R",
  "伸长量 ΔL": "伸长量|ΔL|Δl", "平衡时的弹力 F": "弹力|拉力|F", "弹簧总长 L": "弹簧总长|总长|L"
};
const unitScale: Record<string, number> = { s: 1, ms: .001, m: 1, cm: .01, mm: .001, N: 1 };
export function suppliedReading(answer: string, label: string, unit: string) {
  const aliases = quantities[label];
  const units = unit === "s" ? "ms|s" : unit === "N" ? "N" : "cm|mm|m";
  const pattern = new RegExp(`(?:^|[\\s,，;；、。:：)）])(?:${aliases})\\s*(?:=|≈|为|是)\\s*(\\d+(?:\\.\\d+)?|\\.\\d+)\\s*(${units})(?=$|[\\s,，;；、。)）])`, "gu");
  const matches = Array.from(answer.normalize("NFKC").matchAll(pattern));
  if (matches.length !== 1) return;
  return { raw: matches[0][1], unit: matches[0][2] };
}

function readings({ kind, parameters }: Imported): Reading[] {
  if (kind === "projectile") {
    const { flightTime, range, vx } = evaluateProblem(kind, parameters, 0);
    return [
      { label: "落地时间 T", unit: "s", value: flightTime, why: "球第一次到达地面时 y = 0。将原题的高度和竖直初速度代入 y = h₀ + v₀ᵧt − gt²/2，可得到飞行时间。" },
      { label: "水平射程 R", unit: "m", value: range, why: `落地时的水平位移 R = vₓT。原题中 vₓ ≈ ${formatQuantity(vx, 3)} m/s，T ≈ ${formatQuantity(flightTime, 3)} s。` }
    ];
  }
  const spring = evaluateProblem(kind, parameters);
  return [
    { label: "伸长量 ΔL", unit: "cm", value: 100 * spring.extension, why: "静止时 kΔL = mg。图中 ΔL 从弹簧原长的末端量到挂上重物后的末端。" },
    { label: "平衡时的弹力 F", unit: "N", value: spring.force, why: "重物静止，向上的弹力与向下的重力大小相等，F = mg。代入时质量用 kg。" },
    { label: "弹簧总长 L", unit: "cm", value: 100 * spring.length, why: "平衡时 L = L₀ + ΔL。总长从悬点开始量，伸长量从原长末端开始量。" }
  ];
}

export function compareReference(raw: string, modelValue: number) {
  const input = raw.normalize("NFKC").trim();
  if (!/^(?:\d{1,12}(?:\.\d{1,8})?|\.\d{1,8})$/u.test(input)) return null;
  const digits = input.split(".")[1]?.length ?? 0;
  // Compare at the written precision, so 0.6 and 0.60 have distinct meanings.
  const scale = 10 ** digits;
  const rounded = Math.round((modelValue + Number.EPSILON * Math.max(1, modelValue)) * scale) / scale;
  return { matches: Number(input) === rounded, digits, rounded: rounded.toFixed(digits) };
}

export function TrustedAnswerCheck({ problem, modified, onShowScene }: { problem: Imported; modified: boolean; onShowScene: () => void }) {
  const options = useMemo(() => readings(problem), [problem]);
  const { answer } = useMemo(() => splitProvidedAnswer(problem.original), [problem.original]);
  const provided = useMemo(() => options.map(option => suppliedReading(answer, option.label, option.unit)), [options, answer]);
  const first = Math.max(0, provided.findIndex(Boolean));
  const [index, setIndex] = useState(first);
  const [input, setInput] = useState(provided[first]?.raw ?? "");
  const [submitted, setSubmitted] = useState(Boolean(provided[first]));
  const target = options[index];
  const unit = provided[index]?.unit ?? target.unit;
  const result = submitted ? compareReference(input, target.value * unitScale[target.unit] / unitScale[unit]) : null;
  const scene = problem.kind === "projectile" ? "落地点" : "平衡位置";
  return <details className="hs-answer-check" open={answer ? true : undefined}>
    <summary>用自己的参考答案对照</summary>
    <p>按原题条件核算，g = {problem.parameters.gravity ?? 9.8} m/s²。{modified && "当前已调整模型参数，核对时仍使用原题数值。"}</p>
    {answer && <p>你提供的答案：{answer}</p>}
    <form onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
      <label>所求量<select value={index} onChange={event => { const i = Number(event.target.value); setIndex(i); setInput(provided[i]?.raw ?? ""); setSubmitted(Boolean(provided[i])); }}>
        {options.map((item, i) => <option key={item.label} value={i}>{item.label}</option>)}
      </select></label>
      <label>参考答案（{unit}）<input value={input} inputMode="decimal" maxLength={21} onChange={event => { setInput(event.target.value); setSubmitted(false); }}/></label>
      <button type="submit">核对数值</button>
    </form>
    {submitted && <div role="status">{result ? <>
      <strong>{result.matches ? "与参考答案一致" : "与参考答案有差异"}</strong>
      <p>{target.why} 按你输入的精度{result.digits ? `保留 ${result.digits} 位小数` : "取整"}，模型结果为 {result.rounded} {unit}。</p>
      <button onClick={onShowScene} type="button">{modified ? "恢复原题并查看" : "在图中查看"}{scene}</button>
    </> : <p>请输入以 {unit} 为单位的非负数值，最多保留 8 位小数。</p>}</div>}
  </details>;
}
