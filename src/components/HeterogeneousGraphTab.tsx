import { MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  LocateFixed,
  Map as MapIcon,
  Maximize2,
  Minus,
  Plus,
  Sparkles,
  Target,
  Trash2,
  X
} from 'lucide-react';
import {
  GRAPH_RELATION_STYLE,
  GraphRelationType,
  HeteroGraphEdge,
  LiteratureGraphNode,
  SubQuestionItem,
  WikiEntry
} from '../data/scholarData';

type GraphFocusMode = 'all' | 'backbone' | 'conflict';
type GraphEntityType = 'question' | 'literature' | 'concept';

interface HeterogeneousGraphTabProps {
  isFullscreen?: boolean;
  coreQuestion: string;
  subQuestions: SubQuestionItem[];
  activeSubQuestion: string;
  focusedLitNodeId: string | null;
  litNodes: LiteratureGraphNode[];
  wikiEntries: WikiEntry[];
  edges: HeteroGraphEdge[];
  onOpenTrace: (traceTargetId: string) => void;
  onUpdateConcept: (
    id: string,
    updates: {
      term?: string;
      definition: string;
      operationalizationSummary: string;
    }
  ) => void;
  onMoveConceptNode: (id: string, x: number, y: number) => void;
  onCreateConceptAnchor: (payload: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
    linkedLitNodeId: string;
    relation: GraphRelationType;
    basisMicroNote: string;
  }) => void;
  onUpdateLitNode: (
    id: string,
    updates: {
      titleShort?: string;
      proposition?: string;
      field?: string;
      method?: string;
      theory?: string;
    }
  ) => void;
  onMoveLitNode: (id: string, x: number, y: number) => void;
  onCreateLitNode: (payload: {
    authorsYear: string;
    titleShort: string;
    proposition: string;
    field: string;
    method: string;
    theory: string;
    linkedConceptId?: string;
  }) => void;
  onUpdateEdge: (
    edgeId: string,
    updates: { relation: GraphRelationType; basisMicroNote: string }
  ) => void;
  onCreateEdge: (payload: {
    fromType: GraphEntityType;
    fromId: string;
    toType: 'literature' | 'concept';
    toId: string;
    relation: GraphRelationType;
    basisMicroNote: string;
  }) => string;
  onDeleteEdge: (edgeId: string) => void;
}

const Q_W = 360;
const Q_H = 88;
const Q_X = 415;
const Q_Y = 20;

const CONCEPT_W = 266;
const CONCEPT_H = 152;
const LIT_W = 258;
const LIT_H = 192;
const STAGE_W = 1320;
const STAGE_H = 740;

interface BoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function computeCurvedEdge(src: BoxRect, dst: BoxRect, offsetIndex: number) {
  const sxCenter = src.x + src.w / 2;
  const syCenter = src.y + src.h / 2;
  const txCenter = dst.x + dst.w / 2;
  const tyCenter = dst.y + dst.h / 2;

  const dx = txCenter - sxCenter;
  const dy = tyCenter - syCenter;

  let startX = sxCenter;
  let startY = syCenter;
  let endX = txCenter;
  let endY = tyCenter;

  const horizontal = Math.abs(dx) >= Math.abs(dy) * 1.15;
  if (horizontal) {
    if (dx >= 0) {
      startX = src.x + src.w;
      startY = syCenter;
      endX = dst.x - 4;
      endY = tyCenter;
    } else {
      startX = src.x;
      startY = syCenter;
      endX = dst.x + dst.w + 4;
      endY = tyCenter;
    }
  } else {
    if (dy >= 0) {
      startX = sxCenter;
      startY = src.y + src.h;
      endX = txCenter;
      endY = dst.y - 4;
    } else {
      startX = sxCenter;
      startY = src.y;
      endX = txCenter;
      endY = dst.y + dst.h + 4;
    }
  }

  const curveOffset = offsetIndex * 32;
  const cx1 = horizontal ? startX + (endX - startX) * 0.48 : startX + curveOffset;
  const cy1 = horizontal ? startY + curveOffset : startY + (endY - startY) * 0.46;
  const cx2 = horizontal ? startX + (endX - startX) * 0.52 : endX + curveOffset;
  const cy2 = horizontal ? endY + curveOffset : startY + (endY - startY) * 0.54;

  const path = `M ${startX} ${startY} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${endX} ${endY}`;
  const labelX = 0.125 * startX + 0.375 * cx1 + 0.375 * cx2 + 0.125 * endX;
  const labelY = 0.125 * startY + 0.375 * cy1 + 0.375 * cy2 + 0.125 * endY;

  return { path, labelX, labelY };
}

const EDGE_RELATIONS: GraphRelationType[] = [
  '继承',
  '理论修正',
  '条件性成立',
  '经验反驳',
  '概念拆分',
  '提出概念'
];

export function HeterogeneousGraphTab({
  isFullscreen = false,
  coreQuestion,
  subQuestions,
  activeSubQuestion,
  focusedLitNodeId,
  litNodes,
  wikiEntries,
  edges,
  onOpenTrace,
  onUpdateConcept,
  onMoveConceptNode,
  onCreateConceptAnchor,
  onUpdateLitNode,
  onMoveLitNode,
  onCreateLitNode,
  onUpdateEdge,
  onCreateEdge,
  onDeleteEdge
}: HeterogeneousGraphTabProps) {
  const [focusMode, setFocusMode] = useState<GraphFocusMode>('all');
  const [zoom, setZoom] = useState<number>(0.84);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 6, y: 6 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [minimapOpen, setMinimapOpen] = useState<boolean>(isFullscreen);
  const [containerSize, setContainerSize] = useState<{ w: number; h: number }>({
    w: 760,
    h: 560
  });
  const minimapDraggingRef = useRef<boolean>(false);

  // Edge Editor drafts when clicking an edge midpoint label
  const [edgeRelDraft, setEdgeRelDraft] =
    useState<GraphRelationType>('理论修正');
  const [edgeNoteDraft, setEdgeNoteDraft] = useState<string>('');

  // Concept inline double-click edit state
  const [editingConcept, setEditingConcept] = useState<{
    id: string;
    field: 'term' | 'definition' | 'op';
  } | null>(null);
  const [conceptDraft, setConceptDraft] = useState<string>('');

  // Literature inline double-click edit state
  const [editingLit, setEditingLit] = useState<{
    id: string;
    field: 'titleShort' | 'proposition' | 'field' | 'method' | 'theory';
  } | null>(null);
  const [litDraft, setLitDraft] = useState<string>('');

  // Create Concept Anchor Modal
  const [createConceptOpen, setCreateConceptOpen] = useState<boolean>(false);
  const [newTerm, setNewTerm] = useState<string>('');
  const [newEnglish, setNewEnglish] = useState<string>('');
  const [newDef, setNewDef] = useState<string>('');
  const [newOp, setNewOp] = useState<string>('');
  const [newLinkedLit, setNewLinkedLit] = useState<string>(
    litNodes[2]?.id ?? litNodes[0]?.id ?? ''
  );
  const [newRelation, setNewRelation] =
    useState<GraphRelationType>('提出概念');
  const [newMicroNote, setNewMicroNote] = useState<string>('');

  // Create Literature Node Modal
  const [createLitOpen, setCreateLitOpen] = useState<boolean>(false);
  const [newLitAuthorsYear, setNewLitAuthorsYear] = useState<string>('');
  const [newLitTitle, setNewLitTitle] = useState<string>('');
  const [newLitProp, setNewLitProp] = useState<string>('');
  const [newLitField, setNewLitField] = useState<string>('');
  const [newLitMethod, setNewLitMethod] = useState<string>('');
  const [newLitTheory, setNewLitTheory] = useState<string>('');
  const [newLitLinkedConcept, setNewLitLinkedConcept] = useState<string>('');

  // Node dragging state (local preview coords while dragging for 60fps smoothness)
  const [draggingNode, setDraggingNode] = useState<{
    type: 'concept' | 'literature';
    id: string;
    x: number;
    y: number;
  } | null>(null);

  // Drag-to-connect edge state
  const [connectDrag, setConnectDrag] = useState<{
    fromType: GraphEntityType;
    fromId: string;
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);

  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const panOriginRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);
  const nodeDragOriginRef = useRef<{
    type: 'concept' | 'literature';
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const conceptNodes = useMemo(
    () => wikiEntries.filter((w) => !!w.graphPosition),
    [wikiEntries]
  );

  // Sync edge editor drafts when selectedEdgeId changes
  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) ?? null;
  useEffect(() => {
    if (selectedEdge) {
      setEdgeRelDraft(selectedEdge.relation);
      setEdgeNoteDraft(selectedEdge.basisMicroNote);
    }
  }, [selectedEdge]);

  // Center on focused node if triggered from Panorama's "在图谱中定位"
  useEffect(() => {
    if (!focusedLitNodeId) return;
    const node = litNodes.find((n) => n.id === focusedLitNodeId);
    if (node) {
      setZoom(0.92);
      setPan({
        x: Math.max(-320, Math.min(40, 280 - node.x * 0.72)),
        y: -40
      });
    }
  }, [focusedLitNodeId, litNodes]);

  const toStageCoords = (clientX: number, clientY: number) => {
    const rect = canvasContainerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom
    };
  };

  const boxLookup = useMemo(() => {
    const map: Record<string, BoxRect> = {
      'question:core-question': { x: Q_X, y: Q_Y, w: Q_W, h: Q_H }
    };
    litNodes.forEach((n) => {
      const isDrag =
        draggingNode?.type === 'literature' && draggingNode.id === n.id;
      map[`literature:${n.id}`] = {
        x: isDrag ? draggingNode.x : n.x,
        y: isDrag ? draggingNode.y : n.y,
        w: LIT_W,
        h: LIT_H
      };
    });
    conceptNodes.forEach((c) => {
      const isDrag =
        draggingNode?.type === 'concept' && draggingNode.id === c.id;
      map[`concept:${c.id}`] = {
        x: isDrag ? draggingNode.x : c.graphPosition!.x,
        y: isDrag ? draggingNode.y : c.graphPosition!.y,
        w: CONCEPT_W,
        h: CONCEPT_H
      };
    });
    return map;
  }, [litNodes, conceptNodes, draggingNode]);

  useEffect(() => {
    const el = canvasContainerRef.current;
    if (!el) return;
    const updateSize = () => {
      setContainerSize({
        w: el.clientWidth || 760,
        h: el.clientHeight || 560
      });
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(updateSize);
      obs.observe(el);
      return () => obs.disconnect();
    }
  }, []);

  const handleFitToScreen = () => {
    const el = canvasContainerRef.current;
    const rects = Object.values(boxLookup);
    if (!el || rects.length === 0) return;

    const minX = Math.min(...rects.map((r) => r.x));
    const minY = Math.min(...rects.map((r) => r.y));
    const maxX = Math.max(...rects.map((r) => r.x + r.w));
    const maxY = Math.max(...rects.map((r) => r.y + r.h));

    const contentW = Math.max(240, maxX - minX);
    const contentH = Math.max(200, maxY - minY);
    const clientW = el.clientWidth || containerSize.w;
    const clientH = el.clientHeight || containerSize.h;
    const pad = isFullscreen ? 56 : 36;
    const availW = Math.max(220, clientW - pad * 2);
    const availH = Math.max(180, clientH - pad * 2);

    const nextZoom = Math.min(
      1.12,
      Math.max(
        0.38,
        +Math.min(availW / contentW, availH / contentH).toFixed(2)
      )
    );
    const nextPanX = Math.round(
      (clientW - contentW * nextZoom) / 2 - minX * nextZoom
    );
    const nextPanY = Math.round(
      (clientH - contentH * nextZoom) / 2 - minY * nextZoom
    );
    setZoom(nextZoom);
    setPan({ x: nextPanX, y: nextPanY });
  };

  useEffect(() => {
    if (isFullscreen) {
      setMinimapOpen(true);
      const timer = setTimeout(() => {
        handleFitToScreen();
      }, 90);
      return () => clearTimeout(timer);
    }
  }, [isFullscreen]);

  const MINI_W = 216;
  const MINI_H = 122;
  const miniScale = Math.min(MINI_W / STAGE_W, MINI_H / STAGE_H);

  const panToMinimapPoint = (
    clientX: number,
    clientY: number,
    rect: DOMRect
  ) => {
    const localX = Math.max(0, Math.min(MINI_W, clientX - rect.left));
    const localY = Math.max(0, Math.min(MINI_H, clientY - rect.top));
    const stageX = localX / miniScale;
    const stageY = localY / miniScale;
    setPan({
      x: Math.round(containerSize.w / 2 - stageX * zoom),
      y: Math.round(containerSize.h / 2 - stageY * zoom)
    });
  };

  const isNodeInSubQuestion = (sqList: string[]) =>
    activeSubQuestion === 'all' || sqList.includes(activeSubQuestion);

  const edgeMatchesFilters = (edge: HeteroGraphEdge) => {
    if (focusMode === 'backbone' && edge.focusCategory === 'conflict')
      return false;
    if (focusMode === 'conflict' && edge.focusCategory === 'backbone')
      return false;

    if (activeSubQuestion === 'all') return true;

    const checkNode = (type: GraphEntityType, id: string) => {
      if (type === 'question') return true;
      if (type === 'literature') {
        const l = litNodes.find((n) => n.id === id);
        return l ? isNodeInSubQuestion(l.subQuestions) : true;
      }
      const c = conceptNodes.find((n) => n.id === id);
      return c ? isNodeInSubQuestion(c.subQuestions) : true;
    };

    return (
      checkNode(edge.fromType, edge.fromId) && checkNode(edge.toType, edge.toId)
    );
  };

  const nodeActive = (
    type: 'literature' | 'concept',
    id: string,
    sqList: string[]
  ) => {
    if (!isNodeInSubQuestion(sqList)) return false;
    if (focusMode === 'all') return true;
    if (focusMode === 'backbone' && type === 'concept') return true;
    return edges.some(
      (e) =>
        edgeMatchesFilters(e) &&
        ((e.fromType === type && e.fromId === id) ||
          (e.toType === type && e.toId === id))
    );
  };

  const handleStageMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-graph-interactive]')) return;
    setSelectedEdgeId(null);
    setIsPanning(true);
    panOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y
    };
  };

  const handleStageMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (connectDrag) {
      const coords = toStageCoords(e.clientX, e.clientY);
      setConnectDrag((prev) =>
        prev ? { ...prev, currX: coords.x, currY: coords.y } : null
      );
      return;
    }

    if (nodeDragOriginRef.current) {
      const origin = nodeDragOriginRef.current;
      const dx = (e.clientX - origin.startClientX) / zoom;
      const dy = (e.clientY - origin.startClientY) / zoom;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        const nextX = Math.max(10, Math.round(origin.origX + dx));
        const nextY = Math.max(10, Math.round(origin.origY + dy));
        setDraggingNode({
          type: origin.type,
          id: origin.id,
          x: nextX,
          y: nextY
        });
      }
      return;
    }

    if (!isPanning || !panOriginRef.current) return;
    setPan({
      x: panOriginRef.current.panX + (e.clientX - panOriginRef.current.x),
      y: panOriginRef.current.panY + (e.clientY - panOriginRef.current.y)
    });
  };

  const handleStageMouseUp = (e: MouseEvent<HTMLDivElement>) => {
    if (connectDrag) {
      const targetEl = (e.target as HTMLElement).closest(
        '[data-node-drop-target]'
      ) as HTMLElement | null;
      if (targetEl) {
        const toType = targetEl.getAttribute('data-node-type') as
          | 'literature'
          | 'concept'
          | null;
        const toId = targetEl.getAttribute('data-node-id');
        if (
          toType &&
          toId &&
          !(toType === connectDrag.fromType && toId === connectDrag.fromId)
        ) {
          const newEdgeId = onCreateEdge({
            fromType: connectDrag.fromType,
            fromId: connectDrag.fromId,
            toType,
            toId,
            relation: '理论修正',
            basisMicroNote: '研究者手动建立语义关联（点击编辑依据）'
          });
          setSelectedEdgeId(newEdgeId);
        }
      }
      setConnectDrag(null);
      return;
    }

    if (nodeDragOriginRef.current) {
      if (draggingNode) {
        if (draggingNode.type === 'concept') {
          onMoveConceptNode(draggingNode.id, draggingNode.x, draggingNode.y);
        } else {
          onMoveLitNode(draggingNode.id, draggingNode.x, draggingNode.y);
        }
      }
      nodeDragOriginRef.current = null;
      setDraggingNode(null);
      return;
    }

    setIsPanning(false);
    panOriginRef.current = null;
  };

  const startConnectPortDrag = (
    e: MouseEvent,
    fromType: GraphEntityType,
    fromId: string
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const box = boxLookup[`${fromType}:${fromId}`];
    if (!box) return;
    const coords = toStageCoords(e.clientX, e.clientY);
    setConnectDrag({
      fromType,
      fromId,
      startX: box.x + box.w / 2,
      startY: box.y + box.h / 2,
      currX: coords.x,
      currY: coords.y
    });
  };

  const commitConceptInlineEdit = (concept: WikiEntry) => {
    if (!editingConcept || editingConcept.id !== concept.id) return;
    const val = conceptDraft.trim();
    const field = editingConcept.field;
    setEditingConcept(null);
    if (!val) return;

    if (field === 'term' && val !== concept.term) {
      onUpdateConcept(concept.id, {
        term: val,
        definition: concept.definition,
        operationalizationSummary: concept.operationalizationSummary
      });
    } else if (field === 'definition' && val !== concept.definition) {
      onUpdateConcept(concept.id, {
        definition: val,
        operationalizationSummary: concept.operationalizationSummary
      });
    } else if (field === 'op' && val !== concept.operationalizationSummary) {
      onUpdateConcept(concept.id, {
        definition: concept.definition,
        operationalizationSummary: val
      });
    }
  };

  const commitLitInlineEdit = (node: LiteratureGraphNode) => {
    if (!editingLit || editingLit.id !== node.id) return;
    const val = litDraft.trim();
    const field = editingLit.field;
    setEditingLit(null);
    if (!val) return;

    onUpdateLitNode(node.id, { [field]: val });
  };

  const handleSubmitNewConcept = () => {
    if (!newTerm.trim() || !newDef.trim()) return;
    onCreateConceptAnchor({
      term: newTerm.trim(),
      englishName: newEnglish.trim() || 'Construct',
      definition: newDef.trim(),
      operationalizationSummary:
        newOp.trim() || '测量维度：待补充田野可观测测量指标',
      linkedLitNodeId: newLinkedLit,
      relation: newRelation,
      basisMicroNote: newMicroNote.trim() || '基于当前文献讨论基石新增概念锚点'
    });
    setNewTerm('');
    setNewEnglish('');
    setNewDef('');
    setNewOp('');
    setNewMicroNote('');
    setCreateConceptOpen(false);
  };

  const handleSubmitNewLit = () => {
    if (!newLitAuthorsYear.trim() || !newLitProp.trim()) return;
    onCreateLitNode({
      authorsYear: newLitAuthorsYear.trim(),
      titleShort: newLitTitle.trim() || newLitAuthorsYear.trim(),
      proposition: newLitProp.trim(),
      field: newLitField.trim() || '待补充经验场域',
      method: newLitMethod.trim() || '质性田野研究',
      theory: newLitTheory.trim() || '组织/劳动过程理论',
      linkedConceptId: newLitLinkedConcept || undefined
    });
    setNewLitAuthorsYear('');
    setNewLitTitle('');
    setNewLitProp('');
    setNewLitField('');
    setNewLitMethod('');
    setNewLitTheory('');
    setCreateLitOpen(false);
  };

  const activeSubLabel =
    subQuestions.find((q) => q.id === activeSubQuestion)?.label || '全部子问题';

  return (
    <div className="flex h-full min-h-[540px] flex-col gap-3">
      {/* Top Canvas Filter Bar + Create Concept Anchor & Lit Node */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white p-1"
          role="group"
          aria-label="图谱筛选"
        >
          {(
            [
              { id: 'all', label: '显示全部' },
              { id: 'backbone', label: '仅看概念演化' },
              { id: 'conflict', label: '高亮边界冲突' }
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFocusMode(item.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                focusMode === item.id
                  ? 'bg-[#4F46E5] text-white'
                  : 'text-[#6B7280] hover:bg-gray-50 hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="hidden xl:inline text-[11px] text-[#9CA3AF]">
            双击文字编辑 · 拖拽节点调整布局 · 拖出边缘圆点连线
          </span>

          <button
            type="button"
            onClick={() => setCreateConceptOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>新建概念锚点</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNewLitLinkedConcept(conceptNodes[0]?.id || '');
              setCreateLitOpen(true);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-[#EEF2FF] px-2.5 py-1.5 text-xs font-medium text-[#4F46E5] transition-colors hover:bg-indigo-100 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>新建文献节点</span>
          </button>
        </div>
      </div>

      {/* Main Radial Graph Canvas */}
      <div
        ref={canvasContainerRef}
        onMouseDown={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
        onMouseLeave={handleStageMouseUp}
        style={{
          backgroundImage: 'radial-gradient(#D1D5DB 1px, transparent 1px)',
          backgroundSize: '20px 20px'
        }}
        className={`relative flex-1 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white select-none ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={{
            width: `${STAGE_W}px`,
            height: `${STAGE_H}px`,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'top left'
          }}
          className="relative transition-transform duration-75 ease-out"
        >
          {/* SVG Semantic Edges Layer */}
          <svg
            width={STAGE_W}
            height={STAGE_H}
            className="pointer-events-none absolute inset-0 overflow-visible"
          >
            <defs>
              {(Object.keys(GRAPH_RELATION_STYLE) as GraphRelationType[]).map(
                (rel) => (
                  <marker
                    key={rel}
                    id={`radial-arrow-${rel}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path
                      d="M 0 1.5 L 8.5 5 L 0 8.5 z"
                      fill={GRAPH_RELATION_STYLE[rel].stroke}
                    />
                  </marker>
                )
              )}
            </defs>

            {edges.map((edge, idx) => {
              const src = boxLookup[`${edge.fromType}:${edge.fromId}`];
              const dst = boxLookup[`${edge.toType}:${edge.toId}`];
              if (!src || !dst) return null;

              const style = GRAPH_RELATION_STYLE[edge.relation];
              const active = edgeMatchesFilters(edge);
              const isSelected = selectedEdgeId === edge.id;

              const siblingIndex = edges
                .slice(0, idx)
                .filter(
                  (e) =>
                    (e.fromId === edge.fromId && e.toId === edge.toId) ||
                    (e.fromId === edge.toId && e.toId === edge.fromId)
                ).length;

              const { path } = computeCurvedEdge(src, dst, siblingIndex);

              return (
                <g
                  key={edge.id}
                  style={{ opacity: active ? 1 : 0.14 }}
                  className="pointer-events-auto cursor-pointer transition-opacity duration-150"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEdgeId((curr) =>
                      curr === edge.id ? null : edge.id
                    );
                  }}
                >
                  <path
                    d={path}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                  />
                  <path
                    d={path}
                    fill="none"
                    stroke={style.stroke}
                    strokeWidth={isSelected ? 2.5 : 1.7}
                    strokeDasharray={style.dashed ? '5 4' : undefined}
                    markerEnd={`url(#radial-arrow-${edge.relation})`}
                  />
                </g>
              );
            })}

            {/* Live Drag-to-Connect Dashed Preview Line */}
            {connectDrag && (
              <line
                x1={connectDrag.startX}
                y1={connectDrag.startY}
                x2={connectDrag.currX}
                y2={connectDrag.currY}
                stroke="#4F46E5"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            )}
          </svg>

          {/* Edge Midpoint Relation Pills (Clickable to edit/delete) */}
          {edges.map((edge, idx) => {
            const src = boxLookup[`${edge.fromType}:${edge.fromId}`];
            const dst = boxLookup[`${edge.toType}:${edge.toId}`];
            if (!src || !dst) return null;

            const style = GRAPH_RELATION_STYLE[edge.relation];
            const active = edgeMatchesFilters(edge);
            const isSelected = selectedEdgeId === edge.id;

            const siblingIndex = edges
              .slice(0, idx)
              .filter(
                (e) =>
                  (e.fromId === edge.fromId && e.toId === edge.toId) ||
                  (e.fromId === edge.toId && e.toId === edge.fromId)
              ).length;

            const { labelX, labelY } = computeCurvedEdge(src, dst, siblingIndex);

            return (
              <button
                key={`lbl-${edge.id}`}
                type="button"
                data-graph-interactive="true"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedEdgeId((curr) =>
                    curr === edge.id ? null : edge.id
                  );
                }}
                style={{
                  left: `${labelX}px`,
                  top: `${labelY}px`,
                  transform: 'translate(-50%, -50%)',
                  opacity: active ? 1 : 0.14
                }}
                className={`absolute z-10 max-w-[186px] rounded-md border bg-white/95 px-2 py-1 text-left shadow-xs transition-all ${
                  isSelected
                    ? 'border-[#4F46E5] ring-2 ring-indigo-500/20'
                    : 'border-[#E5E7EB] hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span
                    className="text-[10px] font-semibold leading-tight"
                    style={{ color: style.textHex }}
                  >
                    {edge.relation}
                  </span>
                  {edge.humanEdited && (
                    <span className="text-[9px] text-amber-700">✎</span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-[9.5px] leading-tight text-[#6B7280]">
                  {edge.basisMicroNote}
                </div>
              </button>
            );
          })}

          {/* Top Gravity Center: Core Research Question Hub Node */}
          <div
            data-graph-interactive="true"
            style={{
              left: `${Q_X}px`,
              top: `${Q_Y}px`,
              width: `${Q_W}px`,
              minHeight: `${Q_H}px`
            }}
            className="group absolute z-20 rounded-xl border-2 border-[#4F46E5] bg-[#EEF2FF]/75 px-4 py-3 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-[#4F46E5]">
              <span className="inline-flex items-center gap-1">
                <Target className="h-3.5 w-3.5" />
                <span>核心研究问题引力中枢</span>
              </span>
              <span className="truncate font-normal text-[#6B7280]">
                {activeSubLabel}
              </span>
            </div>
            <p className="mt-1.5 font-display text-[12.5px] font-semibold leading-snug text-[#111827]">
              {coreQuestion}
            </p>
            {/* Bottom Connect Port */}
            <button
              type="button"
              data-connect-port="true"
              title="从此处拖出连线到概念或文献节点"
              onMouseDown={(e) =>
                startConnectPortDrag(e, 'question', 'core-question')
              }
              className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-[#4F46E5] opacity-0 shadow-xs transition-opacity group-hover:opacity-100 cursor-crosshair"
            />
          </div>

          {/* Middle Ring: Concept Anchor Nodes (Warm Amber Border, Draggable & Double-Click Editable) */}
          {conceptNodes.map((concept) => {
            const isDraggingThis =
              draggingNode?.type === 'concept' &&
              draggingNode.id === concept.id;
            const pos = isDraggingThis
              ? { x: draggingNode.x, y: draggingNode.y }
              : concept.graphPosition!;
            const active = nodeActive(
              'concept',
              concept.id,
              concept.subQuestions
            );
            const isEditingThis = editingConcept?.id === concept.id;

            return (
              <div
                key={concept.id}
                data-graph-interactive="true"
                data-node-drop-target="true"
                data-node-type="concept"
                data-node-id={concept.id}
                onMouseDown={(e) => {
                  if (
                    (e.target as HTMLElement).closest(
                      'input, textarea, button, [data-connect-port]'
                    ) ||
                    isEditingThis
                  ) {
                    return;
                  }
                  nodeDragOriginRef.current = {
                    type: 'concept',
                    id: concept.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origX: pos.x,
                    origY: pos.y
                  };
                }}
                style={{
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  width: `${CONCEPT_W}px`,
                  minHeight: `${CONCEPT_H}px`,
                  opacity: active ? 1 : 0.2
                }}
                className={`group absolute z-20 flex flex-col justify-between rounded-xl border-2 bg-[#FFFDF7] p-3 shadow-xs transition-opacity duration-150 ${
                  connectDrag && connectDrag.fromId !== concept.id
                    ? 'border-indigo-400 ring-2 ring-indigo-300/40'
                    : 'border-amber-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                      <Sparkles className="h-2.5 w-2.5" />
                      <span>概念锚点</span>
                    </span>
                    {concept.humanEdited && (
                      <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-medium text-amber-800">
                        ✎ 已修订
                      </span>
                    )}
                  </div>

                  {/* Double-click Term */}
                  {isEditingThis && editingConcept.field === 'term' ? (
                    <input
                      type="text"
                      autoFocus
                      value={conceptDraft}
                      onChange={(e) => setConceptDraft(e.target.value)}
                      onBlur={() => commitConceptInlineEdit(concept)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitConceptInlineEdit(concept);
                        if (e.key === 'Escape') setEditingConcept(null);
                      }}
                      className="mt-1.5 w-full rounded border border-amber-400 bg-white px-2 py-0.5 text-[12.5px] font-semibold text-amber-950 focus:outline-none"
                    />
                  ) : (
                    <h4
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingConcept({ id: concept.id, field: 'term' });
                        setConceptDraft(concept.term);
                      }}
                      title="双击修改概念名称"
                      className="mt-1.5 cursor-text font-display text-[13px] font-semibold text-amber-950 hover:underline decoration-amber-300 decoration-dashed"
                    >
                      概念：{concept.term}
                    </h4>
                  )}

                  {/* Double-click Definition */}
                  {isEditingThis && editingConcept.field === 'definition' ? (
                    <textarea
                      rows={3}
                      autoFocus
                      value={conceptDraft}
                      onChange={(e) => setConceptDraft(e.target.value)}
                      onBlur={() => commitConceptInlineEdit(concept)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          commitConceptInlineEdit(concept);
                        }
                        if (e.key === 'Escape') setEditingConcept(null);
                      }}
                      className="mt-1.5 w-full rounded border border-amber-400 bg-white px-2 py-1 text-[11px] leading-snug text-[#111827] focus:outline-none"
                    />
                  ) : (
                    <p
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingConcept({
                          id: concept.id,
                          field: 'definition'
                        });
                        setConceptDraft(concept.definition);
                      }}
                      title="双击改写核心定义"
                      className="mt-1 cursor-text text-[11px] leading-relaxed text-[#4B5563] hover:bg-amber-50/70"
                    >
                      {concept.definition}
                    </p>
                  )}

                  {/* Double-click Operationalization Summary */}
                  {isEditingThis && editingConcept.field === 'op' ? (
                    <input
                      type="text"
                      autoFocus
                      value={conceptDraft}
                      onChange={(e) => setConceptDraft(e.target.value)}
                      onBlur={() => commitConceptInlineEdit(concept)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitConceptInlineEdit(concept);
                        if (e.key === 'Escape') setEditingConcept(null);
                      }}
                      className="mt-2 w-full rounded border border-amber-400 bg-white px-2 py-1 text-[10px] text-amber-950 focus:outline-none"
                    />
                  ) : (
                    <div
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingConcept({ id: concept.id, field: 'op' });
                        setConceptDraft(concept.operationalizationSummary);
                      }}
                      title="双击修改操作化维度摘要"
                      className="mt-2 cursor-text border-t border-amber-200/70 pt-1.5 text-[10px] leading-snug text-amber-900 hover:bg-amber-50/70"
                    >
                      {concept.operationalizationSummary}
                    </div>
                  )}
                </div>

                {/* Drag-to-Connect Edge Ports */}
                <button
                  type="button"
                  data-connect-port="true"
                  title="拖出连线建立新语义关系"
                  onMouseDown={(e) =>
                    startConnectPortDrag(e, 'concept', concept.id)
                  }
                  className="absolute -right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-white bg-amber-600 opacity-0 shadow-xs transition-opacity group-hover:opacity-100 cursor-crosshair"
                />
                <button
                  type="button"
                  data-connect-port="true"
                  title="拖出连线建立新语义关系"
                  onMouseDown={(e) =>
                    startConnectPortDrag(e, 'concept', concept.id)
                  }
                  className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-amber-600 opacity-0 shadow-xs transition-opacity group-hover:opacity-100 cursor-crosshair"
                />
              </div>
            );
          })}

          {/* Outer Ring: Literature Proposition Nodes (Draggable & Double-Click Editable) */}
          {litNodes.map((node) => {
            const isDraggingThis =
              draggingNode?.type === 'literature' &&
              draggingNode.id === node.id;
            const pos = isDraggingThis
              ? { x: draggingNode.x, y: draggingNode.y }
              : { x: node.x, y: node.y };
            const active = nodeActive(
              'literature',
              node.id,
              node.subQuestions
            );
            const isFocused = focusedLitNodeId === node.id;
            const isEditingThis = editingLit?.id === node.id;

            return (
              <div
                key={node.id}
                data-graph-interactive="true"
                data-node-drop-target="true"
                data-node-type="literature"
                data-node-id={node.id}
                onMouseDown={(e) => {
                  if (
                    (e.target as HTMLElement).closest(
                      'input, textarea, button, [data-connect-port]'
                    ) ||
                    isEditingThis
                  ) {
                    return;
                  }
                  nodeDragOriginRef.current = {
                    type: 'literature',
                    id: node.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origX: pos.x,
                    origY: pos.y
                  };
                }}
                style={{
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  width: `${LIT_W}px`,
                  minHeight: `${LIT_H}px`,
                  opacity: active ? 1 : 0.2
                }}
                className={`group absolute z-20 flex flex-col justify-between rounded-xl border bg-white p-3.5 shadow-xs transition-all duration-150 ${
                  isFocused
                    ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/35'
                    : connectDrag && connectDrag.fromId !== node.id
                      ? 'border-indigo-400 ring-2 ring-indigo-300/40'
                      : 'border-indigo-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#4F46E5]">
                      {node.authorsYear}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {node.humanEdited && (
                        <span className="rounded border border-amber-200 bg-amber-50 px-1 py-0.5 text-[9.5px] font-medium text-amber-800">
                          ✎ 已修订
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenTrace(node.traceTargetId)}
                        className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#4F46E5] hover:underline whitespace-nowrap"
                      >
                        <BookOpen className="h-3 w-3" />
                        <span>溯源</span>
                      </button>
                    </div>
                  </div>

                  {/* Double-click TitleShort */}
                  {isEditingThis && editingLit.field === 'titleShort' ? (
                    <input
                      type="text"
                      autoFocus
                      value={litDraft}
                      onChange={(e) => setLitDraft(e.target.value)}
                      onBlur={() => commitLitInlineEdit(node)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitLitInlineEdit(node);
                        if (e.key === 'Escape') setEditingLit(null);
                      }}
                      className="mt-1.5 w-full rounded border border-indigo-400 bg-white px-2 py-0.5 text-[12px] font-semibold text-[#111827] focus:outline-none"
                    />
                  ) : (
                    <h4
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingLit({ id: node.id, field: 'titleShort' });
                        setLitDraft(node.titleShort);
                      }}
                      title="双击改写节点标题"
                      className="mt-1.5 cursor-text font-display text-[12.5px] font-semibold leading-snug text-[#111827] hover:underline decoration-indigo-300 decoration-dashed"
                    >
                      {node.titleShort}
                    </h4>
                  )}

                  {/* Double-click Proposition */}
                  {isEditingThis && editingLit.field === 'proposition' ? (
                    <textarea
                      rows={3}
                      autoFocus
                      value={litDraft}
                      onChange={(e) => setLitDraft(e.target.value)}
                      onBlur={() => commitLitInlineEdit(node)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          commitLitInlineEdit(node);
                        }
                        if (e.key === 'Escape') setEditingLit(null);
                      }}
                      className="mt-1 w-full rounded border border-indigo-400 bg-white px-2 py-1 text-[11px] leading-snug text-[#111827] focus:outline-none"
                    />
                  ) : (
                    <p
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingLit({ id: node.id, field: 'proposition' });
                        setLitDraft(node.proposition);
                      }}
                      title="双击改写核心命题摘要"
                      className="mt-1 cursor-text text-[11px] leading-relaxed text-[#4B5563] hover:bg-[#F9FAFB]"
                    >
                      {node.proposition}
                    </p>
                  )}
                </div>

                {/* Mandatory Basis of Discussion Footer (Double-click editable tags) */}
                <div className="mt-2.5 border-t border-indigo-100 pt-2">
                  <div className="text-[10px] font-semibold text-[#4F46E5]">
                    讨论基石 (双击标签编辑)
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-[#374151]">
                    {(['field', 'method', 'theory'] as const).map((bKey) => {
                      const labelPrefix =
                        bKey === 'field'
                          ? '场域：'
                          : bKey === 'method'
                            ? '方法：'
                            : '预设：';
                      const activeEdit =
                        isEditingThis && editingLit.field === bKey;
                      return activeEdit ? (
                        <input
                          key={bKey}
                          type="text"
                          autoFocus
                          value={litDraft}
                          onChange={(e) => setLitDraft(e.target.value)}
                          onBlur={() => commitLitInlineEdit(node)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitLitInlineEdit(node);
                            if (e.key === 'Escape') setEditingLit(null);
                          }}
                          className="w-full rounded border border-indigo-400 bg-white px-1.5 py-0.5 text-[10px] focus:outline-none"
                        />
                      ) : (
                        <span
                          key={bKey}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setEditingLit({ id: node.id, field: bKey });
                            setLitDraft(node.basis[bKey]);
                          }}
                          className="cursor-text rounded border border-[#E5E7EB] bg-[#F8F9FB] px-1.5 py-0.5 hover:border-indigo-300"
                        >
                          {labelPrefix}
                          {node.basis[bKey]}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Drag-to-Connect Edge Ports */}
                <button
                  type="button"
                  data-connect-port="true"
                  title="拖出连线建立新语义关系"
                  onMouseDown={(e) =>
                    startConnectPortDrag(e, 'literature', node.id)
                  }
                  className="absolute -right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-white bg-[#4F46E5] opacity-0 shadow-xs transition-opacity group-hover:opacity-100 cursor-crosshair"
                />
                <button
                  type="button"
                  data-connect-port="true"
                  title="拖出连线建立新语义关系"
                  onMouseDown={(e) =>
                    startConnectPortDrag(e, 'literature', node.id)
                  }
                  className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-[#4F46E5] opacity-0 shadow-xs transition-opacity group-hover:opacity-100 cursor-crosshair"
                />
              </div>
            );
          })}
        </div>

        {/* Selected Edge Editor Popover (Bottom-Left) */}
        {selectedEdge && (
          <div
            data-graph-interactive="true"
            className="absolute bottom-3.5 left-3.5 z-30 w-80 rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <span className="text-xs font-semibold text-[#111827]">
                编辑连线语义与对话依据
              </span>
              <button
                type="button"
                onClick={() => setSelectedEdgeId(null)}
                aria-label="关闭连线编辑"
                className="rounded p-0.5 text-[#9CA3AF] hover:bg-gray-100 hover:text-[#111827]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2.5 space-y-2.5 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-[#6B7280]">
                  语义关系类型
                </label>
                <select
                  value={edgeRelDraft}
                  onChange={(e) =>
                    setEdgeRelDraft(e.target.value as GraphRelationType)
                  }
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                >
                  {EDGE_RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6B7280]">
                  对话依据微注
                </label>
                <input
                  type="text"
                  value={edgeNoteDraft}
                  onChange={(e) => setEdgeNoteDraft(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteEdge(selectedEdge.id);
                    setSelectedEdgeId(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>删除连线</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateEdge(selectedEdge.id, {
                      relation: edgeRelDraft,
                      basisMicroNote:
                        edgeNoteDraft.trim() || selectedEdge.basisMicroNote
                    });
                    setSelectedEdgeId(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-3 py-1 text-[11px] font-medium text-white hover:bg-indigo-700"
                >
                  <Check className="h-3 w-3" />
                  <span>保存连线修订</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Floating Interactive Bird's-Eye Minimap */}
        {minimapOpen && (
          <div
            data-graph-interactive="true"
            className="absolute bottom-14 right-3.5 z-30 overflow-hidden rounded-xl border border-[#E7E3DA] bg-[#FAF9F6]/95 p-2 shadow-lg backdrop-blur-xs"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5 text-[10.5px] text-[#52525B]">
              <span className="font-medium text-[#18181B]">全局鹰眼缩略图</span>
              <span className="font-mono tabular-nums text-[#71717A]">
                {Math.round(zoom * 100)}%
              </span>
            </div>
            <svg
              width={MINI_W}
              height={MINI_H}
              viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
              onMouseDown={(e) => {
                e.stopPropagation();
                minimapDraggingRef.current = true;
                panToMinimapPoint(
                  e.clientX,
                  e.clientY,
                  e.currentTarget.getBoundingClientRect()
                );
              }}
              onMouseMove={(e) => {
                if (!minimapDraggingRef.current) return;
                e.stopPropagation();
                panToMinimapPoint(
                  e.clientX,
                  e.clientY,
                  e.currentTarget.getBoundingClientRect()
                );
              }}
              onMouseUp={() => {
                minimapDraggingRef.current = false;
              }}
              onMouseLeave={() => {
                minimapDraggingRef.current = false;
              }}
              className="block cursor-crosshair rounded-lg border border-[#E5E7EB] bg-white"
            >
              {/* Miniature Edges */}
              {edges.map((edge) => {
                const src = boxLookup[`${edge.fromType}:${edge.fromId}`];
                const dst = boxLookup[`${edge.toType}:${edge.toId}`];
                if (!src || !dst) return null;
                return (
                  <line
                    key={edge.id}
                    x1={src.x + src.w / 2}
                    y1={src.y + src.h / 2}
                    x2={dst.x + dst.w / 2}
                    y2={dst.y + dst.h / 2}
                    stroke="#CBD5E1"
                    strokeWidth={8}
                  />
                );
              })}

              {/* Miniature Core Question */}
              <rect
                x={Q_X}
                y={Q_Y}
                width={Q_W}
                height={Q_H}
                rx={24}
                fill="#4F46E5"
                opacity={0.85}
              />

              {/* Miniature Concept Nodes */}
              {conceptNodes.map((c) => {
                const b = boxLookup[`concept:${c.id}`];
                if (!b) return null;
                return (
                  <rect
                    key={c.id}
                    x={b.x}
                    y={b.y}
                    width={b.w}
                    height={b.h}
                    rx={20}
                    fill="#FEF3C7"
                    stroke="#D97706"
                    strokeWidth={10}
                  />
                );
              })}

              {/* Miniature Literature Nodes */}
              {litNodes.map((n) => {
                const b = boxLookup[`literature:${n.id}`];
                if (!b) return null;
                return (
                  <rect
                    key={n.id}
                    x={b.x}
                    y={b.y}
                    width={b.w}
                    height={b.h}
                    rx={20}
                    fill="#F3F4F6"
                    stroke="#374151"
                    strokeWidth={10}
                  />
                );
              })}

              {/* Current Viewport Box */}
              <rect
                x={-pan.x / zoom}
                y={-pan.y / zoom}
                width={containerSize.w / zoom}
                height={containerSize.h / zoom}
                rx={16}
                fill="rgba(79, 70, 229, 0.12)"
                stroke="#18181B"
                strokeWidth={14}
              />
            </svg>
          </div>
        )}

        {/* Bottom-Right Zoom, Fit-to-Screen & Minimap Bar */}
        <div
          data-graph-interactive="true"
          className="absolute bottom-3.5 right-3.5 z-30 flex items-center gap-1 rounded-lg border border-[#E7E3DA] bg-white/95 p-1 shadow-sm"
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.38, +(z - 0.1).toFixed(2)))}
            aria-label="缩小图谱"
            className="rounded p-1.5 text-[#374151] hover:bg-gray-100"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[44px] text-center font-mono text-[11px] font-medium tabular-nums text-[#111827]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(2)))}
            aria-label="放大图谱"
            className="rounded p-1.5 text-[#374151] hover:bg-gray-100"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <span className="mx-0.5 h-4 w-[1px] bg-[#E5E7EB]" />
          <button
            type="button"
            onClick={handleFitToScreen}
            title="计算全部节点外接边界并一键适应画布"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#18181B] hover:bg-[#FAF9F6] whitespace-nowrap"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#4F46E5]" />
            <span>适应屏幕</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(0.84);
              setPan({ x: 6, y: 6 });
            }}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#374151] hover:bg-gray-100 whitespace-nowrap"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            <span>重置</span>
          </button>
          <span className="mx-0.5 h-4 w-[1px] bg-[#E5E7EB]" />
          <button
            type="button"
            onClick={() => setMinimapOpen((o) => !o)}
            title="开启或收起鸟瞰缩略图"
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              minimapOpen
                ? 'bg-[#18181B] text-[#FAF9F6]'
                : 'text-[#374151] hover:bg-gray-100'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>鹰眼</span>
          </button>
        </div>
      </div>

      {/* Create New Concept Anchor Modal */}
      {createConceptOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/20 p-4 backdrop-blur-[1px]"
          onClick={() => setCreateConceptOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="新建概念锚点并沉淀至词典"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-amber-800">
                <Sparkles className="h-4 w-4" />
                <h3 className="font-display text-sm font-semibold text-[#111827]">
                  新建概念锚点（同步至概念操作化词典）
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateConceptOpen(false)}
                className="rounded p-1 text-[#6B7280] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-[#374151]">
                    概念名称
                  </label>
                  <input
                    type="text"
                    value={newTerm}
                    onChange={(e) => setNewTerm(e.target.value)}
                    placeholder="如：受控自主性"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">
                    英文构念
                  </label>
                  <input
                    type="text"
                    value={newEnglish}
                    onChange={(e) => setNewEnglish(e.target.value)}
                    placeholder="Bounded Autonomy"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#374151]">
                  核心定义演化
                </label>
                <textarea
                  rows={2}
                  value={newDef}
                  onChange={(e) => setNewDef(e.target.value)}
                  placeholder="阐述该概念在平台与传统工厂之间的演化含义..."
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-[#374151]">
                  操作化维度摘要
                </label>
                <input
                  type="text"
                  value={newOp}
                  onChange={(e) => setNewOp(e.target.value)}
                  placeholder="测量维度：如拒单率 / 路线微调频率"
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-[#374151]">
                    关联文献节点
                  </label>
                  <select
                    value={newLinkedLit}
                    onChange={(e) => setNewLinkedLit(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  >
                    {litNodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.authorsYear}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">
                    语义关系边
                  </label>
                  <select
                    value={newRelation}
                    onChange={(e) =>
                      setNewRelation(e.target.value as GraphRelationType)
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  >
                    {EDGE_RELATIONS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#374151]">
                  对话依据微注
                </label>
                <input
                  type="text"
                  value={newMicroNote}
                  onChange={(e) => setNewMicroNote(e.target.value)}
                  placeholder="如：基于专送站点排班裁量抽离"
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateConceptOpen(false)}
                className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-medium text-[#6B7280] hover:bg-gray-50"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSubmitNewConcept}
                disabled={!newTerm.trim() || !newDef.trim()}
                className="rounded-lg bg-[#4F46E5] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                创建锚点并沉淀词典
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Literature Node Modal */}
      {createLitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/20 p-4 backdrop-blur-[1px]"
          onClick={() => setCreateLitOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="新建文献节点"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#111827]">
                新建文献论点节点
              </h3>
              <button
                type="button"
                onClick={() => setCreateLitOpen(false)}
                className="rounded p-1 text-[#6B7280] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-[#374151]">
                    作者年份（必填）
                  </label>
                  <input
                    type="text"
                    value={newLitAuthorsYear}
                    onChange={(e) => setNewLitAuthorsYear(e.target.value)}
                    placeholder="如：Wood et al., 2019"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">
                    核心短标题
                  </label>
                  <input
                    type="text"
                    value={newLitTitle}
                    onChange={(e) => setNewLitTitle(e.target.value)}
                    placeholder="如：跨境远程零工的评分规训"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#374151]">
                  核心命题摘要（必填）
                </label>
                <textarea
                  rows={2}
                  value={newLitProp}
                  onChange={(e) => setNewLitProp(e.target.value)}
                  placeholder="提炼该文献的核心理论主张..."
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-[#374151]">
                    经验场域
                  </label>
                  <input
                    type="text"
                    value={newLitField}
                    onChange={(e) => setNewLitField(e.target.value)}
                    placeholder="东南亚远程市场"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">
                    研究方法
                  </label>
                  <input
                    type="text"
                    value={newLitMethod}
                    onChange={(e) => setNewLitMethod(e.target.value)}
                    placeholder="半结构化访谈"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">
                    理论预设
                  </label>
                  <input
                    type="text"
                    value={newLitTheory}
                    onChange={(e) => setNewLitTheory(e.target.value)}
                    placeholder="全球劳动过程"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
              </div>

              {conceptNodes.length > 0 && (
                <div>
                  <label className="block font-medium text-[#374151]">
                    默认关联概念锚点（可选）
                  </label>
                  <select
                    value={newLitLinkedConcept}
                    onChange={(e) => setNewLitLinkedConcept(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  >
                    <option value="">暂不自动连线</option>
                    {conceptNodes.map((c) => (
                      <option key={c.id} value={c.id}>
                        概念：{c.term}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateLitOpen(false)}
                className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-medium text-[#6B7280] hover:bg-gray-50"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSubmitNewLit}
                disabled={!newLitAuthorsYear.trim() || !newLitProp.trim()}
                className="rounded-lg bg-[#4F46E5] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                添加文献节点
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
