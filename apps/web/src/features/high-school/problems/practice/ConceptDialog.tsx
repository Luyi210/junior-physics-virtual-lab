import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import type { CoreConcept, FrameEvidence } from "./activity";

export function ConceptDialog({ concept, name, focus, evidence, onClose, children }: {
  concept?: CoreConcept; name: string; focus?: string; evidence?: FrameEvidence; onClose: () => void; children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  function dismiss() {
    ref.current?.close();
    onClose();
  }
  return <dialog ref={ref} aria-labelledby={id} className="practice-dialog"
    onCancel={event => { event.preventDefault(); dismiss(); }}
    onClick={event => { if (event.target === ref.current) dismiss(); }}>
    <article>
      <header><span>{name} · 核心知识</span><button type="button" onClick={dismiss} aria-label="关闭知识讲解"><X size={20}/></button></header>
      <h3 id={id}>{concept?.title ?? "核心知识"}</h3>
      {concept ? <><p className="practice-law">{concept.law}</p><dl>
        <dt>什么时候能用</dt><dd>{concept.condition}</dd>
        <dt>在这道题里</dt><dd>{concept.application}</dd>
        {evidence ? <><dt>对照此刻的动画</dt><dd className="practice-snapshot">{evidence.reading}</dd><dd>{evidence.why}</dd></>
          : focus && <><dt>当前板书旁的标注</dt><dd>{focus}</dd></>}
      </dl></> : children}
    </article>
  </dialog>;
}
