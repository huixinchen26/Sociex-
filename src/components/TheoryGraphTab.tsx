import { MouseEvent, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  LocateFixed,
  Minus,
  Plus,
  X
} from 'lucide-react';
import {
  CardStance,
  GraphEdgeData,
  GraphNodeData,
  RELATION_REGISTRY,
  RelationType
} from '../data/literatureData';

interface TheoryGraphTabProps {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  stances: Record<string, CardStance>;
  onOpenTrace: (targetId: string) => void;
}

const NODE_WIDTH = 236;
const NODE_HEIGHT = 152;
const STAGE_WIDTH = 1060;
const STAGE_HEIGHT = 540;

const ALL_RELATIONS: RelationType[] = [
  '继承',
  '理论修正',
  '条件性成立',
  '经验反驳',
  '概念拆分',
  '边界限定'
];

interface EdgeGeometry {
  path: string;
  labelX: number;
  labelY: number;
}

function computeEdgeGeometry(
  source: GraphNodeData,
  target: GraphNodeData,
  siblingOffsetIndex: number
): EdgeGeometry {
  const sxCenter = source.x + NODE_WIDTH / 2;
  const syCenter = source.y + NODE_HEIGHT / 2;
  const txCenter = target.x + NODE_WIDTH / 2;
  const tyCenter = target.y + NODE_HEIGHT / 2;

  const dx = txCenter - sxCenter;
  const dy = tyCenter - syCenter;

  let startX = sxCenter;
  let startY = syCenter;
  let endX = txCenter;
  let endY = tyCenter;

  // Choose clean box edge ports depending on relative node geometry
  if (Math.abs(dx) >= Math.abs(dy) * 0.85) {
    if (dx >= 0) {
      startX = source.x + NODE_WIDTH;
      startY = syCenter;
      endX = target.x - 4;
      endY = tyCenter;
    } else {
      startX = source.x;
      startY = syCenter;
      endX = target.x + NODE_WIDTH + 4;
      endY = tyCenter;
    }
  } else {
    if (dy >= 0) {
      startX = sxCenter;
      startY = source.y + NODE_HEIGHT;
      endX = txCenter;
      endY = target.y - 4;
    } else {
      startX = sxCenter;
      startY = source.y;
      endX = txCenter;
      endY = target.y + NODE_HEIGHT + 4;
    }
  }

  const curveOffset = siblingOffsetIndex * 26;
  const isHorizontal = Math.abs(dx) >= Math.abs(dy) * 0.85;

  const cx1 = isHorizontal ? startX + (endX - startX) * 0.48 : startX + curveOffset;
  const cy1 = isHorizontal ? startY + curveOffset : startY + (endY - startY) * 0.45;
  const cx2 = isHorizontal ? startX + (endX - startX) * 0.52 : endX + curveOffset;
  const cy2 = isHorizontal ? endY + curveOffset : startY + (endY - startY) * 0.55;

  const path = `M ${startX} ${startY} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${endX} ${endY}`;

  // Cubic Bezier midpoint t = 0.5
  const labelX = 0.125 * startX + 0.375 * cx1 + 0.375 * cx2 + 0.125 * endX;
  const labelY = 0.125 * startY + 0.375 * cy1 + 0.375 * cy2 + 0.125 * endY;

  return { path, labelX, labelY };
}

export function TheoryGraphTab({
  nodes,
  edges,
  stances,
  onOpenTrace
}: TheoryGraphTabProps) {
  const [zoom, setZoom] = useState<number>(0.92);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [activeRelationFilter, setActiveRelationFilter] = useState<
    RelationType | 'all'
  >('all');
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const dragOriginRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );

  const nodeMap = useMemo(() => {
    const map: Record<string, GraphNodeData> = {};
    nodes.forEach((n) => {
      map[n.id] = n;
    });
    return map;
  }, [nodes]);

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) ?? null,
    [edges, selectedEdgeId]
  );

  const presentRelations = useMemo(() => {
    const set = new Set(edges.map((e) => e.relation));
    return ALL_RELATIONS.filter((r) => set.has(r));
  }, [edges]);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-graph-interactive]')) return;
    setIsDragging(true);
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y
    };
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current) return;
    const dx = e.clientX - dragOriginRef.current.x;
    const dy = e.clientY - dragOriginRef.current.y;
    setPan({
      x: dragOriginRef.current.panX + dx,
      y: dragOriginRef.current.panY + dy
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  const handleResetView = () => {
    setZoom(0.92);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="flex h-full min-h-[540px] flex-col gap-3 pb-2">
      {/* Top Semantic Relation Legend & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-[#6B7280]">
          拖拽空白画布平移 · 点击节点左下角「文献依据」唤出右侧溯源抽屉
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveRelationFilter('all')}
            className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              activeRelationFilter === 'all'
                ? 'border-[#111827] bg-[#111827] text-white'
                : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            全部脉络
          </button>
          {presentRelations.map((rel) => {
            const meta = RELATION_REGISTRY[rel];
            const active = activeRelationFilter === rel;
            return (
              <button
                key={rel}
                type="button"
                onClick={() =>
                  setActiveRelationFilter((prev) => (prev === rel ? 'all' : rel))
                }
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-all whitespace-nowrap ${
                  active
                    ? `${meta.badgeClass} ring-1 ring-current`
                    : 'border-[#E5E7EB] bg-white text-[#374151] hover:bg-gray-50'
                }`}
              >
                <span
                  className="h-1.5 w-3 rounded-full"
                  style={{ backgroundColor: meta.stroke }}
                />
                <span>{meta.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Graph Canvas */}
      <div
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{
          backgroundImage: 'radial-gradient(#D1D5DB 1px, transparent 1px)',
          backgroundSize: '20px 20px'
        }}
        className={`relative flex-1 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Transformable Stage */}
        <div
          style={{
            width: `${STAGE_WIDTH}px`,
            height: `${STAGE_HEIGHT}px`,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'top left'
          }}
          className="relative transition-transform duration-75 ease-out"
        >
          {/* SVG Semantic Edges Layer */}
          <svg
            width={STAGE_WIDTH}
            height={STAGE_HEIGHT}
            className="pointer-events-none absolute inset-0 overflow-visible"
          >
            <defs>
              {ALL_RELATIONS.map((rel) => {
                const color = RELATION_REGISTRY[rel].stroke;
                return (
                  <marker
                    key={rel}
                    id={`arrow-${rel}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={color} />
                  </marker>
                );
              })}
            </defs>

            {edges.map((edge, idx) => {
              const source = nodeMap[edge.from];
              const target = nodeMap[edge.to];
              if (!source || !target) return null;

              const meta = RELATION_REGISTRY[edge.relation];
              const isDimmed =
                activeRelationFilter !== 'all' &&
                activeRelationFilter !== edge.relation;
              const isSelected = selectedEdgeId === edge.id;

              const siblingIndex = edges
                .slice(0, idx)
                .filter(
                  (e) =>
                    (e.from === edge.from && e.to === edge.to) ||
                    (e.from === edge.to && e.to === edge.from)
                ).length;

              const { path, labelX, labelY } = computeEdgeGeometry(
                source,
                target,
                siblingIndex === 0 ? 0 : siblingIndex
              );

              return (
                <g
                  key={edge.id}
                  style={{ opacity: isDimmed ? 0.18 : 1 }}
                  className="pointer-events-auto cursor-pointer transition-opacity duration-150"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEdgeId((curr) =>
                      curr === edge.id ? null : edge.id
                    );
                  }}
                >
                  {/* Wider invisible hit path */}
                  <path
                    d={path}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                  />
                  {/* Visible edge */}
                  <path
                    d={path}
                    fill="none"
                    stroke={meta.stroke}
                    strokeWidth={isSelected ? 2.5 : 1.65}
                    strokeDasharray={
                      edge.relation === '条件性成立' || edge.relation === '边界限定'
                        ? '5 4'
                        : undefined
                    }
                    markerEnd={`url(#arrow-${edge.relation})`}
                  />

                  {/* Edge Semantic Label Pill */}
                  <g transform={`translate(${labelX}, ${labelY})`}>
                    <rect
                      x={-34}
                      y={-11}
                      width={68}
                      height={22}
                      rx={6}
                      fill="#FFFFFF"
                      stroke={isSelected ? meta.stroke : '#E5E7EB'}
                      strokeWidth={isSelected ? 1.5 : 1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={meta.pillText}
                      fontSize="11"
                      fontWeight="600"
                    >
                      {meta.shortLabel}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          {/* HTML Node Cards Layer */}
          {nodes.map((node) => {
            const stance = stances[node.traceTargetId];
            return (
              <div
                key={node.id}
                data-graph-interactive="true"
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  width: `${NODE_WIDTH}px`,
                  minHeight: `${NODE_HEIGHT}px`
                }}
                className={`absolute flex flex-col justify-between rounded-xl border bg-white p-3.5 transition-all duration-150 ${
                  stance === 'adopted'
                    ? 'border-emerald-300/90 shadow-xs'
                    : stance === 'doubt'
                    ? 'border-amber-300/90 shadow-xs'
                    : 'border-[#E5E7EB] shadow-xs hover:border-indigo-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-[#4F46E5]">
                      {node.authorsYear}
                    </span>

                    {stance === 'adopted' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        已采纳
                      </span>
                    )}
                    {stance === 'doubt' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        存疑
                      </span>
                    )}
                    {!stance && (
                      <span className="text-[10px] text-[#9CA3AF]">理论源头</span>
                    )}
                  </div>

                  <h4 className="mt-1 font-display text-[13px] font-semibold leading-snug text-[#111827]">
                    {node.titleShort}
                  </h4>

                  <p className="mt-1 text-[11px] leading-relaxed text-[#4B5563]">
                    {node.proposition}
                  </p>
                </div>

                <div className="mt-2.5 border-t border-gray-100 pt-2">
                  <div className="truncate text-[10px] text-[#6B7280]" title={node.boundaryLabel}>
                    边界：{node.boundaryLabel}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenTrace(node.traceTargetId);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/80 px-2 py-0.5 text-[11px] font-medium text-[#4F46E5] transition-colors hover:bg-indigo-100"
                    >
                      <BookOpen className="h-3 w-3" />
                      <span className="tabular-nums">{node.evidenceCount} 文献依据</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Non-Blocking Edge Explanation Bar (Bottom-Left, clear of nodes) */}
        {selectedEdge && (
          <div
            data-graph-interactive="true"
            className="absolute bottom-3.5 left-3.5 z-10 flex max-w-md items-start gap-2.5 rounded-lg border border-[#E5E7EB] bg-white/95 px-3 py-2 shadow-sm backdrop-blur-xs"
          >
            <span
              className={`mt-0.5 shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                RELATION_REGISTRY[selectedEdge.relation].badgeClass
              }`}
            >
              {selectedEdge.relation}
            </span>
            <p className="text-[11px] leading-relaxed text-[#374151]">
              {selectedEdge.note}
            </p>
            <button
              type="button"
              onClick={() => setSelectedEdgeId(null)}
              aria-label="关闭关系说明"
              className="shrink-0 rounded p-0.5 text-[#9CA3AF] hover:bg-gray-100 hover:text-[#111827]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Bottom-Right Zoom & Center Control Bar */}
        <div
          data-graph-interactive="true"
          className="absolute bottom-3.5 right-3.5 z-10 flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white/95 p-1 shadow-sm backdrop-blur-xs"
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
            aria-label="缩小画布"
            className="rounded p-1.5 text-[#374151] transition-colors hover:bg-gray-100"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <span className="min-w-[44px] text-center font-mono text-[11px] font-medium tabular-nums text-[#111827]">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(2)))}
            aria-label="放大画布"
            className="rounded p-1.5 text-[#374151] transition-colors hover:bg-gray-100"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          <span className="mx-0.5 h-4 w-[1px] bg-[#E5E7EB]" aria-hidden="true" />

          <button
            type="button"
            onClick={handleResetView}
            title="视图居中"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#374151] transition-colors hover:bg-gray-100 hover:text-[#111827] whitespace-nowrap"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            <span>居中</span>
          </button>
        </div>
      </div>
    </div>
  );
}
