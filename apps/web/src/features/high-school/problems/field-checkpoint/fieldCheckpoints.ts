import { chargedTrack, launchDelay, meetTime } from "../gaokaoSceneModels";

export type QuestionStep = 0 | 1 | 2;
export type XY = [number, number];

// Position is expressed in h for the first question and mv/(qB) thereafter.
// In the selector and region I the speed is constant. Normalise time by path length.
const straightLength = 1.5;
const initialPathLength = straightLength + Math.PI / 2;
export const selectorExit = straightLength / initialPathLength;
export const arrivalTime = 29 * Math.PI / 60;
export const firstReturn = launchDelay + Math.PI / 12;
export const answerMass = 17 / 10;
export const meetingX = 34 / 15;

export function position(step: QuestionStep, progress: number, particle: "a" | "b", mass: number): XY {
  const fraction = Math.max(0, Math.min(1, progress));
  if (step === 0) {
    const distance = fraction * initialPathLength;
    if (distance <= straightLength) return [-2.5 + distance, 1];
    const angle = distance - straightLength;
    return [-1 + Math.sin(angle), Math.cos(angle)];
  }
  const time = fraction * (step === 1 ? arrivalTime : meetTime);
  const [x, y] = particle === "a" ? chargedTrack(time, 1) : chargedTrack(time - launchDelay, mass);
  return [x, y];
}

export function explanation(step: QuestionStep, p: number) {
  if (step === 0) {
    if (p < selectorExit) return "粒子沿直线通过选择器。电场力 qE 向下，洛伦兹力 qvB₀ 向上，大小相等。";
    if (p < 1) return "进入Ⅰ区后，磁场朝纸面外，粒子向下弯。圆心在 (−h,0)，圆弧半径等于 h。";
    return "到 O 点时速度竖直向下。由 qE = qvB₀ 和 qvB₁ = mv²/h，得 B₀ = E/v，B₁ = mv/(qh)。";
  }
  if (step === 1) {
    const time = p * arrivalTime;
    if (time < launchDelay) return "O → A：磁场为 5B，粒子沿下半圆向右，用时 πm/(5qB)。";
    if (time < firstReturn) return "A → B：磁场增强为 12B，上半圆更小，粒子向左返回，用时 πm/(12qB)。";
    if (p < 1) return "B → P：粒子再次进入 5B 区，向右走完第二个下半圆，用时 πm/(5qB)。";
    return "在 P 点累加三段时间，t = [1/5 + 1/12 + 1/5]πm/(qB) = 29πm/(60qB)。";
  }
  if (p * meetTime < launchDelay) return "a 先出发。它第一次向上穿过 x 轴时，b 才从 O 点沿 −y 方向进入Ⅱ区。";
  if (p < 1) return "两粒子带同样的电荷、速率相同。质量越大，半径与半周期越大。同时观察它们向上穿越 x 轴的位置。";
  return "此刻 a 第 9 次向上穿越 x 轴。在下方试选 M/m，检查 b 是否在同一位置、同一时刻向上穿越。";
}

type Choice = { label: string; correct?: true; feedback: string; mass?: number; evidenceProgress?: number };
type Exercise = {
  title: string; prompt: string; choices: readonly Choice[];
  stops: readonly { name: string; progress: number }[];
};
export const exercises: readonly [Exercise, Exercise, Exercise] = [
  {
    title: "力平衡与圆弧半径",
    prompt: "粒子在选择器内向右做直线运动，洛伦兹力朝哪个方向？",
    choices: [
      { label: "沿 +y 向上", correct: true, feedback: "向上的磁力抵消向下的电场力，故 B₀ = E/v。继续走到 O，把Ⅰ区的半径 h 代入 qvB₁ = mv²/h。" },
      { label: "沿 −y 向下", feedback: "电场力已经向下。若磁力也向下，粒子会向下偏离。回看选择器内两个力箭头。" },
      { label: "沿 +x 向右", feedback: "磁力始终与速度垂直。速度沿 +x，可先排除沿 +x 的力。" }
    ],
    stops: [{name:"选择器内",progress:0}, {name:"进入Ⅰ区",progress:selectorExit}, {name:"抵达 O",progress:1}]
  },
  {
    title: "逐段累计飞行时间",
    prompt: "哪一组半圆能使粒子到达 P 点？",
    choices: [
      { label: "下、上", evidenceProgress:firstReturn/arrivalTime, feedback: "两段后位于 B，横坐标只有 7mv/(30qB)。还需要在Ⅱ区再向右走一个大半圆。" },
      { label: "下、上、下", correct: true, feedback: "三段磁场依次为 5B、12B、5B。每段用时为所在磁区的半周期，总时间为 29πm/(60qB)。" },
      { label: "上、下、上", evidenceProgress:0, feedback: "从 O 点出发时速度沿 −y，粒子先进入 x 轴下方的Ⅱ区。试着从 O 沿轨迹看第一段。" }
    ],
    stops: [{name:"O 出发",progress:0},{name:"A 向上",progress:launchDelay/arrivalTime},{name:"B 向下",progress:firstReturn/arrivalTime},{name:"到达 P",progress:1}]
  },
  {
    title: "改变质量，检验相遇条件",
    prompt: "a 第 9 次向上穿越 x 轴时，试选 M/m，让 b 与 a 同地、同向。",
    choices: [
      { label: "M/m = 1", mass:1, feedback:"两粒子的半径和半周期一样，但 b 晚出发。在图上比较这个时刻两粒子的位置。" },
      { label: "M/m = 3/2", mass:1.5, feedback:"b 的半径已经增大。观察菱形 b，它在给定时刻还没有与 a 在轴上重合。" },
      { label: "M/m = 17/10", mass:answerMass, correct:true, feedback:"位置、时刻和方向都吻合。设 a、b 分别第 n、k 次向上穿轴，联立位置、时间条件得 10n − 17k = 5。最小正整数解为 n = 9、k = 5，M = 17m/10，首次相遇在 x₁ = 34mv/(15qB)。" }
    ],
    stops: [{name:"a 从 O 出发",progress:0},{name:"b 开始运动",progress:launchDelay/meetTime},{name:"a 第 9 次向上",progress:1}]
  }
];
