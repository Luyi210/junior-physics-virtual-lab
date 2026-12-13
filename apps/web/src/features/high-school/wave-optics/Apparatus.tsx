import { wavelengthToVisibleHex } from "@physics-lab/physics/high-school/electricityOptics";
import { polarized, reflective, thicknessNm, type OpticalSettings, type WaveKind } from "@physics-lab/physics/high-school/waveOptics";

interface Props { id: WaveKind; p: OpticalSettings; x: number }

function FilmSection({id, p, x}: Props) {
  // Horizontal section of the two glass surfaces, or top-to-bottom for the soap film.
  const extent = id === "newton" ? 3.6 : id === "film" ? 12 : 24;
  const start = id === "newton" ? -extent : 0;
  const scale = id === "newton" ? 0.009 : id === "film" ? 0.019 : 0.011;
  const u = 16 + (x-start)/(extent-start)*328;
  const top = (mm:number) => 88 - scale * thicknessNm(id,p,mm);
  const surface = Array.from({length:81}, (_,i)=> (16+i*4.1) + "," + top(start+i*(extent-start)/80)).join(" ");
  return <>
    {id !== "film" && <><polygon points={"16,8 344,8 "+surface.split(" ").reverse().join(" ")} fill="#70cbff" opacity=".17" />
      <rect x="16" y="88" width="328" height="10" fill="#70cbff" opacity=".25"/></>}
    {id === "film" && <polygon points={"16,88 344,88 " + surface.split(" ").reverse().join(" ")} fill="#4eb5cc" opacity=".45"/>}
    <polyline points={surface} stroke="#a4dcfa" fill="none" strokeWidth="1.5"/>
    <path d="M16 88H344" stroke="#aadcf6" strokeWidth="1.5"/>
    <g stroke="currentColor" strokeWidth="2" fill="none">
      <path d={"M"+u+" 2V88"} strokeDasharray="4 3"/>
      <path d={"M"+(u-6)+" "+top(x)+"V4l-4 5m4 -5l4 5 M"+(u+6)+" 88V4l-4 5m4 -5l4 5"}/>
    </g>
    <circle cx={u} cy={top(x)} r="3" fill="#fff"/>
    <text x={u > 180 ? 28 : 332} textAnchor={u > 180 ? "start" : "end"} y="32" fill="#d0edff">{id === "film" ? "肥皂膜" : "空气层"} · {thicknessNm(id,p,x).toFixed(1)} nm</text>
  </>;
}

function Stops({id, p}: Props) {
  const double = id === "double-slit";
  const count = double ? 2 : id === "grating" ? p.slitCount : 1;
  const period = p.spacingMm * (double ? 98 : 54);
  const opening = double ? 3 : count === 1 ? p.widthMm * 142 : period*p.duty;
  const color = wavelengthToVisibleHex(p.wavelengthNm);
  const target = double ? 240 + p.distanceM * 32 : 325;
  return <>
    <rect x="12" y="12" width="89" height="80" fill={color} opacity=".12"/>
    {Array.from({length:6},(_,i)=><path key={i} d={"M"+(20+i*14)+" 12v80"} stroke={color} opacity=".82"/>)}
    <rect x="101" y="3" width="8" height="98" fill="#8cacc3"/>
    {Array.from({length:count},(_,i)=>{
      const y = 52 + (i-(count-1)/2) * period;
      const spread = count > 1 ? 32 : Math.min(47, 6 / p.widthMm);
      return <g key={i}>
        <rect x="100" y={y-opening/2} width="10" height={opening} fill={color}/>
        <path d={"M109 "+y+" L"+target+" "+(52-spread)+"v"+2*spread+"Z"} fill={color} opacity={0.22 / Math.sqrt(count)}/>
        <path d={"M109 "+y+" L"+target+" 52"} stroke={color} opacity=".86" />
      </g>;
    })}
    {!double && <ellipse cx="208" cy="52" rx="6" ry="50" fill="#81d4ff" fillOpacity=".22" stroke="#9cc7db"/>}
    <path d={"M"+target+" 3v98"} stroke="#c7dae7" strokeWidth="5"/>
    <circle cx={target} cy="52" r="5" fill={color}/>
  </>;
}

export function Apparatus(props:Props) {
  const {id, p} = props;
  const axis = polarized(id);
  const caption = id === "film" ? "上缘 → 下缘 · 膜厚放大" : reflective(id) ? "反射截面 · 厚度放大" :
    axis ? "透光轴方向" : id === "double-slit" ? "双缝 → 观察屏" : "孔缝 → 透镜 → 焦平面";
  const axes = id === "three" ? [0, p.angleDeg, 90] : [0, p.angleDeg];
  return <div className="wo-apparatus">
    <div className="wo-key"><span>装置示意</span><span>{caption}</span></div>
    <svg viewBox="0 0 360 104" aria-hidden="true" style={{color:p.rgb ? "#fff4c2" : wavelengthToVisibleHex(p.wavelengthNm)}}>
      {axis ? axes.map((degree,i) => <g key={i} transform={"translate("+(180+(i-(axes.length-1)/2)*116)+" 52)"}>
        <circle r="42" fill="#163852" stroke="#76abc7" />
        <path d="M-42 0H42M0-42V42" stroke="#50788e" strokeDasharray="2 4"/>
        <path d="M-41 0H41" transform={"rotate("+ -degree +")"} stroke={i===1 ? "#ffc572" : "#74e4f4"} strokeWidth="4"/>
      </g>) : reflective(id) ? <FilmSection {...props}/> : <Stops {...props}/>}
    </svg>
  </div>;
}
