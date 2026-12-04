import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowUp, BookOpen, ChartNoAxesCombined, ChevronDown, Lightbulb, ListOrdered, Square, X } from "lucide-react";
import { getHighSchoolRecordScope, isCurrentHighSchoolRecordScope, subscribeHighSchoolRecordScope, type HighSchoolRecordScope } from "../../../data/highSchoolRecordScope";
import { useDraggableLauncher } from "../../../shared/hooks/useDraggableLauncher";
import { createLiliConversationId } from "../assistant/liliConversationContext";
import { canRequestLiliNetwork, requestLiliForScope } from "../assistant/liliRequest";
import { capybaraPortrait, type CapybaraState } from "./capybaraPortraits";
import { gaokaoSource, loadGaokaoProblem, type GaokaoSourceProblem } from "./gaokaoSource";
import { getGaokaoTutorPrompts } from "@physics-lab/knowledge/gaokao-tutor";
import { newTutorProgress, respondToStudyQuestion, studyNetworkQuestion, studyViewNames, type StudyResponse, type StudyView } from "./gaokaoTutorReply";
import "./GaokaoStudyTutor.css";

const choices = [
  { label: "读题", icon: BookOpen }, { label: "给个提示", icon: Lightbulb },
  { label: "观察动画", icon: ChartNoAxesCombined }, { label: "看解析", icon: ListOrdered }
] as const;
type Props = { index: number; view: StudyView };
type Entry = { id: number; question: string; reply: StudyResponse; origin: "题库引导" | "在线 AI" | "在线服务未提供 AI 回答 · 题库引导" };

export function GaokaoStudyTutor({ initiallyOpen = false, ...props }: Props & { initiallyOpen?: boolean }) {
  const scope = useSyncExternalStore(subscribeHighSchoolRecordScope, getHighSchoolRecordScope, getHighSchoolRecordScope);
  const [open, setOpen] = useState(initiallyOpen);
  return <StudySession key={`${props.index}:${scope.key}:${scope.revision}`} {...props} scope={scope} open={open} setOpen={setOpen} />;
}

function StudySession({ index, view, scope, open, setOpen }: Props & { scope: HighSchoolRecordScope; open: boolean; setOpen: (value: boolean) => void }) {
  const group = gaokaoSource.find(item => item.index === index)!;
  const [source, setSource] = useState<GaokaoSourceProblem | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [progress, setProgress] = useState(newTutorProgress);
  const [inFlight, setInFlight] = useState("");
  const [conversationId] = useState(createLiliConversationId);
  const pending = useRef<AbortController | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const dialogue = useRef<HTMLDivElement>(null);
  const sequence = useRef(0);
  const drag = useDraggableLauncher("gaokao-capybara", launcher, !open);
  const last = entries.at(-1);
  const portrait: CapybaraState = inFlight ? "think" : last?.reply.state ?? "idle";
  const online = Boolean(conversationId && canRequestLiliNetwork(scope));

  useEffect(() => {
    if (!open || source) return;
    let active = true;
    setLoadError(false);
    loadGaokaoProblem(index).then(data => { if (active) setSource(data); }, () => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [index, open, retry, source]);
  useEffect(() => () => { pending.current?.abort(); pending.current = null; }, []);
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = panel.current;
    if (!open || !element || !viewport) return;
    const fitKeyboard = () => {
      const obscured = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      element.style.setProperty("--capy-keyboard", `${obscured}px`);
      element.style.setProperty("--capy-visible-height", `${viewport.height}px`);
    };
    fitKeyboard();
    viewport.addEventListener("resize", fitKeyboard);
    viewport.addEventListener("scroll", fitKeyboard);
    return () => {
      viewport.removeEventListener("resize", fitKeyboard);
      viewport.removeEventListener("scroll", fitKeyboard);
    };
  }, [open]);
  useEffect(() => {
    if (!open || !dialogue.current) return;
    if (inFlight) { dialogue.current.scrollTop = dialogue.current.scrollHeight; return; }
    const latest = dialogue.current.lastElementChild;
    if (latest && entries.length) dialogue.current.scrollTop = latest.getBoundingClientRect().top - dialogue.current.getBoundingClientRect().top + dialogue.current.scrollTop;
  }, [entries, inFlight, open]);

  function dismiss() {
    if (pending.current) stop();
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }));
  }
  async function ask(raw: string, typed = false) {
    const question = raw.trim();
    if (!source || !question || pending.current || (online && !isCurrentHighSchoolRecordScope(scope))) return;
    if (typed) setDraft("");
    const { reply: local, progress: next } = respondToStudyQuestion(source, question, progress, view);
    let reply = local;
    let origin: Entry["origin"] = "题库引导";
    if (typed && online && conversationId) {
      const controller = new AbortController();
      pending.current = controller;
      setInFlight(question);
      const interrupted = new Promise<never>((_, reject) => {
        controller.signal.addEventListener("abort", () => reject(new Error("已停止提问")), { once: true });
      });
      const timer = window.setTimeout(() => controller.abort(), 50000);
      try {
        const result = await Promise.race([requestLiliForScope({
          scope, signal: controller.signal,
          request: { conversationId, gaokaoProblemIndex: index, question: studyNetworkQuestion(source, question, view), context: null,
            recentDialogue: entries.slice(-3).map(entry => ({ experimentId: null, question: entry.question, answer: entry.reply.text.slice(0, 2400) })) },
          localReply: { text: local.text, suggestions: [], sources: [], mode: "guided" }
        }), interrupted]);
        if (result.mode === "ai") { reply = { state: "explain", text: result.text }; origin = "在线 AI"; }
        else origin = "在线服务未提供 AI 回答 · 题库引导";
      } catch { origin = "在线服务未提供 AI 回答 · 题库引导"; }
      finally { window.clearTimeout(timer); }
      if (pending.current !== controller || !isCurrentHighSchoolRecordScope(scope)) return;
      pending.current = null;
      setInFlight("");
    }
    setProgress(next);
    const entry = { id: ++sequence.current, question, reply, origin };
    setEntries(previous => [...previous.slice(-15), entry]);
  }
  function submit(event: FormEvent) { event.preventDefault(); void ask(draft, true); }
  function stop() { const controller = pending.current; pending.current = null; controller?.abort(); setDraft(inFlight); setInFlight(""); }
  return <>
    <button {...drag} type="button" hidden={open} ref={launcher} className="capy-tutor-launcher" aria-label="打开卡皮巴拉解题助手" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? "capy-study-panel" : undefined}
      onClick={() => { setOpen(true); requestAnimationFrame(() => closeButton.current?.focus({ preventScroll: true })); }}>
      <img src={capybaraPortrait(portrait)} alt="" draggable={false}/><span>解题助手</span>
    </button>
    {open && <section id="capy-study-panel" ref={panel} role="dialog" aria-label="卡皮巴拉解题助手" className="capy-study-panel" onKeyDown={e => { if (e.key === "Escape" && !e.nativeEvent.isComposing) { e.stopPropagation(); dismiss(); } }}>
      <header className="capy-panel-head"><div className="capy-portrait"><img src={capybaraPortrait(portrait)} alt="" /></div>
        <div><h2>卡皮巴拉解题助手</h2><p>{group.paper} · 第 {index} 组 · {studyViewNames[view]}</p></div>
        <button className="capy-icon" type="button" ref={closeButton} onClick={dismiss} aria-label="收起解题助手"><X size={18}/></button>
      </header>
      <div className="capy-question-title">{group.title}</div>
      <div className="capy-dialogue" ref={dialogue} role="log" aria-label="本组辅导对话" aria-live="polite" aria-relevant="additions">
        {!entries.length && !inFlight && <p className="capy-welcome">{getGaokaoTutorPrompts(index).think}</p>}
        {entries.map(entry => <article key={entry.id} className="capy-turn"><p className="capy-user-line">{entry.question}</p><small>{entry.origin}</small><p className="capy-reply">{entry.reply.text}</p>
          {entry.reply.source && <details open={entry.reply.source.expanded || undefined} className="capy-reference"><summary>{entry.reply.source.title}<ChevronDown size={14}/></summary>
            <div className="examfolio-prose" dangerouslySetInnerHTML={{ __html: entry.reply.source.html }}/></details>}</article>)}
        {inFlight && <p className="capy-pending">{inFlight}<br/>正在向教学后台提问…</p>}
      </div>
      {!source && (loadError ? <p className="capy-status" role="alert">题目未加载。<button type="button" onClick={() => setRetry(n => n + 1)}>重新加载</button></p> : <p className="capy-status" role="status">正在读取本组题目…</p>)}
      <div className="capy-actions" aria-label="本题辅导选项">{choices.map(({label,icon:Icon})=><button type="button" key={label} disabled={!source || !!inFlight} onClick={()=>void ask(label)}><Icon size={14}/>{label}</button>)}</div>
      <form className="capy-input" onSubmit={submit}><input type="text" aria-label="向解题助手提问" placeholder="例如：第二问该怎么入手？" autoComplete="off" maxLength={700} value={draft} onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key === "Enter" && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)) event.preventDefault();}}/>
        {inFlight ? <button type="button" aria-label="停止等待" onClick={stop}><Square size={16}/></button> : <button type="submit" aria-label="发送问题" disabled={!source || !draft.trim()}><ArrowUp size={18}/></button>}
      </form>
      <p className="capy-mode">{online ? "快捷按钮查题稿。自由提问时向教学后台发送当前问题和题目摘要。" : "本地题库引导"}</p>
    </section>}
  </>;
}
