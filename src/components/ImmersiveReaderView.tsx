import { primaryPassage } from '../data/passageEvidence';
import { modelResponse, useModelService } from '../utils/backend';
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crop,
  Download,
  FileUp,
  Highlighter,
  Lightbulb,
  Loader2,
  Lock,
  MessageSquarePlus,
  Pin,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Sun,
  Upload,
  X
} from 'lucide-react';
import {
  CollectionExtraPaper,
  LiteratureCard,
  LiteratureGraphNode,
  ReferenceTraceItem
} from '../data/scholarData';
import {
  HIGHLIGHT_COLORS,
  HighlightColorId,
  ReaderCitation,
  ReaderHighlightItem,
  ReaderNoteCard,
  ReaderPage,
  ReaderPageBlock,
  ReaderPaperDocument,
  ReaderSegment,
  ReaderSliceItem,
  ReaderChatMessage
} from '../data/readerDocuments';
import {
  buildFallbackReaderDoc,
  PaperOverviewProfile,
  resolvePaperOverview
} from '../data/paperOverviews';
import { CitationBadgeText } from './CitationBadgeText';
import { PaperOverviewPanel } from './PaperOverviewPanel';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface UploadedPdfStoreItem {
  doc: ReaderPaperDocument;
  pdfData: Uint8Array;
}

export interface ReaderTargetJump {
  paperId: string;
  pageNumber?: number;
  anchorId?: string;
  quoteHint?: string;
  targetTab?: 'overview' | 'pdf';
  focusQaInput?: boolean;
  requestId: number;
}

interface ImmersiveReaderViewProps {
  activeTopicTitle: string;
  cards: LiteratureCard[];
  extraRefs: Record<string, ReferenceTraceItem>;
  extraPapers: CollectionExtraPaper[];
  litNodes: LiteratureGraphNode[];
  paperOverviews: Record<string, PaperOverviewProfile>;
  activePaperId: string;
  currentPageByPaper: Record<string, number>;
  uploadedPdfs: Record<string, UploadedPdfStoreItem>;
  messagesByPaper: Record<string, ReaderChatMessage[]>;
  highlightsByPaper: Record<string, ReaderHighlightItem[]>;
  notesByPaper: Record<string, ReaderNoteCard[]>;
  targetJump: ReaderTargetJump | null;
  onSelectPaper: (paperId: string) => void;
  onUpdatePage: (paperId: string, page: number) => void;
  onAddUploadedPdf: (item: UploadedPdfStoreItem) => void;
  onUpdatePaperOverview: (
    paperId: string,
    updated: PaperOverviewProfile,
    editSummary: string
  ) => void;
  onAddPaperToTopicGraph: (profile: PaperOverviewProfile) => void;
  onUpdateMessages: (
    paperId: string,
    updater: (prev: ReaderChatMessage[]) => ReaderChatMessage[]
  ) => void;
  onAddHighlight: (paperId: string, item: ReaderHighlightItem) => void;
  onAddNote: (paperId: string, note: ReaderNoteCard) => void;
  onMarkNoteSynced: (
    paperId: string,
    noteId: string,
    target: 'graph' | 'dictionary'
  ) => void;
  onSyncToGraph: (payload: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
    sourcePaperTitle: string;
    pageNumber: number;
  }) => void;
  onSyncToDictionary: (payload: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
    sourcePaperTitle: string;
    pageNumber: number;
  }) => void;
  onPushInsightsToTopic: (payload: {
    paperId: string;
    paperTitle: string;
    summary: string;
  }) => void;
}

interface PdfPageCanvasProps {
  pdfProxy: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  warmPaper: boolean;
  onCanvasMounted: (pageNumber: number, canvas: HTMLCanvasElement | null) => void;
}

function PdfPageCanvas({
  pdfProxy,
  pageNumber,
  warmPaper,
  onCanvasMounted
}: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const [dims, setDims] = useState<{ width: number; height: number }>({
    width: 720,
    height: 980
  });
  const [targetWidth, setTargetWidth] = useState(0);
  useEffect(() => {
    const page = canvasRef.current?.parentElement?.parentElement;
    if (!page) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.min(740, Math.floor(entry.contentRect.width) - 2);
      if (width > 0) setTargetWidth(width);
    });
    observer.observe(page);
    return () => observer.disconnect();
  }, []);
  const [rendering, setRendering] = useState<boolean>(true);

  useEffect(() => {
    if (!targetWidth) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const renderPage = async () => {
      setRendering(true);
      try {
        const page = await pdfProxy.getPage(pageNumber);
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = targetWidth / baseViewport.width;
        const viewport = page.getViewport({ scale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        setDims({
          width: Math.floor(viewport.width),
          height: Math.floor(viewport.height)
        });

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        renderTask = page.render({
          canvas,
          viewport
        });
        await renderTask.promise;
        if (cancelled) return;

        // Build selectable transparent text layer
        const textContent = await page.getTextContent();
        if (cancelled || !textLayerRef.current) return;
        const layerEl = textLayerRef.current;
        layerEl.innerHTML = '';

        for (const item of textContent.items) {
          if (!('str' in item) || !item.str.trim()) continue;
          const tx = pdfjsLib.Util.transform(
            viewport.transform,
            item.transform
          );
          const fontHeight = Math.hypot(tx[2], tx[3]) || 12;
          const span = document.createElement('span');
          span.textContent = item.str + (item.hasEOL ? ' ' : '');
          span.style.position = 'absolute';
          span.style.left = `${tx[4]}px`;
          span.style.top = `${tx[5] - fontHeight}px`;
          span.style.fontSize = `${fontHeight}px`;
          span.style.lineHeight = '1';
          span.style.color = 'transparent';
          span.style.whiteSpace = 'pre';
          span.style.userSelect = 'text';
          layerEl.appendChild(span);
        }

        onCanvasMounted(pageNumber, canvas);
      } catch {
        // Ignore cancelled render task
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel();
      onCanvasMounted(pageNumber, null);
    };
  }, [pdfProxy, pageNumber, onCanvasMounted, targetWidth]);

  return (
    <div
      className={`relative mx-auto overflow-hidden rounded-lg border border-[#E2E8F0] shadow-xs ${
        warmPaper ? 'bg-[#FAF6EE]' : 'bg-white'
      }`}
      style={{ width: dims.width + 2, maxWidth: '100%', minHeight: dims.height }}
    >
      <canvas
        ref={canvasRef}
        className={`block ${warmPaper ? 'mix-blend-multiply opacity-95' : ''}`}
      />
      <div
        ref={textLayerRef}
        className="pointer-events-auto absolute inset-0 overflow-hidden selection:bg-[#4F46E5]/20"
      />
      {rendering && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/75 text-xs text-[#64748B]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#4F46E5]" />
          正在渲染第 {pageNumber} 页…
        </div>
      )}
    </div>
  );
}

function renderProseWithHighlights(
  text: string,
  highlights: ReaderHighlightItem[],
  pageNumber: number
) {
  const pageHighlights = highlights.filter(
    (h) => h.pageNumber === pageNumber && h.quote.trim().length >= 4
  );
  if (pageHighlights.length === 0) return text;

  const escaped = pageHighlights
    .map((h) => h.quote.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .filter(Boolean);
  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const matched = pageHighlights.find((h) => h.quote.trim() === part);
    if (matched) {
      const meta = HIGHLIGHT_COLORS[matched.color];
      return (
        <mark
          key={idx}
          title={matched.note || `${meta.meaning}标注`}
          className={`rounded-[3px] px-0.5 py-[1px] ${meta.bgClass} ${meta.textClass}`}
        >
          {part}
        </mark>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function createBuiltInRegionSnapshot(
  paperTitle: string,
  pageNumber: number,
  regionLabel: string,
  regionText: string,
  tableBlock?: ReaderPageBlock
): string {
  const canvas = document.createElement('canvas');
  const width = 720;
  const height = tableBlock?.tableData ? 390 : 250;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(2, 2, width - 4, 42);
  ctx.fillStyle = '#4F46E5';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(`p.${pageNumber} · ${regionLabel}`, 18, 28);

  ctx.fillStyle = '#64748B';
  ctx.font = '11px sans-serif';
  ctx.fillText(paperTitle.slice(0, 48), width - 290, 28);

  if (tableBlock?.tableData) {
    const td = tableBlock.tableData;
    ctx.fillStyle = '#111827';
    ctx.font = '600 13px sans-serif';
    ctx.fillText(`${td.tableNumber}  ${td.caption}`.slice(0, 62), 18, 68);

    const colWidths = [245, 145, 145, 145];
    let y = 92;
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(18, y - 16, width - 36, 24);
    ctx.fillStyle = '#334155';
    ctx.font = '600 11px sans-serif';
    let x = 24;
    td.headers.forEach((h, i) => {
      ctx.fillText(h.slice(0, 18), x, y);
      x += colWidths[i] || 140;
    });

    y += 24;
    ctx.font = '11px sans-serif';
    td.rows.slice(0, 7).forEach((row, rIdx) => {
      if (rIdx % 2 === 1) {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(18, y - 14, width - 36, 22);
      }
      ctx.fillStyle = '#1E293B';
      let rx = 24;
      row.forEach((cell, cIdx) => {
        ctx.fillText(cell.slice(0, 20), rx, y);
        rx += colWidths[cIdx] || 140;
      });
      y += 26;
    });

    ctx.fillStyle = '#64748B';
    ctx.font = '10px sans-serif';
    ctx.fillText(td.footnote.slice(0, 78), 18, height - 18);
  } else {
    ctx.fillStyle = '#1E293B';
    ctx.font = '13px sans-serif';
    const clean = regionText.replace(/\s+/g, ' ').trim();
    const lines: string[] = [];
    for (let i = 0; i < clean.length; i += 44) {
      lines.push(clean.slice(i, i + 44));
      if (lines.length >= 7) break;
    }
    lines.forEach((line, i) => {
      ctx.fillText(line, 20, 78 + i * 23);
    });
  }

  return canvas.toDataURL('image/png');
}

export function ImmersiveReaderView({
  activeTopicTitle,
  cards,
  extraRefs,
  extraPapers,
  litNodes,
  paperOverviews,
  activePaperId,
  currentPageByPaper,
  uploadedPdfs,
  messagesByPaper,
  highlightsByPaper,
  notesByPaper,
  targetJump,
  onSelectPaper,
  onUpdatePage,
  onAddUploadedPdf,
  onUpdatePaperOverview,
  onAddPaperToTopicGraph,
  onUpdateMessages,
  onAddHighlight,
  onAddNote,
  onMarkNoteSynced,
  onSyncToGraph,
  onSyncToDictionary,
  onPushInsightsToTopic
}: ImmersiveReaderViewProps) {
  const [showCompanion, setShowCompanion] = useState(false);
  const [leftModeTab, setLeftModeTab] = useState<'overview' | 'pdf'>('overview');
  const [paperMenuOpen, setPaperMenuOpen] = useState<boolean>(false);
  const [rightTab, setRightTab] = useState<'qa' | 'notes'>('qa');
  const [scopeMode, setScopeMode] = useState<
    'strict_paper' | 'compare_collection'
  >('strict_paper');
  const [activeBrush, setActiveBrush] = useState<HighlightColorId>('amber');
  const [snipMode, setSnipMode] = useState<boolean>(false);
  const [warmPaper, setWarmPaper] = useState<boolean>(false);

  const [qaInput, setQaInput] = useState<string>('');
  const [attachedExcerpt, setAttachedExcerpt] = useState<{
    quote: string;
    pageNumber: number;
  } | null>(null);
  const [isAskingAi, setIsAskingAi] = useState<boolean>(false);
  const [lastFailedAsk, setLastFailedAsk] = useState<{
    question: string;
    excerpt?: string;
    pageNumber?: number;
  } | null>(null);

  const [expandedSources, setExpandedSources] = useState<
    Record<string, boolean>
  >({});
  const [quickThoughtInput, setQuickThoughtInput] = useState<string>('');
  const [noteFilter, setNoteFilter] = useState<
    'all' | 'highlight' | 'slice_analysis' | 'saved_ai'
  >('all');
  const [syncMenuOpenId, setSyncMenuOpenId] = useState<string | null>(null);

  const [pulsingAnchorId, setPulsingAnchorId] = useState<string | null>(null);
  const [pulsingPage, setPulsingPage] = useState<number | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  // Floating text selection toolbar state
  const [selectionBar, setSelectionBar] = useState<{
    text: string;
    pageNumber: number;
    anchorId?: string;
    x: number;
    y: number;
  } | null>(null);

  // Multimodal region drag state
  const [dragBox, setDragBox] = useState<{
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);

  // PDF.js loaded document proxy for uploaded PDFs
  const [pdfProxy, setPdfProxy] =
    useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [isImportingPdf, setIsImportingPdf] = useState<boolean>(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const paperMenuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const qaEndRef = useRef<HTMLDivElement | null>(null);
  const qaInputRef = useRef<HTMLTextAreaElement | null>(null);
  const pdfCanvasMapRef = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const sliceCounterRef = useRef<number>(1);
  const handledJumpIdRef = useRef<number>(0);
  const pendingJumpRef = useRef<{
    pageNumber: number;
    anchorId?: string;
    quoteHint?: string;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const allAvailablePapers = useMemo(() => {

    const uploadedList = Object.values(uploadedPdfs).map((u) => u.doc);
    const seenIds = new Set<string>([
      ...uploadedList.map((d) => d.paperId)
    ]);
    const candidateIds = new Set([
      ...extraPapers.map(paper => paper.traceTargetId ?? paper.id),
      ...cards.map(card => card.id),
      ...Object.keys(extraRefs)
    ]);
    const extraFallbackDocs = [...candidateIds].filter(id => !seenIds.has(id)).map(id => {
      const ov = paperOverviews[id] ?? resolvePaperOverview(id, cards, extraRefs, extraPapers);
      return buildFallbackReaderDoc(id, ov);
    });
    return [...uploadedList, ...extraFallbackDocs];
  }, [uploadedPdfs, extraPapers, paperOverviews, cards, extraRefs]);

  const currentDoc: ReaderPaperDocument = useMemo(() => {
    if (uploadedPdfs[activePaperId]) {
      return uploadedPdfs[activePaperId].doc;
    }
    const matched = allAvailablePapers.find((d) => d.paperId === activePaperId);
    if (matched) return matched;
    const overview = paperOverviews[activePaperId] ??
      resolvePaperOverview(activePaperId, cards, extraRefs, extraPapers);
    return buildFallbackReaderDoc(activePaperId, overview);
  }, [activePaperId, uploadedPdfs, allAvailablePapers, paperOverviews, cards, extraRefs, extraPapers]);

  const summaryOnly = !currentDoc.isUploadedPdf;
  const passage = summaryOnly ? primaryPassage(currentDoc.paperId) : undefined;
  const online = useModelService();
  const canAsk = online && !summaryOnly;
  const sourceLabel = passage ? passage.locator : '卡片';
  const readerHint = !online ? '演示模式 · AI 伴读和图表解析未连接' : '此条目未关联 PDF，暂不支持 AI 伴读';
  useEffect(() => {
    setAttachedExcerpt(null);
    setSelectionBar(null);
    setSnipMode(false);
    setDragBox(null);
    setLastFailedAsk(null);
    setQaInput('');
    setQuickThoughtInput('');
    pendingJumpRef.current = null;
  }, [currentDoc.paperId]);
  const currentOverview: PaperOverviewProfile = useMemo(() => {
    if (paperOverviews[currentDoc.paperId]) {
      return paperOverviews[currentDoc.paperId];
    }
    return resolvePaperOverview(
      currentDoc.paperId,
      cards,
      extraRefs,
      extraPapers,
      uploadedPdfs[currentDoc.paperId]?.doc
    );
  }, [
    paperOverviews,
    currentDoc.paperId,
    cards,
    extraRefs,
    extraPapers,
    uploadedPdfs
  ]);

  const isInTopicGraph = useMemo(() => {
    return litNodes.some(
      (n) =>
        n.traceTargetId === currentDoc.paperId ||
        n.authorsYear === currentDoc.authorsYear ||
        currentDoc.title.includes(n.titleShort)
    );
  }, [litNodes, currentDoc.paperId, currentDoc.authorsYear, currentDoc.title]);

  const currentPage = summaryOnly ? 0 : Math.min(currentDoc.totalPages, Math.max(1,
    currentPageByPaper[currentDoc.paperId] ?? currentDoc.defaultStartPage));

  const messages = messagesByPaper[currentDoc.paperId] || [];
  const highlights = highlightsByPaper[currentDoc.paperId] || [];
  const notes = useMemo(() => {
    const list = [...(notesByPaper[currentDoc.paperId] || [])];
    list.sort((a, b) => a.pageNumber - b.pageNumber);
    if (noteFilter === 'all') return list;
    return list.filter((n) => n.kind === noteFilter);
  }, [notesByPaper, currentDoc.paperId, noteFilter]);

  // Load pdfjs document when viewing an uploaded PDF
  useEffect(() => {
    let cancelled = false;
    const uploaded = uploadedPdfs[currentDoc.paperId];
    if (!uploaded) {
      setPdfProxy(null);
      return;
    }

    const loadDoc = async () => {
      try {
        const copy = uploaded.pdfData.slice();
        const loadingTask = pdfjsLib.getDocument({ data: copy });
        const docProxy = await loadingTask.promise;
        if (!cancelled) setPdfProxy(docProxy);
      } catch {
        if (!cancelled) setPdfProxy(null);
      }
    };

    loadDoc();
    return () => {
      cancelled = true;
    };
  }, [currentDoc.paperId, uploadedPdfs]);

  // Close paper menu on outside click
  useEffect(() => {
    if (!paperMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        paperMenuRef.current &&
        !paperMenuRef.current.contains(e.target as Node)
      ) {
        setPaperMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [paperMenuOpen]);

  const handleCanvasMounted = useCallback(
    (pageNum: number, canvas: HTMLCanvasElement | null) => {
      if (canvas) {
        pdfCanvasMapRef.current.set(pageNum, canvas);
      } else {
        pdfCanvasMapRef.current.delete(pageNum);
      }
    },
    []
  );

  // Smooth scroll & 2-second pulse highlight helper
  const jumpToPageAndAnchor = useCallback(
    (pageNumber: number, anchorId?: string, quoteHint?: string) => {
      onUpdatePage(currentDoc.paperId, pageNumber);

      requestAnimationFrame(() => {
        const container = scrollContainerRef.current;
        if (!container) return;

        let targetEl: HTMLElement | null = null;
        if (anchorId) {
          targetEl = container.querySelector<HTMLElement>(
            `[data-anchor-id="${anchorId}"]`
          );
        }
        if (!targetEl && quoteHint) {
          const snippet = quoteHint.slice(0, 14).trim();
          const blocks = Array.from(
            container.querySelectorAll<HTMLElement>('[data-anchor-id]')
          );
          targetEl =
            blocks.find((el) => (el.textContent || '').includes(snippet)) ||
            null;
        }
        if (!targetEl) {
          targetEl = container.querySelector<HTMLElement>(
            `[data-page="${pageNumber}"]`
          );
        }

        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const resolvedAnchor = targetEl.getAttribute('data-anchor-id');
          if (resolvedAnchor) {
            setPulsingAnchorId(resolvedAnchor);
            setTimeout(() => {
              setPulsingAnchorId((curr) =>
                curr === resolvedAnchor ? null : curr
              );
            }, 2100);
          } else {
            setPulsingPage(pageNumber);
            setTimeout(() => {
              setPulsingPage((curr) => (curr === pageNumber ? null : curr));
            }, 2100);
          }
        }
      });
    },
    [currentDoc.paperId, onUpdatePage]
  );

  // Cross-tab citation jump: switches from Overview to PDF tab automatically before scrolling
  const navigateToCitationOrPage = useCallback(
    (pageNumber: number, anchorId?: string, quoteHint?: string) => {
      setShowCompanion(false);
      if (leftModeTab !== 'pdf') {
        pendingJumpRef.current = { pageNumber, anchorId, quoteHint };
        setLeftModeTab('pdf');
        return;
      }
      jumpToPageAndAnchor(pageNumber, anchorId, quoteHint);
    },
    [leftModeTab, jumpToPageAndAnchor]
  );

  // Flush pending citation jump once PDF canvas mounts
  useEffect(() => {
    if (leftModeTab !== 'pdf') return;
    if (pendingJumpRef.current) {
      const pending = pendingJumpRef.current;
      pendingJumpRef.current = null;
      const timer = setTimeout(() => {
        jumpToPageAndAnchor(
          pending.pageNumber,
          pending.anchorId,
          pending.quoteHint
        );
      }, 90);
      return () => clearTimeout(timer);
    }
  }, [leftModeTab, jumpToPageAndAnchor]);

  // Restore last reading progress or execute deep-link jump
  useEffect(() => {
    if (
      targetJump &&
      targetJump.requestId !== handledJumpIdRef.current &&
      targetJump.paperId === currentDoc.paperId
    ) {
      handledJumpIdRef.current = targetJump.requestId;
      const desiredTab = targetJump.targetTab ?? 'pdf';
      setLeftModeTab(desiredTab);
      setShowCompanion(!!targetJump.focusQaInput);

      if (targetJump.focusQaInput) {
        setRightTab('qa');
        setTimeout(() => {
          qaInputRef.current?.focus();
        }, 100);
      }

      if (desiredTab === 'pdf' && !summaryOnly) {
        const targetPg = Math.max(1, Math.min(currentDoc.totalPages, targetJump.pageNumber ?? currentDoc.defaultStartPage));
        pendingJumpRef.current = {
          pageNumber: targetPg,
          anchorId: targetJump.anchorId,
          quoteHint: targetJump.quoteHint
        };
        setTimeout(() => {
          if (pendingJumpRef.current) {
            const p = pendingJumpRef.current;
            pendingJumpRef.current = null;
            jumpToPageAndAnchor(p.pageNumber, p.anchorId, p.quoteHint);
          }
        }, 90);
      }
      return;
    }

    if (leftModeTab === 'pdf') {
      const timer = setTimeout(() => {
        const container = scrollContainerRef.current;
        if (!container) return;
        const pageEl = container.querySelector<HTMLElement>(
          `[data-page="${currentPage}"]`
        );
        pageEl?.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 60);
      return () => clearTimeout(timer);
    }
    // Only trigger on paper switch or new jump request
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDoc.paperId, targetJump?.requestId]);

  // Track visible page while scrolling
  const handleCanvasScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const containerTop = container.getBoundingClientRect().top;
    const pageEls = Array.from(
      container.querySelectorAll<HTMLElement>('[data-page]')
    );
    let bestPage = currentPage;
    let minDiff = Infinity;
    for (const el of pageEls) {
      const rect = el.getBoundingClientRect();
      const diff = Math.abs(rect.top - containerTop - 40);
      if (diff < minDiff) {
        minDiff = diff;
        const p = Number(el.getAttribute('data-page'));
        if (!Number.isNaN(p)) bestPage = p;
      }
    }
    if (bestPage !== currentPage) {
      onUpdatePage(currentDoc.paperId, bestPage);
    }
  };

  // Import local real PDF via pdfjs-dist
  const handleImportLocalPdf = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsImportingPdf(true);
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
      const proxy = await loadingTask.promise;
      const numPages = proxy.numPages;

      const pages: ReaderPage[] = [];
      for (let i = 1; i <= numPages; i++) {
        const page = await proxy.getPage(i);
        const textContent = await page.getTextContent();
        const combinedText = textContent.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();

        pages.push({
          pageNumber: i,
          sectionTitle: `第 ${i} 页正文`,
          runningHeader: file.name.replace(/\.pdf$/i, ''),
          blocks: [
            {
              anchorId: `pdf-p${i}-body`,
              kind: 'prose',
              column: 1,
              text:
                combinedText ||
                `（第 ${i} 页为图像/扫描内容）`
            }
          ]
        });
      }

      const paperId = `pdf-${Date.now()}`;
      const cleanTitle = file.name.replace(/\.pdf$/i, '');
      const doc: ReaderPaperDocument = {
        paperId,
        title: cleanTitle,
        authorsYear: '本地导入 PDF',
        journal: '本地研究文献',
        year: String(new Date().getFullYear()),
        pageRangeLabel: `共 ${numPages} 页`,
        totalPages: numPages,
        defaultStartPage: 1,
        isUploadedPdf: true,
        pages
      };

      onAddUploadedPdf({ doc, pdfData: bytes });
      setShowCompanion(false);
      onSelectPaper(paperId);
      setPaperMenuOpen(false);
      showToast(`已导入《${cleanTitle}》（共 ${numPages} 页），可划词和标注`);
    } catch {
      showToast('PDF 解析失败，请确认文件未加密且格式完整。');
    } finally {
      setIsImportingPdf(false);
    }
  };

  // Text selection detection inside left reading canvas
  const handleCanvasMouseUp = () => {
    if (snipMode) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      setSelectionBar(null);
      return;
    }
    const text = sel.toString().replace(/\s+/g, ' ').trim();
    if (text.length < 4) {
      setSelectionBar(null);
      return;
    }

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const container = scrollContainerRef.current;
    if (!container || !container.contains(range.commonAncestorContainer)) {
      setSelectionBar(null);
      return;
    }

    let node: Node | null = range.commonAncestorContainer;
    let foundPage = currentPage;
    let foundAnchor: string | undefined;
    while (node && node !== container) {
      if (node instanceof HTMLElement) {
        if (!foundAnchor && node.hasAttribute('data-anchor-id')) {
          foundAnchor = node.getAttribute('data-anchor-id') || undefined;
        }
        if (node.hasAttribute('data-page')) {
          const p = Number(node.getAttribute('data-page'));
          if (!Number.isNaN(p)) {
            foundPage = p;
            break;
          }
        }
      }
      node = node.parentNode;
    }

    setSelectionBar({
      text,
      pageNumber: foundPage,
      anchorId: foundAnchor,
      x: Math.min(
        Math.max(rect.left + rect.width / 2, 190),
        window.innerWidth * 0.58
      ),
      y: Math.max(rect.top - 48, 68)
    });
  };

  const applyHighlightFromSelection = (
    color: HighlightColorId,
    alsoCreateNote = true
  ) => {
    if (!selectionBar) return;
    const meta = HIGHLIGHT_COLORS[color];
    const hl: ReaderHighlightItem = {
      id: `hl-${Date.now()}`,
      paperId: currentDoc.paperId,
      pageNumber: selectionBar.pageNumber,
      anchorId: selectionBar.anchorId,
      color,
      quote: selectionBar.text,
      note: `${meta.meaning}划词标注`,
      createdAt: '刚刚'
    };
    onAddHighlight(currentDoc.paperId, hl);

    if (alsoCreateNote) {
      onAddNote(currentDoc.paperId, {
        id: `note-${Date.now() + 1}`,
        paperId: currentDoc.paperId,
        pageNumber: selectionBar.pageNumber,
        anchorId: selectionBar.anchorId,
        kind: 'highlight',
        color,
        title: `${meta.meaning} · p.${selectionBar.pageNumber} 摘录`,
        quoteExcerpt: `“${selectionBar.text}”`,
        createdAt: '刚刚'
      });
    }

    window.getSelection()?.removeAllRanges();
    setSelectionBar(null);
    showToast(`已用${meta.label}（${meta.meaning}）高亮并存档至 p.${selectionBar.pageNumber}`);
  };

  const handleSelectionSaveIdea = () => {
    if (!selectionBar) return;
    onAddHighlight(currentDoc.paperId, {
      id: `hl-${Date.now()}`,
      paperId: currentDoc.paperId,
      pageNumber: selectionBar.pageNumber,
      anchorId: selectionBar.anchorId,
      color: activeBrush,
      quote: selectionBar.text,
      createdAt: '刚刚'
    });
    onAddNote(currentDoc.paperId, {
      id: `note-${Date.now() + 1}`,
      paperId: currentDoc.paperId,
      pageNumber: selectionBar.pageNumber,
      anchorId: selectionBar.anchorId,
      kind: 'highlight',
      color: activeBrush,
      title: `灵感摘录卡片 · p.${selectionBar.pageNumber}`,
      quoteExcerpt: `“${selectionBar.text}”`,
      bodyText: '可点击下方「同步至研究课题」将其纳入观点图谱或概念词典。',
      createdAt: '刚刚'
    });
    setShowCompanion(true);
    setRightTab('notes');
    window.getSelection()?.removeAllRanges();
    setSelectionBar(null);
    showToast(`已生成 p.${selectionBar.pageNumber} 灵感卡片`);
  };

  const handleSelectionExtractConcept = () => {
    if (!selectionBar) return;
    const rawTerm =
      selectionBar.text.length <= 16
        ? selectionBar.text
        : selectionBar.text.slice(0, 12).replace(/[，。、“”"']/g, '');

    onAddHighlight(currentDoc.paperId, {
      id: `hl-${Date.now()}`,
      paperId: currentDoc.paperId,
      pageNumber: selectionBar.pageNumber,
      anchorId: selectionBar.anchorId,
      color: 'amber',
      quote: selectionBar.text,
      createdAt: '刚刚'
    });
    const conceptNote: ReaderNoteCard = {
      id: `note-concept-${Date.now()}`,
      paperId: currentDoc.paperId,
      pageNumber: selectionBar.pageNumber,
      anchorId: selectionBar.anchorId,
      kind: 'highlight',
      color: 'amber',
      title: `概念锚点提炼：${rawTerm}`,
      quoteExcerpt: `“${selectionBar.text}”`,
      bodyText: `提炼自《${currentDoc.title}》第 ${selectionBar.pageNumber} 页，已沉淀为概念操作化候选项。`,
      suggestedConcept: {
        term: rawTerm,
        englishName: 'Extracted Concept Anchor',
        definition: selectionBar.text,
        operationalizationSummary: `原文出处：${currentDoc.authorsYear} p.${selectionBar.pageNumber}`
      },
      createdAt: '刚刚',
      syncedTo: 'dictionary'
    };
    onAddNote(currentDoc.paperId, conceptNote);
    onSyncToDictionary({
      term: rawTerm,
      englishName: 'Extracted Concept Anchor',
      definition: selectionBar.text,
      operationalizationSummary: `出处：${currentDoc.authorsYear}（第 ${selectionBar.pageNumber} 页）`,
      sourcePaperTitle: currentDoc.title,
      pageNumber: selectionBar.pageNumber
    });

    setShowCompanion(true);
    setRightTab('notes');
    window.getSelection()?.removeAllRanges();
    setSelectionBar(null);
    showToast(`已提炼概念「${rawTerm}」并同步至概念操作化词典`);
  };

  // Call /api/reader/ask
  const submitReaderQuestion = async (
    questionText: string,
    excerptOverride?: { quote: string; pageNumber: number } | null
  ) => {
    const trimmed = questionText.trim();
    if (!canAsk || !trimmed || isAskingAi) return;

    const activeExcerpt = excerptOverride ?? attachedExcerpt;
    const nowTime = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const userMsg: ReaderChatMessage = {
      id: `rm-u-${Date.now()}`,
      role: 'user',
      timestamp: nowTime,
      scopeMode,
      contentText: activeExcerpt
        ? `【针对 p.${activeExcerpt.pageNumber} 划词片段】“${activeExcerpt.quote.slice(0, 80)}${
            activeExcerpt.quote.length > 80 ? '…' : ''
          }”\n\n${trimmed}`
        : trimmed
    };

    onUpdateMessages(currentDoc.paperId, (prev) => [...prev, userMsg]);
    setQaInput('');
    setAttachedExcerpt(null);
    setLastFailedAsk(null);
    setIsAskingAi(true);
    setShowCompanion(true);
    setRightTab('qa');

    setTimeout(() => {
      qaEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);

    try {
      const collectionPapers =
        scopeMode === 'compare_collection'
          ? cards
              .filter((c) => c.id !== currentDoc.paperId)
              .map((c) => ({
                paperId: c.id,
                paperTitle: c.title,
                authorsYear: c.authorsYearShort,
                summary: `${c.oneLineAnswer}（场域：${c.basis.field}；方法：${c.basis.method}）`,
                keyQuotes: [c.sourceExcerpt.quote]
              }))
          : [];

      const res = await fetch('/api/reader/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paperId: currentDoc.paperId,
          paperTitle: currentDoc.title,
          scopeMode,
          question: trimmed,
          selectedExcerpt: activeExcerpt?.quote,
          currentPage: activeExcerpt?.pageNumber ?? currentPage,
          pages: currentDoc.pages.map((pg) => ({
            pageNumber: pg.pageNumber,
            sectionTitle: pg.sectionTitle,
            blocks: pg.blocks.map((b) => ({
              anchorId: b.anchorId,
              kind: b.kind,
              heading: b.heading,
              text: b.text
            }))
          })),
          collectionPapers
        })
      });

      const data = await modelResponse(res) as Awaited<ReturnType<Response['json']>>;
      if (!res.ok) {
        throw new Error(data.error || '伴读问答请求失败');
      }

      const aiMsg: ReaderChatMessage = {
        id: `rm-a-${Date.now()}`,
        role: 'assistant',
        timestamp: nowTime,
        scopeMode,
        segments: data.segments || [],
        citations: data.citations || []
      };
      onUpdateMessages(currentDoc.paperId, (prev) => [...prev, aiMsg]);
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : '伴读问答连接失败，请重试。';
      setLastFailedAsk({
        question: trimmed,
        excerpt: activeExcerpt?.quote,
        pageNumber: activeExcerpt?.pageNumber
      });
      onUpdateMessages(currentDoc.paperId, (prev) => [
        ...prev,
        {
          id: `rm-err-${Date.now()}`,
          role: 'assistant',
          timestamp: nowTime,
          scopeMode,
          errorText: errMsg
        }
      ]);
    } finally {
      setIsAskingAi(false);
      setTimeout(() => {
        qaEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  const handleSelectionAskAi = () => {
    if (!selectionBar) return;
    const excerpt = {
      quote: selectionBar.text,
      pageNumber: selectionBar.pageNumber
    };
    window.getSelection()?.removeAllRanges();
    setSelectionBar(null);
    submitReaderQuestion(
      '请严格结合本段原文上下文，拆解其核心机制、涉及的操作化指标或制度边界限制。',
      excerpt
    );
  };

  // Multimodal region snipping mouse handlers
  const handleSnipMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!snipMode) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left + container.scrollLeft;
    const y = e.clientY - rect.top + container.scrollTop;
    setDragBox({ startX: x, startY: y, currX: x, currY: y });
  };

  const handleSnipMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canAsk || !snipMode || !dragBox) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left + container.scrollLeft;
    const y = e.clientY - rect.top + container.scrollTop;
    setDragBox((prev) => (prev ? { ...prev, currX: x, currY: y } : null));
  };

  const handleSnipMouseUp = async () => {
    if (!canAsk || !snipMode || !dragBox) return;
    const container = scrollContainerRef.current;
    const box = dragBox;
    setDragBox(null);

    if (!container) return;
    const left = Math.min(box.startX, box.currX);
    const top = Math.min(box.startY, box.currY);
    const width = Math.abs(box.currX - box.startX);
    const height = Math.abs(box.currY - box.startY);

    if (width < 24 || height < 24) {
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const selClientRect = {
      left: containerRect.left + left - container.scrollLeft,
      top: containerRect.top + top - container.scrollTop,
      right: containerRect.left + left + width - container.scrollLeft,
      bottom: containerRect.top + top + height - container.scrollTop
    };

    const pageEls = Array.from(
      container.querySelectorAll<HTMLElement>('[data-page]')
    );
    const hitPageEl =
      pageEls.find((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.right >= selClientRect.left &&
          r.left <= selClientRect.right &&
          r.bottom >= selClientRect.top &&
          r.top <= selClientRect.bottom
        );
      }) || pageEls[0];

    const hitPageNum = Number(hitPageEl?.getAttribute('data-page')) || currentPage;
    const pageMeta =
      currentDoc.pages.find((p) => p.pageNumber === hitPageNum) ||
      currentDoc.pages[0];

    // Find intersecting blocks inside built-in pages
    const blockEls = Array.from(
      container.querySelectorAll<HTMLElement>('[data-anchor-id]')
    );
    const intersectingBlocks = blockEls.filter((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.right >= selClientRect.left &&
        r.left <= selClientRect.right &&
        r.bottom >= selClientRect.top &&
        r.top <= selClientRect.bottom
      );
    });

    let regionAnchorId =
      intersectingBlocks[0]?.getAttribute('data-anchor-id') ||
      pageMeta?.blocks[0]?.anchorId ||
      `p${hitPageNum}-block-1`;
    let regionText = intersectingBlocks
      .map((el) => el.innerText || el.textContent || '')
      .join('\n')
      .trim();

    let tableBlock: ReaderPageBlock | undefined;
    for (const el of intersectingBlocks) {
      const aid = el.getAttribute('data-anchor-id');
      const matchedBlock = pageMeta?.blocks.find((b) => b.anchorId === aid);
      if (matchedBlock?.tableData) {
        tableBlock = matchedBlock;
        regionAnchorId = matchedBlock.anchorId;
        regionText = matchedBlock.text;
        break;
      }
    }

    if (!regionText && pageMeta) {
      const fallbackTable = pageMeta.blocks.find((b) => b.kind === 'table');
      if (fallbackTable) {
        tableBlock = fallbackTable;
        regionAnchorId = fallbackTable.anchorId;
        regionText = fallbackTable.text;
      } else {
        regionText = pageMeta.blocks.map((b) => b.text).join('\n');
      }
    }

    const regionLabel = tableBlock?.tableData
      ? `${tableBlock.tableData.tableNumber} 统计回归表`
      : `${pageMeta?.sectionTitle || `第 ${hitPageNum} 页`}局部框选`;

    // Produce real cropped image dataUrl
    let imageDataUrl = '';
    const pdfCanvas = pdfCanvasMapRef.current.get(hitPageNum);
    if (pdfCanvas) {
      const cRect = pdfCanvas.getBoundingClientRect();
      const scaleX = pdfCanvas.width / cRect.width;
      const scaleY = pdfCanvas.height / cRect.height;
      const sx = Math.max(0, (selClientRect.left - cRect.left) * scaleX);
      const sy = Math.max(0, (selClientRect.top - cRect.top) * scaleY);
      const sw = Math.min(pdfCanvas.width - sx, width * scaleX);
      const sh = Math.min(pdfCanvas.height - sy, height * scaleY);
      if (sw > 10 && sh > 10) {
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = Math.floor(sw);
        cropCanvas.height = Math.floor(sh);
        const cctx = cropCanvas.getContext('2d');
        cctx?.drawImage(pdfCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
        imageDataUrl = cropCanvas.toDataURL('image/png');
      }
    }
    if (!imageDataUrl) {
      imageDataUrl = createBuiltInRegionSnapshot(
        currentDoc.title,
        hitPageNum,
        regionLabel,
        regionText,
        tableBlock
      );
    }

    const sliceNum = sliceCounterRef.current++;
    const sliceItem: ReaderSliceItem = {
      id: `slice-${Date.now()}`,
      sliceNumber: sliceNum,
      paperId: currentDoc.paperId,
      pageNumber: hitPageNum,
      sectionTitle: pageMeta?.sectionTitle || `第 ${hitPageNum} 页`,
      regionLabel,
      anchorId: regionAnchorId,
      imageDataUrl,
      extractedText: regionText,
      createdAt: '刚刚'
    };

    const nowTime = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const userSliceMsg: ReaderChatMessage = {
      id: `rm-slice-u-${Date.now()}`,
      role: 'user',
      timestamp: nowTime,
      scopeMode,
      sliceCard: sliceItem,
      contentText: `请解析该框选区域的核心指标、统计显著性或理论机制含义。`
    };

    onUpdateMessages(currentDoc.paperId, (prev) => [...prev, userSliceMsg]);
    setSnipMode(false);
    setShowCompanion(true);
    setRightTab('qa');
    setIsAskingAi(true);

    setTimeout(() => {
      qaEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);

    try {
      const res = await fetch('/api/reader/analyze-region', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paperId: currentDoc.paperId,
          paperTitle: currentDoc.title,
          pageNumber: hitPageNum,
          sectionTitle: pageMeta?.sectionTitle,
          regionLabel,
          regionText,
          anchorId: regionAnchorId,
          imageBase64: imageDataUrl,
          paperContext: `${currentDoc.authorsYear}《${currentDoc.title}》`
        })
      });
      const data = await modelResponse(res) as Awaited<ReturnType<Response['json']>>;
      if (!res.ok) {
        throw new Error(data.error || '多模态框选解析失败');
      }

      const aiReply: ReaderChatMessage = {
        id: `rm-slice-a-${Date.now()}`,
        role: 'assistant',
        timestamp: nowTime,
        scopeMode,
        sliceCard: sliceItem,
        segments: data.segments || [],
        citations: data.citations || [],
        suggestedConcept: data.suggestedConcept
      };

      onUpdateMessages(currentDoc.paperId, (prev) => [...prev, aiReply]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : '多模态解析出错，请重试。';
      onUpdateMessages(currentDoc.paperId, (prev) => [
        ...prev,
        {
          id: `rm-slice-err-${Date.now()}`,
          role: 'assistant',
          timestamp: nowTime,
          scopeMode,
          errorText: msg
        }
      ]);
    } finally {
      setIsAskingAi(false);
      setTimeout(() => {
        qaEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  // Save AI message to Tab 2 Notes (retaining clickable citation badges!)
  const handleSaveAiMessageToNotes = (msg: ReaderChatMessage) => {
    if (msg.savedToNotes) return;
    const primaryCitation = msg.citations?.[0];
    const targetPage = primaryCitation?.pageNumber ?? currentPage;

    onAddNote(currentDoc.paperId, {
      id: `note-ai-${Date.now()}`,
      paperId: currentDoc.paperId,
      pageNumber: targetPage,
      anchorId: primaryCitation?.anchorId,
      kind: msg.sliceCard ? 'slice_analysis' : 'saved_ai',
      title: msg.sliceCard
        ? `图表切片 #${msg.sliceCard.sliceNumber} 解析 · p.${targetPage}`
        : `AI 可追溯析出 · p.${targetPage}`,
      segments: msg.segments,
      citations: msg.citations,
      sliceImageUrl: msg.sliceCard?.imageDataUrl,
      suggestedConcept: msg.suggestedConcept,
      createdAt: '刚刚'
    });

    onUpdateMessages(currentDoc.paperId, (prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, savedToNotes: true } : m))
    );
    showToast(`已保存至「原文批注与灵感流」（保留 p.${targetPage} 可追溯角标）`);
  };

  const handleAddQuickThought = () => {
    const trimmed = quickThoughtInput.trim();
    if (!trimmed) return;
    onAddNote(currentDoc.paperId, {
      id: `note-quick-${Date.now()}`,
      paperId: currentDoc.paperId,
      pageNumber: currentPage,
      kind: 'quick_thought',
      title: summaryOnly ? '卡片笔记' : `p.${currentPage} 研究随笔`,
      bodyText: trimmed,
      createdAt: '刚刚'
    });
    setQuickThoughtInput('');
    showToast('已记录研究随笔');
  };

  const handleExportReaderNotes = () => {
    const allNotes = [...(notesByPaper[currentDoc.paperId] || [])].sort(
      (a, b) => a.pageNumber - b.pageNumber
    );
    const lines = [
      `# 《${currentDoc.title}》精读批注与多模态溯源笔记`,
      `> 作者与出处：${currentDoc.authorsYear} · ${currentDoc.journal} (${currentDoc.pageRangeLabel})`,
      `> 关联研究课题：${activeTopicTitle}`,
      '',
      ...allNotes.map((n) => {
        const body = n.segments
          ? n.segments.map((s) => s.text).join('')
          : n.bodyText || '';
        return [
          `## [${n.pageNumber ? 'p.'+n.pageNumber : sourceLabel}] ${n.title}`,
          n.quoteExcerpt ? `> 原文：${n.quoteExcerpt}` : '',
          body ? `${body}` : '',
          n.citations && n.citations.length > 0
            ? `溯源页码：${n.citations
                .map((c) => `p.${c.pageNumber} (${c.sectionTitle})`)
                .join('；')}`
            : '',
          ''
        ]
          .filter(Boolean)
          .join('\n');
      })
    ];

    const blob = new Blob([lines.join('\n')], {
      type: 'text/markdown;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentDoc.authorsYear}-精读批注笔记.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`已导出《${currentDoc.authorsYear}》全部批注笔记 (.md)`);
  };

  const handlePushAllNotesToTopic = () => {
    const allNotes = notesByPaper[currentDoc.paperId] || [];
    if (!allNotes.length) return showToast("请先添加批注。");
    const digest = allNotes
      .slice(0, 3)
      .map((n) => {
        const txt = n.segments
          ? n.segments.map((s) => s.text).join('')
          : n.bodyText || n.quoteExcerpt || '';
        return `[${n.pageNumber ? 'p.'+n.pageNumber : sourceLabel}] ${txt.slice(0, 68)}`;
      })
      .join('；');

    onPushInsightsToTopic({
      paperId: currentDoc.paperId,
      paperTitle: currentDoc.title,
      summary: digest
    });
    showToast(`已将《${currentDoc.authorsYear}》精读洞察推送至「${activeTopicTitle}」研究画布`);
  };

  const handleSyncNoteCard = (
    note: ReaderNoteCard,
    target: 'graph' | 'dictionary'
  ) => {
    const fallbackText = note.segments
      ? note.segments.map((s) => s.text).join('')
      : note.bodyText || note.quoteExcerpt || note.title;

    const payload = {
      term:
        note.suggestedConcept?.term ||
        note.title.replace(/^[^·]+·\s*/, '').slice(0, 14),
      englishName:
        note.suggestedConcept?.englishName || 'Anchored Sociological Insight',
      definition: note.suggestedConcept?.definition || fallbackText,
      operationalizationSummary:
        note.suggestedConcept?.operationalizationSummary ||
        `来自《${currentDoc.title}》${note.pageNumber ? '第 '+note.pageNumber+' 页' : sourceLabel}批注`,
      sourcePaperTitle: currentDoc.title,
      pageNumber: note.pageNumber
    };

    if (target === 'graph') {
      onSyncToGraph(payload);
      showToast(`已推送概念锚点「${payload.term}」至「${activeTopicTitle} · 观点图谱」`);
    } else {
      onSyncToDictionary(payload);
      showToast(`已存入概念词条「${payload.term}」至「概念操作化词典」`);
    }
    onMarkNoteSynced(currentDoc.paperId, note.id, target);
    setSyncMenuOpenId(null);
  };

  const quickPageMarkers = useMemo(
    () => currentDoc.pages.map((p) => p.pageNumber),
    [currentDoc.pages]
  );

  const stepPage = (delta: number) => {
    const idx = quickPageMarkers.indexOf(currentPage);
    if (idx !== -1) {
      const nextIdx = Math.min(
        Math.max(idx + delta, 0),
        quickPageMarkers.length - 1
      );
      jumpToPageAndAnchor(quickPageMarkers[nextIdx]);
    } else if (quickPageMarkers.length > 0) {
      const target =
        delta > 0
          ? quickPageMarkers.find((p) => p > currentPage) ??
            quickPageMarkers[quickPageMarkers.length - 1]
          : [...quickPageMarkers].reverse().find((p) => p < currentPage) ??
            quickPageMarkers[0];
      jumpToPageAndAnchor(target);
    }
  };

  const activeDragRect = useMemo(() => {
    if (!dragBox) return null;
    return {
      left: Math.min(dragBox.startX, dragBox.currX),
      top: Math.min(dragBox.startY, dragBox.currY),
      width: Math.abs(dragBox.currX - dragBox.startX),
      height: Math.abs(dragBox.currY - dragBox.startY)
    };
  }, [dragBox]);

  return (
    <div className="reader-studio relative flex h-full min-h-0 min-w-0 flex-1 flex-col bg-[#F8FAFC]" data-companion={showCompanion}>
      {/* Hidden local PDF file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        onChange={handleImportLocalPdf}
        className="hidden"
      />

      {/* Toast Feedback Banner */}
      {toastText && (
        <div
          role="status"
          className="fixed bottom-5 right-6 z-50 flex items-center gap-2 rounded-xl border border-[#4F46E5]/25 bg-[#111827] px-4 py-2.5 text-xs font-medium text-white shadow-xl"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toastText}</span>
        </div>
      )}

      {/* Top Minimalist Reader & Overview Toolbar */}
      <header className="reader-head flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#E7E3DA] bg-white px-4">
        {/* Left: Dual-Mode Tab Switcher + Paper Switcher + Page Jumper (PDF mode) */}
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Dual-Tab Switcher: 概览与速读 | PDF 原文精读 */}
          <div
            role="tablist"
            aria-label="单篇文献视图模式"
            className="inline-flex shrink-0 items-center rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] p-0.5 text-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={leftModeTab === 'overview'}
              onClick={() => {
                setShowCompanion(false);
                setLeftModeTab('overview');
                setSnipMode(false);
                setSelectionBar(null);
              }}
              className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                leftModeTab === 'overview'
                  ? 'bg-[#18181B] text-[#FAF9F6] shadow-2xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              概览与速读
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftModeTab === 'pdf'}
              onClick={() => {setShowCompanion(false); setLeftModeTab('pdf');}}
              className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                leftModeTab === 'pdf'
                  ? 'bg-[#18181B] text-[#FAF9F6] shadow-2xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              {summaryOnly ? '摘要页' : 'PDF 原文精读'}
            </button>
          </div>

          <div className="reader-menu relative min-w-0" ref={paperMenuRef}>
            <button
              type="button"
              onClick={() => setPaperMenuOpen((o) => !o)}
              className="flex max-w-[270px] items-center gap-2 rounded-lg border border-[#E7E3DA] bg-white px-2.5 py-1.5 text-left transition-colors hover:border-[#D6D0C4] hover:bg-[#FAF9F6]"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
              <span className="truncate font-serif-academic text-[12.5px] font-semibold text-[#18181B]">
                {currentDoc.title}
              </span>
              <span className="shrink-0 text-[11px] text-[#78716C] tabular-nums">
                ({currentDoc.year})
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#A8A29E]" />
            </button>

            {paperMenuOpen && (
              <div className="absolute left-0 top-full z-40 mt-1.5 w-96 overflow-hidden rounded-xl border border-[#E7E3DA] bg-white p-1.5 shadow-xl">
                <div className="flex items-center justify-between px-2.5 py-1.5">
                  <span className="text-[11px] font-medium text-[#78716C]">
                    切换文献（Collection & 本地 PDF）
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isImportingPdf}
                    className="inline-flex items-center gap-1 rounded-md bg-[#EEF2FF] px-2 py-1 text-[11px] font-medium text-[#4F46E5] hover:bg-indigo-100 whitespace-nowrap"
                  >
                    {isImportingPdf ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <FileUp className="h-3 w-3" />
                    )}
                    <span>+ 导入本地 PDF</span>
                  </button>
                </div>

                <div className="my-1 border-t border-slate-100" />

                <div className="max-h-72 space-y-0.5 overflow-y-auto">
                  {allAvailablePapers.map((doc) => {
                    const active = doc.paperId === currentDoc.paperId;
                    return (
                      <button
                        key={doc.paperId}
                        type="button"
                        onClick={() => {
                          setShowCompanion(false);
                          onSelectPaper(doc.paperId);
                          setPaperMenuOpen(false);
                        }}
                        className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                          active
                            ? 'bg-[#FAF9F6] text-[#18181B] ring-1 ring-[#E7E3DA]'
                            : 'text-[#27272A] hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-serif-academic text-xs font-semibold">
                            {doc.title}
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-[#78716C]">
                            {doc.authorsYear} · {doc.journal}
                            {doc.isUploadedPdf ? ' · 本地导入' : ''}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-[#78716C]">
                          {doc.isUploadedPdf ? doc.totalPages + ' 页' : primaryPassage(doc.paperId) ? '有节选' : '待核对'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Page Navigation (PDF mode only) */}
          {leftModeTab === 'pdf' && !summaryOnly && (
            <div className="reader-paging hidden sm:flex items-center gap-1 rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] px-1.5 py-1">
              <button
                type="button"
                onClick={() => stepPage(-1)}
                aria-label="上一精读页"
                className="rounded p-0.5 text-[#57534E] hover:bg-white hover:text-[#18181B]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[11px] font-medium tabular-nums text-[#27272A] whitespace-nowrap">
                p.{currentPage} / 共 {currentDoc.totalPages} 页
              </span>
              <button
                type="button"
                onClick={() => stepPage(1)}
                aria-label="下一精读页"
                className="rounded p-0.5 text-[#57534E] hover:bg-white hover:text-[#18181B]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Center: 3-Color Semantic Highlighter + Multimodal Snip + Warm Paper Toggle (PDF mode only) */}
        {leftModeTab === 'pdf' && !summaryOnly ? (
          <div className="reader-tools flex shrink-0 items-center gap-2">
            <div
              className="hidden xl:flex items-center gap-1 rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] p-1"
              title="语义荧光笔颜色（划选原文时自动应用）"
            >
              <Highlighter className="mx-1 h-3.5 w-3.5 text-[#78716C]" />
              {(Object.keys(HIGHLIGHT_COLORS) as HighlightColorId[]).map(
                (cid) => {
                  const meta = HIGHLIGHT_COLORS[cid];
                  const active = activeBrush === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setActiveBrush(cid)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#18181B] shadow-xs'
                          : 'text-[#78716C] hover:text-[#18181B]'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.swatchHex }}
                      />
                      <span>{meta.meaning}</span>
                    </button>
                  );
                }
              )}
            </div>

            <button
              type="button"
              aria-label="框选图表解析" disabled={!canAsk} title={canAsk ? undefined : readerHint}
              onClick={() => {
                setShowCompanion(false);
                setSnipMode((v) => !v);
                setSelectionBar(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                snipMode
                  ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                  : 'border-[#E7E3DA] bg-white text-[#27272A] hover:bg-[#FAF9F6]'
              }`}
            >
              <Crop className="h-3.5 w-3.5" />
              <span>{snipMode ? '框选中（拖动截取图表）' : '框选图表解析'}</span>
            </button>

            <button
              type="button"
              onClick={() => setWarmPaper((w) => !w)}
              title="暖纸张护眼滤镜 (#FAF6EE)"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                warmPaper
                  ? 'border-amber-300 bg-[#FAF6EE] text-[#92400E]'
                  : 'border-[#E7E3DA] bg-white text-[#57534E] hover:bg-[#FAF9F6]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">暖纸护眼</span>
            </button>
          </div>
        ) : (
          <div className="reader-hint hidden xl:flex items-center gap-2 text-[11.5px] text-[#78716C]">
            <span>{summaryOnly ? '文献库条目' : '本地 PDF · 页码按文件顺序'}</span>
          </div>
        )}

        {/* Right: Export & Push to Topic Canvas */}
        <div className="reader-actions flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="导入本地 PDF 文件"
            className="inline-flex xl:hidden items-center gap-1 rounded-lg border border-[#E7E3DA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#27272A] hover:bg-[#FAF9F6] whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            aria-label="导出批注笔记"
            onClick={handleExportReaderNotes}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E3DA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#27272A] transition-colors hover:bg-[#FAF9F6] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#78716C]" />
            <span className="hidden md:inline">导出批注笔记</span>
          </button>

          <button
            type="button"
            aria-label="推送至课题画布"
            onClick={handlePushAllNotesToTopic}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>推送至课题画布</span>
          </button>
        </div>
        <button type="button" aria-expanded={showCompanion} aria-controls="reader-companion"
          className="reader-switch" onClick={() => setShowCompanion(open => !open)}>
          {showCompanion ? '返回文献' : '问答与批注'}
        </button>
      </header>

      {summaryOnly && (
        <p className="border-b border-stone-200 bg-white px-4 py-2 text-xs text-stone-600" role="status">
          {passage ? '可核对节选 · ' + passage.locator + '。其余内容为卡片整理，未附全文。' : '仅有文献卡片 · 暂无原文，书目和观点均待核对。'}
        </p>
      )}
      {/* Main Split Workspace: Left 65% (Overview Hub OR PDF Canvas) + Right 35% Chat Paper Companion */}
      <div className="reader-panes flex min-h-0 flex-1 overflow-hidden">
        {/* Left 65% Column */}
        <section className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          {leftModeTab === 'overview' ? (
            <PaperOverviewPanel
              profile={currentOverview} hasPdf={!summaryOnly}
              activeTopicTitle={activeTopicTitle}
              isInTopicGraph={isInTopicGraph}
              onOpenPdfMode={() => setLeftModeTab('pdf')}
              onAddToTopicGraph={(prof) => {
                onAddPaperToTopicGraph(prof);
                showToast(
                  isInTopicGraph
                    ? `已在「${activeTopicTitle}」研究画布中定位该文献节点`
                    : `已将《${prof.authorsDisplay}》加入「${activeTopicTitle}」概念图谱`
                );
              }}
              onUpdateOverview={(pid, updated, summary) => {
                onUpdatePaperOverview(pid, updated, summary);
                showToast(`已保存修订并同步至「${activeTopicTitle}」`);
              }}
              onShowToast={showToast}
            />
          ) : summaryOnly ? (
            <article className="workbench-scroll min-h-0 overflow-y-auto bg-white p-6 text-sm leading-7 text-stone-700">
              <h1 className="mb-2 text-xl font-semibold text-stone-900">{currentDoc.title}</h1>
              <p>{currentDoc.authorsYear} · {currentDoc.journal}</p>
              {passage ? <>
                <h2 className="mt-6 font-semibold">原文节选 · {passage.locator}</h2>
                <p className="text-xs text-stone-500">{passage.version} · {passage.section}</p>
                <blockquote className="my-4 border-l-2 border-indigo-500 bg-indigo-50 p-4">{passage.quote}</blockquote>
                <p>{passage.context}</p>
                <a href={passage.url} target="_blank" rel="noopener noreferrer" className="text-indigo-700 underline">前往来源核对原文 ↗</a>
              </> : <>
                <h2 className="mt-6 font-semibold">卡片概述 · 待核对</h2>
                <p>{currentOverview.abstractOriginal}</p>
                <p className="mt-4 text-stone-500">暂无可定位原文。可从文献菜单导入本地 PDF 独立阅读。</p>
              </>}
            </article>
          ) : (
            <>
              {/* Sub-strip: Key page quick-jump pills & snip mode instruction */}
              <div className="reader-anchors flex shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0]/80 bg-white/80 px-5 py-1.5 text-[11px] text-[#64748B]">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="shrink-0 text-[#94A3B8]">核心页锚点：</span>
              {currentDoc.pages.map((pg) => {
                const isCurr = pg.pageNumber === currentPage;
                const hasTable = pg.blocks.some((b) => b.kind === 'table');
                return (
                  <button
                    key={pg.pageNumber}
                    type="button"
                    onClick={() => jumpToPageAndAnchor(pg.pageNumber)}
                    className={`shrink-0 rounded-md px-2 py-0.5 font-mono tabular-nums transition-colors whitespace-nowrap ${
                      isCurr
                        ? 'bg-[#EEF2FF] font-semibold text-[#4F46E5]'
                        : 'hover:bg-slate-100 hover:text-[#111827]'
                    }`}
                  >
                    p.{pg.pageNumber}
                    {hasTable ? ' (统计表)' : ''}
                  </button>
                );
              })}
            </div>

            {snipMode ? (
              <span className="shrink-0 font-medium text-[#4F46E5]">
                十字准星框选模式已激活：请在下方页面拖动框选表格或段落，松手即由多模态 AI 解析
              </span>
            ) : (
              <span className="hidden lg:inline shrink-0 text-[#94A3B8]">
                {currentDoc.pageRangeLabel} · 划选任意句子可标色、提问或提炼概念
              </span>
            )}
          </div>

          {/* Scrollable Multi-Page Canvas */}
          <div
            ref={scrollContainerRef}
            onScroll={handleCanvasScroll}
            onMouseUp={
              snipMode ? () => handleSnipMouseUp() : handleCanvasMouseUp
            }
            onMouseDown={handleSnipMouseDown}
            onMouseMove={handleSnipMouseMove}
            className={`workbench-scroll relative min-h-0 flex-1 overflow-y-auto px-6 py-7 transition-colors ${
              warmPaper ? 'bg-[#F3ECE0]' : 'bg-[#F1F5F9]/75'
            } ${snipMode ? 'cursor-crosshair select-none' : ''}`}
          >
            {/* Crosshair Drag Selection Box */}
            {snipMode && activeDragRect && (
              <div
                style={{
                  left: activeDragRect.left,
                  top: activeDragRect.top,
                  width: activeDragRect.width,
                  height: activeDragRect.height
                }}
                className="pointer-events-none absolute z-30 rounded border-2 border-dashed border-[#4F46E5] bg-[#4F46E5]/10"
              >
                <span className="absolute -top-6 left-0 rounded bg-[#4F46E5] px-1.5 py-0.5 text-[10px] font-medium text-white whitespace-nowrap">
                  截取图表 / 原文区域
                </span>
              </div>
            )}

            <div className="mx-auto max-w-[780px] space-y-6">
              {currentDoc.isUploadedPdf && pdfProxy ? (
                /* Real Uploaded Local PDF Multi-Page Canvas */
                Array.from(
                  { length: currentDoc.totalPages },
                  (_, idx) => idx + 1
                ).map((pageNum) => (
                  <div
                    key={pageNum}
                    data-page={pageNum}
                    className={`transition-all ${
                      pulsingPage === pageNum ? 'reader-pulse-highlight' : ''
                    }`}
                  >
                    <PdfPageCanvas
                      pdfProxy={pdfProxy}
                      pageNumber={pageNum}
                      warmPaper={warmPaper}
                      onCanvasMounted={handleCanvasMounted}
                    />
                    <div className="mt-1.5 text-center font-mono text-[10.5px] tabular-nums text-[#64748B]">
                      — 第 {pageNum} 页 / 共 {currentDoc.totalPages} 页 —
                    </div>
                  </div>
                ))
              ) : (
                /* Built-In High-Fidelity Two-Column Academic Paper Sheets */
                currentDoc.pages.map((pg, pageIdx) => {
                  const col1Blocks = pg.blocks.filter((b) => b.column === 1);
                  const col2Blocks = pg.blocks.filter((b) => b.column === 2);
                  const fullWidthTables = pg.blocks.filter(
                    (b) => b.kind === 'table'
                  );
                  const normalCol1 = col1Blocks.filter(
                    (b) => b.kind !== 'table'
                  );

                  return (
                    <article
                      key={pg.pageNumber}
                      data-page={pg.pageNumber}
                      className={`rounded-lg border border-[#E2E8F0] px-10 py-9 shadow-xs transition-colors ${
                        warmPaper ? 'bg-[#FAF6EE]' : 'bg-white'
                      } ${
                        pulsingPage === pg.pageNumber
                          ? 'reader-pulse-highlight'
                          : ''
                      }`}
                    >
                      {/* Academic Journal Running Header */}
                      <div className="mb-5 flex items-center justify-between border-b border-[#E2E8F0] pb-2 text-[10.5px] text-[#64748B]">
                        <span className="truncate font-serif-academic">
                          {pg.runningHeader}
                        </span>
                        <span className="shrink-0 font-mono tabular-nums">
                          p. {pg.pageNumber}
                        </span>
                      </div>

                      {/* Title Block on First Built-in Page */}
                      {pageIdx === 0 && (
                        <header className="mb-6 border-b border-slate-100 pb-5 text-center">
                          <h1 className="font-serif-academic text-[20px] font-bold leading-snug text-[#111827]">
                            {currentDoc.title}
                          </h1>
                          {currentDoc.englishTitle && (
                            <div className="mt-1.5 font-serif-academic text-[12.5px] italic text-[#475569]">
                              {currentDoc.englishTitle}
                            </div>
                          )}
                          <div className="mt-2.5 text-xs text-[#64748B]">
                            {currentDoc.authorsYear} · {currentDoc.journal} ·{' '}
                            <span className="tabular-nums">
                              {currentDoc.pageRangeLabel}
                            </span>
                          </div>
                        </header>
                      )}

                      {/* Section Context Strip */}
                      <div className="mb-4 text-[11px] font-semibold tracking-wide text-[#4F46E5]">
                        {pg.sectionTitle}
                      </div>

                      {/* Two-Column Editorial Prose Grid */}
                      <div className="reader-columns grid grid-cols-1 gap-7">
                        <div className="space-y-4">
                          {normalCol1.map((block) => (
                            <div
                              key={block.anchorId}
                              data-anchor-id={block.anchorId}
                              className={`rounded-md p-1.5 -m-1.5 transition-colors ${
                                pulsingAnchorId === block.anchorId
                                  ? 'reader-pulse-highlight'
                                  : ''
                              }`}
                            >
                              {block.heading && (
                                <h3 className="mb-1.5 font-serif-academic text-[13.5px] font-bold text-[#111827]">
                                  {block.heading}
                                </h3>
                              )}
                              {block.kind === 'fieldnote' ? (
                                <blockquote className="rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[12.5px] leading-[1.75] text-[#292524]">
                                  {renderProseWithHighlights(
                                    block.text,
                                    highlights,
                                    pg.pageNumber
                                  )}
                                </blockquote>
                              ) : block.kind === 'abstract' ? (
                                <div className="rounded-lg bg-[#F8FAFC] p-3 text-[12.5px] leading-[1.75] text-[#334155]">
                                  {renderProseWithHighlights(
                                    block.text,
                                    highlights,
                                    pg.pageNumber
                                  )}
                                </div>
                              ) : block.kind === 'heading' ? (
                                <h2 className="font-serif-academic text-[15px] font-bold text-[#111827]">
                                  {block.text}
                                </h2>
                              ) : (
                                <p className="text-justify font-serif-academic text-[13.5px] leading-[1.85] text-[#1E293B]">
                                  {renderProseWithHighlights(
                                    block.text,
                                    highlights,
                                    pg.pageNumber
                                  )}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="space-y-4">
                          {col2Blocks.map((block) => (
                            <div
                              key={block.anchorId}
                              data-anchor-id={block.anchorId}
                              className={`rounded-md p-1.5 -m-1.5 transition-colors ${
                                pulsingAnchorId === block.anchorId
                                  ? 'reader-pulse-highlight'
                                  : ''
                              }`}
                            >
                              {block.heading && (
                                <h3 className="mb-1.5 font-serif-academic text-[13.5px] font-bold text-[#111827]">
                                  {block.heading}
                                </h3>
                              )}
                              <p className="text-justify font-serif-academic text-[13.5px] leading-[1.85] text-[#1E293B]">
                                {renderProseWithHighlights(
                                  block.text,
                                  highlights,
                                  pg.pageNumber
                                )}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Full-Width Academic Regression Tables */}
                      {fullWidthTables.map((tbl) => (
                        <div
                          key={tbl.anchorId}
                          data-anchor-id={tbl.anchorId}
                          className={`mt-6 rounded-xl border border-[#CBD5E1] bg-white p-4 transition-all ${
                            pulsingAnchorId === tbl.anchorId
                              ? 'reader-pulse-highlight'
                              : ''
                          }`}
                        >
                          {tbl.tableData && (
                            <>
                              <div className="mb-2.5 flex items-baseline justify-between gap-2">
                                <div className="font-serif-academic text-xs font-bold text-[#111827]">
                                  <span className="mr-2 font-mono text-[#4F46E5]">
                                    {tbl.tableData.tableNumber}
                                  </span>
                                  {tbl.tableData.caption}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSnipMode(true);
                                    showToast(
                                      '请直接用鼠标框选该统计表，或松手后由 AI 解读回归系数'
                                    );
                                  }}
                                  className="shrink-0 text-[10.5px] font-medium text-[#4F46E5] hover:underline whitespace-nowrap"
                                >
                                  框选此表解析 ↗
                                </button>
                              </div>

                              <div className="overflow-x-auto border-y-2 border-[#1E293B]">
                                <table className="w-full border-collapse text-left text-[11.5px]">
                                  <thead>
                                    <tr className="border-b border-[#64748B] bg-[#F8FAFC] text-[#1E293B]">
                                      {tbl.tableData.headers.map((h, i) => (
                                        <th
                                          key={i}
                                          className="px-2.5 py-2 font-semibold"
                                        >
                                          {h}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {tbl.tableData.rows.map((row, rIdx) => (
                                      <tr
                                        key={rIdx}
                                        className="hover:bg-[#F8FAFC]/80"
                                      >
                                        {row.map((cell, cIdx) => (
                                          <td
                                            key={cIdx}
                                            className={`px-2.5 py-1.5 ${
                                              cIdx === 0
                                                ? 'font-medium text-[#111827]'
                                                : 'font-mono text-[11px] tabular-nums text-[#334155]'
                                            }`}
                                          >
                                            {cell}
                                          </td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>

                              <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748B]">
                                {tbl.tableData.footnote}
                              </p>
                            </>
                          )}
                        </div>
                      ))}

                      {/* Page Footer */}
                      <footer className="mt-7 flex items-center justify-between border-t border-slate-100 pt-2.5 font-mono text-[10.5px] tabular-nums text-[#94A3B8]">
                        <span>Sociex 可溯源学术精读副本</span>
                        <span>— {pg.pageNumber} —</span>
                      </footer>
                    </article>
                  );
                })
              )}
            </div>
          </div>

          {/* Floating Text Selection Micro-Toolbar */}
          {selectionBar && !snipMode && (
            <div
              style={{
                left: selectionBar.x,
                top: selectionBar.y
              }}
              onMouseDown={(e) => e.stopPropagation()}
              className="fixed z-50 flex -translate-x-1/2 items-center gap-1 rounded-xl bg-[#111827] px-2 py-1.5 text-[11px] font-medium text-white shadow-2xl"
            >
              {(Object.keys(HIGHLIGHT_COLORS) as HighlightColorId[]).map(
                (cid) => (
                  <button
                    key={cid}
                    type="button"
                    title={`用${HIGHLIGHT_COLORS[cid].label}高亮（${HIGHLIGHT_COLORS[cid].meaning}）`}
                    onClick={() => applyHighlightFromSelection(cid, true)}
                    className="flex h-5 w-5 items-center justify-center rounded-md hover:bg-white/15"
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-white/50"
                      style={{
                        backgroundColor: HIGHLIGHT_COLORS[cid].swatchHex
                      }}
                    />
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => applyHighlightFromSelection(activeBrush, true)}
                className="rounded-md px-2 py-1 hover:bg-white/15 whitespace-nowrap"
              >
                高亮标色
              </button>

              <span className="mx-0.5 h-3.5 w-px bg-white/20" />

              <button
                type="button"
                disabled={!canAsk} title={canAsk ? undefined : readerHint} onClick={handleSelectionAskAi}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-indigo-200 hover:bg-white/15 hover:text-white whitespace-nowrap"
              >
                <MessageSquarePlus className="h-3 w-3" />
                <span>问 AI 这段话</span>
              </button>

              <button
                type="button"
                onClick={handleSelectionSaveIdea}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-emerald-200 hover:bg-white/15 hover:text-white whitespace-nowrap"
              >
                <Lightbulb className="h-3 w-3" />
                <span>记为灵感卡片</span>
              </button>

              <button
                type="button"
                onClick={handleSelectionExtractConcept}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-amber-200 hover:bg-white/15 hover:text-white whitespace-nowrap"
              >
                <Sparkles className="h-3 w-3" />
                <span>提炼为概念锚点</span>
              </button>
            </div>
          )}
            </>
          )}
        </section>

        {/* Right 35% NotebookLM Companion Drawer */}
        <aside id="reader-companion" className="flex min-h-0 w-[35%] min-w-[340px] flex-col border-l border-[#E2E8F0] bg-white">
          {/* Underline Dual-Tab Switcher */}
          <div className="shrink-0 border-b border-[#E2E8F0] px-4">
            <nav aria-label="精读伴读面板" className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setRightTab('qa')}
                className={`border-b-2 py-3 text-xs transition-colors whitespace-nowrap ${
                  rightTab === 'qa'
                    ? 'border-[#4F46E5] font-semibold text-[#111827]'
                    : 'border-transparent font-medium text-[#64748B] hover:text-[#111827]'
                }`}
              >
                可追溯多模态问答
              </button>

              <button
                type="button"
                onClick={() => setRightTab('notes')}
                className={`border-b-2 py-3 text-xs transition-colors whitespace-nowrap ${
                  rightTab === 'notes'
                    ? 'border-[#4F46E5] font-semibold text-[#111827]'
                    : 'border-transparent font-medium text-[#64748B] hover:text-[#111827]'
                }`}
              >
                原文批注与灵感流 (
                <span className="tabular-nums">
                  {(notesByPaper[currentDoc.paperId] || []).length}
                </span>
                )
              </button>
            </nav>
          </div>

          {rightTab === 'qa' && !canAsk ? (
            <div className="m-4 rounded-xl border border-stone-200 bg-stone-50 p-5 text-sm leading-6">
              <strong>{readerHint}</strong>
              <p className="mt-2 text-stone-600">{summaryOnly ? '查看卡片与来源，或导入本地 PDF 阅读和标注。' : '仍可划选文字、记录笔记并导出批注。'}</p>
              <button className="mt-3 text-indigo-700" onClick={() => setRightTab('notes')}>记一条批注 →</button>
            </div>
          ) : rightTab === 'qa' ? (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Strict Grounding Scope Switcher */}
              <div className="shrink-0 border-b border-slate-100 bg-[#F8FAFC] px-4 py-2.5">
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setScopeMode('strict_paper')}
                    className={`flex items-center justify-center gap-1 rounded-md px-2 py-1.5 font-medium transition-colors whitespace-nowrap ${
                      scopeMode === 'strict_paper'
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#64748B] hover:text-[#111827]'
                    }`}
                  >
                    <Lock className="h-3 w-3 text-[#4F46E5]" />
                    <span>严格基于当前文献</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScopeMode('compare_collection')}
                    className={`flex items-center justify-center gap-1 rounded-md px-2 py-1.5 font-medium transition-colors whitespace-nowrap ${
                      scopeMode === 'compare_collection'
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#64748B] hover:text-[#111827]'
                    }`}
                  >
                    <span>对比 Collection 关联文献</span>
                  </button>
                </div>
              </div>

              {/* Traceable Q&A Stream */}
              <div className="workbench-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
                {messages.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-5 text-center">
                    <div className="text-xs font-semibold text-[#111827]">
                      已载入《{currentDoc.title}》
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#64748B]">
                      请根据页码回查回答中的原文依据，例如{' '}
                      <span className="font-semibold text-[#B45309]">① ②</span>{' '}
                      角标。
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    if (msg.role === 'user') {
                      return (
                        <div key={msg.id} className="flex flex-col items-end gap-1.5">
                          {msg.sliceCard && (
                            <div className="w-[90%] overflow-hidden rounded-xl border border-indigo-200 bg-[#F8FAFC] p-2.5">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#4F46E5]">
                                <span>
                                  🖼️ 图表切片 #{msg.sliceCard.sliceNumber} · p.
                                  {msg.sliceCard.pageNumber}{' '}
                                  {msg.sliceCard.regionLabel}
                                </span>
                              </div>
                              {msg.sliceCard.imageDataUrl && (
                                <img
                                  src={msg.sliceCard.imageDataUrl}
                                  alt={msg.sliceCard.regionLabel}
                                  className="mt-2 max-h-36 w-full rounded border border-[#E2E8F0] bg-white object-contain"
                                />
                              )}
                            </div>
                          )}
                          {msg.contentText && (
                            <div className="max-w-[90%] whitespace-pre-wrap rounded-2xl bg-[#EEF2FF] px-3.5 py-2.5 text-xs leading-relaxed text-[#1E1B4B]">
                              {msg.contentText}
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (msg.errorText) {
                      return (
                        <div
                          key={msg.id}
                          className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900"
                        >
                          <div className="flex items-center gap-1.5 font-semibold">
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span>伴读请求失败</span>
                          </div>
                          <p className="mt-1 text-[11.5px]">{msg.errorText}</p>
                          {lastFailedAsk && (
                            <button
                              type="button"
                              onClick={() =>
                                submitReaderQuestion(
                                  lastFailedAsk.question,
                                  lastFailedAsk.excerpt
                                    ? {
                                        quote: lastFailedAsk.excerpt,
                                        pageNumber:
                                          lastFailedAsk.pageNumber ?? currentPage
                                      }
                                    : null
                                )
                              }
                              className="mt-2 inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[11px] font-medium text-rose-800 shadow-xs hover:bg-rose-100"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>重试</span>
                            </button>
                          )}
                        </div>
                      );
                    }

                    const citations = msg.citations || [];
                    const sourcesOpen = !!expandedSources[msg.id];

                    return (
                      <div
                        key={msg.id}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-medium text-[#64748B]">
                            {msg.scopeMode === 'strict_paper'
                              ? (uploadedPdfs[currentDoc.paperId] ? '当前 PDF 引文' : '预置精读材料 · 引文待核对')
                              : '🔗 跨文献对照分析'}{' '}
                            · {msg.timestamp}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSaveAiMessageToNotes(msg)}
                            disabled={msg.savedToNotes}
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                              msg.savedToNotes
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#4F46E5] hover:text-[#4F46E5]'
                            }`}
                          >
                            {msg.savedToNotes ? (
                              <>
                                <Check className="h-3 w-3" />
                                <span>已存入笔记</span>
                              </>
                            ) : (
                              <>
                                <Pin className="h-3 w-3" />
                                <span>保存到笔记</span>
                              </>
                            )}
                          </button>
                        </div>

                        {msg.segments && msg.segments.length > 0 && (
                          <CitationBadgeText
                            segments={msg.segments}
                            citations={citations}
                            onJumpToCitation={(cit) =>
                              navigateToCitationOrPage(
                                cit.pageNumber,
                                cit.anchorId,
                                cit.exactQuote
                              )
                            }
                          />
                        )}

                        {msg.suggestedConcept && (
                          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-[#FAF9F6] px-2.5 py-2 text-[11px]">
                            <div className="min-w-0 flex-1">
                              <span className="font-semibold text-[#92400E]">
                                建议沉淀概念：{msg.suggestedConcept.term}
                              </span>
                              <div className="truncate text-[10.5px] text-[#78716C]">
                                {msg.suggestedConcept.operationalizationSummary}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onSyncToDictionary({
                                  ...msg.suggestedConcept!,
                                  sourcePaperTitle: currentDoc.title,
                                  pageNumber:
                                    citations[0]?.pageNumber ?? currentPage
                                });
                                showToast(
                                  `已将「${msg.suggestedConcept!.term}」同步至概念操作化词典`
                                );
                              }}
                              className="shrink-0 rounded-md bg-amber-100 px-2 py-1 font-medium text-[#92400E] hover:bg-amber-200 whitespace-nowrap"
                            >
                              存入词典 ↗
                            </button>
                          </div>
                        )}

                        {citations.length > 0 && (
                          <div className="mt-3 border-t border-slate-100 pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSources((prev) => ({
                                  ...prev,
                                  [msg.id]: !prev[msg.id]
                                }))
                              }
                              className="flex w-full items-center justify-between text-[11px] font-medium text-[#64748B] hover:text-[#111827]"
                            >
                              <span>
                                依据来源（{citations.length} 处原文定位）
                              </span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform ${
                                  sourcesOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {sourcesOpen && (
                              <div className="mt-2 space-y-1.5">
                                {citations.map((cit) => (
                                  <button
                                    key={cit.index}
                                    type="button"
                                    onClick={() =>
                                      navigateToCitationOrPage(
                                        cit.pageNumber,
                                        cit.anchorId,
                                        cit.exactQuote
                                      )
                                    }
                                    className="block w-full rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] p-2 text-left transition-colors hover:border-[#F59E0B]"
                                  >
                                    <div className="flex items-center justify-between text-[10.5px] font-semibold text-[#9A3412]">
                                      <span>
                                        [{cit.index}] {cit.sectionTitle}
                                      </span>
                                      <span className="font-mono tabular-nums">
                                        p.{cit.pageNumber}
                                      </span>
                                    </div>
                                    <p className="mt-1 line-clamp-2 text-[11px] text-[#44403C]">
                                      “{cit.exactQuote}”
                                    </p>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {isAskingAi && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 text-xs text-[#4F46E5]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>正在检索原文锚点并校验页码引证…</span>
                  </div>
                )}

                <div ref={qaEndRef} />
              </div>

              {/* 3 One-Click Academic Quick Prompts + Input Composer */}
              <div className="shrink-0 border-t border-[#E2E8F0] bg-white p-3.5">
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={isAskingAi}
                    onClick={() =>
                      submitReaderQuestion(
                        '请解读本文回归表（如 Table 2）或核心统计模型中的显著性、控制变量与中介效应结论。'
                      )
                    }
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:border-[#4F46E5]/50 hover:text-[#4F46E5] disabled:opacity-50"
                  >
                    📊 解读回归表/统计模型显著性
                  </button>
                  <button
                    type="button"
                    disabled={isAskingAi}
                    onClick={() =>
                      submitReaderQuestion(
                        '请拆解本文核心概念的操作化测量指标、问卷题项或田野编码依据。'
                      )
                    }
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:border-[#4F46E5]/50 hover:text-[#4F46E5] disabled:opacity-50"
                  >
                    🔍 拆解本文概念操作化指标
                  </button>
                  <button
                    type="button"
                    disabled={isAskingAi}
                    onClick={() =>
                      submitReaderQuestion(
                        '请检视本文的田野样本范围、雇佣制度前提与跨情境外推边界局限。'
                      )
                    }
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:border-[#4F46E5]/50 hover:text-[#4F46E5] disabled:opacity-50"
                  >
                    ⚖️ 检视田野样本与外推局限
                  </button>
                </div>

                {attachedExcerpt && (
                  <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-[#EEF2FF]/60 px-2.5 py-1.5 text-[11px] text-[#3730A3]">
                    <span className="truncate">
                      已引用 p.{attachedExcerpt.pageNumber}：“
                      {attachedExcerpt.quote}”
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedExcerpt(null)}
                      className="shrink-0 text-[#6366F1] hover:text-[#1E1B4B]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex items-end gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 focus-within:border-[#4F46E5] focus-within:bg-white">
                  <textarea
                    ref={qaInputRef}
                    rows={2}
                    value={qaInput}
                    onChange={(e) => setQaInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        submitReaderQuestion(qaInput);
                      }
                    }}
                    placeholder={`针对《${currentDoc.authorsYear}》提问，回答将附带原文页码角标…`}
                    className="min-w-0 flex-1 resize-none bg-transparent text-xs leading-relaxed text-[#111827] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!qaInput.trim() || isAskingAi}
                    onClick={() => submitReaderQuestion(qaInput)}
                    aria-label="发送伴读提问"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white transition-colors hover:bg-indigo-700 disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Tab 2: Page-Ordered Notes & Insight Stream with Permanent Trace Anchors */
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Top Quick Thought Input Bound to Current Reading Page */}
              <div className="shrink-0 border-b border-slate-100 bg-[#F8FAFC] p-3.5">
                <div className="flex items-center gap-2">
                  <span className="shrink-0 rounded bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-[#4F46E5]">
                    {summaryOnly ? sourceLabel : 'p.'+currentPage}
                  </span>
                  <input
                    type="text"
                    value={quickThoughtInput}
                    onChange={(e) => setQuickThoughtInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddQuickThought();
                      }
                    }}
                    placeholder={summaryOnly ? '记录卡片笔记…' : `记录第 ${currentPage} 页的灵感或边界质疑…`}
                    className="min-w-0 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#111827] placeholder:text-[#94A3B8] focus:border-[#4F46E5] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!quickThoughtInput.trim()}
                    onClick={handleAddQuickThought}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-35 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>记下</span>
                  </button>
                </div>

                {/* Lightweight Filter Tabs */}
                <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto text-[11px]">
                  {(
                    [
                      { id: 'all', label: '全部沉淀' },
                      { id: 'highlight', label: '划词高亮' },
                      { id: 'slice_analysis', label: '图表切片' },
                      { id: 'saved_ai', label: 'AI 析出' }
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setNoteFilter(f.id)}
                      className={`shrink-0 rounded-md px-2 py-0.5 font-medium transition-colors whitespace-nowrap ${
                        noteFilter === f.id
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#64748B] hover:text-[#111827]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Unified Page-Sorted Stream */}
              <div className="workbench-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {notes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E2E8F0] p-8 text-center text-xs text-[#64748B]">
                    暂无该类别的批注卡片，划选左侧原文或保存 AI 溯源回复即可沉淀于此。
                  </div>
                ) : (
                  notes.map((note) => {
                    const colorMeta = note.color
                      ? HIGHLIGHT_COLORS[note.color]
                      : null;

                    return (
                      <article
                        key={note.id}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 transition-colors hover:border-[#CBD5E1]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            {colorMeta && (
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: colorMeta.swatchHex }}
                                title={colorMeta.meaning}
                              />
                            )}
                            <h4 className="truncate text-xs font-semibold text-[#111827]">
                              {note.title}
                            </h4>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              navigateToCitationOrPage(
                                note.pageNumber,
                                note.anchorId,
                                note.quoteExcerpt
                              )
                            }
                            disabled={summaryOnly} title='跳回原文位置'
                            className="shrink-0 rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-[#B45309] hover:bg-[#FDE68A]"
                          >
                            {summaryOnly ? sourceLabel : 'p.'+note.pageNumber+' ↗'}
                          </button>
                        </div>

                        {note.sliceImageUrl && (
                          <img
                            src={note.sliceImageUrl}
                            alt={note.title}
                            onClick={() =>
                              navigateToCitationOrPage(
                                note.pageNumber,
                                note.anchorId
                              )
                            }
                            className="mt-2 max-h-28 w-full cursor-pointer rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] object-contain"
                          />
                        )}

                        {note.quoteExcerpt && (
                          <blockquote className="mt-2 rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] px-2.5 py-2 text-[11.5px] leading-relaxed text-[#44403C]">
                            {note.quoteExcerpt}
                          </blockquote>
                        )}

                        {/* Clickable Citation Badges preserved on Saved AI Answers! */}
                        {note.segments && note.segments.length > 0 && (
                          <div className="mt-2">
                            <CitationBadgeText
                              segments={note.segments}
                              citations={note.citations || []}
                              onJumpToCitation={(cit) =>
                                navigateToCitationOrPage(
                                  cit.pageNumber,
                                  cit.anchorId,
                                  cit.exactQuote
                                )
                              }
                              className="text-[12px]"
                            />
                          </div>
                        )}

                        {note.bodyText && (
                          <p className="mt-2 text-[11.5px] leading-relaxed text-[#475569]">
                            {note.bodyText}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                          <span className="text-[10.5px] text-[#94A3B8]">
                            {note.createdAt}
                          </span>

                          <div className="relative flex items-center gap-2">
                            {note.syncedTo && (
                              <span className="text-[10.5px] font-medium text-emerald-700">
                                ✓ 已同步至
                                {note.syncedTo === 'graph'
                                  ? '观点图谱'
                                  : '概念词典'}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setSyncMenuOpenId((curr) =>
                                  curr === note.id ? null : note.id
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#4F46E5] transition-colors hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF] whitespace-nowrap"
                            >
                              <span>↗ 同步至研究课题</span>
                            </button>

                            {syncMenuOpenId === note.id && (
                              <div className="absolute bottom-full right-0 z-30 mb-1.5 w-48 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1 shadow-xl">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSyncNoteCard(note, 'graph')
                                  }
                                  className="block w-full rounded-lg px-2.5 py-2 text-left text-[11.5px] font-medium text-[#111827] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
                                >
                                  推送至课题观点图谱 →
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSyncNoteCard(note, 'dictionary')
                                  }
                                  className="block w-full rounded-lg px-2.5 py-2 text-left text-[11.5px] font-medium text-[#111827] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
                                >
                                  存入概念操作化词典 →
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
