import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  FileText,
  Quote
} from 'lucide-react';
import { CardStance, LiteratureCardData } from '../data/literatureData';

interface SynthesisTabProps {
  synthesisTitle: string;
  synthesisLead: string;
  cards: LiteratureCardData[];
  stances: Record<string, CardStance>;
  notesByCard: Record<string, string[]>;
  onGoToCardsTab: () => void;
}

export function SynthesisTab({
  synthesisTitle,
  synthesisLead,
  cards,
  stances,
  notesByCard,
  onGoToCardsTab
}: SynthesisTabProps) {
  const adoptedCards = cards.filter((c) => stances[c.id] === 'adopted');
  const doubtedCards = cards.filter((c) => stances[c.id] === 'doubt');

  const [activeCitationId, setActiveCitationId] = useState<string | null>(
    adoptedCards[0]?.id ?? null
  );
  const [copied, setCopied] = useState(false);
  const evidenceRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (
      activeCitationId &&
      !adoptedCards.some((c) => c.id === activeCitationId) &&
      !doubtedCards.some((c) => c.id === activeCitationId)
    ) {
      setActiveCitationId(adoptedCards[0]?.id ?? null);
    }
  }, [adoptedCards, doubtedCards, activeCitationId]);

  const handleSelectCitation = (cardId: string) => {
    setActiveCitationId(cardId);
    const el = evidenceRefs.current[cardId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleCopyMarkdown = async () => {
    if (adoptedCards.length === 0) return;
    const body = adoptedCards
      .map((card) => card.synthesisSentence)
      .join('\n\n');
    const refs = adoptedCards
      .map(
        (card) =>
          `[${card.citationIndex}] ${card.authors} (${card.year}). ${card.title}. ${card.journal}, ${card.pages}.`
      )
      .join('\n');
    const markdown = `## ${synthesisTitle}\n\n${body}\n\n### 参考文献\n${refs}`;

    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  if (adoptedCards.length === 0) {
    return (
      <div className="flex h-full min-h-[360px] items-center justify-center rounded-xl border border-[#E5E7EB] bg-white p-8">
        <div className="max-w-sm text-center">
          <FileText className="mx-auto h-8 w-8 text-[#9CA3AF]" />
          <h3 className="mt-3 font-display text-sm font-semibold text-[#111827]">
            尚未采纳任何文献观点
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280]">
            为保证综述的学术可溯源性，AI 仅依据您在工作台明确标记为「采纳观点」的文献生成综述文本。
          </p>
          <button
            type="button"
            onClick={onGoToCardsTab}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <span>前往速读卡片采纳观点</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 pb-6 xl:grid-cols-12">
      {/* Left: AI Generated Traceable Synthesis */}
      <section className="flex flex-col rounded-xl border border-[#E5E7EB] bg-white xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-3.5">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#111827]">
              可溯源学术综述草稿
            </h3>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">
              点击任意句子或引用角标 <span className="font-mono">[n]</span>，右侧自动高亮对应原文与批注
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:bg-gray-50 hover:text-[#111827] whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">已复制 Markdown</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>复制综述</span>
              </>
            )}
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <h4 className="font-display text-base font-semibold leading-snug text-[#111827]">
              {synthesisTitle}
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280]">
              {synthesisLead}
            </p>
          </div>

          <div className="space-y-3.5 text-[14px] leading-[1.75] text-[#1F2937]">
            {adoptedCards.map((card) => {
              const isSelected = activeCitationId === card.id;
              const marker = `[${card.citationIndex}]`;
              const parts = card.synthesisSentence.split(marker);

              return (
                <p
                  key={card.id}
                  onClick={() => handleSelectCitation(card.id)}
                  className={`cursor-pointer rounded-lg px-3 py-2 transition-colors duration-150 ${
                    isSelected
                      ? 'bg-indigo-50/75 text-[#111827]'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <span>{parts[0]}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectCitation(card.id);
                    }}
                    className={`mx-1 inline-flex items-center rounded px-1.5 py-0.5 align-baseline font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                      isSelected
                        ? 'bg-[#4F46E5] text-white'
                        : 'bg-indigo-100/80 text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white'
                    }`}
                  >
                    {marker}
                  </button>
                  {parts[1] && <span>{parts[1]}</span>}
                </p>
              );
            })}

            {adoptedCards.length >= 2 && (
              <p className="rounded-lg bg-[#F9FAFB] px-3 py-2.5 text-[13px] leading-relaxed text-[#4B5563]">
                综合上述研究可见，对算法控制的社会学讨论正从单一的“技术支配叙事”转向“技术系统—组织中介—劳动者能动性”的三维框架；后续实证若欲进行跨国比较，须严格限定用工契约与站点组织边界。
              </p>
            )}
          </div>

          {doubtedCards.length > 0 && (
            <div className="border-t border-gray-100 pt-3.5 text-xs text-[#6B7280]">
              <span className="font-medium text-amber-800">未直接纳入正文（已标记存疑）：</span>
              {doubtedCards.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleSelectCitation(d.id)}
                  className="ml-1.5 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-800 hover:bg-amber-100"
                >
                  <span>
                    [{d.citationIndex}] {d.authors} ({d.year})
                  </span>
                  {idx < doubtedCards.length - 1 && <span>·</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Right: Original Source Evidence & Personal Notes */}
      <aside className="flex flex-col rounded-xl border border-[#E5E7EB] bg-white xl:col-span-5">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Quote className="h-3.5 w-3.5 text-[#4F46E5]" />
            <h3 className="font-display text-sm font-semibold text-[#111827]">
              原文依据与个人笔记
            </h3>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-[#6B7280]">
            {adoptedCards.length} 处已引用
          </span>
        </div>

        <div className="space-y-3 p-4">
          {adoptedCards.map((card) => {
            const isSelected = activeCitationId === card.id;
            const userNotes = notesByCard[card.id] || [];

            return (
              <div
                key={card.id}
                ref={(el) => {
                  evidenceRefs.current[card.id] = el;
                }}
                onClick={() => setActiveCitationId(card.id)}
                className={`cursor-pointer rounded-xl border p-3.5 transition-all duration-150 ${
                  isSelected
                    ? 'border-[#4F46E5] bg-indigo-50/25 ring-2 ring-indigo-500/15'
                    : 'border-[#E5E7EB] bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
                    <span
                      className={`inline-flex h-5 items-center justify-center rounded px-1.5 font-mono text-[11px] tabular-nums ${
                        isSelected
                          ? 'bg-[#4F46E5] text-white'
                          : 'bg-gray-100 text-[#374151]'
                      }`}
                    >
                      [{card.citationIndex}]
                    </span>
                    <span className="truncate">{card.authors}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#4F46E5]">
                    {card.sourceExcerpt.page}
                  </span>
                </div>

                <div className="mt-1 text-[11px] text-[#6B7280]">
                  {card.title} · {card.year}
                </div>

                <div className="mt-2.5 rounded-lg border border-gray-200/80 bg-[#F9FAFB] p-2.5 text-xs leading-relaxed text-[#374151]">
                  {card.sourceExcerpt.quote}
                </div>

                <div className="mt-2 text-[11px] leading-relaxed text-[#6B7280]">
                  {card.sourceExcerpt.contextNote}
                </div>

                {userNotes.length > 0 && (
                  <div className="mt-2.5 border-t border-gray-100 pt-2">
                    <div className="text-[11px] font-medium text-[#4F46E5]">
                      我的批注
                    </div>
                    <ul className="mt-1 space-y-1">
                      {userNotes.map((note, idx) => (
                        <li
                          key={idx}
                          className="text-xs leading-relaxed text-[#111827]"
                        >
                          · {note}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}

          {doubtedCards.map((card) => {
            const isSelected = activeCitationId === card.id;
            const userNotes = notesByCard[card.id] || [];

            return (
              <div
                key={card.id}
                ref={(el) => {
                  evidenceRefs.current[card.id] = el;
                }}
                onClick={() => setActiveCitationId(card.id)}
                className={`cursor-pointer rounded-xl border p-3.5 transition-all duration-150 ${
                  isSelected
                    ? 'border-amber-500 bg-amber-50/35 ring-2 ring-amber-500/15'
                    : 'border-amber-200/80 bg-amber-50/15 hover:border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>
                      [{card.citationIndex}] {card.authors}（存疑对照）
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-amber-800">
                    {card.sourceExcerpt.page}
                  </span>
                </div>

                <div className="mt-2 rounded-lg border border-amber-200/60 bg-white/80 p-2.5 text-xs leading-relaxed text-[#374151]">
                  {card.sourceExcerpt.quote}
                </div>

                {userNotes.length > 0 && (
                  <div className="mt-2 space-y-1 text-xs text-amber-900">
                    {userNotes.map((note, idx) => (
                      <div key={idx}>批注：{note}</div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
