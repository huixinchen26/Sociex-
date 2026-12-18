import { useReadingShelf, AgentReading, ChatPrompts, ChatQuestion, comparisonFigure, interpretPrompt, type ChatFigure } from './components/AgentReading';
import { comparisonRows, collectionMaterials, emptyDrafts, useWorkspaceState } from './data/workspace';
import { Reveal } from './components/LiteratureDiffBlock';
import type { LiteratureDiff } from './data/literatureDiff';
import { Activity, lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  FileText,
  FolderInput,
  FolderOpen,
  Library,
  Maximize2,
  MessageSquare,
  Minimize2,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightOpen,
  Pencil,
  PenLine,
  Plus,
  Scale,
  Send,
  Settings,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { ConceptPopover } from './components/ConceptPopover';
import { HeterogeneousGraphTab } from './components/HeterogeneousGraphTab';
import type {
  ReaderTargetJump,
  UploadedPdfStoreItem
} from './components/ImmersiveReaderView';
import { LeftSidebarViews, SidebarMacroView } from './components/LeftSidebarViews';
import {
  MultiGenreSynthesisTab,
  SYNTHESIS_TYPOLOGY_META
} from './components/MultiGenreSynthesisTab';
import {
  DepositedAnswerCard,
  PanoramaAnswersTab
} from './components/PanoramaAnswersTab';
import { TensionMatrixTab } from './components/TensionMatrixTab';
import { TraceDrawer } from './components/TraceDrawer';
import {
  BUILTIN_READER_PAPERS,
  INITIAL_READER_HIGHLIGHTS,
  INITIAL_READER_MESSAGES_BY_PAPER,
  INITIAL_READER_NOTES,
  ReaderChatMessage,
  ReaderHighlightItem,
  ReaderNoteCard
} from './data/readerDocuments';
import {
  INITIAL_PAPER_OVERVIEWS,
  PaperOverviewProfile
} from './data/paperOverviews';
import {
  AGENT_LENSES,
  AgentMessage,
  COLD_START_STARTERS,
  COLLECTIONS_DATA,
  CONCEPT_GLOSSARY,
  CORE_QUESTION_SCOPE,
  CardStance,
  ColdStartStarter,
  CollectionAlbum,
  EXTRA_TRACE_REFS,
  ExplanationPathId,
  FREE_CHAT_STARTERS,
  GraphRelationType,
  HeteroGraphEdge,
  INITIAL_CORE_QUESTION,
  INITIAL_HETERO_EDGES,
  INITIAL_LIT_GRAPH_NODES,
  INITIAL_RESEARCH_THREADS,
  INITIAL_TOPICS,
  INITIAL_WIKI_ENTRIES,
  LITERATURE_CARDS,
  LiteratureCard,
  LiteratureGraphNode,
  ReferenceTraceItem,
  ResearchThread,
  ReviewTypology,
  SUB_QUESTIONS,
  SubQuestionItem,
  TENSION_MATRIX,
  TIMELINE_ACTIVITIES,
  TensionRow,
  TimelineActivity,
  TopicConfig,
  WikiEntry
} from './data/scholarData';
import {
  PRESET_STANDARD_MANUSCRIPTS,
  SynthesisManuscript
} from './data/synthesisPresets';
import {
  buildPublicationDocxBlob,
  buildPublicationMarkdown
} from './utils/synthesisFormatter';

const ImmersiveReaderView = lazy(async () => ({
  default: (await import('./components/ImmersiveReaderView')).ImmersiveReaderView
}));

type WorkspaceStepView = 'panorama' | 'graph' | 'matrix' | 'synthesis';
type ActiveView = SidebarMacroView | 'reader' | 'topic-workspace';
type CanvasLayoutMode = 'closed' | 'split' | 'fullscreen';

function CanvasPage({view, current, children}: {view: WorkspaceStepView; current: WorkspaceStepView; children: ReactNode}) {
  const active = view === current;
  const [visited, setVisited] = useState(active);
  if (active && !visited) setVisited(true);
  if (!visited && !active) return null;
  return (
    <Activity mode={active ? 'visible' : 'hidden'}>
      <div className={'workbench-scroll rc-body rc-view-' + view}>{children}</div>
    </Activity>
  );
}

interface MentionOption {
  id: string;
  category: '分析视角' | '核心文献' | '概念锚点';
  label: string;
  insertText: string;
  hint: string;
  lensId?: string;
}

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const startInLibrary = new URLSearchParams(window.location.search).get('view') === 'library';
  const [activeView, setActiveView] = useState<ActiveView>(startInLibrary ? 'collections' : 'topic-workspace');
  const [topics, setTopics] = useState<TopicConfig[]>(INITIAL_TOPICS);
  const [collections, setCollections] =
    useState<CollectionAlbum[]>(COLLECTIONS_DATA);
  const [activeTopicId, setActiveTopicId] = useState<string>('digital-labor');
  const [selectedCollectionId, setSelectedCollectionId] = useState<
    string | null
  >(startInLibrary ? 'col-digital-labor' : null);

  // Canvas 3-State Layout: 'closed' (Chat only) | 'split' (50/50) | 'fullscreen' (100% Focus)
  const [canvasMode, setCanvasMode] = useState<CanvasLayoutMode>('split');
  const isCanvasOpen = canvasMode !== 'closed';
  const isFullscreen =
    activeView === 'topic-workspace' && canvasMode === 'fullscreen';
  const [workspaceView, setWorkspaceView] =
    useState<WorkspaceStepView>('panorama');

  // Floating Mini-Agent state in Fullscreen Focus Mode
  const [miniAgentOpen, setMiniAgentOpen] = useState<boolean>(false);
  const [miniAgentInput, setMiniAgentInput] = useState<string>('');
  const [miniAgentReply, setMiniAgentReply] = useState<{
    prompt: string;
    answer: string;
    actionBadge?: string;
  } | null>(null);
  const [exportedFeedback, setExportedFeedback] = useState<boolean>(false);
  const [synthesisTypology, setSynthesisTypology] =
    useState<ReviewTypology>('genealogy');
  const [topicDrafts, setTopicDrafts] = useState<Record<string, Record<ReviewTypology, SynthesisManuscript>>>({});
  const [boundaryOpen, setBoundaryOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const activeTopicMeta = useMemo(
    () => topics.find((t) => t.id === activeTopicId) ?? topics[0],
    [topics, activeTopicId]
  );

  // Multi-thread Agent state (supports both unassigned Free Chats & Topic-bound threads)
  const [threads, setThreads] = useState<ResearchThread[]>(
    INITIAL_RESEARCH_THREADS
  );
  const [selectedThreadId, setSelectedThreadId] =
    useState<string>('thread-boundary');
  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? threads[0],
    [threads, selectedThreadId]
  );

  const isFreeChat = !activeThread || activeThread.topicId === null;

  const mountedCollection = useMemo(() => {
    if (!activeThread?.mountedCollectionId) return null;
    return (
      collections.find((c) => c.id === activeThread.mountedCollectionId) ?? null
    );
  }, [activeThread?.mountedCollectionId, collections]);

  const draftScope = isFreeChat ? 'thread-' + activeThread.id : activeTopicId;
  const sampleTopic = draftScope === 'digital-labor';
  const scopeCollection = isFreeChat ? mountedCollection :
    collections.find(c => c.name === activeTopicMeta.collectionName);
  const materials = useMemo(() => collectionMaterials(scopeCollection ?? undefined), [scopeCollection]);
  const initialDrafts = sampleTopic ? PRESET_STANDARD_MANUSCRIPTS : emptyDrafts;
  const initialCards = sampleTopic ? LITERATURE_CARDS : materials.cards;
  const initialRefs = sampleTopic ? EXTRA_TRACE_REFS : materials.refs;

  // Core Research Question Hub & Sub-questions state (editable inside Canvas)
  const [coreQuestion, setCoreQuestion] = useWorkspaceState(draftScope,
    isFreeChat ? activeThread.title : activeTopicMeta.defaultQuestion);
  const [coreScope, setCoreScope] = useWorkspaceState(draftScope,
    isFreeChat ? mountedCollection?.name ?? '' : activeTopicMeta.defaultScope);
  const [coreQuestionEdited, setCoreQuestionEdited] = useWorkspaceState(draftScope, false);
  const [editingQuestion, setEditingQuestion] = useState<boolean>(false);
  const [questionDraft, setQuestionDraft] = useState<string>(
    INITIAL_CORE_QUESTION
  );
  const [scopeDraft, setScopeDraft] = useState<string>(CORE_QUESTION_SCOPE);

  const [subQuestions, setSubQuestions] =
    useWorkspaceState<SubQuestionItem[]>(draftScope, sampleTopic ? SUB_QUESTIONS : SUB_QUESTIONS.filter(q => q.id === 'all'));
  const [editingSubQId, setEditingSubQId] = useState<string | null>(null);
  const [subQDraft, setSubQDraft] = useState<string>('');
  const [addingSubQ, setAddingSubQ] = useState<boolean>(false);
  const [newSubQDraft, setNewSubQDraft] = useState<string>('');

  // Active Sub-question filter
  const [activeSubQuestion, setActiveSubQuestion] = useState<string>('all');
  const [focusedLitNodeId, setFocusedLitNodeId] = useState<string | null>(null);
  const [highlightedCardId, setHighlightedCardId] = useState<string | null>(
    null
  );

  // Lifted Mutable Research Assets State (Human-AI Co-editing)
  const [topicCards, setTopicCards, savedCards] = useWorkspaceState<LiteratureCard[]>(draftScope, initialCards);
  const [litNodes, setLitNodes] = useWorkspaceState<LiteratureGraphNode[]>(draftScope,
    sampleTopic ? INITIAL_LIT_GRAPH_NODES : initialCards.map((card, index) => ({
      id: card.graphNodeId, traceTargetId: card.id, authorsYear: card.authorsYearShort,
      titleShort: card.title, proposition: card.oneLineAnswer, basis: card.basis,
      subQuestions: [], x: 400, y: 100 + 180 * index
    })));
  const [tensionRows, setTensionRows] = useWorkspaceState<TensionRow[]>(draftScope, sampleTopic ? TENSION_MATRIX : []);
  const [extraRefs, setExtraRefs] = useWorkspaceState<Record<string, ReferenceTraceItem>>(draftScope, initialRefs);
  const [stances, setStances] = useWorkspaceState<Record<string, CardStance>>(draftScope,
    Object.fromEntries(initialCards.map(c => [c.id, c.initialStance])));
  const [notesByCard, setNotesByCard] = useWorkspaceState<Record<string, string[]>>(draftScope,
    Object.fromEntries([...initialCards, ...Object.values(initialRefs)].map(c => [c.id, c.initialNotes])));
  const [wikiEntries, setWikiEntries] = useWorkspaceState<WikiEntry[]>(draftScope, sampleTopic ? INITIAL_WIKI_ENTRIES : []);
  const [graphEdges, setGraphEdges] = useWorkspaceState<HeteroGraphEdge[]>(draftScope, sampleTopic ? INITIAL_HETERO_EDGES : []);
  const [depositedAnswers, setDepositedAnswers] = useWorkspaceState<DepositedAnswerCard[]>(draftScope, []);
  const libraryRefs = useMemo(() => ({...EXTRA_TRACE_REFS, ...extraRefs}), [extraRefs]);
  const libraryCards = useMemo(() => Array.from(new Map(
    [...LITERATURE_CARDS, ...Object.values(savedCards).flat(), ...topicCards].map(c => [c.id, c])
  ).values()), [topicCards, savedCards]);
  const album = collections.find(c => c.id === selectedCollectionId);
  const albumRows = useMemo(() => album ? comparisonRows(album, libraryCards, libraryRefs) : [],
    [album, libraryCards, libraryRefs]);
  const inAlbum = activeView === 'collections' && !!album;
  const supplement = useMemo(() => inAlbum
    ? albumRows.filter(row => !topicCards.some(c => c.id === row.id)) : [],
    [inAlbum, albumRows, topicCards]);
  const cards = useMemo(() => supplement.length ? [...topicCards, ...supplement] : topicCards,
    [topicCards, supplement]);

  // Editing a collection-only row should never import the rest of its album.
  function setCards(update: (previous: LiteratureCard[]) => LiteratureCard[]) {
    setTopicCards(previous => {
      const missing = supplement.filter(row => !previous.some(c => c.id === row.id));
      const next = update([...previous, ...missing]);
      return next.filter(row => !missing.includes(row));
    });
  }
  const [timelineActivities, setTimelineActivities] =
    useState<TimelineActivity[]>(TIMELINE_ACTIVITIES);

  const [activeThreadByTopic, setActiveThreadByTopic] = useState<
    Record<string, string>
  >({
    'digital-labor': 'thread-boundary',
    'grassroots-gov': 'thread-gov-1'
  });
  const [expandedTopicTree, setExpandedTopicTree] = useState<
    Record<string, boolean>
  >({
    'digital-labor': true,
    'grassroots-gov': false
  });

  // Free exploration sidebar menu, inline rename, archive popover & promote modal
  const [freeMenuThreadId, setFreeMenuThreadId] = useState<string | null>(null);
  const [freeMoveSubmenuId, setFreeMoveSubmenuId] = useState<string | null>(
    null
  );
  const [renamingThreadId, setRenamingThreadId] = useState<string | null>(null);
  const [renameThreadDraft, setRenameThreadDraft] = useState<string>('');
  const [archiveMenuOpen, setArchiveMenuOpen] = useState<boolean>(false);
  const [mountColMenuOpen, setMountColMenuOpen] = useState<boolean>(false);
  const [promoteModalState, setPromoteModalState] = useState<{
    threadId: string;
    title: string;
    coreQuestion: string;
    scope: string;
    collectionName: string;
    extractedRefs: string[];
    extractedConcepts: string[];
  } | null>(null);
  const archiveMenuRef = useRef<HTMLDivElement>(null);
  const mountColMenuRef = useRef<HTMLDivElement>(null);

  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>(
    {}
  );
  const [promptInput, setPromptInput] = useState<string>('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // @ Mention Popover state
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionStartIdx, setMentionStartIdx] = useState<number>(0);
  const [mentionActiveIdx, setMentionActiveIdx] = useState<number>(0);

  // Preferences Modal (replaces bulky bottom-left memory card)
  const [memoryMuted, setMemoryMuted] = useState<boolean>(false);
  const [prefsModalOpen, setPrefsModalOpen] = useState<boolean>(false);

  // Drawers & Popovers
  const [traceTargetId, setTraceTargetId] = useState<string | null>(null);
  const [traceClaim, setTraceClaim] = useState<string | null>(null);
  const [activeConcept, setActiveConcept] = useState<{
    entry: Omit<WikiEntry, 'id' | 'savedAt'>;
    rect: DOMRect;
  } | null>(null);

  // Immersive PDF Reader Studio Lifted State (persists progress, uploaded PDFs, highlights, Q&A, notes)
  const [readerPaperId, setReaderPaperId] = useWorkspaceState<string>(
    draftScope, sampleTopic ? 'card-chen-2020' : initialCards[0]?.id ?? ''
  );
  const [readerPageByPaper, setReaderPageByPaper] = useState<
    Record<string, number>
  >({
    'card-chen-2020': 118
  });
  const [readerUploadedPdfs, setReaderUploadedPdfs] = useState<
    Record<string, UploadedPdfStoreItem>
  >({});
  const [readerMessagesByPaper, setReaderMessagesByPaper] = useState<
    Record<string, ReaderChatMessage[]>
  >(() => INITIAL_READER_MESSAGES_BY_PAPER);
  const [readerHighlightsByPaper, setReaderHighlightsByPaper] = useState<
    Record<string, ReaderHighlightItem[]>
  >(() => ({
    'card-chen-2020': INITIAL_READER_HIGHLIGHTS
  }));
  const [readerNotesByPaper, setReaderNotesByPaper] = useState<
    Record<string, ReaderNoteCard[]>
  >(() => ({
    'card-chen-2020': INITIAL_READER_NOTES
  }));
  const [readerTargetJump, setReaderTargetJump] =
    useState<ReaderTargetJump | null>(null);
  const [paperOverviews, setPaperOverviews] = useState<
    Record<string, PaperOverviewProfile>
  >(() => INITIAL_PAPER_OVERVIEWS);

  const allCollectionExtraPapers = useMemo(
    () => collections.flatMap((c) => c.extraPapers),
    [collections]
  );

  const freeThreads = useMemo(
    () => threads.filter((t) => t.topicId === null),
    [threads]
  );

  const messages = activeThread?.messages ?? [];

  // Keep chat figures and node selections local to the conversation.
  const chatCards = isFreeChat && !mountedCollection ? libraryCards : cards;
  const [figures, setFigures] = useState<Record<string, ChatFigure>>({});
  const feedRef = useRef<HTMLDivElement>(null);
  const starterOptions = isFreeChat ? FREE_CHAT_STARTERS : sampleTopic ? COLD_START_STARTERS : [];
  const firstComparison = useMemo(() => sampleTopic
    ? comparisonFigure(chatCards.filter(c => ['card-chen-2020','card-rosenblat-2016'].includes(c.id)))
    : undefined, [sampleTopic,chatCards]);
  const figureFor = (id:string) => figures[activeThread.id + ':' + id] ??
    (id === 'msg-2' && activeThread.id === 'thread-boundary' ? firstComparison : undefined);
  const shelf = useReadingShelf(activeThread.id + ':' + draftScope);
  const latestFigure = figureFor(messages.at(-1)?.id ?? '');
  const currentFigure = latestFigure?.paperIds.every(id=>chatCards.some(c=>c.id===id)) ? latestFigure : undefined;
  const setFigure = (id:string, figure:ChatFigure) => {
    const key = activeThread.id + ':' + id;
    setFigures(prev => ({...prev, [key]:figure}));
  };
  const fillPrompt = (text:string) => {
    setMentionQuery(null);
    setPromptInput(text);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      el?.focus();
      el?.setSelectionRange(text.length,text.length);
    });
  };
  useLayoutEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const last = feed.querySelector<HTMLElement>('[data-chat-latest]');
    feed.scrollTop = last ? last.getBoundingClientRect().top - feed.getBoundingClientRect().top + feed.scrollTop - 8 : 0;
  }, [activeThread.id, messages.length, activeView]);


  const mentionOptions: MentionOption[] = useMemo(() => {
    const lenses: MentionOption[] = AGENT_LENSES.map((l) => ({
      id: l.id,
      category: '分析视角',
      label: l.label.replace(/^@/, ''),
      insertText: l.label,
      hint: '调用预设社科分析透镜',
      lensId: l.id
    }));

    // In free chat, expose papers from mounted collection (or all Collections across library)
    const scopedCardIds =
      isFreeChat && mountedCollection
        ? new Set(mountedCollection.cardIds)
        : null;
    const scopedCards = isFreeChat && !scopedCardIds ? libraryCards : cards;
    const scopedExtras = isFreeChat
      ? mountedCollection
        ? mountedCollection.extraPapers.filter(ep => ep.traceTargetId)
        : allCollectionExtraPapers
      : [];

    const papers: MentionOption[] = [
      ...scopedCards.map((c) => ({
        id: c.id,
        category: '核心文献' as const,
        label: c.authorsYearShort,
        insertText: `@${c.authorsYearShort}`,
        hint: c.basis.shortLabel
      })),
      ...scopedExtras.map((ep) => ({
        id: ep.id,
        category: '核心文献' as const,
        label: ep.authorsYearShort,
        insertText: `@${ep.authorsYearShort}`,
        hint: `${ep.journal} · ${ep.method}`
      }))
    ];
    const concepts: MentionOption[] = wikiEntries.slice(0, 8).map((w) => ({
      id: w.id,
      category: '概念锚点',
      label: w.term,
      insertText: `@${w.term}`,
      hint: w.englishName
    }));
    return [...lenses, ...papers, ...concepts];
  }, [
    cards,
    libraryCards,
    wikiEntries,
    isFreeChat,
    mountedCollection,
    allCollectionExtraPapers
  ]);

  const filteredMentions = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.trim().toLowerCase();
    if (!q) return mentionOptions;
    return mentionOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.category.toLowerCase().includes(q) ||
        opt.hint.toLowerCase().includes(q)
    );
  }, [mentionOptions, mentionQuery]);

  useEffect(() => {
    if (mentionActiveIdx >= filteredMentions.length) {
      setMentionActiveIdx(0);
    }
  }, [filteredMentions.length, mentionActiveIdx]);

  useEffect(() => {
    if (!exportMenuOpen && !archiveMenuOpen && !mountColMenuOpen && !freeMenuThreadId)
      return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        exportMenuOpen &&
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
      if (
        archiveMenuOpen &&
        archiveMenuRef.current &&
        !archiveMenuRef.current.contains(e.target as Node)
      ) {
        setArchiveMenuOpen(false);
      }
      if (
        mountColMenuOpen &&
        mountColMenuRef.current &&
        !mountColMenuRef.current.contains(e.target as Node)
      ) {
        setMountColMenuOpen(false);
      }
      if (freeMenuThreadId) {
        const target = e.target as HTMLElement | null;
        if (!target?.closest('[data-free-thread-menu]')) {
          setFreeMenuThreadId(null);
          setFreeMoveSubmenuId(null);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [exportMenuOpen, archiveMenuOpen, mountColMenuOpen, freeMenuThreadId]);

  useEffect(() => {
    if (!isFullscreen) {
      setMiniAgentOpen(false);
      return;
    }
    const handleEscExitFullscreen = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (promoteModalState) {
        setPromoteModalState(null);
        return;
      }
      if (
        traceTargetId ||
        prefsModalOpen ||
        activeConcept ||
        editingQuestion ||
        editingSubQId ||
        addingSubQ
      ) {
        return;
      }
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        activeTag === 'SELECT'
      ) {
        return;
      }
      if (miniAgentOpen) {
        setMiniAgentOpen(false);
        return;
      }
      setCanvasMode('split');
    };
    window.addEventListener('keydown', handleEscExitFullscreen);
    return () => window.removeEventListener('keydown', handleEscExitFullscreen);
  }, [
    isFullscreen,
    miniAgentOpen,
    promoteModalState,
    traceTargetId,
    prefsModalOpen,
    activeConcept,
    editingQuestion,
    editingSubQId,
    addingSubQ
  ]);

  const [sourceWarning, setSourceWarning] = useState('');
  const traceCards = inAlbum ? albumRows : activeView === 'topic-workspace' ? cards : libraryCards;
  const traceRefs = activeView === 'topic-workspace' ? extraRefs : libraryRefs;
  const resolvedTraceCard = useMemo(
    () => traceCards.find((c) => c.id === traceTargetId) ?? null,
    [traceCards, traceTargetId]
  );

  const resolvedExtraRef = useMemo(
    () =>
      traceTargetId && !resolvedTraceCard
        ? traceRefs[traceTargetId] ?? null
        : null,
    [traceTargetId, resolvedTraceCard, traceRefs]
  );

  useLayoutEffect(() => {
    setActiveSubQuestion('all');
    setEditingQuestion(false);
    setEditingSubQId(null);
    setAddingSubQ(false);
    setNewSubQDraft('');
    setFocusedLitNodeId(null);
    setHighlightedCardId(null);
    setActiveConcept(null);
    setTraceTargetId(null);
    setTraceClaim(null);
    setBoundaryOpen(false);
    setSourceWarning('');
    setReaderTargetJump(null);
    setMiniAgentReply(null);
    setMiniAgentInput('');
  }, [draftScope]);

  const handleSelectTopic = (topicId: string) => {
    const targetMeta = topics.find((t) => t.id === topicId);
    if (!targetMeta) return;
    setActiveTopicId(topicId);
    setActiveView('topic-workspace');
    setExpandedTopicTree((prev) => ({ ...prev, [topicId]: true }));
    const preferredThreadId =
      activeThreadByTopic[topicId] ??
      threads.find((t) => t.topicId === topicId)?.id;
    if (preferredThreadId) {
      setSelectedThreadId(preferredThreadId);
    }
    setEditingQuestion(false);
    setActiveSubQuestion('all');
  };

  const handleSelectFreeThread = (threadId: string) => {
    setSelectedThreadId(threadId);
    setActiveView('topic-workspace');
    setFreeMenuThreadId(null);
    setFreeMoveSubmenuId(null);
  };

  const handleSelectThread = (topicId: string, threadId: string) => {
    if (topicId !== activeTopicId) {
      const targetMeta = topics.find((t) => t.id === topicId);
      if (targetMeta) {
        setActiveTopicId(topicId);
        setEditingQuestion(false);
        setActiveSubQuestion('all');
      }
    }
    setExpandedTopicTree((prev) => ({ ...prev, [topicId]: true }));
    setActiveView('topic-workspace');
    setActiveThreadByTopic((prev) => ({ ...prev, [topicId]: threadId }));
    setSelectedThreadId(threadId);
  };

  // Global Unassigned Free Chat Creation (+ 新建对话) or Topic-bound creation
  const handleCreateNewThread = (topicId: string | null = null) => {
    const newId = `thread-${Date.now()}`;
    const newThread: ResearchThread = {
      id: newId,
      topicId,
      mountedCollectionId: null,
      title: topicId === null ? '新研究探索' : '新研究对话',
      updatedAt: '刚刚开启',
      isAutoTitled: false,
      messages: []
    };
    setThreads((prev) => [newThread, ...prev]);
    if (topicId !== null) {
      if (topicId !== activeTopicId) {
        handleSelectTopic(topicId);
      }
      setExpandedTopicTree((prev) => ({ ...prev, [topicId]: true }));
      setActiveThreadByTopic((prev) => ({ ...prev, [topicId]: newId }));
    }
    setSelectedThreadId(newId);
    setActiveView('topic-workspace');
    setCanvasMode('closed');
    setArchiveMenuOpen(false);
    setMountColMenuOpen(false);
  };

  const handleSetThreadMountedCollection = (
    threadId: string,
    collectionId: string | null
  ) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, mountedCollectionId: collectionId } : t
      )
    );
    setMountColMenuOpen(false);
  };

  const handleRenameThread = (threadId: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setRenamingThreadId(null);
      return;
    }
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, title: trimmed, isAutoTitled: true } : t
      )
    );
    setRenamingThreadId(null);
  };

  const handleDeleteFreeThread = (threadId: string) => {
    const remaining = threads.filter((t) => t.id !== threadId);
    setThreads(remaining);
    setFreeMenuThreadId(null);
    setFreeMoveSubmenuId(null);
    if (selectedThreadId === threadId && remaining.length > 0) {
      const next = remaining[0];
      if (next.topicId) handleSelectThread(next.topicId, next.id);
      else setSelectedThreadId(next.id);
    }
  };

  const handleMoveThreadToTopic = (threadId: string, targetTopicId: string) => {
    const targetTopic = topics.find((t) => t.id === targetTopicId);
    const movingThread = threads.find((t) => t.id === threadId);
    if (!targetTopic || !movingThread) return;

    const nowLabel = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const syncMsg: AgentMessage = {
      id: `sync-move-${Date.now()}`,
      role: 'agent',
      timestamp: `刚刚 ${nowLabel}`,
      isSyncNotice: true,
      content: `已将该自由探索对话并入课题「${targetTopic.title}」，自动继承其研究问题中枢、观点图谱与概念操作化词典。`
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              topicId: targetTopicId,
              updatedAt: '刚刚归入课题',
              messages: [...t.messages, syncMsg]
            }
          : t
      )
    );
    setActiveTopicId(targetTopicId);
    setActiveThreadByTopic((prev) => ({ ...prev, [targetTopicId]: threadId }));
    setExpandedTopicTree((prev) => ({ ...prev, [targetTopicId]: true }));
    setSelectedThreadId(threadId);
    setActiveView('topic-workspace');
    setArchiveMenuOpen(false);
    setFreeMenuThreadId(null);
    setFreeMoveSubmenuId(null);

    setTimelineActivities((prev) => [
      {
        id: `act-move-${Date.now()}`,
        timeLabel: '刚刚',
        actionText: `将自由对话「${movingThread.title}」归入课题「${targetTopic.title}」`,
        detail: `共享「${targetTopic.collectionName}」文献库与观点图谱上下文。`,
        targetView: 'panorama',
        topicTitle: targetTopic.title,
        targetTopicId: targetTopic.id,
        threadTitle: movingThread.title,
        targetThreadId: threadId
      },
      ...prev
    ]);
  };

  const handleOpenPromoteModal = (threadId: string) => {
    const target = threads.find((t) => t.id === threadId);
    if (!target) return;

    const allText = target.messages.map((m) => m.content).join('\n');
    const firstUserMsg =
      target.messages.find((m) => m.role === 'user')?.content || '';
    const mountedCol = target.mountedCollectionId
      ? collections.find((c) => c.id === target.mountedCollectionId)
      : null;

    let synthesizedQuestion = '';
    if (allText.includes('算法公平') || allText.includes('算法伦理')) {
      synthesizedQuestion =
        '技术层面的形式算法公平指标如何与劳动组织中介及制度性风险分配产生结构性张力？';
    } else if (allText.includes('交互项') || allText.includes('调节效应')) {
      synthesizedQuestion =
        '商圈订单密度与组织中介强度如何调节平台算法控制对劳动者超时焦虑的边际效应？';
    } else if (firstUserMsg.trim()) {
      const cleaned = firstUserMsg.trim().replace(/[？?。！!]$/, '');
      synthesizedQuestion = `${cleaned.slice(0, 68)}${cleaned.length > 68 ? '…' : ''}？`;
    } else {
      synthesizedQuestion = `围绕「${target.title}」的核心解释机制、制度边界与经验张力如何建构？`;
    }

    const extractedRefs = [
      ...libraryCards
        .filter(
          (c) =>
            allText.includes(c.authorsYearShort) ||
            allText.includes(c.authors.split('、')[0]) ||
            allText.includes(c.title.slice(0, 4))
        )
        .map((c) => c.authorsYearShort),
      ...allCollectionExtraPapers
        .filter(
          (ep) =>
            allText.includes(ep.authorsYearShort) ||
            allText.includes(ep.title.slice(0, 8))
        )
        .map((ep) => ep.authorsYearShort)
    ];

    const extractedConcepts = Array.from(
      new Set([
        ...target.messages
          .map((m) => m.depositable?.conceptTerm)
          .filter((v): v is string => Boolean(v)),
        ...wikiEntries
          .filter((w) => allText.includes(w.term))
          .map((w) => w.term)
      ])
    );

    const suggestedTitle =
      target.title === '新研究探索' && firstUserMsg
        ? firstUserMsg.replace(/[？?。！!]/g, '').slice(0, 14)
        : target.title;

    setPromoteModalState({
      threadId: target.id,
      title: suggestedTitle,
      coreQuestion: synthesizedQuestion,
      scope: mountedCol
        ? `研究边界：聚焦「${mountedCol.name}」核心语料与跨情境制度比较`
        : '研究边界：由自由探索对话升格初始化，支持在画布中继续精修时空与制度前提',
      collectionName:
        mountedCol?.name || '暂未挂载文献集',
      extractedRefs: Array.from(new Set(extractedRefs)),
      extractedConcepts:
        extractedConcepts.length > 0 ? extractedConcepts : ['制度边界锚点']
    });
    setArchiveMenuOpen(false);
    setFreeMenuThreadId(null);
    setFreeMoveSubmenuId(null);
  };

  const handleConfirmPromoteThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteModalState || !promoteModalState.title.trim()) return;

    const { threadId, title, coreQuestion: q, scope, collectionName, extractedConcepts } =
      promoteModalState;
    const promotingThread = threads.find((t) => t.id === threadId);
    if (!promotingThread) return;

    const newTopicId = `topic-${Date.now()}`;
    const matchedCollection = collections.find((c) => c.name === collectionName);
    const newTopic: TopicConfig = {
      id: newTopicId,
      title: title.trim(),
      defaultQuestion: q.trim(),
      defaultScope: scope.trim(),
      collectionName,
      paperCount: matchedCollection?.paperCount ?? 0
    };

    const nowLabel = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const syncMsg: AgentMessage = {
      id: `sync-promote-${Date.now()}`,
      role: 'agent',
      timestamp: `刚刚 ${nowLabel}`,
      isSyncNotice: true,
      content: `已由自由探索升格为正式研究课题「${newTopic.title}」，自动提炼核心研究问题并初始化研究画布资产。`
    };

    // Seed any depositable insights & concepts discussed in the thread into the new topic canvas
    const threadDepositables = promotingThread.messages
      .map((m) => m.depositable)
      .filter((d): d is NonNullable<AgentMessage['depositable']> => Boolean(d));

    if (threadDepositables.length > 0) {
      setDepositedAnswers((prev) => [
        ...threadDepositables.map((d, idx) => ({
          id: `dep-promote-${Date.now()}-${idx}`,
          title: d.cardTitle,
          answer: d.cardAnswer,
          subQuestion: 'all',
          createdAt: '由自由探索升格自动初始化'
        })),
        ...prev
      ], newTopicId, []);

      threadDepositables.forEach((d, idx) => {
        if (threadDepositables.findIndex(item => item.conceptTerm === d.conceptTerm) === idx) {
          const newEntry: WikiEntry = {
            id: `w-promote-${Date.now()}-${idx}`,
            term: d.conceptTerm,
            englishName: 'Promoted Exploratory Construct',
            origin: `课题升格 · ${newTopic.title}`,
            scholars: '研究者自由探索提炼',
            definition: d.conceptDef,
            operationalizationSummary: '待在概念图谱与词典中进一步完善操作化测量题项。',
            relevance: `从自由探索对话「${promotingThread.title}」升格沉淀。`,
            linkedSourceTitle: newTopic.title,
            savedAt: '刚刚升格初始化',
            subQuestions: ['q1'],
            graphPosition: { x: 920, y: 150 + idx * 130 },
            humanEdited: true
          };
          setWikiEntries((prev) => [newEntry, ...prev], newTopicId, []);
        }
      });
    }

    setTopics((prev) => [newTopic, ...prev]);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              topicId: newTopicId,
              updatedAt: '刚刚升格课题',
              messages: [...t.messages, syncMsg]
            }
          : t
      )
    );
    setActiveTopicId(newTopicId);
    setActiveThreadByTopic((prev) => ({ ...prev, [newTopicId]: threadId }));
    setExpandedTopicTree((prev) => ({ ...prev, [newTopicId]: true }));
    setSelectedThreadId(threadId);
    setEditingQuestion(false);
    setActiveSubQuestion('all');
    setWorkspaceView('panorama');
    setCanvasMode('split');
    setActiveView('topic-workspace');
    setPromoteModalState(null);

    setTimelineActivities((prev) => [
      {
        id: `act-promote-${Date.now()}`,
        timeLabel: '刚刚',
        actionText: `将自由对话「${promotingThread.title}」升格为研究课题「${newTopic.title}」`,
        detail: `核心问题：${newTopic.defaultQuestion}（提取概念：${extractedConcepts.join('、')}）`,
        targetView: 'panorama',
        topicTitle: newTopic.title,
        targetTopicId: newTopicId,
        threadTitle: promotingThread.title,
        targetThreadId: threadId
      },
      ...prev
    ]);
  };

  const handleCreateTopic = (payload: {
    title: string;
    defaultQuestion: string;
    defaultScope: string;
    collectionName: string;
  }) => {
    const newTopicId = `topic-${Date.now()}`;
    const newThreadId = `thread-${Date.now() + 1}`;
    const matchedCollection = collections.find(
      (c) => c.name === payload.collectionName
    );
    const newTopic: TopicConfig = {
      id: newTopicId,
      title: payload.title,
      defaultQuestion: payload.defaultQuestion,
      defaultScope: payload.defaultScope,
      collectionName: payload.collectionName,
      paperCount: matchedCollection?.paperCount ?? 0
    };
    const starterThread: ResearchThread = {
      id: newThreadId,
      topicId: newTopicId,
      title: '新研究对话',
      updatedAt: '刚刚创建',
      isAutoTitled: false,
      messages: []
    };

    setTopics((prev) => [newTopic, ...prev]);
    setThreads((prev) => [starterThread, ...prev]);
    setActiveTopicId(newTopicId);
    setActiveThreadByTopic((prev) => ({ ...prev, [newTopicId]: newThreadId }));
    setSelectedThreadId(newThreadId);
    setExpandedTopicTree((prev) => ({ ...prev, [newTopicId]: true }));
    setEditingQuestion(false);
    setActiveSubQuestion('all');
    setWorkspaceView('panorama');
    setCanvasMode('closed');
    setActiveView('topic-workspace');
    setTimelineActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        timeLabel: '刚刚',
        actionText: `创建新研究课题「${payload.title}」`,
        detail: `挂载「${payload.collectionName}」，并开启独立研读线程。`,
        targetView: 'panorama',
        topicTitle: payload.title,
        targetTopicId: newTopicId,
        threadTitle: '新研究对话',
        targetThreadId: newThreadId
      },
      ...prev
    ]);
  };

  const handleCreateCollection = (payload: {
    name: string;
    scope: 'private' | 'shared';
    description: string;
    linkedTopicId: string;
  }) => {
    const linkedTopic = topics.find((t) => t.id === payload.linkedTopicId);
    const newCol: CollectionAlbum = {
      id: `col-${Date.now()}`,
      name: payload.name,
      scope: payload.scope,
      ownerLabel:
        payload.scope === 'private'
          ? '个人 Zotero 同步库'
          : '团队共享库 · 协作成员',
      description: payload.description,
      paperCount: 0,
      updatedAt: '刚刚创建',
      linkedTopicId: payload.linkedTopicId,
      linkedTopicTitle: linkedTopic?.title || activeTopicMeta.title,
      cardIds: [],
      extraPapers: []
    };
    setCollections((prev) => [newCol, ...prev]);
  };

  const handleOpenCollections = (collectionId?: string | null) => {
    const next = collections.find(c => c.id === collectionId);
    if (next && next.linkedTopicId !== draftScope) handleSelectTopic(next.linkedTopicId);
    if (next?.id !== selectedCollectionId) setReadingLink(null);
    setSelectedCollectionId(next?.id ?? null);
    setActiveView('collections');
  };

  const openComparison = () => {
    const current = album?.linkedTopicId === draftScope ? album : scopeCollection;
    handleOpenCollections(current?.id ?? collections.find(c => c.linkedTopicId === draftScope)?.id);
  };

  function removeFromAlbum(id: string) {
    setCollections(previous => previous.map(c => c.id !== selectedCollectionId ? c : {
      ...c,
      cardIds: c.cardIds.filter(key => key !== id),
      extraPapers: c.extraPapers.filter(p => (p.traceTargetId || p.id) !== id),
      paperCount: Math.max(0, c.paperCount - 1)
    }));
  }

  const handleOpenTraceDrawer = (targetId: string, contextClaim?: string) => {
    if (!traceCards.some(c => c.id === targetId) && !traceRefs[targetId]) {
      setSourceWarning('当前材料中找不到这条引用，请重新关联文献。');
      return;
    }
    setSourceWarning('');
    setTraceTargetId(targetId);
    setTraceClaim(contextClaim ?? null);
  };

  const openReader = () => {
    if (readerPaperId || cards.length) {
      if (!readerPaperId) setReaderPaperId(cards[0].id);
      setReaderTargetJump(null);
      setActiveView('reader');
    } else {
      handleOpenCollections(scopeCollection?.id);
    }
  };

  const handleOpenInReadingSpace = (
    targetId: string,
    pageNumber?: number,
    quoteHint?: string,
    options?: { targetTab?: 'overview' | 'pdf'; focusQa?: boolean }
  ) => {
    const isKnownPaper =
      Boolean(BUILTIN_READER_PAPERS[targetId]) ||
      Boolean(readerUploadedPdfs[targetId]) ||
      Boolean(paperOverviews[targetId]) ||
      traceCards.some((c) => c.id === targetId) ||
      Boolean(traceRefs[targetId]) ||
      allCollectionExtraPapers.some(
        (ep) => ep.id === targetId || ep.traceTargetId === targetId
      );

    if (!isKnownPaper) {
      setSourceWarning('未找到对应文献，无法打开精读。');
      return;
    }
    setSourceWarning('');
    const resolvedPaperId = allCollectionExtraPapers.find(ep => ep.id === targetId)?.traceTargetId ?? targetId;

    setTraceTargetId(null);
    setTraceClaim(null);
    setReaderPaperId(resolvedPaperId);
    setActiveView('reader');
    setReaderTargetJump({
      paperId: resolvedPaperId,
      pageNumber:
        pageNumber ??
        BUILTIN_READER_PAPERS[resolvedPaperId]?.defaultStartPage ??
        readerUploadedPdfs[resolvedPaperId]?.doc.defaultStartPage ??
        1,
      quoteHint,
      targetTab: options?.targetTab ?? 'pdf',
      focusQaInput: options?.focusQa,
      requestId: Date.now()
    });
  };

  const handleUpdatePaperOverview = (
    paperId: string,
    updated: PaperOverviewProfile,
    editSummary: string
  ) => {
    setPaperOverviews((prev) => ({ ...prev, [paperId]: updated }));

    // Sync first conclusion back if matching a core LiteratureCard
    const matchedCard = cards.find((c) => c.id === paperId);
    if (matchedCard && updated.conclusionsAndBoundaries[0]?.text) {
      const cleanConclusion = updated.conclusionsAndBoundaries[0].text.replace(
        /^核心结论[:：]\s*/,
        ''
      );
      setCards((prev) =>
        prev.map((c) =>
          c.id === paperId
            ? {
                ...c,
                oneLineAnswer: cleanConclusion,
                basis: {
                  ...c.basis,
                  field: updated.fieldAnchor
                },
                humanEdited: true
              }
            : c
        )
      );
    }

    pushSyncNotice(editSummary);
  };

  const handleAddPaperToTopicGraph = (profile: PaperOverviewProfile) => {
    const existing = litNodes.find(
      (n) =>
        n.traceTargetId === profile.paperId ||
        n.authorsYear === profile.authorsDisplay ||
        profile.title.includes(n.titleShort)
    );

    if (existing) {
      setActiveView('topic-workspace');
      openCanvasTo('graph');
      setFocusedLitNodeId(existing.id);
      setTimeout(() => {
        setFocusedLitNodeId((curr) => (curr === existing.id ? null : curr));
      }, 3200);
      return;
    }

    const newNodeId = `lit-${Date.now()}`;
    const count = litNodes.length;
    const newNode: LiteratureGraphNode = {
      id: newNodeId,
      traceTargetId: profile.paperId,
      authorsYear: profile.authorsDisplay,
      titleShort:
        profile.title.length > 16
          ? `${profile.title.slice(0, 16)}…`
          : profile.title,
      proposition:
        profile.conclusionsAndBoundaries[0]?.text ||
        profile.abstractZh.slice(0, 90),
      basis: {
        field: profile.fieldAnchor,
        method: profile.methodSummary,
        theory:
          profile.theoreticalPremises[0]?.text.slice(0, 26) || '社科经验脉络',
        coreConcept:
          profile.operationalizationMetrics[0]?.indicator || '核心构念',
        shortLabel: `${profile.fieldAnchor.slice(0, 12)} · ${profile.methodSummary.slice(0, 12)}`
      },
      subQuestions: ['q1', 'q2'],
      x: 420 + (count % 2) * 160,
      y: 220 + (count % 3) * 145,
      humanEdited: true
    };
    setLitNodes((prev) => [...prev, newNode]);
    setTimelineActivities((prev) => [
      {
        id: `act-ov-graph-${Date.now()}`,
        timeLabel: '刚刚',
        actionText: `将《${profile.authorsDisplay}》加入「${activeTopicMeta.title}」观点图谱`,
        detail: profile.fieldAnchor,
        targetView: 'graph',
        topicTitle: activeTopicMeta.title,
        targetTopicId: activeTopicMeta.id
      },
      ...prev
    ]);
    pushSyncNotice(`文献节点《${profile.authorsDisplay}》已加入观点图谱`);
  };

  const handlePushCollectionPaperToTopic = (payload: {
    paperId: string;
    title: string;
    authorsYearShort: string;
    summary: string;
    topicId: string;
  }) => {
    const targetTopic = topics.find(t => t.id === payload.topicId);
    if (!targetTopic) return;
    setDepositedAnswers((prev) => [
      {
        id: `dep-col-${Date.now()}`,
        title: `文献库推送：《${payload.authorsYearShort}》`,
        answer: `${payload.title} —— ${payload.summary}`,
        subQuestion: targetTopic.id === draftScope ? activeSubQuestion : 'all',
        createdAt: '刚刚从 Collections 推送'
      },
      ...prev
    ], targetTopic.id, []);
    setTimelineActivities((prev) => [
      {
        id: `act-col-push-${Date.now()}`,
        timeLabel: '刚刚',
        actionText: `从文献库推送《${payload.authorsYearShort}》至课题「${targetTopic.title}」`,
        detail: payload.summary,
        targetView: 'panorama',
        topicTitle: targetTopic.title,
        targetTopicId: targetTopic.id
      },
      ...prev
    ]);
    pushSyncNotice('从文献库推送《' + payload.authorsYearShort + '》至课题画布',
      activeThreadByTopic[targetTopic.id]);
  };

  const handleReaderSyncToGraph = (payload: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
    sourcePaperTitle: string;
    pageNumber: number;
  }) => {
    handleCreateConceptAnchor({
      term: payload.term,
      englishName: payload.englishName,
      definition: payload.definition,
      operationalizationSummary: payload.operationalizationSummary,
      linkedLitNodeId: litNodes[0]?.id || 'lit-chen',
      relation: '概念拆分',
      basisMicroNote: `精读溯源：p.${payload.pageNumber}（${payload.sourcePaperTitle.slice(0, 14)}）`
    });
    setTimelineActivities((prev) => [
      {
        id: `act-reader-graph-${Date.now()}`,
        timeLabel: '刚刚',
        actionText: `从原文精读推送概念锚点「${payload.term}」至观点图谱`,
        detail: `${payload.definition.slice(0, 80)}（p.${payload.pageNumber}）`,
        targetView: 'graph',
        topicTitle: activeTopicMeta.title,
        targetTopicId: activeTopicMeta.id
      },
      ...prev
    ]);
  };

  const handleReaderSyncToDictionary = (payload: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
    sourcePaperTitle: string;
    pageNumber: number;
  }) => {
    handleCreateWikiEntry({
      term: payload.term,
      englishName: payload.englishName,
      origin: `原文精读 · p.${payload.pageNumber}`,
      scholars: payload.sourcePaperTitle.slice(0, 20),
      definition: payload.definition,
      operationalizationSummary: payload.operationalizationSummary,
      relevance: `沉淀自《${payload.sourcePaperTitle}》第 ${payload.pageNumber} 页精读批注`
    });
    setTimelineActivities((prev) => [
      {
        id: `act-reader-dict-${Date.now()}`,
        timeLabel: '刚刚',
        actionText: `精读词条「${payload.term}」存入概念操作化词典`,
        detail: `${payload.operationalizationSummary}（p.${payload.pageNumber}）`,
        targetView: 'graph',
        topicTitle: activeTopicMeta.title,
        targetTopicId: activeTopicMeta.id
      },
      ...prev
    ]);
  };

  const handleReaderPushInsightsToTopic = (payload: {
    paperId: string;
    paperTitle: string;
    summary: string;
  }) => {
    setDepositedAnswers((prev) => [
      {
        id: `dep-reader-${Date.now()}`,
        title: `精读沉淀：《${payload.paperTitle.slice(0, 18)}》`,
        answer: payload.summary,
        subQuestion: activeSubQuestion,
        createdAt: '刚刚从精读空间推送'
      },
      ...prev
    ]);
    setTimelineActivities((prev) => [
      {
        id: `act-reader-push-${Date.now()}`,
        timeLabel: '刚刚',
        actionText: `推送《${payload.paperTitle.slice(0, 16)}》精读批注至研究画布`,
        detail: payload.summary,
        targetView: 'panorama',
        topicTitle: activeTopicMeta.title,
        targetTopicId: activeTopicMeta.id
      },
      ...prev
    ]);
    pushSyncNotice(`《${payload.paperTitle}》精读批注与溯源证据`);
  };

  const handleEnterTopicWorkbench = (topicId?: string) => {
    if (topicId && topicId !== draftScope) {
      handleSelectTopic(topicId);
    } else {
      setActiveView('topic-workspace');
    }
  };

  const handleSetStance = (cardId: string, stance: CardStance) => {
    setStances((prev) => ({ ...prev, [cardId]: stance }));
  };

  const handleAddNote = (targetId: string, note: string) => {
    setNotesByCard((prev) => ({
      ...prev,
      [targetId]: [...(prev[targetId] || []), note]
    }));
  };

  const handleUpdateNote = (
    targetId: string,
    idx: number,
    updatedText: string
  ) => {
    setNotesByCard((prev) => ({
      ...prev,
      [targetId]: (prev[targetId] || []).map((item, i) =>
        i === idx ? updatedText : item
      )
    }));
  };

  const handleDeleteNote = (targetId: string, idx: number) => {
    setNotesByCard((prev) => ({
      ...prev,
      [targetId]: (prev[targetId] || []).filter((_, i) => i !== idx)
    }));
  };

  const pushSyncNotice = (summary: string, targetThreadId = activeThread?.id) => {
    if (!targetThreadId) return;
    const noticeText = `已同步您对${summary}的手动修订，后续对话推理与综述生成将严格沿用该锁定版本。`;
    const nowLabel = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== targetThreadId) return t;
        const lastMsg = t.messages[t.messages.length - 1];
        if (lastMsg?.isSyncNotice && lastMsg.content === noticeText) {
          return t;
        }
        return {
          ...t,
          updatedAt: '刚刚同步',
          messages: [
            ...t.messages,
            {
              id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              role: 'agent',
              timestamp: nowLabel,
              content: noticeText,
              isSyncNotice: true
            }
          ]
        };
      })
    );
  };

  const handleInspectConcept = (term: string, rect: DOMRect) => {
    const fromWiki = wikiEntries.find((w) => w.term === term);
    const fromGlossary = sampleTopic ? CONCEPT_GLOSSARY[term] : undefined;
    const resolved = fromWiki || fromGlossary;
    if (!resolved) return;
    setActiveConcept({ entry: resolved, rect });
  };

  const handleSaveToWiki = (concept: Omit<WikiEntry, 'id' | 'savedAt'>) => {
    setWikiEntries((prev) => {
      if (prev.some((w) => w.term === concept.term)) return prev;
      return [
        {
          id: `w-${Date.now()}`,
          ...concept,
          savedAt: '刚刚存入'
        },
        ...prev
      ];
    });
  };

  const handleUpdateWikiEntry = (
    id: string,
    updates: Partial<WikiEntry>,
    syncSummary: string
  ) => {
    setWikiEntries((prev) =>
      prev.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              ...updates,
              savedAt: '刚刚修订',
              humanEdited: true
            }
          : entry
      )
    );
    pushSyncNotice(syncSummary);
  };

  const handleCreateWikiEntry = (payload: {
    term: string;
    englishName: string;
    origin: string;
    scholars: string;
    definition: string;
    operationalizationSummary: string;
    relevance: string;
  }) => {
    const newEntry: WikiEntry = {
      id: `w-${Date.now()}`,
      ...payload,
      linkedSourceTitle: '概念操作化词典手动建档',
      savedAt: '刚刚新建',
      subQuestions: ['q1', 'q2'],
      humanEdited: true
    };
    setWikiEntries((prev) => [newEntry, ...prev]);
    pushSyncNotice(`新增概念词条「${payload.term}」`);
  };

  const handleUpdateConceptFromPopover = (
    term: string,
    updates: {
      definition: string;
      operationalizationSummary: string;
      relevance: string;
    }
  ) => {
    const existing = wikiEntries.find((w) => w.term === term);
    if (existing) {
      setWikiEntries((prev) =>
        prev.map((entry) =>
          entry.id === existing.id
            ? { ...entry, ...updates, savedAt: '刚刚修订', humanEdited: true }
            : entry
        )
      );
    } else if (CONCEPT_GLOSSARY[term]) {
      const base = CONCEPT_GLOSSARY[term];
      setWikiEntries((prev) => [
        {
          id: `w-${Date.now()}`,
          ...base,
          ...updates,
          savedAt: '刚刚修订',
          humanEdited: true
        },
        ...prev
      ]);
    }
    setActiveConcept((prev) =>
      prev
        ? {
            ...prev,
            entry: {
              ...prev.entry,
              ...updates,
              humanEdited: true
            }
          }
        : null
    );
    pushSyncNotice(`概念「${term}」的界定与操作化摘要`);
  };

  // Graph Concept & Literature Node Handlers
  const handleUpdateConcept = (
    id: string,
    updates: {
      term?: string;
      definition: string;
      operationalizationSummary: string;
    }
  ) => {
    const target = wikiEntries.find((w) => w.id === id);
    const nextTerm = updates.term?.trim() || target?.term || '概念';
    setWikiEntries((prev) =>
      prev.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              term: nextTerm,
              definition: updates.definition,
              operationalizationSummary: updates.operationalizationSummary,
              savedAt: '刚刚修订',
              humanEdited: true
            }
          : entry
      )
    );
    pushSyncNotice(`图谱概念「${nextTerm}」`);
  };

  const handleMoveConceptNode = (id: string, x: number, y: number) => {
    setWikiEntries((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, graphPosition: { x, y } } : entry
      )
    );
  };

  const handleCreateConceptAnchor = (payload: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
    linkedLitNodeId: string;
    relation: GraphRelationType;
    basisMicroNote: string;
  }) => {
    const newId = `w-${Date.now()}`;
    const linkedLit = litNodes.find((n) => n.id === payload.linkedLitNodeId);
    const graphConceptCount = wikiEntries.filter((w) => !!w.graphPosition).length;

    const newEntry: WikiEntry = {
      id: newId,
      term: payload.term,
      englishName: payload.englishName,
      origin: linkedLit ? `${linkedLit.authorsYear} 图谱锚定` : '图谱新建构念',
      scholars: linkedLit ? linkedLit.authorsYear : '研究者自建',
      definition: payload.definition,
      operationalizationSummary: payload.operationalizationSummary,
      relevance: '由观点图谱新建并双向沉淀至概念操作化词典。',
      linkedSourceTitle: linkedLit ? linkedLit.titleShort : '观点图谱概念锚点',
      savedAt: '刚刚新建',
      subQuestions: linkedLit ? linkedLit.subQuestions : ['q1', 'q2', 'q3'],
      graphPosition: {
        x: 920 + ((graphConceptCount % 2) * 35 - 15),
        y: 120 + (graphConceptCount % 2) * 140
      },
      humanEdited: true
    };

    const newEdge: HeteroGraphEdge = {
      id: `he-${Date.now()}`,
      fromType: 'literature',
      fromId: payload.linkedLitNodeId,
      toType: 'concept',
      toId: newId,
      relation: payload.relation,
      basisMicroNote: payload.basisMicroNote,
      focusCategory: 'backbone',
      humanEdited: true
    };

    setWikiEntries((prev) => [...prev, newEntry]);
    setGraphEdges((prev) => [...prev, newEdge]);
    pushSyncNotice(`图谱新建概念锚点「${payload.term}」`);
  };

  const handleUpdateLitNode = (
    id: string,
    updates: {
      titleShort?: string;
      proposition?: string;
      field?: string;
      method?: string;
      theory?: string;
    }
  ) => {
    const target = litNodes.find((n) => n.id === id);
    setLitNodes((prev) =>
      prev.map((node) =>
        node.id === id
          ? {
              ...node,
              titleShort: updates.titleShort ?? node.titleShort,
              proposition: updates.proposition ?? node.proposition,
              basis: {
                ...node.basis,
                field: updates.field ?? node.basis.field,
                method: updates.method ?? node.basis.method,
                theory: updates.theory ?? node.basis.theory
              },
              humanEdited: true
            }
          : node
      )
    );
    pushSyncNotice(`图谱文献节点「${target?.authorsYear || id}」`);
  };

  const handleMoveLitNode = (id: string, x: number, y: number) => {
    setLitNodes((prev) =>
      prev.map((node) => (node.id === id ? { ...node, x, y } : node))
    );
  };

  const handleCreateLitNode = (payload: {
    authorsYear: string;
    titleShort: string;
    proposition: string;
    field: string;
    method: string;
    theory: string;
    linkedConceptId?: string;
  }) => {
    const newId = `lit-${Date.now()}`;
    const count = litNodes.length;
    const newNode: LiteratureGraphNode = {
      id: newId,
      traceTargetId: '',
      authorsYear: payload.authorsYear,
      titleShort: payload.titleShort,
      proposition: payload.proposition,
      basis: {
        field: payload.field,
        method: payload.method,
        theory: payload.theory,
        coreConcept: '研究者新增',
        shortLabel: `${payload.field} · ${payload.method}`
      },
      subQuestions: ['q1', 'q2'],
      x: 420 + (count % 2) * 140,
      y: 220 + (count % 3) * 155,
      humanEdited: true
    };
    setLitNodes((prev) => [...prev, newNode]);

    if (payload.linkedConceptId) {
      const edgeId = `he-${Date.now() + 1}`;
      setGraphEdges((prev) => [
        ...prev,
        {
          id: edgeId,
          fromType: 'literature',
          fromId: newId,
          toType: 'concept',
          toId: payload.linkedConceptId!,
          relation: '理论修正',
          basisMicroNote: `${payload.field} · ${payload.method}`,
          focusCategory: 'backbone',
          humanEdited: true
        }
      ]);
    }
    pushSyncNotice(`图谱新增文献节点「${payload.authorsYear}」`);
  };

  const handleUpdateEdge = (
    edgeId: string,
    updates: { relation: GraphRelationType; basisMicroNote: string }
  ) => {
    setGraphEdges((prev) =>
      prev.map((e) =>
        e.id === edgeId
          ? {
              ...e,
              relation: updates.relation,
              basisMicroNote: updates.basisMicroNote,
              humanEdited: true
            }
          : e
      )
    );
    pushSyncNotice(`图谱关系连线（${updates.relation}）`);
  };

  const handleCreateEdge = (payload: {
    fromType: 'question' | 'literature' | 'concept';
    fromId: string;
    toType: 'literature' | 'concept';
    toId: string;
    relation: GraphRelationType;
    basisMicroNote: string;
  }): string => {
    const newId = `he-${Date.now()}`;
    const newEdge: HeteroGraphEdge = {
      id: newId,
      ...payload,
      focusCategory:
        payload.relation === '经验反驳' || payload.relation === '条件性成立'
          ? 'conflict'
          : 'backbone',
      humanEdited: true
    };
    setGraphEdges((prev) => [...prev, newEdge]);
    pushSyncNotice(`图谱新增「${payload.relation}」关系连线`);
    return newId;
  };

  const handleDeleteEdge = (edgeId: string) => {
    setGraphEdges((prev) => prev.filter((e) => e.id !== edgeId));
    pushSyncNotice('删除图谱关系连线');
  };

  // Panorama Card Handlers
  const handleUpdateCard = (
    cardId: string,
    updater: (prev: LiteratureCard) => LiteratureCard,
    syncSummary: string
  ) => {
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? updater(c) : c))
    );
    pushSyncNotice(syncSummary);
  };

  const handleCreateCard = (payload: {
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
  }) => {
    const newId = `card-custom-${Date.now()}`;
    const newCard: LiteratureCard = {
      id: newId,
      citationIndex: cards.length + 1,
      title: payload.title,
      authors: payload.authors,
      authorsYearShort: `${payload.authors.split('、')[0]}, ${payload.year}`,
      journal: payload.journal,
      year: payload.year,
      pages: payload.pages,
      explanationPath: payload.explanationPath,
      subQuestions:
        inAlbum || activeSubQuestion === 'all' ? [] : [activeSubQuestion],
      oneLineAnswer: payload.oneLineAnswer,
      crossContextWarning: payload.crossContextWarning,
      graphNodeId: 'lit-' + newId,
      basis: {
        field: payload.field,
        method: payload.method,
        theory: '研究者手动建档理论预设',
        coreConcept: payload.coreConcept,
        shortLabel: `${payload.field} · ${payload.method}`
      },
      coreQuestion: [{ text: payload.oneLineAnswer }],
      theoryPerspective: [{ text: '由研究者在问题全景中手动新增补充。' }],
      institutionalBoundary: [
        {
          text:
            payload.crossContextWarning ||
            `经验场域限定为：${payload.field}。`
        }
      ],
      coreFindings: [{ text: payload.oneLineAnswer }],
      sourceExcerpt: {
        page: payload.pages,
        precisePage: payload.pages.split(',')[0],
        quote: '暂无原文，仅有研究者摘要。',
        contextNote:
          payload.crossContextWarning ||
          `方法与场域基石：${payload.field} · ${payload.method}`
      },
      operationalization: [
        {
          indicator: payload.coreConcept,
          measurement: `${payload.method}（${payload.field}）`
        }
      ],
      synthesisSentence: payload.oneLineAnswer,
      initialStance: 'neutral',
      initialNotes: [],
      humanEdited: true
    };
    const targetAlbum = inAlbum ? selectedCollectionId : scopeCollection?.id;
    if (targetAlbum) setCollections(previous => previous.map(c => c.id !== targetAlbum ? c : {
      ...c, cardIds: [...c.cardIds, newId], paperCount: c.paperCount + 1
    }));
    setCards((prev) => [...prev, newCard]);
    setLitNodes(prev => [...prev, {
      id: newCard.graphNodeId, traceTargetId: newCard.id, authorsYear: newCard.authorsYearShort,
      titleShort: newCard.title, proposition: newCard.oneLineAnswer, basis: newCard.basis,
      subQuestions: newCard.subQuestions, x: 400, y: 100 + 180 * prev.length
    }]);
    setStances((prev) => ({ ...prev, [newId]: 'neutral' }));
    setNotesByCard((prev) => ({ ...prev, [newId]: [] }));
    pushSyncNotice(`新增文献回答卡「${newCard.authorsYearShort}」`);
  };

  const handleDeleteCard = (cardId: string) => {
    const target = cards.find((c) => c.id === cardId);
    setCards((prev) => prev.filter((c) => c.id !== cardId));
    const removedNodes = new Set(litNodes.filter(n => n.traceTargetId === cardId).map(n => n.id));
    setLitNodes(prev => prev.filter(node => !removedNodes.has(node.id)));
    setGraphEdges(prev => prev.filter(edge => !removedNodes.has(edge.fromId) && !removedNodes.has(edge.toId)));
    pushSyncNotice(`移除文献回答卡「${target?.authorsYearShort || cardId}」`);
  };

  const handleMoveCardPath = (
    cardId: string,
    newPathId: ExplanationPathId
  ) => {
    const target = cards.find((c) => c.id === cardId);
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? { ...c, explanationPath: newPathId, humanEdited: true }
          : c
      )
    );
    pushSyncNotice(`文献「${target?.authorsYearShort || cardId}」的解释路径归类`);
  };

  // Tension Matrix Handlers
  const handleUpdateTensionRow = (
    rowId: string,
    updater: (prev: TensionRow) => TensionRow,
    syncSummary: string
  ) => {
    setTensionRows((prev) =>
      prev.map((r) => (r.id === rowId ? updater(r) : r))
    );
    pushSyncNotice(syncSummary);
  };

  const handleCreateTensionRow = (
    payload: Omit<TensionRow, 'id' | 'humanEdited'>
  ) => {
    const newRow: TensionRow = {
      id: `t-${Date.now()}`,
      ...payload,
      humanEdited: true
    };
    setTensionRows((prev) => [...prev, newRow]);
    pushSyncNotice(`新增张力比较维度「${payload.dimension}」`);
  };

  const handleDeleteTensionRow = (rowId: string) => {
    const target = tensionRows.find((r) => r.id === rowId);
    setTensionRows((prev) => prev.filter((r) => r.id !== rowId));
    pushSyncNotice(`删除张力比较维度「${target?.dimension || rowId}」`);
  };

  // TraceDrawer Basis / Boundary / Metric / Translation Handlers
  const handleUpdateTraceBasis = (
    targetId: string,
    field: 'field' | 'method' | 'theory',
    value: string
  ) => {
    const isCard = cards.some((c) => c.id === targetId);
    if (isCard) {
      const target = cards.find((c) => c.id === targetId);
      setCards((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                basis: {
                  ...c.basis,
                  [field]: value,
                  shortLabel:
                    field === 'field'
                      ? `${value} · ${c.basis.method}`
                      : field === 'method'
                        ? `${c.basis.field} · ${value}`
                        : c.basis.shortLabel
                },
                humanEdited: true
              }
            : c
        )
      );
      pushSyncNotice(`文献「${target?.authorsYearShort}」讨论基石`);
    } else if (extraRefs[targetId]) {
      const target = extraRefs[targetId];
      setExtraRefs((prev) => ({
        ...prev,
        [targetId]: {
          ...prev[targetId],
          basis: { ...prev[targetId].basis, [field]: value },
          humanEdited: true
        }
      }));
      pushSyncNotice(`经典文献「${target.authorsYearShort}」讨论基石`);
    }
  };

  const handleUpdateTraceContextNote = (targetId: string, value: string) => {
    const isCard = cards.some((c) => c.id === targetId);
    if (isCard) {
      const target = cards.find((c) => c.id === targetId);
      setCards((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                sourceExcerpt: { ...c.sourceExcerpt, contextNote: value },
                humanEdited: true
              }
            : c
        )
      );
      pushSyncNotice(`文献「${target?.authorsYearShort}」制度边界说明`);
    } else if (extraRefs[targetId]) {
      const target = extraRefs[targetId];
      setExtraRefs((prev) => ({
        ...prev,
        [targetId]: {
          ...prev[targetId],
          contextNote: value,
          humanEdited: true
        }
      }));
      pushSyncNotice(`经典文献「${target.authorsYearShort}」方法边界说明`);
    }
  };

  const handleUpdateTraceTranslation = (targetId: string, value: string) => {
    const isCard = cards.some((c) => c.id === targetId);
    if (isCard) {
      const target = cards.find((c) => c.id === targetId);
      setCards((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                sourceExcerpt: { ...c.sourceExcerpt, quoteTranslation: value },
                humanEdited: true
              }
            : c
        )
      );
      pushSyncNotice(`文献「${target?.authorsYearShort}」原文核心句意译`);
    } else if (extraRefs[targetId]) {
      const target = extraRefs[targetId];
      setExtraRefs((prev) => ({
        ...prev,
        [targetId]: {
          ...prev[targetId],
          quoteTranslation: value,
          humanEdited: true
        }
      }));
      pushSyncNotice(`经典文献「${target.authorsYearShort}」原文核心句意译`);
    }
  };

  const handleAddTraceMetric = (
    targetId: string,
    metric: { indicator: string; measurement: string }
  ) => {
    const isCard = cards.some((c) => c.id === targetId);
    if (isCard) {
      const target = cards.find((c) => c.id === targetId);
      setCards((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                operationalization: [...c.operationalization, metric],
                humanEdited: true
              }
            : c
        )
      );
      pushSyncNotice(
        `文献「${target?.authorsYearShort}」新增测量指标「${metric.indicator}」`
      );
    } else if (extraRefs[targetId]) {
      setExtraRefs((prev) => ({
        ...prev,
        [targetId]: {
          ...prev[targetId],
          operationalization: [...prev[targetId].operationalization, metric],
          humanEdited: true
        }
      }));
      pushSyncNotice(`新增测量指标「${metric.indicator}」`);
    }
  };

  const handleUpdateTraceMetric = (
    targetId: string,
    index: number,
    metric: { indicator: string; measurement: string }
  ) => {
    const isCard = cards.some((c) => c.id === targetId);
    if (isCard) {
      const target = cards.find((c) => c.id === targetId);
      setCards((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                operationalization: c.operationalization.map((m, i) =>
                  i === index ? metric : m
                ),
                humanEdited: true
              }
            : c
        )
      );
      pushSyncNotice(`文献「${target?.authorsYearShort}」操作化测量指标`);
    } else if (extraRefs[targetId]) {
      setExtraRefs((prev) => ({
        ...prev,
        [targetId]: {
          ...prev[targetId],
          operationalization: prev[targetId].operationalization.map((m, i) =>
            i === index ? metric : m
          ),
          humanEdited: true
        }
      }));
      pushSyncNotice(`经典文献操作化测量指标「${metric.indicator}」`);
    }
  };

  const handleDeleteTraceMetric = (targetId: string, index: number) => {
    const isCard = cards.some((c) => c.id === targetId);
    if (isCard) {
      setCards((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                operationalization: c.operationalization.filter(
                  (_, i) => i !== index
                ),
                humanEdited: true
              }
            : c
        )
      );
      pushSyncNotice('移除文献操作化测量指标');
    } else if (extraRefs[targetId]) {
      setExtraRefs((prev) => ({
        ...prev,
        [targetId]: {
          ...prev[targetId],
          operationalization: prev[targetId].operationalization.filter(
            (_, i) => i !== index
          ),
          humanEdited: true
        }
      }));
      pushSyncNotice('移除经典文献操作化测量指标');
    }
  };

  const appendMessagesToActiveThread = (
    newMsgs: AgentMessage[],
    autoTitleCandidate?: string
  ) => {
    const targetId = activeThread.id;
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== targetId) return t;
        const shouldRetitle = !t.isAutoTitled && !!autoTitleCandidate;
        return {
          ...t,
          title: shouldRetitle ? autoTitleCandidate : t.title,
          isAutoTitled: shouldRetitle ? true : t.isAutoTitled,
          updatedAt: '刚刚更新',
          messages: [...t.messages, ...newMsgs]
        };
      })
    );
  };

  const openCanvasTo = (tab: WorkspaceStepView) => {
    setWorkspaceView(tab);
    setCanvasMode((curr) => (curr === 'fullscreen' ? 'fullscreen' : 'split'));
  };

  // Pin from Agent reply -> Panorama Answer Cards (opens Split Canvas)
  const handleDepositToCard = (msgId: string) => {
    const targetMsg = messages.find((m) => m.id === msgId);
    if (!targetMsg?.depositable || targetMsg.depositable.depositedToCard) return;

    const { cardTitle, cardAnswer } = targetMsg.depositable;
    setDepositedAnswers((prev) => [
      {
        id: `dep-${Date.now()}`,
        title: cardTitle,
        answer: cardAnswer,
        subQuestion: activeSubQuestion,
        createdAt: '刚刚固定'
      },
      ...prev
    ]);

    const targetThreadId = activeThread.id;
    const threadTitle = activeThread.title;

    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetThreadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId && m.depositable
                  ? {
                      ...m,
                      depositable: { ...m.depositable, depositedToCard: true }
                    }
                  : m
              )
            }
          : t
      )
    );

    setTimelineActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        timeLabel: '刚刚',
        actionText: `固定新论断至问题回答全景：「${cardTitle.slice(0, 18)}${cardTitle.length > 18 ? '…' : ''}」`,
        detail: cardAnswer,
        targetView: 'panorama',
        topicTitle: isFreeChat ? `自由探索 · ${threadTitle}` : activeTopicMeta.title,
        targetTopicId: isFreeChat ? undefined : activeTopicMeta.id,
        threadTitle,
        targetThreadId
      },
      ...prev
    ]);

    openCanvasTo('panorama');
  };

  // Pin from Agent reply -> Graph Concept Anchor (opens Split Canvas)
  const handleDepositToGraph = (msgId: string) => {
    const targetMsg = messages.find((m) => m.id === msgId);
    if (!targetMsg?.depositable || targetMsg.depositable.depositedToGraph)
      return;

    const { conceptTerm, conceptDef } = targetMsg.depositable;
    handleCreateConceptAnchor({
      term: conceptTerm,
      englishName: 'Agent Anchored Construct',
      definition: conceptDef,
      operationalizationSummary:
        '测量维度：由会话线程拆解沉淀，可点击编辑操作化指标',
      linkedLitNodeId: 'lit-chen',
      relation: '概念拆分',
      basisMicroNote: `来自线程「${activeThread.title}」`
    });

    const targetThreadId = activeThread.id;
    const threadTitle = activeThread.title;

    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetThreadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId && m.depositable
                  ? {
                      ...m,
                      depositable: { ...m.depositable, depositedToGraph: true }
                    }
                  : m
              )
            }
          : t
      )
    );

    setTimelineActivities((prev) => [
      {
        id: `act-${Date.now() + 1}`,
        timeLabel: '刚刚',
        actionText: `固定概念锚点「${conceptTerm}」至观点图谱与词典`,
        detail: conceptDef,
        targetView: 'graph',
        topicTitle: isFreeChat ? `自由探索 · ${threadTitle}` : activeTopicMeta.title,
        targetTopicId: isFreeChat ? undefined : activeTopicMeta.id,
        threadTitle,
        targetThreadId
      },
      ...prev
    ]);

    openCanvasTo('graph');
  };

  const handleRunColdStartStarter = (starter: ColdStartStarter) => {
    const nowLabel = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const userMsg: AgentMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      timestamp: `刚刚 ${nowLabel}`,
      content: starter.userPrompt
    };
    const agentMsg: AgentMessage = {
      id: `msg-a-${Date.now() + 1}`,
      role: 'agent',
      timestamp: `刚刚 ${nowLabel}`,
      content: starter.agentReply,
      steps: [
        {
          id: `st-${Date.now()}`,
          label: starter.stepLabel,
          status: 'done',
          meta: starter.stepMeta,
          details: starter.stepDetails
        }
      ],
      depositable: { ...starter.depositable }
    };

    appendMessagesToActiveThread([userMsg, agentMsg], starter.autoThreadTitle);
  };

  const handleSendCustomPrompt = () => {
    const trimmed = promptInput.trim();
    if (!trimmed) return;
    const nowLabel = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const starter = starterOptions.find(s => s.userPrompt === trimmed);
    if (starter) {
      handleRunColdStartStarter(starter);
      setPromptInput('');
      setMentionQuery(null);
      return;
    }
    const visual = interpretPrompt(trimmed, chatCards, currentFigure);
    if (visual) {
      const id = 'read-' + crypto.randomUUID();
      const point = visual.points[visual.node];
      const detail = visual.detail === 'limit' ? point.limit : visual.detail === 'evidence' ? point.evidence : '';
      setFigure(id, visual);
      appendMessagesToActiveThread([
        {id:id+'-q', role:'user', timestamp:nowLabel, content:trimmed},
        {id, role:'agent', timestamp:nowLabel, content:[visual.title, point.heading, point.explanation, detail, point.href].filter(Boolean).join('\n')}
      ], visual.title.slice(0,18));
      setPromptInput('');
      setMentionQuery(null);
      return;
    }

    const revisedConcepts = wikiEntries.filter((w) => w.humanEdited);
    const revisedTensionRows = tensionRows.filter((r) => r.humanEdited);
    const revisedCards = cards.filter((c) => c.humanEdited);
    const syncHintParts: string[] = [];
    if (revisedConcepts.length > 0) {
      syncHintParts.push(
        `沿用您修订锁定的概念界定（${revisedConcepts.map((c) => `「${c.term}」`).join('、')}）`
      );
    }
    if (revisedTensionRows.length > 0) {
      syncHintParts.push(
        `沿用张力矩阵人工修订（${revisedTensionRows.length} 处）`
      );
    }
    if (revisedCards.length > 0) {
      syncHintParts.push(
        `沿用文献卡片精修（${revisedCards.length} 篇）`
      );
    }
    const lockPrefix =
      syncHintParts.length > 0
        ? `已优先读取并锁定您的画布精修（${syncHintParts.join('；')}）。`
        : '';

    const matchedLens = AGENT_LENSES.find((l) => trimmed.includes(l.label));
    const userMsg: AgentMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      timestamp: `刚刚 ${nowLabel}`,
      content: trimmed
    };

    const agentMsg: AgentMessage = !sampleTopic && !isFreeChat
      ? {
          id: 'msg-a-' + (Date.now() + 1), role: 'agent', timestamp: '刚刚 ' + nowLabel,
          content: '当前课题「' + activeTopicMeta.title + '」有 ' + cards.length +
            ' 篇文献卡片。请在全景中选择与问题相关的材料，核对出处后再写入综述。本次未执行检索。'
        }
      : matchedLens
      ? {
          id: `msg-a-${Date.now() + 1}`,
          role: 'agent',
          timestamp: `刚刚 ${nowLabel}`,
          content: `${lockPrefix}${matchedLens.replySummary}`,
          steps: [
            {
              id: `st-${Date.now()}`,
              label: `加载 ${matchedLens.label} 分析规则并同步画布锁定状态`,
              status: 'done',
              meta: isFreeChat
                ? mountedCollection
                  ? `临时挂载 · ${mountedCollection.name}`
                  : '全局自由探索'
                : `${cards.length} 篇文献 · ${tensionRows.length} 组张力`,
              details: [
                isFreeChat
                  ? `自由对话模式：跨库调用 ${matchedLens.label}`
                  : `当前聚焦问题：${coreQuestion}`,
                syncHintParts.length > 0
                  ? `人工锁定上下文：${syncHintParts.join('；')}`
                  : '比对北美独立承包商样本与中国专送站点组织中介差异'
              ]
            }
          ],
          depositable: {
            cardTitle: matchedLens.depositCardTitle,
            cardAnswer: matchedLens.depositCardAnswer,
            conceptTerm: matchedLens.depositConceptTerm,
            conceptDef: matchedLens.depositConceptDef
          }
        }
      : isFreeChat
        ? {
            id: `msg-a-${Date.now() + 1}`,
            role: 'agent',
            timestamp: `刚刚 ${nowLabel}`,
            content: `${
              mountedCollection
                ? `已临时挂载「${mountedCollection.name}」（${mountedCollection.paperCount} 篇文献）进行自由探索检索：`
                : '已在全局自由探索模式下为您梳理思路（不绑定特定研究框架）：'
            }${
              trimmed.includes('@')
                ? '结合您引用的跨库文献与概念锚点，建议先界定核心自变量在不同制度契约下的作用边界，再通过比较表对比实证差异。'
                : `围绕“${trimmed.slice(0, 26)}${trimmed.length > 26 ? '…' : ''}”，您可以先从「概念界定张力」与「经验场域边界」两个维度展开头脑风暴。`
            } 若该思路逐渐成熟，点击右上角「归入课题」即可一键升格为正式研究课题，或点击「打开研究画布」生成概念草图与对照表。`,
            steps: [
              {
                id: `st-${Date.now()}`,
                label: mountedCollection
                  ? `跨库检索临时挂载文献集「${mountedCollection.name}」`
                  : '执行无课题束缚的开放式学术推演与跨库检索',
                status: 'done',
                meta: mountedCollection
                  ? `${mountedCollection.paperCount} 篇文献`
                  : '自由探索模式',
                details: [
                  `支持随时 @ 引用全库 ${cards.length + allCollectionExtraPapers.length} 篇文献与 ${wikiEntries.length} 个概念词条`,
                  '支持按需呼出临时画布预览表格或升格为正式课题'
                ]
              }
            ],
            depositable: {
              cardTitle: `自由探索草图：${trimmed.slice(0, 18)}${trimmed.length > 18 ? '…' : ''}`,
              cardAnswer: `基于自由对话梳理的核心观察：围绕“${trimmed.slice(0, 32)}”需同步检验制度中介与测量操作化边界。`,
              conceptTerm: '自由探索构念锚点',
              conceptDef: `提炼自自由对话「${activeThread.title}」的待检验社会学构念，升格为课题后可自动接入图谱与张力矩阵。`
            }
          }
        : {
            id: `msg-a-${Date.now() + 1}`,
            role: 'agent',
            timestamp: `刚刚 ${nowLabel}`,
            content: `${lockPrefix}已结合「${activeTopicMeta.title}」实时画布状态（${cards.length} 篇文献卡片、${wikiEntries.length} 个概念词条与 ${tensionRows.length} 组张力比较）完成检索：${
              revisedConcepts[0]
                ? `针对您修订的概念「${revisedConcepts[0].term}」（${revisedConcepts[0].definition.slice(0, 42)}…），`
                : ''
            }陈龙（2020）与 Rosenblat & Stark（2016）的核心分歧在于“是否存在实体站点组织中介”，孙萍（2019）则补充了骑手微信群互助对局部时间自主权的争夺。您可以随时在右侧画布精修任意节点或段落。`,
            steps: [
              {
                id: `st-${Date.now()}`,
                label: '同步实时画布结构与人类锁定修订版本',
                status: 'done',
                meta: `已校验 ${cards.length} 篇文献`,
                details: [
                  `核心研究问题：${coreQuestion}`,
                  syncHintParts.length > 0
                    ? `已锁定优先规则：${syncHintParts.join('；')}`
                    : '保留跨情境外推边界警示'
                ]
              }
            ],
            depositable: {
              cardTitle: `支线洞察：${trimmed.slice(0, 16)}${trimmed.length > 16 ? '…' : ''}`,
              cardAnswer:
                '算法控制机制与劳动者自主性并非非此即彼，而是受雇佣转包层级与城市订单聚集度共同调节的条件性结构。',
              conceptTerm: '条件性自主空间',
              conceptDef:
                '在平台技术控制与线下转包规训交织下，随商圈密度与社群网络波动的局部自主边界。'
            }
          };

    const cleanTitle = trimmed
      .replace(/@\S+/g, '')
      .replace(/[？?。！!]/g, '')
      .slice(0, 14)
      .trim();
    const autoTitle = matchedLens
      ? `${matchedLens.label.replace('@', '')}专项追问`
      : cleanTitle.length >= 14
        ? `${cleanTitle}…`
        : cleanTitle || (isFreeChat ? '自由学术探索' : '专题文献探讨');

    appendMessagesToActiveThread([userMsg, agentMsg], autoTitle);
    setPromptInput('');
    setMentionQuery(null);
  };

  const handleRunMiniAgentCommand = (rawText?: string) => {
    const trimmed = (rawText ?? miniAgentInput).trim();
    if (!trimmed) return;
    const nowLabel = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });

    let answerText = '';
    let actionBadge: string | undefined;

    if (!sampleTopic) {
      answerText = '当前画布有 ' + cards.length + ' 篇文献、' + tensionRows.length +
        ' 组对比。可从全景选择文献，再将对比写入本课题的综述。';
    } else if (
      (trimmed.includes('连结') || trimmed.includes('连线')) &&
      litNodes.length >= 2 &&
      wikiEntries.some((w) => !!w.graphPosition)
    ) {
      const targetConcept = wikiEntries.find((w) => !!w.graphPosition)!;
      const targetLit =
        litNodes.find((l) => l.authorsYear.includes('Burawoy')) || litNodes[0];
      handleCreateEdge({
        fromType: 'literature',
        fromId: targetLit.id,
        toType: 'concept',
        toId: targetConcept.id,
        relation: '条件性成立',
        basisMicroNote: `全屏助手快捷关联：${trimmed.slice(0, 18)}`
      });
      setWorkspaceView('graph');
      answerText = `已在概念图谱中为「${targetLit.authorsYear}」与概念锚点「${targetConcept.term}」建立「条件性成立」语义连线，并同步至研究线程记忆。`;
      actionBadge = '已更新图谱连线';
    } else if (trimmed.includes('结构拆解')) {
      setWorkspaceView('synthesis');
      answerText =
        '已定位至长篇综述画布。您可以点击右上角「结构拆解模式」检查四步论证标签，或点击任意蓝标引文在右侧同步核验原文证据。';
      actionBadge = '已就绪 · 综述核验';
    } else if (trimmed.includes('边界') || trimmed.includes('张力')) {
      answerText = `基于当前画布 ${tensionRows.length} 组张力比较与 ${cards.length} 篇文献：中国专送骑手受线下站点/站长组织中介与超额奖励机制双重约束，而北美样本呈现去站点化的纯算法信息不对称。建议在综述中将该差异明确限定为「雇佣层级调节效应」。`;
      actionBadge = `已检索 ${tensionRows.length} 组张力`;
    } else if (trimmed.includes('综述') || trimmed.includes('扩写')) {
      setWorkspaceView('synthesis');
      answerText =
        '已为您切换至三栏全景综述工作室：左侧目录可快速跳转章节，中间为学术成文区，右侧固定保留原文证据对照栏；双击任意段落可立即精修并锁定。';
      actionBadge = '已定位长篇综述';
    } else if (trimmed.includes('图谱')) {
      setWorkspaceView('graph');
      answerText =
        '已为您切换至概念与文献演化图谱视图。您可以使用右下角「适应屏幕」一键框选全图，或拖动右下角鹰眼地图浏览全局关系。';
      actionBadge = '已切换至概念图谱';
    } else {
      answerText = `已读取当前全局画布上下文（${cards.length} 篇文献卡片、${wikiEntries.length} 个概念锚点、${tensionRows.length} 组张力比较）：围绕「${trimmed.slice(0, 22)}${trimmed.length > 22 ? '…' : ''}」，建议先通过图谱「条件性成立」连线显影中西方制度边界，再回到长篇综述的对应章节直接锁定修订。`;
      actionBadge = '已同步至对话线程';
    }

    const userMsg: AgentMessage = {
      id: `msg-mini-u-${Date.now()}`,
      role: 'user',
      timestamp: `刚刚 ${nowLabel}`,
      content: trimmed
    };
    const agentMsg: AgentMessage = {
      id: `msg-mini-a-${Date.now() + 1}`,
      role: 'agent',
      timestamp: `刚刚 ${nowLabel}`,
      content: answerText,
      steps: [
        {
          id: `st-mini-${Date.now()}`,
          label: '全屏画布助手指令执行与状态同步',
          status: 'done',
          meta: activeTopicMeta.title,
          details: [`当前画布视图：${workspaceView}`, `指令：${trimmed}`]
        }
      ]
    };
    appendMessagesToActiveThread([userMsg, agentMsg]);
    setMiniAgentReply({ prompt: trimmed, answer: answerText, actionBadge });
    setMiniAgentInput('');
  };

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setPromptInput(val);

    const cursorPos = e.target.selectionStart ?? val.length;
    const textBeforeCursor = val.slice(0, cursorPos);
    const match = textBeforeCursor.match(/(?:^|\s)@([^\s@]*)$/);
    if (match) {
      const atIdx = textBeforeCursor.lastIndexOf('@');
      setMentionQuery(match[1]);
      setMentionStartIdx(atIdx);
      setMentionActiveIdx(0);
    } else {
      setMentionQuery(null);
    }
  };

  const handleInsertMention = (opt: MentionOption) => {
    const cursorPos =
      textareaRef.current?.selectionStart ?? promptInput.length;
    const before = promptInput.slice(0, mentionStartIdx);
    const after = promptInput.slice(cursorPos);
    const nextVal = `${before}${opt.insertText} ${after}`;
    setPromptInput(nextVal);
    setMentionQuery(null);

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        const nextPos = before.length + opt.insertText.length + 1;
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(nextPos, nextPos);
      }
    });
  };

  const handleExportThread = () => {
    const lines: string[] = [
      `# ${activeTopicMeta.title} — ${activeThread.title}`,
      `> 核心研究问题：${coreQuestion}`,
      `> 挂载文献集：${activeTopicMeta.collectionName} (${activeTopicMeta.paperCount}篇)`,
      '',
      ...messages.map(
        (m) =>
          `### ${m.role === 'user' ? '研究者提问' : 'Sociex Agent'} (${m.timestamp})\n\n${m.content}\n`
      )
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/markdown;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeThread.title || 'research-thread'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setExportMenuOpen(false);
    setExportedFeedback(true);
    setTimeout(() => setExportedFeedback(false), 2000);
  };

  const manuscriptsByTypology = topicDrafts[draftScope] ?? initialDrafts;
  const activeDraft = manuscriptsByTypology[synthesisTypology];
  const [readingLink, setReadingLink] = useState<{
    scope: string;
    typology: ReviewTypology;
    diffId: string;
    origin: HTMLButtonElement;
    sourceView: WorkspaceStepView;
    collectionId?: string;
  } | null>(null);
  const pendingFocus = useRef<'paragraph' | 'origin' | null>(null);
  const linkedDiff = readingLink?.scope === draftScope && readingLink.typology === synthesisTypology ? readingLink : null;

  useLayoutEffect(() => {
    if (!linkedDiff || !pendingFocus.current) return;
    if (workspaceView === 'synthesis' && pendingFocus.current === 'paragraph') {
      const paragraph = document.getElementById('draft-diff-' + linkedDiff.diffId);
      paragraph?.focus({preventScroll: true});
      paragraph?.scrollIntoView({block: 'start', behavior: 'instant'});
      pendingFocus.current = null;
    } else if (workspaceView === linkedDiff.sourceView && pendingFocus.current === 'origin') {
      if (linkedDiff.origin.isConnected) {
        linkedDiff.origin.focus({preventScroll: true});
        linkedDiff.origin.scrollIntoView({block: 'nearest', behavior: 'instant'});
      }
      pendingFocus.current = null;
    }
  }, [linkedDiff, workspaceView, activeView]);

  const viewDraftParagraph = (diffId: string, origin: HTMLButtonElement) => {
    setReadingLink({scope: draftScope, typology: synthesisTypology, diffId, origin,
      sourceView: workspaceView, collectionId: inAlbum ? album.id : undefined});
    if (inAlbum) {
      setActiveView('topic-workspace');
      setCanvasMode('split');
    }
    pendingFocus.current = 'paragraph';
    setWorkspaceView('synthesis');
  };

  const adoptedDiffIds = activeDraft.sections.flatMap(section =>
    section.paragraphs.flatMap(paragraph => paragraph.diff ? [paragraph.diff.id] : [])
  );

  const adoptDiff = (diff: LiteratureDiff) => {
    const cited = supplement.filter(c => (c.id === diff.left.id || c.id === diff.right.id) && !extraRefs[c.id]);
    if (cited.length) setTopicCards(previous => [...previous, ...cited.filter(c => !previous.some(p => p.id === c.id))]);
    setTopicDrafts(previous => {
      const drafts = previous[draftScope] ?? initialDrafts;
      const draft = drafts[synthesisTypology];
      if (draft.sections.some(section => section.paragraphs.some(p => p.diff?.id === diff.id))) return previous;
      const section = draft.sections[0];
      if (!section) return previous;
      const leftAnchor = diff.left.evidence?.id ?? diff.left.id;
      const rightAnchor = diff.right.evidence?.id ?? diff.right.id;
      const interpretation = diff.interpretation ?? (diff.relation + '，对比摘意待核对。');
      const content = diff.left.claim + ' [[cite:' + leftAnchor + ']] ' +
        diff.right.claim + ' [[cite:' + rightAnchor + ']] 研究者的比较解释：' + interpretation;
      const paragraph = {
        id: 'diff-' + diff.id, moveType: 'dialogue' as const, moveTitle: '跨文献对比',
        content, citationIds: [diff.left.id, diff.right.id], diff, humanEdited: true,
        evidenceBaseline: diff.left.evidence || diff.right.evidence ? content : undefined
      };
      const updated = {...section, paragraphs: [ ...section.paragraphs.slice(0, 1), paragraph, ...section.paragraphs.slice(1) ]};
      return {...previous, [draftScope]: {...drafts, [synthesisTypology]: {...draft, sections: [updated, ...draft.sections.slice(1)]}}};
    });
  };

  const handleExportSynthesis = (format: 'docx' | 'md') => {
    const activeManuscript = manuscriptsByTypology[synthesisTypology];
    const activeMeta =
      SYNTHESIS_TYPOLOGY_META.find((t) => t.id === synthesisTypology) ??
      SYNTHESIS_TYPOLOGY_META[0];
    const safeTitle = `${activeTopicMeta.title}-${activeMeta.label}`;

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
      a.download = `${safeTitle}.docx`;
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
      a.download = `${safeTitle}.md`;
      a.click();
      URL.revokeObjectURL(url);
    }

    setExportMenuOpen(false);
    setExportedFeedback(true);
    setTimeout(() => setExportedFeedback(false), 2000);
  };

  const handleLocateInGraph = (graphNodeId: string) => {
    setActiveView('topic-workspace');
    openCanvasTo('graph');
    setFocusedLitNodeId(graphNodeId);
    setTimeout(() => {
      setFocusedLitNodeId((curr) => (curr === graphNodeId ? null : curr));
    }, 3200);
  };

  const handleResumeFromSidebar = (
    targetView: WorkspaceStepView,
    targetCardId?: string,
    targetThreadId?: string,
    targetTopicId?: string,
    openCanvas = true
  ) => {
    const matchedThread = targetThreadId
      ? threads.find((t) => t.id === targetThreadId)
      : undefined;
    const isTargetFreeThread = matchedThread && matchedThread.topicId === null;
    const resolvedTopicId =
      targetTopicId || matchedThread?.topicId || activeTopicId;

    if (!isTargetFreeThread && resolvedTopicId !== draftScope) {
      handleSelectTopic(resolvedTopicId);
    }

    setActiveView('topic-workspace');
    setWorkspaceView(targetView);
    if (openCanvas) {
      setCanvasMode((curr) => (curr === 'fullscreen' ? 'fullscreen' : 'split'));
    }

    if (targetThreadId && matchedThread) {
      if (matchedThread.topicId) {
        setActiveThreadByTopic((prev) => ({
          ...prev,
          [matchedThread.topicId!]: targetThreadId
        }));
      }
      setSelectedThreadId(targetThreadId);
    }
    if (targetCardId) {
      setHighlightedCardId(targetCardId);
      setTimeout(() => {
        setHighlightedCardId((curr) => (curr === targetCardId ? null : curr));
      }, 2800);
    }
  };

  const handleSaveCoreQuestion = () => {
    const nextQ = questionDraft.trim();
    const nextS = scopeDraft.trim();
    const changed =
      (nextQ && nextQ !== coreQuestion) || (nextS && nextS !== coreScope);
    if (nextQ) setCoreQuestion(nextQ);
    if (nextS) setCoreScope(nextS);
    if (changed) {
      setCoreQuestionEdited(true);
      pushSyncNotice('核心研究问题与边界');
    }
    setEditingQuestion(false);
  };

  const handleSaveSubQuestion = (id: string) => {
    const trimmed = subQDraft.trim();
    if (!trimmed) {
      setEditingSubQId(null);
      return;
    }
    const target = subQuestions.find((sq) => sq.id === id);
    if (target && trimmed !== target.label) {
      setSubQuestions((prev) =>
        prev.map((sq) =>
          sq.id === id ? { ...sq, label: trimmed, humanEdited: true } : sq
        )
      );
      pushSyncNotice(`子问题「${trimmed}」`);
    }
    setEditingSubQId(null);
  };

  const handleAddSubQuestion = () => {
    const trimmed = newSubQDraft.trim();
    if (!trimmed) return;
    const nextNum = subQuestions.length;
    const newId = `q${nextNum}-${Date.now().toString().slice(-4)}`;
    const code = `Q${nextNum}`;
    const labelWithPrefix = trimmed.startsWith(code)
      ? trimmed
      : `${code}: ${trimmed}`;
    setSubQuestions((prev) => [
      ...prev,
      {
        id: newId,
        code,
        label: labelWithPrefix,
        focusHint: '研究者补充子问题',
        humanEdited: true
      }
    ]);
    setNewSubQDraft('');
    setAddingSubQ(false);
    pushSyncNotice(`新增子问题「${labelWithPrefix}」`);
  };

  const handleDeleteSubQuestion = (id: string) => {
    if (id === 'all') return;
    const target = subQuestions.find((sq) => sq.id === id);
    setSubQuestions((prev) => prev.filter((sq) => sq.id !== id));
    if (activeSubQuestion === id) {
      setActiveSubQuestion('all');
    }
    pushSyncNotice(`移除子问题「${target?.label || id}」`);
  };

  const visibleTensionRows = useMemo(() => {
    if (activeSubQuestion === 'all') return tensionRows;
    const selectedSq = subQuestions.find((sq) => sq.id === activeSubQuestion);
    const prefix = (selectedSq?.code || activeSubQuestion).toUpperCase() + ':';
    const matched = tensionRows.filter((r) => r.dimension.startsWith(prefix));
    return matched;
  }, [activeSubQuestion, subQuestions, tensionRows]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white text-[#111827]">
      {/* 1. Ultra-Minimalist Left Sidebar (#F9FAFB, hidden in Fullscreen Focus Mode) */}
      <aside
        className={`${
          isFullscreen ? 'hidden' : 'hidden md:flex'
        } shrink-0 flex-col justify-between bg-[#F9FAFB] transition-all duration-150 ${
          sidebarCollapsed ? 'w-[58px]' : 'w-[240px]'
        } border-r border-[#E5E7EB]/80`}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 pt-3 pb-4">
          {/* Header Wordmark & Collapse Toggle */}
          <div className="mb-3 flex h-9 items-center justify-between px-1.5">
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#4F46E5] text-white">
                  <BookOpen className="h-3.5 w-3.5" />
                </div>
                <span className="truncate font-display text-[13.5px] font-semibold tracking-tight text-[#111827]">
                  Sociex（经纬）
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? '展开边栏' : '收起边栏'}
              className="mx-auto rounded-md p-1.5 text-[#6B7280] transition-colors hover:bg-gray-200/70 hover:text-[#111827]"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Block 1: Full-Width Primary Action (+ 新建对话 -> Global Unassigned Free Chat) */}
          <button
            type="button"
            onClick={() => handleCreateNewThread(null)}
            title="新建全局自由探索对话"
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#111827] transition-colors hover:border-[#D1D5DB] hover:bg-gray-50 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
            {!sidebarCollapsed && <span>新建对话</span>}
          </button>

          {/* Block 2: Primary Navigation (3 parallel top-level items: Dashboard, Reader Studio, Collections) */}
          <nav className="mb-5 space-y-1.5">
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              title="学术空间看板"
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-xs transition-colors ${
                activeView === 'dashboard'
                  ? 'bg-[#EEF2FF] font-semibold text-[#4F46E5]'
                  : 'text-[#374151] hover:bg-gray-200/50 hover:text-[#111827]'
              }`}
            >
              <BarChart3 className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && (
                <span className="truncate">学术空间看板</span>
              )}
            </button>

            <button
              type="button"
              onClick={openReader}
              title="原文精读空间"
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-xs transition-colors ${
                activeView === 'reader'
                  ? 'bg-[#EEF2FF] font-semibold text-[#4F46E5]'
                  : 'text-[#374151] hover:bg-gray-200/50 hover:text-[#111827]'
              }`}
            >
              <FileText className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && (
                <span className="truncate">原文精读空间</span>
              )}
            </button>

            <button
              type="button"
              onClick={openComparison}
              title="Collections 文献库"
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-xs transition-colors ${
                activeView === 'collections'
                  ? 'bg-[#EEF2FF] font-semibold text-[#4F46E5]'
                  : 'text-[#374151] hover:bg-gray-200/50 hover:text-[#111827]'
              }`}
            >
              <Library className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && (
                <span className="truncate">Collections 文献库</span>
              )}
            </button>
          </nav>

          {/* Block 3: Section A (Recent Unassigned Free Chats) + Section B (Structured Research Topics) */}
          {!sidebarCollapsed && (
            <div className="space-y-5">
              {/* Section A: 自由探索（Recent Chats） */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-2.5">
                  <span className="text-[11px] font-medium text-[#9CA3AF]">
                    自由探索（Recent Chats）
                  </span>
                </div>

                {freeThreads.length === 0 ? (
                  <div className="px-2.5 py-1.5 text-[11px] text-[#9CA3AF]">
                    点击上方「+ 新建对话」自由探索
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {freeThreads.map((th) => {
                      const isCurrent =
                        activeView === 'topic-workspace' &&
                        activeThread.id === th.id;
                      const isMenuOpen = freeMenuThreadId === th.id;
                      const isRenaming = renamingThreadId === th.id;

                      if (isRenaming) {
                        return (
                          <div
                            key={th.id}
                            className="flex items-center gap-1 px-1.5 py-1"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={renameThreadDraft}
                              onChange={(e) =>
                                setRenameThreadDraft(e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleRenameThread(th.id, renameThreadDraft);
                                }
                                if (e.key === 'Escape') {
                                  setRenamingThreadId(null);
                                }
                              }}
                              onBlur={() =>
                                handleRenameThread(th.id, renameThreadDraft)
                              }
                              className="min-w-0 flex-1 rounded border border-[#4F46E5] bg-white px-2 py-1 text-xs text-[#111827] focus:outline-none"
                            />
                          </div>
                        );
                      }

                      return (
                        <div
                          key={th.id}
                          data-free-thread-menu
                          className={`group relative flex items-center justify-between gap-1 rounded-md px-2 py-1.5 transition-colors ${
                            isCurrent
                              ? 'bg-[#EEF2FF] text-[#4F46E5]'
                              : 'text-[#4B5563] hover:bg-gray-200/50 hover:text-[#111827]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectFreeThread(th.id)}
                            title={th.title}
                            className={`min-w-0 flex-1 truncate text-left text-xs ${
                              isCurrent ? 'font-medium' : ''
                            }`}
                          >
                            {th.title}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFreeMoveSubmenuId(null);
                              setFreeMenuThreadId((curr) =>
                                curr === th.id ? null : th.id
                              );
                            }}
                            aria-label="对话更多操作"
                            className={`shrink-0 rounded p-0.5 text-[#6B7280] transition-opacity hover:bg-white/80 hover:text-[#111827] ${
                              isMenuOpen
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </button>

                          {isMenuOpen && (
                            <div className="absolute left-2 right-1 top-full z-50 mt-1 overflow-visible rounded-xl border border-[#E5E7EB] bg-white p-1 shadow-xl">
                              <button
                                type="button"
                                onClick={() => handleOpenPromoteModal(th.id)}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-medium text-[#4F46E5] hover:bg-[#EEF2FF]"
                              >
                                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                                <span>↗ 升格为新研究课题</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setFreeMoveSubmenuId((curr) =>
                                    curr === th.id ? null : th.id
                                  )
                                }
                                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] text-[#374151] hover:bg-gray-100"
                              >
                                <span className="inline-flex items-center gap-2">
                                  <FolderInput className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                                  <span>归入已有课题</span>
                                </span>
                                <ChevronRight className="h-3 w-3 text-[#9CA3AF]" />
                              </button>

                              {freeMoveSubmenuId === th.id && (
                                <div className="my-1 space-y-0.5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-1">
                                  {topics.map((tp) => (
                                    <button
                                      key={tp.id}
                                      type="button"
                                      onClick={() =>
                                        handleMoveThreadToTopic(th.id, tp.id)
                                      }
                                      className="block w-full truncate rounded-md px-2 py-1 text-left text-[11px] font-medium text-[#111827] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
                                    >
                                      {tp.title}
                                    </button>
                                  ))}
                                </div>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  setFreeMenuThreadId(null);
                                  setRenamingThreadId(th.id);
                                  setRenameThreadDraft(th.title);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] text-[#374151] hover:bg-gray-100"
                              >
                                <Pencil className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                                <span>重命名对话</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteFreeThread(th.id)}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                                <span>删除对话</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section B: 研究课题（Research Topics） */}
              <div className="space-y-2">
                <div className="px-2.5 text-[11px] font-medium text-[#9CA3AF]">
                  研究课题（Research Topics）
                </div>

                <div className="space-y-2">
                  {topics.map((topic) => {
                    const isActiveTopic =
                      activeView === 'topic-workspace' &&
                      !isFreeChat &&
                      activeTopicId === topic.id;
                    const isExpanded = !!expandedTopicTree[topic.id];
                    const threadsForTopic = threads.filter(
                      (t) => t.topicId === topic.id
                    );

                    return (
                      <div key={topic.id} className="space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => handleSelectTopic(topic.id)}
                            title={topic.title}
                            className={`min-w-0 flex-1 truncate rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                              isActiveTopic
                                ? 'font-semibold text-[#111827]'
                                : 'font-medium text-[#4B5563] hover:text-[#111827]'
                            }`}
                          >
                            {topic.title}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTopicTree((prev) => ({
                                ...prev,
                                [topic.id]: !prev[topic.id]
                              }))
                            }
                            aria-label={isExpanded ? '收起' : '展开'}
                            className="shrink-0 rounded p-1 text-[#9CA3AF] hover:text-[#374151]"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-3 w-3" />
                            ) : (
                              <ChevronRight className="h-3 w-3" />
                            )}
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="space-y-0.5 pl-2">
                            {threadsForTopic.map((th) => {
                              const isCurrent =
                                isActiveTopic && activeThread.id === th.id;
                              return (
                                <button
                                  key={th.id}
                                  type="button"
                                  onClick={() =>
                                    handleSelectThread(topic.id, th.id)
                                  }
                                  title={th.title}
                                  className={`block w-full truncate rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                                    isCurrent
                                      ? 'bg-[#EEF2FF] font-medium text-[#4F46E5]'
                                      : 'text-[#6B7280] hover:bg-gray-200/50 hover:text-[#111827]'
                                  }`}
                                >
                                  {th.title}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Block 4: Minimalist 1-Line Footer Settings Trigger (replaces bulky memory card) */}
        <div className="px-3 py-3">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setPrefsModalOpen(true)}
              title="研究偏好配置"
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-gray-200/60 hover:text-[#111827]"
            >
              <Settings className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPrefsModalOpen(true)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11px] text-[#6B7280] transition-colors hover:bg-gray-200/50 hover:text-[#111827]"
            >
              <Settings className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {memoryMuted
                  ? '研究偏好已暂停 · 点击配置'
                  : '研究偏好已激活 · 点击配置'}
              </span>
            </button>
          )}
        </div>
      </aside>

      {/* 2. Main Area */}
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white">
        {/* Mobile Header (< md) */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] bg-white px-4 py-2.5 md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#4F46E5] text-white">
              <BookOpen className="h-3.5 w-3.5" />
            </div>
            <span className="font-display text-sm font-semibold">
              Sociex
            </span>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveView('topic-workspace')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                activeView === 'topic-workspace'
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-[#6B7280]'
              }`}
            >
              对话
            </button>
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                activeView === 'dashboard'
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-[#6B7280]'
              }`}
            >
              看板
            </button>
            <button
              type="button"
              onClick={openReader}
              className={`rounded-md px-2.5 py-1 font-medium ${
                activeView === 'reader'
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-[#6B7280]'
              }`}
            >
              精读
            </button>
            <button
              type="button"
              onClick={openComparison}
              className={`rounded-md px-2.5 py-1 font-medium ${
                activeView === 'collections'
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-[#6B7280]'
              }`}
            >
              文献库
            </button>
          </div>
        </div>

        {activeView === 'reader' ? (
          <Suspense fallback={<p role="status" className="m-auto text-sm text-gray-500">正在打开精读空间…</p>}>
          <ImmersiveReaderView
            activeTopicTitle={isFreeChat ? activeThread.title : activeTopicMeta.title}
            cards={libraryCards}
            extraRefs={libraryRefs}
            extraPapers={allCollectionExtraPapers}
            litNodes={litNodes}
            paperOverviews={paperOverviews}
            activePaperId={readerPaperId}
            currentPageByPaper={readerPageByPaper}
            uploadedPdfs={readerUploadedPdfs}
            messagesByPaper={readerMessagesByPaper}
            highlightsByPaper={readerHighlightsByPaper}
            notesByPaper={readerNotesByPaper}
            targetJump={readerTargetJump}
            onSelectPaper={(pid) => setReaderPaperId(pid)}
            onUpdatePage={(pid, pg) =>
              setReaderPageByPaper((prev) => ({ ...prev, [pid]: pg }))
            }
            onAddUploadedPdf={(item) =>
              setReaderUploadedPdfs((prev) => ({
                ...prev,
                [item.doc.paperId]: item
              }))
            }
            onUpdatePaperOverview={handleUpdatePaperOverview}
            onAddPaperToTopicGraph={handleAddPaperToTopicGraph}
            onUpdateMessages={(pid, updater) =>
              setReaderMessagesByPaper((prev) => ({
                ...prev,
                [pid]: updater(prev[pid] || [])
              }))
            }
            onAddHighlight={(pid, hl) =>
              setReaderHighlightsByPaper((prev) => ({
                ...prev,
                [pid]: [...(prev[pid] || []), hl]
              }))
            }
            onAddNote={(pid, note) =>
              setReaderNotesByPaper((prev) => ({
                ...prev,
                [pid]: [...(prev[pid] || []), note]
              }))
            }
            onMarkNoteSynced={(pid, noteId, target) =>
              setReaderNotesByPaper((prev) => ({
                ...prev,
                [pid]: (prev[pid] || []).map((n) =>
                  n.id === noteId ? { ...n, syncedTo: target } : n
                )
              }))
            }
            onSyncToGraph={handleReaderSyncToGraph}
            onSyncToDictionary={handleReaderSyncToDictionary}
            onPushInsightsToTopic={handleReaderPushInsightsToTopic}
          />
          </Suspense>
        ) : null}

        {(activeView === 'dashboard' || activeView === 'collections' ||
          (linkedDiff?.collectionId && linkedDiff.collectionId === selectedCollectionId)) && (
          <Activity mode={activeView === 'collections' || activeView === 'dashboard' ? 'visible' : 'hidden'}>
            <LeftSidebarViews
              view={activeView === 'dashboard'?'dashboard':'collections'}
              comparisonTable={album && (
                  <PanoramaAnswersTab
                    key={album.id}
                    graphIds={new Set(litNodes.map(node=>node.id))}
                    onRead={id => handleOpenInReadingSpace(id)}
                    coreQuestion={coreQuestion}
                    rows={tensionRows}
                    adoptedIds={adoptedDiffIds}
                    onAdopt={adoptDiff}
                    onViewDraft={viewDraftParagraph}
                    subQuestions={subQuestions}
                    cards={albumRows}
                    depositedAnswers={[]}
                    activeSubQuestion="all"
                    stances={stances}
                    notesByCard={notesByCard}
                    highlightedCardId={null}
                    onSetStance={handleSetStance}
                    onOpenTrace={(id) => handleOpenTraceDrawer(id)}
                    onLocateInGraph={handleLocateInGraph}
                    onInspectConcept={handleInspectConcept}
                    onUpdateCard={handleUpdateCard}
                    onCreateCard={handleCreateCard}
                    onDeleteCard={removeFromAlbum}
                    onMoveCardPath={handleMoveCardPath}
                  />
              )}
              topics={topics}
              activeTopicTitle={activeTopicMeta.title}
              collections={collections}
              selectedCollectionId={selectedCollectionId}
              cards={inAlbum ? albumRows : libraryCards}
              litNodes={litNodes}
              tensionCount={tensionRows.length}
              stances={stances}
              wikiEntries={wikiEntries}
              timelineActivities={timelineActivities}
              onSelectCollection={handleOpenCollections}
              onCreateCollection={handleCreateCollection}
              onOpenCollections={handleOpenCollections}
              onCreateTopic={handleCreateTopic}
              onUpdateWikiEntry={handleUpdateWikiEntry}
              onCreateWikiEntry={handleCreateWikiEntry}
              onEnterTopicWorkbench={handleEnterTopicWorkbench}
              onResumeToWorkspace={handleResumeFromSidebar}
              onOpenTrace={(id) => handleOpenTraceDrawer(id)}
              onOpenInReader={(paperId, opts) =>
                handleOpenInReadingSpace(paperId, undefined, undefined, opts)
              }
              onPushPaperToTopic={handlePushCollectionPaperToTopic}
            />
          </Activity>
        )}

        {activeView === 'topic-workspace' && (
          /* Codex-Style Workspace: Centered Chat + Split / Fullscreen Focus Canvas */
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Minimalist Top Bar: Free Exploration Selector Strip OR Topic Header (hidden in Fullscreen Focus Mode) */}
            {!isFullscreen && (
              <header
                className={`shrink-0 border-b border-[#E5E7EB]/80 bg-white px-3 sm:px-6 ${
                  isFreeChat ? 'py-2.5' : 'flex min-h-12 items-center justify-between gap-2 sm:gap-4'
                }`}
              >
                {isFreeChat ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-display text-[13.5px] font-semibold text-[#111827]">
                          {activeThread.title}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setArchiveMenuOpen(true)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 font-medium text-[#4B5563] transition-colors hover:border-[#D1D5DB] hover:text-[#111827] whitespace-nowrap"
                        >
                          <FolderOpen className="h-3 w-3 text-[#6B7280]" />
                          <span>未绑定课题（自由探索模式）</span>
                        </button>

                        <div className="relative" ref={mountColMenuRef}>
                          <button
                            type="button"
                            onClick={() => setMountColMenuOpen((o) => !o)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium transition-colors whitespace-nowrap ${
                              mountedCollection
                                ? 'border-indigo-200 bg-[#EEF2FF] text-[#4F46E5]'
                                : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#D1D5DB] hover:text-[#111827]'
                            }`}
                          >
                            <Library className="h-3 w-3" />
                            <span>
                              {mountedCollection
                                ? `已挂载：${mountedCollection.name}`
                                : '临时挂载 Collection（可选）'}
                            </span>
                            <ChevronDown className="h-3 w-3 opacity-70" />
                          </button>

                          {mountColMenuOpen && (
                            <div className="absolute left-0 top-full z-40 mt-1.5 w-72 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-xl">
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetThreadMountedCollection(
                                    activeThread.id,
                                    null
                                  )
                                }
                                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                  !mountedCollection
                                    ? 'bg-[#EEF2FF] font-medium text-[#4F46E5]'
                                    : 'text-[#374151] hover:bg-[#F9FAFB]'
                                }`}
                              >
                                <span>暂不指定（跨全部文献库检索）</span>
                                {!mountedCollection && (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                              </button>

                              <div className="my-1 border-t border-gray-100" />

                              {collections.map((col) => {
                                const selected =
                                  mountedCollection?.id === col.id;
                                return (
                                  <button
                                    key={col.id}
                                    type="button"
                                    onClick={() =>
                                      handleSetThreadMountedCollection(
                                        activeThread.id,
                                        col.id
                                      )
                                    }
                                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                      selected
                                        ? 'bg-[#EEF2FF] font-medium text-[#4F46E5]'
                                        : 'text-[#374151] hover:bg-[#F9FAFB]'
                                    }`}
                                  >
                                    <span className="truncate">{col.name}</span>
                                    <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-[#9CA3AF]">
                                      {col.paperCount} 篇
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {/* Promote / Archive into Topic Button */}
                      <div className="relative" ref={archiveMenuRef}>
                        <button
                          type="button"
                          onClick={() => setArchiveMenuOpen((o) => !o)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-[#EEF2FF] px-3 py-1.5 text-xs font-medium text-[#4F46E5] transition-colors hover:bg-indigo-100 whitespace-nowrap"
                        >
                          <FolderInput className="h-3.5 w-3.5" />
                          <span>归入课题</span>
                          <ChevronDown className="h-3 w-3" />
                        </button>

                        {archiveMenuOpen && (
                          <div className="absolute right-0 top-full z-40 mt-1.5 w-72 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-xl">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenPromoteModal(activeThread.id)
                              }
                              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-[#EEF2FF]"
                            >
                              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#111827]">
                                  升格为全新研究课题
                                </div>
                                <div className="mt-0.5 text-[10.5px] text-[#6B7280]">
                                  Agent 自动提炼核心研究问题并初始化研究画布
                                </div>
                              </div>
                            </button>

                            <div className="my-1.5 border-t border-gray-100" />

                            <div className="px-2.5 py-1 text-[10.5px] font-medium text-[#9CA3AF]">
                              移入已有研究课题
                            </div>
                            <div className="max-h-48 space-y-0.5 overflow-y-auto">
                              {topics.map((tp) => (
                                <button
                                  key={tp.id}
                                  type="button"
                                  onClick={() =>
                                    handleMoveThreadToTopic(
                                      activeThread.id,
                                      tp.id
                                    )
                                  }
                                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[#374151] transition-colors hover:bg-[#F9FAFB] hover:text-[#4F46E5]"
                                >
                                  <span className="inline-flex min-w-0 items-center gap-2">
                                    <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                                    <span className="truncate font-medium">
                                      {tp.title}
                                    </span>
                                  </span>
                                  <span className="shrink-0 text-[10.5px] text-[#9CA3AF]">
                                    移入 →
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setCanvasMode((curr) =>
                            curr === 'closed' ? 'split' : 'closed'
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isCanvasOpen
                            ? 'border-indigo-200 bg-[#EEF2FF] text-[#4F46E5]'
                            : 'border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <PanelRightOpen className="h-3.5 w-3.5" />
                        <span>
                          {isCanvasOpen ? '收起研究画布' : '打开研究画布'}
                        </span>
                      </button>

                      <div className="relative" ref={exportMenuRef}>
                        <button
                          type="button"
                          onClick={() => setExportMenuOpen((o) => !o)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB] whitespace-nowrap"
                        >
                          {exportedFeedback ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="text-emerald-700">已导出</span>
                            </>
                          ) : (
                            <>
                              <Download className="h-3.5 w-3.5" />
                              <span>导出</span>
                              <ChevronDown className="h-3 w-3 text-[#9CA3AF]" />
                            </>
                          )}
                        </button>

                        {exportMenuOpen && (
                          <div className="absolute right-0 top-full z-40 mt-1.5 w-60 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-lg">
                            <button
                              type="button"
                              onClick={handleExportThread}
                              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#F9FAFB]"
                            >
                              <Download className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-[#111827]">
                                  导出当前自由探索对话（.md）
                                </div>
                                <div className="mt-0.5 text-[10.5px] text-[#9CA3AF]">
                                  保留全部脑暴记录与跨库引用
                                </div>
                              </div>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="hidden min-w-0 items-center gap-2 text-xs sm:flex">
                      <span className="truncate font-semibold text-[#111827]">
                        {activeTopicMeta.title}
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB]">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const matched = collections.find(
                            (c) => c.name === activeTopicMeta.collectionName
                          );
                          handleOpenCollections(matched?.id);
                        }}
                        className="truncate text-[#6B7280] transition-colors hover:text-[#4F46E5]"
                      >
                        {activeTopicMeta.collectionName} (
                        <span className="tabular-nums">
                          {activeTopicMeta.paperCount}
                        </span>
                        篇)
                      </button>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCanvasMode((curr) =>
                            curr === 'closed' ? 'split' : 'closed'
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isCanvasOpen
                            ? 'border-indigo-200 bg-[#EEF2FF] text-[#4F46E5]'
                            : 'border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <PanelRightOpen className="h-3.5 w-3.5" />
                        <span>
                          {isCanvasOpen ? '收起研究画布' : '打开研究画布'}
                        </span>
                      </button>

                      <div className="relative" ref={exportMenuRef}>
                        <button
                          type="button"
                          onClick={() => setExportMenuOpen((o) => !o)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB] whitespace-nowrap"
                        >
                          {exportedFeedback ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="text-emerald-700">已导出</span>
                            </>
                          ) : (
                            <>
                              <Download className="h-3.5 w-3.5" />
                              <span>导出研究成果</span>
                              <ChevronDown className="h-3 w-3 text-[#9CA3AF]" />
                            </>
                          )}
                        </button>

                        {exportMenuOpen && (
                          <div className="absolute right-0 top-full z-40 mt-1.5 w-60 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-lg">
                            <button
                              type="button"
                              onClick={() => handleExportSynthesis('docx')}
                              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#F9FAFB]"
                            >
                              <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-[#111827]">
                                  导出综述稿（.docx）
                                </div>
                                <div className="mt-0.5 text-[10.5px] text-[#6B7280]">
                                  自动清洗为期刊成文 + 标准引文
                                </div>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleExportSynthesis('md')}
                              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#F9FAFB]"
                            >
                              <Download className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-[#111827]">
                                  导出综述稿（.md）
                                </div>
                                <div className="mt-0.5 text-[10.5px] text-[#6B7280]">
                                  自动清洗为期刊成文 + 标准引文
                                </div>
                              </div>
                            </button>

                            <div className="my-1 border-t border-gray-100" />

                            <button
                              type="button"
                              onClick={handleExportThread}
                              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#F9FAFB]"
                            >
                              <Download className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-[#374151]">
                                  导出当前研究对话（.md）
                                </div>
                                <div className="mt-0.5 text-[10.5px] text-[#9CA3AF]">
                                  保留追问记录与溯源步骤
                                </div>
                              </div>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </header>
            )}

            {/* Split / Fullscreen Container */}
            <div className="flex min-h-0 flex-1 overflow-hidden">
              {/* Left / Centered Conversation Column (hidden in Fullscreen Focus Mode) */}
              <section
                className={`sx-chat ${
                  isFullscreen
                    ? 'hidden'
                    : isCanvasOpen
                      ? 'hidden lg:flex lg:w-[37%] lg:border-r lg:border-[#ededed]'
                      : 'flex w-full'
                } min-h-0 flex-col bg-white transition-all duration-200`}
              >
                {/* Breathable Scrollable Conversation Feed */}
                <div ref={feedRef} aria-label="Agent 对话" className="sx-feed workbench-scroll min-h-0 flex-1 overflow-y-auto">
                  <div className="mx-auto max-w-[760px] space-y-6">
                    {messages.length === 0 ? (
                      <div className="py-10 space-y-8">
                        <div className="space-y-2 text-center">
                          <h1 className="mx-auto max-w-xl font-display text-lg font-semibold leading-snug text-[#111827]">
                            {isFreeChat
                              ? '自由学术探索与跨库对话'
                              : coreQuestion}
                          </h1>
                          <p className="text-xs text-[#6B7280]">
                            {isFreeChat
                              ? mountedCollection
                                ? `已临时挂载「${mountedCollection.name}」· 支持开放式脑暴或输入 @ 引用文献`
                                : '未绑定特定研究课题 · 支持选题脑暴、段落润色、方法论诊断与跨库 @ 引用'
                              : `已挂载「${activeTopicMeta.collectionName}」· 在下方直接提问，或输入 @ 引用文献与分析视角`}
                          </p>
                        </div>

                      </div>
                    ) : (
                      messages.map((msg, index) => {
                        if (msg.isSyncNotice) {
                          return (
                            <div
                              key={msg.id}
                              className="flex justify-center py-0.5"
                            >
                              <div className="inline-flex max-w-[92%] items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/75 px-3 py-1.5 text-[11px] leading-snug text-amber-900">
                                <span className="font-semibold">✎</span>
                                <span>{msg.content}</span>
                              </div>
                            </div>
                          );
                        }

                        if (msg.role === 'user') {
                          return (
                            <div key={msg.id} data-chat-latest={index===messages.length-2 ? '' : undefined}>
                              <ChatQuestion question={msg.content} fill={fillPrompt}/>
                            </div>
                          );
                        }

                        const visual = figureFor(msg.id);
                        return (
                          <div key={msg.id} className="space-y-3">
                            {visual && <AgentReading
                              key={activeThread.id+':'+msg.id} figure={visual}
                              change={next=>setFigure(msg.id,next)}
                              shelf={shelf} cards={chatCards} fill={fillPrompt}
                            />}
                            {(!visual || msg.steps) && <>
                            {msg.steps && msg.steps.length > 0 && (
                              <div className="space-y-1.5">
                                {msg.steps.map((step) => {
                                  const isOpen = !!expandedSteps[step.id];
                                  return (
                                    <div key={step.id} className="text-xs">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedSteps((prev) => ({
                                            ...prev,
                                            [step.id]: !prev[step.id]
                                          }))
                                        }
                                        className="inline-flex items-center gap-1.5 text-[#6B7280] hover:text-[#111827]"
                                      >
                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>{step.label}</span>
                                        <span className="text-[#9CA3AF]">
                                          · {step.meta}
                                        </span>
                                        {isOpen ? (
                                          <ChevronDown className="h-3 w-3" />
                                        ) : (
                                          <ChevronRight className="h-3 w-3" />
                                        )}
                                      </button>

                                      {isOpen && (
                                        <div className="mt-1.5 space-y-1 pl-5 text-[11.5px] text-[#6B7280]">
                                          {step.details.map((d, i) => (
                                            <div key={i}>· {d}</div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            <div className="text-[13.5px] leading-7 text-[#1F2937]">
                              <p>{msg.content}</p>
                            </div>

                            </>}
                            {/* Clean Artifact Links to Reveal Split Canvas */}
                            {(!visual || msg.depositable) && <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                              {msg.depositable && (
                                <button
                                  type="button"
                                  onClick={() => handleDepositToCard(msg.id)}
                                  disabled={msg.depositable.depositedToCard}
                                  className={`font-medium transition-colors whitespace-nowrap ${
                                    msg.depositable.depositedToCard
                                      ? 'text-emerald-700'
                                      : 'text-[#4F46E5] hover:underline'
                                  }`}
                                >
                                  {msg.depositable.depositedToCard
                                    ? '已固定至研究画布'
                                    : '固定到研究画布'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openCanvasTo('graph')}
                                className="font-medium text-[#6B7280] hover:text-[#4F46E5] whitespace-nowrap"
                              >
                                查看生成的观点图谱 →
                              </button>
                              <button
                                type="button"
                                onClick={() => openCanvasTo('matrix')}
                                className="font-medium text-[#6B7280] hover:text-[#4F46E5] whitespace-nowrap"
                              >
                                查看张力矩阵 →
                              </button>
                              <button
                                type="button"
                                onClick={() => openCanvasTo('synthesis')}
                                className="font-medium text-[#6B7280] hover:text-[#4F46E5] whitespace-nowrap"
                              >
                                长篇综述 →
                              </button>
                            </div>}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Minimalist Input Composer with @ Mention Popover */}
                <div className="sx-compose shrink-0 bg-white">
                  <div className="relative mx-auto max-w-[760px]">
                    <ChatPrompts key={activeThread.id} cards={chatCards} current={currentFigure}
                      fill={fillPrompt} starters={starterOptions} shelf={shelf} reopen={visual=>{
                        const id='read-'+crypto.randomUUID();
                        setFigure(id,visual);
                        appendMessagesToActiveThread([
                          {id:id+'-q',role:'user',timestamp:'刚刚',content:'重新查看「'+visual.points[visual.node].label+'」'},
                          {id,role:'agent',timestamp:'刚刚',content:visual.title}
                        ]);
                      }}/>
                    {/* @ Mention Dropdown */}
                    {mentionQuery !== null && filteredMentions.length > 0 && (
                      <div className="absolute bottom-full left-0 z-40 mb-2 w-80 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-lg">
                        <div className="border-b border-gray-100 px-3 py-2 text-[11px] font-medium text-[#6B7280]">
                          引用分析视角、文献或概念
                        </div>
                        <div className="max-h-60 overflow-y-auto p-1">
                          {filteredMentions.map((opt, idx) => {
                            const active = idx === mentionActiveIdx;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleInsertMention(opt);
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                  active
                                    ? 'bg-[#EEF2FF] text-[#4F46E5]'
                                    : 'text-[#111827] hover:bg-[#F9FAFB]'
                                }`}
                              >
                                <span className="truncate font-medium">
                                  {opt.insertText}
                                </span>
                                <span className="shrink-0 text-[11px] text-[#9CA3AF]">
                                  {opt.category}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-xs transition-colors focus-within:border-[#4F46E5]">
                      <textarea
                        ref={textareaRef}
                        aria-label="向 Sociex 提问"
                        rows={2}
                        value={promptInput}
                        onChange={handlePromptChange}
                        onKeyDown={(e) => {
                          if (e.nativeEvent.isComposing) return;
                          if (
                            mentionQuery !== null &&
                            filteredMentions.length > 0
                          ) {
                            if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              setMentionActiveIdx(
                                (i) => (i + 1) % filteredMentions.length
                              );
                              return;
                            }
                            if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              setMentionActiveIdx(
                                (i) =>
                                  (i - 1 + filteredMentions.length) %
                                  filteredMentions.length
                              );
                              return;
                            }
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleInsertMention(
                                filteredMentions[mentionActiveIdx]
                              );
                              return;
                            }
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              setMentionQuery(null);
                              return;
                            }
                          }

                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendCustomPrompt();
                          }
                        }}
                        placeholder={currentFigure ? '围绕“' + currentFigure.points[currentFigure.node].label + '”追问，或输入 @ 引用文献…' : '提一个研究问题，或输入 @ 引用文献…'}
                        className="w-full resize-none bg-transparent text-[13px] leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
                      />

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#9CA3AF]">
                          @ 引用文献或概念 · 原型演示
                        </span>
                        <button
                          type="button"
                          onClick={handleSendCustomPrompt}
                          disabled={!promptInput.trim()}
                          aria-label="发送"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white transition-colors hover:bg-indigo-700 disabled:opacity-35"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {isCanvasOpen && (
                <section aria-label="研究画布" className={`research-canvas flex min-h-0 min-w-0 flex-col bg-white ${isFullscreen ? 'w-full' : 'flex-1'}`}>
                  <header className="rc-header">
                    <nav aria-label="研究画布视图">
                      {([{ id: 'panorama', label: '全景' }, { id: 'graph', label: '图谱' }, { id: 'matrix', label: '矩阵' }, { id: 'synthesis', label: '综述' }] as const).map(tab =>
                        <button key={tab.id} aria-current={workspaceView === tab.id ? 'page' : undefined} onClick={() => setWorkspaceView(tab.id)}>{tab.label}</button>
                      )}
                    </nav>
                    <button className="rc-boundary" aria-controls="canvas-boundary" aria-expanded={boundaryOpen} onClick={() => setBoundaryOpen(v => !v)}>
                      问题边界 <ChevronDown size={14} className={boundaryOpen ? 'rotated' : ''}/>
                    </button>
                  </header>
                  <Reveal open={boundaryOpen} id="canvas-boundary">
                    <div className="rc-boundary-sheet">
                      {isFreeChat ? (
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded border border-indigo-200 bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-medium text-[#4F46E5] whitespace-nowrap">
                                自由探索临时画布
                              </span>
                              <span className="truncate text-xs font-semibold text-[#111827]">
                                {activeThread.title}
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] text-[#6B7280]">
                              {mountedCollection
                                ? `临时挂载文献库：${mountedCollection.name} · 点击顶部「归入课题」可将当前成果升格为正式研究课题资产`
                                : '未绑定课题草稿 · 可自由整理对比表格与概念草图，点击顶部「归入课题」即可正式沉淀'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenPromoteModal(activeThread.id)}
                            className="shrink-0 rounded-lg border border-indigo-200 bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-medium text-[#4F46E5] transition-colors hover:bg-indigo-100 whitespace-nowrap"
                          >
                            升格为新课题
                          </button>
                        </div>
                      ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {editingQuestion ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={questionDraft}
                                onChange={(e) =>
                                  setQuestionDraft(e.target.value)
                                }
                                className="w-full rounded-lg border border-indigo-300 px-3 py-1.5 text-xs font-medium text-[#111827] focus:outline-none"
                              />
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={scopeDraft}
                                  onChange={(e) =>
                                    setScopeDraft(e.target.value)
                                  }
                                  className="min-w-0 flex-1 rounded-lg border border-[#E5E7EB] px-3 py-1 text-[11px] text-[#4B5563] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={handleSaveCoreQuestion}
                                  className="rounded-lg bg-[#4F46E5] px-2.5 py-1 text-[11px] font-medium text-white"
                                >
                                  保存
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div
                              onClick={() => {
                                setQuestionDraft(coreQuestion);
                                setScopeDraft(coreScope);
                                setEditingQuestion(true);
                              }}
                              title="点击直接修改核心研究问题与边界"
                              className="cursor-text rounded-md p-1 -m-1 transition-colors hover:bg-[#F9FAFB]"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-semibold text-[#111827]">
                                  {coreQuestion}
                                </span>
                                {coreQuestionEdited && (
                                  <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 whitespace-nowrap">
                                    ✎ 已修订
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 text-[11px] text-[#6B7280]">
                                {coreScope}
                              </div>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (editingQuestion) {
                              setEditingQuestion(false);
                            } else {
                              setQuestionDraft(coreQuestion);
                              setScopeDraft(coreScope);
                              setEditingQuestion(true);
                            }
                          }}
                          className="shrink-0 rounded p-1 text-[#6B7280] hover:bg-gray-100 hover:text-[#111827]"
                          title="微调研究问题"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F4F6] p-1">
                        {subQuestions.map((sq) => {
                          const active = activeSubQuestion === sq.id;
                          const isEditingThis = editingSubQId === sq.id;
                          if (isEditingThis) {
                            return (
                              <div
                                key={sq.id}
                                className="inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 shadow-xs"
                              >
                                <input
                                  type="text"
                                  value={subQDraft}
                                  onChange={(e) => setSubQDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      handleSaveSubQuestion(sq.id);
                                    }
                                    if (e.key === 'Escape') {
                                      setEditingSubQId(null);
                                    }
                                  }}
                                  autoFocus
                                  className="w-36 border-b border-[#4F46E5] px-1 text-[11px] font-medium text-[#111827] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveSubQuestion(sq.id)}
                                  className="text-[#4F46E5]"
                                  aria-label="保存子问题"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingSubQId(null)}
                                  className="text-[#9CA3AF]"
                                  aria-label="取消"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={sq.id}
                              className={`group/sq inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-white text-[#111827] shadow-xs'
                                  : 'text-[#6B7280] hover:text-[#111827]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setActiveSubQuestion(sq.id)}
                                onDoubleClick={() => {
                                  if (sq.id === 'all') return;
                                  setEditingSubQId(sq.id);
                                  setSubQDraft(sq.label);
                                }}
                                title={
                                  sq.id === 'all'
                                    ? undefined
                                    : '点击筛选；双击可直接编辑子问题'
                                }
                              >
                                {sq.label}
                              </button>
                              {sq.humanEdited && (
                                <span
                                  title="已人工修订"
                                  className="text-[9.5px] text-amber-700"
                                >
                                  ✎
                                </span>
                              )}
                              {sq.id !== 'all' && (
                                <span className="inline-flex items-center gap-0.5 opacity-0 transition-opacity group-hover/sq:opacity-100">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSubQId(sq.id);
                                      setSubQDraft(sq.label);
                                    }}
                                    title="编辑子问题"
                                    className="rounded p-0.5 text-[#9CA3AF] hover:text-[#4F46E5]"
                                  >
                                    <Pencil className="h-2.5 w-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSubQuestion(sq.id)}
                                    title="删除子问题"
                                    className="rounded p-0.5 text-[#9CA3AF] hover:text-rose-600"
                                  >
                                    <X className="h-2.5 w-2.5" />
                                  </button>
                                </span>
                              )}
                            </div>
                          );
                        })}

                        {addingSubQ ? (
                          <div className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 shadow-xs">
                            <input
                              type="text"
                              value={newSubQDraft}
                              onChange={(e) => setNewSubQDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleAddSubQuestion();
                                if (e.key === 'Escape') setAddingSubQ(false);
                              }}
                              placeholder="输入新子问题..."
                              autoFocus
                              className="w-32 text-[11px] text-[#111827] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleAddSubQuestion}
                              className="text-[#4F46E5]"
                              aria-label="确认添加"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setAddingSubQ(false)}
                              className="text-[#9CA3AF]"
                              aria-label="取消"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setAddingSubQ(true)}
                            className="inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-[11px] font-medium text-[#4F46E5] hover:bg-white/70 whitespace-nowrap"
                          >
                            <Plus className="h-3 w-3" />
                            <span>子问题</span>
                          </button>
                        )}
                      </div>
                      <div className="rc-layout-options">
                        <button onClick={() => {setCanvasMode(isFullscreen ? 'split' : 'fullscreen'); setBoundaryOpen(false);}}>{isFullscreen ? '退出全屏' : '展开全屏'}</button>
                        <button onClick={() => {setCanvasMode('closed'); setBoundaryOpen(false);}}>收起研究画布</button>
                      </div>
                    </div>
                  </Reveal>
                  <div key={draftScope} className="contents">
                    <CanvasPage current={workspaceView} view="panorama">
                      <PanoramaAnswersTab
                        onOpenComparison={() => handleOpenCollections(scopeCollection?.id)}
                        key={activeSubQuestion}
                        coreQuestion={coreQuestion}
                        rows={tensionRows}
                        adoptedIds={adoptedDiffIds}
                        onAdopt={adoptDiff}
                        onViewDraft={viewDraftParagraph}
                        subQuestions={subQuestions}
                        cards={cards}
                        depositedAnswers={depositedAnswers}
                        activeSubQuestion={activeSubQuestion}
                        stances={stances}
                        notesByCard={notesByCard}
                        highlightedCardId={highlightedCardId}
                        onSetStance={handleSetStance}
                        onOpenTrace={(id) => handleOpenTraceDrawer(id)}
                        onLocateInGraph={handleLocateInGraph}
                        onInspectConcept={handleInspectConcept}
                        onUpdateCard={handleUpdateCard}
                        onCreateCard={handleCreateCard}
                        onDeleteCard={handleDeleteCard}
                        onMoveCardPath={handleMoveCardPath}
                      />
                    </CanvasPage>

                    <CanvasPage current={workspaceView} view="graph">
                      <HeterogeneousGraphTab
                        isFullscreen={isFullscreen}
                        coreQuestion={coreQuestion}
                        subQuestions={subQuestions}
                        activeSubQuestion={activeSubQuestion}
                        focusedLitNodeId={focusedLitNodeId}
                        litNodes={litNodes}
                        wikiEntries={wikiEntries}
                        edges={graphEdges}
                        onOpenTrace={(targetId) =>
                          handleOpenTraceDrawer(targetId)
                        }
                        onUpdateConcept={handleUpdateConcept}
                        onMoveConceptNode={handleMoveConceptNode}
                        onCreateConceptAnchor={handleCreateConceptAnchor}
                        onUpdateLitNode={handleUpdateLitNode}
                        onMoveLitNode={handleMoveLitNode}
                        onCreateLitNode={handleCreateLitNode}
                        onUpdateEdge={handleUpdateEdge}
                        onCreateEdge={handleCreateEdge}
                        onDeleteEdge={handleDeleteEdge}
                      />
                    </CanvasPage>

                    <CanvasPage current={workspaceView} view="matrix">
                      <TensionMatrixTab
                        isFullscreen={isFullscreen}
                        rows={visibleTensionRows}
                        cards={cards}
                        extraRefs={extraRefs}
                        adoptedIds={adoptedDiffIds}
                        onAdopt={adoptDiff}
                        onViewDraft={viewDraftParagraph}
                        onUpdateRow={handleUpdateTensionRow}
                        onCreateRow={handleCreateTensionRow}
                        onDeleteRow={handleDeleteTensionRow}
                        onOpenTrace={(id) => handleOpenTraceDrawer(id)}
                      />
                    </CanvasPage>

                    <CanvasPage current={workspaceView} view="synthesis">
                      <MultiGenreSynthesisTab
                        onAdoptDiff={adoptDiff}
                        linkedDiffId={linkedDiff?.origin.isConnected ? linkedDiff.diffId : undefined}
                        onReturnToComparison={() => {
                          pendingFocus.current = 'origin';
                          if (linkedDiff?.collectionId) handleOpenCollections(linkedDiff.collectionId);
                          setWorkspaceView(linkedDiff?.sourceView ?? 'panorama');
                        }}
                        isFullscreen={isFullscreen}
                        coreQuestion={coreQuestion}
                        coreScope={coreScope}
                        subQuestions={subQuestions}
                        tensionRows={tensionRows}
                        cards={cards}
                        extraRefs={extraRefs}
                        stances={stances}
                        notesByCard={notesByCard}
                        wikiEntries={wikiEntries}
                        graphEdges={graphEdges}
                        typology={synthesisTypology}
                        manuscriptsByTypology={manuscriptsByTypology}
                        onTypologyChange={setSynthesisTypology}
                        onUpdateManuscript={(typ, ms) =>
                          setTopicDrafts((prev) => ({
                            ...prev,
                            [draftScope]: {...(prev[draftScope] ?? initialDrafts), [typ]: ms}
                          }))
                        }
                        onOpenTrace={handleOpenTraceDrawer}
                        onOpenInReader={(targetId, pageNum) =>
                          handleOpenInReadingSpace(targetId, pageNum)
                        }
                        onAddNote={handleAddNote}
                        onNotifySync={pushSyncNotice}
                      />
                    </CanvasPage>
                  </div>
                </section>
              )}
            </div>

            {/* Floating Mini-Agent Capsule (100% Fullscreen Focus Mode Only) */}
            {isFullscreen && workspaceView !== 'panorama' && (
              <div className="pointer-events-none fixed bottom-5 left-1/2 z-40 flex w-full max-w-[580px] -translate-x-1/2 flex-col items-center px-4">
                {miniAgentOpen ? (
                  <div className="pointer-events-auto w-full overflow-hidden rounded-2xl border border-zinc-700/90 bg-[#18181B] text-[#FAF9F6] shadow-2xl">
                    <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        <span className="text-xs font-semibold text-[#FAF9F6]">
                          研究助手 · 全局画布协作者
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          · 当前：
                          {workspaceView === 'graph'
                              ? '概念图谱'
                              : workspaceView === 'matrix'
                                ? '张力矩阵'
                                : '长篇综述'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setMiniAgentOpen(false);
                            setCanvasMode('split');
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2 py-1 text-[10.5px] font-medium text-zinc-200 hover:bg-zinc-800 whitespace-nowrap"
                        >
                          <MessageSquare className="h-3 w-3" />
                          <span>切回分屏对话</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMiniAgentOpen(false)}
                          aria-label="收起研究助手胶囊"
                          className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {miniAgentReply && (
                      <div className="border-b border-zinc-800 bg-zinc-900/70 px-4 py-3 text-xs">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                          <span className="truncate">
                            问：{miniAgentReply.prompt}
                          </span>
                          {miniAgentReply.actionBadge && (
                            <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                              {miniAgentReply.actionBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 leading-relaxed text-zinc-100">
                          {miniAgentReply.answer}
                        </p>
                      </div>
                    )}

                    {/* Context-aware quick actions */}
                    <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3">
                      {(workspaceView === 'graph'
                        ? [
                            '连结核心文献与概念锚点',
                            '梳理中西方制度边界冲突',
                            '跳转到长篇综述撰写'
                          ]
                        : workspaceView === 'matrix'
                          ? [
                              '提炼跨情境制度边界总结',
                              '跳转到长篇综述撰写',
                              '查看结构拆解核验要点'
                            ]
                          : workspaceView === 'synthesis'
                            ? [
                                '检视跨文献边界张力论证',
                                '补充赶工游戏跨情境对比',
                                '切换图谱定位概念关系'
                              ]
                            : [
                                '归纳不同解释学派的核心分歧',
                                '提炼中西方制度边界张力',
                                '跳转到长篇综述撰写'
                              ]
                      ).map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => handleRunMiniAgentCommand(chip)}
                          className="rounded-lg border border-zinc-700/80 bg-zinc-800/80 px-2.5 py-1 text-[11px] text-zinc-200 transition-colors hover:border-amber-400/60 hover:text-white"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 p-3">
                      <input
                        type="text"
                        value={miniAgentInput}
                        onChange={(e) => setMiniAgentInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleRunMiniAgentCommand();
                          }
                        }}
                        autoFocus
                        placeholder="向全局画布助手提问，或下达连结概念、扩写综述指令..."
                        className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-[#FAF9F6] placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRunMiniAgentCommand()}
                        disabled={!miniAgentInput.trim()}
                        aria-label="发送助手指令"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-white transition-colors hover:bg-indigo-500 disabled:opacity-40"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMiniAgentOpen(true)}
                    className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-zinc-700/90 bg-[#18181B] px-5 py-2.5 text-xs font-medium text-[#FAF9F6] shadow-xl transition-all hover:scale-[1.01] hover:border-amber-400/70"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>唤醒研究助手 · 对当前全局画布提问...</span>
                    <span className="border-l border-zinc-700 pl-2.5 text-[10.5px] text-zinc-400">
                      Esc 退出全屏
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Promote Free Chat to Formal Research Topic Modal */}
      {promoteModalState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#E7E3DA] bg-[#FAF9F6] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#4F46E5]" />
                <h2 className="font-serif-academic text-base font-bold text-[#18181B]">
                  升格为全新研究课题
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPromoteModalState(null)}
                className="rounded-md p-1 text-[#71717A] hover:bg-black/5 hover:text-[#18181B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPromoteThread} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#18181B]">
                  课题名称
                </label>
                <input
                  type="text"
                  required
                  value={promoteModalState.title}
                  onChange={(e) =>
                    setPromoteModalState((prev) =>
                      prev ? { ...prev, title: e.target.value } : null
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-xs text-[#18181B] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#18181B]">
                    Agent 提炼的核心研究问题（课题锚点）
                  </label>
                  <span className="text-[10.5px] text-[#4F46E5]">
                    已从当前对话自动提炼
                  </span>
                </div>
                <textarea
                  rows={2}
                  required
                  value={promoteModalState.coreQuestion}
                  onChange={(e) =>
                    setPromoteModalState((prev) =>
                      prev ? { ...prev, coreQuestion: e.target.value } : null
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-xs leading-relaxed text-[#18181B] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#18181B]">
                  关联挂载 Collection 文献库
                </label>
                <select
                  value={promoteModalState.collectionName}
                  onChange={(e) =>
                    setPromoteModalState((prev) =>
                      prev ? { ...prev, collectionName: e.target.value } : null
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-xs text-[#18181B] focus:border-[#4F46E5] focus:outline-none"
                >
                  {collections.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}（{c.paperCount} 篇）
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-lg border border-[#E7E3DA] bg-white p-3.5 text-xs">
                <div className="font-semibold text-[#18181B]">
                  同步初始化至右侧研究画布的资产预览
                </div>
                <div className="mt-2 space-y-1.5 text-[11.5px] text-[#52525B]">
                  <div>
                    <span className="font-medium text-[#18181B]">
                      提取概念锚点：
                    </span>
                    {promoteModalState.extractedConcepts.join(' · ')}
                  </div>
                  <div>
                    <span className="font-medium text-[#18181B]">
                      关联参考脉络：
                    </span>
                    {promoteModalState.extractedRefs.join(' · ')}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E7E3DA] pt-3">
                <button
                  type="button"
                  onClick={() => setPromoteModalState(null)}
                  className="rounded-lg border border-[#E7E3DA] bg-white px-3.5 py-2 text-xs font-medium text-[#52525B] hover:bg-[#FAF9F6]"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-4 py-2 text-xs font-medium text-[#FAF9F6] hover:bg-zinc-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>确认升格并打开研究画布</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightweight Preferences Modal (Triggered from 1-Line Sidebar Footer) */}
      {prefsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="font-display text-sm font-semibold text-[#111827]">
                Personal Agent 研究偏好配置
              </h2>
              <button
                type="button"
                onClick={() => setPrefsModalOpen(false)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-[#E5E7EB] p-3.5">
                <div>
                  <div className="font-medium text-[#111827]">
                    社科研究视角记忆
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6B7280]">
                    劳动社会学视角 · 关注制度边界 · 先看方法论局限
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMemoryMuted((m) => !m)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    memoryMuted
                      ? 'border border-[#E5E7EB] bg-white text-[#6B7280]'
                      : 'bg-[#EEF2FF] text-[#4F46E5]'
                  }`}
                >
                  {memoryMuted ? '已暂停' : '运行中'}
                </button>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                <div className="font-medium text-[#111827]">跨天存疑提醒</div>
                <p className="mt-1 text-[11.5px] text-[#6B7280]">
                  2天前：对《算法霸权》北美去人际化结论的外推边界标记了存疑。
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPrefsModalOpen(false);
                    handleSelectTopic('digital-labor');
                    requestAnimationFrame(() => setTraceTargetId('card-rosenblat-2016'));
                  }}
                  className="mt-2 font-medium text-[#4F46E5] hover:underline"
                >
                  打开《算法霸权》原文与批注 →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {sourceWarning && (
        <div role="alert" className="fixed inset-x-4 bottom-5 z-[80] mx-auto flex w-fit max-w-full items-center gap-3 rounded-lg bg-stone-900 px-4 py-3 text-sm text-white">
          {sourceWarning}
          <button type="button" className="underline" onClick={() => setSourceWarning('')}>关闭</button>
        </div>
      )}
      {/* Concept Popover */}
      <ConceptPopover
        concept={activeConcept?.entry ?? null}
        anchorRect={activeConcept?.rect ?? null}
        isInWiki={
          !!activeConcept &&
          wikiEntries.some((w) => w.term === activeConcept.entry.term)
        }
        onSaveToWiki={handleSaveToWiki}
        onUpdateConcept={handleUpdateConceptFromPopover}
        onClose={() => setActiveConcept(null)}
      />

      {/* Slide-Over Source Excerpt & Annotation Trace Drawer */}
      <TraceDrawer
        isOpen={!!traceTargetId}
        card={resolvedTraceCard}
        extraRef={resolvedExtraRef}
        citedClaim={traceClaim}
        stance={resolvedTraceCard ? stances[resolvedTraceCard.id] : 'neutral'}
        notes={traceTargetId ? notesByCard[traceTargetId] || [] : []}
        onClose={() => {
          setTraceTargetId(null);
          setTraceClaim(null);
        }}
        onSetStance={handleSetStance}
        onAddNote={handleAddNote}
        onUpdateNote={handleUpdateNote}
        onDeleteNote={handleDeleteNote}
        onUpdateBasis={handleUpdateTraceBasis}
        onUpdateContextNote={handleUpdateTraceContextNote}
        onUpdateQuoteTranslation={handleUpdateTraceTranslation}
        onAddMetric={handleAddTraceMetric}
        onUpdateMetric={handleUpdateTraceMetric}
        onDeleteMetric={handleDeleteTraceMetric}
        onOpenInReadingSpace={handleOpenInReadingSpace}
      />
    </div>
  );
}
