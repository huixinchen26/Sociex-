import { EvidenceArea, PassageButton } from './PassageEvidence';
import { primaryPassage } from '../data/passageEvidence';
import { compareCard, type LiteratureDiff } from '../data/literatureDiff';
import { DiffPanel, Reveal } from './LiteratureDiffBlock';
import type { TensionRow } from '../data/scholarData';
import { useRef, useState } from 'react';
import {
  ArrowRight, Check, Columns2, Pencil, Plus, Scale, X, TriangleAlert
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
  onViewDraft: (diffId: string, origin: HTMLButtonElement) => void;
  rows: TensionRow[];
  adoptedIds: string[];
  onAdopt: (diff: LiteratureDiff) => void;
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
  rows, adoptedIds, onAdopt, onViewDraft,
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

  const [openDiff, setOpenDiff] = useState<string | null>(null);
  const diffTrigger = useRef<HTMLButtonElement>(null);
  const toggleDiff = (key: string, trigger: HTMLButtonElement) => {
    diffTrigger.current = trigger;
    setOpenDiff(current => current === key ? null : key);
  };
  const closeDiff = () => {
    setOpenDiff(null);
    diffTrigger.current?.focus({preventScroll: true});
    diffTrigger.current?.scrollIntoView({block: 'nearest'});
  };
  const [toolsFor, setToolsFor] = useState<string | null>(null);
  const featuredCard = visibleCards.find(card => card.id === 'card-rosenblat-2016');
  const featured = featuredCard && compareCard(featuredCard, visibleCards, rows);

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
    <div className="rc-list">
      <div className="rc-intro">
        <div><h2>文献全景</h2><p>{activeSubMeta?.label} <span>·</span> {visibleCards.length} 篇文献</p></div>
        <button className="rc-quiet" onClick={() => setCreateOpen(true)}><Plus size={14}/> 新增文献</button>
      </div>
      {featured?.localized && <div className="rc-feature">
        <button type="button" className="rc-feature-trigger" aria-expanded={openDiff === 'featured'} aria-controls="featured-comparison" onClick={e => toggleDiff('featured', e.currentTarget)}>
          <Columns2 size={18}/><span>查看中西方机制 Diff 对比</span><ArrowRight size={16}/>
        </button>
        <Reveal id="featured-comparison" open={openDiff === 'featured'}><DiffPanel diff={featured} onViewDraft={origin => onViewDraft(featured.id, origin)} onAdopt={() => onAdopt(featured)} adopted={adoptedIds.includes(featured.id)} onClose={closeDiff}/></Reveal>
      </div>}
      {depositedAnswers.map(item => <article className="rc-note" key={item.id}><small>对话笔记 · {item.createdAt}</small><h3>{item.title}</h3><p>{item.answer}</p></article>)}
      {visibleCards.map(card => {
        const diff = compareCard(card, visibleCards, rows);
        const passage = primaryPassage(card.id);
        const stance = stances[card.id] || 'neutral';
        const expanded = openDiff === card.id;
        const details = toolsFor === card.id;
        const editing = editingTarget?.cardId === card.id;
        return <article key={card.id} id={`panorama-card-${card.id}`} className={'rc-block' + (highlightedCardId === card.id ? ' located' : '')}
          draggable={!editing && !expanded} onDragStart={e => e.dataTransfer.setData('text/plain',card.id)}
          onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const from = e.dataTransfer.getData('text/plain'); if (cards.some(c => c.id === from) && from !== card.id) onMoveCardPath(from, card.explanationPath); }}>
          <div className="rc-block-head">
            <button className="rc-byline" onClick={() => onOpenTrace(card.id)} title={card.title}>
              <strong>{card.authorsYearShort.replace(/,\s*(\d{4})$/, ' ($1)')}</strong><span> · {card.journal}</span>
            </button>
            <div className="rc-block-actions">
              <button className="rc-state" title="展开文献操作" aria-expanded={details} onClick={() => setToolsFor(details ? null : card.id)}>
                {card.crossContextWarning || stance === 'tension' ? <TriangleAlert size={11}/> : stance === 'adopted' ? <Check size={11}/> : null}
                {card.summaryOnly ? '示例摘要 · 待核对' : card.crossContextWarning ? '边界限定' : stance === 'tension' ? '存疑' : stance === 'adopted' ? '已采纳' : '待判断'}
              </button>
              <button type="button" className="rc-diff-action" disabled={!diff} title={diff ? '比较两篇文献' : '需要另一篇文献进行对比'} aria-expanded={expanded} aria-controls={'comparison-' + card.id} onClick={e => toggleDiff(card.id, e.currentTarget)}>
                <Scale size={13}/> Diff 对比
              </button>
            </div>
          </div>
          <EvidenceArea>
          {passage
            ? <PassageButton className="rc-claim" passage={passage}>{card.oneLineAnswer}</PassageButton>
            : <button className="rc-claim" title={card.title + ' · 查看摘录'} onClick={() => onOpenTrace(card.id)}>{card.oneLineAnswer}</button>}
          <div className="rc-meta"><span>{card.basis.field}</span><i>·</i><span>{card.basis.method}</span><i>·</i>
            <button onClick={e => onInspectConcept(card.basis.coreConcept,e.currentTarget.getBoundingClientRect())}>#{card.basis.coreConcept}</button>
            {passage && <PassageButton passage={passage}/>}
            {passage && card.oneLineAnswer !== passage.claim && <span>需重新核对</span>}
          </div>
          </EvidenceArea>
          {details && <div className="rc-tools">
            <strong>{card.title}</strong><div>
              <button onClick={() => onOpenTrace(card.id)}>摘录与批注 ({(notesByCard[card.id] || []).length})</button>
              <button onClick={() => onLocateInGraph(card.graphNodeId)}>在图谱中定位</button>
              <select aria-label="文献立场" value={stance} onChange={e => onSetStance(card.id,e.target.value as CardStance)}><option value="neutral">待判断</option><option value="adopted">已采纳</option><option value="tension">存疑</option></select>
              <select aria-label="切换解释路径分组" value={card.explanationPath} onChange={e => onMoveCardPath(card.id,e.target.value as ExplanationPathId)}>{EXPLANATION_PATHS.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}</select>
              {([['oneLineAnswer','论断',card.oneLineAnswer],['field','场域',card.basis.field],['method','方法',card.basis.method],['warning','边界',card.crossContextWarning || '']] as const).map(([field, label, value]) =>
                <button key={field} onClick={() => startInlineEdit(card.id, field, value)}><Pencil size={11}/> {label}</button>)}
              <button onClick={() => onDeleteCard(card.id)}>移除文献</button>
            </div>
            {editing && <div><textarea aria-label="修订文献" autoFocus value={editDraft} onChange={e => setEditDraft(e.target.value)}/><button onClick={() => commitInlineEdit(card)}>保存</button><button onClick={() => setEditingTarget(null)}>取消</button></div>}
          </div>}
          {diff && <Reveal id={'comparison-' + card.id} open={expanded}><DiffPanel diff={diff} onViewDraft={origin => onViewDraft(diff.id, origin)} onAdopt={() => onAdopt(diff)} adopted={adoptedIds.includes(diff.id)} onClose={closeDiff}/></Reveal>}
        </article>;
      })}
      {!visibleCards.length && <p className="rc-empty">当前子问题还没有文献。可新增文献，或在「问题边界」切换子问题。</p>}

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
