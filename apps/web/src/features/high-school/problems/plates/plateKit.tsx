import type { ReactNode } from "react";

export type Tone = "structure" | "signal" | "force" | "second" | "muted";
export interface PlateCue {
  block: number;
  symbol: string;
  description: string;
  x: number;
  y: number;
  drawing?: ReactNode;
}
export interface DerivationPlate {
  title: string;
  drawing: ReactNode;
  cues: readonly PlateCue[];
}
export function plate(title: string, drawing: ReactNode, ...cues: PlateCue[]): DerivationPlate {
  return { title, drawing, cues };
}
export function cue(block: number, symbol: string, description: string, x: number, y: number, drawing?: ReactNode): PlateCue {
  return { block, symbol, description, x, y, drawing };
}

const ink = (tone: Tone) => `var(--plate-${tone})`;
export function line(x1: number, y1: number, x2: number, y2: number, tone: Tone = "structure", dashed = false) {
  return <line {...{x1,y1,x2,y2}} stroke={ink(tone)} strokeWidth={1.8} strokeDasharray={dashed ? "4 3" : undefined}/>;
}
export function path(d: string, tone: Tone = "structure", dashed = false) {
  return <path d={d} fill="none" stroke={ink(tone)} strokeWidth={1.8} strokeDasharray={dashed ? "4 3" : undefined}/>;
}
export function arrow(x1: number, y1: number, x2: number, y2: number, tone: Tone = "signal") {
  const angle = Math.atan2(y2-y1, x2-x1) * 180/Math.PI;
  const head = Math.min(6.5, Math.hypot(y2-y1, x2-x1)*.45);
  if (!head) return null;
  return <g stroke={ink(tone)} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line {...{x1,y1,x2,y2}}/><path transform={`translate(${x2} ${y2}) rotate(${angle})`} d={`M${-head} ${-head*.5} L0 0 L${-head} ${head*.5}`}/>
  </g>;
}
export function label(x: number, y: number, text: string, anchor: "start"|"middle"|"end" = "middle", tone: Tone = "structure") {
  return <text x={x} y={y} textAnchor={anchor} fill={ink(tone)}>{text}</text>;
}
export function dot(x: number, y: number, r = 4, tone: Tone = "signal") {
  return <circle cx={x} cy={y} r={r} fill={ink(tone)}/>;
}
export function box(x: number, y: number, w: number, h: number, tone: Tone = "structure") {
  return <rect x={x} y={y} width={w} height={h} rx="2" stroke={ink(tone)} fill={ink(tone)} fillOpacity=".13" strokeWidth="1.7"/>;
}
export function dimension(x1: number, y1: number, x2: number, y2: number, text: string, tone: Tone = "signal") {
  const length = Math.hypot(x2-x1,y2-y1) || 1;
  const nx = -(y2-y1)/length, ny = (x2-x1)/length;
  const midX = (x1+x2)/2, midY = (y1+y2)/2;
  const vertical = Math.abs(y2-y1) > Math.abs(x2-x1);
  return <g>{line(x1,y1,x2,y2,tone)}
    {line(x1-3*nx,y1-3*ny,x1+3*nx,y1+3*ny,tone)}{line(x2-3*nx,y2-3*ny,x2+3*nx,y2+3*ny,tone)}
    {label(midX + (vertical ? 5 : 0),midY + (vertical ? 4 : -5),text,vertical ? "start" : "middle",tone)}
  </g>;
}
