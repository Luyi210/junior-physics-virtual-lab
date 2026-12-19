import { HIGH_SCHOOL_EXPERIMENTS, type HighSchoolExperimentId, type HighSchoolParameter } from "@physics-lab/physics/high-school";
import { reversalPreset } from "../experiments/apparatusMotion";
import { formatParameterValue } from "../experiments/workbench";
import { formatMetric } from "../experiments/measurementPresentation";
import { multimeterPresentation } from "../components/expanded/multimeterGeometry";
import type { ExperimentSceneProps } from "../components/ExperimentDiagram2D";
import type { CapacitorMode } from "@physics-lab/contracts";
import type { Frame } from "./projection";

export type BenchId = Exclude<HighSchoolExperimentId, "double-slit">;
export type Lab = ExperimentSceneProps & { experimentId: BenchId };
type Action = { label: string } & ({ patch: Record<string, number> } | { mode: CapacitorMode } | { time: number; disabled?: boolean });
type State = Record<string, number>;
type Reading = [string, string, string, number?];
type Control = { key: string; hint: string; axis?: "y" };
interface Guide {
  key: string;
  hint: string;
  second?: Control;
  aid: string;
  readings: Reading[];
  actions: (p: State, s: State, duration: number) => Action[];
  axis?: "y";
  frame?: Frame;
  angle?: number;
  tilt?: number;
  flow?: string;
  note: string;
}
const set = (label: string, patch: State): Action => ({ label, patch });
const seek = (label: string, time: number, disabled = false): Action => ({ label, time, disabled });
const flip = (p: State, key: string, start: number) => (p[key] ? -p[key] : start);
const modeLabels: Record<CapacitorMode, string> = { charge: "充电", open: "断开", discharge: "放电" };
const upright = { width: 680, height: 448, depth: 170 };
const wide = { width: 895, height: 364, depth: 190 };
const disk = { width: 512, height: 158, depth: 512, round: true };

// The handle, readouts, teaching overlay and actions all belong to one experiment.
// A preset writes only the named conditions; reference instants go through the
// workbench clock so the graph, manual timing, saved data and tutor agree.
export const guides: Record<BenchId, Guide> = {
  "uniform-acceleration": {
    key: "initialVelocity",
    hint: "拖动车顶调初速度",
    aid: "速度方向",
    frame: wide,
    readings: [
      ["位置", "position", "m"],
      ["速度", "velocity", "m/s"],
      ["加速度", "acceleration", "m/s²"],
    ],
    actions: (p, _s, d) => {
      const stop = p.acceleration ? -p.initialVelocity / p.acceleration : 0;
      return [
        set("先减速再反向", reversalPreset),
        stop > 0 && stop < d ? seek("转向点附近", stop) : seek("观察中点", d / 2),
        seek("到达终点", d),
      ];
    },
    note: "青色箭头随瞬时速度改变方向，金色箭头标出坐标正方向。轨道和速度箭头分别按本轮范围缩放。",
  },
  "newton-second-law": {
    key: "hangingMass",
    axis: "y",
    hint: "上下拖动挂码调质量",
    second: { key: "cartMass", hint: "左右拖动车顶调质量" },
    aid: "受力",
    frame: { width: 874, height: 423, depth: 155 },
    readings: [
      ["加速度", "acceleration", "m/s²"],
      ["绳张力", "tension", "N"],
      ["位移", "position", "m"],
    ],
    actions: () => [set("去掉阻力", { resistance: 0 }), set("挂码 100 g", { hangingMass: 0.1 })],
    note: "绳沿滑轮转向，青色为拉力，红色为小车受到的阻力，金色为挂码重力。同一轮实验共用力的比例尺。",
  },
  "projectile-motion": {
    key: "angleDegrees",
    hint: "拖动发射筒调仰角",
    aid: "速度分解",
    axis: "y",
    readings: [
      ["水平位移", "x", "m"],
      ["当前高度", "y", "m"],
      ["竖直速度", "vy", "m/s"],
    ],
    actions: (p, s, d) => [
      set(p.angleDegrees ? "切换平抛" : "斜抛 45°", { angleDegrees: p.angleDegrees ? 0 : 45 }),
      seek(
        p.angleDegrees && p.initialSpeed ? "最高点附近" : "飞行中点",
        p.angleDegrees && p.initialSpeed ? (p.initialSpeed * Math.sin((p.angleDegrees * Math.PI) / 180)) / 9.8 : d / 2,
        d === 0
      ),
      seek("落地前", d, d === 0),
    ],
    note: "虚线为预测，亮线为已走轨迹。横纵坐标等比例，箭头表示速度分量。",
  },
  pendulum: {
    key: "amplitudeDegrees",
    hint: "拖动释放点调摆角",
    second: { key: "length", axis: "y", hint: "沿竖尺调摆长" },
    aid: "摆动范围",
    frame: { width: 818, height: 450, depth: 168 },
    angle: 19,
    tilt: 10,
    readings: [
      ["当前摆角", "angleDegrees", "°"],
      ["周期", "period", "s"],
      ["动能", "kineticEnergy", "J"],
    ],
    actions: (p, s) => [
      set(p.amplitudeDegrees > 10 ? "小角 5°" : "大角 45°", { amplitudeDegrees: p.amplitudeDegrees > 10 ? 5 : 45 }),
      seek("平衡点附近", s.period / 4),
      seek("另一端附近", s.period / 2),
    ],
    note: "摆长从悬点量到球心。时间定位按最近一帧停下，会结束手动计时。",
  },
  "spring-force": {
    key: "loadMassGrams",
    axis: "y",
    hint: "下拉托盘加码",
    second: { key: "naturalLength", axis: "y", hint: "沿竖尺调原长" },
    aid: "原长对照",
    frame: upright,
    tilt: 9,
    angle: 18,
    readings: [
      ["弹力", "force", "N"],
      ["伸长", "extension", "cm", 100],
      ["总长", "length", "cm", 100],
    ],
    actions: () => [set("卸载", { loadMassGrams: 0 }), set("100 g", { loadMassGrams: 100 }), set("200 g", { loadMassGrams: 200 })],
    note: "显示静态平衡，质量包含托盘。铜色标记为原长，青色标记为总长。",
  },
  "force-composition": {
    key: "angle2Degrees",
    hint: "转动 F₂ 调方向",
    aid: "平行四边形",
    frame: { width: 650, height: 510, depth: 124 },
    angle: 13,
    tilt: 8,
    readings: [
      ["合力", "resultantMagnitude", "N"],
      ["合力方向", "resultantAngleDegrees", "°"],
      ["试配残差", "residualMagnitude", "N"],
    ],
    actions: p => [
      set("同向", { angle2Degrees: p.angle1Degrees }),
      set("垂直", { angle2Degrees: p.angle1Degrees > 90 ? p.angle1Degrees - 270 : p.angle1Degrees + 90 }),
      set("反向", { angle2Degrees: p.angle1Degrees > 0 ? p.angle1Degrees - 180 : p.angle1Degrees + 180 }),
    ],
    note: "蓝、金箭头为两个分力，绿色为合力，白色虚线为独立试配力。",
  },
  "mechanical-energy": {
    key: "dropHeight",
    hint: "上下拖动释放夹调高度",
    aid: "打点纸带",
    frame: upright,
    axis: "y",
    readings: [
      ["动能", "kineticEnergy", "J"],
      ["势能", "potentialEnergy", "J"],
      ["耗散", "dissipatedEnergy", "J"],
    ],
    actions: (p, s, d) => [
      set(p.resistanceRatio ? "去掉阻力" : "加入 20% 阻力", { resistanceRatio: p.resistanceRatio ? 0 : 0.2 }),
      seek("下落一半附近", d / Math.SQRT2),
    ],
    note: "竖尺表示离地高度，纸带按等时间隔打点。定位会结束当前手动读数。",
  },
  "free-fall": {
    key: "dropHeight",
    hint: "上下拖动释放夹调高度",
    aid: "等时位置",
    axis: "y",
    frame: upright,
    readings: [
      ["下落距离", "position", "m"],
      ["速度", "velocity", "m/s"],
      ["落地用时", "durationSeconds", "s"],
    ],
    actions: (p, s, d) => [set("地球 9.8", { gravity: 9.8 }), set("月球 1.6", { gravity: 1.6 }), seek("落地前", d)],
    note: "尺上标的是离地高度，位移向下为正。亮点为等时间隔的位置，落地时显示碰地前速度。",
  },
  "centripetal-force": {
    key: "radius",
    hint: "沿转臂拖动小球调半径",
    aid: "速度与力",
    frame: disk,
    angle: 21,
    tilt: 40,
    readings: [
      ["线速度", "speed", "m/s"],
      ["向心力", "force", "N"],
      ["周期", "period", "s"],
    ],
    actions: p => [
      set("反转", { angularSpeed: flip(p, "angularSpeed", 2) }),
      set(p.angularSpeed ? "停转" : "恢复转动", { angularSpeed: p.angularSpeed ? 0 : 2 }),
    ],
    note: "青色为切向速度，金色为指向圆心的合力。箭头只表示方向，大小以读数为准。",
  },
  "momentum-conservation": {
    key: "velocity1",
    hint: "拖动左车调初速度",
    second: { key: "velocity2", hint: "拖动右车调初速度" },
    aid: "速度矢量",
    frame: wide,
    readings: [
      ["左车速度", "velocity1", "m/s"],
      ["右车速度", "velocity2", "m/s"],
      ["总动量", "totalMomentum", "kg·m/s"],
    ],
    actions: (p, s) => [
      set("弹性", { restitution: 1 }),
      set("粘连", { restitution: 0 }),
      seek("相碰后首帧", s.collisionWithinWindow ? Math.ceil(s.collisionTime * 60) / 60 : 0, !s.collisionWithinWindow),
    ],
    note: "以车头接触端为位置基准。两车箭头共用速度比例尺。",
  },
  "emf-internal-resistance": {
    key: "loadResistance",
    hint: "拖动滑片调外电阻",
    aid: "电流方向",
    flow: "电流方向示意",
    readings: [
      ["路端电压", "terminalVoltage", "V"],
      ["电流", "current", "A"],
      ["内部压降", "internalVoltage", "V"],
    ],
    actions: () => [set("小负载 2 Ω", { loadResistance: 2 }), set("大负载 20 Ω", { loadResistance: 20 })],
    note: "电流表串联，电压表跨接电源两端。流动标记只表示约定电流方向。",
  },
  "capacitor-charge": {
    key: "mode",
    hint: "上下拨动转换开关",
    aid: "极板电荷",
    axis: "y",
    readings: [
      ["电容电压", "voltage", "V"],
      ["电流", "current", "mA", 1000],
      ["电荷量", "charge", "mC", 1000],
    ],
    actions: () => modes.map(mode => ({ mode, label: modeLabels[mode] })),
    note: "切换保留电容电压。电荷符号是示意，电流正方向指向 P 板。",
  },
  resistivity: {
    key: "length",
    hint: "拖动接线夹调有效长度",
    aid: "有效区段",
    readings: [
      ["电阻", "resistance", "Ω"],
      ["电流", "current", "A"],
      ["截面积", "area", "mm²", 1e6],
    ],
    actions: p => [
      set("半米", { length: 0.5 }),
      set("一米", { length: 1 }),
      set("直径 " + (p.diameterMm === 0.5 ? "1" : "0.5") + " mm", { diameterMm: p.diameterMm === 0.5 ? 1 : 0.5 }),
    ],
    note: "金属丝粗细放大显示。电压表接在两个夹点之间，电流表串联。",
  },
  multimeter: {
    key: "functionMode",
    hint: "左右拖动旋钮换挡",
    aid: "表笔接点",
    readings: [
      ["表头", "meterValue", ""],
      ["量程", "selectedRange", ""],
      ["接法", "connection", ""],
    ],
    actions: p => [
      set("并联", { connection: 0 }),
      set("串联", { connection: 1 }),
      p.powerOn
        ? set("切断外电源", { powerOn: 0 })
        : p.functionMode === 2
          ? set("隔离元件", { connection: 2 })
          : set("接通外电源", { powerOn: 1 }),
    ],
    note: "换挡不会代替接线。测电阻需先断开外电源，再隔离元件。",
  },
  "precision-length": {
    key: "contactMode",
    hint: "左右拖动测头切换接触",
    aid: "对齐刻线",
    frame: wide,
    angle: 15,
    tilt: 12,
    readings: [
      ["示数", "indicatedLengthMm", "mm"],
      ["零点", "zeroReadingMm", "mm"],
      ["分度值", "divisionMm", "mm"],
    ],
    actions: () => [set("松开", { contactMode: 0 }), set("查零点", { contactMode: 1 }), set("夹物体", { contactMode: 2 })],
    note: "装置展示接触状态。切到二维可放大读尺，示数按仪器分辨率量化。",
  },
  "refractive-index": {
    key: "incidentAngleDegrees",
    hint: "拖动光源调入射角",
    aid: "法线与角度",
    frame: { width: 690, height: 522, depth: 154 },
    angle: 16,
    tilt: 11,
    flow: "光线方向示意",
    readings: [
      ["入射角", "incidentAngleDegrees", "°"],
      ["折射角", "refractedAngleDegrees", "°"],
      ["临界角", "criticalAngleDegrees", "°"],
    ],
    actions: p => [
      set("交换介质", { incidentIndex: p.transmittedIndex, transmittedIndex: p.incidentIndex }),
      set("全反射示例", { incidentIndex: 1.5, transmittedIndex: 1, incidentAngleDegrees: 55 }),
    ],
    note: "角度从法线量起。光线标记只示意传播方向，亮度不表示反射率。",
  },
  "induced-current": {
    key: "rotationFrequency",
    hint: "拖动摇柄调转速与方向",
    aid: "磁场与法线",
    angle: 27,
    tilt: 18,
    frame: { width: 854, height: 427, depth: 309 },
    readings: [
      ["磁通量", "flux", "mWb", 1000],
      ["电动势", "emf", "V"],
      ["电流", "current", "mA", 1000],
    ],
    actions: p => [
      set(p.closed ? "断开回路" : "闭合回路", { closed: 1 - p.closed }),
      set("反转", { rotationFrequency: flip(p, "rotationFrequency", 0.5) }),
    ],
    note: "磁场从 N 指向 S。法线与磁场平行时，磁通量最大，瞬时感应电动势为零。",
  },
  "transformer-ratio": {
    key: "secondaryTurns",
    hint: "拖动副线圈调匝数",
    second: { key: "primaryTurns", hint: "拖动原线圈调匝数" },
    aid: "瞬时极性",
    readings: [
      ["原边有效值", "primaryRmsVoltage", "V"],
      ["副边有效值", "secondaryRmsVoltage", "V"],
      ["匝数比", "turnsRatio", ""],
    ],
    actions: () => [
      set("升压 1∶2", { inputMode: 0, primaryTurns: 200, secondaryTurns: 400 }),
      set("降压 2∶1", { inputMode: 0, primaryTurns: 400, secondaryTurns: 200 }),
    ],
    note: "铜线圈疏密示意匝数，仪表显示有效值。正负号按交流瞬时电压变化。",
  },
  "sensor-control": {
    key: "threshold",
    hint: "上下拖动阈值指针",
    axis: "y",
    aid: "滞回区间",
    readings: [
      ["传感器", "sensorTemperature", "°C"],
      ["输出", "outputVoltage", "V"],
      ["继电器", "relayOn", ""],
    ],
    actions: () => [set("阶跃标定", { controlMode: 0 }), set("闭环控温", { controlMode: 1 })],
    note: "绿色区间是上下阈值之间的滞回区。闭环模式下，继电器接通才驱动风扇。",
  },
  "oil-film": {
    key: "filmAreaCm2",
    hint: "拖动膜边调铺展面积",
    second: { key: "usedDrops", axis: "y", hint: "下拉滴管调滴数" },
    aid: "面积网格",
    frame: { width: 815, height: 322, depth: 525 },
    tilt: 34,
    angle: 22,
    readings: [
      ["油膜面积", "filmAreaCm2", "cm²"],
      ["纯油体积", "pureOilVolume", "μL", 1e9],
      ["厚度估计", "thicknessNm", "nm"],
    ],
    actions: () => [set("1 滴", { usedDrops: 1 }), set("2 滴", { usedDrops: 2 }), set("面积 200 cm²", { filmAreaCm2: 200 })],
    note: "等面积圆示意油膜边界。面积为测量输入，改变滴数不自动假定铺展面积。",
  },
  "gas-pressure-volume": {
    key: "volumeMl",
    hint: "推拉活塞改变体积",
    second: { key: "temperatureCelsius", hint: "左右拖动旋钮调温" },
    aid: "气体分布",
    frame: { width: 914, height: 414, depth: 205 },
    flow: "分子运动示意",
    readings: [
      ["体积", "volumeMl", "mL"],
      ["绝对压强", "pressureKPa", "kPa"],
      ["表压", "gaugePressureKPa", "kPa"],
    ],
    actions: () => [set("压缩至 20 mL", { volumeMl: 20 }), set("拉至 60 mL", { volumeMl: 60 })],
    note: "显示不同体积下的平衡态。粒子运动为示意，不模拟快速压缩升温。",
  },
  "photoelectric-effect": {
    key: "collectorVoltage",
    hint: "拖旋钮调收集极电压",
    second: { key: "frequencyTHz", hint: "左右拖光源调频率" },
    aid: "电子路径",
    flow: "光电子运动示意",
    readings: [
      ["光子能量", "photonEnergyEv", "eV"],
      ["最大初动能", "maxKineticEnergyEv", "eV"],
      ["光电流", "current", "μA", 1e6],
    ],
    actions: (p, s) => [
      set("低于阈值", { frequencyTHz: Math.max(100, Math.floor(s.thresholdFrequencyTHz / 10) * 10 - 10) }),
      set("高于阈值", { frequencyTHz: Math.min(1500, Math.ceil(s.thresholdFrequencyTHz / 10) * 10 + 60) }),
      set("零偏压", { collectorVoltage: 0 }),
    ],
    note: "电子路径与数量为示意。紫外、红外使用伪彩，光电流由模型给出。",
  },
  "charged-particle-field": {
    key: "magneticFieldMicrotesla",
    hint: "拖动励磁旋钮调磁场",
    aid: "速度与力",
    frame: { width: 750, height: 480, depth: 134 },
    angle: 17,
    tilt: 9,
    readings: [
      ["速率", "speed", "m/s"],
      ["半径", "radius", "m"],
      ["周期", "period", "s"],
    ],
    actions: p => [
      set("反向磁场", { magneticFieldMicrotesla: flip(p, "magneticFieldMicrotesla", 10) }),
      set("零磁场", { magneticFieldMicrotesla: 0 }),
      set("电荷反号", { chargeToMassMillions: flip(p, "chargeToMassMillions", 1) }),
    ],
    note: "点表示磁场向外，叉表示向里。轨迹自动缩放，青色为速度，金色为受力方向。",
  },
};
export const modes: CapacitorMode[] = ["charge", "open", "discharge"];
const switchParameter: HighSchoolParameter = {
  key: "mode",
  label: "回路",
  unit: "",
  min: 0,
  max: 2,
  step: 1,
  defaultValue: 0,
  choices: modes.map((m, value) => ({ value, label: modeLabels[m] })),
};
export const handleParameters = Object.fromEntries(
  HIGH_SCHOOL_EXPERIMENTS.filter(d => d.id !== "double-slit").map(d => {
    const key = guides[d.id as BenchId].key;
    return [d.id, key === "mode" ? switchParameter : d.parameters.find(p => p.key === key)];
  })
) as Record<BenchId, HighSchoolParameter>;

export const secondParameters = Object.fromEntries(
  HIGH_SCHOOL_EXPERIMENTS.flatMap(def => {
    if (def.id === "double-slit") return [];
    const secondary = guides[def.id].second;
    return secondary ? [[def.id, def.parameters.find(p => p.key === secondary.key)]] : [];
  })
) as Partial<Record<BenchId, HighSchoolParameter>>;
export function dialValue(lab: Lab, parameter = handleParameters[lab.experimentId]) {
  const { key } = parameter;
  return key === "mode" ? modes.indexOf(lab.capacitorMode ?? lab.simulation.capacitor?.mode ?? "open") : lab.parameters[key];
}
export function dialText(lab: Lab, p = handleParameters[lab.experimentId]) {
  return (formatParameterValue(p, dialValue(lab, p)) + " " + p.unit).trim();
}
export function snapValue(p: HighSchoolParameter, value: number) {
  if (!Number.isFinite(value)) return null;
  const rounded = p.min + Math.round((value - p.min) / p.step) * p.step;
  return Number(Math.min(p.max, Math.max(p.min, rounded)).toFixed(8));
}
export function applyGrip(lab: Lab, value: number, param = handleParameters[lab.experimentId]) {
  const next = snapValue(param, value);
  if (next === null || next === dialValue(lab, param)) return;
  if (param.key === "mode") {
    if (!lab.capacitorSwitchDisabled) lab.onCapacitorModeChange?.(modes[next]);
  } else lab.onParametersChange?.({ [param.key]: next });
}
export function readouts(lab: Lab) {
  const {
    experimentId: id,
    parameters: p,
    simulation: { state: s },
  } = lab;
  const meter = id === "multimeter" ? multimeterPresentation(p, s) : null;
  return guides[id].readings.map(([label, key, unit, scale = 1]) => {
    let value = formatMetric({ key, value: s[key] * scale }, s);
    if (meter)
      value =
        key === "meterValue" ? meter.display : key === "selectedRange" ? meter.rangeLabel : ["并联", "串联", "隔离"][p.connection];
    if (key === "resultantAngleDegrees" && !s.resultantDirectionDefined) value = "方向未定";
    if (key === "secondaryRmsVoltage" && !s.readingValid) value = "直流不适用";
    if (key === "primaryRmsVoltage" && !s.readingValid) value = "直流输入";
    if (key === "maxKineticEnergyEv" && p.opticalPowerMilliwatts === 0) value = "光源关闭";
    return { label, value, unit: /^[-+0-9]/.test(value) ? unit : "" };
  });
}
