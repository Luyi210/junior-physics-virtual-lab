import { type HarnessEventType, type HarnessArea } from "@physics-lab/harness";

export const eventNames: Record<HarnessEventType, string> = {
  "module.entered": "进入实验情境",
  "control.changed": "调整实验参数",
  "simulation.toggled": "改变动态状态",
  "configuration.changed": "切换实验配置",
  "scene.navigated": "旋转或缩放三维场景",
  "view.changed": "切换三维观察视角",
  "observation.created": "保存一条观察",
  "insight.read": "查看方法提示",
  "dialogue.asked": "向探究伙伴提问"
};

export const areaNames: Record<HarnessArea, string> = {
  optics: "光现象",
  lens: "透镜",
  sound: "声现象",
  mechanics: "运动与力",
  circuit: "电与磁",
  thermal: "热与物态",
  measurement: "质量与密度"
};

export const moduleNames: Record<string, string> = {
  overview: "光学探究总览",
  dispersion: "光的色散",
  straight: "光的直线传播",
  reflection: "光的反射",
  refraction: "光的折射",
  "color-mix": "色光三原色",
  celestial: "日食与月食",
  "plane-mirror": "平面镜成像",
  "curved-mirror": "凹面镜与凸面镜",
  "invisible-light": "红外线与紫外线",
  magnifier: "放大镜",
  bench: "凸透镜成像",
  lens: "凸透镜精密工作台",
  camera: "照相机",
  eye: "人的眼睛",
  correction: "视力矫正",
  instruments: "望远镜与显微镜",
  "sound-overview": "声音实验场总览",
  "sound-medium": "声音的产生与传播",
  "sound-features": "响度、音调和音色",
  "sound-noise": "噪声的产生与控制",
  "sound-echo": "听不见的声音与回声测距",
  "sound-campus": "校园声环境工程挑战",
  "sound-auditorium": "礼堂建筑声学设计",
  "sound-microphone": "真实声音采集与波形",
  "mechanics-overview": "力学工坊总览",
  "mechanics-speed": "路程、时间与速度",
  "mechanics-friction": "影响滑动摩擦力的因素",
  "mechanics-lever": "探究杠杆的平衡条件",
  "mechanics-pressure": "压力作用效果与压强",
  "mechanics-buoyancy": "称重法测浮力与液体密度",
  "circuit-overview": "电学连接室总览",
  "circuit-basic": "串联与并联电路",
  "circuit-ohm": "电流与电压、电阻的关系",
  "circuit-power": "测量用电器的电功率",
  "circuit-magnet": "通电螺线管与电磁铁",
  "thermal-overview": "热学观察站总览",
  "thermal-thermometer": "温度计的使用与读数",
  "thermal-boiling": "观察水的沸腾",
  "thermal-melting": "冰的熔化温度曲线",
  "thermal-evaporation": "影响蒸发快慢的因素",
  "measurement-overview": "物质测量室总览",
  "measurement-balance": "用托盘天平测量质量",
  "measurement-mass-volume": "探究质量与体积的关系",
  "measurement-density": "测量不规则固体的密度",
  "measurement-liquid-density": "测量液体的密度"
};

export function formatModuleName(module: string): string {
  return moduleNames[module] ?? module.replaceAll("-", " ");
}

export type PanelView = "dialogue" | "tutorial" | "review";
