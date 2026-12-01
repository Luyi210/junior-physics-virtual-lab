import { Check, Copy, ExternalLink, Mail, MessageSquarePlus, Send, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import {
  buildFeedbackMailtoUrl,
  consumePendingFeedbackCategory,
  FEEDBACK_CATEGORIES,
  FEEDBACK_RECIPIENT_EMAIL,
  formatFeedbackPlainText,
  OPEN_FEEDBACK_EVENT,
  resolveFeedbackPageLabel,
  submitFeedbackWithQuickAck
} from "./feedbackContext";
import type { FeedbackCategory, FeedbackSubmissionDraft, FeedbackSubmitResult } from "./feedbackContext";
import "./FeedbackContactWidget.css";

const COOLDOWN_MS = 20_000;

export function FeedbackContactWidget() {
  const location = useLocation();
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastSentAtRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>("bug");
  const [message, setMessage] = useState("");
  const [senderName, setSenderName] = useState("");
  const [replyContact, setReplyContact] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<FeedbackSubmitResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<"email" | "body" | null>(null);

  const pageLabel = useMemo(
    () => resolveFeedbackPageLabel(location.pathname, location.search),
    [location.pathname, location.search]
  );

  const activeCategoryOption = useMemo(
    () => FEEDBACK_CATEGORIES.find((item) => item.id === category) ?? FEEDBACK_CATEGORIES[0],
    [category]
  );

  useEffect(() => {
    const pending = consumePendingFeedbackCategory();
    if (pending) {
      setCategory(pending);
      setResult(null);
      setOpen(true);
    }

    const handleOpen = (event: Event) => {
      const custom = event as CustomEvent<FeedbackCategory | undefined>;
      if (custom.detail) setCategory(custom.detail);
      setResult(null);
      setOpen(true);
    };

    window.addEventListener(OPEN_FEEDBACK_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_FEEDBACK_EVENT, handleOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [open]);

  const buildDraft = (): FeedbackSubmissionDraft => {
    const viewport = typeof window !== "undefined" ? `${window.innerWidth}×${window.innerHeight}` : "unknown";
    const pageUrl = typeof window !== "undefined" ? window.location.href : `${location.pathname}${location.search}`;
    return {
      category,
      message,
      senderName,
      replyContact,
      pageLabel,
      pageUrl,
      viewport,
      honeypot
    };
  };

  const handleCopy = async (kind: "email" | "body") => {
    const text = kind === "email"
      ? FEEDBACK_RECIPIENT_EMAIL
      : formatFeedbackPlainText({ ...buildDraft(), message: message.trim() || "（尚未填写具体描述）" });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey((current) => (current === kind ? null : current)), 2200);
    } catch {
      // Clipboard API may be unavailable in insecure contexts; mailto link remains available.
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const now = Date.now();
    if (now - lastSentAtRef.current < COOLDOWN_MS && (result?.status === "sent" || result?.status === "queued")) {
      setResult({ status: "sent", message: "您的反馈刚刚已提交成功，正在投递中，请稍后再发送新的内容。" });
      return;
    }

    const submittedText = message;
    const draft = buildDraft();
    setSubmitting(true);
    setResult(null);

    const submitResult = await submitFeedbackWithQuickAck(draft, {
      quickAckMs: 1800,
      onSettled: (finalResult) => {
        if (!mountedRef.current) return;
        setResult(finalResult);
        if (finalResult.status === "error") {
          lastSentAtRef.current = 0;
          setMessage((current) => (current.trim().length === 0 ? submittedText : current));
        }
      }
    });

    if (!mountedRef.current) return;
    setSubmitting(false);
    setResult(submitResult);

    if (submitResult.status === "sent" || submitResult.status === "queued") {
      lastSentAtRef.current = Date.now();
      setMessage("");
    }
  };

  const isTeacherRoute = location.pathname.startsWith("/teacher");
  const mailtoUrl = buildFeedbackMailtoUrl({
    ...buildDraft(),
    message: message.trim() || "您好，我在使用格物实验室时想反馈以下问题："
  });

  return (
    <>
      <button
        type="button"
        className={`feedback-contact-fab${isTeacherRoute ? " is-teacher-route" : ""}`}
        onClick={() => {
          setResult(null);
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="反馈问题或联系开发者"
      >
        <span className="feedback-contact-fab-dot" aria-hidden="true" />
        <MessageSquarePlus size={15} />
        <span>反馈与联系</span>
      </button>

      {open && typeof document !== "undefined" && createPortal(
        <div
          className="feedback-contact-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            className="feedback-contact-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <header className="feedback-contact-header">
              <div>
                <span className="feedback-contact-eyebrow">FEEDBACK &amp; CONTACT / 问题反馈与联系我们</span>
                <h2 id={titleId}>发现 Bug、物理疑问或合作交流？</h2>
                <p>填写后将直接投递至开发者邮箱，并自动附带当前实验页面信息以便快速修复。</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="feedback-contact-close"
                onClick={() => setOpen(false)}
                aria-label="关闭反馈窗口"
              >
                <X size={17} />
              </button>
            </header>

            <form className="feedback-contact-body" onSubmit={handleSubmit}>
              <div className="feedback-context-bar">
                <span>自动关联页面：<strong>{pageLabel}</strong></span>
                <span>直达邮箱：{FEEDBACK_RECIPIENT_EMAIL}</span>
              </div>

              <div className="feedback-category-grid" role="radiogroup" aria-label="选择反馈类型">
                {FEEDBACK_CATEGORIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={category === item.id}
                    className={`feedback-category-chip${category === item.id ? " is-active" : ""}`}
                    onClick={() => setCategory(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="feedback-field">
                <label htmlFor="feedback-message-input">
                  具体描述 <span>（必填，如复现步骤、异常读数或功能建议）</span>
                </label>
                <textarea
                  id="feedback-message-input"
                  name="message"
                  required
                  minLength={4}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder={activeCategoryOption.placeholder}
                />
              </div>

              <div className="feedback-two-cols">
                <div className="feedback-field">
                  <label htmlFor="feedback-sender-input">
                    您的称呼 / 身份 <span>（选填）</span>
                  </label>
                  <input
                    id="feedback-sender-input"
                    name="senderName"
                    type="text"
                    value={senderName}
                    onChange={(event) => setSenderName(event.target.value)}
                    placeholder="如：张老师 / 初二学生"
                  />
                </div>
                <div className="feedback-field">
                  <label htmlFor="feedback-contact-input">
                    联系邮箱或微信号 <span>（选填，方便回复您）</span>
                  </label>
                  <input
                    id="feedback-contact-input"
                    name="replyContact"
                    type="text"
                    value={replyContact}
                    onChange={(event) => setReplyContact(event.target.value)}
                    placeholder="方便接收处理进展的邮箱或微信"
                  />
                </div>
              </div>

              <input
                type="text"
                name="_honey"
                tabIndex={-1}
                autoComplete="off"
                className="feedback-honeypot"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
                aria-hidden="true"
              />

              {result && (
                <div className={`feedback-status-banner is-${result.status}`} role="status">
                  {result.message}
                </div>
              )}

              <div className="feedback-actions-primary">
                <button
                  type="submit"
                  className="feedback-submit-btn"
                  disabled={submitting || message.trim().length < 4}
                >
                  <Send size={15} />
                  <span>{submitting ? "正在投递至邮箱…" : "提交反馈到邮箱"}</span>
                </button>
              </div>

              <div className="feedback-backup-strip">
                <span>备用直发通道（校园网受限时可用）：</span>
                <div className="feedback-backup-links">
                  <a className="feedback-secondary-btn" href={mailtoUrl}>
                    <Mail size={13} />
                    <span>打开邮件客户端发送</span>
                    <ExternalLink size={12} />
                  </a>
                  <button
                    type="button"
                    className="feedback-secondary-btn"
                    onClick={() => void handleCopy("body")}
                  >
                    {copiedKey === "body" ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedKey === "body" ? "已复制内容" : "复制反馈内容"}</span>
                  </button>
                  <button
                    type="button"
                    className="feedback-secondary-btn"
                    onClick={() => void handleCopy("email")}
                  >
                    {copiedKey === "email" ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedKey === "email" ? "已复制邮箱" : "复制邮箱地址"}</span>
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>,
        document.body
      )}
    </>
  );
}
