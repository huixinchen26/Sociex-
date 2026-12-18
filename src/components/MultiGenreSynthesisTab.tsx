import { modelResponse, useModelService } from '../utils/backend';
import { EvidenceArea, PassageButton } from './PassageEvidence';
import { EmbeddedDiff } from './LiteratureDiffBlock';
import { compareCard, type LiteratureDiff } from '../data/literatureDiff';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Copy,
  Download,
  GitBranch,
  ListChecks,
  Loader2,
  Lock,
  LockOpen,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Swords,
  Target,
  Trash2,
  X
} from 'lucide-react';
import {
  CardStance,
  EXTRA_TRACE_REFS,
  HeteroGraphEdge,
  LiteratureCard,
  ReferenceTraceItem,
  ReviewTypology,
  SubQuestionItem,
  TensionRow,
  WikiEntry
} from '../data/scholarData';
import {
  ACADEMIC_MOVE_META,
  AcademicMoveType,
  LENGTH_TIER_OPTIONS,
  ReviewLengthTier,
  SynthesisManuscript,
  SynthesisParagraph,
  SynthesisSection,
  buildBibliographyList,
  editableParagraphText,
  inlineSourceIds,
  cleanBibliographyTitle
} from '../data/synthesisPresets';
import {
  SynthesisCitationStyle,
  SynthesisWritingMode,
  buildPublicationDocxBlob,
  buildPublicationMarkdown,
  tokenizeParagraphForUI
} from '../utils/synthesisFormatter';

interface MultiGenreSynthesisTabProps {
  isFullscreen?: boolean;
  coreQuestion: string;
  coreScope: string;
  subQuestions: SubQuestionItem[];
  tensionRows: TensionRow[];
  cards: LiteratureCard[];
  extraRefs?: Record<string, ReferenceTraceItem>;
  stances: Record<string, CardStance>;
  notesByCard: Record<string, string[]>;
  wikiEntries: WikiEntry[];
  graphEdges: HeteroGraphEdge[];
  typology: ReviewTypology;
  linkedDiffId?: string;
  onReturnToComparison: () => void;
  onAdoptDiff: (diff: LiteratureDiff) => void;
  manuscriptsByTypology: Record<ReviewTypology, SynthesisManuscript>;
  onTypologyChange: (typology: ReviewTypology) => void;
  onUpdateManuscript: (
    typology: ReviewTypology,
    manuscript: SynthesisManuscript
  ) => void;
  onOpenTrace: (traceTargetId: string, contextClaim?: string) => void;
  onOpenInReader?: (targetId: string, pageNumber?: number) => void;
  onAddNote?: (targetId: string, note: string) => void;
  onNotifySync?: (summary: string) => void;
}

export const SYNTHESIS_TYPOLOGY_META: {
  id: ReviewTypology;
  code: string;
  label: string;
  english: string;
  poolTitle: string;
  desc: string;
  Icon: typeof GitBranch;
}[] = [
  {
    id: 'genealogy',
    code: '范式 A',
    label: '理论谱系演进综述',
    english: 'Theoretical Genealogy',
    poolTitle: '概念锚点与演化链条池',
    desc: '梳理核心构念的起源、概念拆分与跨时代范式转移',
    Icon: Sparkles
  },
  {
    id: 'tension',
    code: '范式 B',
    label: '学术争议与张力综述',
    english: 'Debate & Tension Review',
    poolTitle: '跨文献观点张力依据池',
    desc: '呈现学派分歧及其各自成立的制度与时空条件',
    Icon: GitBranch
  },
  {
    id: 'method',
    code: '范式 C',
    label: '概念操作化与方法检视综述',
    english: 'Operationalization & Method Review',
    poolTitle: '概念操作化词典与研究方法基石',
    desc: '对比构念的田野测量指标、编码路径与方法论局限',
    Icon: ListChecks
  },
  {
    id: 'gap',
    code: '范式 D',
    label: '研究缺口证成综述',
    english: 'Research Gap & Problematization',
    poolTitle: '经验边界失效与存疑库',
    desc: '汇总理论跨情境外推的失灵处，为论文导论立论',
    Icon: Target
  }
];

function countCjkAndWords(sections: SynthesisSection[]): number {
  return sections.reduce((sum, sec) => {
    const secChars = sec.paragraphs.reduce((pSum, p) => {
      const clean = p.content.replace(/\[\[cite:[a-zA-Z0-9_-]+\]\]/g, '');
      return pSum + clean.length;
    }, 0);
    return sum + sec.heading.length + secChars;
  }, 0);
}

function countSectionChars(sec: SynthesisSection): number {
  return sec.paragraphs.reduce((sum, p) => {
    const clean = p.content.replace(/\[\[cite:[a-zA-Z0-9_-]+\]\]/g, '');
    return sum + clean.length;
  }, 0);
}

function extractClaimForCitation(
  rawContent: string,
  targetId: string
): string | undefined {
  const sentences = rawContent
    .split(/(?<=[。！？!?])\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  const marker = `[[cite:${targetId}]]`;
  const matched =
    sentences.find((s) => s.includes(marker)) ??
    sentences[sentences.length - 1];
  if (!matched) return undefined;

  const cleaned = matched
    .replace(/\[\[cite:[a-zA-Z0-9_-]+\]\]/g, '')
    .replace(/[（(]\s*pp?\.\s*[\d–\-,\s]+(?:p\.\s*[\d–\-,\s]+)*\s*[）)]/g, '')
    .replace(/\s+([，。；：、！？])/g, '$1')
    .replace(/[。；;]+$/, '')
    .trim();

  return cleaned || undefined;
}

function renderHighlightedQuoteText(quote: string, phrases?: string[]) {
  if (!phrases || phrases.length === 0) return quote;
  const escaped = phrases
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return quote;
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  return quote.split(regex).map((part, idx) => {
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

export function MultiGenreSynthesisTab({
  isFullscreen = false,
  coreQuestion,
  coreScope,
  subQuestions,
  tensionRows,
  cards,
  extraRefs = EXTRA_TRACE_REFS,
  stances,
  notesByCard,
  wikiEntries,
  graphEdges,
  typology,
  manuscriptsByTypology,
  onAdoptDiff,
  linkedDiffId,
  onReturnToComparison,
  onTypologyChange,
  onUpdateManuscript,
  onOpenTrace,
  onOpenInReader,
  onAddNote,
  onNotifySync
}: MultiGenreSynthesisTabProps) {
  const online = useModelService();
  const offlineHint = '演示模式 · AI 生成与扩写未连接，可手动编辑、引用和导出。';
  const [lengthTier, setLengthTier] = useState<ReviewLengthTier>('standard');
  const [injectEvidence, setInjectEvidence] = useState<boolean>(true);

  // Dual View & Citation Switchers (Default: Journal Prose + Standard Journal Citation)
  const [writingMode, setWritingMode] =
    useState<SynthesisWritingMode>('journal');
  const [citationStyle, setCitationStyle] =
    useState<SynthesisCitationStyle>('apa');

  const [adoptedInPlace, setAdoptedInPlace] = useState<string | null>(null);
  const [poolExpanded, setPoolExpanded] = useState<boolean>(false);
  const [activeTargetId, setActiveTargetId] = useState<string | null>(
    null
  );
  const [activeTraceClaim, setActiveTraceClaim] = useState<string | null>(null);
  const [dockedTraceOpen, setDockedTraceOpen] = useState<boolean>(false);
  const [activeOutlineId, setActiveOutlineId] = useState<string | null>(null);
  const [dockedNoteDraft, setDockedNoteDraft] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [expandingKey, setExpandingKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryAction, setRetryAction] = useState<(() => void) | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Inline Editing State (Notion-style)
  const [editingHeadingId, setEditingHeadingId] = useState<string | null>(null);
  const [draftHeading, setDraftHeading] = useState<string>('');
  const [editingParagraph, setEditingParagraph] = useState<{
    sectionId: string;
    paragraphId: string;
  } | null>(null);
  const [draftParagraphText, setDraftParagraphText] = useState<string>('');
  const paragraphTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeManuscript = manuscriptsByTypology[typology];
  const activeMeta = SYNTHESIS_TYPOLOGY_META.find((t) => t.id === typology)!;

  const hasPendingConfigChange =
    activeManuscript.lengthTier !== lengthTier ||
    activeManuscript.injectEvidence !== injectEvidence;

  const totalCharCount = useMemo(
    () => countCjkAndWords(activeManuscript.sections),
    [activeManuscript.sections]
  );

  const bibliographyList = useMemo(
    () => buildBibliographyList(activeManuscript.sections, cards, extraRefs),
    [activeManuscript.sections, cards, extraRefs]
  );

  const conceptAnchors = useMemo(
    () => wikiEntries.filter((w) => !!w.graphPosition),
    [wikiEntries]
  );

  const doubtedCards = useMemo(
    () => cards.filter((c) => stances[c.id] === 'tension'),
    [cards, stances]
  );

  const lockedParagraphCount = useMemo(
    () =>
      activeManuscript.sections.reduce(
        (sum, sec) =>
          sum + sec.paragraphs.filter((p) => !!p.humanEdited).length,
        0
      ),
    [activeManuscript.sections]
  );

  const citationQuickItems = useMemo(() => {
    const cardItems = cards.map((c) => ({
      id: c.id,
      label: c.authorsYearShort
    }));
    const extraItems = Object.values(extraRefs).map((r) => ({
      id: r.id,
      label: r.authorsYearShort
    }));
    return [...cardItems, ...extraItems];
  }, [cards, extraRefs]);

  const buildApiContextPayload = () => {
    const lockedParagraphs = activeManuscript.sections.flatMap((sec) =>
      sec.paragraphs
        .filter((p) => p.humanEdited)
        .map((p) => ({
          sectionHeading: sec.heading,
          moveType: p.moveType,
          content: p.content
        }))
    );

    return {
      typology,
      lengthTier,
      injectEvidence,
      coreQuestion,
      coreScope,
      subQuestions,
      lockedParagraphs,
      cards: cards.map((c) => ({
        id: c.id,
        citationIndex: c.citationIndex,
        title: c.title,
        authors: c.authors,
        authorsYearShort: c.authorsYearShort,
        journal: c.journal,
        year: c.year,
        pages: c.pages,
        oneLineAnswer: c.oneLineAnswer,
        crossContextWarning: c.crossContextWarning,
        basis: c.basis,
        sourceExcerpt: c.sourceExcerpt,
        operationalization: c.operationalization,
        stance: stances[c.id] || 'neutral',
        notes: notesByCard[c.id] || []
      })),
      extraRefs: Object.values(extraRefs).map((r) => ({
        id: r.id,
        title: r.title,
        authors: r.authors,
        authorsYearShort: r.authorsYearShort,
        journal: r.journal,
        year: r.year,
        pages: r.pages,
        basis: r.basis,
        quote: r.quote,
        contextNote: r.contextNote,
        operationalization: r.operationalization,
        notes: notesByCard[r.id] || r.initialNotes
      })),
      tensionMatrix: tensionRows,
      conceptAnchors: wikiEntries,
      graphEdges
    };
  };

  const handleGenerateManuscript = async () => {
    if (!online) return;
    setIsGenerating(true);
    setErrorMessage(null);
    setRetryAction(null);

    try {
      const response = await fetch('/api/synthesis/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildApiContextPayload())
      });

      const data = (await modelResponse(response)) as {
        sections?: SynthesisSection[];
        error?: string;
      };

      if (!response.ok || !data.sections) {
        throw new Error(data.error || `请求失败 (${response.status})`);
      }

      const prevSections = activeManuscript.sections;

      const normalizedSections: SynthesisSection[] = data.sections.map(
        (sec, sIdx) => {
          const prevSec = prevSections[sIdx];
          const prevLockedParagraphs =
            prevSec?.paragraphs.filter((p) => p.humanEdited) ?? [];

          const generatedParagraphs: SynthesisParagraph[] = (
            sec.paragraphs || []
          ).map((p, pIdx) => {
            const validMove: AcademicMoveType =
              p.moveType === 'stance' ||
              p.moveType === 'evidence' ||
              p.moveType === 'dialogue' ||
              p.moveType === 'gap'
                ? p.moveType
                : (['stance', 'evidence', 'dialogue', 'gap'][
                    pIdx % 4
                  ] as AcademicMoveType);
            return {
              id: p.id || `p-${Date.now()}-${sIdx}-${pIdx}`,
              moveType: validMove,
              moveTitle: p.moveTitle || ACADEMIC_MOVE_META[validMove].title,
              content: p.content,
              citationIds: Array.isArray(p.citationIds) ? p.citationIds : []
            };
          });

          // Human-Edited Lock: preserve every locked paragraph untouched at its original slot (or appended if beyond length)
          const mergedParagraphs: SynthesisParagraph[] = [];
          if (prevSec && prevLockedParagraphs.length > 0) {
            const maxLen = Math.max(
              generatedParagraphs.length,
              prevSec.paragraphs.length
            );
            for (let i = 0; i < maxLen; i++) {
              const prevP = prevSec.paragraphs[i];
              if (prevP?.humanEdited) {
                mergedParagraphs.push(prevP);
              } else if (generatedParagraphs[i]) {
                mergedParagraphs.push(generatedParagraphs[i]);
              }
            }
          } else {
            mergedParagraphs.push(...generatedParagraphs);
          }

          return {
            id: prevSec?.humanEdited
              ? prevSec.id
              : sec.id || `sec-${Date.now()}-${sIdx}`,
            heading: prevSec?.humanEdited ? prevSec.heading : sec.heading,
            subQuestionRef: sec.subQuestionRef || '深度论证章节',
            humanEdited: prevSec?.humanEdited,
            paragraphs: mergedParagraphs
          };
        }
      );

      // Preserve any trailing sections that contained human-edited locks
      if (prevSections.length > normalizedSections.length) {
        for (let i = normalizedSections.length; i < prevSections.length; i++) {
          const extraSec = prevSections[i];
          const lockedOnes = extraSec.paragraphs.filter((p) => p.humanEdited);
          if (extraSec.humanEdited || lockedOnes.length > 0) {
            normalizedSections.push({
              ...extraSec,
              paragraphs:
                lockedOnes.length > 0 ? lockedOnes : extraSec.paragraphs
            });
          }
        }
      }

      const nowStr = new Date().toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
      });

      onUpdateManuscript(typology, {
        typology,
        lengthTier,
        injectEvidence,
        source: 'gemini',
        generatedAt: `Gemini 实时生成于 ${nowStr}`,
        sections: normalizedSections
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '综述生成接口异常，请稍后重试。';
      setErrorMessage(msg);
      setRetryAction(() => handleGenerateManuscript);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExpandParagraph = async (
    sectionId: string,
    sectionHeading: string,
    paragraph: SynthesisParagraph,
    action: 'evidence' | 'dialogue'
  ) => {
    setExpandingKey(`${paragraph.id}:${action}`);
    setErrorMessage(null);
    setRetryAction(null);

    try {
      if (!online) return;
      const response = await fetch('/api/synthesis/expand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...buildApiContextPayload(),
          action,
          sectionHeading,
          paragraph
        })
      });

      const data = (await modelResponse(response)) as {
        expandedContent?: string;
        citationIds?: string[];
        addedSummary?: string;
        error?: string;
      };

      if (!response.ok || !data.expandedContent) {
        throw new Error(data.error || `段落扩写失败 (${response.status})`);
      }

      onUpdateManuscript(typology, {
        ...activeManuscript,
        sections: activeManuscript.sections.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            paragraphs: sec.paragraphs.map((p) => {
              if (p.id !== paragraph.id) return p;
              return {
                ...p,
                previousContent: p.previousContent ?? p.content,
                previousCitationIds: p.previousCitationIds ?? p.citationIds,
                content: data.expandedContent!,
                citationIds: Array.isArray(data.citationIds)
                  ? data.citationIds
                  : p.citationIds,
                lastActionLabel:
                  data.addedSummary ||
                  (action === 'evidence'
                    ? '已补充田野经验证据'
                    : '已深化跨学派理论交锋')
              };
            })
          };
        })
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '段落协同扩写失败，请检查服务端配置。';
      setErrorMessage(msg);
      setRetryAction(
        () => () =>
          handleExpandParagraph(sectionId, sectionHeading, paragraph, action)
      );
    } finally {
      setExpandingKey(null);
    }
  };

  const handleUndoParagraphExpand = (
    sectionId: string,
    paragraphId: string
  ) => {
    onUpdateManuscript(typology, {
      ...activeManuscript,
      sections: activeManuscript.sections.map((sec) => {
        if (sec.id !== sectionId) return sec;
        return {
          ...sec,
          paragraphs: sec.paragraphs.map((p) => {
            if (p.id !== paragraphId || !p.previousContent) return p;
            return {
              ...p,
              content: p.previousContent,
              citationIds: p.previousCitationIds || p.citationIds,
              previousContent: undefined,
              previousCitationIds: undefined,
              lastActionLabel: undefined
            };
          })
        };
      })
    });
  };

  // Measure the writing area itself, including when the canvas is resized in place.
  const studioRef = useRef<HTMLDivElement>(null);
  const [studioWidth, setStudioWidth] = useState(0);
  const canDock = isFullscreen && studioWidth >= 940;
  useEffect(() => {
    const studio = studioRef.current;
    if (!studio) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setStudioWidth(entry.contentRect.width);
    });
    observer.observe(studio);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (dockedTraceOpen && !canDock && activeTargetId) {
      setDockedTraceOpen(false);
      onOpenTrace(activeTargetId, activeTraceClaim ?? undefined);
    }
  }, [canDock, dockedTraceOpen, activeTargetId, activeTraceClaim, onOpenTrace]);

  const handleCitationClick = (
    traceTargetId: string,
    contextClaim?: string
  ) => {
    setActiveTargetId(traceTargetId);
    setActiveTraceClaim(contextClaim ?? null);
    if (activeTargetId !== traceTargetId) setDockedNoteDraft('');
    if (canDock && citationQuickItems.some(item => item.id === traceTargetId)) {
      setDockedTraceOpen(true);
    } else {
      setDockedTraceOpen(false);
      onOpenTrace(traceTargetId, contextClaim);
    }
  };

  const resolvedDockedCard = useMemo(
    () => cards.find((c) => c.id === activeTargetId) ?? null,
    [cards, activeTargetId]
  );

  const resolvedDockedExtra = useMemo(
    () =>
      activeTargetId && !cards.some((c) => c.id === activeTargetId)
        ? extraRefs[activeTargetId] ?? null
        : null,
    [activeTargetId, cards, extraRefs]
  );

  const handleCopyFullReview = async () => {
    const fullMd = buildPublicationMarkdown(
      activeManuscript,
      activeMeta.label,
      coreQuestion,
      cards,
      writingMode,
      citationStyle,
      extraRefs
    );

    try {
      await navigator.clipboard.writeText(fullMd);
    } catch {
      setRetryAction(null);
      setErrorMessage('复制失败，请允许剪贴板访问或使用导出。');
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadFile = (format: 'docx' | 'md') => {
    // Always export in publication-ready Journal Mode + Standard APA Citation
    if (format === 'docx') {
      const blob = buildPublicationDocxBlob(
        activeManuscript,
        activeMeta.label,
        coreQuestion,
        cards,
        extraRefs
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeMeta.label}_期刊成文稿.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const md = buildPublicationMarkdown(
        activeManuscript,
        activeMeta.label,
        coreQuestion,
        cards,
        'journal',
        'apa',
        extraRefs
      );
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeMeta.label}_期刊成文稿.md`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleSaveHeading = (sectionId: string) => {
    const trimmed = draftHeading.trim();
    if (!trimmed) {
      setEditingHeadingId(null);
      return;
    }
    const targetSec = activeManuscript.sections.find(
      (s) => s.id === sectionId
    );
    if (targetSec && trimmed !== targetSec.heading) {
      onUpdateManuscript(typology, {
        ...activeManuscript,
        sections: activeManuscript.sections.map((sec) =>
          sec.id === sectionId
            ? { ...sec, heading: trimmed, humanEdited: true }
            : sec
        )
      });
      onNotifySync?.(`综述章节标题「${trimmed}」`);
    }
    setEditingHeadingId(null);
  };

  const startEditParagraph = (
    sectionId: string,
    paragraph: SynthesisParagraph
  ) => {
    setEditingParagraph({ sectionId, paragraphId: paragraph.id });
    setDraftParagraphText(editableParagraphText(paragraph));
  };

  const handleInsertCitationMarker = (citeId: string) => {
    const marker = `[[cite:${citeId}]]`;
    const el = paragraphTextareaRef.current;
    if (el) {
      const start = el.selectionStart ?? draftParagraphText.length;
      const end = el.selectionEnd ?? draftParagraphText.length;
      const updated =
        draftParagraphText.slice(0, start) +
        marker +
        draftParagraphText.slice(end);
      setDraftParagraphText(updated);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + marker.length;
        el.setSelectionRange(pos, pos);
      });
    } else {
      setDraftParagraphText((prev) => `${prev}${marker}`);
    }
  };

  const cancelParagraphEdit = () => {
    // A cancelled new paragraph should leave neither empty prose nor a citation.
    if (editingParagraph?.paragraphId.startsWith('p-human-')) {
      const id = editingParagraph.paragraphId;
      onUpdateManuscript(typology, {
        ...activeManuscript,
        sections: activeManuscript.sections.map(section => section.id !== editingParagraph.sectionId
          ? section
          : {...section, paragraphs: section.paragraphs.filter(p => p.id !== id || !!p.content)})
      });
    }
    setEditingParagraph(null);
  };

  const handleSaveParagraph = () => {
    if (!editingParagraph) return;
    const trimmed = draftParagraphText.trim();
    if (!trimmed) {
      cancelParagraphEdit();
      return;
    }

    const targetSec = activeManuscript.sections.find(
      (s) => s.id === editingParagraph.sectionId
    );

    onUpdateManuscript(typology, {
      ...activeManuscript,
      sections: activeManuscript.sections.map((sec) => {
        if (sec.id !== editingParagraph.sectionId) return sec;
        return {
          ...sec,
          paragraphs: sec.paragraphs.map((p) => {
            if (p.id !== editingParagraph.paragraphId) return p;
            return {
              ...p,
              previousContent: p.previousContent ?? p.content,
              previousCitationIds: p.previousCitationIds ?? p.citationIds,
              content: trimmed,
              citationIds: inlineSourceIds(trimmed, p.diff),
              humanEdited: true,
              lastActionLabel: '人工修订已锁定'
            };
          })
        };
      })
    });

    onNotifySync?.(
      `综述「${targetSec?.heading || activeMeta.label}」中的段落论述`
    );
    setEditingParagraph(null);
  };

  const handleToggleLockParagraph = (
    sectionId: string,
    paragraphId: string
  ) => {
    onUpdateManuscript(typology, {
      ...activeManuscript,
      sections: activeManuscript.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              paragraphs: sec.paragraphs.map((p) =>
                p.id === paragraphId
                  ? { ...p, humanEdited: !p.humanEdited }
                  : p
              )
            }
          : sec
      )
    });
  };

  const handleDeleteParagraph = (sectionId: string, paragraphId: string) => {
    const targetSec = activeManuscript.sections.find(
      (s) => s.id === sectionId
    );
    onUpdateManuscript(typology, {
      ...activeManuscript,
      sections: activeManuscript.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              paragraphs: sec.paragraphs.filter((p) => p.id !== paragraphId)
            }
          : sec
      )
    });
    onNotifySync?.(
      `删除综述「${targetSec?.heading || activeMeta.label}」中的一段论述`
    );
  };

  const handleAddCustomParagraph = (sectionId: string) => {
    const newId = `p-human-${Date.now()}`;
    const newPara: SynthesisParagraph = {
      id: newId,
      moveType: 'dialogue',
      moveTitle: '研究者自写评述',
      content: '',
      citationIds: [],
      humanEdited: true,
      lastActionLabel: '研究者自写已锁定'
    };

    onUpdateManuscript(typology, {
      ...activeManuscript,
      sections: activeManuscript.sections.map((sec) =>
        sec.id === sectionId
          ? { ...sec, paragraphs: [...sec.paragraphs, newPara] }
          : sec
      )
    });

    setEditingParagraph({ sectionId, paragraphId: newId });
    setDraftParagraphText(newPara.content);
  };

  const renderParagraphTokens = (paragraph: SynthesisParagraph) => {
    const tokens = tokenizeParagraphForUI(paragraph, citationStyle, cards, extraRefs);

    return tokens.map((tk, idx) => {
      if (tk.type === 'text') {
        return <Fragment key={idx}>{tk.text}</Fragment>;
      }

      const items = tk.items || [];
      if (items.length === 0) return null;

      if (citationStyle === 'trace') {
        return (
          <Fragment key={idx}>
            {items.map((item, i) => {
              if (item.evidence) return <PassageButton key={item.evidence.id + i} passage={item.evidence}>[{item.label}]</PassageButton>;
              const isActive = activeTargetId === item.traceTargetId;
              return (
                <button
                  key={`${paragraph.id}-tr-${idx}-${i}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCitationClick(
                      item.traceTargetId,
                      extractClaimForCitation(
                        paragraph.content,
                        item.traceTargetId
                      )
                    );
                  }}
                  title="点击滑出原文摘录与批注抽屉核验"
                  className={`mx-0.5 inline-flex items-center rounded border px-1.5 py-0.5 align-baseline font-mono text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                      : 'border-indigo-200 bg-[#EEF2FF] text-[#4F46E5] hover:bg-indigo-100'
                  }`}
                >
                  [{item.label}]
                </button>
              );
            })}
          </Fragment>
        );
      }

      // Standard Journal Citation (APA / Social Science Format): (Author, Year: Pages; Author2, Year: Pages)
      return (
        <span
          key={`${paragraph.id}-apa-${idx}`}
          className="text-[#374151]"
        >
          (
          {items.map((item, i) => {
            if (item.evidence) return <Fragment key={item.evidence.id + i}>{i > 0 && '；'}<PassageButton passage={item.evidence}>{item.label}</PassageButton></Fragment>;
            const isActive = activeTargetId === item.traceTargetId;
            return (
              <Fragment key={`${item.traceTargetId}-${i}`}>
                {i > 0 && '; '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCitationClick(
                      item.traceTargetId,
                      extractClaimForCitation(
                        paragraph.content,
                        item.traceTargetId
                      )
                    );
                  }}
                  title="点击核验该文献原文摘录与页码"
                  className={`inline cursor-pointer transition-colors hover:text-[#4F46E5] hover:underline ${
                    isActive
                      ? 'font-semibold text-[#4F46E5] underline'
                      : 'text-[#374151]'
                  }`}
                >
                  {item.label}
                </button>
              </Fragment>
            );
          })}
          )
        </span>
      );
    });
  };

  const firstCard = cards.find(c => c.id === 'card-rosenblat-2016') ?? cards[0];
  const exampleDiff = firstCard && compareCard(firstCard, cards, tensionRows);
  const hasDiff = activeManuscript.sections.some(section => section.paragraphs.some(p => p.diff));

  return (
    <div ref={studioRef} className={'rc-manuscript' + (isFullscreen ? ' rc-wide' : '')}>
      <div className="rc-intro"><div><h2>综述草稿</h2><p>{activeMeta.label} · {totalCharCount.toLocaleString()} 字</p></div></div>
      {activeManuscript.source === 'preset' && activeManuscript.generatedAt && <p className="text-xs text-stone-500">{activeManuscript.generatedAt}</p>}
      {!online && <p role="status" className="my-2 text-xs leading-5 text-stone-600">{offlineHint}</p>}
        {errorMessage && (
          <div
            role="alert"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
            <div className="flex items-center gap-2">
              {retryAction && (
                <button
                  type="button"
                  onClick={() => retryAction()}
                  className="rounded-md border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100 whitespace-nowrap"
                >
                  重试
                </button>
              )}
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-[11px] text-rose-700 hover:underline whitespace-nowrap"
              >
                关闭
              </button>
            </div>
          </div>
        )}
      <details className="rc-writing-settings"><summary>写作设置与导出</summary>
      {/* 1. Review Typology Selector */}
      <div className="rounded-xl border border-[#E7E3DA] bg-white p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#4F46E5]" />
            <span className="font-display text-xs font-semibold text-[#18181B]">
              选择综述范式
            </span>
          </div>
          <span className="text-[11px] text-[#6B7280]">
            切换范式自动匹配论证结构与关联文献池
          </span>
        </div>

        <div
          className={`mt-2.5 grid grid-cols-1 gap-2 ${
            isFullscreen ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-2'
          }`}
        >
          {SYNTHESIS_TYPOLOGY_META.map((item) => {
            const Icon = item.Icon;
            const active = typology === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTypologyChange(item.id);
                  setErrorMessage(null);
                }}
                className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition-all ${
                  active
                    ? 'border-[#4F46E5] bg-[#EEF2FF]/60'
                    : 'border-[#E5E7EB] bg-[#F9FAFB] hover:border-gray-300 hover:bg-white'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      active ? 'text-[#4F46E5]' : 'text-[#6B7280]'
                    }`}
                  >
                    {item.code}
                  </span>
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      active ? 'text-[#4F46E5]' : 'text-[#9CA3AF]'
                    }`}
                  />
                </div>
                <div className="mt-1 text-xs font-semibold text-[#111827]">
                  {item.label}
                </div>
                <div className="mt-0.5 text-[10.5px] leading-snug text-[#6B7280]">
                  {item.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Writing Console: Length Tier & Evidence Injection Controls */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#111827] whitespace-nowrap">
              篇幅与深度
            </span>
            <div
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5"
              role="group"
              aria-label="目标篇幅与深度"
            >
              {LENGTH_TIER_OPTIONS.map((opt) => {
                const active = lengthTier === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.description}
                    onClick={() => setLengthTier(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#4F46E5] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="ml-1 font-mono text-[10.5px] tabular-nums opacity-75">
                      {opt.wordCountHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerateManuscript}
            disabled={!online || isGenerating} title={online ? undefined : offlineHint}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>生成深度综述中…</span>
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>
                  {hasPendingConfigChange
                    ? '应用新参数并重新生成'
                    : '重新生成深度综述'}
                </span>
              </>
            )}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#374151] select-none">
            <input
              type="checkbox"
              checked={injectEvidence}
              onChange={(e) => setInjectEvidence(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#D1D5DB] text-[#4F46E5] focus:ring-[#4F46E5]"
            />
            <span className="font-medium text-[#111827]">证据注入：</span>
            <span>自动调取原文田野引文、样本与操作化指标</span>
          </label>

          <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#6B7280]">
            {lockedParagraphCount > 0 && (
              <>
                <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-medium text-amber-800 whitespace-nowrap">
                  <Lock className="h-2.5 w-2.5" />
                  已锁定 {lockedParagraphCount} 处人工精修
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="font-mono font-medium tabular-nums text-[#111827]">
              {totalCharCount.toLocaleString()} 字
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {bibliographyList.length} 条已列入参考文献（不含待核摘要）
            </span>
          </div>
        </div>

        {online && hasPendingConfigChange && !isGenerating && (
          <div className="mt-2.5 rounded-lg bg-[#EEF2FF]/70 px-3 py-2 text-[11px] text-[#4F46E5]">
            篇幅或证据开关已调整，点击「应用新参数并重新生成」即可调用 Gemini 后端按新深度重写全稿。
          </div>
        )}


      </div>

      <div className="rc-export-actions">
        <button onClick={handleCopyFullReview}>{copied ? '已复制' : '复制正文'}</button>
        <button onClick={() => handleDownloadFile('docx')}>导出 Word</button>
        <button onClick={() => handleDownloadFile('md')}>导出 Markdown</button>
      </div>
      </details>
      {/* 3. Manuscript Preview Area (3-column Editorial Studio in Fullscreen) */}
      <div
        className={
          isFullscreen
            ? 'flex items-start gap-5'
            : 'block'
        }
      >
        {/* Left Sticky Section Outline TOC (Fullscreen Only) */}
        {isFullscreen && studioWidth >= (dockedTraceOpen ? 1190 : 820) && (
          <aside className="sticky top-4 w-52 shrink-0 rounded-xl border border-[#E7E3DA] bg-[#FAF9F6] p-4">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-2.5">
              <span className="font-display text-xs font-semibold text-[#18181B]">
                章节大纲目录
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#71717A]">
                {activeManuscript.sections.length} 章
              </span>
            </div>

            <nav className="mt-3 space-y-1">
              {activeManuscript.sections.map((sec, idx) => {
                const secChars = countSectionChars(sec);
                const hasLocks =
                  sec.humanEdited || sec.paragraphs.some((p) => p.humanEdited);
                const isActive =
                  activeOutlineId === sec.id ||
                  (!activeOutlineId && idx === 0);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setActiveOutlineId(sec.id);
                      document
                        .getElementById(`synthesis-sec-${sec.id}`)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={`w-full rounded-lg px-2.5 py-2 text-left transition-colors ${
                      isActive
                        ? 'bg-white font-medium text-[#18181B] shadow-2xs ring-1 ring-[#E7E3DA]'
                        : 'text-[#52525B] hover:bg-white/70 hover:text-[#18181B]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="line-clamp-2 text-[11.5px] leading-snug">
                        {sec.heading}
                      </span>
                      {hasLocks && (
                        <span
                          title="包含人工修订锁定"
                          className="shrink-0 text-[10px] text-amber-700"
                        >
                          ✎
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-[#71717A]">
                      <span className="truncate">{sec.subQuestionRef}</span>
                      <span className="shrink-0 font-mono tabular-nums">
                        {secChars}字
                      </span>
                    </div>
                  </button>
                );
              })}

              {bibliographyList.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveOutlineId('bibliography');
                    document
                      .getElementById('synthesis-bibliography')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`mt-2 flex w-full items-center justify-between rounded-lg border-t border-[#E7E3DA] px-2.5 pt-2.5 pb-1.5 text-left text-[11.5px] transition-colors ${
                    activeOutlineId === 'bibliography'
                      ? 'font-semibold text-[#4F46E5]'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  <span>参考文献清单</span>
                  <span className="font-mono text-[10.5px] tabular-nums text-[#71717A]">
                    {bibliographyList.length} 条
                  </span>
                </button>
              )}
            </nav>
          </aside>
        )}

        {/* Center Editorial Prose Column */}
        <div className="min-w-0 flex-1 space-y-4">
          <section
            className="rc-document"
          >
            <details className="rc-display-settings">
              <summary>排版与引文</summary><div>
                {/* Dual Mode Switchers + Fullscreen Docked Trace Toggle */}
                <div className="flex flex-wrap items-center gap-2">
                  {canDock && !dockedTraceOpen && citationQuickItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleCitationClick(citationQuickItems.find(item => item.id === activeTargetId)?.id ?? citationQuickItems[0].id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:bg-[#FEF3C7]/40 whitespace-nowrap"
                    >
                      <PanelRightOpen className="h-3.5 w-3.5 text-[#4F46E5]" />
                      <span>展开原文对照</span>
                    </button>
                  )}
              {/* Switcher 1: Writing Form */}
              <div
                className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5"
                role="group"
                aria-label="写作形态切换"
              >
                <button
                  type="button"
                  onClick={() => setWritingMode('journal')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    writingMode === 'journal'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  期刊成文模式
                </button>
                <button
                  type="button"
                  onClick={() => setWritingMode('structured')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    writingMode === 'structured'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  结构拆解模式
                </button>
              </div>

              {/* Switcher 2: Citation Style */}
              <div
                className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5"
                role="group"
                aria-label="引用体例切换"
              >
                <button
                  type="button"
                  onClick={() => setCitationStyle('apa')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    citationStyle === 'apa'
                      ? 'bg-white text-[#4F46E5] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  标准期刊引文
                </button>
                <button
                  type="button"
                  onClick={() => setCitationStyle('trace')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    citationStyle === 'trace'
                      ? 'bg-white text-[#4F46E5] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  研究溯源标
                </button>
              </div>
            </div>
          </div>

            </details>

        {/* Loading Skeleton */}
        {isGenerating ? (
          <div className="space-y-4 p-6">
            {[1, 2].map((idx) => (
              <div key={idx} className="space-y-3">
                <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200" />
                <div className="h-20 w-full animate-pulse rounded bg-gray-100" />
                <div className="h-24 w-full animate-pulse rounded bg-gray-100" />
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {activeManuscript.sections.map((sec) => {
              const secChars = countSectionChars(sec);
              const isEditingThisHeading = editingHeadingId === sec.id;
              return (
                <article
                  key={sec.id}
                  id={`synthesis-sec-${sec.id}`}
                  className={`scroll-mt-4 ${isFullscreen ? 'px-8 py-7' : 'px-6 py-6'}`}
                >
                  {/* Section Heading (Direct Inline Editable) */}
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
                    <div className="min-w-0 flex-1">
                      {writingMode === 'structured' && (
                        <div className="mb-1 text-[11px] font-medium text-[#4F46E5]">
                          {sec.subQuestionRef}
                        </div>
                      )}
                      {isEditingThisHeading ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={draftHeading}
                            onChange={(e) => setDraftHeading(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveHeading(sec.id);
                              if (e.key === 'Escape') setEditingHeadingId(null);
                            }}
                            autoFocus
                            className="min-w-[260px] flex-1 rounded-md border border-[#4F46E5] bg-white px-2.5 py-1 font-display text-[15px] font-semibold text-[#111827] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveHeading(sec.id)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#4F46E5] px-2.5 py-1 text-[11px] font-medium text-white whitespace-nowrap"
                          >
                            <Check className="h-3 w-3" />
                            保存
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingHeadingId(null)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] px-2.5 py-1 text-[11px] text-[#6B7280] whitespace-nowrap"
                          >
                            <X className="h-3 w-3" />
                            取消
                          </button>
                        </div>
                      ) : (
                        <div className="group/heading flex flex-wrap items-center gap-2">
                          <h4
                            onClick={() => {
                              setEditingHeadingId(sec.id);
                              setDraftHeading(sec.heading);
                            }}
                            title="点击直接修改章节标题"
                            className="cursor-text rounded px-1 -mx-1 font-display text-[15.5px] font-semibold leading-snug text-[#111827] transition-colors hover:bg-[#EEF2FF]/50"
                          >
                            {sec.heading}
                          </h4>
                          {sec.humanEdited && (
                            <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 whitespace-nowrap">
                              ✎ 已修订
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingHeadingId(sec.id);
                              setDraftHeading(sec.heading);
                            }}
                            title="编辑章节标题"
                            className="rounded p-0.5 text-[#9CA3AF] opacity-0 transition-opacity hover:text-[#4F46E5] group-hover/heading:opacity-100"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF] whitespace-nowrap">
                      {secChars} 字
                    </span>
                  </div>

                  {/* Paragraphs: Journal Prose vs Structured Moves */}
                  <div
                    className={
                      writingMode === 'journal'
                        ? 'space-y-4'
                        : 'divide-y divide-gray-100'
                    }
                  >
                    {sec.paragraphs.length === 0 && (
                      <p className="text-sm leading-7 text-stone-500">
                        还没有正文。可以在下方写一段评述，或从全景采纳文献对比。
                      </p>
                    )}
                    {sec.paragraphs.map((p, paragraphIndex) => {
                      const moveMeta =
                        ACADEMIC_MOVE_META[p.moveType] ||
                        ACADEMIC_MOVE_META.stance;
                      const isExpandingEvidence =
                        expandingKey === `${p.id}:evidence`;
                      const isExpandingDialogue =
                        expandingKey === `${p.id}:dialogue`;
                      const isBusy = isExpandingEvidence || isExpandingDialogue;
                      const primaryTraceId =
                        p.citationIds?.[0];
                      const isEditingThisPara =
                        editingParagraph?.sectionId === sec.id &&
                        editingParagraph?.paragraphId === p.id;

                      return (
                        <Fragment key={p.id}>
                        {p.diff && (
                          <div id={'draft-diff-' + p.diff.id} tabIndex={-1} className="rc-draft-anchor" aria-label={'综述中的对比段落 · ' + p.diff.question}>
                            {linkedDiffId === p.diff.id && (
                              <button type="button" className="rc-return" onClick={onReturnToComparison}><ArrowLeft size={13}/> 返回文献对比</button>
                            )}
                            <EmbeddedDiff diff={p.diff} adopted resumeOpen={adoptedInPlace === p.diff.id} />
                          </div>
                        )}
                        <div
                          className={`group relative transition-colors ${
                            writingMode === 'structured'
                              ? 'py-4 first:pt-1 last:pb-1'
                              : 'rounded-lg px-2 py-1.5 -mx-2 hover:bg-[#F9FAFB]/80'
                          }`}
                        >
                          {/* Structured Move Label (Hidden in Journal Mode) */}
                          {writingMode === 'structured' && (
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-x-2 text-[11px]">
                                <span className="font-mono font-semibold text-[#4F46E5]">
                                  {moveMeta.code}
                                </span>
                                <span className="font-semibold text-[#111827]">
                                  【{p.moveTitle || moveMeta.title}】
                                </span>
                                {p.humanEdited && (
                                  <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 whitespace-nowrap">
                                    <Lock className="h-2.5 w-2.5" />
                                    ✎ 已修订（已锁定）
                                  </span>
                                )}
                                {p.lastActionLabel && !p.humanEdited && (
                                  <span className="font-medium text-emerald-700">
                                    · {p.lastActionLabel}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {p.previousContent && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUndoParagraphExpand(sec.id, p.id)
                                    }
                                    className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-[#6B7280] hover:text-[#111827] whitespace-nowrap"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    <span>撤销</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={!online || isBusy || !!expandingKey} title={online ? undefined : offlineHint}
                                  onClick={() =>
                                    handleExpandParagraph(
                                      sec.id,
                                      sec.heading,
                                      p,
                                      'evidence'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-[#374151] hover:border-indigo-300 hover:text-[#4F46E5] disabled:opacity-45 whitespace-nowrap"
                                >
                                  {isExpandingEvidence ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Plus className="h-3 w-3 text-[#4F46E5]" />
                                  )}
                                  <span>补充证据</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={!online || isBusy || !!expandingKey} title={online ? undefined : offlineHint}
                                  onClick={() =>
                                    handleExpandParagraph(
                                      sec.id,
                                      sec.heading,
                                      p,
                                      'dialogue'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-[#374151] hover:border-amber-300 hover:text-amber-900 disabled:opacity-45 whitespace-nowrap"
                                >
                                  {isExpandingDialogue ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Swords className="h-3 w-3 text-amber-700" />
                                  )}
                                  <span>深化交锋</span>
                                </button>
                                {primaryTraceId && <button
                                  type="button"
                                  onClick={() =>
                                    handleCitationClick(primaryTraceId)
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-[#374151] hover:text-[#4F46E5] whitespace-nowrap"
                                >
                                  <Search className="h-3 w-3 text-[#6B7280]" />
                                  <span>核验溯源</span>
                                </button>}
                                <button
                                  type="button"
                                  onClick={() => startEditParagraph(sec.id, p)}
                                  className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-[#374151] hover:text-[#4F46E5] whitespace-nowrap"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>编辑</span>
                                </button>
                                {sec.paragraphs.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteParagraph(sec.id, p.id)
                                    }
                                    title="删除此段落"
                                    className="inline-flex items-center rounded border border-[#E5E7EB] bg-white p-1 text-[#9CA3AF] hover:border-rose-200 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Journal Mode Human-Edited Lock Badge */}
                          {writingMode === 'journal' && p.humanEdited && !isEditingThisPara && (
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 whitespace-nowrap">
                                <Lock className="h-2.5 w-2.5" />
                                ✎ 已修订（已锁定，重生成时不覆盖）
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleLockParagraph(sec.id, p.id)
                                }
                                className="inline-flex items-center gap-1 text-[10.5px] text-[#9CA3AF] opacity-0 transition-opacity hover:text-[#374151] group-hover:opacity-100"
                              >
                                <LockOpen className="h-3 w-3" />
                                解除锁定
                              </button>
                            </div>
                          )}

                          {/* Academic Prose Body vs Notion-like Direct Editor */}
                          {isEditingThisPara ? (
                            <div className="rounded-xl border border-[#4F46E5]/50 bg-[#FAFAFE] p-3">
                              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-[#4F46E5]">
                                  原位精修段落（保存后将自动锁定，保护不被 AI 重生成覆盖）
                                </span>
                                <span className="font-mono text-[10.5px] text-[#6B7280]">
                                  使用 [[cite:id]] 保留溯源锚点
                                </span>
                              </div>
                              <textarea
                                ref={paragraphTextareaRef}
                                placeholder="写下你的评述，可按需插入引文。"
                                aria-label="编辑综述段落"
                                value={draftParagraphText}
                                onChange={(e) =>
                                  setDraftParagraphText(e.target.value)
                                }
                                rows={5}
                                autoFocus
                                className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13.5px] leading-[1.8] text-[#111827] focus:border-[#4F46E5] focus:outline-none"
                              />
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="text-[10.5px] text-[#6B7280]">
                                    + 插入引文：
                                  </span>
                                  {citationQuickItems.map((ci) => (
                                    <button
                                      key={ci.id}
                                      type="button"
                                      onClick={() =>
                                        handleInsertCitationMarker(ci.id)
                                      }
                                      className="rounded border border-indigo-200 bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-[#4F46E5] hover:bg-[#EEF2FF] whitespace-nowrap"
                                    >
                                      + {ci.label}
                                    </button>
                                  ))}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={cancelParagraphEdit}
                                    className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11px] text-[#6B7280] hover:bg-[#F9FAFB] whitespace-nowrap"
                                  >
                                    <X className="h-3 w-3" />
                                    取消
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleSaveParagraph}
                                    className="inline-flex items-center gap-1 rounded-md bg-[#4F46E5] px-3 py-1 text-[11px] font-medium text-white hover:bg-indigo-700 whitespace-nowrap"
                                  >
                                    <Check className="h-3 w-3" />
                                    保存并锁定
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <EvidenceArea>
                            <p
                              onClick={() => startEditParagraph(sec.id, p)}
                              title="点击正文即可直接修改（点击蓝色引文标签可核验原文）"
                              className={`cursor-text rounded-md text-[14px] leading-[1.9] text-[#1F2937] transition-colors hover:bg-[#EEF2FF]/30 ${
                                writingMode === 'journal' ? 'indent-[2em]' : ''
                              }`}
                            >
                              {renderParagraphTokens(p)}
                            </p>
                            {p.evidenceBaseline && (p.evidenceBaseline !== p.content || p.diff?.left.needsReview || p.diff?.right.needsReview) &&
                              <p className="rc-review-flag" role="status">论断已改 · 需重新核对原文</p>}
                            </EvidenceArea>
                          )}

                          {/* Subtle Hover Actions in Journal Mode */}
                          {writingMode === 'journal' && !isEditingThisPara && (
                            <div className="mt-1 flex flex-wrap items-center justify-end gap-2.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                              {p.lastActionLabel && !p.humanEdited && (
                                <span className="mr-auto text-[11px] text-emerald-700">
                                  {p.lastActionLabel}
                                </span>
                              )}
                              {p.previousContent && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUndoParagraphExpand(sec.id, p.id)
                                  }
                                  className="text-[11px] font-medium text-[#6B7280] hover:text-[#111827] whitespace-nowrap"
                                >
                                  撤销修改
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => startEditParagraph(sec.id, p)}
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#374151] hover:text-[#4F46E5] whitespace-nowrap"
                              >
                                <Pencil className="h-2.5 w-2.5" />
                                直接修改
                              </button>
                              <button
                                type="button"
                                disabled={!online || isBusy || !!expandingKey} title={online ? undefined : offlineHint}
                                onClick={() =>
                                  handleExpandParagraph(
                                    sec.id,
                                    sec.heading,
                                    p,
                                    'evidence'
                                  )
                                }
                                className="text-[11px] font-medium text-[#4F46E5] hover:underline disabled:opacity-45 whitespace-nowrap"
                              >
                                + 补充经验证据
                              </button>
                              <button
                                type="button"
                                disabled={!online || isBusy || !!expandingKey} title={online ? undefined : offlineHint}
                                onClick={() =>
                                  handleExpandParagraph(
                                    sec.id,
                                    sec.heading,
                                    p,
                                    'dialogue'
                                  )
                                }
                                className="text-[11px] font-medium text-[#6B7280] hover:text-[#111827] disabled:opacity-45 whitespace-nowrap"
                              >
                                深化理论交锋
                              </button>
                              {sec.paragraphs.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteParagraph(sec.id, p.id)
                                  }
                                  className="text-[11px] text-[#9CA3AF] hover:text-rose-600 whitespace-nowrap"
                                >
                                  删除
                                </button>
                              )}
                            </div>
                          )}

                          {isBusy && (
                            <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[#4F46E5]">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              <span>
                                {isExpandingEvidence
                                  ? '正在抽取田野样本、测量指标与页码引文扩写本段…'
                                  : '正在调度张力矩阵深化跨学派边界交锋…'}
                              </span>
                            </div>
                          )}
                        </div>
                        {!hasDiff && exampleDiff && sec.id === activeManuscript.sections[0]?.id && paragraphIndex === 0 && (
                          <EmbeddedDiff diff={exampleDiff} adopted={false} onAdopt={() => {
                            setAdoptedInPlace(exampleDiff.id);
                            onAdoptDiff(exampleDiff);
                          }}/>
                        )}
                        </Fragment>
                      );
                    })}
                  </div>

                  {/* Add Custom Paragraph inside Section */}
                  <div className="mt-4 pt-2">
                    <button
                      type="button"
                      onClick={() => handleAddCustomParagraph(sec.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-dashed border-[#D1D5DB] px-2.5 py-1 text-[11px] font-medium text-[#6B7280] transition-colors hover:border-[#4F46E5] hover:text-[#4F46E5] whitespace-nowrap"
                    >
                      <Plus className="h-3 w-3" />
                      <span>插入自写评述段落</span>
                    </button>
                  </div>
                </article>
              );
            })}

            {/* Verified Bibliography List (Placeholders automatically filtered out) */}
            {bibliographyList.length > 0 && (
              <section
                id="synthesis-bibliography"
                className={`scroll-mt-4 ${isFullscreen ? 'px-8 py-6' : 'px-6 py-5'}`}
              >
                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                  <h4 className="font-serif-academic text-sm font-semibold text-[#18181B]">
                    参考文献
                  </h4>
                  <span className="font-mono text-[11px] tabular-nums text-[#6B7280]">
                    共 {bibliographyList.length} 条引用
                  </span>
                </div>

                <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#374151]">
                  {bibliographyList.map((entry) => (
                    <li
                      key={entry.traceTargetId}
                      className="flex flex-wrap items-baseline justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        {citationStyle === 'trace' && (
                          <span className="mr-1.5 font-mono font-semibold tabular-nums text-[#4F46E5]">
                            [{entry.index}]
                          </span>
                        )}
                        <span>{entry.formattedReference}</span>
                        {citationStyle === 'trace' && (
                          <span className="ml-2 font-mono text-[11px] tabular-nums text-[#6B7280]">
                            ({entry.citedPages})
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleCitationClick(entry.traceTargetId)}
                          className="text-[11px] font-medium text-[#4F46E5] hover:underline whitespace-nowrap"
                        >
                          核验原文
                        </button>
                        {onOpenInReader && (
                          <button
                            type="button"
                            onClick={() => {
                              const pgMatch = entry.citedPages.match(/\d+/);
                              onOpenInReader(
                                entry.traceTargetId,
                                pgMatch ? Number(pgMatch[0]) : undefined
                              );
                            }}
                            className="text-[11px] font-medium text-[#6B7280] hover:text-[#4F46E5] whitespace-nowrap"
                          >
                            精读空间 ↗
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        )}
      </section>

      {/* 4. Collapsible Linked Material Pool */}
      <aside
        className={`border-t border-gray-100 bg-white ${
          isFullscreen ? 'mx-auto max-w-[780px]' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => setPoolExpanded((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3 text-left"
        >
          <div className="flex items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-[#4F46E5]" />
            <span className="font-display text-xs font-semibold text-[#111827]">
              {activeMeta.poolTitle}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#6B7280]">
            <span>{poolExpanded ? '收起素材池' : '展开参考素材'}</span>
            {poolExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </span>
        </button>

        {poolExpanded && (
          <div className="space-y-3 border-t border-gray-100 p-4">
            {typology === 'genealogy' && (
              <>
                {conceptAnchors.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-amber-200 bg-[#FFFDF7] p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-amber-950">
                        概念：{c.term}
                      </span>
                      <span className="text-[11px] text-amber-800">
                        {c.scholars}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#374151]">
                      {c.definition}
                    </p>
                  </div>
                ))}
                <div className="space-y-1.5 pt-1">
                  {graphEdges.slice(0, 5).map((e) => (
                    <div
                      key={e.id}
                      className="rounded-lg bg-[#F9FAFB] px-3 py-2 text-[11px] text-[#4B5563]"
                    >
                      <strong className="text-[#4F46E5]">{e.relation}</strong> ·{' '}
                      {e.basisMicroNote}
                    </div>
                  ))}
                </div>
              </>
            )}

            {typology === 'tension' &&
              tensionRows.map((row) => (
                <div
                  key={row.id}
                  className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#111827]">
                      {row.dimension}
                    </span>
                    <span className="text-[11px] font-medium text-[#4F46E5]">
                      {row.relation}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#4B5563]">
                    {row.boundaryExplanation}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleCitationClick(row.leftTargetId)}
                      className="text-[11px] font-medium text-[#4F46E5] hover:underline"
                    >
                      溯源 {row.leftSource}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCitationClick(row.rightTargetId)}
                      className="text-[11px] font-medium text-[#4F46E5] hover:underline"
                    >
                      溯源 {row.rightSource}
                    </button>
                  </div>
                </div>
              ))}

            {typology === 'method' &&
              cards.map((card) => (
                <div
                  key={card.id}
                  onClick={() => handleCitationClick(card.id)}
                  className="cursor-pointer rounded-lg border border-[#E5E7EB] p-3 transition-colors hover:border-indigo-300"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#111827]">
                    <span>{card.authorsYearShort}</span>
                    <span className="text-[11px] font-medium text-[#4F46E5]">
                      {card.basis.method}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#6B7280]">
                    {card.sourceExcerpt.contextNote}
                  </p>
                </div>
              ))}

            {typology === 'gap' &&
              (doubtedCards.length > 0 ? doubtedCards : cards).map((card) => {
                const notes = notesByCard[card.id] || [];
                const isDoubt = stances[card.id] === 'tension';
                return (
                  <div
                    key={card.id}
                    onClick={() => handleCitationClick(card.id)}
                    className={`cursor-pointer rounded-lg border p-3 transition-colors ${
                      isDoubt
                        ? 'border-amber-300 bg-amber-50/30'
                        : 'border-[#E5E7EB] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827]">
                        {isDoubt && (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                        )}
                        {card.authorsYearShort}
                      </span>
                      <span className="text-[11px] text-[#6B7280]">
                        {card.basis.field}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#4B5563]">
                      {card.sourceExcerpt.contextNote}
                    </p>
                    {notes.length > 0 && (
                      <div className="mt-2 border-t border-gray-100 pt-1.5 text-[11px] text-amber-900">
                        存疑批注：{notes[0]}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </aside>
        </div>

        {/* Right Docked Source Verification Panel (Fullscreen Only) */}
        {canDock && dockedTraceOpen && (resolvedDockedCard || resolvedDockedExtra) && (
          <aside className="sticky top-4 flex max-h-[calc(100vh-11rem)] w-[360px] shrink-0 flex-col overflow-hidden rounded-xl border border-[#E7E3DA] bg-[#FAF9F6] text-[#18181B] shadow-xs">
            {(() => {
              const target = resolvedDockedCard || resolvedDockedExtra!;
              const cleanTitle = cleanBibliographyTitle(target.title);
              const quoteText = resolvedDockedCard
                ? resolvedDockedCard.sourceExcerpt.quote
                : resolvedDockedExtra!.quote;
              const highlightPhrases = resolvedDockedCard
                ? resolvedDockedCard.sourceExcerpt.highlightPhrases
                : resolvedDockedExtra?.highlightPhrases;
              const quoteTranslation = resolvedDockedCard
                ? resolvedDockedCard.sourceExcerpt.quoteTranslation
                : resolvedDockedExtra?.quoteTranslation;
              const contextNote = resolvedDockedCard
                ? resolvedDockedCard.sourceExcerpt.contextNote
                : resolvedDockedExtra!.contextNote;
              const pageStr = resolvedDockedCard
                ? resolvedDockedCard.sourceExcerpt.precisePage ||
                  resolvedDockedCard.sourceExcerpt.page
                : resolvedDockedExtra?.precisePage ||
                  resolvedDockedExtra!.pages;
              const resolvedClaim =
                activeTraceClaim ||
                (resolvedDockedCard
                  ? resolvedDockedCard.synthesisSentence
                  : resolvedDockedExtra?.defaultClaim) ||
                cleanTitle;
              const notes = notesByCard[target.id] || [];

              return (
                <>
                  <div className="flex items-center justify-between gap-2 border-b border-[#E7E3DA] px-4 py-3">
                    <span className="font-display text-xs font-semibold text-[#18181B]">
                      原文证据与基石对照
                    </span>
                    <div className="flex items-center gap-2">
                      {onOpenInReader && (
                        <button
                          type="button"
                          onClick={() => {
                            const pgMatch = pageStr.match(/\d+/);
                            onOpenInReader(
                              target.id,
                              pgMatch ? Number(pgMatch[0]) : undefined
                            );
                          }}
                          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#4F46E5] hover:underline whitespace-nowrap"
                        >
                          <span>精读空间</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDockedTraceOpen(false)}
                        title="收起对照栏"
                        className="rounded p-1 text-[#71717A] hover:bg-black/5 hover:text-[#18181B]"
                      >
                        <PanelRightClose className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="workbench-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                    {/* Quick Cited Literature Selector */}
                    <div className="space-y-1.5">
                      <select
                        value={target.id}
                        onChange={(e) => {
                          setActiveTargetId(e.target.value);
                          setDockedNoteDraft('');
                          setActiveTraceClaim(null);
                        }}
                        aria-label="切换核验文献"
                        className="w-full rounded-lg border border-[#E7E3DA] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#18181B] focus:border-[#4F46E5] focus:outline-none"
                      >
                        {citationQuickItems.map((item) => (
                          <option key={item.id} value={item.id}>
                            核验文献：{item.label}
                          </option>
                        ))}
                      </select>

                      <h4 className="font-serif-academic text-[14px] font-semibold leading-snug text-[#18181B]">
                        {cleanTitle}
                      </h4>
                      <div className="text-[11px] text-[#71717A]">
                        {target.authors} · {target.year} · {resolvedDockedCard?.summaryOnly ? '示例摘要' : '文献定位'}{' '}
                        <span className="font-mono font-medium text-[#18181B]">
                          {pageStr}
                        </span>
                      </div>
                    </div>

                    {/* Claim vs Verbatim Quote Verification Card */}
                    <div className="space-y-2.5 rounded-xl border border-amber-200/80 bg-[#FEF3C7]/40 p-3.5">
                      <div>
                        <div className="text-[10.5px] font-semibold uppercase tracking-wide text-amber-900">
                          综述论断
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#18181B]">
                          “{resolvedClaim}”
                        </p>
                      </div>

                      <div className="border-t border-amber-200/70 pt-2.5">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wide text-amber-900">
                          原文核心引证（{pageStr}）
                        </div>
                        <blockquote className="mt-1.5 font-serif-academic text-[12.5px] leading-[1.75] text-[#27272A]">
                          {renderHighlightedQuoteText(
                            quoteText,
                            highlightPhrases
                          )}
                        </blockquote>
                        {quoteTranslation && (
                          <p className="mt-2 border-t border-amber-200/50 pt-1.5 text-[11.5px] leading-relaxed text-[#52525B]">
                            意译：{quoteTranslation}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Method & Boundary Context */}
                    <div className="space-y-2 rounded-xl border border-[#E7E3DA] bg-white p-3.5 text-[11.5px]">
                      <div className="font-semibold text-[#18181B]">
                        讨论基石与边界限定
                      </div>
                      <div className="space-y-1 text-[#52525B]">
                        <div>
                          <span className="font-medium text-[#18181B]">
                            场域：
                          </span>
                          {target.basis.field}
                        </div>
                        <div>
                          <span className="font-medium text-[#18181B]">
                            方法：
                          </span>
                          {target.basis.method}
                        </div>
                        <div>
                          <span className="font-medium text-[#18181B]">
                            边界：
                          </span>
                          {contextNote}
                        </div>
                      </div>
                    </div>

                    {/* Researcher Notes + Quick Append */}
                    <div className="space-y-2 rounded-xl border border-[#E7E3DA] bg-white p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-semibold text-[#18181B]">
                          核验批注 ({notes.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenTrace(
                              target.id,
                              activeTraceClaim ?? undefined
                            )
                          }
                          className="text-[11px] font-medium text-[#4F46E5] hover:underline"
                        >
                          编辑全部指标 ↗
                        </button>
                      </div>

                      {notes.length > 0 && (
                        <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-[#3F3F46]">
                          {notes.map((n, idx) => (
                            <li
                              key={idx}
                              className="rounded-md bg-[#FAF9F6] px-2.5 py-1.5"
                            >
                              {n}
                            </li>
                          ))}
                        </ul>
                      )}

                      {onAddNote && (
                        <div className="flex items-center gap-1.5 pt-1">
                          <input
                            type="text"
                            value={dockedNoteDraft}
                            onChange={(e) => setDockedNoteDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && dockedNoteDraft.trim()) {
                                onAddNote(target.id, dockedNoteDraft.trim());
                                setDockedNoteDraft('');
                              }
                            }}
                            placeholder="边对照边记一条核验批注..."
                            className="min-w-0 flex-1 rounded-lg border border-[#E7E3DA] px-2.5 py-1.5 text-[11.5px] focus:border-[#4F46E5] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={!dockedNoteDraft.trim()}
                            onClick={() => {
                              if (!dockedNoteDraft.trim()) return;
                              onAddNote(target.id, dockedNoteDraft.trim());
                              setDockedNoteDraft('');
                            }}
                            className="shrink-0 rounded-lg bg-[#18181B] px-2.5 py-1.5 text-[11px] font-medium text-[#FAF9F6] disabled:opacity-40"
                          >
                            存入
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </aside>
        )}
      </div>
    </div>
  );
}
