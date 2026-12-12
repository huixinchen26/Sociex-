import { EvidenceArea, PassageButton } from './PassageEvidence';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DiffPanel } from './LiteratureDiffBlock';
import { compareMatrixRow, type LiteratureDiff } from '../data/literatureDiff';
import {
  ArrowUpRight,
  ArrowLeft,
  Columns2,
  Check,
  Pencil,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import type { LiteratureCard, ReferenceTraceItem, TensionRelation, TensionRow } from '../data/scholarData';

interface TensionMatrixTabProps {
  isFullscreen?: boolean;
  rows: TensionRow[];
  cards: LiteratureCard[];
  extraRefs: Record<string, ReferenceTraceItem>;
  adoptedIds: string[];
  onAdopt: (diff: LiteratureDiff) => void;
  onViewDraft: (diffId: string, origin: HTMLButtonElement) => void;
  onUpdateRow: (
    rowId: string,
    updater: (prev: TensionRow) => TensionRow,
    syncSummary: string
  ) => void;
  onCreateRow: (payload: Omit<TensionRow, 'id' | 'humanEdited'>) => void;
  onDeleteRow: (rowId: string) => void;
  onOpenTrace: (targetId: string) => void;
}

const RELATION_OPTIONS: TensionRelation[] = [
  '条件性成立',
  '理论修正',
  '经验反驳',
  '边界限定'
];

const RELATION_BADGE_CLASS: Record<TensionRelation, string> = {
  条件性成立: 'border-amber-200 bg-amber-50 text-amber-800',
  理论修正: 'border-indigo-200 bg-[#EEF2FF] text-[#4F46E5]',
  经验反驳: 'border-rose-200 bg-rose-50 text-rose-700',
  边界限定: 'border-teal-200 bg-teal-50 text-teal-800'
};

type EditingCell =
  | {
      rowId: string;
      field:
        | 'dimension'
        | 'leftSide'
        | 'rightSide'
        | 'boundaryExplanation';
    }
  | null;

export function TensionMatrixTab({
  isFullscreen = false,
  rows, cards, extraRefs, adoptedIds, onAdopt, onViewDraft,
  onUpdateRow,
  onCreateRow,
  onDeleteRow,
  onOpenTrace
}: TensionMatrixTabProps) {
  const sources = useMemo(() => new Map(
    [...Object.values(extraRefs), ...cards].map(source => [source.id, source] as const)
  ), [cards, extraRefs]);
  const labels = useMemo(() => new Map(Array.from(sources.values(), source => [
    source.authorsYearShort.replace(/,\s*(\d{4})$/, ' ($1)'), source.id
  ])), [sources]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRow = rows.find(row => row.id === selectedId);
  const comparison = selectedRow && compareMatrixRow(selectedRow, sources);
  const detail = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    const target = comparison ? detail.current : opener.current;
    target?.focus({preventScroll: true});
    target?.scrollIntoView({block: comparison ? 'start' : 'nearest'});
    moveFocus.current = false;
  }, [comparison?.id]);

  const closeComparison = () => {
    moveFocus.current = true;
    setSelectedId(null);
  };
  const [editingCell, setEditingCell] = useState<EditingCell>(null);
  const [draftPrimary, setDraftPrimary] = useState('');
  const [draftSecondary, setDraftSecondary] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newDimension, setNewDimension] = useState('');
  const [newRelation, setNewRelation] = useState<TensionRelation>('理论修正');
  const [newLeftSource, setNewLeftSource] = useState('');
  const [newLeftSummary, setNewLeftSummary] = useState('');
  const [newRightSource, setNewRightSource] = useState('');
  const [newRightSummary, setNewRightSummary] = useState('');
  const [newBoundary, setNewBoundary] = useState('');

  const startEdit = (
    row: TensionRow,
    field: NonNullable<EditingCell>['field']
  ) => {
    setEditingCell({ rowId: row.id, field });
    if (field === 'dimension') {
      setDraftPrimary(row.dimension);
    } else if (field === 'leftSide') {
      setDraftPrimary(row.leftSource);
      setDraftSecondary(row.leftSummary);
    } else if (field === 'rightSide') {
      setDraftPrimary(row.rightSource);
      setDraftSecondary(row.rightSummary);
    } else if (field === 'boundaryExplanation') {
      setDraftPrimary(row.boundaryExplanation);
      setDraftSecondary(row.methodologyNote);
    }
  };

  const cancelEdit = () => {
    setEditingCell(null);
    setDraftPrimary('');
    setDraftSecondary('');
  };

  const saveEdit = () => {
    if (!editingCell) return;
    const { rowId, field } = editingCell;
    const row = rows.find((r) => r.id === rowId);
    if (!row) {
      cancelEdit();
      return;
    }

    if (field === 'dimension') {
      const nextDim = draftPrimary.trim();
      if (nextDim && nextDim !== row.dimension) {
        onUpdateRow(
          rowId,
          (prev) => ({ ...prev, dimension: nextDim, humanEdited: true }),
          `张力矩阵维度「${nextDim}」`
        );
      }
    } else if (field === 'leftSide') {
      const nextSrc = draftPrimary.trim() || row.leftSource;
      const nextSum = draftSecondary.trim() || row.leftSummary;
      if (nextSrc !== row.leftSource || nextSum !== row.leftSummary) {
        onUpdateRow(
          rowId,
          (prev) => ({
            ...prev,
            leftSource: nextSrc,
            leftTargetId: nextSrc === row.leftSource ? row.leftTargetId : labels.get(nextSrc) || '',
            leftSummary: nextSum,
            humanEdited: true
          }),
          `张力矩阵「${row.dimension}」基准方论述`
        );
      }
    } else if (field === 'rightSide') {
      const nextSrc = draftPrimary.trim() || row.rightSource;
      const nextSum = draftSecondary.trim() || row.rightSummary;
      if (nextSrc !== row.rightSource || nextSum !== row.rightSummary) {
        onUpdateRow(
          rowId,
          (prev) => ({
            ...prev,
            rightSource: nextSrc,
            rightTargetId: nextSrc === row.rightSource ? row.rightTargetId : labels.get(nextSrc) || '',
            rightSummary: nextSum,
            humanEdited: true
          }),
          `张力矩阵「${row.dimension}」对话方论述`
        );
      }
    } else if (field === 'boundaryExplanation') {
      const nextExp = draftPrimary.trim() || row.boundaryExplanation;
      const nextMeth = draftSecondary.trim();
      if (
        nextExp !== row.boundaryExplanation ||
        nextMeth !== row.methodologyNote
      ) {
        onUpdateRow(
          rowId,
          (prev) => ({
            ...prev,
            boundaryExplanation: nextExp,
            methodologyNote: nextMeth,
            humanEdited: true
          }),
          `张力矩阵「${row.dimension}」制度边界解释`
        );
      }
    }
    cancelEdit();
  };

  const handleCreateSubmit = () => {
    if (
      !newDimension.trim() ||
      !newLeftSummary.trim() ||
      !newRightSummary.trim()
    ) {
      return;
    }
    onCreateRow({
      dimension: newDimension.trim(),
      relation: newRelation,
      leftSource: newLeftSource.trim() || '学派视角 A',
      leftTargetId: labels.get(newLeftSource.trim()) || '',
      leftSummary: newLeftSummary.trim(),
      rightSource: newRightSource.trim() || '学派视角 B',
      rightTargetId: labels.get(newRightSource.trim()) || '',
      rightSummary: newRightSummary.trim(),
      boundaryExplanation:
        newBoundary.trim() || '待进一步结合经验场域与制度中介变量厘清边界。',
      methodologyNote: '研究者手动补充的跨文献比较维度。'
    });
    setNewDimension('');
    setNewRelation('理论修正');
    setNewLeftSource('');
    setNewLeftSummary('');
    setNewRightSource('');
    setNewRightSummary('');
    setNewBoundary('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4 pb-6">
      <datalist id="matrix-sources">{Array.from(labels.keys(), label => <option key={label} value={label} />)}</datalist>
      {comparison && (
        <div ref={detail} tabIndex={-1} className="rc-matrix-detail" aria-label={'矩阵对比 · ' + comparison.question}>
          <button className="rc-return" type="button" onClick={closeComparison}><ArrowLeft size={13}/> 返回矩阵</button>
          <DiffPanel diff={comparison} adopted={adoptedIds.includes(comparison.id)}
            onAdopt={() => onAdopt(comparison)} onViewDraft={origin => onViewDraft(comparison.id, origin)}
            onClose={closeComparison}/>
        </div>
      )}
      <div hidden={!!comparison} className="rc-matrix-table space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#111827]">
            跨文献观点张力与条件性边界矩阵
          </h3>
          <p className="mt-0.5 text-[11.5px] text-[#6B7280]">
            选择一个问题并排阅读两篇文献。点击表格中的论断可直接修订。
          </p>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#6B7280]">
          共 {rows.length} 个比较维度
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E7E3DA] bg-white">
        <table
          className={`w-full border-collapse text-left ${
            isFullscreen ? 'min-w-0' : 'min-w-[820px]'
          }`}
        >
          <thead>
            <tr className="border-b border-[#E7E3DA] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wide text-[#52525B]">
              <th className="w-[15%] px-4 py-3">比较维度 / 子问题</th>
              <th className="w-[11%] px-3 py-3">关系性质</th>
              <th className="w-[23%] px-4 py-3">基准理论 / 一方观点</th>
              <th className="w-[23%] px-4 py-3">对话文献 / 修正与反驳</th>
              <th className="w-[24%] px-4 py-3">制度与情境边界解释</th>
              <th className="w-[4%] px-3 py-3 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] text-[12.5px] leading-relaxed text-[#374151]">
            {rows.map((row) => {
              const isEditingDim =
                editingCell?.rowId === row.id &&
                editingCell.field === 'dimension';
              const isEditingLeft =
                editingCell?.rowId === row.id &&
                editingCell.field === 'leftSide';
              const isEditingRight =
                editingCell?.rowId === row.id &&
                editingCell.field === 'rightSide';
              const isEditingBoundary =
                editingCell?.rowId === row.id &&
                editingCell.field === 'boundaryExplanation';

              const rowDiff = compareMatrixRow(row, sources);
              return (
                <EvidenceArea key={row.id} renderPanel={panel => <tr><td colSpan={6}><div className="rc-matrix-passage">{panel}</div></td></tr>}>
                <tr
                  className="group align-top transition-colors hover:bg-[#F9FAFB]/60"
                >
                  {/* 1. Dimension */}
                  <td className="px-4 py-3.5">
                    {isEditingDim ? (
                      <div className="space-y-1.5">
                        <textarea
                          value={draftPrimary}
                          onChange={(e) => setDraftPrimary(e.target.value)}
                          rows={2}
                          autoFocus
                          className="w-full rounded-md border border-[#4F46E5] bg-white px-2 py-1 text-xs font-semibold text-[#111827] focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="inline-flex items-center gap-0.5 rounded bg-[#4F46E5] px-2 py-0.5 text-[10.5px] font-medium text-white"
                          >
                            <Check className="h-3 w-3" />
                            保存
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="inline-flex items-center gap-0.5 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10.5px] text-[#6B7280]"
                          >
                            <X className="h-3 w-3" />
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => startEdit(row, 'dimension')}
                        title="点击编辑比较维度"
                        className="cursor-text rounded-md p-1 -m-1 transition-colors hover:bg-[#EEF2FF]/50"
                      >
                        <div className="font-semibold text-[#111827]">
                          {row.dimension}
                        </div>
                        {row.humanEdited && (
                          <span className="mt-1.5 inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 whitespace-nowrap">
                            ✎ 已修订
                          </span>
                        )}
                      </div>
                    )}
                    {!isEditingDim && sources.has(row.leftTargetId) && sources.has(row.rightTargetId) && (
                      row.leftTargetId === row.rightTargetId
                        ? <button type="button" className="rc-row-compare" onClick={() => onOpenTrace(row.leftTargetId)}>查看文献依据 <ArrowUpRight size={12}/></button>
                        : <button type="button" className="rc-row-compare" onClick={event => {
                            opener.current = event.currentTarget;
                            moveFocus.current = true;
                            setSelectedId(row.id);
                          }}><Columns2 size={12}/> 并排阅读</button>
                    )}
                  </td>

                  {/* 2. Relation Select */}
                  <td className="px-3 py-3.5">
                    <select
                      value={row.relation}
                      onChange={(e) => {
                        const nextRel = e.target.value as TensionRelation;
                        onUpdateRow(
                          row.id,
                          (prev) => ({
                            ...prev,
                            relation: nextRel,
                            humanEdited: true
                          }),
                          `张力矩阵「${row.dimension}」关系标签（改为${nextRel}）`
                        );
                      }}
                      aria-label={`修改 ${row.dimension} 的关系性质`}
                      className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold focus:outline-none ${
                        RELATION_BADGE_CLASS[row.relation]
                      }`}
                    >
                      {RELATION_OPTIONS.map((rel) => (
                        <option key={rel} value={rel}>
                          {rel}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* 3. Left Source & Summary */}
                  <td className="px-4 py-3.5">
                    {isEditingLeft ? (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={draftPrimary}
                          onChange={(e) => setDraftPrimary(e.target.value)}
                          placeholder="文献或理论来源"
                          className="w-full rounded-md border border-[#4F46E5] bg-white px-2 py-1 text-[11.5px] font-semibold text-[#111827] focus:outline-none"
                        />
                        <textarea
                          value={draftSecondary}
                          onChange={(e) => setDraftSecondary(e.target.value)}
                          rows={3}
                          placeholder="核心观点摘要"
                          className="w-full rounded-md border border-[#4F46E5] bg-white px-2 py-1 text-xs leading-relaxed text-[#374151] focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="inline-flex items-center gap-0.5 rounded bg-[#4F46E5] px-2 py-0.5 text-[10.5px] font-medium text-white"
                          >
                            <Check className="h-3 w-3" />
                            保存
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="inline-flex items-center gap-0.5 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10.5px] text-[#6B7280]"
                          >
                            <X className="h-3 w-3" />
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          {rowDiff?.left.evidence ? <PassageButton passage={rowDiff.left.evidence}>{row.leftSource} · 查看原文</PassageButton> : (<button
                            type="button"
                            disabled={!sources.has(row.leftTargetId)}
                            onClick={() => onOpenTrace(row.leftTargetId)}
                            className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-[#4F46E5] hover:underline"
                          >
                            <span>{row.leftSource}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </button>)}
                          <button
                            type="button"
                            onClick={() => startEdit(row, 'leftSide')}
                            title="编辑此单元格"
                            className="rounded p-0.5 text-[#9CA3AF] opacity-0 transition-opacity hover:text-[#4F46E5] group-hover:opacity-100"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>
                        <p
                          onClick={() => startEdit(row, 'leftSide')}
                          className="cursor-text rounded p-1 -m-1 text-[#374151] transition-colors hover:bg-[#EEF2FF]/50"
                        >
                          {row.leftSummary}
                        </p>
                      </div>
                    )}
                  </td>

                  {/* 4. Right Source & Summary */}
                  <td className="px-4 py-3.5">
                    {isEditingRight ? (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={draftPrimary}
                          onChange={(e) => setDraftPrimary(e.target.value)}
                          placeholder="对话文献来源"
                          className="w-full rounded-md border border-[#4F46E5] bg-white px-2 py-1 text-[11.5px] font-semibold text-[#111827] focus:outline-none"
                        />
                        <textarea
                          value={draftSecondary}
                          onChange={(e) => setDraftSecondary(e.target.value)}
                          rows={3}
                          placeholder="对话或修正观点"
                          className="w-full rounded-md border border-[#4F46E5] bg-white px-2 py-1 text-xs leading-relaxed text-[#374151] focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="inline-flex items-center gap-0.5 rounded bg-[#4F46E5] px-2 py-0.5 text-[10.5px] font-medium text-white"
                          >
                            <Check className="h-3 w-3" />
                            保存
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="inline-flex items-center gap-0.5 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10.5px] text-[#6B7280]"
                          >
                            <X className="h-3 w-3" />
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          {rowDiff?.right.evidence ? <PassageButton passage={rowDiff.right.evidence}>{row.rightSource} · 查看原文</PassageButton> : (<button
                            type="button"
                            disabled={!sources.has(row.rightTargetId)}
                            onClick={() => onOpenTrace(row.rightTargetId)}
                            className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-[#4F46E5] hover:underline"
                          >
                            <span>{row.rightSource}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </button>)}
                          <button
                            type="button"
                            onClick={() => startEdit(row, 'rightSide')}
                            title="编辑此单元格"
                            className="rounded p-0.5 text-[#9CA3AF] opacity-0 transition-opacity hover:text-[#4F46E5] group-hover:opacity-100"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>
                        <p
                          onClick={() => startEdit(row, 'rightSide')}
                          className="cursor-text rounded p-1 -m-1 text-[#374151] transition-colors hover:bg-[#EEF2FF]/50"
                        >
                          {row.rightSummary}
                        </p>
                      </div>
                    )}
                  </td>

                  {/* 5. Boundary Explanation */}
                  <td className="px-4 py-3.5">
                    {isEditingBoundary ? (
                      <div className="space-y-1.5">
                        <textarea
                          value={draftPrimary}
                          onChange={(e) => setDraftPrimary(e.target.value)}
                          rows={3}
                          placeholder="制度与时空边界解释"
                          className="w-full rounded-md border border-[#4F46E5] bg-white px-2 py-1 text-xs leading-relaxed text-[#111827] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={draftSecondary}
                          onChange={(e) => setDraftSecondary(e.target.value)}
                          placeholder="方法论附注（选填）"
                          className="w-full rounded-md border border-[#D1D5DB] bg-white px-2 py-1 text-[11px] text-[#6B7280] focus:border-[#4F46E5] focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="inline-flex items-center gap-0.5 rounded bg-[#4F46E5] px-2 py-0.5 text-[10.5px] font-medium text-white"
                          >
                            <Check className="h-3 w-3" />
                            保存
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="inline-flex items-center gap-0.5 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10.5px] text-[#6B7280]"
                          >
                            <X className="h-3 w-3" />
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => startEdit(row, 'boundaryExplanation')}
                        title="点击编辑边界解释与方法附注"
                        className="cursor-text space-y-1.5 rounded p-1 -m-1 transition-colors hover:bg-[#EEF2FF]/50"
                      >
                        <p className="text-[#111827]">
                          {row.boundaryExplanation}
                        </p>
                        {row.methodologyNote && (
                          <p className="text-[11px] text-[#6B7280]">
                            方法附注：{row.methodologyNote}
                          </p>
                        )}
                      </div>
                    )}
                  </td>

                  {/* 6. Delete */}
                  <td className="px-2 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteRow(row.id)}
                      title="删除此比较行"
                      className="rounded p-1 text-[#9CA3AF] opacity-0 transition-opacity hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
                </EvidenceArea>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Comparison Dimension Row */}
      {!showAddForm ? (
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-medium text-[#4B5563] transition-colors hover:border-[#4F46E5] hover:text-[#4F46E5] whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>新增比较维度行</span>
        </button>
      ) : (
        <div className="rounded-xl border border-[#4F46E5]/30 bg-white p-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
            <span className="font-display text-xs font-semibold text-[#111827]">
              新增跨文献比较维度行
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-[#6B7280] hover:text-[#111827]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#374151]">
                比较维度 / 子问题 *
              </label>
              <input
                type="text"
                value={newDimension}
                onChange={(e) => setNewDimension(e.target.value)}
                placeholder="例如：Q4: 性别分工与夜间配送风险承担"
                className="w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#374151]">
                学派对话关系
              </label>
              <select
                value={newRelation}
                onChange={(e) =>
                  setNewRelation(e.target.value as TensionRelation)
                }
                className="w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
              >
                {RELATION_OPTIONS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#374151]">
                基准方文献
              </label>
              <input
                type="text"
                list="matrix-sources"
                value={newLeftSource}
                onChange={(e) => setNewLeftSource(e.target.value)}
                placeholder="如：陈龙 (2020)"
                className="mb-1.5 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
              />
              <textarea
                value={newLeftSummary}
                onChange={(e) => setNewLeftSummary(e.target.value)}
                rows={2}
                placeholder="基准方核心论断 *"
                className="w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#374151]">
                对话方文献
              </label>
              <input
                type="text"
                list="matrix-sources"
                value={newRightSource}
                onChange={(e) => setNewRightSource(e.target.value)}
                placeholder="如：孙萍等 (2021)"
                className="mb-1.5 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
              />
              <textarea
                value={newRightSummary}
                onChange={(e) => setNewRightSummary(e.target.value)}
                rows={2}
                placeholder="修正或反驳观点 *"
                className="w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-[#374151]">
                制度与情境边界解释
              </label>
              <textarea
                value={newBoundary}
                onChange={(e) => setNewBoundary(e.target.value)}
                rows={2}
                placeholder="说明二者分歧成立的制度土壤或抽样范围"
                className="w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-medium text-[#6B7280] hover:bg-[#F9FAFB]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleCreateSubmit}
              disabled={
                !newDimension.trim() ||
                !newLeftSummary.trim() ||
                !newRightSummary.trim()
              }
              className="rounded-lg bg-[#4F46E5] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-45"
            >
              确认添加并锁定
            </button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
