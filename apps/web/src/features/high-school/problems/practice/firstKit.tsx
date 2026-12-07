import type { ReactNode } from "react";
import type { Activity } from "./activity";
import { arrow, dot, label, line, path, type Tone } from "../plates/plateKit";

export const fmt = (x: number, digits = 2) => Number(x.toFixed(digits)).toString();
export const yes = (label: string, hint: string) => ({ label, hint, correct: true as const });
export const no = (label: string, hint: string) => ({ label, hint });
export const lesson = (prompt: string, options: Activity["options"], control: string, stops: Activity["stops"],
  frame: Activity["frame"], title: string, law: string, condition: string, application: string): Activity =>
  ({ prompt, options, control, stops, frame, concept: { title, law, condition, application } });
export const show = (drawing: ReactNode, reading: string, why: string) => ({ drawing, reading, why });
export function ring(x:number,y:number,r:number,tone:Tone="structure") {
  return <circle cx={x} cy={y} r={r} fill="none" stroke={`var(--plate-${tone})`} strokeWidth="1.7"/>;
}
export function bar(y:number,value:number,max:number,name:string,tone:Tone="signal") {
  const x=100+165*Math.min(1,Math.max(0,value/max));
  return <>{label(91,y+4,name,"end",tone)}{line(100,y,265,y,"muted",true)}
    {line(100,y,x,y,tone)}{dot(x,y,4,tone)}{label(274,y+4,fmt(value),"start",tone)}</>;
}
export function trace(f:(t:number)=>readonly[number,number],end:number,tone:Tone="signal",dashed=false) {
  const points=Array.from({length:65},(_,i)=>f(i/64*end).map(n=>n.toFixed(2)).join(","));
  return path("M"+points.join(" L"),tone,dashed);
}
export function axes(x:number,y:number,xMax:number,yTop:number,xt:string,yt:string) {
  return <>{arrow(x,y,xMax,y,"muted")}{arrow(x,y,x,yTop,"muted")}
    {label(xMax,y+16,xt,"end")}{label(x+5,yTop+4,yt,"start")}</>;
}
