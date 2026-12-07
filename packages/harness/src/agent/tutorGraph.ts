import { AgentStateGraph, GRAPH_END, type AgentTraceStep } from "./stateGraph.ts";
import {
  extractMemoryDraftsFromTurn,
  selectRelevantMemories,
  type LearnerMemoryDraft,
  type LearnerMemoryItem,
  type LearnerMemoryScope
} from "./learnerMemory.ts";
import {
  isPhysicsProblemPrompt,
  mapPhysicsProblemToExperiment,
  type PhysicsProblemMapping
} from "./problemMapper.ts";
import {
  resolveSkillIdForExperiment,
  getBktMasterySnapshots,
  type BktSkillState
} from "./bktMastery.ts";
import {
  createPeerClassmateTurn,
  type PeerClassmateTurn
} from "./peerClassroom.ts";
import { protectedTutorReply } from "./protectedQuestion.ts";

export type TutorAgentIntent =
  | "protected"
  | "problem-to-lab"
  | "socratic-quiz"
  | "peer-debate"
  | "concept-compare"
  | "error-diagnosis"
  | "gaokao-checkpoint"
  | "experiment-coach";

export interface TutorParameterSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  hasChoices?: boolean;
}

export interface GaokaoSceneTelemetry {
  problemIndex: number;
  step?: number;
  subquestion?: string;
  reading?: string;
  explanation?: string;
  stops?: readonly { progress: number; label: string }[];
  title?: string;
  paper?: string;
  progress?: number;
  xLabel?: string;
  xValue?: number;
  yLabel?: string;
  trackedCurve?: string;
  equation?: string;
  revealedSteps?: number;
  relatedExperimentId?: string;
  relatedExperimentName?: string;
}

export interface TutorAgentAction {
  id: string;
  kind: "navigate" | "ask" | "hint" | "apply-params" | "quiz-choice" | "scrub-scene" | "spotlight";
  label: string;
  description: string;
  route?: string;
  prompt?: string;
  hintLevel?: 1 | 2 | 3;
  targetExperimentId?: string;
  paramsPatch?: Record<string, number>;
  skillId?: string;
  quizCorrect?: boolean;
  sceneProgress?: number;
  spotlightSelector?: string;
}

export interface TutorAgentInput {
  scope: LearnerMemoryScope;
  experimentId: string | null;
  experimentName?: string | null;
  question: string;
  memories?: readonly LearnerMemoryItem[];
  crossScopeMemories?: readonly LearnerMemoryItem[];
  bktStates?: readonly BktSkillState[];
  hasMeasurements?: boolean;
  hasWarning?: boolean;
  parameters?: Record<string, number>;
  parameterSpecs?: readonly TutorParameterSpec[];
  recordCount?: number;
  gaokaoScene?: GaokaoSceneTelemetry | null;
}

export interface TutorAgentResult {
  intent: TutorAgentIntent;
  intentLabel: string;
  overrideText: string | null;
  memoryHint: string | null;
  peerTurn: PeerClassmateTurn | null;
  quizSkillId: string | null;
  actions: TutorAgentAction[];
  problemMapping: PhysicsProblemMapping | null;
  newMemories: LearnerMemoryDraft[];
  trace: AgentTraceStep[];
}

interface TutorGraphState extends Record<string, unknown> {
  input: TutorAgentInput;
  intent: TutorAgentIntent;
  intentLabel: string;
  relevantMemories: LearnerMemoryItem[];
  problemMapping: PhysicsProblemMapping | null;
  overrideText: string | null;
  memoryHint: string | null;
  peerTurn: PeerClassmateTurn | null;
  quizSkillId: string | null;
  actions: TutorAgentAction[];
  newMemories: LearnerMemoryDraft[];
}

const INTENT_LABELS: Record<TutorAgentIntent, string> = {
  protected: "安全与证据边界",
  "problem-to-lab": "题目映射实验台",
  "socratic-quiz": "BKT 自适应苏格拉底自测",
  "peer-debate": "情境同桌挑错",
  "concept-compare": "对照概念拆解",
  "error-diagnosis": "实验错因诊断",
  "gaokao-checkpoint": "压轴题临界帧联动",
  "experiment-coach": "实验探究引导"
};

const SOCRATIC_QUIZ_BANK: Record<string, { scenario: string; choices: Array<{ text: string; correct: boolean }>; probe: string }> = {
  lens: {
    scenario: "把焦距 10 cm 的凸透镜固定，物体放在距透镜 15 cm 处。光屏移动后成清晰的像。",
    choices: [
      { text: "成倒立、放大的实像，像距大于 20 cm", correct: true },
      { text: "成倒立、缩小的实像，像距在 10~20 cm 之间", correct: false },
      { text: "光屏上接不到像，只能透过透镜看到虚像", correct: false }
    ],
    probe: "先别急着算公式：15 cm 处于 f 和 2f 之间，对应生活中照相机还是投影仪？点击选项检验并去光具座调一下。"
  },
  "circuit-ohm": {
    scenario: "保持定值电阻不变，把电源电压从 3 V 调到 6 V；再保持电压 6 V 不变，把电阻加倍。",
    choices: [
      { text: "第一次电流加倍，第二次电流减半", correct: true },
      { text: "两次电流都加倍", correct: false },
      { text: "第一次电流不变，第二次电流减半", correct: false }
    ],
    probe: "哪一步是在验证 I 与 U 成正比，哪一步是在验证 I 与 R 成反比？"
  },
  pendulum: {
    scenario: "同一地点，把单摆摆长从 0.5 m 增加到 2.0 m，摆球质量不变，保持小摆角。",
    choices: [
      { text: "周期变为原来的 2 倍", correct: true },
      { text: "周期变为原来的 4 倍", correct: false },
      { text: "周期几乎不变", correct: false }
    ],
    probe: "根据 T² 与 L 的正比关系，L 变成 4 倍时 T 怎么变？选完可以去单摆实验台测两组对比一下。"
  },
  "double-slit": {
    scenario: "保持红光波长和屏距不变，把双缝间距 d 调小为原来的一半。",
    choices: [
      { text: "光屏上相邻亮纹间距 Δx 变宽为原来 2 倍", correct: true },
      { text: "相邻亮纹间距 Δx 变窄为原来一半", correct: false },
      { text: "亮纹间距不变，只是亮度变暗", correct: false }
    ],
    probe: "在 Δx = Lλ/d 中，d 在分母上。去双缝实验台调小 d，看看亮纹是变密还是变疏？"
  },
  "spring-force": {
    scenario: "同一根轻质弹簧在弹性限度内，挂 100 g 砝码时伸长 2.0 cm，再加挂 100 g 砝码。",
    choices: [
      { text: "总伸长量变为 4.0 cm，劲度系数 k 不变", correct: true },
      { text: "总伸长量变为 4.0 cm，劲度系数 k 变为原来 2 倍", correct: false },
      { text: "伸长量不变", correct: false }
    ],
    probe: "劲度系数 k 是由外力决定的，还是由弹簧自身决定的？"
  },
  "capacitor-charge": {
    scenario: "电容器充满电后，把单刀双掷开关从充电挡切到经电阻 R 放电挡，若把电阻 R 换大一倍。",
    choices: [
      { text: "放电变慢，时间常数 τ = RC 增大一倍", correct: true },
      { text: "放电变快，电压瞬间降为零", correct: false },
      { text: "放电快慢不变，只影响最大电压", correct: false }
    ],
    probe: "电阻变大后，放电初始电流变小；电压降到相同剩余比例所需时间会变长还是变短？"
  },
  "sound-features": {
    scenario: "保持发声体的振幅不变，仅将振动频率从 220 Hz 提高到 440 Hz。",
    choices: [
      { text: "音调变高，示波器波形变得更密集，响度基本不变", correct: true },
      { text: "响度变大，示波器波形变得更高，音调不变", correct: false },
      { text: "声速变为原来的 2 倍", correct: false }
    ],
    probe: "波形的“高低”和“疏密”分别对应振幅还是频率？去声音实验场单独拨动频率滑杆看看。"
  },
  "mechanics-buoyancy": {
    scenario: "同一实心金属块挂在测力计下，完全浸没在水中后，继续向下移动 3 cm（未碰容器底）。",
    choices: [
      { text: "排开水的体积不变，浮力不变，测力计示数不变", correct: true },
      { text: "越深水压越大，所以浮力变大，测力计示数变小", correct: false },
      { text: "浮力变小，测力计示数变大", correct: false }
    ],
    probe: "完全浸没后 V排 还随深度变化吗？用称重法 F浮 = G − F′ 在两个深度各记一次对比！"
  },
  "thermal-boiling": {
    scenario: "标准大气压下水已经沸腾（100 ℃），保持加热器持续加热 30 秒且气压不变。",
    choices: [
      { text: "水持续吸热剧烈汽化，但温度保持在 100 ℃ 沸点平台附近", correct: true },
      { text: "继续吸热，水温会稳定上升到 110 ℃ 以上", correct: false },
      { text: "水沸腾后不再需要吸热", correct: false }
    ],
    probe: "观察沸腾温度曲线的水平平台段：如果停止加热，沸腾还能继续吗？"
  },
  "measurement-density": {
    scenario: "将同一块均匀铝块切成体积为 1 : 2 的大小两块，分别测量它们的质量与体积之比。",
    choices: [
      { text: "大块质量是小块 2 倍，但两块的质量与体积之比（密度）相同", correct: true },
      { text: "大块铝的密度是小块铝的 2 倍", correct: false },
      { text: "小块体积小，密度更大", correct: false }
    ],
    probe: "密度 ρ = m/V 反映的是物质本身的属性，还是单个物体的大小？"
  },
  "newton-second-law": {
    scenario: "保持小车与挂码所受的合外力 F 不变，把系统总质量 M（小车与挂码的质量之和）增大为原来的 2 倍。",
    choices: [
      { text: "小车加速度 a 减为原来的一半，a 与 1/M 成正比", correct: true },
      { text: "小车加速度 a 变为原来的 2 倍", correct: false },
      { text: "加速度不变，只是末速度变大", correct: false }
    ],
    probe: "加速度 a = F/M。若只把小车质量加倍，挂码质量保持不变，系统总质量也会加倍吗？"
  },
  "projectile-motion": {
    scenario: "保持平抛小球的抛出高度 h 不变，仅把水平初速度 v₀ 增大为原来的 2 倍（不计空气阻力）。",
    choices: [
      { text: "空中飞行时间 T 不变，水平射程 x 变为原来的 2 倍", correct: true },
      { text: "飞行时间 T 和水平射程都变为原来的 2 倍", correct: false },
      { text: "初速度变大，落地时间 T 变短", correct: false }
    ],
    probe: "平抛运动的落地时间由水平初速度决定，还是仅由竖直下落高度 h 决定？"
  }
};

const QUIZ_EXPERIMENT_BY_SKILL: Record<string, string> = {
  "junior-lens-imaging": "lens",
  "junior-sound-wave": "sound-features",
  "junior-buoyancy": "mechanics-buoyancy",
  "junior-circuit-ohm": "circuit-ohm",
  "junior-thermal": "thermal-boiling",
  "junior-density": "measurement-density",
  "hs-pendulum": "pendulum",
  "hs-double-slit": "double-slit",
  "hs-newton-second-law": "newton-second-law",
  "hs-projectile": "projectile-motion",
  "hs-spring-force": "spring-force",
  "hs-circuit-capacitor": "capacitor-charge"
};

function snapToStep(value: number, { min, max, step }: TutorParameterSpec): number {
  const fullSteps = Math.floor((max - min) / step + 1e-9);
  const steps = Math.min(fullSteps, Math.max(0, Math.round((value - min) / step)));
  return Math.min(max, Math.max(min, Number((min + steps * step).toPrecision(15))));
}

const holdCue = /保持|固定|锁定|维持|不(?:要)?(?:改变|调整|调节|动|改)/u;
const changeCue = /改变|增加|增大|减小|减少|降低|调整|调节|调高|调低|调大|调小|只调|只改|改成|改为|研究|探究|考察|比较/u;
const parameterCue = new RegExp(`${holdCue.source}|${changeCue.source}`, "gu");
const parameterAliases: Record<string, readonly string[]> = {
  amplitudeDegrees: ["摆角"],
  slitSeparationMm: ["双缝间距", "缝距"],
  screenDistance: ["屏距"]
};

function isControlledComparison(input: TutorAgentInput): boolean {
  return Boolean(input.experimentId && input.parameterSpecs?.length && changeCue.test(input.question)
    && (holdCue.test(input.question) || /不变|恒定/u.test(input.question))
    && !/^(?:题目|物理题|这道题)[：:\s]/u.test(input.question.trim()));
}

function selectContrastParameter(question: string, specs: readonly TutorParameterSpec[]): { spec: TutorParameterSpec; direction: number } | undefined {
  const clauses = question.split(/[，,；;。！？!?]/u);
  const mentions = specs.flatMap((spec) => {
    const names = [spec.label, spec.key, ...(parameterAliases[spec.key] ?? [])].sort((a, b) => b.length - a.length);
    const escapedNames = names.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const pattern = new RegExp(escapedNames.join("|"), "gu");
    const roles = new Set<"held" | "change" | "mentioned">();
    const directions = new Set<number>();
    for (const clause of clauses) {
      for (const match of clause.matchAll(pattern)) {
        const before = clause.slice(0, match.index);
        const after = clause.slice(match.index + match[0].length);
        const cue = [...before.matchAll(parameterCue)].at(-1)?.[0] ?? "";
        if (holdCue.test(cue) || /^\s*(?:保持)?(?:不变|固定|恒定)/u.test(after)) roles.add("held");
        else if (changeCue.test(cue) || /调\s*$/u.test(before)) {
          roles.add("change");
          if (/增加|增大|调高|调大/u.test(cue)) directions.add(1);
          if (/减小|减少|降低|调低|调小/u.test(cue)) directions.add(-1);
        }
        else roles.add("mentioned");
      }
    }
    return roles.size ? [{ spec, roles, directions }] : [];
  });
  const explicit = mentions.filter(item => item.roles.has("change"));
  const candidates = explicit.length ? explicit : mentions.filter(item => !item.roles.has("held"));
  const candidate = candidates.length === 1 ? candidates[0] : undefined;
  if (candidate && !candidate.roles.has("held") && candidate.directions.size < 2) {
    return { spec: candidate.spec, direction: [...candidate.directions][0] ?? 0 };
  }
  if (!mentions.length && /规划|下一步|设计(?:一组|一轮|个)?(?:对照|实验)|怎么操作|怎么做/u.test(question)) {
    const spec = specs.find(item => !item.hasChoices);
    if (spec) return { spec, direction: 0 };
  }
}

function buildControlledContrastAction(input: TutorAgentInput): TutorAgentAction | null {
  if (!input.experimentId || !input.parameters || !input.parameterSpecs?.length) return null;
  const selected = selectContrastParameter(input.question, input.parameterSpecs);
  if (!selected) return null;
  const { spec: target, direction } = selected;
  if (!target || target.hasChoices || !Number.isFinite(target.min) || !Number.isFinite(target.max)
    || !Number.isFinite(target.step) || target.max <= target.min || target.step <= 0) return null;
  const current = input.parameters[target.key];
  if (typeof current !== "number" || !Number.isFinite(current) || current < target.min || current > target.max) return null;

  const span = target.max - target.min;
  const candidate = direction ? current + direction * span * 0.35 : current > 0 && current * 1.5 <= target.max
    ? current * (current * 2 <= target.max ? 2 : 1.5)
    : current - span * 0.35 >= target.min
      ? current - span * 0.35
      : current + span * 0.35;
  let nextValue = snapToStep(candidate, target);
  if (Math.abs(nextValue - current) < 1e-9) {
    const useMax = direction ? direction > 0 : current <= (target.min + target.max) / 2;
    nextValue = snapToStep(useMax ? target.max : target.min, target);
  }
  if (Math.abs(nextValue - current) < 1e-9) return null;
  if (direction && (nextValue - current) * direction <= 0) return null;

  const unitSuffix = target.unit ? ` ${target.unit}` : "";
  return {
    id: `contrast-${input.experimentId}-${target.key}`,
    kind: "apply-params",
    label: `控制变量对照：仅把「${target.label}」调至 ${nextValue}${unitSuffix}`,
    description: `锁定其余条件不变，由当前 ${Number(current.toFixed(3))}${unitSuffix} 切换为 ${nextValue}${unitSuffix} 观察响应`,
    targetExperimentId: input.experimentId,
    paramsPatch: { [target.key]: nextValue }
  };
}

function createTutorGraph() {
  const graph = new AgentStateGraph<
    TutorGraphState,
    "classify_intent" | "protected_reply" | "load_memory" | "problem_mapper" | "socratic_quiz" | "peer_debate" | "coach_and_diagnose" | "physics_guardrail" | "extract_memory"
  >({ maxSteps: 10 });

  graph
    .addNode(
      "classify_intent",
      (state) => {
        const q = state.input.question.trim();
        let intent: TutorAgentIntent = "experiment-coach";
        if (protectedTutorReply(q)) {
          intent = "protected";
        } else if (/同桌|小研|挑错|找茬|辩论|同学怎么看/iu.test(q)) {
          intent = "peer-debate";
        } else if (state.input.gaokaoScene && /临界|这一帧|当前画面|跳变|拐点|转折|曲线|滑块|动画|读数|(?:这里|现在).{0,12}(?:变化|转向|方向|为什么|怎么会)|(?:为什么|怎么会).{0,6}(?:这里|现在)/u.test(q)) {
          intent = "gaokao-checkpoint";
        } else if ((!isControlledComparison(state.input) && isPhysicsProblemPrompt(q)) || /找实验|对应.*实验|复现.*题/iu.test(q)) {
          intent = "problem-to-lab";
        } else if (/考考我|出一道题|自测|小测验|巩固练习|给我出题|专练薄弱点|薄弱点/iu.test(q)) {
          intent = "socratic-quiz";
        } else if (/区别|对比|有什么不同|还是.*好/iu.test(q)) {
          intent = "concept-compare";
        } else if (state.input.hasWarning || /为什么不对|报错|异常|偏大|偏小|误差|接错了|不亮|不动/iu.test(q)) {
          intent = "error-diagnosis";
        }
        return { intent, intentLabel: INTENT_LABELS[intent] };
      },
      {
        label: "意图识别",
        summarize: (s) => `识别为「${s.intentLabel}」`
      }
    )
    .addNode(
      "protected_reply",
      (state) => ({ overrideText: protectedTutorReply(state.input.question), memoryHint: null, actions: [] }),
      { label: "安全与证据边界", summarize: () => "已给出安全或记录边界提示" }
    )
    .addNode(
      "load_memory",
      (state) => {
        const relevant = selectRelevantMemories(
          state.input.memories ?? [],
          state.input.scope,
          state.input.experimentId,
          3
        );
        const crossRelevant = (state.input.crossScopeMemories ?? []).filter((m) => m.kind === "misconception").slice(0, 1);
        const top = relevant[0] ?? crossRelevant[0];
        const memoryHint = top
          ? top.scope !== state.input.scope
            ? `跨学段学习衔接（${top.topic}）：${top.summary}`
            : `结合你之前的学习记录（${top.topic}）：${top.summary}`
          : null;
        return { relevantMemories: [...relevant, ...crossRelevant], memoryHint };
      },
      {
        label: "长期记忆检索",
        summarize: (s) => s.relevantMemories.length ? `命中 ${s.relevantMemories.length} 条跨实验记忆` : "暂无历史薄弱点记录"
      }
    )
    .addNode(
      "problem_mapper",
      (state) => {
        const mapping = mapPhysicsProblemToExperiment(state.input.question, state.input.scope);
        if (!mapping) {
          return {
            problemMapping: null,
            overrideText: "我读了这道题，暂时还没精准匹配到具体实验模块。你可以补充核心关键词（比如“凸透镜焦距”“单摆摆长”“欧姆定律”“双缝干涉”“电容器充放电”），我就能帮你一键定位到对应实验台并提取参数。",
            actions: [
              { id: "act-ask-clarify", kind: "ask", label: "用示例题试试看", description: "示例：焦距 10cm 凸透镜前 25cm 处成什么像？", prompt: "题目：一物体放在焦距为 10cm 的凸透镜前 25cm 处，成什么像？" }
            ]
          };
        }
        const paramLine = mapping.extractedParameters.length
          ? `已提取题目参数：${mapping.extractedParameters.map((p) => `${p.label} ${p.symbol} = ${p.value}`).join("，")}。`
          : "题目未包含具体数值，可以先在实验台使用默认参数建立定性对照。";
        const steps = mapping.verificationPlan.map((step, i) => `${i + 1}. ${step}`).join("\n");
        const text = [
          `这道题可在「${mapping.title}」实验台动手验证（关键词匹配参考度 ${Math.round(mapping.confidence * 100)}%）。`,
          paramLine,
          `建议验证步骤：\n${steps}`,
          `先想一想：${mapping.guidingQuestion}`
        ].join("\n\n");

        const actions: TutorAgentAction[] = [];
        if (mapping.labParameterPatch && Object.keys(mapping.labParameterPatch).length > 0) {
          actions.push({
            id: `apply-${mapping.experimentId}`,
            kind: "apply-params",
            label: "一键写入实验台参数",
            description: `自动设定参数：${Object.entries(mapping.labParameterPatch).map(([k, v]) => `${k}=${v}`).join(", ")}`,
            targetExperimentId: mapping.experimentId,
            paramsPatch: mapping.labParameterPatch,
            route: mapping.route
          });
        }
        actions.push(
          {
            id: `nav-${mapping.experimentId}`,
            kind: "navigate",
            label: `前往「${mapping.title}」实验台`,
            description: mapping.grade === "high-school" ? "跳转高中实验室对应模块动手验证" : "跳转初中探索空间对应模块动手验证",
            route: mapping.route
          },
          {
            id: `hint-${mapping.experimentId}`,
            kind: "hint",
            label: "先看一级观察提示",
            description: "不直接看结论，先明确观察重点",
            hintLevel: 1
          }
        );
        return { problemMapping: mapping, overrideText: text, actions };
      },
      {
        label: "题目→实验台映射",
        summarize: (s) => s.problemMapping
          ? `匹配到「${s.problemMapping.title}」${s.problemMapping.labParameterPatch ? "并生成参数写入指令" : ""}`
          : "需要补充物理关键词"
      }
    )
    .addNode(
      "socratic_quiz",
      (state) => {
        const asksWeakest = /薄弱点|最弱|掌握度/iu.test(state.input.question);
        const expId = state.input.experimentId ?? "";
        const available = getBktMasterySnapshots(state.input.bktStates ?? [], state.input.scope)
          .filter((skill) => QUIZ_EXPERIMENT_BY_SKILL[skill.skillId]);
        const currentSkillId = resolveSkillIdForExperiment(state.input.scope, expId);
        const currentSkill = available.find((skill) => skill.skillId === currentSkillId && QUIZ_EXPERIMENT_BY_SKILL[skill.skillId] === expId);
        const attempted = available.filter((skill) => skill.attempts > 0);
        const weakest = [...attempted].sort((a, b) => a.mastery - b.mastery)[0];
        const selected = asksWeakest ? (weakest ?? currentSkill ?? available[0]) : currentSkill;
        if (!selected) {
          return {
            overrideText: "当前实验还没有经过核对的情境自测题。可以先记录一组实验条件和读数，或者去凸透镜、欧姆定律、单摆、双缝、弹簧或电容器实验台练习。",
            quizSkillId: null,
            actions: [{ id: "quiz-plan", kind: "ask", label: "先规划实验步骤", description: "根据当前装置安排一组可验证的对照", prompt: "帮我规划下一步" }]
          };
        }
        const skillId = selected.skillId;
        const quizExperimentId = QUIZ_EXPERIMENT_BY_SKILL[skillId]!;
        const preset = SOCRATIC_QUIZ_BANK[quizExperimentId]!;
        const expName = asksWeakest && weakest
          ? `${selected.label}（当前练习估计 ${selected.masteryPercent}%）`
          : (state.input.experimentName ?? selected.label);
        const memoryMisconception = state.relevantMemories.find((m) => m.kind === "misconception");

        const choicesText = preset.choices.map((c, idx) => `${["A", "B", "C"][idx]}. ${c.text}`).join("\n");
        const text = [
          asksWeakest && !weakest
            ? `还没有已完成的自测记录，先从「${selected.label}」开始练习：`
            : `来一道针对「${expName}」的情境自测：`,
          preset.scenario,
          choicesText,
          preset.probe,
          memoryMisconception ? `（小提醒：你之前在「${memoryMisconception.topic}」上曾犹豫过，这次正好检验一下！）` : ""
        ].filter(Boolean).join("\n\n");

        const actions: TutorAgentAction[] = preset.choices.map((choice, idx) => {
          const letter = ["A", "B", "C"][idx]!;
          return {
            id: `quiz-${letter.toLowerCase()}`,
            kind: "quiz-choice",
            label: `选 ${letter}`,
            description: choice.text,
            skillId,
            quizCorrect: choice.correct,
            prompt: choice.correct
              ? `这道自测题我选 ${letter}（${choice.text}）。请确认我的核心思路，并告诉我还可以调哪个参数做进阶验证？`
              : `这道自测题我选 ${letter}（${choice.text}）。请不要直接告诉我正确答案，给我一个反例或实验台操作线索让我自己发现问题！`
          };
        });

        if (asksWeakest && quizExperimentId !== expId) {
          actions.unshift({
            id: `quiz-nav-${quizExperimentId}`,
            kind: "navigate",
            label: "前往对应实验台验证",
            description: `这道自测对应「${selected.label}」`,
            route: selected.route
          });
        }

        return { overrideText: text, quizSkillId: skillId, actions };
      },
      {
        label: "BKT 自适应出题",
        summarize: (s) => `针对知识点 ${s.quizSkillId ?? "当前实验"} 生成可追踪自测题`
      }
    )
    .addNode(
      "peer_debate",
      (state) => {
        const peerTurn = createPeerClassmateTurn(
          state.input.scope,
          state.input.experimentId,
          state.input.experimentName
        );
        const text = `我把实验同桌「${peerTurn.speakerName}」请过来了，听听他刚才在实验台上的想法——看看你能不能找出他推理里的漏洞！`;
        const actions: TutorAgentAction[] = [
          {
            id: "peer-refute",
            kind: "ask",
            label: "帮小研纠正并验证",
            description: peerTurn.challengePrompt,
            prompt: `针对小研说的“${peerTurn.utterance}”，我觉得有问题：请带我一步步在实验台设计一个反例验证！`
          },
          {
            id: "peer-quiz",
            kind: "ask",
            label: "做道自测巩固一下",
            description: "用 BKT 自测题检验这部分知识点掌握度",
            prompt: "考考我"
          }
        ];
        return { overrideText: text, peerTurn, actions };
      },
      {
        label: "情境同桌讨论",
        summarize: (s) => s.peerTurn ? `同桌「${s.peerTurn.speakerName}」发起观点讨论` : "已启动课堂讨论"
      }
    )
    .addNode(
      "coach_and_diagnose",
      (state) => {
        const actions: TutorAgentAction[] = [];
        const mapping = mapPhysicsProblemToExperiment(state.input.question, state.input.scope);

        if (state.intent === "gaokao-checkpoint" && state.input.gaokaoScene) {
          const gs = state.input.gaokaoScene;
          const stops = Array.isArray(gs.stops) ? gs.stops : [];
          for (const stop of stops) {
            if (!stop || !Number.isFinite(stop.progress) || stop.progress < 0 || stop.progress > 1
              || typeof stop.label !== "string" || !stop.label.trim()) continue;
            if (actions.some(action => action.sceneProgress === stop.progress)) continue;
            actions.push({
              id: `scrub-${gs.problemIndex}-${gs.step ?? "scene"}-${stop.progress}`,
              kind: "scrub-scene",
              label: `定位「${stop.label}」`,
              description: "暂停互动并查看这一状态",
              sceneProgress: stop.progress
            });
            if (actions.length === 8) break;
          }
          if (gs.relatedExperimentId) {
            actions.push({
              id: `nav-gk-exp-${gs.relatedExperimentId}`,
              kind: "navigate",
              label: `去「${gs.relatedExperimentName ?? "关联实验台"}」亲手验证`,
              description: "在高中实验台独立改变单一变量验证本题核心规律",
              route: `/high-school/experiments/${gs.relatedExperimentId}`
            });
          }
          const identity = [`第 ${gs.problemIndex} 组`, gs.subquestion,
            typeof gs.progress === "number" && Number.isFinite(gs.progress) ? `动画进度 ${Math.round(gs.progress * 100)}%` : undefined
          ].filter(Boolean).join(" · ");
          const overrideText = [identity, gs.reading, gs.explanation, gs.equation].filter(Boolean).join("\n");
          return { overrideText, actions };
        }

        if (!isControlledComparison(state.input) && mapping?.labParameterPatch && Object.keys(mapping.labParameterPatch).length > 0) {
          actions.push({
            id: `apply-inline-${mapping.experimentId}`,
            kind: "apply-params",
            label: "一键写入提到参数",
            description: `自动设定参数：${Object.entries(mapping.labParameterPatch).map(([k, v]) => `${k}=${v}`).join(", ")}`,
            targetExperimentId: mapping.experimentId,
            paramsPatch: mapping.labParameterPatch,
            route: mapping.route
          });
        } else {
          const contrastAction = buildControlledContrastAction(state.input);
          if (contrastAction) {
            actions.push(contrastAction);
          } else if (mapping && mapping.experimentId !== state.input.experimentId) {
            actions.push({
              id: `nav-related-${mapping.experimentId}`,
              kind: "navigate",
              label: `切换到「${mapping.title}」对照验证`,
              description: "你的问题涉及该实验的核心规律，可一键前往验证",
              route: mapping.route
            });
          }
        }

        if (state.intent === "error-diagnosis") {
          if (state.input.scope === "junior") {
            actions.push({
              id: "act-spotlight-module",
              kind: "spotlight",
              label: "在实验台上高亮关键操作区",
              description: "用聚光灯圈出当前装置核心演示与操作区域",
              spotlightSelector: "visual"
            });
          }
          actions.push(
            { id: "act-check-current", kind: "ask", label: "核对当前装置与读数", description: "排查当前参数和测量限制", prompt: "帮我检查当前实验" },
            { id: "act-hint-2", kind: "hint", label: "查看二级操作提示", description: "定位具体需要调整的器材步骤", hintLevel: 2 }
          );
        } else if (state.intent === "concept-compare") {
          actions.push(
            { id: "act-next-step", kind: "ask", label: "规划一组对照实验", description: "只改一个变量看清概念差异", prompt: "帮我规划下一步" },
            { id: "act-peer-debate", kind: "ask", label: "听听同桌小研怎么说", description: "和 AI 实验同桌一起辩论找漏洞", prompt: "同桌讨论" }
          );
        } else {
          if (!state.input.hasMeasurements) {
            actions.push({ id: "act-plan-next", kind: "ask", label: "规划下一步操作", description: "结合当前装置获取可执行步骤", prompt: "帮我规划下一步" });
          }
          actions.push({ id: "act-socratic-quiz", kind: "ask", label: "来道情境自测题", description: "边做实验边更新掌握度", prompt: "考考我" });
        }

        return { problemMapping: mapping, actions: actions.slice(0, 4) };
      },
      {
        label: "实验诊断与动作规划",
        summarize: (s) => `生成 ${s.actions.length} 项联动建议`
      }
    )
    .addNode(
      "physics_guardrail",
      (state) => {
        if (state.overrideText && /你已经测得|实测结果表明/u.test(state.overrideText)) {
          return {
            overrideText: state.overrideText
              .replaceAll("你已经测得", "在虚拟实验台可先观察")
              .replaceAll("实测结果表明", "理论模型预计")
          };
        }
        return {};
      },
      {
        label: "模型与读数措辞检查",
        summarize: () => "已检查预设回复的来源措辞；数值仍需由物理模型核对"
      }
    )
    .addNode(
      "extract_memory",
      (state) => {
        const drafts = extractMemoryDraftsFromTurn({
          scope: state.input.scope,
          experimentId: state.problemMapping?.experimentId ?? state.input.experimentId,
          question: state.input.question
        });
        return { newMemories: drafts };
      },
      {
        label: "长期记忆沉淀",
        summarize: (s) => s.newMemories.length ? `提炼 ${s.newMemories.length} 条学习线索` : "本轮无需新增记忆"
      }
    )
    .setEntryPoint("classify_intent")
    .addConditionalEdges("classify_intent", (state) => state.intent === "protected" ? "protected_reply" : "load_memory")
    .addEdge("protected_reply", GRAPH_END)
    .addConditionalEdges("load_memory", (state) => {
      if (state.intent === "problem-to-lab") return "problem_mapper";
      if (state.intent === "socratic-quiz") return "socratic_quiz";
      if (state.intent === "peer-debate") return "peer_debate";
      return "coach_and_diagnose";
    })
    .addEdge("problem_mapper", "physics_guardrail")
    .addEdge("socratic_quiz", "physics_guardrail")
    .addEdge("peer_debate", "physics_guardrail")
    .addEdge("coach_and_diagnose", "physics_guardrail")
    .addEdge("physics_guardrail", "extract_memory")
    .addEdge("extract_memory", GRAPH_END);

  return graph.compile();
}

const compiledTutorGraph = createTutorGraph();

export function runPhysicsTutorAgent(input: TutorAgentInput): TutorAgentResult {
  const { state, trace } = compiledTutorGraph.invoke({
    input,
    intent: "experiment-coach",
    intentLabel: INTENT_LABELS["experiment-coach"],
    relevantMemories: [],
    problemMapping: null,
    overrideText: null,
    memoryHint: null,
    peerTurn: null,
    quizSkillId: null,
    actions: [],
    newMemories: []
  });

  return {
    intent: state.intent,
    intentLabel: state.intentLabel,
    overrideText: state.overrideText,
    memoryHint: state.memoryHint,
    peerTurn: state.peerTurn,
    quizSkillId: state.quizSkillId,
    actions: state.actions,
    problemMapping: state.problemMapping,
    newMemories: state.newMemories,
    trace
  };
}
