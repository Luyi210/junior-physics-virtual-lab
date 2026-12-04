import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import catalog from "./gaokao-source/catalog.json";
import { chargedTrack, launchDelay, meetTime } from "./gaokaoSceneModels";

const particles = [
  { id: "a", mass: 1, delay: 0, color: "#bca4ff" },
  { id: "b", mass: 1.7, delay: launchDelay, color: "#ffd184" }
];

function screenPoint(time: number, mass: number) {
  const [x, y] = chargedTrack(time, mass);
  return [19 + x * 149, 53 - y * 149];
}

// Both particles have the same constant speed. The fraction of model time
// elapsed along either path is also the fraction of its arc length travelled.
const tracks = particles.map(particle => {
  const duration = meetTime - particle.delay;
  const path = Array.from({ length: 513 }, (_, i) => {
    const [x, y] = screenPoint(duration * i / 512, particle.mass);
    return (i === 0 ? "M" : "L") + x.toFixed(2) + " " + y.toFixed(2);
  }).join(" ");
  return { ...particle, path, duration };
});

function ParticlePreview() {
  const [time, setTime] = useState(meetTime);
  const [replay, setReplay] = useState(0);
  const preview = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = preview.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches && replay === 0) return;
    let animation = 0;
    let start: number | undefined;
    function frame(now: number) {
      start ??= now;
      const progress = Math.min(1, (now - start) / 4800);
      setTime(progress * meetTime);
      if (progress < 1) animation = requestAnimationFrame(frame);
    }
    function finish() { cancelAnimationFrame(animation); setTime(meetTime); }
    function watchMotion(event: MediaQueryListEvent) { if (event.matches) { observer.disconnect(); finish(); } }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      animation = requestAnimationFrame(frame);
    });
    observer.observe(element);
    reduced.addEventListener("change", watchMotion);
    return () => { observer.disconnect(); cancelAnimationFrame(animation); reduced.removeEventListener("change", watchMotion); };
  }, [replay]);

  return <div ref={preview} className="gk-portal-figure">
    <div className="gk-portal-figure-head">
      <span>山东卷 · 分区磁场中的双粒子</span>
      <button type="button" aria-label="重播双粒子轨迹预览" title="重播双粒子轨迹预览" onClick={() => setReplay(value => value + 1)}><RotateCcw size={15}/></button>
    </div>
    <svg viewBox="0 0 400 119" role="img" aria-label="粒子 a 与粒子 b 先后从原点出发，分别沿半圆轨迹穿过两个磁区，最终同向相遇。">
      <path d="M12 53H386" className="gk-portal-boundary"/>
      <text x="390" y="21" textAnchor="end">Ⅲ · 12B</text><text x="390" y="107" textAnchor="end">Ⅱ · 5B</text>
      {tracks.map(({ id, color, path, mass, delay, duration }) => {
        const elapsed = Math.max(0, time - delay);
        const [x, y] = screenPoint(elapsed, mass);
        return <g key={id} fill="none">
          <path d={path} stroke={color} opacity=".17" strokeWidth="1.3"/>
          <path d={path} stroke={color} strokeWidth="2.1" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - elapsed / duration}/>
          {time >= delay && <g stroke={color}>
            <circle cx={x} cy={y} r={id === "a" ? 6.5 : 3.8} fill="#152237" strokeWidth="1.7"/>
            <circle cx={x} cy={y} r="1.7" fill={color}/>
          </g>}
        </g>;
      })}
      <text x="13" y="70">O</text>
    </svg>
    <div className="gk-portal-legend"><span>粒子 a</span><span>粒子 b</span></div>
  </div>;
}

export function GaokaoBankEntrance() {
  return <section className="gk-portal" aria-labelledby="gk-portal-heading">
    <div className="gk-portal-head"><h2 id="gk-portal-heading">高考压轴题动态讲解</h2><span>{catalog.length} 组题</span></div>
    <ParticlePreview/>
    <div className="gk-portal-links">
      <Link to="/high-school/problems/gaokao">进入题库<ArrowRight size={17} aria-hidden="true"/></Link>
      <Link to="/high-school/problems/gaokao?q=6">看这道例题<ArrowUpRight size={16} aria-hidden="true"/></Link>
    </div>
  </section>;
}
