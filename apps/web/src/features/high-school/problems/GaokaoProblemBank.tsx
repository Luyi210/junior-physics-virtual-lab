import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Atom, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Droplets, FileText, Magnet, MessageSquare, MoveUpRight, Orbit, PlayCircle, Search, Zap } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { openFeedbackDialog } from "../../../shared/components/feedbackContext";
import { gaokaoSource, loadGaokaoProblem } from "./gaokaoSource";
import { gaokaoVisualTheme } from "./gaokaoVisualThemes";
import type { GaokaoSourceProblem } from "./gaokaoSource";
import { GaokaoStudyTutor } from "./GaokaoStudyTutor";
import { hasPaperCorrection, reviewedStep } from "./paperCorrections";
import { reviewedAnswer } from "./paperAnswers";
import { firstShotForStep, subquestionAnswers, subquestionName } from "./lessonAnswers";
import { LessonDestination } from "./lessonActivity";
import { FieldCheckDisclosure } from "./FieldCheckDisclosure";
import { GaokaoPracticeScene, type ActivePracticeScene } from "./gaokaoPracticeScene";
import { useMobileSceneMode } from "../../../shared/hooks/useMobileSceneMode";
import "../styles/HighSchoolTypography.css";
import "./GaokaoProblemBank.css";

const Scene = lazy(() => import("./GaokaoProcessScene").then(({ GaokaoProcessScene }) => ({ default: GaokaoProcessScene })));
const views = [
  { id: "scene", label: "动态场景", icon: PlayCircle },
  { id: "question", label: "题干与配图", icon: FileText },
  { id: "solution", label: "答案与解析", icon: BookOpen }
] as const;
type View = typeof views[number]["id"];

const displayNumber = (n: number) => String(n).padStart(2, "0");
const shortPaper = (s: string) => s.replace(/^2026\s*年?\s*/u, "");
const subjectIcons = { induction: Magnet, mechanics: MoveUpRight, electric: Zap, particles: Atom, fluid: Droplets };

function matchesSearch(item: typeof gaokaoSource[number], query: string) {
  const value = query.trim().normalize("NFKC").toLowerCase().replace(/\s+/gu, "");
  if (!value) return true;
  const number = /^(?:第)?(\d+)(?:题|组)?$/u.exec(value);
  if (number) return item.index === Number(number[1]);
  return (item.paper + item.title + gaokaoVisualTheme(item.index).label).toLowerCase().includes(value);
}

// These fragments come from the bundled, allowlisted Word conversion.
function PaperText({ html }: { html: string }) {
  return <div className="examfolio-prose" dangerouslySetInnerHTML={{ __html: html }} />;
}

function PaperReading({ index, view, onWatch }: { index: number; view: "question" | "solution"; onWatch: (step: number) => void }) {
  const [source, setSource] = useState<GaokaoSourceProblem | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [stepCount, setStepCount] = useState(1);
  const [checkpoint, setCheckpoint] = useState<number | null>(null);
  useEffect(() => {
    let current = true;
    setFailed(false);
    loadGaokaoProblem(index).then(
      problem => { if (current) setSource(problem); },
      () => { if (current) setFailed(true); }
    );
    return () => { current = false; };
  }, [index, attempt]);

  if (failed) return <div className="examfolio-message" role="alert">题目暂未加载成功。 <button type="button" onClick={() => setAttempt(a => a + 1)}>重新加载</button></div>;
  if (!source) return <p className="examfolio-message" role="status">正在加载题目…</p>;
  if (view === "question") return <div className="examfolio-sheet"><PaperText html={source.questionHtml} /></div>;

  const steps = source.solutionSteps;
  const shown = Math.min(stepCount, steps.length);
  const answers = subquestionAnswers(source);
  return <div className="examfolio-sheet examfolio-solutions">
    <h3>参考答案</h3>
    {!answers.length && <PaperText html={reviewedAnswer(source)}/>}
    <div className="examfolio-answer-list">
    {steps.map((_, i) => {
      const name = subquestionName(index, i);
      return <section className="examfolio-answer" key={i} aria-label={name + "参考答案"}>
        <h4>{name}</h4>
        {answers[i] && <PaperText html={answers[i]}/>}
        <div className="examfolio-answer-actions">
          <button type="button" aria-label={name + "，看本问动态推导"} onClick={() => onWatch(i)}><PlayCircle size={16} aria-hidden="true"/>看本问动态推导</button>
        </div>
        <FieldCheckDisclosure source={source} step={i} open={checkpoint === i} onToggle={() => setCheckpoint(checkpoint === i ? null : i)}/>
      </section>;
    })}
    </div>
    {reviewedAnswer(source) !== source.answerHtml && <details><summary>对照原稿参考答案</summary><PaperText html={source.answerHtml}/></details>}
    {steps.length > 0 && <section aria-label="解题过程" className="examfolio-steps">
      <div className="examfolio-step-heading"><h3>解题过程</h3><span aria-live="polite">已展开 {shown} / {steps.length} 段</span></div>
      {steps.slice(0, shown).map((html, i) => <div className="examfolio-step" key={i}>
        {hasPaperCorrection(index, i) ? <>
          <PaperText html={reviewedStep(source, i)}/>
          <details><summary>对照本问原稿</summary><PaperText html={html}/></details>
        </> : <PaperText html={html}/>}
      </div>)}
      {shown < steps.length
        ? <div className="examfolio-step-controls">
            <button type="button" onClick={() => setStepCount(shown + 1)}>展开下一段 <ArrowRight size={16} /></button>
            <button type="button" onClick={() => setStepCount(steps.length)}>展开全部解析</button>
          </div>
        : steps.length > 1 && <button type="button" className="examfolio-fold" onClick={() => setStepCount(1)}>只看第一段</button>}
    </section>}
  </div>;
}

export function GaokaoProblemBank() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const current = gaokaoSource.find(p => p.index === Number(params.get("q"))) ?? gaokaoSource[0]!;
  const stepParam = params.get("step") ?? "";
  const destination = useMemo(() => {
    if (!/^[1-4]$/u.test(stepParam)) return null;
    const shotId = firstShotForStep(current.index, Number(stepParam) - 1);
    return shotId ? { shotId } : null;
  }, [current.index, stepParam, location.key]);
  const [search, setSearch] = useState("");
  const [mobileIndexOpen, setMobileIndexOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const compact = useMobileSceneMode("(max-width: 640px)");
  const [view, setView] = useState<View>("scene");
  const [modeHost, setModeHost] = useState<HTMLDivElement | null>(null);
  const subject = gaokaoVisualTheme(current.index);
  const SubjectIcon = subjectIcons[subject.id];
  const headingRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const practice = useRef<ActivePracticeScene | null>(null);
  const filtered = gaokaoSource.filter(item => matchesSearch(item, search));
  useEffect(() => {
    if (destination) {
      setView("scene");
      setMobileIndexOpen(false);
      setToolsOpen(false);
    }
  }, [destination]);

  function watchStep(step: number) {
    const next = new URLSearchParams(params);
    next.set("q", String(current.index));
    next.set("step", String(step + 1));
    setParams(next, { preventScrollReset: true });
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "start" });
  }

  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !selected || !list.clientHeight) return;
    const above = selected.offsetTop - list.scrollTop;
    const below = above + selected.offsetHeight - list.clientHeight;
    if (above < 0) list.scrollTop += above;
    else if (below > 0) list.scrollTop += below;
  }, [current.index, mobileIndexOpen, search]);

  function selectQuestion(index: number) {
    if (index !== current.index) {
      const next = new URLSearchParams(params);
      next.set("q", String(index));
      next.delete("step");
      setParams(next, { preventScrollReset: true });
    }
    setMobileIndexOpen(false);
    setToolsOpen(false);
    headingRef.current?.focus({ preventScroll: true });
    // A question can be selected after reading a long solution.
    if (headingRef.current && headingRef.current.getBoundingClientRect().bottom < 0) {
      headingRef.current.scrollIntoView({ block: "start" });
    }
  }

  return <GaokaoPracticeScene.Provider value={practice}><div className="hs-page hs-lab-theme examfolio" data-physics-topic={subject.id} style={{ "--folio-signal": subject.accent } as CSSProperties}>
    <header className="examfolio-bar"><div className="examfolio-bar-inner">
      <span className="examfolio-brand"><Orbit size={25} aria-hidden="true" />格物实验室</span>
      <span className="examfolio-collection">高考物理压轴题</span>
      <button className="examfolio-index-toggle" type="button" aria-label="选择题目" aria-expanded={mobileIndexOpen} aria-controls="examfolio-picker" onClick={() => setMobileIndexOpen(open => !open)}>
        高考题库 <ChevronDown size={14} aria-hidden="true"/>
      </button>
      <button type="button" className="examfolio-feedback" aria-label="反馈与联系" aria-haspopup="dialog" onClick={() => openFeedbackDialog("bug")}><MessageSquare size={16} aria-hidden="true"/><span>反馈</span></button>
      <Link to="/high-school/problems" aria-label="返回题目可视化"><ArrowLeft size={16} aria-hidden="true" /><span className="examfolio-wide-name">返回题目可视化</span><span className="examfolio-short-name">题目可视化</span></Link>
    </div>
    </header>
    <main className="examfolio-main">
      <div className="examfolio-layout">
        <aside className={'examfolio-index' + (mobileIndexOpen ? ' is-open' : '')} aria-label="题目目录">
          <div className="examfolio-index-heading"><h2>试卷目录</h2><span>2026 · {gaokaoSource.length} 组</span></div>
          <div className="examfolio-picker" id="examfolio-picker">
            <label className="examfolio-search"><Search size={16} aria-hidden="true" /><input type="search" value={search} onChange={e => setSearch(e.target.value)} aria-label="搜索组号、卷名或知识点" placeholder="搜索题目、试卷或知识点" /></label>
            <div className="examfolio-list" ref={listRef}>
              {filtered.map(item => <button key={item.index} type="button" aria-current={item.index === current.index ? "true" : undefined} onClick={() => selectQuestion(item.index)}>
                <span className="examfolio-number">{displayNumber(item.index)}</span>
                <span><strong>{item.title}</strong><small>{shortPaper(item.paper)}<span aria-hidden="true"> · </span>{item.originalNo}</small></span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>)}
              {!filtered.length && <p role="status">没有匹配的题目 <button type="button" onClick={() => setSearch("")}>清除搜索</button></p>}
            </div>
          </div>
        </aside>
        <article className="examfolio-desk" data-tools={toolsOpen}>
          <header className="examfolio-question-heading">
            <div className="examfolio-heading-text"><p><span className="examfolio-subject"><SubjectIcon size={16} aria-hidden="true"/>{subject.label}</span><span>{shortPaper(current.paper)}<span aria-hidden="true"> · </span>{current.originalNo}</span></p><h1 ref={headingRef} tabIndex={-1}>{current.title}</h1></div>
            <button type="button" className="examfolio-tools-toggle" aria-expanded={toolsOpen} aria-controls="examfolio-tools examfolio-nearby" onClick={() => setToolsOpen(open => !open)}>题目选项 <ChevronDown size={14} aria-hidden="true"/></button>
            <div className="examfolio-nav" id="examfolio-nearby">
              <button type="button" aria-label="上一题" title="上一题" disabled={current.index === 1} onClick={() => selectQuestion(current.index - 1)}><ChevronLeft size={19} /></button>
              <span aria-label={`第 ${current.index} 组，共 ${gaokaoSource.length} 组`}><b>{displayNumber(current.index)}</b> / {gaokaoSource.length}</span>
              <button type="button" aria-label="下一题" title="下一题" disabled={current.index === gaokaoSource.length} onClick={() => selectQuestion(current.index + 1)}><ChevronRight size={19} /></button>
            </div>
          </header>
          <div className="examfolio-toolbar" id="examfolio-tools">
          <div className="examfolio-tabs" ref={tabsRef} role="tablist" aria-label="题目内容" onKeyDown={event => {
            const pos = views.findIndex(item => item.id === view);
            const next = { ArrowLeft: (pos + views.length - 1) % views.length, ArrowRight: (pos + 1) % views.length, Home: 0, End: views.length - 1 }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            setView(views[next]!.id);
            tabsRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
          }}>
            {views.map(({ id, label, icon: Icon }) => <button key={id} type="button" id={'examfolio-tab-' + id} role="tab" tabIndex={id === view ? 0 : -1} aria-selected={id === view} aria-controls="examfolio-content" onClick={() => setView(id)}><Icon size={17} aria-hidden="true" />{label}</button>)}
          </div>
          <div className="examfolio-mode-slot" ref={setModeHost} hidden={view !== "scene"}/>
          </div>
          <div id="examfolio-content" className={'examfolio-content view-' + view} role="tabpanel" aria-labelledby={'examfolio-tab-' + view} tabIndex={0}>
            <div hidden={view !== "scene"}><LessonDestination.Provider value={destination}><Suspense fallback={<p className="examfolio-message" role="status">正在加载动态场景…</p>}><Scene key={current.index} index={current.index} active={view === "scene" && !(compact && mobileIndexOpen)} modeHost={modeHost}/></Suspense></LessonDestination.Provider></div>
            {view !== "scene" && <PaperReading key={current.index} index={current.index} view={view} onWatch={watchStep}/>}
          </div>
        </article>
      </div>
    </main>
    <GaokaoStudyTutor index={current.index} view={view} initiallyOpen={params.get("tutor") === "open"} />
  </div></GaokaoPracticeScene.Provider>;
}
