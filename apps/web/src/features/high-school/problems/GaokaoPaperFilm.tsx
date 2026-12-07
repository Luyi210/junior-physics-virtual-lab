import { useEffect, useMemo, useState, type ReactNode } from "react";
import { getGaokaoTutorPrompts } from "@physics-lab/knowledge/gaokao-tutor";
import { loadGaokaoProblem, type GaokaoSourceProblem } from "./gaokaoSource";
import { gaokaoSubquestionHint } from "./gaokaoSubquestionHints";
import { gaokaoSceneModel } from "./gaokaoSceneModels";
import { ProblemLessonPlayer, type LessonShot } from "./ProblemLessonPlayer";
import { useMobileSceneMode } from "../../../shared/hooks/useMobileSceneMode";
import { DerivationFigure, frameAtBlock, paperPlates } from "./plates/DerivationFigure";
import { paperCorrection, sourceBlocks } from "./paperCorrections";
import { subquestionName } from "./lessonAnswers";
import { LessonAnswerReference } from "./LessonAnswerReference";
import "./GaokaoPaperFilm.css";

// The order follows the source solution sections. Shanghai combines two original questions.
const tasks: Record<number, readonly string[]> = {
  2: ["求共速后的原子核动能", "由动能损失分析电子信号"],
  3: ["从端电压还原感应电动势", "求金属细条所受的安培力", "由相邻脉冲预测下一峰值", "由峰值求汽车加速度"],
  4: ["求 A 球初次碰后的速度", "判断弹簧何时储能最多", "利用再次相碰确定质量比"],
  5: ["画出输电线的磁场方向", "求甲方案的推力与热功率", "比较两种接法的电流与功耗"],
  6: ["求速度选择器与Ⅰ区的磁场", "沿半圆逐段累计飞行时间", "让两粒子在 x 轴上同向相遇"],
  7: ["求释放瞬间的共同加速度", "找出相对滑动的临界速度", "按相对位移计算摩擦生热"],
  8: ["由缓慢平衡求板间电压", "求碰板前单根绳的拉力", "分电压区间求最大动能"],
  9: ["从力–位移图求外力做功", "求悬挂物质量与动摩擦因数", "剪绳后追踪最左位置"],
  10: ["从释放点求首次到达 A 的速率", "由动量变化求首次碰撞冲量", "筛选发生第二次碰撞的条件"],
  11: ["求小球触地时的速率", "求着地速度的方向", "分析分裂时的能量与落点"],
  12: ["由激光波长求光子能量", "由飞行时间求加速电压和比荷", "选择额外测量量求粒子质量"],
  13: ["由装置运动求小球直径", "求相对速率和两次碰撞间隔", "逐次追踪球壳到首次落地"],
  14: ["还原电子初始横向动量", "合成离子到达探测器时的动量", "定位电子在上探测器的落点"],
  15: ["由指定棒速求安培力", "判定稳定速度并求合力做功", "寻找有两个稳定速度的阻值"],
  16: ["由Ⅰ区圆弧半径求速率", "拼接分区运动的周期", "用再次相碰约束加速器位置"],
  17: ["求 P 与 1 号弹球碰后速度", "逐级追踪弹球并判断通关条件"],
  18: ["求滑块的动量增量和方向", "由冲量求平均合力", "求恒力作用到中途时的速度"],
  19: ["求初始安培力的大小与方向", "找出最大速率及其位置", "分析电流范围与安培力做功"],
  20: ["由压强差求驱动力与功率", "联立两种阻力求稳态流速", "用能量收支判断吸热条件"],
  21: ["求电子经过样品时的动能改变量", "连接板内外轨迹求屏上偏移", "由光斑间距与强度还原寿命"],
  22: ["求粒子穿过小孔时的速度方向", "追踪碰板后的再次入场与落点", "按撞击点数划分电压范围"]
};

type PaperShot = LessonShot & (
  | { kind: "intro" | "model" }
  | { kind: "derivation"; step: number; page: number; pages: number; blockOffset: number; blocks: string[]; weights: number[] }
);

const plainText = (html: string) => html.replace(/<[^>]+>/gu, "").trim();

export function splitPaperQuestion(source: GaokaoSourceProblem) {
  const stem: string[] = [];
  const questions: string[][] = [];
  let section = stem;
  for (const block of sourceBlocks(source.questionHtml)) {
    const line = plainText(block);
    // In the collection the second Shanghai question begins an unnumbered paragraph.
    if (/^[(（][1-9][）)]/u.test(line) || (source.index === 3 && line.startsWith("已知圆柱笼的半径"))) {
      section = [];
      questions.push(section);
    }
    section.push(block);
  }
  return { stem: stem.join(""), questions: questions.map(parts => parts.join("")) };
}
function readingWeight(block: string) {
  const symbols = plainText(block).length;
  const formulas = block.match(/<math\b/gu)?.length ?? 0;
  const extra = block.includes("<table") ? 6 : block.includes("<img") ? 4 : 0;
  return Math.min(22, Math.max(4, Math.ceil(symbols / 7) + Math.min(8, formulas) + extra));
}

export function buildPaperShots(source: GaokaoSourceProblem): readonly PaperShot[] {
  const shots: PaperShot[] = [
    { id: "read", title: "读题，确定要研究的过程", group: "题设", duration: 8 + tasks[source.index].length * 5, kind: "intro" },
    { id: "model", title: gaokaoSceneModel(source.index)!.title, group: "现象演示", duration: 17, kind: "model" }
  ];
  source.solutionSteps.forEach((html, step) => {
    const pages: string[][] = [];
    let pageWeight = 0;
    for (const block of sourceBlocks(html)) {
      const weight = readingWeight(block);
      if (!pages.length || pages[pages.length - 1].length >= 4 || pageWeight + weight > 30) {
        pages.push([]);
        pageWeight = 0;
      }
      pages[pages.length - 1].push(block);
      pageWeight += weight;
    }
    const number = subquestionName(source.index, step);
    let blockOffset = 0;
    pages.forEach((blocks, page) => {
      const weights = blocks.map(readingWeight);
      const group = pages.length === 1 ? number : `${number} · 板书 ${page + 1}/${pages.length}`;
      shots.push({
        id: `work-${step + 1}-${page + 1}`, group, title: tasks[source.index][step],
        duration: 5 + weights.reduce((a, b) => a + b, 0), kind: "derivation", step, page, pages: pages.length, blockOffset, blocks, weights
      });
      blockOffset += blocks.length;
    });
  });
  return shots;
}

function markup(html: string) {
  // Only prebuilt, allowlisted fragments from the local Word import arrive here.
  return <div className="paper-film-prose" dangerouslySetInnerHTML={{ __html: html }}/>;
}

function OriginalText({ summary, html, pause }: { summary: string; html: string; pause: () => void }) {
  return <details className="paper-film-original" onToggle={event => { if (event.currentTarget.open) pause(); }}>
    <summary>{summary}</summary>{markup(html)}
  </details>;
}

function Intro({ source, progress, pause, seekInShot }: {
  source: GaokaoSourceProblem; progress: number; pause: () => void; seekInShot: (fraction: number) => void;
}) {
  const reading = useMemo(() => {
    const {stem, questions} = splitPaperQuestion(source);
    const images = stem.match(/<img\b[^>]*>/gu) ?? [];
    return { stem: stem.replace(/<img\b[^>]*>/gu, ""), images, questions };
  }, [source]);
  const notes = getGaokaoTutorPrompts(source.index);
  const aims = tasks[source.index];
  const active = Math.min(aims.length - 1, Math.floor(progress * aims.length + 1e-8));
  return <div className="paper-film">
    <div className={'paper-film-intro' + (reading.images.length ? ' with-figure' : '')}>
      {reading.images.length > 0 && <figure className="paper-film-plate">{markup(reading.images.join(""))}<figcaption>题干配图</figcaption></figure>}
      <div className="paper-film-reader">
        <p className="paper-film-lead">{notes.read}</p>
        <ol className="paper-film-aims" aria-label="本组要求">
          {aims.map((title, i) => <li key={title}>
            <button type="button" aria-current={i === active ? "step" : undefined} onClick={() => seekInShot(i / aims.length)}>
              <span aria-hidden="true">{i + 1}</span>{title}
            </button>
          </li>)}
        </ol>
      </div>
    </div>
    {!reading.images.length && <div className="paper-film-stem">{markup(reading.stem)}</div>}
    <div className="paper-film-question" key={active}><strong>当前小问原文</strong>{markup(reading.questions[active])}</div>
    <OriginalText summary="阅读完整题设与各小问" html={source.questionHtml} pause={pause}/>
  </div>;
}

function Derivation({ source, shot, progress, pause }: {
  source: GaokaoSourceProblem; shot: Extract<PaperShot, { kind: "derivation" }>; progress: number; pause: () => void
}) {
  const elapsed = progress * shot.duration;
  let nextAt = 0;
  let count = 0;
  for (const weight of shot.weights) {
    if (elapsed < nextAt) break;
    count++;
    nextAt += weight;
  }
  return <div className="paper-film">
    <p className="paper-film-lead">{gaokaoSubquestionHint(source.index, shot.step)}</p>
    <div className="paper-film-derivation">
    <DerivationFigure plate={paperPlates[source.index][shot.step]} block={shot.blockOffset + count - 1}/>
    <div className="paper-film-board" aria-label="逐行推导">
      <div className="paper-film-boardhead"><strong>推导板书</strong><span>{count} / {shot.blocks.length}</span></div>
      {shot.blocks.slice(0, count).map((block, i) => {
        const corrected = paperCorrection(source.index, shot.step, shot.blockOffset + i);
        return <div key={i} className="paper-film-line" data-current={i === count - 1}>
          {corrected ? <><small className="paper-film-correction">讲解校订</small><div className="paper-film-prose"><p>{corrected}</p></div></> : markup(block)}
        </div>;
      })}
    </div>
    </div>
    <LessonAnswerReference source={source} step={shot.step} pause={pause}
      focus={frameAtBlock(paperPlates[source.index][shot.step], shot.blockOffset + count - 1).active.description}/>
  </div>;
}

type RenderModel = (progress: number, apparatusOnly?: boolean) => ReactNode;

function LoadedPaperFilm({ source, renderModel }: { source: GaokaoSourceProblem; renderModel: RenderModel }) {
  const shots = useMemo(() => buildPaperShots(source), [source]);
  const compact = useMobileSceneMode("(max-width: 640px)");
  return <ProblemLessonPlayer shots={shots} renderFrame={(shot, progress, _, pause, seekInShot) => {
    if (shot.kind === "intro") return <>{compact && renderModel(progress, true)}<Intro key={shot.id} source={source} progress={progress} pause={pause} seekInShot={seekInShot}/></>;
    if (shot.kind === "derivation") return <Derivation key={shot.id} source={source} shot={shot} progress={progress} pause={pause}/>;
    return <div className="paper-film-model">{renderModel(progress)}</div>;
  }}/>;
}

export function GaokaoPaperFilm({ index, renderModel }: { index: number; renderModel: RenderModel }) {
  const [source, setSource] = useState<GaokaoSourceProblem | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setError(false);
    loadGaokaoProblem(index).then(data => { if (current) setSource(data); }, () => { if (current) setError(true); });
    return () => { current = false; };
  }, [index, attempt]);
  if (error) return <p className="examfolio-message" role="alert">讲解资料暂时没有载入。<button type="button" onClick={() => setAttempt(n => n + 1)}>重新加载</button></p>;
  if (source?.index !== index) return <p className="examfolio-message" role="status">正在准备本组分步讲解…</p>;
  return <LoadedPaperFilm key={index} source={source} renderModel={renderModel}/>;
}
