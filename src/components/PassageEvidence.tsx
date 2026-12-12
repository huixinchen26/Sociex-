import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, BookOpen, X } from 'lucide-react';
import type { PassageEvidence } from '../data/passageEvidence';

interface Disclosure {
  panelId: string;
  selectedId?: string;
  toggle: (passage: PassageEvidence, trigger: HTMLButtonElement) => void;
}
const PassageContext = createContext<Disclosure | null>(null);

export function EvidenceArea({children, renderPanel}: {children: ReactNode; renderPanel?: (panel: ReactNode) => ReactNode}) {
  const [passage, setPassage] = useState<PassageEvidence | null>(null);
  const panel = useRef<HTMLElement>(null);
  const origin = useRef<{trigger: HTMLButtonElement; scroller: HTMLElement | null; top: number; table: HTMLElement | null; left: number} | null>(null);
  const panelId = useId();
  useLayoutEffect(() => {
    if (passage) {
      panel.current?.focus({preventScroll: true});
      panel.current?.scrollIntoView({block: 'nearest', inline: 'nearest'});
    } else if (origin.current) {
      const {trigger, scroller, top, table, left} = origin.current;
      trigger.focus({preventScroll: true});
      if (scroller) scroller.scrollTop = top;
      if (table) table.scrollLeft = left;
      origin.current = null;
    }
  }, [passage]);

  function toggle(next: PassageEvidence, trigger: HTMLButtonElement) {
    if (passage?.id === next.id) {
      setPassage(null);
      return;
    }
    const scroller = trigger.closest<HTMLElement>('.rc-body');
    const table = trigger.closest<HTMLElement>('.overflow-x-auto');
    origin.current = {trigger, scroller, table, top: scroller?.scrollTop ?? 0, left: table?.scrollLeft ?? 0};
    setPassage(next);
  }

  const content = passage && <section id={panelId} ref={panel} className="rc-passage" tabIndex={-1}
      data-evidence-id={passage.id} aria-label={passage.author + ' · 原文依据'}
      onKeyDown={event => { if (event.key === 'Escape') {event.stopPropagation(); setPassage(null);} }}>
      <header><span>{passage.version}</span><button type="button" onClick={() => setPassage(null)}><X size={14}/> 收起依据</button></header>
      <h4>{passage.title}</h4>
      <div className="rc-locator">{passage.locator} · {passage.section}</div>
      <blockquote><mark>{passage.quote}</mark></blockquote>
      <p><strong>上下文摘意</strong> {passage.context}</p>
      <a href={passage.url} target="_blank" rel="noreferrer">打开来源文献 <ArrowUpRight size={13}/></a>
    </section>;
  return <PassageContext.Provider value={{panelId, selectedId: passage?.id, toggle}}>
    {children}
    {content && (renderPanel ? renderPanel(content) : content)}
  </PassageContext.Provider>;
}

export function PassageButton({passage, children, className = 'rc-passage-link'}: {
  passage: PassageEvidence; children?: ReactNode; className?: string;
}) {
  const disclosure = useContext(PassageContext);
  if (!disclosure) throw new Error('PassageButton requires an EvidenceArea');
  const open = disclosure.selectedId === passage.id;
  return <button type="button" className={className} aria-expanded={open}
    aria-controls={open ? disclosure.panelId : undefined} title={passage.author + ' · ' + passage.locator}
    onClick={event => {event.stopPropagation(); disclosure.toggle(passage, event.currentTarget);}}>
    {children ?? <><BookOpen size={13}/> {passage.access === 'abstract' ? '查看摘要' : '查看原文'} · {passage.locator}</>}
  </button>;
}
