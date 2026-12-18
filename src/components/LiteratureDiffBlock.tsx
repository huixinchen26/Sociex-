import { EvidenceArea, PassageButton } from './PassageEvidence';
import { useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { ChevronDown, ArrowRight, Columns2, Zap, Plus, Minus, ArrowDownLeft, Check } from 'lucide-react';
import type { LiteratureDiff } from '../data/literatureDiff';

export function Reveal({open, children, id}: {open: boolean; children: ReactNode; id?: string}) {
  const [visited, setVisited] = useState(open);
  if (open && !visited) setVisited(true);
  return <div className="rc-reveal" id={id} data-open={open} inert={!open} aria-hidden={!open}>
    <div className="rc-reveal-inner">{(visited || open) && children}</div>
  </div>;
}

interface DiffProps {
  diff: LiteratureDiff;
  onClose: () => void;
  closeButtonRef?: Ref<HTMLButtonElement>;
  onAdopt?: () => void;
  adopted?: boolean;
  onViewDraft?: (origin: HTMLButtonElement) => void;
}

export function DiffPanel({diff, onClose, onAdopt, adopted, onViewDraft, closeButtonRef}: DiffProps) {
  const [showReason, setShowReason] = useState(false);
  const reasonId = useId();
  return <section className="rc-diff" aria-label="理论冲突并排对照">
    <header className="rc-diff-heading">
      <h3><small>切面</small>{diff.question}</h3>
      {diff.interpretation
        ? <button type="button" aria-expanded={showReason} aria-controls={reasonId} className="rc-relation" onClick={() => setShowReason(v => !v)}><Zap size={12}/>{diff.relation}<ChevronDown size={12}/></button>
        : <span className="rc-relation"><Zap size={12}/>{diff.relation}</span>}
    </header>
    {diff.interpretation && <Reveal open={showReason} id={reasonId}><div className="rc-interpretation"><strong>研究者的比较解释</strong><p>{diff.interpretation}</p></div></Reveal>}
    <EvidenceArea><div className="rc-columns">
      {[diff.left, diff.right].map((side, i) => <div key={side.id} className={'rc-side ' + (i ? 'plus' : 'minus')}>
        <div className="rc-side-label">{i ? <Plus size={16}/> : <Minus size={16}/>}
          {diff.localized ? (i ? '站点与系统分工' : '接单信息') : (i ? '对照研究' : '基准研究')}
        </div>
        <div className="rc-source"><strong>{side.source}</strong><span> · {side.field}</span></div>
        <p>{side.claim}</p>
        {side.evidence ? <div className="rc-side-evidence">
          <PassageButton passage={side.evidence}/>
          {side.needsReview && <small>论断已改 · 需重新核对</small>}
        </div> : <blockquote><cite>{side.page.includes('待核对') ? '暂无可核对的原文定位' : side.evidenceLabel + ' · ' + side.page}</cite>{side.excerpt}</blockquote>}
      </div>)}
    </div></EvidenceArea>
    <footer>
      {onAdopt && (
        <div className="rc-diff-next">
          {(!adopted || onViewDraft) && (
            <button type="button" className="rc-adopt" onClick={event => {
              if (adopted) onViewDraft?.(event.currentTarget);
              else onAdopt();
            }}>
              {adopted ? <>查看写入段落 <ArrowRight size={13}/></> : <><ArrowDownLeft size={14}/> 采纳此张力写入综述</>}
            </button>
          )}
          {adopted && <span role="status" className="rc-synced"><Check size={13}/> 已同步至长篇综述草稿</span>}
        </div>
      )}
      <button type="button" className="rc-close-diff" ref={closeButtonRef} onClick={onClose}>收起 Diff <ChevronDown size={13} style={{transform:'rotate(180deg)'}}/></button>
    </footer>
  </section>;
}

export function EmbeddedDiff({diff, adopted, onAdopt, resumeOpen = false}: {
  diff: LiteratureDiff;
  adopted: boolean;
  onAdopt?: () => void;
  resumeOpen?: boolean;
}) {
  const [open, setOpen] = useState(resumeOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const focusRestored = useRef(false);
  useLayoutEffect(() => {
    if (resumeOpen && !focusRestored.current) {
      closeButton.current?.focus({preventScroll: true});
      closeButton.current?.scrollIntoView({block: 'nearest'});
      focusRestored.current = true;
    }
  }, [resumeOpen]);
  const id = useId();
  return <div className="rc-embed">
    <button ref={trigger} className="rc-embed-trigger" type="button" aria-controls={id} aria-expanded={open} onClick={() => setOpen(v => !v)}>
      <Columns2 size={16}/><span><strong>{adopted ? '已采纳的张力对比' : '张力对比'}</strong> · {diff.left.source} × {diff.right.source}</span><ChevronDown size={15} className={open ? 'rotated' : ''}/>
    </button>
    <Reveal open={open} id={id}><DiffPanel diff={diff} closeButtonRef={closeButton} onClose={() => { setOpen(false); trigger.current?.focus({preventScroll: true}); trigger.current?.scrollIntoView({block: 'nearest'}); }} onAdopt={onAdopt} adopted={adopted}/></Reveal>
  </div>;
}
