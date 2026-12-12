import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  GitFork,
  GripVertical,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import {
  CardStance,
  EXPLANATION_PATHS,
  ExplanationPathId,
  LiteratureCard,
  SubQuestionItem
} from '../data/scholarData';

export interface DepositedAnswerCard {
  id: string;
  title: string;
  answer: string;
  subQuestion: string;
  createdAt: string;
}

interface PanoramaAnswersTabProps {
  isFullscreen?: boolean;
  subQuestions: SubQuestionItem[];
  cards: LiteratureCard[];
  depositedAnswers: DepositedAnswerCard[];
  activeSubQuestion: string;
  stances: Record<string, CardStance>;
  notesByCard: Record<string, string[]>;
  highlightedCardId: string | null;
  onSetStance: (cardId: string, stance: CardStance) => void;
  onOpenTrace: (cardId: string) => void;
  onLocateInGraph: (graphNodeId: string) => void;
  onInspectConcept: (conceptTerm: string, rect: DOMRect) => void;
  onUpdateCard: (
    cardId: string,
    updater: (prev: LiteratureCard) => LiteratureCard,
    syncSummary: string
  ) => void;
  onCreateCard: (payload: {
    authors: string;
    title: string;
    journal: string;
    year: string;
    pages: string;
    explanationPath: ExplanationPathId;
    oneLineAnswer: string;
    field: string;
    method: string;
    coreConcept: string;
    crossContextWarning?: string;
  }) => void;
  onDeleteCard: (cardId: string) => void;
  onMoveCardPath: (cardId: string, newPathId: ExplanationPathId) => void;
}

type EditableCardField = 'oneLineAnswer' | 'field' | 'method' | 'warning';

export function PanoramaAnswersTab({
  isFullscreen = false,
  subQuestions,
  cards,
  depositedAnswers,
  activeSubQuestion,
  stances,
  notesByCard,
  highlightedCardId,
  onSetStance,
  onOpenTrace,
  onLocateInGraph,
  onInspectConcept,
  onUpdateCard,
  onCreateCard,
  onDeleteCard,
  onMoveCardPath
}: PanoramaAnswersTabProps) {
  const activeSubMeta =
    subQuestions.find((q) => q.id === activeSubQuestion) || subQuestions[0];

  const visibleCards =
    activeSubQuestion === 'all'
      ? cards
      : cards.filter((c) => c.subQuestions.includes(activeSubQuestion));

  const [editingTarget, setEditingTarget] = useState<{
    cardId: string;
    field: EditableCardField;
  } | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');

  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);
  const [dragOverPathId, setDragOverPathId] =
    useState<ExplanationPathId | null>(null);

  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [newAuthors, setNewAuthors] = useState<string>('');
  const [newTitle, setNewTitle] = useState<string>('');
  const [newJournal, setNewJournal] = useState<string>('《社会学研究》');
  const [newYear, setNewYear] = useState<string>('2024年第3期');
  const [newPages, setNewPages] = useState<string>('p. 42–65');
  const [newPath, setNewPath] = useState<ExplanationPathId>('path-org');
  const [newAnswer, setNewAnswer] = useState<string>('');
  const [newField, setNewField] = useState<string>('');
  const [newMethod, setNewMethod] = useState<string>('');
  const [newConcept, setNewConcept] = useState<string>('');
  const [newWarning, setNewWarning] = useState<string>('');

  const startInlineEdit = (
    cardId: string,
    field: EditableCardField,
    currentVal: string
  ) => {
    setEditingTarget({ cardId, field });
    setEditDraft(currentVal);
  };

  const commitInlineEdit = (card: LiteratureCard) => {
    if (!editingTarget || editingTarget.cardId !== card.id) return;
    const trimmed = editDraft.trim();
    const field = editingTarget.field;
    setEditingTarget(null);

    if (field === 'oneLineAnswer' && trimmed && trimmed !== card.oneLineAnswer) {
      onUpdateCard(
        card.id,
        (prev) => ({ ...prev, oneLineAnswer: trimmed, humanEdited: true }),
        `修订了「${card.authorsYearShort}」的核心论断`
      );
    } else if (field === 'field' && trimmed && trimmed !== card.basis.field) {
      onUpdateCard(
        card.id,
        (prev) => ({
          ...prev,
          basis: { ...prev.basis, field: trimmed },
          humanEdited: true
        }),
        `修订了「${card.authorsYearShort}」的经验场域`
      );
    } else if (field === 'method' && trimmed && trimmed !== card.basis.method) {
      onUpdateCard(
        card.id,
        (prev) => ({
          ...prev,
          basis: { ...prev.basis, method: trimmed },
          humanEdited: true
        }),
        `修订了「${card.authorsYearShort}」的研究方法`
      );
    } else if (field === 'warning') {
      if (trimmed !== (card.crossContextWarning || '')) {
        onUpdateCard(
          card.id,
          (prev) => ({
            ...prev,
            crossContextWarning: trimmed || undefined,
            humanEdited: true
          }),
          `更新了「${card.authorsYearShort}」的跨情境边界警示`
        );
      }
    }
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuthors.trim() || !newAnswer.trim()) return;
    onCreateCard({
      authors: newAuthors.trim(),
      title: newTitle.trim() || `${newAuthors.trim()} 相关实证研究`,
      journal: newJournal.trim() || '学术期刊',
      year: newYear.trim() || '2024',
      pages: newPages.trim() || 'p. 1–20',
      explanationPath: newPath,
      oneLineAnswer: newAnswer.trim(),
      field: newField.trim() || '待补充经验场域',
      method: newMethod.trim() || '质性/混合研究方法',
      coreConcept: newConcept.trim() || '制度边界',
      crossContextWarning: newWarning.trim() || undefined
    });
    setNewAuthors('');
    setNewTitle('');
    setNewAnswer('');
    setNewField('');
    setNewMethod('');
    setNewConcept('');
    setNewWarning('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Sub-question Contextual Strip + Create Card Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
        <div className="min-w-0 flex-1">
          <span>
            当前聚焦：
            <strong className="font-medium text-[#111827]">
              {activeSubMeta?.label || '全部子问题'}
            </strong>
            {activeSubMeta?.focusHint && (
              <span className="ml-2 text-[#9CA3AF]">
                — {activeSubMeta.focusHint}
              </span>
            )}
          </span>
          <div className="mt-0.5 text-[11px] text-[#9CA3AF]">
            双击卡片文字即可原位编辑 · 拖拽卡片可跨学派重新归类 · 命中{' '}
            <span className="font-mono tabular-nums">{visibleCards.length}</span>{' '}
            篇文献
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-[#EEF2FF] px-3 py-1.5 text-xs font-medium text-[#4F46E5] transition-colors hover:bg-indigo-100 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>新增文献回答卡</span>
        </button>
      </div>

      {/* Agent Stream Deposited Answer Cards */}
      {depositedAnswers.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4F46E5]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>从协作对话流实时沉淀的研究洞察</span>
          </div>
          <div
            className={`grid grid-cols-1 gap-3 ${
              isFullscreen ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2'
            }`}
          >
            {depositedAnswers.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-indigo-200 bg-[#EEF2FF]/45 p-4"
              >
                <div className="flex items-center justify-between text-[11px] text-[#4F46E5]">
                  <span className="font-semibold">对话沉淀论断</span>
                  <span className="font-mono tabular-nums">
                    {item.createdAt}
                  </span>
                </div>
                <h4 className="mt-1 font-display text-[13px] font-semibold text-[#111827]">
                  {item.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[#374151]">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Literature Answer Cards Clustered by Explanation Path / School */}
      {EXPLANATION_PATHS.map((group) => {
        const groupCards = visibleCards.filter(
          (c) => c.explanationPath === group.id
        );
        if (groupCards.length === 0 && !draggingCardId) return null;

        const isDropTarget = dragOverPathId === group.id;

        return (
          <section
            key={group.id}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverPathId !== group.id) {
                setDragOverPathId(group.id);
              }
            }}
            onDragLeave={() => {
              if (dragOverPathId === group.id) {
                setDragOverPathId(null);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              const droppedId =
                e.dataTransfer.getData('text/plain') || draggingCardId;
              setDragOverPathId(null);
              setDraggingCardId(null);
              if (droppedId) {
                onMoveCardPath(droppedId, group.id);
              }
            }}
            className={`space-y-3 rounded-xl transition-colors ${
              isDropTarget
                ? 'bg-[#EEF2FF]/50 p-3 ring-2 ring-dashed ring-[#4F46E5]'
                : ''
            }`}
          >
            {/* Explanation Path Cluster Header */}
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5E7EB] pb-2">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-xs font-semibold text-[#4F46E5]">
                  {group.code}
                </span>
                <h3 className="font-display text-sm font-semibold text-[#111827]">
                  {group.title}
                </h3>
                <span className="text-xs text-[#6B7280]">{group.subtitle}</span>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                {groupCards.length} 篇代表研究
              </span>
            </div>

            {groupCards.length === 0 && draggingCardId && (
              <div className="rounded-xl border border-dashed border-indigo-300 bg-white/80 py-6 text-center text-xs text-[#4F46E5]">
                松开鼠标将文献归类至「{group.title}」
              </div>
            )}

            {/* Cards in this Explanation Path */}
            <div
              className={
                isFullscreen
                  ? 'grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3'
                  : 'space-y-3'
              }
            >
              {groupCards.map((card) => {
                const stance = stances[card.id] || 'neutral';
                const notesCount = (notesByCard[card.id] || []).length;
                const isHighlighted = highlightedCardId === card.id;
                const isEditingCard = editingTarget?.cardId === card.id;

                return (
                  <article
                    key={card.id}
                    id={`panorama-card-${card.id}`}
                    draggable={!isEditingCard}
                    onDragStart={(e) => {
                      setDraggingCardId(card.id);
                      e.dataTransfer.setData('text/plain', card.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragEnd={() => {
                      setDraggingCardId(null);
                      setDragOverPathId(null);
                    }}
                    onClick={() => {
                      if (!isEditingCard) onOpenTrace(card.id);
                    }}
                    className={`group cursor-pointer rounded-xl border bg-white p-5 transition-all duration-150 hover:border-indigo-300 ${
                      isHighlighted
                        ? 'border-[#4F46E5] ring-2 ring-indigo-500/20'
                        : 'border-[#E5E7EB]'
                    } ${draggingCardId === card.id ? 'opacity-50' : ''}`}
                  >
                    {/* Header Metadata */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-2">
                        <span
                          title="拖拽卡片重新归类到其他学派"
                          onClick={(e) => e.stopPropagation()}
                          className="mt-0.5 cursor-grab text-[#D1D5DB] hover:text-[#6B7280] active:cursor-grabbing"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B7280]">
                            <span className="font-semibold text-[#111827]">
                              {card.authors}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{card.journal}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{card.year}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[11px] tabular-nums">
                              {card.pages}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-[#6B7280]">
                            {card.title}
                          </div>
                        </div>
                      </div>

                      {/* Right: Human-Edited Badge + Stance Controls + Delete */}
                      <div
                        className="flex shrink-0 items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {card.humanEdited && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 whitespace-nowrap">
                            ✎ 已修订
                          </span>
                        )}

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
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                              : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-gray-50 hover:text-[#111827]'
                          }`}
                        >
                          {stance === 'adopted' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Check className="h-3 w-3" />
                          )}
                          <span>{stance === 'adopted' ? '已采纳' : '采纳'}</span>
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
                              ? 'border-amber-300 bg-amber-50 text-amber-800'
                              : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-gray-50 hover:text-[#111827]'
                          }`}
                        >
                          <AlertTriangle className="h-3 w-3" />
                          <span>{stance === 'tension' ? '已存疑' : '标疑'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteCard(card.id)}
                          title="移除该文献回答卡"
                          aria-label={`移除 ${card.authorsYearShort}`}
                          className="rounded-md p-1 text-[#9CA3AF] opacity-0 transition-opacity hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* 1. Core One-Line Answer (Double-click inline editable) */}
                    <div
                      onClick={(e) => {
                        if (isEditingCard) e.stopPropagation();
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        startInlineEdit(
                          card.id,
                          'oneLineAnswer',
                          card.oneLineAnswer
                        );
                      }}
                      title="双击直接修改核心论断"
                      className="mt-3 rounded-lg bg-[#F8F9FB] px-3.5 py-2.5 transition-colors hover:bg-[#EEF2FF]/45"
                    >
                      <div className="flex items-center justify-between text-[11px] font-medium text-[#4F46E5]">
                        <span>核心回答（对中心问题的一句话论断）</span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#9CA3AF] opacity-0 transition-opacity group-hover:opacity-100">
                          <Pencil className="h-2.5 w-2.5" />
                          双击编辑
                        </span>
                      </div>

                      {editingTarget?.cardId === card.id &&
                      editingTarget.field === 'oneLineAnswer' ? (
                        <div
                          className="mt-1.5 space-y-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <textarea
                            rows={2}
                            autoFocus
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (
                                e.key === 'Enter' &&
                                (e.metaKey || e.ctrlKey || !e.shiftKey)
                              ) {
                                e.preventDefault();
                                commitInlineEdit(card);
                              } else if (e.key === 'Escape') {
                                setEditingTarget(null);
                              }
                            }}
                            className="w-full rounded-md border border-indigo-300 bg-white px-2.5 py-1.5 text-[13px] font-medium leading-snug text-[#111827] focus:outline-none"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingTarget(null)}
                              className="rounded px-2 py-1 text-[11px] text-[#6B7280] hover:bg-gray-200/70"
                            >
                              取消
                            </button>
                            <button
                              type="button"
                              onClick={() => commitInlineEdit(card)}
                              className="rounded bg-[#4F46E5] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-700"
                            >
                              保存修订
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-1 font-display text-[14px] font-semibold leading-snug text-[#111827]">
                          {card.oneLineAnswer}
                        </p>
                      )}
                    </div>

                    {/* 2. Basis of Discussion (Double-click Field / Method inline editable) */}
                    <div
                      className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#374151]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="font-medium text-[#6B7280]">
                        讨论基石：
                      </span>
                      <span
                        onDoubleClick={() =>
                          startInlineEdit(card.id, 'field', card.basis.field)
                        }
                        title="双击修改经验场域"
                        className="rounded px-1 py-0.5 hover:bg-gray-100"
                      >
                        <strong className="font-medium text-[#6B7280]">
                          经验场域
                        </strong>{' '}
                        {editingTarget?.cardId === card.id &&
                        editingTarget.field === 'field' ? (
                          <input
                            type="text"
                            autoFocus
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            onBlur={() => commitInlineEdit(card)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitInlineEdit(card);
                              if (e.key === 'Escape') setEditingTarget(null);
                            }}
                            className="ml-1 w-40 rounded border border-indigo-300 bg-white px-1.5 py-0.5 text-xs focus:outline-none"
                          />
                        ) : (
                          card.basis.field
                        )}
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB]">
                        ·
                      </span>
                      <span
                        onDoubleClick={() =>
                          startInlineEdit(card.id, 'method', card.basis.method)
                        }
                        title="双击修改研究方法"
                        className="rounded px-1 py-0.5 hover:bg-gray-100"
                      >
                        <strong className="font-medium text-[#6B7280]">
                          研究方法
                        </strong>{' '}
                        {editingTarget?.cardId === card.id &&
                        editingTarget.field === 'method' ? (
                          <input
                            type="text"
                            autoFocus
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            onBlur={() => commitInlineEdit(card)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitInlineEdit(card);
                              if (e.key === 'Escape') setEditingTarget(null);
                            }}
                            className="ml-1 w-40 rounded border border-indigo-300 bg-white px-1.5 py-0.5 text-xs focus:outline-none"
                          />
                        ) : (
                          card.basis.method
                        )}
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB]">
                        ·
                      </span>
                      <span>
                        <strong className="font-medium text-[#6B7280]">
                          核心概念
                        </strong>{' '}
                        <button
                          type="button"
                          data-concept-trigger="true"
                          onClick={(e) =>
                            onInspectConcept(
                              card.basis.coreConcept,
                              e.currentTarget.getBoundingClientRect()
                            )
                          }
                          className="rounded bg-[#EEF2FF] px-1.5 py-0.5 font-medium text-[#4F46E5] underline decoration-indigo-300 decoration-dashed underline-offset-4 hover:bg-indigo-100"
                        >
                          {card.basis.coreConcept}
                        </button>
                      </span>
                    </div>

                    {/* 3. Cross-Context Warning (Double-click inline editable or add) */}
                    {editingTarget?.cardId === card.id &&
                    editingTarget.field === 'warning' ? (
                      <div
                        className="mt-3 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitInlineEdit(card);
                            if (e.key === 'Escape') setEditingTarget(null);
                          }}
                          placeholder="输入跨情境边界警示（留空保存即移除）..."
                          className="min-w-0 flex-1 rounded border border-amber-300 bg-white px-2 py-1 text-xs text-[#111827] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitInlineEdit(card)}
                          className="rounded bg-amber-700 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-800 whitespace-nowrap"
                        >
                          保存
                        </button>
                      </div>
                    ) : card.crossContextWarning ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          startInlineEdit(
                            card.id,
                            'warning',
                            card.crossContextWarning || ''
                          );
                        }}
                        title="双击编辑跨情境警示"
                        className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs font-medium text-amber-900 hover:border-amber-300"
                      >
                        {card.crossContextWarning}
                      </div>
                    ) : null}

                    {/* 4. Interactive Entries: Trace Drawer + Quick Re-Cluster + Locate in Graph */}
                    <div
                      className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenTrace(card.id)}
                          className="inline-flex items-center gap-1.5 font-medium text-[#374151] transition-colors hover:text-[#4F46E5]"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-[#4F46E5]" />
                          <span>
                            查看原文摘录与批注
                            {notesCount > 0 && (
                              <span className="ml-1 font-mono text-[11px] tabular-nums text-[#6B7280]">
                                ({notesCount})
                              </span>
                            )}
                          </span>
                        </button>

                        {!card.crossContextWarning && (
                          <button
                            type="button"
                            onClick={() =>
                              startInlineEdit(card.id, 'warning', '⚠️ 适用边界：')
                            }
                            className="text-[11px] text-[#9CA3AF] opacity-0 transition-opacity hover:text-amber-800 group-hover:opacity-100"
                          >
                            + 标注跨情境边界
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label="切换解释路径分组"
                          value={card.explanationPath}
                          onChange={(e) =>
                            onMoveCardPath(
                              card.id,
                              e.target.value as ExplanationPathId
                            )
                          }
                          className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-1 text-[11px] text-[#4B5563] focus:border-[#4F46E5] focus:outline-none"
                        >
                          {EXPLANATION_PATHS.map((ep) => (
                            <option key={ep.id} value={ep.id}>
                              归类：{ep.title}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => onLocateInGraph(card.graphNodeId)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-[#EEF2FF]/70 px-2.5 py-1 text-xs font-medium text-[#4F46E5] transition-colors hover:bg-indigo-100 whitespace-nowrap"
                        >
                          <GitFork className="h-3.5 w-3.5" />
                          <span>在图谱中定位</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Create New Literature Answer Card Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="新增文献回答卡"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-display text-sm font-semibold text-[#111827]">
                新增文献回答卡
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded p-1 text-[#6B7280] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCreate} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#374151]">
                    作者（必填）
                  </label>
                  <input
                    type="text"
                    required
                    value={newAuthors}
                    onChange={(e) => setNewAuthors(e.target.value)}
                    placeholder="如：Wood et al."
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">
                    归属解释路径
                  </label>
                  <select
                    value={newPath}
                    onChange={(e) =>
                      setNewPath(e.target.value as ExplanationPathId)
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  >
                    {EXPLANATION_PATHS.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        {ep.code} · {ep.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#374151]">文献篇名</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="如：Good Gig, Bad Gig: Autonomy and Algorithmic Control"
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-[#374151]">期刊</label>
                  <input
                    type="text"
                    value={newJournal}
                    onChange={(e) => setNewJournal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">年份期号</label>
                  <input
                    type="text"
                    value={newYear}
                    onChange={(e) => setNewYear(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">页码</label>
                  <input
                    type="text"
                    value={newPages}
                    onChange={(e) => setNewPages(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#374151]">
                  核心回答（对该研究问题的一句话论断，必填）
                </label>
                <textarea
                  rows={2}
                  required
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder="阐述该研究对核心问题的实证答案..."
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-[#374151]">经验场域</label>
                  <input
                    type="text"
                    value={newField}
                    onChange={(e) => setNewField(e.target.value)}
                    placeholder="东南亚远程零工"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">研究方法</label>
                  <input
                    type="text"
                    value={newMethod}
                    onChange={(e) => setNewMethod(e.target.value)}
                    placeholder="跨国访谈与问卷"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">核心概念</label>
                  <input
                    type="text"
                    value={newConcept}
                    onChange={(e) => setNewConcept(e.target.value)}
                    placeholder="受控自主性"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#374151]">
                  跨情境边界警示（选填）
                </label>
                <input
                  type="text"
                  value={newWarning}
                  onChange={(e) => setNewWarning(e.target.value)}
                  placeholder="如：⚠️ 仅适用于跨境远程平台，不可直接外推至本地即时配送"
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-medium text-[#6B7280] hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4F46E5] px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  创建卡片并同步 Agent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
