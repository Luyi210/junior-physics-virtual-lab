import { JuniorBench } from "../bench/JuniorBench";
import { action, dial } from "../bench/controls";
import { liquidScale } from "../bench/models/measurement";
import { useHarnessStore } from "../../assistant/harnessStore";
import { useState, useEffect } from "react";
import { calculateDensity, analyzeMeasurementError, analyzeInvariantEvidence } from "@physics-lab/physics";
import { publishApparatusSnapshot } from "../../assistant/tutorialBridge";
import { LabFrame, InteractionCue, ResultCell, EvidenceVerdict } from "../shared/ScienceLabPrimitives";
import { Scale, ArrowRight, Eye, Save, Activity, ClipboardList } from "lucide-react";
import { type EyePosition } from "./DensityLab";

const liquidDensitySamples = {
  alcohol: { label: "酒精样品", density: .8, color: "#9acbd5" },
  water: { label: "清水样品", density: 1, color: "#55b9df" },
  brine: { label: "盐水样品", density: 1.2, color: "#80d4dd" }
} as const;

type LiquidDensityKey = keyof typeof liquidDensitySamples;

interface LiquidDensityEvidence { id: number; liquid: string; initialTotal: number; remainingTotal: number; volume: number; density: number; }

const RESERVE_VOLUME_ML = 40;

export function LiquidDensityLab() {
  const recordHarness = useHarnessStore((state) => state.record);
  const [liquidKey, setLiquidKey] = useState<LiquidDensityKey>();
  const [targetVolume, setTargetVolume] = useState(100);
  const [filled, setFilled] = useState(false);
  const [initialTotalReading, setInitialTotalReading] = useState<number>();
  const [transferred, setTransferred] = useState(false);
  const [eyePosition, setEyePosition] = useState<EyePosition>("high");
  const [volumeRead, setVolumeRead] = useState<number>();
  const [remainingTotalReading, setRemainingTotalReading] = useState<number>();
  const [calculated, setCalculated] = useState(false);
  const [evidence, setEvidence] = useState<LiquidDensityEvidence[]>([]);
  const [errorTrials, setErrorTrials] = useState<string[]>([]);
  const emptyMass = 50;
  const liquid = liquidKey ? liquidDensitySamples[liquidKey] : undefined;
  const initialBeakerVolume = targetVolume + RESERVE_VOLUME_ML;
  const pouredLiquidMass = liquid ? liquid.density * targetVolume : 0;
  const currentBeakerVolume = !filled ? 0 : transferred ? RESERVE_VOLUME_ML : initialBeakerVolume;
  const beakerContainsLiquid = currentBeakerVolume > 0;
  const currentBeakerMass = emptyMass + (liquid ? liquid.density * currentBeakerVolume : 0);
  const initialMeasured = initialTotalReading !== undefined;
  const remainingMeasured = remainingTotalReading !== undefined;
  const measuredLiquidMass = initialTotalReading !== undefined && remainingTotalReading !== undefined ? initialTotalReading - remainingTotalReading : undefined;
  const visibleVolume = targetVolume + (eyePosition === "high" ? 2 : eyePosition === "low" ? -2 : 0);
  const measuredDensity = volumeRead && measuredLiquidMass !== undefined ? calculateDensity(measuredLiquidMass, volumeRead) : undefined;
  const complete = calculated && measuredDensity !== undefined;
  const errorAnalysisComplete = errorTrials.includes("residue") && errorTrials.includes("parallax");
  const retainedVolume = targetVolume * .95;
  const residueDensity = liquid ? calculateDensity(pouredLiquidMass, retainedVolume) : 0;
  const parallaxDensity = liquid ? calculateDensity(pouredLiquidMass, targetVolume + 2) : 0;
  const residueError = liquid ? analyzeMeasurementError(residueDensity, liquid.density) : undefined;
  const parallaxError = liquid ? analyzeMeasurementError(parallaxDensity, liquid.density) : undefined;
  const currentLiquidEvidence = liquid ? evidence.filter((row) => row.liquid === liquid.label) : [];
  const densityRepeatability = analyzeInvariantEvidence(currentLiquidEvidence.map((row) => row.density), .02, 2);
  const stage = !liquid ? 0 : !filled ? 1 : !initialMeasured ? 2 : !transferred || volumeRead === undefined ? 3 : !remainingMeasured ? 4 : !calculated ? 5 : 6;
  const resetRun = (next?: LiquidDensityKey) => { setLiquidKey(next); setFilled(false); setInitialTotalReading(undefined); setTransferred(false); setEyePosition("high"); setVolumeRead(undefined); setRemainingTotalReading(undefined); setCalculated(false); setErrorTrials([]); };
  const save = () => {
    if (!liquid || !complete || initialTotalReading === undefined || remainingTotalReading === undefined || volumeRead === undefined || measuredDensity === undefined || evidence.some((row) => row.liquid === liquid.label && row.volume === volumeRead)) return;
    const row = { id: Date.now(), liquid: liquid.label, initialTotal: initialTotalReading, remainingTotal: remainingTotalReading, volume: volumeRead, density: measuredDensity };
    setEvidence((items) => [row, ...items.filter((item) => item.liquid !== row.liquid || item.volume !== row.volume)].slice(0, 8));
    recordHarness("configuration.changed", { experiment: "measurement-liquid-density", control: "保存液体密度", value: `${row.liquid}/${row.density.toFixed(2)}g/cm³` });
  };
  useEffect(() => {
    const issues = densityRepeatability.stable ? [] : !liquid ? ["先选择一种待测液体。"] : !filled ? ["向烧杯加入适量待测液体（略多于拟倒出体积）。"] : !initialMeasured ? ["先称量烧杯和待测液体的总质量m₁。"] : !transferred ? ["把烧杯中的一部分液体倒入量筒（不必倒空，避免挂壁残留误差）。"] : volumeRead === undefined ? [eyePosition === "level" ? "记录量筒中倒出液体的体积V。" : "调整视线与凹液面最低处相平。"] : !remainingMeasured ? ["称量烧杯和剩余液体的总质量m₂。"] : !calculated ? ["计算倒出液体质量m₁−m₂，再除以体积V。"] : ["保存本组后，选择同一种液体的另一个倒出体积重新完整测量（也可选做下方误差对比诊断）。"];
    publishApparatusSnapshot({ module: "measurement-liquid-density", capturedAt: new Date().toISOString(), origin: liquid ? "learner" : "system", controls: [
      { id: "liquid", label: "待测液体", value: liquid?.label ?? "未选择", source: "control" }, { id: "target-volume", label: "倒出体积", value: targetVolume, unit: "mL", source: "control" }, { id: "eye", label: "量筒读数视线", value: eyePosition === "level" ? "平视" : eyePosition === "high" ? "俯视" : "仰视", source: "control" }
    ], apparatus: [
      { id: "filled", label: "烧杯当前有液体", value: beakerContainsLiquid, source: "apparatus" }, { id: "initial-measured", label: "倒出前总质量m₁已测", value: initialMeasured, source: "apparatus" }, { id: "transferred", label: "部分液体已倒入量筒", value: transferred, source: "apparatus" }, { id: "remaining-measured", label: "剩余总质量m₂已测", value: remainingMeasured, source: "apparatus" }
    ], readings: [
      { id: "m1", label: "倒出前烧杯和液体总质量m₁", value: initialTotalReading ?? null, unit: "g", source: "reading" }, { id: "m2", label: "倒出后烧杯和剩余液体总质量m₂", value: remainingTotalReading ?? null, unit: "g", source: "reading" }, { id: "current-balance", label: "天平当前示数", value: filled && (initialMeasured || remainingMeasured) ? currentBeakerMass : null, unit: "g", source: "reading" }, { id: "volume", label: "量筒内液体体积V", value: volumeRead ?? null, unit: "mL", source: "reading" }, { id: "density", label: "液体密度", value: complete ? measuredDensity ?? null : null, unit: "g/cm³", source: "reading" }
    ], derived: [
      { id: "formula", label: "剩余质量差量法", value: "ρ=(m₁−m₂)/V", source: "model" }, { id: "transfer-boundary", label: "烧杯内挂壁液膜随剩余液体计入m₂，消除残留体积偏小误差", value: true, source: "model" },
      { id: "error-analysis", label: "错误方案与视差误差已对比", value: errorAnalysisComplete, source: "model" },
      { id: "repeatability", label: "不同倒出体积测得密度稳定", value: densityRepeatability.stable, source: "model" }
    ], validity: { ready: densityRepeatability.stable, issues } });
  }, [beakerContainsLiquid, calculated, complete, currentBeakerMass, densityRepeatability.stable, errorAnalysisComplete, eyePosition, filled, initialMeasured, initialTotalReading, liquid, measuredDensity, remainingMeasured, remainingTotalReading, targetVolume, transferred, volumeRead]);
  return <LabFrame field="measurement" experiment="measurement-liquid-density"
    bench={
      <JuniorBench
        id="measurement-liquid-density"
        title="剩余法测密度"
        draw={(s) =>
          liquidScale(s, {
            liquid: liquid?.color,
            beakerVolume: currentBeakerVolume,
            amount: transferred ? targetVolume : 0,
            eye: eyePosition,
            step: !transferred ? stage : volumeRead === undefined ? 4 : 5
          })
        }
        hint={
          !liquid ? "选一种液体，先称烧杯和液体的总质量。" : "平视量筒读出倒出的体积。两次称量相减，烧杯和剩余液体的质量都会消去。"
        }
        readings={[
          ["倒出前", initialTotalReading === undefined ? "待称量" : initialTotalReading.toFixed(1) + " g"],
          ["倒出后", remainingTotalReading === undefined ? "待称量" : remainingTotalReading.toFixed(1) + " g"],
          complete
            ? ["密度", measuredDensity!.toFixed(2) + " g/cm³"]
            : ["量筒", volumeRead === undefined ? "待读数" : volumeRead + " mL"]
        ]}
        controls={
          !liquid
            ? (Object.keys(liquidDensitySamples) as LiquidDensityKey[]).map((k) =>
                action(liquidDensitySamples[k].label, () => resetRun(k))
              )
            : [
                !filled
                  ? action("向烧杯加液", () => setFilled(true))
                  : !initialMeasured
                    ? action("称总质量", () => setInitialTotalReading(currentBeakerMass))
                    : !transferred
                      ? action("倒入量筒", () => {
                          setTransferred(true);
                          setVolumeRead(undefined);
                          setRemainingTotalReading(undefined);
                          setCalculated(false);
                        })
                      : volumeRead === undefined
                        ? eyePosition !== "level"
                          ? action("调整至平视", () => setEyePosition("level"))
                          : action("读取体积", () => setVolumeRead(targetVolume))
                        : !remainingMeasured
                          ? action("称剩余质量", () => setRemainingTotalReading(currentBeakerMass))
                          : !calculated
                            ? action("计算密度", () => setCalculated(true))
                            : action(
                                "保存结果",
                                save,
                                evidence.some((r) => r.liquid === liquid.label && r.volume === volumeRead)
                              ),
                ...(!filled ? [dial("拟倒出体积", targetVolume, 80, 120, 20, "mL", setTargetVolume, "up")] : []),
                action("另选液体", () => resetRun())
              ]
        }
      />
    }
    eyebrow="LIQUID DENSITY LINE / 液体密度测量线（标准剩余法）" title="先称总质量 m₁，倒出一部分测 V，再称剩余总质量 m₂" description="采用课标标准的剩余质量法：先测烧杯和待测液体总质量 m₁，将一部分液体倒入量筒并平视读取体积 V，再测烧杯和剩余液体总质量 m₂。烧杯壁残留液体始终留在杯中计入 m₂，从原理上消除挂壁残留误差，最后按 ρ=(m₁−m₂)/V 计算。" running={transferred} onToggle={() => { if (!transferred) { setTransferred(true); setVolumeRead(undefined); setRemainingTotalReading(undefined); setCalculated(false); } else { setTransferred(false); setVolumeRead(undefined); setRemainingTotalReading(undefined); setCalculated(false); } }} playLabel="倒出部分液体入量筒" runningLabel="倒回烧杯重新操作" actionDisabled={!initialMeasured} disabledLabel="请先装液并称量总质量 m₁">
    <div className="liquid-density-selector"><section><span><b>01</b>待测液体</span><div>{(Object.keys(liquidDensitySamples) as LiquidDensityKey[]).map((key) => <button className={liquidKey === key ? "active" : ""} onClick={() => resetRun(key)} key={key}><i style={{background:liquidDensitySamples[key].color}}/><strong>{liquidDensitySamples[key].label}</strong><small>密度未知</small></button>)}</div></section><section><span><b>02</b>拟倒出体积</span><div>{[80,100,120].map((value) => <button className={targetVolume===value?"active":""} disabled={filled} onClick={()=>setTargetVolume(value)} key={value}>{value} mL</button>)}</div></section><section><span><b>03</b>防残留原理</span><strong>m液 = 倒出前 m₁ − 剩余 m₂</strong><small>不必倒干烧杯，挂壁液膜不造成体积亏损。</small></section></div>
    <div className={`liquid-density-sim stage-${stage} ${transferred?"transferred":""}`} style={{"--liquid-density-color":liquid?.color??"#55b9df"} as React.CSSProperties}>
      <div className="liquid-density-procedure">{["选液体", "烧杯装液", "称总质量m₁", "倒出部分读V", "称剩余m₂", "差量计算", "保存证据"].map((label,index)=><span className={index<stage?"done":index===stage?"active":""} key={label}><b>{index<stage?"✓":index+1}</b>{label}</span>)}</div>
      <div className="liquid-balance-station"><div className="liquid-digital-balance"><Scale size={25}/><span className={`liquid-beaker-on-scale ${beakerContainsLiquid?"filled":""}`}><i style={{height:!filled?"0%":transferred?"28%":"78%"}}/></span><output aria-label="天平当前示数">{!filled||(!initialMeasured&&!remainingMeasured)?"— — g":transferred&&!remainingMeasured?"等待称剩余 m₂":`${currentBeakerMass.toFixed(1)} g`}</output><small>{transferred?"烧杯保留剩余液体，放回天平测 m₂":"天平当前示数"}</small></div><div><button disabled={!liquid||filled} onClick={()=>setFilled(true)}>向烧杯加入液体</button><button disabled={!filled||transferred||initialMeasured} onClick={()=>setInitialTotalReading(currentBeakerMass)}>称量总质量 m₁</button><button disabled={!transferred||remainingMeasured} onClick={()=>setRemainingTotalReading(currentBeakerMass)}>称量剩余总质量 m₂</button></div></div>
      <div className="liquid-transfer-path"><span className={`transfer-beaker ${transferred?"pouring":""}`} aria-hidden="true"><i style={{height:!filled?"0%":transferred?"24%":"68%"}}/></span><ArrowRight size={24}/><small>倒出部分液体 · {transferred?`已倒出 ${targetVolume} mL（杯内留有余液）`:filled?"等待倒出部分至量筒":"尚未装液"}</small></div>
      <div className="liquid-cylinder-station"><div className="liquid-density-cylinder"><span style={{height:transferred?`${6+targetVolume/160*87}%`:"0%"}}/>{Array.from({length:17},(_,index)=><i className={index%4===0?"major":""} style={{bottom:`${6+index*5.4375}%`}} key={index}>{index%4===0?<em style={{position:"absolute",right:"14px",bottom:"-5px",fontSize:"10px",fontStyle:"normal"}}>{index*10}</em>:null}</i>)}<b>{transferred?`量筒液面约 ${visibleVolume.toFixed(0)} mL`:"空量筒 (0–160 mL)"}</b></div></div>
      <div className={`liquid-eye-console eye-${eyePosition}`}><Eye size={25}/><span><small>{eyePosition==="level"?"视线与凹液面最低处相平":eyePosition==="high"?"当前俯视，读数会偏大":"当前仰视，读数会偏小"}</small><strong>{transferred?`可见读数约 ${visibleVolume.toFixed(0)} mL`:"等待部分液体倒入量筒"}</strong></span><div><button onClick={()=>setEyePosition("high")}>俯视</button><button className={eyePosition==="level"?"active":""} onClick={()=>setEyePosition("level")}>平视</button><button onClick={()=>setEyePosition("low")}>仰视</button></div><button disabled={!transferred||eyePosition!=="level"||volumeRead!==undefined} onClick={()=>{setVolumeRead(targetVolume);recordHarness("configuration.changed",{experiment:"measurement-liquid-density",control:"量筒体积V",value:targetVolume,unit:"mL"});}}>{volumeRead!==undefined?`V 已记录 ${volumeRead} mL`:"记录液体体积 V"}</button></div>
      <div className={`liquid-density-result ${complete?"complete":""}`}><small>{complete?"MEASUREMENT COMPLETE":`CURRENT STEP 0${stage+1}`}</small><strong>{complete&&measuredDensity!==undefined?`${measuredDensity.toFixed(2)} g/cm³`:"— —"}</strong><span>{volumeRead!==undefined&&remainingMeasured?`(${initialTotalReading?.toFixed(1)}−${remainingTotalReading?.toFixed(1)})÷${volumeRead}`:"ρ=(m₁−m₂)/V"}</span></div>
      {!liquid&&<InteractionCue text="先选择一种待测液体，采用标准剩余质量法测量"/>}
    </div>
    <div className="liquid-density-calculation"><ResultCell label="倒出前总质量 m₁" value={initialTotalReading!==undefined?`${initialTotalReading.toFixed(1)} g`:"等待称量 m₁"} pending={!initialMeasured}/><ResultCell label="剩余总质量 m₂" value={remainingTotalReading!==undefined?`${remainingTotalReading.toFixed(1)} g`:"等待称量 m₂"} pending={!remainingMeasured}/><ResultCell label="倒出液体质量 m₁−m₂" value={measuredLiquidMass!==undefined?`${measuredLiquidMass.toFixed(1)} g`:"等待质量差"} pending={!remainingMeasured}/><ResultCell label="量筒体积 V" value={volumeRead!==undefined?`${volumeRead} mL`:"等待平视读数"} pending={volumeRead===undefined}/><button disabled={!remainingMeasured||volumeRead===undefined||calculated} onClick={()=>setCalculated(true)}>{calculated?"密度计算完成":"代入差量公式"}</button><button disabled={!complete||Boolean(liquid&&volumeRead!==undefined&&evidence.some(row=>row.liquid===liquid.label&&row.volume===volumeRead))} onClick={save}><Save size={15}/>保存本次结果</button></div>
    <section className="measurement-error-lab"><header><span><Activity size={17}/><b>错误方案与视差误差对比（选做诊断）</b></span><small>对比为什么不能“先测空杯再全部倒入量筒”</small></header><div><button className={errorTrials.includes("residue")?"done":""} disabled={!complete||!liquid} onClick={()=>{setErrorTrials(items=>items.includes("residue")?items:[...items,"residue"]);recordHarness("configuration.changed",{experiment:"measurement-liquid-density",control:"烧杯残留误差演练",value:residueDensity,unit:"g/cm³"});}}><span><b>若先测空杯再全倒（挂壁残留 5%）</b><em>量筒实得体积偏小，导致密度偏大</em></span><strong>{residueError?`${residueDensity.toFixed(2)} g/cm³ · 偏高 ${Math.abs(residueError.percentError).toFixed(1)}%`:"完成计算后可对比"}</strong></button><button className={errorTrials.includes("parallax")?"done":""} disabled={!complete||!liquid} onClick={()=>{setErrorTrials(items=>items.includes("parallax")?items:[...items,"parallax"]);recordHarness("configuration.changed",{experiment:"measurement-liquid-density",control:"俯视量筒误差演练",value:parallaxDensity,unit:"g/cm³"});}}><span><b>俯视使体积多读 2 mL</b><em>质量差不变，分母偏大导致密度偏小</em></span><strong>{parallaxError?`${parallaxDensity.toFixed(2)} g/cm³ · 偏低 ${Math.abs(parallaxError.percentError).toFixed(1)}%`:"完成计算后可对比"}</strong></button></div></section>
    <div className={`liquid-density-evidence ${evidence.length?"":"empty"}`}><header><span><ClipboardList size={17}/><b>液体密度测量记录</b></span><small>{liquid?`${liquid.label}复测 ${currentLiquidEvidence.length}/2 组`:"选择液体后用两个倒出体积复测"}</small></header>{evidence.length?<div><b>液体</b><b>m₁/g</b><b>m₂/g</b><b>m液/g</b><b>V/mL</b><b>ρ/(g/cm³)</b>{evidence.map(row=><div className="liquid-density-row" key={row.id}><strong>{row.liquid}</strong><span>{row.initialTotal.toFixed(1)}</span><span>{row.remainingTotal.toFixed(1)}</span><span>{(row.initialTotal-row.remainingTotal).toFixed(1)}</span><span>{row.volume}</span><strong>{row.density.toFixed(2)}</strong></div>)}</div>:<p>完成第一组后，保持同一种液体，选择另一个倒出体积重新测量验证密度不变。</p>}</div>
    {currentLiquidEvidence.length>0&&<EvidenceVerdict valid={densityRepeatability.stable} title={densityRepeatability.stable?"不同倒出体积得到的密度稳定":"还需要第二个不同倒出体积的独立测量"} detail={densityRepeatability.stable?`两组密度平均值 ${densityRepeatability.meanValue?.toFixed(2)} g/cm³，最大相对偏差 ${((densityRepeatability.maxRelativeDeviation??0)*100).toFixed(2)}%。`:"重新选择同一种液体与另一个倒出体积，完整重复称总质量 m₁、倒出部分读 V 与称剩余质量 m₂。"}/>}
  </LabFrame>;
}
