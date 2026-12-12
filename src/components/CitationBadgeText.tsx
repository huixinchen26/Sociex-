import { Fragment, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ReaderCitation, ReaderSegment } from '../data/readerDocuments';

interface CitationBadgeTextProps {
  segments: ReaderSegment[];
  citations: ReaderCitation[];
  onJumpToCitation: (citation: ReaderCitation) => void;
  className?: string;
}

const CIRCLED_NUMERALS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];

function formatCircledNum(index: number): string {
  if (index >= 1 && index <= CIRCLED_NUMERALS.length) {
    return CIRCLED_NUMERALS[index - 1];
  }
  return `[${index}]`;
}

export function CitationBadgeText({
  segments,
  citations,
  onJumpToCitation,
  className = ''
}: CitationBadgeTextProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const citationMap = new Map<number, ReaderCitation>();
  citations.forEach((c) => citationMap.set(c.index, c));

  return (
    <div className={`text-[13px] leading-[1.75] text-[#1E293B] ${className}`}>
      {segments.map((seg, segIdx) => (
        <Fragment key={segIdx}>
          <span>{seg.text}</span>
          {seg.citationIndices.map((citIdx) => {
            const citation = citationMap.get(citIdx);
            const badgeKey = `${segIdx}-${citIdx}`;
            const isHovered = hoveredKey === badgeKey;

            if (!citation) {
              return (
                <span
                  key={badgeKey}
                  className="mx-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FEF3C7] px-1 text-[10.5px] font-bold tabular-nums text-[#B45309]"
                >
                  {formatCircledNum(citIdx)}
                </span>
              );
            }

            return (
              <span
                key={badgeKey}
                className="relative inline-block align-baseline"
                onMouseEnter={() => setHoveredKey(badgeKey)}
                onMouseLeave={() =>
                  setHoveredKey((curr) => (curr === badgeKey ? null : curr))
                }
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHoveredKey(null);
                    onJumpToCitation(citation);
                  }}
                  title={`点击跳转至第 ${citation.pageNumber} 页：${citation.sectionTitle}`}
                  className="mx-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-[#F59E0B]/40 bg-[#FEF3C7] px-1 text-[10.5px] font-bold tabular-nums text-[#B45309] transition-colors hover:bg-[#FDE68A] hover:text-[#92400E]"
                >
                  {formatCircledNum(citIdx)}
                </button>

                {isHovered && (
                  <div
                    role="tooltip"
                    className="pointer-events-auto absolute bottom-full left-1/2 z-50 mb-2 w-72 -translate-x-1/2 rounded-xl border border-[#E7E3DA] bg-[#FAF9F6] p-3 text-left shadow-xl"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-[#9A3412]">
                      <span className="truncate">{citation.paperTitle}</span>
                      <span className="shrink-0 font-mono tabular-nums">
                        第 {citation.pageNumber} 页
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[10.5px] text-[#78716C]">
                      {citation.sectionTitle}
                    </div>
                    <p className="mt-2 rounded-lg border border-[#FDE68A]/80 bg-[#FEF3C7]/45 px-2.5 py-2 text-[11.5px] leading-relaxed text-[#292524]">
                      “{citation.exactQuote}”
                    </p>
                    <div className="mt-1.5 flex items-center justify-end gap-1 text-[10.5px] font-medium text-[#4F46E5]">
                      <span>点击角标定位至第 {citation.pageNumber} 页</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </div>
                  </div>
                )}
              </span>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}
