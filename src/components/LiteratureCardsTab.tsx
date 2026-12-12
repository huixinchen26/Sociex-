import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  MessageSquarePlus,
  Send,
  Trash2
} from 'lucide-react';
import {
  CardStance,
  LiteratureCardData,
  TextSegment
} from '../data/literatureData';

interface LiteratureCardsTabProps {
  cards: LiteratureCardData[];
  stances: Record<string, CardStance>;
  notesByCard: Record<string, string[]>;
  highlightedCardId: string | null;
  onSetStance: (cardId: string, stance: CardStance) => void;
  onAddNote: (cardId: string, note: string) => void;
  onDeleteNote: (cardId: string, noteIndex: number) => void;
  onConceptClick: (conceptKey: string, rect: DOMRect) => void;
}

export function LiteratureCardsTab({
  cards,
  stances,
  notesByCard,
  highlightedCardId,
  onSetStance,
  onAddNote,
  onDeleteNote,
  onConceptClick
}: LiteratureCardsTabProps) {
  const [openComposerId, setOpenComposerId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const renderSegments = (segments: TextSegment[]) =>
    segments.map((seg, idx) => {
      if (!seg.conceptKey) {
        return <span key={idx}>{seg.text}</span>;
      }
      return (
        <button
          key={idx}
          type="button"
          data-concept-trigger="true"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            onConceptClick(seg.conceptKey!, rect);
          }}
          className="mx-0.5 inline-flex items-center rounded bg-indigo-50 px-1.5 py-0.5 text-[13px] font-medium text-[#4F46E5] underline decoration-indigo-300 decoration-dashed underline-offset-4 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          title="点击查看学术概念释义"
        >
          {seg.text}
        </button>
      );
    });

  const handleSaveNote = (cardId: string) => {
    const text = (draftNotes[cardId] || '').trim();
    if (!text) return;
    onAddNote(cardId, text);
    setDraftNotes((prev) => ({ ...prev, [cardId]: '' }));
    setOpenComposerId(null);
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
        <span>点击文中高亮学术概念可呼出词源与代表学者释义；底部标注将同步驱动综述生成。</span>
        <span className="font-mono tabular-nums">
          共 {cards.length} 篇精读文献
        </span>
      </div>

      {cards.map((card) => {
        const stance = stances[card.id] || 'neutral';
        const notes = notesByCard[card.id] || [];
        const isHighlighted = highlightedCardId === card.id;
        const isComposerOpen = openComposerId === card.id;

        return (
          <article
            key={card.id}
            id={`card-anchor-${card.id}`}
            className={`rounded-xl border bg-white p-5 transition-all duration-200 ${
              isHighlighted
                ? 'border-[#4F46E5] ring-2 ring-indigo-500/20'
                : 'border-[#E5E7EB]'
            }`}
          >
            {/* Card Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-[15px] font-semibold leading-snug text-[#111827]">
                  <span className="mr-2 font-mono text-xs font-medium tabular-nums text-[#6B7280]">
                    [{card.citationIndex}]
                  </span>
                  {card.title}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
                  <span className="font-medium text-[#374151]">{card.authors}</span>
                  <span aria-hidden="true">·</span>
                  <span>{card.journal}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{card.year}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] tabular-nums">{card.pages}</span>
                </div>
              </div>

              {stance !== 'neutral' && (
                <div
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    stance === 'adopted'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  {stance === 'adopted' ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>已采纳观点</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>已标记存疑</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Structured Social Science Fields */}
            <div className="mt-4 divide-y divide-gray-100 border-t border-gray-100">
              <div className="grid grid-cols-1 gap-1.5 py-3 sm:grid-cols-12 sm:gap-4">
                <dt className="text-xs font-medium text-[#6B7280] sm:col-span-3">
                  核心问题回应
                </dt>
                <dd className="text-[13px] leading-relaxed text-[#111827] sm:col-span-9">
                  {renderSegments(card.coreQuestion)}
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-1.5 py-3 sm:grid-cols-12 sm:gap-4">
                <dt className="text-xs font-medium text-[#6B7280] sm:col-span-3">
                  理论视角 / 认识论预设
                </dt>
                <dd className="text-[13px] leading-relaxed text-[#111827] sm:col-span-9">
                  {renderSegments(card.theoryPerspective)}
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-1.5 py-3 sm:grid-cols-12 sm:gap-4">
                <dt className="text-xs font-medium text-[#6B7280] sm:col-span-3">
                  时空 / 制度边界
                </dt>
                <dd className="text-[13px] leading-relaxed text-[#374151] sm:col-span-9">
                  {renderSegments(card.institutionalBoundary)}
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-1.5 py-3 sm:grid-cols-12 sm:gap-4">
                <dt className="text-xs font-medium text-[#6B7280] sm:col-span-3">
                  核心发现
                </dt>
                <dd className="text-[13px] leading-relaxed text-[#111827] sm:col-span-9">
                  {renderSegments(card.coreFindings)}
                </dd>
              </div>
            </div>

            {/* Existing User Notes */}
            {notes.length > 0 && (
              <div className="mt-2 space-y-2 border-t border-gray-100 pt-3">
                <div className="text-[11px] font-medium text-[#6B7280]">
                  研究批注 (<span className="tabular-nums">{notes.length}</span>)
                </div>
                {notes.map((note, idx) => (
                  <div
                    key={idx}
                    className="group flex items-start justify-between gap-3 rounded-lg bg-[#F9FAFB] px-3 py-2 text-xs leading-relaxed text-[#374151]"
                  >
                    <span>{note}</span>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(card.id, idx)}
                      aria-label="删除批注"
                      className="shrink-0 rounded p-1 text-[#9CA3AF] opacity-70 transition-colors hover:bg-gray-200/60 hover:text-rose-600 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Inline Note Composer */}
            {isComposerOpen && (
              <div className="mt-3 border-t border-gray-100 pt-3">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftNotes[card.id] || ''}
                    onChange={(e) =>
                      setDraftNotes((prev) => ({
                        ...prev,
                        [card.id]: e.target.value
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveNote(card.id);
                      }
                      if (e.key === 'Escape') {
                        setOpenComposerId(null);
                      }
                    }}
                    placeholder="输入方法论批注或制度边界备注，回车保存..."
                    autoFocus
                    className="flex-1 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveNote(card.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
                  >
                    <Send className="h-3 w-3" />
                    保存
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Human-in-the-loop Action Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSetStance(card.id, stance === 'adopted' ? 'neutral' : 'adopted')
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    stance === 'adopted'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-[#E5E7EB] bg-white text-[#374151] hover:bg-gray-50 hover:text-[#111827]'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>采纳观点</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onSetStance(card.id, stance === 'doubt' ? 'neutral' : 'doubt')
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    stance === 'doubt'
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-[#E5E7EB] bg-white text-[#374151] hover:bg-gray-50 hover:text-[#111827]'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>标记张力/存疑</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setOpenComposerId((prev) => (prev === card.id ? null : card.id))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isComposerOpen
                      ? 'border-indigo-300 bg-indigo-50 text-[#4F46E5]'
                      : 'border-[#E5E7EB] bg-white text-[#374151] hover:bg-gray-50 hover:text-[#111827]'
                  }`}
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span>+ 批注</span>
                </button>
              </div>

              <span className="text-[11px] text-[#9CA3AF]">
                {stance === 'adopted'
                  ? '已纳入右侧可溯源综述'
                  : stance === 'doubt'
                  ? '将作为边界对照或存疑项保留'
                  : '待研究者裁定'}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
