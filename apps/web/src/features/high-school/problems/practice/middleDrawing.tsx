import type { Activity } from "./activity";
import { arrow, box, dot, label, line, path, type Tone } from "../plates/plateKit";

export { arrow, box, dot, label, line, path };
export const num = (n:number, digits=2) => (Math.abs(n)<.5*10**-digits?0:n).toFixed(digits);
export const opt = (label:string,hint:string,correct?:true) => ({label,hint,correct});
export const knowledge = (title:string, law:string, condition:string, application:string) => ({title,law,condition,application});
type Point = readonly [number,number];

export function trace(point:(u:number)=>Point, end:number, tone:Tone="signal", dashed=false, count=64) {
  const coordinates=Array.from({length:count+1},(_,i)=>{
    const [x,y]=point(i*end/count);
    return (i?"L":"M")+num(x)+" "+num(y);
  });
  return path(coordinates.join(" "),tone,dashed);
}
export function axes(left:number,bottom:number,right:number,top:number,xLabel:string,yLabel:string) {
  return <>{arrow(left,bottom,right,bottom,"muted")}{arrow(left,bottom,left,top,"muted")}
    {label(right,bottom+17,xLabel,"end")}{label(left+4,top+2,yLabel,"start")}</>;
}
export function activity(prompt:string,options:Activity["options"],control:string,stops:Activity["stops"],
  concept:Activity["concept"],frame:Activity["frame"]):Activity {
  return {prompt,options,control,stops,concept,frame};
}
