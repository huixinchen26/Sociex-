import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Pencil, Plus, X } from 'lucide-react';
import { WikiEntry } from '../data/scholarData';

interface ConceptPopoverProps {
  concept: Omit<WikiEntry, 'id' | 'savedAt'> | null;
  anchorRect: DOMRect | null;
  isInWiki: boolean;
  onSaveToWiki: (concept: Omit<WikiEntry, 'id' | 'savedAt'>) => void;
  onUpdateConcept?: (
    term: string,
    updates: {
      definition: string;
      operationalizationSummary: string;
      relevance: string;
    }
  ) => void;
  onClose: () => void;
}

export function ConceptPopover({
  concept,
  anchorRect,
  isInWiki,
  onSaveToWiki,
  onUpdateConcept,
  onClose
}: ConceptPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  const [draftDef, setDraftDef] = useState('');
  const [draftOp, setDraftOp] = useState('');
  const [draftRel, setDraftRel] = useState('');

  useEffect(() => {
    setEditing(false);
    if (concept) {
      setDraftDef(concept.definition);
      setDraftOp(concept.operationalizationSummary);
      setDraftRel(concept.relevance);
    }
  }, [concept]);

  useEffect(() => {
    if (!concept) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editing) {
          setEditing(false);
        } else {
          onClose();
        }
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        const target = e.target as HTMLElement;
        if (!target.closest('[data-concept-trigger]')) {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [concept, editing, onClose]);

  if (!concept || !anchorRect) return null;

  const popoverWidth = 376;
  const padding = 16;
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 900;

  let left = anchorRect.left;
  if (left + popoverWidth > viewportWidth - padding) {
    left = viewportWidth - popoverWidth - padding;
  }
  if (left < padding) left = padding;

  const estimatedHeight = editing ? 380 : 300;
  const preferAbove = anchorRect.bottom + estimatedHeight > viewportHeight;
  const top = preferAbove
    ? Math.max(padding, anchorRect.top - estimatedHeight + 10)
    : anchorRect.bottom + 8;

  const handleSave = () => {
    if (!draftDef.trim()) return;
    onUpdateConcept?.(concept.term, {
      definition: draftDef.trim(),
      operationalizationSummary:
        draftOp.trim() || concept.operationalizationSummary,
      relevance: draftRel.trim() || concept.relevance
    });
    setEditing(false);
  };

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`学术概念释义：${concept.term}`}
      style={{ top: `${top}px`, left: `${left}px`, width: `${popoverWidth}px` }}
      className="fixed z-50 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[#4F46E5]">
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span className="text-[11px] font-medium">社科概念词条</span>
            {concept.humanEdited && (
              <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-medium text-amber-800">
                ✎ 已修订
              </span>
            )}
          </div>
          <h4 className="mt-1 font-display text-sm font-semibold text-[#111827]">
            {concept.term}
            <span className="ml-1.5 font-sans text-xs font-normal text-[#6B7280]">
              {concept.englishName}
            </span>
          </h4>
        </div>
        <div className="flex items-center gap-1">
          {onUpdateConcept && !editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label="编辑概念释义与操作化指标"
              title="直接精修概念界定与操作化摘要"
              className="rounded-md p-1 text-[#6B7280] transition-colors hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭概念释义"
            className="rounded-md p-1 text-[#6B7280] transition-colors hover:bg-gray-100 hover:text-[#111827]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {editing ? (
        <div className="mt-2.5 space-y-2.5 border-t border-gray-100 pt-2.5">
          <div>
            <label className="mb-1 block text-[10.5px] font-medium text-[#6B7280]">
              概念界定
            </label>
            <textarea
              rows={3}
              value={draftDef}
              onChange={(e) => setDraftDef(e.target.value)}
              className="w-full rounded-md border border-[#4F46E5] px-2.5 py-1.5 text-xs leading-relaxed text-[#111827] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10.5px] font-medium text-[#6B7280]">
              操作化测量摘要
            </label>
            <textarea
              rows={2}
              value={draftOp}
              onChange={(e) => setDraftOp(e.target.value)}
              className="w-full rounded-md border border-[#D1D5DB] px-2.5 py-1.5 text-[11px] leading-relaxed text-[#374151] focus:border-[#4F46E5] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10.5px] font-medium text-[#6B7280]">
              研究提示
            </label>
            <input
              type="text"
              value={draftRel}
              onChange={(e) => setDraftRel(e.target.value)}
              className="w-full rounded-md border border-[#D1D5DB] px-2.5 py-1 text-[11px] text-[#4F46E5] focus:border-[#4F46E5] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-md border border-[#E5E7EB] px-2.5 py-1 text-[11px] text-[#6B7280]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1 rounded-md bg-[#4F46E5] px-2.5 py-1 text-[11px] font-medium text-white"
            >
              <Check className="h-3 w-3" />
              保存并锁定
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            onClick={() => onUpdateConcept && setEditing(true)}
            title={onUpdateConcept ? '点击精修概念界定' : undefined}
            className={`mt-2.5 border-t border-gray-100 pt-2.5 text-xs leading-relaxed text-[#374151] ${
              onUpdateConcept ? 'cursor-text rounded hover:bg-[#F9FAFB]' : ''
            }`}
          >
            {concept.definition}
          </div>

          <div className="mt-3 space-y-1 border-t border-gray-100 pt-2.5 text-[11px] leading-relaxed text-[#6B7280]">
            <div>
              <span className="font-medium text-[#374151]">操作化：</span>
              {concept.operationalizationSummary}
            </div>
            <div>
              <span className="font-medium text-[#374151]">代表学者：</span>
              {concept.scholars}
            </div>
            <div>
              <span className="font-medium text-[#374151]">理论渊源：</span>
              {concept.origin}
            </div>
            <div className="pt-0.5 text-[#4F46E5]">
              <span className="font-medium">研究提示：</span>
              {concept.relevance}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
            <span className="text-[11px] text-[#9CA3AF]">
              关联学术空间知识沉淀
            </span>
            <button
              type="button"
              onClick={() => onSaveToWiki(concept)}
              disabled={isInWiki}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                isInWiki
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'bg-[#4F46E5] text-white hover:bg-indigo-700'
              }`}
            >
              {isInWiki ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>已存入 LLM Wiki</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>存入 LLM Wiki</span>
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
