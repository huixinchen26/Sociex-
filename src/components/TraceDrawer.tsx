import { primaryPassage } from '../data/passageEvidence';
import { Fragment, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import {
  CardStance,
  LiteratureCard,
  ReferenceTraceItem
} from '../data/scholarData';
import { cleanBibliographyTitle } from '../data/synthesisPresets';

interface TraceDrawerProps {
  isOpen: boolean;
  card: LiteratureCard | null;
  extraRef: ReferenceTraceItem | null;
  citedClaim?: string | null;
  stance?: CardStance;
  notes: string[];
  onClose: () => void;
  onSetStance?: (cardId: string, stance: CardStance) => void;
  onAddNote: (targetId: string, note: string) => void;
  onUpdateNote: (targetId: string, index: number, updated: string) => void;
  onDeleteNote: (targetId: string, index: number) => void;
  onUpdateBasis?: (
    targetId: string,
    field: 'field' | 'method' | 'theory',
    value: string
  ) => void;
  onUpdateContextNote?: (targetId: string, value: string) => void;
  onUpdateQuoteTranslation?: (targetId: string, value: string) => void;
  onAddMetric?: (
    targetId: string,
    metric: { indicator: string; measurement: string }
  ) => void;
  onUpdateMetric?: (
    targetId: string,
    index: number,
    metric: { indicator: string; measurement: string }
  ) => void;
  onDeleteMetric?: (targetId: string, index: number) => void;
  onOpenInReadingSpace?: (
    targetId: string,
    pageNumber?: number,
    quoteHint?: string
  ) => void;
}

type DrawerTab = 'basis' | 'metrics';

function renderHighlightedQuote(quote: string, phrases?: string[]) {
  if (!phrases || phrases.length === 0) {
    return quote;
  }

  const escaped = phrases
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (escaped.length === 0) return quote;

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = quote.split(regex);

  return parts.map((part, idx) => {
    const isHit = phrases.some(
      (p) => p.trim().toLowerCase() === part.toLowerCase()
    );
    if (isHit) {
      return (
        <mark
          key={idx}
          className="rounded-[3px] bg-[#FDE68A]/75 px-1 py-0.5 font-medium text-[#78350F]"
        >
          {part}
        </mark>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function isPredominantlyLatin(text: string): boolean {
  const latinChars = (text.match(/[A-Za-z]/g) || []).length;
  return latinChars > text.length * 0.4;
}

export function TraceDrawer({
  isOpen,
  card,
  extraRef,
  citedClaim,
  stance = 'neutral',
  notes,
  onClose,
  onSetStance,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onUpdateBasis,
  onUpdateContextNote,
  onUpdateQuoteTranslation,
  onAddMetric,
  onUpdateMetric,
  onDeleteMetric,
  onOpenInReadingSpace
}: TraceDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>('basis');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingDraft, setEditingDraft] = useState<string>('');
  const [newNoteDraft, setNewNoteDraft] = useState<string>('');

  // Structured Trace Inline Edit States
  const [editingBasisField, setEditingBasisField] = useState<
    'field' | 'method' | 'theory' | null
  >(null);
  const [basisDraft, setBasisDraft] = useState('');
  const [editingContextNote, setEditingContextNote] = useState(false);
  const [contextNoteDraft, setContextNoteDraft] = useState('');
  const [editingTranslation, setEditingTranslation] = useState(false);
  const [translationDraft, setTranslationDraft] = useState('');

  // Operationalization Metric Edit/Add State
  const [editingMetricIdx, setEditingMetricIdx] = useState<number | null>(null);
  const [metricIndicatorDraft, setMetricIndicatorDraft] = useState('');
  const [metricMeasureDraft, setMetricMeasureDraft] = useState('');
  const [addingMetric, setAddingMetric] = useState(false);
  const [newMetricIndicator, setNewMetricIndicator] = useState('');
  const [newMetricMeasure, setNewMetricMeasure] = useState('');

  const target = card || extraRef;

  useEffect(() => {
    setActiveTab('basis');
    setEditingIndex(null);
    setEditingDraft('');
    setNewNoteDraft('');
    setEditingBasisField(null);
    setEditingContextNote(false);
    setEditingTranslation(false);
    setEditingMetricIdx(null);
    setAddingMetric(false);
  }, [target?.id, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !target) return null;

  const targetId = target.id;
  const primary = primaryPassage(targetId);
  const cleanTitle = cleanBibliographyTitle(target.title);
  const pageText = card ? card.sourceExcerpt.page : extraRef!.pages;
  const precisePage =
    (card ? card.sourceExcerpt.precisePage : extraRef?.precisePage) ||
    pageText.split(',')[0].trim();
  const quoteText = card ? card.sourceExcerpt.quote : extraRef!.quote;
  const highlightPhrases = card
    ? card.sourceExcerpt.highlightPhrases
    : extraRef?.highlightPhrases;
  const quoteTranslation = card
    ? card.sourceExcerpt.quoteTranslation
    : extraRef?.quoteTranslation;
  const contextNote = card
    ? card.sourceExcerpt.contextNote
    : extraRef!.contextNote;
  const basis = target.basis;
  const operationalization = target.operationalization;

  const resolvedClaim =
    citedClaim?.trim() ||
    (card ? card.synthesisSentence : extraRef?.defaultClaim) ||
    target.title;

  const quoteIsLatin = isPredominantlyLatin(quoteText);
  const titleIsLatin = isPredominantlyLatin(cleanTitle);

  const handleSaveNewNote = () => {
    const trimmed = newNoteDraft.trim();
    if (!trimmed) return;
    onAddNote(targetId, trimmed);
    setNewNoteDraft('');
  };

  const handleCommitEdit = (idx: number) => {
    const trimmed = editingDraft.trim();
    if (!trimmed) return;
    onUpdateNote(targetId, idx, trimmed);
    setEditingIndex(null);
    setEditingDraft('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/15 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`原文摘录与批注抽屉：${cleanTitle}`}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[490px] flex-col border-l border-[#E7E3DA] bg-[#FAF9F6] text-[#1C1917] shadow-2xl"
      >
        {/* Top Action Strip + Minimalist Literature Header */}
        <div className="shrink-0 px-6 pt-5 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium tracking-wide text-[#9A3412]">
                原文证据与讨论基石核验
              </span>
              {target.humanEdited && (
                <span className="inline-flex items-center rounded border border-amber-300 bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-medium text-[#9A3412]">
                  ✎ 已修订
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {primary ? (
                <a href={primary.url} target="_blank" rel="noreferrer" className="rc-passage-link">打开来源文献 <ArrowUpRight size={13}/></a>
              ) : onOpenInReadingSpace && (
                <button
                  type="button"
                  onClick={() => {
                    const parsedPageMatch = precisePage.match(/\d+/);
                    const parsedPage = parsedPageMatch
                      ? Number(parsedPageMatch[0])
                      : undefined;
                    onOpenInReadingSpace(targetId, parsedPage, quoteText);
                  }}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-[#9A3412] transition-colors hover:bg-[#FEF3C7]/60 whitespace-nowrap"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  <span>{card?.summaryOnly ? '查看示例摘要' : '在阅读空间打开文献'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="关闭溯源抽屉"
                className="rounded-md p-1 text-[#78716C] transition-colors hover:bg-[#EDE9E0] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Serif Academic Title */}
          <h3
            className={`mt-2.5 text-[18px] font-semibold leading-snug text-[#1C1917] ${
              titleIsLatin ? 'font-serif-academic' : 'font-display'
            }`}
          >
            {cleanTitle}
          </h3>

          {/* Single-line Light-gray Metadata */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-[#78716C]">
            <span className="font-medium text-[#44403C]">{target.authors}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{target.year}</span>
            <span aria-hidden="true">·</span>
            <span>{target.journal}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11.5px] tabular-nums text-[#9A3412]">
              {primary ? '文献主摘录' : '卡片定位'} {precisePage}
            </span>
          </div>

          {/* Ultra-Compact Stance Selector (Inline, No Heavy Box) */}
          {card && onSetStance && (
            <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px]">
              <span className="text-[#78716C]">
                裁定状态：
                <span
                  className={`font-medium ${
                    stance === 'adopted'
                      ? 'text-emerald-700'
                      : stance === 'tension'
                        ? 'text-[#9A3412]'
                        : 'text-[#44403C]'
                  }`}
                >
                  {stance === 'adopted'
                    ? '已纳入采纳'
                    : stance === 'tension'
                      ? '存在边界张力'
                      : '待裁定'}
                </span>
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onSetStance(
                      card.id,
                      stance === 'adopted' ? 'neutral' : 'adopted'
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    stance === 'adopted'
                      ? 'border-emerald-300 bg-emerald-50/80 text-emerald-700'
                      : 'border-[#E7E3DA] bg-white/80 text-[#57534E] hover:border-emerald-300 hover:text-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{stance === 'adopted' ? '已采纳' : '纳入采纳'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onSetStance(
                      card.id,
                      stance === 'tension' ? 'neutral' : 'tension'
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    stance === 'tension'
                      ? 'border-amber-300 bg-[#FEF3C7]/80 text-[#9A3412]'
                      : 'border-[#E7E3DA] bg-white/80 text-[#57534E] hover:border-amber-300 hover:text-[#9A3412]'
                  }`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  <span>标记张力</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Pinned Core Verification Card: Claim <-> Original Evidence */}
        <div className="shrink-0 px-6 pb-4">
          <div className="rounded-xl border border-[#FDE68A]/90 bg-[#FEF3C7]/40 p-4">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#9A3412]">
              <span>论断与文献摘录</span>
              <span className="font-mono text-[10.5px] font-normal tabular-nums text-[#9A3412]/80">
                {pageText}
              </span>
            </div>

            {/* Synthesis Cited Sentence */}
            <div className="mt-2">
              <div className="text-[10.5px] font-medium text-[#9A3412]/75">
                综述引用句
              </div>
              <p className="mt-0.5 text-[12.5px] font-medium leading-relaxed text-[#1C1917]">
                “{resolvedClaim}”
              </p>
            </div>

            <div className="my-3 border-t border-[#FDE68A]/70" />

            {/* Verbatim Source Quote with Highlighted Phrases + Chinese Paraphrase */}
            <div>
              <div className="text-[10.5px] font-medium text-[#9A3412]/75">
                {primary ? '文献主摘录 · 请对照具体论断' : '卡片摘录 · 待核对'}
              </div>
              <p
                className={`mt-1 text-[13px] leading-[1.7] text-[#292524] ${
                  quoteIsLatin ? 'font-serif-academic' : ''
                }`}
              >
                {renderHighlightedQuote(quoteText, highlightPhrases)}
              </p>
              {editingTranslation ? (
                <div className="mt-2 space-y-1.5">
                  <textarea
                    rows={2}
                    value={translationDraft}
                    onChange={(e) => setTranslationDraft(e.target.value)}
                    placeholder="输入简明中文意译或关键语义标注..."
                    autoFocus
                    className="w-full rounded-md border border-[#B45309] bg-white px-2.5 py-1.5 text-[11.5px] leading-relaxed text-[#1C1917] focus:outline-none"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingTranslation(false)}
                      className="rounded px-2 py-0.5 text-[10.5px] text-[#78716C] hover:bg-[#EDE9E0]"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateQuoteTranslation?.(
                          targetId,
                          translationDraft.trim()
                        );
                        setEditingTranslation(false);
                      }}
                      className="rounded bg-[#9A3412] px-2.5 py-0.5 text-[10.5px] font-medium text-white"
                    >
                      保存意译
                    </button>
                  </div>
                </div>
              ) : (
                <div className="group/tr mt-2 flex items-start justify-between gap-2">
                  {quoteTranslation ? (
                    <p
                      onClick={() => {
                        if (!onUpdateQuoteTranslation) return;
                        setTranslationDraft(quoteTranslation);
                        setEditingTranslation(true);
                      }}
                      title="点击修订中文意译"
                      className="cursor-text rounded text-[11.5px] leading-relaxed text-[#57534E] hover:bg-white/60"
                    >
                      {quoteTranslation}
                    </p>
                  ) : (
                    onUpdateQuoteTranslation && (
                      <button
                        type="button"
                        onClick={() => {
                          setTranslationDraft('');
                          setEditingTranslation(true);
                        }}
                        className="text-[11px] text-[#9A3412]/80 hover:underline"
                      >
                        + 添加中文意译
                      </button>
                    )
                  )}
                  {quoteTranslation && onUpdateQuoteTranslation && (
                    <button
                      type="button"
                      onClick={() => {
                        setTranslationDraft(quoteTranslation);
                        setEditingTranslation(true);
                      }}
                      aria-label="编辑中文意译"
                      className="shrink-0 rounded p-0.5 text-[#9A3412]/60 opacity-0 transition-opacity hover:text-[#9A3412] group-hover/tr:opacity-100"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Minimalist Underline Dual-Tab Bar */}
        <div className="shrink-0 border-b border-[#E7E3DA] px-6">
          <nav aria-label="溯源详情分页" className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('basis')}
              className={`border-b-2 py-2.5 text-xs transition-colors whitespace-nowrap ${
                activeTab === 'basis'
                  ? 'border-[#B45309] font-semibold text-[#1C1917]'
                  : 'border-transparent font-medium text-[#78716C] hover:text-[#1C1917]'
              }`}
            >
              讨论基石与边界
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('metrics')}
              className={`border-b-2 py-2.5 text-xs transition-colors whitespace-nowrap ${
                activeTab === 'metrics'
                  ? 'border-[#B45309] font-semibold text-[#1C1917]'
                  : 'border-transparent font-medium text-[#78716C] hover:text-[#1C1917]'
              }`}
            >
              操作化指标与批注 (
              <span className="tabular-nums">{notes.length}</span>)
            </button>
          </nav>
        </div>

        {/* Tab Body */}
        <div className="workbench-scroll min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {activeTab === 'basis' ? (
            <div className="space-y-4">
              {/* Compact Horizontal Key-Value List for Basis of Discussion (Directly Editable) */}
              <div className="divide-y divide-[#ECE8DF] rounded-xl border border-[#E7E3DA] bg-white/85">
                {(
                  [
                    { key: 'field', label: '经验场域', value: basis.field },
                    { key: 'method', label: '研究方法', value: basis.method },
                    { key: 'theory', label: '理论预设', value: basis.theory }
                  ] as const
                ).map((row) => {
                  const isEditingThis = editingBasisField === row.key;
                  return (
                    <div
                      key={row.key}
                      className="group/basis flex items-baseline gap-4 px-4 py-3 text-xs"
                    >
                      <span className="w-20 shrink-0 text-[#78716C]">
                        {row.label}
                      </span>
                      {isEditingThis ? (
                        <div className="flex flex-1 items-center gap-1.5">
                          <input
                            type="text"
                            value={basisDraft}
                            onChange={(e) => setBasisDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && basisDraft.trim()) {
                                onUpdateBasis?.(
                                  targetId,
                                  row.key,
                                  basisDraft.trim()
                                );
                                setEditingBasisField(null);
                              }
                              if (e.key === 'Escape') {
                                setEditingBasisField(null);
                              }
                            }}
                            autoFocus
                            className="min-w-0 flex-1 rounded border border-[#B45309] bg-white px-2 py-1 text-xs text-[#1C1917] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (basisDraft.trim()) {
                                onUpdateBasis?.(
                                  targetId,
                                  row.key,
                                  basisDraft.trim()
                                );
                              }
                              setEditingBasisField(null);
                            }}
                            className="rounded bg-[#B45309] p-1 text-white"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBasisField(null)}
                            className="rounded border border-[#E7E3DA] p-1 text-[#78716C]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => {
                            if (!onUpdateBasis) return;
                            setEditingBasisField(row.key);
                            setBasisDraft(row.value);
                          }}
                          title="点击直接修改"
                          className="flex flex-1 cursor-text items-center justify-between gap-2 rounded px-1 -mx-1 font-medium text-[#1C1917] transition-colors hover:bg-[#FEF3C7]/40"
                        >
                          <span>{row.value}</span>
                          {onUpdateBasis && (
                            <Pencil className="h-3 w-3 shrink-0 text-[#A8A29E] opacity-0 transition-opacity group-hover/basis:opacity-100" />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Lightweight Warm-Gray Boundary Quote Block (Editable) */}
              {editingContextNote ? (
                <div className="space-y-2 rounded-lg border border-[#B45309] bg-white p-3">
                  <div className="text-[11px] font-medium text-[#9A3412]">
                    编辑讨论边界与方法限定说明
                  </div>
                  <textarea
                    rows={3}
                    value={contextNoteDraft}
                    onChange={(e) => setContextNoteDraft(e.target.value)}
                    autoFocus
                    className="w-full rounded border border-[#E7E3DA] bg-[#FAF9F6] px-2.5 py-1.5 text-xs leading-relaxed text-[#1C1917] focus:border-[#B45309] focus:outline-none"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingContextNote(false)}
                      className="rounded px-2.5 py-1 text-[11px] text-[#78716C] hover:bg-[#EDE9E0]"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (contextNoteDraft.trim()) {
                          onUpdateContextNote?.(
                            targetId,
                            contextNoteDraft.trim()
                          );
                        }
                        setEditingContextNote(false);
                      }}
                      className="rounded bg-[#B45309] px-2.5 py-1 text-[11px] font-medium text-white"
                    >
                      保存边界说明
                    </button>
                  </div>
                </div>
              ) : (
                <blockquote
                  onClick={() => {
                    if (!onUpdateContextNote) return;
                    setContextNoteDraft(contextNote);
                    setEditingContextNote(true);
                  }}
                  title="点击直接修改讨论边界说明"
                  className="group/ctx cursor-text rounded-r-lg border-l-2 border-[#D6CFC2] bg-[#F3F0EA]/85 px-4 py-3 text-xs leading-relaxed text-[#57534E] transition-colors hover:bg-[#EDE9E0]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span>{contextNote}</span>
                    {onUpdateContextNote && (
                      <Pencil className="mt-0.5 h-3 w-3 shrink-0 text-[#A8A29E] opacity-0 transition-opacity group-hover/ctx:opacity-100" />
                    )}
                  </div>
                </blockquote>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Upper Half: Operationalization Metrics (Editable + Add/Delete) */}
              <section>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wide text-[#78716C]">
                    概念操作化测量指标
                  </span>
                  {onAddMetric && (
                    <button
                      type="button"
                      onClick={() => setAddingMetric(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A3412] hover:underline"
                    >
                      <Plus className="h-3 w-3" />
                      <span>新增测量指标</span>
                    </button>
                  )}
                </div>
                <div className="mt-2 divide-y divide-[#E7E3DA] border-y border-[#E7E3DA]">
                  {operationalization.map((item, idx) => {
                    const isEditingMetric = editingMetricIdx === idx;
                    return (
                      <div key={idx} className="group/metric py-2.5">
                        {isEditingMetric ? (
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={metricIndicatorDraft}
                              onChange={(e) =>
                                setMetricIndicatorDraft(e.target.value)
                              }
                              placeholder="操作化指标名称"
                              className="w-full rounded border border-[#B45309] bg-white px-2.5 py-1 text-xs font-semibold text-[#1C1917] focus:outline-none"
                            />
                            <textarea
                              rows={2}
                              value={metricMeasureDraft}
                              onChange={(e) =>
                                setMetricMeasureDraft(e.target.value)
                              }
                              placeholder="田野或问卷测量方式"
                              className="w-full rounded border border-[#D6CFC2] bg-white px-2.5 py-1 text-[11.5px] leading-relaxed text-[#57534E] focus:border-[#B45309] focus:outline-none"
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingMetricIdx(null)}
                                className="rounded px-2 py-0.5 text-[10.5px] text-[#78716C]"
                              >
                                取消
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    metricIndicatorDraft.trim() &&
                                    metricMeasureDraft.trim()
                                  ) {
                                    onUpdateMetric?.(targetId, idx, {
                                      indicator: metricIndicatorDraft.trim(),
                                      measurement: metricMeasureDraft.trim()
                                    });
                                  }
                                  setEditingMetricIdx(null);
                                }}
                                className="rounded bg-[#B45309] px-2.5 py-0.5 text-[10.5px] font-medium text-white"
                              >
                                保存
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <div
                              onClick={() => {
                                if (!onUpdateMetric) return;
                                setEditingMetricIdx(idx);
                                setMetricIndicatorDraft(item.indicator);
                                setMetricMeasureDraft(item.measurement);
                              }}
                              title="点击编辑该测量指标"
                              className="flex-1 cursor-text rounded px-1 -mx-1 transition-colors hover:bg-[#FEF3C7]/40"
                            >
                              <div className="text-xs font-semibold text-[#1C1917]">
                                {item.indicator}
                              </div>
                              <div className="mt-0.5 text-[11.5px] leading-relaxed text-[#57534E]">
                                {item.measurement}
                              </div>
                            </div>
                            {(onUpdateMetric || onDeleteMetric) && (
                              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/metric:opacity-100">
                                {onUpdateMetric && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMetricIdx(idx);
                                      setMetricIndicatorDraft(item.indicator);
                                      setMetricMeasureDraft(item.measurement);
                                    }}
                                    aria-label="编辑指标"
                                    className="rounded p-1 text-[#78716C] hover:bg-[#EDE9E0]"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                )}
                                {onDeleteMetric && operationalization.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onDeleteMetric(targetId, idx)
                                    }
                                    aria-label="删除指标"
                                    className="rounded p-1 text-[#78716C] hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {addingMetric && (
                  <div className="mt-2.5 space-y-2 rounded-lg border border-[#B45309]/40 bg-white p-3">
                    <input
                      type="text"
                      value={newMetricIndicator}
                      onChange={(e) => setNewMetricIndicator(e.target.value)}
                      placeholder="新增指标名称（如：单次接单容错窗口）"
                      className="w-full rounded border border-[#E7E3DA] px-2.5 py-1.5 text-xs focus:border-[#B45309] focus:outline-none"
                    />
                    <textarea
                      rows={2}
                      value={newMetricMeasure}
                      onChange={(e) => setNewMetricMeasure(e.target.value)}
                      placeholder="测量方式或田野观察编码依据"
                      className="w-full rounded border border-[#E7E3DA] px-2.5 py-1.5 text-xs focus:border-[#B45309] focus:outline-none"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAddingMetric(false)}
                        className="rounded px-2.5 py-1 text-[11px] text-[#78716C]"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        disabled={
                          !newMetricIndicator.trim() ||
                          !newMetricMeasure.trim()
                        }
                        onClick={() => {
                          onAddMetric?.(targetId, {
                            indicator: newMetricIndicator.trim(),
                            measurement: newMetricMeasure.trim()
                          });
                          setNewMetricIndicator('');
                          setNewMetricMeasure('');
                          setAddingMetric(false);
                        }}
                        className="rounded bg-[#9A3412] px-2.5 py-1 text-[11px] font-medium text-white disabled:opacity-40"
                      >
                        添加指标
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Lower Half: Doubt & Note Records + Minimalist Quick Input */}
              <section>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wide text-[#78716C]">
                    存疑与批注记录 (<span className="tabular-nums">{notes.length}</span>)
                  </span>
                  <span className="text-[11px] text-[#A8A29E]">
                    同步至工作台与学术空间
                  </span>
                </div>

                <div className="mt-2 divide-y divide-[#E7E3DA] border-y border-[#E7E3DA]">
                  {notes.length === 0 ? (
                    <div className="py-5 text-center text-xs text-[#A8A29E]">
                      暂无批注记录，可在下方补充边界质疑或随笔。
                    </div>
                  ) : (
                    notes.map((note, idx) => {
                      const isEditing = editingIndex === idx;
                      return (
                        <div key={idx} className="py-2.5">
                          {isEditing ? (
                            <div className="space-y-2">
                              <textarea
                                rows={2}
                                value={editingDraft}
                                onChange={(e) =>
                                  setEditingDraft(e.target.value)
                                }
                                className="w-full rounded-lg border border-[#D6CFC2] bg-white px-3 py-2 text-xs leading-relaxed text-[#1C1917] focus:border-[#B45309] focus:outline-none"
                                autoFocus
                              />
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingIndex(null)}
                                  className="rounded-md px-2.5 py-1 text-[11px] text-[#78716C] hover:bg-[#EDE9E0]"
                                >
                                  取消
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCommitEdit(idx)}
                                  className="inline-flex items-center gap-1 rounded-md bg-[#B45309] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#92400E]"
                                >
                                  <Check className="h-3 w-3" />
                                  保存
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-2.5">
                              <p className="text-xs leading-relaxed text-[#292524]">
                                {note}
                              </p>
                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingIndex(idx);
                                    setEditingDraft(note);
                                  }}
                                  aria-label="编辑批注"
                                  className="rounded p-1 text-[#78716C] transition-colors hover:bg-[#EDE9E0] hover:text-[#1C1917]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteNote(targetId, idx)}
                                  aria-label="删除批注"
                                  className="rounded p-1 text-[#78716C] transition-colors hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Minimalist Quick Input */}
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    value={newNoteDraft}
                    onChange={(e) => setNewNoteDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveNewNote();
                      }
                    }}
                    placeholder="新增批注或边界质疑..."
                    className="min-w-0 flex-1 rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-xs text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#B45309] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveNewNote}
                    disabled={!newNoteDraft.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1C1917] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#292524] disabled:opacity-35 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    添加
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
