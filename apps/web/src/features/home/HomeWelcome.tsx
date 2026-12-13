import { ArrowLeft, ArrowRight, Image as ImageIcon, Mail, Maximize2, MessageSquare, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { FEEDBACK_RECIPIENT_EMAIL, openFeedbackDialog } from "../../shared/components/feedbackContext";
import "./HomeWelcome.css";

const posterPath = `${import.meta.env.BASE_URL}images/home/physics-poster-v7`;

export function HomeWelcome({ onContinue }: { onContinue: () => void }) {
  const [open, setOpen] = useState(true);
  const [view, setView] = useState<"intro" | "poster">("intro");
  const [zoomed, setZoomed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const preview = useRef<HTMLButtonElement>(null);
  const returnToPreview = useRef(false);
  const titleId = useId();
  const summaryId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    element.showModal();
    return () => { if (element.open) element.close(); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (view === "poster") back.current?.focus();
    else if (returnToPreview.current) {
      preview.current?.focus();
      returnToPreview.current = false;
    }
  }, [open, view]);

  function closeIntro() {
    dialog.current?.close();
    setOpen(false);
    setView("intro");
    setZoomed(false);
    returnToPreview.current = false;
    trigger.current?.focus({ preventScroll: true });
  }

  function continueToPlatform() {
    closeIntro();
    onContinue();
  }

  function showIntro() {
    returnToPreview.current = true;
    setView("intro");
    setZoomed(false);
  }

  return <>
    <button ref={trigger} className="gewu-welcome-trigger" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <ImageIcon size={17} aria-hidden="true" />产品介绍与海报
    </button>
    {open && <dialog ref={dialog} className={`gewu-welcome gewu-welcome--${view}`} aria-labelledby={titleId}
      aria-describedby={view === "intro" ? summaryId : undefined} onCancel={event => {
        event.preventDefault();
        if (view === "poster") showIntro();
        else continueToPlatform();
      }}>
      <div className="gewu-welcome-shell">
        <header className="gewu-welcome-bar">
          {view === "poster" ? <button ref={back} type="button" onClick={showIntro}><ArrowLeft size={18} aria-hidden="true" />返回产品介绍</button>
            : <span>产品介绍</span>}
          <button className="gewu-welcome-close" type="button" aria-label="关闭产品介绍" onClick={continueToPlatform}>
            <X size={21} aria-hidden="true" />
          </button>
        </header>
        {view === "intro" ? <>
          <div className="gewu-welcome-layout">
            <div className="gewu-welcome-copy">
              <h2 id={titleId}>格物实验室</h2>
              <p className="gewu-welcome-author">您好，我是复旦大学高等教育研究所学科物理专业的卢毅。</p>
              <p id={summaryId}>欢迎使用我制作的物理仿真虚拟实验室。打开浏览器，就可以动手做实验、观察现象，用自己的读数解释物理规律。</p>
            </div>
            <button ref={preview} className="gewu-welcome-preview" type="button" onClick={() => setView("poster")}>
              <img src={`${posterPath}-preview.webp`} width="680" height="1020" alt="" />
              <span><Maximize2 size={16} aria-hidden="true" />查看高清海报</span>
            </button>
            <section className="gewu-welcome-contact" aria-labelledby={`${titleId}-contact`}>
              <h3 id={`${titleId}-contact`}>欢迎交流，一起改进实验室</h3>
              <p>使用中遇到问题，或有新的实验点子，欢迎来信或留言。如果您也想一起设计、制作虚拟实验，我很期待和您交流。</p>
              <div>
                <a href={`mailto:${FEEDBACK_RECIPIENT_EMAIL}`}><Mail size={16} aria-hidden="true" />{FEEDBACK_RECIPIENT_EMAIL}</a>
                <button type="button" onClick={() => {
                  closeIntro();
                  openFeedbackDialog("suggestion");
                }}><MessageSquare size={16} aria-hidden="true" />站内反馈</button>
              </div>
            </section>
            <dl className="gewu-welcome-assistants">
              <div><dt>初中探索 <span>光光</span></dt><dd>探索光、声、力、电、热和物质。遇到卡点，光光会提示下一步该怎么操作。</dd></div>
          <div><dt>高中实验 <span>力力</span></dt><dd>探索 24 项教材实验和 8 项波动光学拓展，调参数、读曲线，再和力力讨论发现。</dd></div>
              <div><dt>高考动态题 <span>卡皮巴拉</span></dt><dd>22 组题的 65 个小问可用动画验证判断，卡皮巴拉按当前小问给提示。</dd></div>
            </dl>
          </div>
          <footer className="gewu-welcome-footer">
            <button type="button" className="gewu-welcome-enter" onClick={continueToPlatform}>继续体验<ArrowRight size={19} aria-hidden="true" /></button>
          </footer>
        </> : <>
          <div className="gewu-welcome-poster-tools">
            <h2 id={titleId}>格物实验室海报</h2>
            <button type="button" onClick={() => setZoomed(value => !value)}>
              {zoomed ? <ZoomOut size={17} aria-hidden="true" /> : <ZoomIn size={17} aria-hidden="true" />}
              {zoomed ? "适应宽度" : "放大细节"}
            </button>
          </div>
          <div className={`gewu-welcome-poster ${zoomed ? "is-zoomed" : ""}`} role="region" aria-label="海报浏览区域" tabIndex={0}>
            <div className="gewu-welcome-poster-sheet">
              <img src={`${posterPath}.webp`} width="2500" height="3749" alt="格物实验室 v7 展示海报，包含初中探索、高中实验、高考动态题和三位助手的介绍" />
            </div>
          </div>
        </>}
      </div>
    </dialog>}
  </>;
}
