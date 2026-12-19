import { JuniorBench } from "../bench/JuniorBench";
import { action, dial } from "../bench/controls";
import { track } from "../bench/models/mechanics";
import { useHarnessStore } from "../../assistant/harnessStore";
import { useState, useMemo, useEffect } from "react";
import { calculateInclinedCartRun, calculateInclinedCartState, analyzeControlledComparison, analyzeTargetVariableComparison } from "@physics-lab/physics";
import { useSimulationClock } from "../../../shared/hooks/useSimulationClock";
import { publishApparatusSnapshot } from "../../assistant/tutorialBridge";
import { LabFrame, InteractionCue, ResultCell, EvidenceVerdict } from "../shared/ScienceLabPrimitives";
import { TimerReset, CheckCircle2, Cable, Compass, Gauge, Save, RotateCcw, ClipboardList } from "lucide-react";

interface SpeedEvidence { id: number; length: number; height: number; time: number; speed: number; }

export function SpeedLab() {
  const recordHarness = useHarnessStore((state) => state.record);
  const [length, setLength] = useState(1.2);
  const [height, setHeight] = useState(.2);
  const [startGate, setStartGate] = useState(false);
  const [finishGate, setFinishGate] = useState(false);
  const [cartPlaced, setCartPlaced] = useState(false);
  const [lastRun, setLastRun] = useState<{time:number;speed:number}>();
  const [prediction, setPrediction] = useState<"faster"|"same"|"slower">();
  const [evidence,setEvidence]=useState<SpeedEvidence[]>([]);
  const model=calculateInclinedCartRun(length,height);
  const clock=useSimulationClock(model.timeSeconds);
  const running=clock.running;
  const cart=calculateInclinedCartState(length,height,clock.time);
  const setupReady=startGate&&finishGate&&cartPlaced;
  const speedPair=evidence.length>=2?analyzeControlledComparison([evidence[1]!.length,evidence[1]!.height],[evidence[0]!.length,evidence[0]!.height],evidence[1]!.speed,evidence[0]!.speed,.0001):undefined;
  const latestSpeedChangedIndex=speedPair?.changedIndexes[0];
  const latestHeightComparison=evidence.length>=2?analyzeTargetVariableComparison([evidence[1]!.length,evidence[1]!.height],[evidence[0]!.length,evidence[0]!.height],evidence[1]!.speed,evidence[0]!.speed,1,.1,"same-direction",.0001):undefined;
  const heightComparisons=useMemo(()=>evidence.flatMap((newer,index)=>evidence.slice(index+1).map(older=>analyzeTargetVariableComparison([older.length,older.height],[newer.length,newer.height],older.speed,newer.speed,1,.1,"same-direction",.0001))),[evidence]);
  const validHeightComparison=heightComparisons.find(comparison=>comparison.validTargetComparison);
  const speedEvidenceReady=Boolean(validHeightComparison);
  const speedPredictionMatched=Boolean(prediction&&validHeightComparison&&((prediction==="faster"&&validHeightComparison.outcomeDirection==="increase")||(prediction==="same"&&validHeightComparison.outcomeDirection==="same")||(prediction==="slower"&&validHeightComparison.outcomeDirection==="decrease")));
  const speedConclusion=validHeightComparison?{valid:true,title:"高度强对照成立：路程保持不变",detail:`轨道高度变化 ${Math.abs(validHeightComparison.targetChange).toFixed(1)} m，平均速度${validHeightComparison.outcomeDirection==="increase"?"随之增大":"随之减小"}。${speedPredictionMatched?"证据与预测一致。":"请依据这组证据核对或修正预测。"}`} : !speedPair?undefined:!speedPair.valid?{valid:false,title:"最近两次测量不能直接比较",detail:"路程和轨道高度应只改变一个；保持两个条件都不变属于重复测量，不能检验高度的影响。"}:latestSpeedChangedIndex===0?{valid:false,title:"这组数据研究的是路程，不是轨道高度",detail:"本任务仍允许保存这组探索数据，但要形成结论，请保持光电门间路程不变，并让轨道高度至少变化 0.1 m。"}:!latestHeightComparison?.minimumChangeMet?{valid:false,title:"高度变化量还不足",detail:"保持光电门间路程不变，让轨道高度至少变化 0.1 m，再完成一次计时。"}:{valid:false,title:"高度已单独改变，但数据趋势需要复核",detail:"检查小车是否从静止释放、起终点光电门是否完整，并重新测量。"};
  useEffect(()=>{if(!cart.finished||lastRun)return;setLastRun({time:model.timeSeconds,speed:model.averageSpeed});recordHarness("configuration.changed",{experiment:"mechanics-speed",control:"光电门计时完成",value:model.timeSeconds.toFixed(3),unit:"s"});},[cart.finished,lastRun,model.averageSpeed,model.timeSeconds,recordHarness]);
  const resetSetup=()=>{setStartGate(false);setFinishGate(false);setCartPlaced(false);clock.reset();setLastRun(undefined);};
  const release=()=>{if(!setupReady)return;setLastRun(undefined);clock.start();};
  const save=()=>{if(!lastRun)return;const row={id:Date.now(),length,height,time:lastRun.time,speed:lastRun.speed};setEvidence(items=>[row,...items.filter(item=>item.length!==length||item.height!==height)].slice(0,8));recordHarness("configuration.changed",{experiment:"mechanics-speed",control:"保存速度测量",value:`${length}m/${lastRun.time.toFixed(3)}s/${lastRun.speed.toFixed(3)}m/s`});};
  useEffect(()=>{const issues=speedEvidenceReady?[]:!startGate?["安装起点光电门。"]:!finishGate?["安装终点光电门，并确认两门间路程。"]:!cartPlaced?["把小车停在起点门前并保持静止。"]:!lastRun?["释放小车，让计时器自动记录通过时间。"]:evidence.length<2?["保持光电门间路程不变，让轨道高度至少变化 0.1 m，形成第二组数据。"]:speedPair&&!speedPair.valid?["最近两组同时改变了路程和高度，不能检验高度的影响。"]:latestSpeedChangedIndex===0?["最近两组只改变了路程；请固定路程、改换轨道高度。"]:["请复核释放方式与计时数据，使速度变化方向与高度变化方向一致。"];publishApparatusSnapshot({module:"mechanics-speed",capturedAt:new Date().toISOString(),origin:startGate||finishGate||cartPlaced||evidence.length?"learner":"system",controls:[{id:"length",label:"光电门间路程",value:length,unit:"m",source:"control"},{id:"height",label:"轨道竖直高度",value:height,unit:"m",source:"control"},{id:"prediction",label:"增大高度后的预测",value:prediction==="faster"?"平均速度增大":prediction==="same"?"不变":prediction==="slower"?"减小":"未选择",source:"control"}],apparatus:[{id:"start-gate",label:"起点光电门已安装",value:startGate,source:"apparatus"},{id:"finish-gate",label:"终点光电门已安装",value:finishGate,source:"apparatus"},{id:"cart",label:"小车已就位",value:cartPlaced,source:"apparatus"},{id:"running",label:"小车正在运动",value:running,source:"apparatus"}],readings:[{id:"time",label:"区间计时",value:lastRun?.time??null,unit:"s",source:"reading"},{id:"average-speed",label:"平均速度s/t",value:lastRun?.speed??null,unit:"m/s",source:"reading"}],derived:[{id:"model",label:"轨道模型",value:"恒加速度斜轨；滚动修正0.72；忽略阻力波动",source:"model"},{id:"latest-comparison",label:"最近两组公平比较",value:speedPair?.valid??false,source:"model"},{id:"height-evidence",label:"固定路程的高度强对照",value:speedEvidenceReady,source:"model"}],validity:{ready:speedEvidenceReady,issues}});},[cartPlaced,evidence.length,finishGate,height,lastRun,latestSpeedChangedIndex,length,prediction,running,speedEvidenceReady,speedPair?.valid,startGate]);
  return <LabFrame field="mechanics" experiment="mechanics-speed"
    bench={
      <JuniorBench
        id="mechanics-speed"
        title="斜轨小车测速"
        draw={(s) => track(s, { length, height, startGate, finishGate, cartPlaced, progress: cart.progress })}
        hint={
          !setupReady
            ? "点亮起点门和终点门，再把小车放到轨道上。改变轨道条件后要重新安装。"
            : "放手后从静止开始计时。保留对照，保持路程不变，再试一种高度。"
        }
        readings={[
          ["两门间距", length.toFixed(1) + " m"],
          ["计时", cart.timeSeconds.toFixed(3) + " s"],
          ["平均速度", lastRun ? lastRun.speed.toFixed(3) + " m/s" : "待通过"]
        ]}
        controls={[
          dial(
            "轨道高度",
            height,
            0.1,
            0.3,
            0.1,
            "m",
            (v) => {
              setHeight(v);
              resetSetup();
            },
            "up",
            running
          ),
          dial(
            "两门间距",
            length,
            0.8,
            1.6,
            0.4,
            "m",
            (v) => {
              setLength(v);
              resetSetup();
            },
            "right",
            running
          ),
          !startGate
            ? action("安装起点门", () => setStartGate(true))
            : !finishGate
              ? action("安装终点门", () => setFinishGate(true))
              : !cartPlaced
                ? action("小车就位", () => setCartPlaced(true))
                : action(running ? "计时中" : lastRun ? "重新释放" : "释放小车", release, running),
          action("保存测量", save, !lastRun)
        ]}
      />
    }
    eyebrow="PHOTOGATE CART TRACK / 光电门小车轨道" title="亲手装好计时区间，再让路程和时间给出平均速度" description="安装起点、终点光电门并确认两门之间的路程，把小车放在起点后释放。计时器记录小车通过区间所用时间，平均速度按 v=s/t 计算。斜轨采用恒加速度教学模型，滚动修正系数0.72，忽略阻力波动。" running={running} onToggle={release} playLabel="释放小车开始计时" runningLabel="小车运动中" actionDisabled={!setupReady||running} disabledLabel={!startGate?"先安装起点光电门":!finishGate?"再安装终点光电门":"把小车放到起点"}>
    <div className="speed-setup-console"><section><span><b>01</b>轨道条件</span><div><label>路程</label>{[.8,1.2,1.6].map(value=><button className={length===value?"active":""} disabled={running} onClick={()=>{setLength(value);resetSetup();}} key={value}>{value.toFixed(1)} m</button>)}</div><div><label>高度</label>{[.1,.2,.3].map(value=><button className={height===value?"active":""} disabled={running} onClick={()=>{setHeight(value);resetSetup();}} key={value}>{value.toFixed(1)} m</button>)}</div></section><section><span><b>02</b>先作预测</span><p>路程不变，增大轨道高度，小车的平均速度怎样变化？</p><div>{(["faster","same","slower"] as const).map(value=><button className={prediction===value?"active":""} onClick={()=>setPrediction(value)} key={value}>{value==="faster"?"增大":value==="same"?"不变":"减小"}</button>)}</div></section><section><span><b>03</b>有效测量</span><strong>起终点门完整 · 小车从静止释放</strong><small>不得用手推车；光电门区间决定路程 s。</small></section></div>
    <div className={`speed-lab-sim ${setupReady?"ready":""} ${running?"running":""}`} style={{"--cart-progress":cart.progress,"--track-height":height/.3} as React.CSSProperties}>
      <div className="speed-procedure-strip">{["设置轨道","装起点门","装终点门","小车就位","释放计时","记录速度"].map((label,index)=>{const activeStage=!startGate?1:!finishGate?2:!cartPlaced?3:!lastRun?4:5;return <span className={index<activeStage?"done":index===activeStage?"active":""} key={label}><b>{index<activeStage?"✓":index+1}</b>{label}</span>;})}</div>
      <div className="speed-inclined-track"><span className="speed-track-bed"/><div className="speed-distance-scale">{Array.from({length:17},(_,index)=><i className={index%4===0?"major":""} key={index}/>)}</div><div className="speed-photogate start"><i/><b>START</b><small>{startGate?"起点门在线":"未安装"}</small></div><div className="speed-photogate finish"><i/><b>FINISH</b><small>{finishGate?"终点门在线":"未安装"}</small></div><div className="speed-cart-live"><span/><i/><i/><b>实验小车</b></div><em>光电门间路程 s = {length.toFixed(1)} m · 装置示意比例</em></div>
      <div className="speed-height-gauge"><span><small>TRACK HEIGHT / 轨道高度</small><strong>{height.toFixed(1)} m</strong></span><div><i style={{height:`${height/.3*100}%`}}/></div></div>
      <div className="speed-timer-console"><TimerReset size={24}/><span><small>PHOTOGATE TIMER / 光电门计时器</small><strong>{`${cart.timeSeconds.toFixed(3)} s`}</strong><em>{running?"计时中 · 等待小车通过终点门":lastRun?"起终点信号完整":clock.time>0?"页面离开后已暂停，可重新释放计时":"等待起点门触发"}</em></span><i className={running?"live":lastRun?"done":""}/></div>
      <div className="speed-gate-install"><span>装置安装</span><button className={startGate?"done":""} disabled={startGate||running} onClick={()=>setStartGate(true)}>{startGate?<CheckCircle2 size={15}/>:<Cable size={15}/>}安装起点门</button><button className={finishGate?"done":""} disabled={!startGate||finishGate||running} onClick={()=>setFinishGate(true)}>{finishGate?<CheckCircle2 size={15}/>:<Cable size={15}/>}安装终点门</button><button className={cartPlaced?"done":""} disabled={!finishGate||cartPlaced||running} onClick={()=>setCartPlaced(true)}>{cartPlaced?<CheckCircle2 size={15}/>:<Compass size={15}/>}小车放在起点</button></div>
      <div className={`speed-live-result ${lastRun?"valid":""}`}><Gauge size={20}/><span><small>AVERAGE SPEED / 区间平均速度</small><strong>{lastRun?`${length.toFixed(1)} ÷ ${lastRun.time.toFixed(3)} = ${lastRun.speed.toFixed(3)} m/s`:running?"小车正在通过测量区间":"等待完成一次计时"}</strong><em>平均速度描述这一段路程内的运动快慢，不表示每一时刻速度相同。</em></span></div>
      {!startGate&&<InteractionCue text="从安装起点光电门开始组装测量区间"/>}
    </div>
    <div className="speed-operation-dock"><ResultCell label="光电门间路程 s" value={`${length.toFixed(1)} m`}/><ResultCell label="区间时间 t" value={lastRun?`${lastRun.time.toFixed(3)} s`:"等待计时"} pending={!lastRun}/><ResultCell label="平均速度 v=s/t" value={lastRun?`${lastRun.speed.toFixed(3)} m/s`:"等待计算"} pending={!lastRun}/><button disabled={!lastRun} onClick={save}><Save size={15}/>保存本次测量</button><button onClick={()=>{setCartPlaced(false);clock.reset();setLastRun(undefined);}}><RotateCcw size={15}/>小车回到起点</button></div>
    <div className={`speed-evidence-ledger ${evidence.length?"":"empty"}`}><header><span><ClipboardList size={17}/><b>小车速度测量记录</b></span><small>{speedEvidenceReady?"高度强对照已建立":evidence.length?`已有 ${evidence.length} 次测量 · 还需固定路程改变高度`:"固定路程，只改变轨道高度"}</small></header>{evidence.length?<div><b>组次</b><b>s/m</b><b>h/m</b><b>t/s</b><b>v/(m/s)</b>{evidence.map((row,index)=><div className="speed-evidence-row" key={row.id}><span>{evidence.length-index}</span><span>{row.length.toFixed(1)}</span><span>{row.height.toFixed(1)}</span><strong>{row.time.toFixed(3)}</strong><strong>{row.speed.toFixed(3)}</strong></div>)}</div>:<p>先保存一组基准数据，再保持光电门间路程不变，让轨道高度至少变化 0.1 m。</p>}{speedConclusion&&<EvidenceVerdict valid={speedConclusion.valid} title={speedConclusion.title} detail={speedConclusion.detail}/>}</div>
  </LabFrame>;
}
