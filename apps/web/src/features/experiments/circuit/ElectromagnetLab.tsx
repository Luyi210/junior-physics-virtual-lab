import { JuniorBench } from "../bench/JuniorBench";
import { action, stops } from "../bench/controls";
import { solenoid } from "../bench/models/circuits";
import { useHarnessStore } from "../../assistant/harnessStore";
import { useState, useMemo, useEffect, useRef } from "react";
import { calculateElectromagnetExperiment, calculateElectromagnetPolarity, analyzeControlledComparison } from "@physics-lab/physics";
import { publishApparatusSnapshot } from "../../assistant/tutorialBridge";
import { LabFrame, InteractionCue, EvidenceVerdict, FactorEvidenceStatus } from "../shared/ScienceLabPrimitives";
import { BatteryCharging, Flame, RadioTower, Save, Compass, ClipboardList, RotateCcw } from "lucide-react";
import { useElectromagnetRun } from "./useElectromagnetRun";
import { electromagnetCompassOrientation } from "./electromagnetRun";

interface ElectromagnetEvidence { id: number; turns: number; current: number; core: string; nails: number; }

interface ElectromagnetPolarityEvidence { id: number; turns: number; current: number; core: string; direction: "forward" | "reverse"; rightPole: "N" | "S"; compassNorthDirection: "left" | "right"; strength: number; }

export function ElectromagnetLab() {
  const recordHarness = useHarnessStore((state) => state.record);
  const run = useElectromagnetRun();
  const { turns, current, hasIronCore, assembled, powered, poweredSeconds, tested, currentDirection, stopReason, dispatch } = run;
  const observationEnded = stopReason === "observation-end";
  const lastPowered = useRef(false);
  useEffect(() => {
    if (lastPowered.current === powered) return;
    lastPowered.current = powered;
    recordHarness("simulation.toggled", { experiment: "circuit-magnet", running: powered,
      action: powered ? "电磁铁通电" : stopReason === "overheat" ? "温升保护已断电" : observationEnded ? "60秒观察结束已断电" : "电磁铁已断电" });
  }, [powered, stopReason, observationEnded, recordHarness]);
  const [prediction, setPrediction] = useState<"turns" | "current" | "core">();
  const [evidence, setEvidence] = useState<ElectromagnetEvidence[]>([]);
  const [polarityEvidence, setPolarityEvidence] = useState<ElectromagnetPolarityEvidence[]>([]);
  const result = calculateElectromagnetExperiment(turns, current, hasIronCore, poweredSeconds);
  const polarity = calculateElectromagnetPolarity(currentDirection);
  const compass = electromagnetCompassOrientation(currentDirection);
  const magnetPair=evidence.length>=2?analyzeControlledComparison([evidence[1]!.turns,evidence[1]!.current,evidence[1]!.core],[evidence[0]!.turns,evidence[0]!.current,evidence[0]!.core],evidence[1]!.nails,evidence[0]!.nails,.001):undefined;
  const magnetComparisons=useMemo(()=>evidence.flatMap((newer,index)=>evidence.slice(index+1).map(older=>({newer,older,comparison:analyzeControlledComparison([older.turns,older.current,older.core],[newer.turns,newer.current,newer.core],older.nails,newer.nails,.001)}))),[evidence]);
  const turnsEvidence=magnetComparisons.find(({newer,older,comparison})=>comparison.valid&&comparison.changedIndexes[0]===0&&comparison.outcomeDirection===(newer.turns>older.turns?"increase":"decrease"));
  const currentEvidence=magnetComparisons.find(({newer,older,comparison})=>comparison.valid&&comparison.changedIndexes[0]===1&&comparison.outcomeDirection===(newer.current>older.current?"increase":"decrease"));
  const coreEvidence=magnetComparisons.find(({newer,older,comparison})=>comparison.valid&&comparison.changedIndexes[0]===2&&comparison.outcomeDirection===(newer.core==="铁芯"?"increase":"decrease"));
  const magnetEvidenceReady=Boolean(turnsEvidence&&currentEvidence&&coreEvidence);
  const polarityComparison=useMemo(()=>polarityEvidence.flatMap((newer,index)=>polarityEvidence.slice(index+1).map(older=>({newer,older}))).find(({newer,older})=>newer.turns===older.turns&&newer.current===older.current&&newer.core===older.core&&newer.direction!==older.direction),[polarityEvidence]);
  const polarityEvidenceReady=Boolean(polarityComparison&&polarityComparison.newer.rightPole!==polarityComparison.older.rightPole&&Math.abs(polarityComparison.newer.strength-polarityComparison.older.strength)<.001);
  const electromagnetEvidenceReady=magnetEvidenceReady&&polarityEvidenceReady;
  const currentPolarityEvidence=polarityEvidence.filter((item)=>item.turns===turns&&item.current===current&&item.core===(hasIronCore?"铁芯":"无铁芯"));
  const predictedEvidenceReady=prediction==="turns"?Boolean(turnsEvidence):prediction==="current"?Boolean(currentEvidence):prediction==="core"?Boolean(coreEvidence):false;
  const magnetConclusion=magnetEvidenceReady?{valid:true,title:"电磁铁三因素证据完整",detail:`增加匝数、增大电流和加入软铁芯三种改变均获得单变量证据支持。${predictedEvidenceReady?"你选择的预测已得到验证。":"请回顾预测并依据三条证据作出修正。"}`} : turnsEvidence&&currentEvidence?{valid:false,title:"匝数和电流证据已完成，还缺铁芯证据",detail:"保持匝数和电流不变，对比软铁芯与无铁芯。"}:turnsEvidence&&coreEvidence?{valid:false,title:"匝数和铁芯证据已完成，还缺电流证据",detail:"保持匝数和铁芯不变，只改变电流。"}:currentEvidence&&coreEvidence?{valid:false,title:"电流和铁芯证据已完成，还缺匝数证据",detail:"保持电流和铁芯不变，只改变线圈匝数。"}:!magnetPair?undefined:!magnetPair.valid?{valid:false,title:"最近两组同时改变了多个条件",detail:"匝数、电流和铁芯三项中只能改变一项，才能判断该因素对磁性的影响。"}:{valid:false,title:"已获得一条单因素证据",detail:"继续保持其余条件不变，补齐匝数、电流和铁芯三项因素。"};
  const changeTurns = (value: number) => dispatch({ type: "turns", value });
  const changeCurrent = (value: number) => dispatch({ type: "current", value });
  const changeDirection = (value: "forward" | "reverse") => dispatch({ type: "direction", value });
  const save = () => {
    if (!tested || result.overheatRisk) return;
    const row = { id: Date.now(), turns, current, core: hasIronCore ? "铁芯" : "无铁芯", nails: result.pickedNails };
    setEvidence((items) => [row, ...items.filter((item) => !(item.turns === turns && item.current === current && item.core === row.core))].slice(0, 8));
    recordHarness("configuration.changed", { experiment: "circuit-magnet", control: "保存吸钉实验", value: `${turns}匝/${current}A/${row.core}/${row.nails}枚` });
  };
  const observePolarity = () => {
    if (!assembled || !powered) return;
    const row: ElectromagnetPolarityEvidence = { id: Date.now(), turns, current, core: hasIronCore ? "铁芯" : "无铁芯", direction: currentDirection, rightPole: polarity.rightPole, compassNorthDirection: polarity.compassNorthDirection, strength: result.strengthIndex };
    setPolarityEvidence((items) => [row, ...items.filter((item) => !(item.turns === row.turns && item.current === row.current && item.core === row.core && item.direction === row.direction))].slice(0, 8));
    dispatch({ type: "pause" });
    recordHarness("configuration.changed", { experiment: "circuit-magnet", control: "小磁针判定磁极", value: `${currentDirection === "forward" ? "正接" : "反接"}/右端${row.rightPole}极/北端向${row.compassNorthDirection === "right" ? "右" : "左"}` });
  };
  useEffect(() => {
    const issues = observationEnded ? ["本轮60秒观察已结束并断电；已保存证据保留，冷却复位后可重新通电。"] : result.overheatRisk ? ["线圈温升风险较高，已自动断电，请冷却或降低电流。"] : !magnetEvidenceReady ? !assembled ? ["先把线圈和铁芯安装到测试台。"] : !powered && !tested ? ["短暂闭合开关，让线圈产生磁场。"] : !tested ? ["通电后把电磁铁移到铁钉盘上方进行吸钉测试。"] : evidence.length < 2 ? ["保存基准后，每次只改变匝数、电流或铁芯中的一项。"] : !turnsEvidence ? ["还缺匝数因素证据：固定电流和铁芯，只改变匝数。"] : !currentEvidence ? ["还缺电流因素证据：固定匝数和铁芯，只改变电流。"] : ["还缺铁芯因素证据：固定匝数和电流，对比有无软铁芯。"] : !polarityEvidenceReady ? ["保持匝数、电流和铁芯不变，分别正接、反接电源，用小磁针判定磁极。"] : [];
    publishApparatusSnapshot({ module: "circuit-magnet", capturedAt: new Date().toISOString(), origin: assembled || evidence.length ? "learner" : "system", controls: [
      { id: "turns", label: "线圈匝数", value: turns, unit: "匝", source: "control" }, { id: "current", label: "线圈电流", value: current, unit: "A", source: "control" }, { id: "core", label: "线圈内芯", value: hasIronCore ? "软铁芯" : "无铁芯", source: "control" }, { id: "direction", label: "电源接法", value: currentDirection === "forward" ? "正接" : "反接", source: "control" }, { id: "prediction", label: "增强磁性预测", value: prediction === "turns" ? "增加匝数" : prediction === "current" ? "增大电流" : prediction === "core" ? "加入铁芯" : "未选择", source: "control" }
    ], apparatus: [
      { id: "assembled", label: "电磁铁已装配", value: assembled, source: "apparatus" }, { id: "powered", label: "线圈正在通电", value: powered, source: "apparatus" }, { id: "powered-time", label: "本轮累计通电时间（暂停保留）", value: poweredSeconds, unit: "s", source: "apparatus" }, { id: "observation-ended", label: "60秒观察已结束并断电", value: observationEnded, source: "apparatus" }, { id: "overheat", label: "线圈过热风险", value: result.overheatRisk, source: "apparatus" }
    ], readings: [
      { id: "nails", label: "本次吸取快照：铁钉数量", value: tested ? result.pickedNails : null, unit: "枚", source: "reading" }, { id: "strength", label: "本次吸取快照：磁性趋势指标", value: tested ? result.strengthIndex : null, unit: "指数", source: "reading" }, { id: "right-pole", label: "通电时线圈右端磁极", value: powered ? polarity.rightPole : "断电无稳定磁极", source: "reading" }, { id: "temperature-rise", label: "线圈相对温升", value: poweredSeconds ? result.temperatureRise : null, unit: "℃", source: "reading" }
    ], derived: [
      { id: "model-note", label: "吸钉模型说明", value: "固定铁钉规格与操作条件下的可重复教学指标，不是磁感应强度", source: "model" }, { id: "heating", label: "发热趋势", value: "Q∝I²Rt", source: "model" }, { id: "polarity-rule", label: "反接电源交换磁极但不改变强弱", value: polarityEvidenceReady, source: "model" },{id:"latest-comparison",label:"最近两组公平比较",value:magnetPair?.valid??false,source:"model"},{id:"turns-evidence",label:"匝数因素证据",value:Boolean(turnsEvidence),source:"model"},{id:"current-evidence",label:"电流因素证据",value:Boolean(currentEvidence),source:"model"},{id:"core-evidence",label:"铁芯因素证据",value:Boolean(coreEvidence),source:"model"}
    ], validity: { ready: electromagnetEvidenceReady&&!result.overheatRisk, issues } });
  }, [observationEnded, assembled, coreEvidence, current, currentDirection, currentEvidence, electromagnetEvidenceReady, evidence.length, hasIronCore, magnetEvidenceReady, magnetPair?.valid, polarity.rightPole, polarityEvidenceReady, powered, poweredSeconds, prediction, result.overheatRisk, result.pickedNails, result.strengthIndex, result.temperatureRise, tested, turns, turnsEvidence]);
  return <LabFrame field="circuit" experiment="circuit-magnet"
    bench={
      <JuniorBench
        id="circuit-magnet"
        title="电磁铁与磁极"
        draw={(s) =>
          solenoid(s, { turns, assembled, core: hasIronCore, powered, tested, count: result.pickedNails, north: compass.north.x })
        }
        motion={powered}
        hint={
          stopReason
            ? "已自动断电，请冷却复位。"
            : !assembled
              ? "装配线圈，再短暂通电。每个绕圈代表 10 匝。"
              : powered
                ? "看小磁针的红色北端。选择记录磁极或吸钉，操作后自动断电。"
                : tested
                  ? "画面保留吸取瞬间的铁钉位置。保持其他条件不变，改变一个量再比较。"
                  : "试着反接电源，观察磁极和吸钉数各有什么变化。"
        }
        readings={[
          ["右端磁极", powered ? polarity.rightPole : "未通电"],
          ["吸取快照", tested ? result.pickedNails + " 枚" : "待吸取"],
          ["累计通电", poweredSeconds.toFixed(1) + " s"]
        ]}
        controls={[
          stopReason
            ? action("冷却复位", () => dispatch({ type: "reset" }))
            : !assembled
              ? action("装配线圈", () => dispatch({ type: "assemble" }))
              : action(powered ? "立即断电" : "短暂通电", () => dispatch({ type: "toggle" })),
          powered
            ? action("吸钉并断电", () => dispatch({ type: "pickup" }))
            : stops("线圈匝数", turns, [50, 100, 200], "匝", changeTurns),
          powered
            ? action("记磁极并断电", observePolarity)
            : action(currentDirection === "forward" ? "反接电源" : "恢复正接", () =>
                changeDirection(currentDirection === "forward" ? "reverse" : "forward")
              ),
          action(hasIronCore ? "抽出铁芯" : "插入铁芯", () => dispatch({ type: "core", value: !hasIronCore }), powered),
          stops("电流设定", current, [0.5, 1, 2], "A", changeCurrent, "right", powered),
          action("保存吸钉数", save, !tested || result.overheatRisk)
        ]}
      />
    }
    eyebrow="ELECTROMAGNET TEST BAY / 电磁铁测试舱" title="装好线圈、短暂通电，再用铁钉数量比较磁性" description="在固定铁钉规格和相同吸取方式下，用吸起数量作为磁性强弱的教学指标。研究某个因素时只改变一个条件；连续通电会使线圈发热，平台按 I²Rt 趋势进行安全保护。" running={powered} recordToggleEvent={false} onToggle={() => dispatch({ type: "toggle" })} playLabel="短暂闭合开关" runningLabel="立即断开开关" actionDisabled={!assembled || stopReason !== null} disabledLabel={!assembled ? "请先装配电磁铁" : observationEnded ? "本轮观察已结束，请冷却复位" : "线圈过热，请冷却复位"}>
    <div className="magnet-inquiry-console"><section><span><b>01</b>先作预测</span><p>你认为哪种改变会增强电磁铁磁性？</p><div>{(["turns","current","core"] as const).map((value) => <button className={prediction === value ? "active" : ""} onClick={() => setPrediction(value)} key={value}>{value === "turns" ? "增加匝数" : value === "current" ? "增大电流" : "加入铁芯"}</button>)}</div></section><section><span><b>02</b>安全规则</span><strong>改变器材或反接电源前先断电。</strong><small>每轮最多累计通电60秒；温升先达阈值则提前断电。显示的是仿真实验时间，暂停保留时间与温升，不模拟自然冷却。改变电流或器材会重置本轮，已保存证据保留。</small></section><section><span><b>03</b>双证据任务</span><strong>{electromagnetEvidenceReady?"强弱因素与磁极方向均已验证":`${Number(Boolean(turnsEvidence))+Number(Boolean(currentEvidence))+Number(Boolean(coreEvidence))} / 3 强弱因素 · ${polarityEvidenceReady?"磁极已验证":"磁极待验证"}`}</strong><small>吸钉比较强弱，小磁针判断磁场方向。</small></section></div>
    <div className={`magnet-lab-sim direction-${currentDirection} ${assembled ? "assembled" : ""} ${powered ? "powered" : ""} ${tested ? "tested" : ""} ${result.overheatRisk ? "overheat" : ""}`} style={{ "--magnet-strength": powered ? Math.min(1, result.strengthIndex / 4) : 0, "--coil-heat": Math.min(1, result.temperatureRise / 8) } as React.CSSProperties}>
      <div className="magnet-procedure-strip">{["选择器材", "装配线圈", "短暂通电", "吸取铁钉", "反接判极", "形成结论"].map((label,index) => { const activeStage=!assembled?1:!magnetEvidenceReady?!powered&&!tested?2:powered?3:tested?3:2:!polarityEvidenceReady?4:5; return <span className={index<activeStage?"done":index===activeStage?"active":""} key={label}><b>{index<activeStage?"✓":index+1}</b>{label}</span>; })}</div>
      <div className="magnet-power-supply"><BatteryCharging size={26}/><span><small>{currentDirection==="forward"?"电源正接":"电源反接"}</small><strong>{current.toFixed(1)} A</strong></span><b className="magnet-terminal positive">＋</b><b className="magnet-terminal negative">−</b><i className={powered?"closed":""}/></div>
      <div className="magnet-wire-path"><i/><i/></div>
      <div className="magnet-coil-rig"><span className={`magnet-core ${hasIronCore?"iron":"air"}`}>{hasIronCore?"软铁芯":"空气芯"}{powered&&<><i className={`pole left ${polarity.leftPole.toLowerCase()}`}>{polarity.leftPole}</i><i className={`pole right ${polarity.rightPole.toLowerCase()}`}>{polarity.rightPole}</i></>}</span><div className="magnet-windings">{Array.from({length:Math.round(turns/25)},(_,index)=><i style={{"--winding":index} as React.CSSProperties} key={index}/>)}</div><b>{turns} 匝</b><em>线圈温升趋势 +{result.temperatureRise.toFixed(1)}℃</em></div>
      <div className="magnet-field-rings">{Array.from({length:5},(_,index)=><i style={{inset:`${index*15}px`,opacity:powered?.12+Math.min(.75,result.strengthIndex/5)-index*.08:.04}} key={index}/>)}</div>
      <div className={`magnet-compass ${powered?"active":""}`}><span role="img" aria-label={powered?`小磁针红色北端向${compass.compassNorthDirection==="right"?"右":"左"}`:"断电，当前没有磁极读数"} data-north-direction={powered?compass.compassNorthDirection:undefined}>{powered&&<><i style={{left:compass.north.x>0?"66px":"4px"}}>N</i><b style={{transform:`rotate(${compass.rotationDegrees}deg)`}}/><em style={{left:compass.north.x>0?"4px":"66px",right:"auto"}}>S</em></>}</span><strong>小磁针</strong><small>{powered?`北端向${polarity.compassNorthDirection==="right"?"右":"左"}偏转` : "通电后观察偏转"}</small></div>
      <div className="magnet-nail-tray"><span>标准铁钉盘<small>每次同样距离、同样时间；吸取后显示快照</small></span>{Array.from({length:12},(_,index)=><i className={tested&&index<result.pickedNails?"picked":""} style={{"--nail-index":index} as React.CSSProperties} key={index}/>)}</div>
      <div className="magnet-thermal-gauge"><span><Flame size={17}/><small>COIL HEAT / 线圈温升</small><strong>+{result.temperatureRise.toFixed(1)}℃</strong></span><div><i style={{width:`${Math.min(100,result.temperatureRise/8*100)}%`}}/></div><em>{observationEnded?"60秒观察结束，已断电；请冷却复位":result.overheatRisk?"已自动断电保护":powered?`本轮累计通电 ${poweredSeconds.toFixed(1)} s`:`已断电，累计${poweredSeconds.toFixed(1)} s保留`}</em></div>
      <div className={`magnet-live-result ${tested?"valid":""}`}><RadioTower size={20}/><span><small>NAIL PICKUP TEST / 吸钉测试</small><strong>{tested?`本次吸取快照：${result.pickedNails} 枚铁钉（已断电）`:powered?"磁场已建立，可以进行测试":"等待通电建立磁场"}</strong><em>{tested?`磁性趋势指标 ${result.strengthIndex.toFixed(2)}；只用于本实验对照。`:"固定铁钉规格、距离和接触时间。"}</em></span></div>
      {!assembled&&<InteractionCue text="选择线圈和铁芯后，点击装配电磁铁"/>}
    </div>
    <div className="magnet-operation-dock"><section><span>线圈匝数</span><div>{[50,100,200].map(value=><button className={turns===value?"active":""} disabled={powered} onClick={()=>changeTurns(value)} key={value}>{value} 匝</button>)}</div></section><section><span>线圈电流</span><div>{[.5,1,2].map(value=><button className={current===value?"active":""} disabled={powered} onClick={()=>changeCurrent(value)} key={value}>{value.toFixed(1)} A</button>)}</div></section><section><span>线圈内芯</span><div><button className={hasIronCore?"active":""} disabled={powered} onClick={()=>{dispatch({type:"core",value:true});}}>软铁芯</button><button className={!hasIronCore?"active":""} disabled={powered} onClick={()=>{dispatch({type:"core",value:false});}}>无铁芯</button></div></section><section><span>电流方向</span><div><button className={currentDirection==="forward"?"active":""} disabled={powered} onClick={()=>changeDirection("forward")}>正接</button><button className={currentDirection==="reverse"?"active":""} disabled={powered} onClick={()=>changeDirection("reverse")}>反接</button></div></section><section><span>装配与测试</span><div><button disabled={assembled||powered} onClick={()=>dispatch({type:"assemble"})}>装配</button><button disabled={!powered||tested} onClick={()=>dispatch({type:"pickup"})}>吸钉</button></div></section><aside><span>本组实验</span><strong>{tested?`${turns}匝 · ${current}A · ${hasIronCore?"铁芯":"无铁芯"} · ${result.pickedNails}枚`:"完成吸取后保存"}</strong><button disabled={!tested||result.overheatRisk} onClick={save}><Save size={15}/>保存强弱证据</button></aside></div>
    <section className={`magnet-polarity-lab ${polarityEvidenceReady?"complete":""}`}><header><span><Compass size={17}/><b>POLARITY REVERSAL / 反接电源判定磁极</b></span><button disabled={!assembled||!powered} onClick={observePolarity}>用小磁针记录当前磁极</button></header><div>{(["forward","reverse"] as const).map(direction=>{const row=currentPolarityEvidence.find(item=>item.direction===direction);return <article className={row?"done":""} key={direction}><b>{direction==="forward"?"电源正接":"电源反接"}</b><strong>{row?`右端 ${row.rightPole} 极` : "等待同配置观察"}</strong><span>{row?`小磁针北端向${row.compassNorthDirection==="right"?"右":"左"} · 强度 ${row.strength.toFixed(2)}`:"保持匝数、电流、铁芯不变"}</span></article>;})}</div>{polarityEvidence.length>0&&<EvidenceVerdict valid={polarityEvidenceReady} title={polarityEvidenceReady?"反接电源会交换电磁铁磁极":"还需在同一装置配置下补齐另一种接法"} detail={polarityEvidenceReady&&polarityComparison?`正接与反接时右端分别为 ${polarityComparison.older.rightPole}、${polarityComparison.newer.rightPole} 极；磁性强度指标均为 ${polarityComparison.newer.strength.toFixed(2)}，说明电流方向影响磁场方向，不决定磁性强弱。`:"断电后只交换电源正负接线，再次通电并用小磁针记录；不要同时改变匝数、电流或铁芯。"}/>}</section>
    <div className={`magnet-evidence-ledger ${evidence.length?"":"empty"}`}><header><span><ClipboardList size={17}/><b>电磁铁三因素证据</b></span><div><small>{magnetEvidenceReady?"三项控制变量证据已建立":`已保存 ${evidence.length} 组`}</small><button onClick={()=>dispatch({type:"reset"})}><RotateCcw size={14}/>线圈冷却复位</button></div></header><FactorEvidenceStatus className="magnet-factor-status" items={[{label:"匝数",done:Boolean(turnsEvidence)},{label:"电流",done:Boolean(currentEvidence)},{label:"铁芯",done:Boolean(coreEvidence)}]}/>{evidence.length?<div><b>组次</b><b>匝数</b><b>电流/A</b><b>内芯</b><b>吸钉/枚</b>{evidence.map((row,index)=><div className="magnet-evidence-row" key={row.id}><span>{evidence.length-index}</span><strong>{row.turns}</strong><span>{row.current.toFixed(1)}</span><span>{row.core}</span><strong>{row.nails}</strong></div>)}</div>:<p>保存一组基准后，分别只改变匝数、电流和铁芯；合理复用基准时至少四组即可完成。</p>}{magnetConclusion&&<EvidenceVerdict valid={magnetConclusion.valid} title={magnetConclusion.title} detail={magnetConclusion.detail}/>}</div>
  </LabFrame>;
}
