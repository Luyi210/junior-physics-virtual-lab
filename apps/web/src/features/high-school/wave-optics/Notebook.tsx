import { Download, RotateCcw, X } from "lucide-react";
import { characteristic, polarized, reading, type OpticalSettings } from "@physics-lab/physics/high-school/waveOptics";
import { describe, lessons, pct } from "./lessons";
import { displaySlitSpacing } from "../experiments/measurementPresentation";
import type { Topic } from "./topics";

export interface Note { topic: Topic; position: number; settings: OpticalSettings }

export function measure(note: Note) {
  const {topic: {id}, settings:p} = note;
  const value = characteristic(id, p);
  if (polarized(id)) return pct(value);
  if (id === "double-slit") return displaySlitSpacing(value) + " mm";
  return value.toFixed(3) + (id === "newton" ? " mm²" : " mm");
}

function fields(note: Note) {
  const {topic, settings:p, position} = note;
  const {id} = topic;
  return [topic.title, describe(id, p), position.toFixed(2) + (polarized(id) ? "°" : " mm"),
    pct(reading(id, p, position)), (p.rgb ? "绿光 535 nm · " : "") + lessons[id].measure, measure(note)];
}

function download(notes: Note[]) {
  const rows = [["实验", "条件", "探针坐标或角度", "相对光强", "特征量", "计算值"], ...notes.map(fields)];
  const csv = rows.map(row => row.map(s => '"' + s.replaceAll('"', '""') + '"').join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], {type:"text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "波动光学实验记录.csv";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Notebook({notes, restore, remove}: {notes:Note[]; restore:(note:Note)=>void; remove:(index:number)=>void}) {
  return <section className="wo-log" id="hs-evidence" aria-labelledby="wo-notes">
    <div className="wo-row"><h2 id="wo-notes">实验记录 · {notes.length}</h2>
      <button type="button" disabled={!notes.length} onClick={()=>download(notes)}><Download size={15}/>导出 CSV</button></div>
    <p>记录可在专区内跨实验查看。刷新或离开专区后清空，请及时导出。</p>
    {notes.map((note, i) => {
      const [title, params, probe, light, metric, value] = fields(note);
      return <div key={notes.length-i} className="wo-note">
        <div><strong>{title}　{probe}　{light}</strong><p>{params} · {metric} {value}</p></div>
        <button type="button" onClick={()=>restore(note)}><RotateCcw size={15}/>复现</button>
        <button type="button" aria-label={"删除记录 "+(notes.length-i)} onClick={()=>remove(i)}><X size={16}/></button>
      </div>;
    })}
  </section>;
}
