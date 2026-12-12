import { useEffect } from 'react';
import { BookMarked, Check, X } from 'lucide-react';
import { ZoteroItem } from '../data/literatureData';

interface ZoteroModalProps {
  isOpen: boolean;
  topicTitle: string;
  items: ZoteroItem[];
  onClose: () => void;
}

export function ZoteroModal({ isOpen, topicTitle, items, onClose }: ZoteroModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/25 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="已同步 Zotero 文献库"
        className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookMarked className="h-4 w-4 text-[#4F46E5]" />
            <div>
              <h3 className="font-display text-sm font-semibold text-[#111827]">
                Zotero 文献库同步清单
              </h3>
              <p className="text-xs text-[#6B7280]">
                {topicTitle} · 共 <span className="tabular-nums">{items.length}</span> 篇已挂载上下文
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="rounded-lg p-1.5 text-[#6B7280] transition-colors hover:bg-gray-100 hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="workbench-scroll flex-1 divide-y divide-gray-100 overflow-y-auto px-5 py-2">
          {items.map((item, idx) => (
            <div key={item.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#111827]">
                  <span className="mr-2 font-mono text-[11px] tabular-nums text-[#6B7280]">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  {item.title}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-[#6B7280]">
                  <span>{item.authors}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{item.year}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.publication}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#4F46E5]">{item.tag}</span>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-emerald-700">
                <Check className="h-3 w-3" />
                已索引
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3 text-xs text-[#6B7280]">
          <span>Zotero 本地库双向索引已启用（支持 PDF 页码定位）</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:bg-gray-50"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
