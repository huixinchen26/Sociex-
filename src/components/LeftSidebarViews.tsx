import { useMemo, useState, useEffect, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  FolderOpen,
  Columns3, LayoutGrid,
  List,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  User,
  X
} from 'lucide-react';
import {
  CardStance,
  CollectionAlbum,
  LiteratureCard,
  LiteratureGraphNode,
  TimelineActivity,
  TopicConfig,
  WikiEntry
} from '../data/scholarData';

export type SidebarMacroView = 'dashboard' | 'collections';

interface LeftSidebarViewsProps {
  view: SidebarMacroView;
  topics: TopicConfig[];
  activeTopicTitle: string;
  collections: CollectionAlbum[];
  selectedCollectionId: string | null;
  comparisonTable?: ReactNode;
  cards: LiteratureCard[];
  litNodes: LiteratureGraphNode[];
  tensionCount: number;
  stances: Record<string, CardStance>;
  wikiEntries: WikiEntry[];
  timelineActivities: TimelineActivity[];
  onSelectCollection: (collectionId: string | null) => void;
  onCreateCollection: (payload: {
    name: string;
    scope: 'private' | 'shared';
    description: string;
    linkedTopicId: string;
  }) => void;
  onOpenCollections: (collectionId?: string) => void;
  onCreateTopic: (payload: {
    title: string;
    defaultQuestion: string;
    defaultScope: string;
    collectionName: string;
  }) => void;
  onUpdateWikiEntry: (
    id: string,
    updates: Partial<WikiEntry>,
    syncSummary: string
  ) => void;
  onCreateWikiEntry: (payload: {
    term: string;
    englishName: string;
    origin: string;
    scholars: string;
    definition: string;
    operationalizationSummary: string;
    relevance: string;
  }) => void;
  onEnterTopicWorkbench: (topicId?: string) => void;
  onResumeToWorkspace: (
    targetView: 'panorama' | 'graph' | 'matrix' | 'synthesis',
    targetCardId?: string,
    targetThreadId?: string,
    targetTopicId?: string,
    openCanvas?: boolean
  ) => void;
  onOpenTrace: (targetId: string) => void;
  onOpenInReader: (
    paperId: string,
    options?: { targetTab?: 'overview' | 'pdf'; focusQa?: boolean }
  ) => void;
  onPushPaperToTopic: (payload: {
    paperId: string;
    title: string;
    authorsYearShort: string;
    summary: string;
    topicId: string;
  }) => void;
}

export function LeftSidebarViews({
  view,
  topics,
  activeTopicTitle,
  collections,
  selectedCollectionId, comparisonTable,
  cards,
  litNodes,
  tensionCount,
  stances,
  wikiEntries,
  timelineActivities,
  onSelectCollection,
  onCreateCollection,
  onOpenCollections,
  onCreateTopic,
  onUpdateWikiEntry,
  onCreateWikiEntry,
  onEnterTopicWorkbench,
  onResumeToWorkspace,
  onOpenTrace,
  onOpenInReader,
  onPushPaperToTopic
}: LeftSidebarViewsProps) {
  const [collectionScopeTab, setCollectionScopeTab] = useState<
    'private' | 'shared'
  >('private');
  const [collectionQuery, setCollectionQuery] = useState<string>('');
  const [paperQuery, setPaperQuery] = useState<string>('');
  const [collectionLayoutMode, setCollectionLayoutMode] = useState<
    'table' | 'grid' | 'list'
  >('table');
  useEffect(()=>{
    setPaperQuery('');
    setCollectionLayoutMode('table');
    const scope = collections.find(c=>c.id===selectedCollectionId)?.scope;
    if (scope) setCollectionScopeTab(scope);
  },[selectedCollectionId]);
  const [collectionToast, setCollectionToast] = useState<string | null>(null);

  // Create Topic Modal
  const [createTopicOpen, setCreateTopicOpen] = useState<boolean>(false);
  const [newTopicTitle, setNewTopicTitle] = useState<string>('');
  const [newTopicQuestion, setNewTopicQuestion] = useState<string>('');
  const [newTopicScope, setNewTopicScope] = useState<string>('');
  const [newTopicCollection, setNewTopicCollection] = useState<string>(
    collections[0]?.name || '数字劳动与算法控制核心集'
  );

  // Create Collection Modal
  const [createColOpen, setCreateColOpen] = useState<boolean>(false);
  const [newColName, setNewColName] = useState<string>('');
  const [newColScope, setNewColScope] = useState<'private' | 'shared'>(
    'private'
  );
  const [newColDesc, setNewColDesc] = useState<string>('');
  const [newColTopicId, setNewColTopicId] = useState<string>(
    topics[0]?.id || 'digital-labor'
  );

  // Concept Operationalization Dictionary Modal
  const [dictOpen, setDictOpen] = useState<boolean>(false);
  const [dictQuery, setDictQuery] = useState<string>('');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editTerm, setEditTerm] = useState<string>('');
  const [editEnglish, setEditEnglish] = useState<string>('');
  const [editScholars, setEditScholars] = useState<string>('');
  const [editDefinition, setEditDefinition] = useState<string>('');
  const [editOperationalization, setEditOperationalization] =
    useState<string>('');
  const [editRelevance, setEditRelevance] = useState<string>('');

  const [addingConcept, setAddingConcept] = useState<boolean>(false);
  const [newConceptTerm, setNewConceptTerm] = useState<string>('');
  const [newConceptEnglish, setNewConceptEnglish] = useState<string>('');
  const [newConceptScholars, setNewConceptScholars] = useState<string>('');
  const [newConceptDef, setNewConceptDef] = useState<string>('');
  const [newConceptOp, setNewConceptOp] = useState<string>('');
  const [newConceptRel, setNewConceptRel] = useState<string>('');

  const doubtCount = useMemo(
    () =>
      cards.filter(
        (c) => stances[c.id] === 'tension' || !!c.crossContextWarning
      ).length,
    [cards, stances]
  );

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === selectedCollectionId) ?? null,
    [collections, selectedCollectionId]
  );

  const filteredCollections = useMemo(() => {
    const q = collectionQuery.trim().toLowerCase();
    return collections.filter((c) => {
      if (c.scope !== collectionScopeTab) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.linkedTopicTitle.toLowerCase().includes(q)
      );
    });
  }, [collections, collectionScopeTab, collectionQuery]);

  const collectionCoreCards = useMemo(() => {
    if (!activeCollection) return [];
    const matched = cards.filter((c) =>
      activeCollection.cardIds.includes(c.id)
    );
    const q = paperQuery.trim().toLowerCase();
    if (!q) return matched;
    return matched.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.authorsYearShort.toLowerCase().includes(q) ||
        c.basis.field.toLowerCase().includes(q) ||
        c.oneLineAnswer.toLowerCase().includes(q)
    );
  }, [activeCollection, cards, paperQuery]);

  const collectionExtraPapers = useMemo(() => {
    if (!activeCollection) return [];
    const q = paperQuery.trim().toLowerCase();
    if (!q) return activeCollection.extraPapers;
    return activeCollection.extraPapers.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.authorsYearShort.toLowerCase().includes(q) ||
        p.field.toLowerCase().includes(q) ||
        p.oneLineSummary.toLowerCase().includes(q)
    );
  }, [activeCollection, paperQuery]);

  const collectionPaperItems = useMemo(() => {
    const coreItems = collectionCoreCards.map((card) => {
      const isInGraph = litNodes.some(
        (n) =>
          n.traceTargetId === card.id ||
          n.authorsYear === card.authorsYearShort ||
          n.titleShort.includes(card.authorsYearShort.split(/[\s(]/)[0])
      );
      const warn = card.crossContextWarning || '';
      const isBoundaryDoubt =
        stances[card.id] === 'tension' ||
        warn.includes('不宜直接') ||
        warn.includes('制度边界') ||
        warn.includes('存在');
      const statusBadge = isBoundaryDoubt
        ? { label: '制度边界存疑', tone: 'amber' as const }
        : isInGraph
          ? { label: '已纳入图谱', tone: 'emerald' as const }
          : { label: '核心文献', tone: 'neutral' as const };

      return {
        id: card.id,
        readerPaperId: card.id,
        traceId: card.id,
        title: card.title,
        journalYear: `${card.journal} · ${card.year}`,
        pages: card.pages,
        authorsYearShort: card.authorsYearShort,
        field: card.basis.field,
        authorAndMethod: `${card.authorsYearShort.replace(/,\s*\d{4}.*$/, '')} · ${card.basis.method}`,
        summary: card.oneLineAnswer,
        statusBadge
      };
    });

    const extraItems = collectionExtraPapers.map((paper) => {
      const resolvedId = paper.traceTargetId || paper.id;
      const edited = cards.find(c=>c.id===resolvedId);
      const isInGraph = litNodes.some(
        (n) =>
          n.traceTargetId === resolvedId ||
          n.authorsYear === paper.authorsYearShort
      );
      const statusBadge = isInGraph
        ? { label: '已纳入图谱', tone: 'emerald' as const }
        : { label: '专题文献', tone: 'neutral' as const };

      return {
        id: paper.id,
        readerPaperId: resolvedId,
        traceId: paper.traceTargetId,
        title: paper.title,
        journalYear: `${paper.journal} · ${paper.year.split('·')[0].trim()}`,
        pages: paper.year,
        authorsYearShort: paper.authorsYearShort,
        field: edited?.basis.field ?? paper.field,
        authorAndMethod: `${paper.authorsYearShort.replace(/,\s*\d{4}.*$/, '')} · ${edited?.basis.method ?? paper.method}`,
        summary: edited?.oneLineAnswer ?? paper.oneLineSummary,
        statusBadge
      };
    });

    return [...coreItems, ...extraItems];
  }, [collectionCoreCards, collectionExtraPapers, litNodes, stances, cards]);

  const showCollectionToast = (msg: string) => {
    setCollectionToast(msg);
    setTimeout(() => {
      setCollectionToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const handleSubmitNewTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    onCreateTopic({
      title: newTopicTitle.trim(),
      defaultQuestion:
        newTopicQuestion.trim() ||
        `围绕「${newTopicTitle.trim()}」的核心机制、制度边界与经验张力如何建构？`,
      defaultScope:
        newTopicScope.trim() ||
        '研究边界：待在对话与研究画布中进一步校准时空与制度前提',
      collectionName: newTopicCollection
    });
    setCreateTopicOpen(false);
    setNewTopicTitle('');
    setNewTopicQuestion('');
    setNewTopicScope('');
  };

  const handleSubmitNewCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    onCreateCollection({
      name: newColName.trim(),
      scope: newColScope,
      description:
        newColDesc.trim() ||
        '新建社科研究文献合集，支持 Zotero 同步与原文页码溯源。',
      linkedTopicId: newColTopicId
    });
    setCollectionScopeTab(newColScope);
    setCreateColOpen(false);
    setNewColName('');
    setNewColDesc('');
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-white">
      {/* Scrollable Wide Content with Generous Whitespace */}
      <div className="workbench-scroll min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-5 md:px-8 md:py-7">
        <div className={view==='collections' && activeCollection?'mx-auto max-w-[1600px]':'mx-auto max-w-5xl space-y-10'}>
          {/* 1. Minimalist Academic Dashboard */}
          {view === 'dashboard' && (
            <>
              <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6">
                <div>
                  <h1 className="font-display text-xl font-semibold tracking-tight text-[#111827]">
                    学术空间看板
                  </h1>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    跨课题科研进度、近期精读文献与 Zotero Collections 资产总览
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCreateTopicOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB] whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#6B7280]" />
                    <span>新建研究课题</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterTopicWorkbench()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
                  >
                    <span>进入研究对话（{activeTopicTitle}）</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </header>

              {/* Clean 4-Metric Strip */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 p-4">
                  <div className="text-xs text-[#6B7280]">核心精读文献</div>
                  <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#111827]">
                    {cards.length}
                    <span className="ml-1 text-xs font-normal text-[#6B7280]">
                      篇
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 p-4">
                  <div className="text-xs text-[#6B7280]">已析出理论张力</div>
                  <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#111827]">
                    {tensionCount}
                    <span className="ml-1 text-xs font-normal text-[#6B7280]">
                      组
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDictOpen(true)}
                  className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 p-4 text-left transition-colors hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF]/30"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                    <span>概念操作化词典</span>
                    <span className="font-medium text-[#4F46E5]">
                      查看/编辑 →
                    </span>
                  </div>
                  <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#111827]">
                    {wikiEntries.length}
                    <span className="ml-1 text-xs font-normal text-[#6B7280]">
                      条
                    </span>
                  </div>
                </button>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]/60 p-4">
                  <div className="text-xs text-[#6B7280]">制度边界存疑</div>
                  <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#111827]">
                    {doubtCount}
                    <span className="ml-1 text-xs font-normal text-[#6B7280]">
                      处
                    </span>
                  </div>
                </div>
              </div>

              {/* Minimalist 6:4 Split */}
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-[3fr_2fr]">
                {/* Left: Cross-Day Research Memory */}
                <section>
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                    <h2 className="font-display text-sm font-semibold text-[#111827]">
                      跨天任务续接
                    </h2>
                    <span className="text-xs text-[#9CA3AF]">
                      {timelineActivities.length} 条记录
                    </span>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {timelineActivities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-start justify-between gap-4 py-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#6B7280]">
                            <span className="font-mono tabular-nums">
                              {act.timeLabel}
                            </span>
                            {act.topicTitle && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{act.topicTitle}</span>
                              </>
                            )}
                            {act.threadTitle && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#4F46E5]">
                                  {act.threadTitle}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="mt-1 text-xs font-semibold text-[#111827]">
                            {act.actionText}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                            {act.detail}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onResumeToWorkspace(
                              act.targetView,
                              act.targetCardId,
                              act.targetThreadId,
                              act.targetTopicId,
                              true
                            )
                          }
                          className="shrink-0 text-xs font-medium text-[#4F46E5] hover:underline whitespace-nowrap"
                        >
                          续接任务 →
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Right: Recent Papers + Collections */}
                <section className="space-y-8">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                      <h2 className="font-display text-sm font-semibold text-[#111827]">
                        近期精读文献
                      </h2>
                      <span className="text-xs text-[#9CA3AF]">点击精读原文</span>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {cards.slice(0, 4).map((card) => (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => onOpenInReader(card.id)}
                          className="group block w-full py-3 text-left transition-colors hover:bg-[#F9FAFB]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-medium text-[#111827] group-hover:text-[#4F46E5]">
                              {card.title}
                            </span>
                            <span className="shrink-0 text-[11px] font-medium text-[#4F46E5] opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap">
                              精读 →
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-[#6B7280]">
                            {card.authorsYearShort} · {card.basis.field}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                      <h2 className="font-display text-sm font-semibold text-[#111827]">
                        常用 Collections
                      </h2>
                      <button
                        type="button"
                        onClick={() => onOpenCollections()}
                        className="text-xs font-medium text-[#4F46E5] hover:underline whitespace-nowrap"
                      >
                        全部文献库 →
                      </button>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {collections.slice(0, 3).map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => onOpenCollections(col.id)}
                          className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[#F9FAFB]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-medium text-[#111827]">
                              {col.name}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-[#6B7280]">
                              {col.linkedTopicTitle} · {col.updatedAt}
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs tabular-nums text-[#6B7280]">
                            {col.cardIds.length + col.extraPapers.length} 条可比较
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* 2. Scite-Style Collections Literature Library */}
          {view === 'collections' && (
            <>
              {!activeCollection && <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6">
                <div>
                  <h1 className="font-display text-xl font-semibold tracking-tight text-[#111827]">
                    Collections 文献库
                  </h1>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    打开一个合集，对比文献的观点、论证和研究方法。
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNewColScope(collectionScopeTab);
                    setCreateColOpen(true);
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Collection</span>
                </button>
              </header>}

              {!activeCollection ? (
                <div className="space-y-6">
                  {/* Scite-Style Private / Shared Tabs + Search */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB]">
                    <div className="flex items-center gap-6">
                      <button
                        type="button"
                        onClick={() => setCollectionScopeTab('private')}
                        className={`border-b-2 pb-3 text-xs font-medium transition-colors whitespace-nowrap ${
                          collectionScopeTab === 'private'
                            ? 'border-[#4F46E5] font-semibold text-[#111827]'
                            : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        私人库（
                        <span className="tabular-nums">
                          {
                            collections.filter((c) => c.scope === 'private')
                              .length
                          }
                        </span>
                        ）
                      </button>

                      <button
                        type="button"
                        onClick={() => setCollectionScopeTab('shared')}
                        className={`border-b-2 pb-3 text-xs font-medium transition-colors whitespace-nowrap ${
                          collectionScopeTab === 'shared'
                            ? 'border-[#4F46E5] font-semibold text-[#111827]'
                            : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        共享库（
                        <span className="tabular-nums">
                          {
                            collections.filter((c) => c.scope === 'shared')
                              .length
                          }
                        </span>
                        ）
                      </button>
                    </div>

                    <div className="relative mb-2 w-full sm:w-64">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
                      <input
                        type="text"
                        value={collectionQuery}
                        onChange={(e) => setCollectionQuery(e.target.value)}
                        placeholder="搜索文献集合..."
                        className="w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] py-1.5 pl-8 pr-3 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Minimalist Collection List */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {filteredCollections.map((col) => (
                      <div
                        key={col.id}
                        className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-5 transition-colors hover:border-[#D1D5DB]"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setPaperQuery('');
                                onSelectCollection(col.id);
                              }}
                              className="flex min-w-0 items-center gap-2 text-left"
                            >
                              <FolderOpen className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                              <span className="truncate font-display text-sm font-semibold text-[#111827] hover:text-[#4F46E5]">
                                {col.name}
                              </span>
                            </button>
                            <span className="shrink-0 font-mono text-xs tabular-nums text-[#6B7280]">
                              {col.cardIds.length + col.extraPapers.length} 条可比较
                            </span>
                          </div>

                          <p className="mt-2.5 text-xs leading-relaxed text-[#6B7280]">
                            {col.description}
                          </p>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-[11px] text-[#6B7280]">
                          <span>
                            {col.ownerLabel || '个人文献库'} · {col.updatedAt}
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setPaperQuery('');
                                onSelectCollection(col.id);
                              }}
                              className="font-medium text-[#111827] hover:text-[#4F46E5] whitespace-nowrap"
                            >
                              文献对比表
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onEnterTopicWorkbench(col.linkedTopicId)
                              }
                              className="font-medium text-[#4F46E5] hover:underline whitespace-nowrap"
                            >
                              进入对话 →
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {filteredCollections.length === 0 && (
                    <div className="rounded-xl border border-dashed border-[#E5E7EB] p-10 text-center text-xs text-[#6B7280]">
                      当前筛选下暂无文献集合，可点击右上角「+ New Collection」创建。
                    </div>
                  )}
                </div>
              ) : (
                /* Selected collection: comparison table, cover grid or compact list */
                <div className="space-y-6">
                  {collectionToast && (
                    <div
                      role="status"
                      className="fixed bottom-5 right-6 z-50 flex items-center gap-2 rounded-xl border border-[#E7E3DA] bg-[#18181B] px-4 py-2.5 text-xs font-medium text-[#FAF9F6] shadow-xl"
                    >
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{collectionToast}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => onSelectCollection(null)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#111827]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>全部合集</span>
                      </button>
                      <h2 className="font-display text-base font-semibold text-[#111827]">
                        {activeCollection.name}
                      </h2>

                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {collectionLayoutMode !== 'table' && <div className="relative w-52">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
                        <input
                          type="text"
                          value={paperQuery}
                          onChange={(e) => setPaperQuery(e.target.value)}
                          placeholder="检索集合内文献..."
                          className="w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] py-1.5 pl-8 pr-3 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                        />
                      </div>}

                      {/* Collection layouts */}
                      <div
                        role="group"
                        aria-label="文献视图切换"
                        className="inline-flex items-center rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] p-0.5"
                      >
                        <button
                          type="button"
                          aria-pressed={collectionLayoutMode === 'table'}
                          onClick={() => setCollectionLayoutMode('table')}
                          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            collectionLayoutMode === 'table'
                              ? 'bg-[#18181B] text-[#FAF9F6] shadow-2xs'
                              : 'text-[#57534E] hover:text-[#18181B]'
                          }`}
                        >
                          <Columns3 className="h-3.5 w-3.5" />
                          <span>对比表</span>
                        </button>
                      <button
                          type="button"
                          aria-pressed={collectionLayoutMode === 'grid'}
                          onClick={() => setCollectionLayoutMode('grid')}
                          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            collectionLayoutMode === 'grid'
                              ? 'bg-[#18181B] text-[#FAF9F6] shadow-2xs'
                              : 'text-[#57534E] hover:text-[#18181B]'
                          }`}
                        >
                          <LayoutGrid className="h-3.5 w-3.5" />
                          <span>卡片网格</span>
                        </button>
                        <button
                          type="button"
                          aria-pressed={collectionLayoutMode === 'list'}
                          onClick={() => setCollectionLayoutMode('list')}
                          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            collectionLayoutMode === 'list'
                              ? 'bg-[#18181B] text-[#FAF9F6] shadow-2xs'
                              : 'text-[#57534E] hover:text-[#18181B]'
                          }`}
                        >
                          <List className="h-3.5 w-3.5" />
                          <span>紧凑列表</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onEnterTopicWorkbench(activeCollection.linkedTopicId)
                        }
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#4F46E5] hover:bg-[#F9FAFB] whitespace-nowrap"
                      >
                        <span>进入关联课题</span>
                      </button>
                    </div>
                  </div>

                  {collectionLayoutMode === 'table' ? (
                    <div className="research-canvas ct-library border-t border-gray-200">
                      {comparisonTable}
                    </div>
                  ) : collectionPaperItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center text-xs text-[#6B7280]">
                      该集合中暂无匹配文献。
                    </div>
                  ) : collectionLayoutMode === 'grid' ? (
                    /* AMiner-Style 3-Column Academic Paper Cover Grid */
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                      {collectionPaperItems.map((item) => {
                        const badgeClass =
                          item.statusBadge.tone === 'amber'
                            ? 'border-amber-200/90 bg-amber-50/90 text-[#92400E]'
                            : item.statusBadge.tone === 'emerald'
                              ? 'border-emerald-200/90 bg-emerald-50/80 text-emerald-800'
                              : 'border-[#E7E3DA] bg-white text-[#57534E]';

                        return (
                          <article
                            key={item.id}
                            onClick={() =>
                              onOpenInReader(item.readerPaperId, {
                                targetTab: 'overview'
                              })
                            }
                            className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#E7E3DA] bg-white transition-all hover:border-[#18181B]/35 hover:shadow-md"
                          >
                            {/* Upper Half: Warm Paper Cover Preview (#FAF9F6 + serif title + status badge) */}
                            <div className="border-b border-[#E7E3DA] bg-[#FAF9F6] px-5 pt-4 pb-5">
                              <div className="flex items-center justify-between gap-2 border-b border-[#E7E3DA]/80 pb-2.5">
                                <span className="truncate text-[11px] font-medium tabular-nums text-[#57534E]">
                                  {item.journalYear}
                                </span>
                                <span
                                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap ${badgeClass}`}
                                >
                                  {item.statusBadge.label}
                                </span>
                              </div>

                              <div className="flex min-h-[108px] flex-col items-center justify-center pt-4 pb-1 text-center">
                                <h3 className="line-clamp-3 font-serif-academic text-[15px] font-bold leading-[1.45] text-[#18181B] transition-colors group-hover:text-[#4F46E5]">
                                  {item.title}
                                </h3>
                                <span className="mt-2 font-mono text-[10.5px] tabular-nums text-[#78716C]">
                                  {item.authorsYearShort} · {item.pages}
                                </span>
                              </div>
                            </div>

                            {/* Middle: Social Science Anchors */}
                            <div className="flex-1 space-y-2.5 px-5 py-4">
                              <div className="flex items-start gap-2 text-[11.5px] text-[#3F3F46]">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A3412]" />
                                <span className="line-clamp-1 font-medium">
                                  {item.field}
                                </span>
                              </div>

                              <div className="flex items-start gap-2 text-[11.5px] text-[#52525B]">
                                <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#78716C]" />
                                <span className="line-clamp-1">
                                  {item.authorAndMethod}
                                </span>
                              </div>

                              <p className="line-clamp-2 pt-0.5 text-[11.5px] leading-relaxed text-[#71717A]">
                                {item.summary}
                              </p>
                            </div>

                            {/* Bottom: Minimalist Quick Actions Bar */}
                            <div className="flex items-center justify-between gap-1.5 border-t border-[#E7E3DA]/80 bg-[#FAF9F6]/65 px-3.5 py-2.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenInReader(item.readerPaperId, {
                                    targetTab: 'pdf'
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#18181B] transition-colors hover:bg-white hover:text-[#4F46E5] whitespace-nowrap"
                              >
                                <BookOpen className="h-3 w-3" />
                                <span>精读与溯源</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenInReader(item.readerPaperId, {
                                    targetTab: 'overview',
                                    focusQa: true
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#52525B] transition-colors hover:bg-white hover:text-[#4F46E5] whitespace-nowrap"
                              >
                                <MessageSquare className="h-3 w-3" />
                                <span>问这篇论文</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onPushPaperToTopic({
                                    paperId: item.readerPaperId,
                                    title: item.title,
                                    authorsYearShort: item.authorsYearShort,
                                    summary: item.summary,
                                    topicId: activeCollection.linkedTopicId
                                  });
                                  showCollectionToast(
                                    `已将《${item.authorsYearShort}》推送至「${activeCollection.linkedTopicTitle}」`
                                  );
                                }}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#4F46E5] transition-colors hover:bg-[#EEF2FF] whitespace-nowrap"
                              >
                                <Compass className="h-3 w-3" />
                                <span>推送至课题</span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    /* Compact List View */
                    <div className="overflow-hidden rounded-xl border border-[#E7E3DA] bg-white">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E7E3DA] bg-[#FAF9F6] text-[11px] font-medium text-[#57534E]">
                            <th className="w-[30%] px-5 py-3">篇名与出处</th>
                            <th className="w-[24%] px-4 py-3">讨论基石</th>
                            <th className="w-[28%] px-4 py-3">核心研究发现</th>
                            <th className="w-[18%] px-5 py-3 text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E7E3DA]/60">
                          {collectionPaperItems.map((item) => (
                            <tr
                              key={item.id}
                              onClick={() =>
                                onOpenInReader(item.readerPaperId, {
                                  targetTab: 'overview'
                                })
                              }
                              className="cursor-pointer align-top transition-colors hover:bg-[#FAF9F6]/70"
                            >
                              <td className="px-5 py-4">
                                <div className="font-serif-academic font-semibold text-[#18181B]">
                                  {item.title}
                                </div>
                                <div className="mt-1 text-[11px] text-[#78716C]">
                                  {item.authorsYearShort} · {item.journalYear} ·{' '}
                                  <span className="tabular-nums">
                                    {item.pages}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-4 text-[11px] leading-relaxed text-[#52525B]">
                                <div>{item.field}</div>
                                <div className="mt-0.5 text-[#78716C]">
                                  {item.authorAndMethod}
                                </div>
                              </td>
                              <td className="px-4 py-4 leading-relaxed text-[#3F3F46]">
                                {item.summary}
                              </td>
                              <td className="px-5 py-4 text-right">
                                <div className="inline-flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenInReader(item.readerPaperId, {
                                        targetTab: 'overview'
                                      });
                                    }}
                                    className="text-xs font-medium text-[#18181B] hover:text-[#4F46E5] whitespace-nowrap"
                                  >
                                    概览主页
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenInReader(item.readerPaperId, {
                                        targetTab: 'pdf'
                                      });
                                    }}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline whitespace-nowrap"
                                  >
                                    <BookOpen className="h-3.5 w-3.5" />
                                    <span>PDF 精读</span>
                                  </button>
                                  {item.traceId && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenTrace(item.traceId!);
                                      }}
                                      className="text-[11px] text-[#78716C] hover:text-[#18181B] whitespace-nowrap"
                                    >
                                      基石卡
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create New Research Topic Modal */}
      {createTopicOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="font-display text-sm font-semibold text-[#111827]">
                新建研究课题
              </h2>
              <button
                type="button"
                onClick={() => setCreateTopicOpen(false)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitNewTopic} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#374151]">
                  课题名称
                </label>
                <input
                  type="text"
                  required
                  value={newTopicTitle}
                  onChange={(e) => setNewTopicTitle(e.target.value)}
                  placeholder="例如：县域电商直播劳动治理"
                  className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151]">
                  核心研究问题
                </label>
                <textarea
                  rows={2}
                  value={newTopicQuestion}
                  onChange={(e) => setNewTopicQuestion(e.target.value)}
                  placeholder="可选，默认自动生成核心研究问题"
                  className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151]">
                  挂载 Collection
                </label>
                <select
                  value={newTopicCollection}
                  onChange={(e) => setNewTopicCollection(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs focus:border-[#4F46E5] focus:outline-none"
                >
                  {collections.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}（{c.paperCount} 篇）
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateTopicOpen(false)}
                  className="rounded-lg border border-[#E5E7EB] px-3.5 py-2 text-xs font-medium text-[#374151] hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  创建并开启对话
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create New Collection Modal (Scite-style + New Collection) */}
      {createColOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="font-display text-sm font-semibold text-[#111827]">
                New Collection
              </h2>
              <button
                type="button"
                onClick={() => setCreateColOpen(false)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitNewCollection}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-[#374151]">
                  Collection 名称
                </label>
                <input
                  type="text"
                  required
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="例如：平台零工制度比较专题"
                  className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151]">
                  可见范围
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewColScope('private')}
                    className={`rounded-lg border py-2 text-xs font-medium ${
                      newColScope === 'private'
                        ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                        : 'border-[#E5E7EB] text-[#6B7280]'
                    }`}
                  >
                    私人库 (Private)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewColScope('shared')}
                    className={`rounded-lg border py-2 text-xs font-medium ${
                      newColScope === 'shared'
                        ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                        : 'border-[#E5E7EB] text-[#6B7280]'
                    }`}
                  >
                    共享库 (Shared)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151]">
                  关联研究课题
                </label>
                <select
                  value={newColTopicId}
                  onChange={(e) => setNewColTopicId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs focus:border-[#4F46E5] focus:outline-none"
                >
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151]">
                  合集简介
                </label>
                <textarea
                  rows={2}
                  value={newColDesc}
                  onChange={(e) => setNewColDesc(e.target.value)}
                  placeholder="说明收录文献的时间边界、方法类型或理论主题..."
                  className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateColOpen(false)}
                  className="rounded-lg border border-[#E5E7EB] px-3.5 py-2 text-xs font-medium text-[#374151] hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  创建 Collection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Editable Concept Operationalization Dictionary Modal */}
      {dictOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4 py-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setDictOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl border border-[#E5E7EB] bg-white shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#111827]">
                  概念操作化词典（Editable Concept Dictionary）
                </h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  支持原位精修任意概念的定义、操作化测量指标与代表学者，修改将同步锁定至图谱与综述引擎。
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAddingConcept((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>新增概念词条</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDictOpen(false)}
                  className="rounded-md p-1 text-[#6B7280] hover:bg-gray-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="border-b border-gray-100 px-6 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={dictQuery}
                  onChange={(e) => setDictQuery(e.target.value)}
                  placeholder="检索概念名称、英文术语、代表学者或测量指标..."
                  className="w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] py-1.5 pl-8 pr-3 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="workbench-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-4">
              {addingConcept && (
                <div className="rounded-xl border border-[#4F46E5]/30 bg-[#FAFAFE] p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-[#111827]">
                    新建概念词条
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={newConceptTerm}
                      onChange={(e) => setNewConceptTerm(e.target.value)}
                      placeholder="中文概念名 *"
                      className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newConceptEnglish}
                      onChange={(e) => setNewConceptEnglish(e.target.value)}
                      placeholder="英文术语（选填）"
                      className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newConceptScholars}
                      onChange={(e) => setNewConceptScholars(e.target.value)}
                      placeholder="提出或代表学者"
                      className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={newConceptDef}
                    onChange={(e) => setNewConceptDef(e.target.value)}
                    placeholder="核心学术界定 *"
                    className="w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    value={newConceptOp}
                    onChange={(e) => setNewConceptOp(e.target.value)}
                    placeholder="操作化测量指标或田野编码依据"
                    className="w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newConceptRel}
                    onChange={(e) => setNewConceptRel(e.target.value)}
                    placeholder="对核心研究问题的提示（选填）"
                    className="w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddingConcept(false)}
                      className="rounded-md border border-[#E5E7EB] bg-white px-3 py-1 text-xs text-[#6B7280]"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      disabled={!newConceptTerm.trim() || !newConceptDef.trim()}
                      onClick={() => {
                        onCreateWikiEntry({
                          term: newConceptTerm.trim(),
                          englishName: newConceptEnglish.trim() || 'New Concept',
                          origin: '研究者手动补充',
                          scholars: newConceptScholars.trim() || '研究者自建',
                          definition: newConceptDef.trim(),
                          operationalizationSummary:
                            newConceptOp.trim() || '待补充经验测量指标',
                          relevance:
                            newConceptRel.trim() || '用于补充当前课题分析维度'
                        });
                        setNewConceptTerm('');
                        setNewConceptEnglish('');
                        setNewConceptScholars('');
                        setNewConceptDef('');
                        setNewConceptOp('');
                        setNewConceptRel('');
                        setAddingConcept(false);
                      }}
                      className="rounded-md bg-[#4F46E5] px-3 py-1 text-xs font-medium text-white disabled:opacity-45"
                    >
                      保存词条
                    </button>
                  </div>
                </div>
              )}

              {wikiEntries
                .filter((w) => {
                  const q = dictQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    w.term.toLowerCase().includes(q) ||
                    w.englishName.toLowerCase().includes(q) ||
                    w.scholars.toLowerCase().includes(q) ||
                    w.definition.toLowerCase().includes(q) ||
                    w.operationalizationSummary.toLowerCase().includes(q)
                  );
                })
                .map((entry) => {
                  const isEditing = editingEntryId === entry.id;
                  return (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-[#E5E7EB] bg-white p-4"
                    >
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                              type="text"
                              value={editTerm}
                              onChange={(e) => setEditTerm(e.target.value)}
                              placeholder="概念名称"
                              className="rounded-md border border-[#4F46E5] px-2.5 py-1 text-xs font-semibold focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editEnglish}
                              onChange={(e) => setEditEnglish(e.target.value)}
                              placeholder="英文名"
                              className="rounded-md border border-[#E5E7EB] px-2.5 py-1 text-xs focus:border-[#4F46E5] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editScholars}
                              onChange={(e) => setEditScholars(e.target.value)}
                              placeholder="代表学者"
                              className="rounded-md border border-[#E5E7EB] px-2.5 py-1 text-xs focus:border-[#4F46E5] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10.5px] font-medium text-[#6B7280]">
                              概念定义
                            </label>
                            <textarea
                              rows={2}
                              value={editDefinition}
                              onChange={(e) =>
                                setEditDefinition(e.target.value)
                              }
                              className="w-full rounded-md border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10.5px] font-medium text-[#6B7280]">
                              操作化测量指标
                            </label>
                            <textarea
                              rows={2}
                              value={editOperationalization}
                              onChange={(e) =>
                                setEditOperationalization(e.target.value)
                              }
                              className="w-full rounded-md border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10.5px] font-medium text-[#6B7280]">
                              研究关联提示
                            </label>
                            <input
                              type="text"
                              value={editRelevance}
                              onChange={(e) => setEditRelevance(e.target.value)}
                              className="w-full rounded-md border border-[#E5E7EB] px-2.5 py-1 text-xs focus:border-[#4F46E5] focus:outline-none"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingEntryId(null)}
                              className="rounded-md border border-[#E5E7EB] px-3 py-1 text-xs text-[#6B7280]"
                            >
                              取消
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editTerm.trim()) return;
                                onUpdateWikiEntry(
                                  entry.id,
                                  {
                                    term: editTerm.trim(),
                                    englishName:
                                      editEnglish.trim() || entry.englishName,
                                    scholars:
                                      editScholars.trim() || entry.scholars,
                                    definition:
                                      editDefinition.trim() || entry.definition,
                                    operationalizationSummary:
                                      editOperationalization.trim() ||
                                      entry.operationalizationSummary,
                                    relevance:
                                      editRelevance.trim() || entry.relevance
                                  },
                                  `概念词典「${editTerm.trim()}」`
                                );
                                setEditingEntryId(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-[#4F46E5] px-3 py-1 text-xs font-medium text-white"
                            >
                              <Check className="h-3 w-3" />
                              保存并锁定
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="group/dict">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-semibold text-[#111827]">
                                {entry.term}
                              </span>
                              <span className="font-mono text-[11px] text-[#6B7280]">
                                {entry.englishName}
                              </span>
                              {entry.humanEdited && (
                                <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                  ✎ 已修订
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEntryId(entry.id);
                                setEditTerm(entry.term);
                                setEditEnglish(entry.englishName);
                                setEditScholars(entry.scholars);
                                setEditDefinition(entry.definition);
                                setEditOperationalization(
                                  entry.operationalizationSummary
                                );
                                setEditRelevance(entry.relevance);
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] px-2 py-1 text-[11px] font-medium text-[#374151] hover:border-[#4F46E5] hover:text-[#4F46E5]"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>编辑词条</span>
                            </button>
                          </div>
                          <div className="mt-1 text-[11px] text-[#6B7280]">
                            代表学者：{entry.scholars} · 来源：{entry.origin}
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-[#374151]">
                            {entry.definition}
                          </p>
                          <div className="mt-2 rounded-lg bg-[#F9FAFB] px-3 py-2 text-[11.5px] leading-relaxed text-[#4B5563]">
                            <strong className="text-[#111827]">
                              操作化测量：
                            </strong>
                            {entry.operationalizationSummary}
                          </div>
                          <div className="mt-1.5 text-[11px] text-[#4F46E5]">
                            研究提示：{entry.relevance}
                          </div>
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
  );
}
