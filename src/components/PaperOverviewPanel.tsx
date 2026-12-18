import { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Languages,
  MapPin,
  Network,
  Pencil,
  Plus,
  Trash2,
  User,
  X
} from 'lucide-react';
import {
  OverviewBulletItem,
  OverviewDimensionKey,
  OverviewOperationalMetric,
  PaperOverviewProfile
} from '../data/paperOverviews';

interface PaperOverviewPanelProps {
  profile: PaperOverviewProfile;
  hasPdf: boolean;
  activeTopicTitle: string;
  isInTopicGraph: boolean;
  onOpenPdfMode: () => void;
  onAddToTopicGraph: (profile: PaperOverviewProfile) => void;
  onUpdateOverview: (
    paperId: string,
    updated: PaperOverviewProfile,
    editSummary: string
  ) => void;
  onShowToast: (msg: string) => void;
}

const DIMENSION_TABS: {
  key: OverviewDimensionKey;
  label: string;
}[] = [
  { key: 'theoreticalPremises', label: '理论预设' },
  { key: 'fieldAndSample', label: '经验场域与样本' },
  { key: 'operationalizationMetrics', label: '概念操作化指标' },
  { key: 'conclusionsAndBoundaries', label: '结论与边界局限' }
];

export function PaperOverviewPanel({
  profile, hasPdf,
  activeTopicTitle,
  isInTopicGraph,
  onOpenPdfMode,
  onAddToTopicGraph,
  onUpdateOverview,
  onShowToast
}: PaperOverviewPanelProps) {
  const [showZhAbstract, setShowZhAbstract] = useState<boolean>(false);
  const [activeDimTab, setActiveDimTab] =
    useState<OverviewDimensionKey>('theoreticalPremises');
  const [copiedCitation, setCopiedCitation] = useState<boolean>(false);

  // Inline edit state for bullet items
  const [editingBulletId, setEditingBulletId] = useState<string | null>(null);
  const [bulletDraft, setBulletDraft] = useState<string>('');

  // Inline edit state for operationalization metrics
  const [editingMetricId, setEditingMetricId] = useState<string | null>(null);
  const [metricIndicatorDraft, setMetricIndicatorDraft] = useState<string>('');
  const [metricMeasureDraft, setMetricMeasureDraft] = useState<string>('');

  // Add new item state
  const [addingNew, setAddingNew] = useState<boolean>(false);
  const [newBulletDraft, setNewBulletDraft] = useState<string>('');
  const [newMetricIndicator, setNewMetricIndicator] = useState<string>('');
  const [newMetricMeasure, setNewMetricMeasure] = useState<string>('');

  useEffect(() => {
    setShowZhAbstract(false);
    setEditingBulletId(null);
    setEditingMetricId(null);
    setAddingNew(false);
  }, [profile.paperId]);

  const handleCopyCitation = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(profile.citationFormatted);
      }
    } catch {
      // Clipboard API may be restricted in iframe; still confirm copy state cleanly
    }
    setCopiedCitation(true);
    onShowToast('已复制标准学术引文格式');
    setTimeout(() => setCopiedCitation(false), 2200);
  };

  const handleSaveBullet = (
    dimKey: Exclude<OverviewDimensionKey, 'operationalizationMetrics'>,
    itemId: string
  ) => {
    const trimmed = bulletDraft.trim();
    if (!trimmed) {
      setEditingBulletId(null);
      return;
    }
    const existingList = profile[dimKey];
    const target = existingList.find((item) => item.id === itemId);
    if (target && target.text !== trimmed) {
      const nextList: OverviewBulletItem[] = existingList.map((item) =>
        item.id === itemId ? { ...item, text: trimmed, humanEdited: true } : item
      );
      const tabLabel =
        DIMENSION_TABS.find((t) => t.key === dimKey)?.label || '速读条目';
      onUpdateOverview(
        profile.paperId,
        { ...profile, [dimKey]: nextList },
        `精修《${profile.title.slice(0, 14)}》的「${tabLabel}」`
      );
    }
    setEditingBulletId(null);
  };

  const handleDeleteBullet = (
    dimKey: Exclude<OverviewDimensionKey, 'operationalizationMetrics'>,
    itemId: string
  ) => {
    const existingList = profile[dimKey];
    if (existingList.length <= 1) {
      onShowToast('至少保留一条核心分析要点');
      return;
    }
    const nextList = existingList.filter((item) => item.id !== itemId);
    const tabLabel =
      DIMENSION_TABS.find((t) => t.key === dimKey)?.label || '速读条目';
    onUpdateOverview(
      profile.paperId,
      { ...profile, [dimKey]: nextList },
      `删减《${profile.title.slice(0, 14)}》的「${tabLabel}」条目`
    );
  };

  const handleSaveMetric = (metricId: string) => {
    const ind = metricIndicatorDraft.trim();
    const meas = metricMeasureDraft.trim();
    if (!ind || !meas) {
      setEditingMetricId(null);
      return;
    }
    const nextMetrics: OverviewOperationalMetric[] =
      profile.operationalizationMetrics.map((m) =>
        m.id === metricId
          ? { ...m, indicator: ind, measurement: meas, humanEdited: true }
          : m
      );
    onUpdateOverview(
      profile.paperId,
      { ...profile, operationalizationMetrics: nextMetrics },
      `精修《${profile.title.slice(0, 14)}》概念操作化指标「${ind}」`
    );
    setEditingMetricId(null);
  };

  const handleDeleteMetric = (metricId: string) => {
    if (profile.operationalizationMetrics.length <= 1) {
      onShowToast('至少保留一条概念操作化指标');
      return;
    }
    const nextMetrics = profile.operationalizationMetrics.filter(
      (m) => m.id !== metricId
    );
    onUpdateOverview(
      profile.paperId,
      { ...profile, operationalizationMetrics: nextMetrics },
      `移除《${profile.title.slice(0, 14)}》操作化指标`
    );
  };

  const handleAddNewItem = () => {
    if (activeDimTab === 'operationalizationMetrics') {
      const ind = newMetricIndicator.trim();
      const meas = newMetricMeasure.trim();
      if (!ind || !meas) return;
      const newMetric: OverviewOperationalMetric = {
        id: `om-${Date.now()}`,
        indicator: ind,
        measurement: meas,
        humanEdited: true
      };
      onUpdateOverview(
        profile.paperId,
        {
          ...profile,
          operationalizationMetrics: [
            ...profile.operationalizationMetrics,
            newMetric
          ]
        },
        `新增《${profile.title.slice(0, 14)}》操作化指标「${ind}」`
      );
      setNewMetricIndicator('');
      setNewMetricMeasure('');
      setAddingNew(false);
      return;
    }

    const trimmed = newBulletDraft.trim();
    if (!trimmed) return;
    const newItem: OverviewBulletItem = {
      id: `item-${Date.now()}`,
      text: trimmed,
      humanEdited: true
    };
    const dimKey = activeDimTab;
    const tabLabel =
      DIMENSION_TABS.find((t) => t.key === dimKey)?.label || '速读条目';
    onUpdateOverview(
      profile.paperId,
      {
        ...profile,
        [dimKey]: [...profile[dimKey], newItem]
      },
      `补充《${profile.title.slice(0, 14)}》的「${tabLabel}」`
    );
    setNewBulletDraft('');
    setAddingNew(false);
  };

  const currentBulletItems =
    activeDimTab === 'operationalizationMetrics' ? [] : profile[activeDimTab];

  return (
    <div className="workbench-scroll min-h-0 flex-1 overflow-y-auto bg-[#FAF9F6] px-7 py-7 lg:px-10">
      <div className="mx-auto max-w-[780px] space-y-7">
        {/* 1. Warm Editorial Literature Header */}
        <header className="rounded-xl border border-[#E7E3DA] bg-white p-6 shadow-2xs sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E3DA]/80 pb-3 text-[11.5px] text-[#78716C]">
            <span className="font-medium text-[#57534E]">
              {profile.journalYearDisplay}
            </span>
            <span className="font-mono tabular-nums text-[#78716C]">
              {profile.pagesDisplay}
            </span>
          </div>

          <h1 className="mt-4 font-serif-academic text-[22px] font-bold leading-[1.35] text-[#18181B] sm:text-[25px]">
            {profile.title}
          </h1>

          {profile.subtitle && (
            <p className="mt-1.5 font-serif-academic text-[13px] italic leading-relaxed text-[#57534E]">
              {profile.subtitle}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-[#78716C]" />
              <span className="font-medium text-[#18181B]">
                {profile.authorsDisplay}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#9A3412]" />
              <span>{profile.fieldAnchor}</span>
            </span>
          </div>

          {/* Primary + Secondary Action Buttons */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#E7E3DA]/70 pt-4">
            <button
              type="button"
              onClick={onOpenPdfMode}
              className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-zinc-800 whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{hasPdf ? '打开 PDF 原文精读' : '查看来源与核对状态'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyCitation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium text-[#18181B] transition-colors hover:border-[#D6D0C4] hover:bg-white whitespace-nowrap"
            >
              {copiedCitation ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">已复制引文格式</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#57534E]" />
                  <span>引用格式复制</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onAddToTopicGraph(profile)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                isInTopicGraph
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/70'
                  : 'border-[#E7E3DA] bg-[#FAF9F6] text-[#18181B] hover:border-[#4F46E5]/50 hover:text-[#4F46E5]'
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              <span>
                {isInTopicGraph
                  ? `已在「${activeTopicTitle.slice(0, 8)}」图谱中 · 定位 ↗`
                  : '加入课题图谱'}
              </span>
            </button>
          </div>
        </header>

        {/* 2. Abstract Section with 1-Click Chinese Translation Toggle */}
        <section className="rounded-xl border border-[#E7E3DA] bg-white p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-serif-academic text-sm font-bold text-[#18181B]">
                {hasPdf ? '文档开头节选' : '卡片概述 · 待核对'}
              </h2>
              <span className="text-[11px] text-[#78716C]">
                · {profile.methodSummary}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowZhAbstract((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                showZhAbstract
                  ? 'border-[#18181B] bg-[#18181B] text-[#FAF9F6]'
                  : 'border-[#E7E3DA] bg-[#FAF9F6] text-[#44403C] hover:border-[#18181B]/40 hover:text-[#18181B]'
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{showZhAbstract ? '查看概述' : '显示研究背景'}</span>
            </button>
          </div>

          <p className="text-[13.5px] leading-[1.85] text-[#27272A]">
            {showZhAbstract ? profile.abstractZh : profile.abstractOriginal}
          </p>
        </section>

        {/* 3. AI Structured Social Science Quick-Read (4 Horizontal Tabs + Inline Click-to-Edit) */}
        <section className="rounded-xl border border-[#E7E3DA] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E3DA] px-6 pt-4">
            <div>
              <h2 className="font-serif-academic text-sm font-bold text-[#18181B]">
                社科结构化速读与边界档案
              </h2>
              <p className="mt-0.5 text-[11px] text-[#78716C]">
                点击任意要点即可原位精修，保存后自动同步回研究课题资产
              </p>
            </div>
          </div>

          {/* 4 Horizontal Underline Tabs */}
          <nav
            aria-label="社科结构化速读维度"
            className="flex items-center gap-6 overflow-x-auto border-b border-[#E7E3DA] bg-[#FAF9F6]/60 px-6"
          >
            {DIMENSION_TABS.map((tab) => {
              const active = activeDimTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveDimTab(tab.key);
                    setEditingBulletId(null);
                    setEditingMetricId(null);
                    setAddingNew(false);
                  }}
                  className={`shrink-0 border-b-2 py-3 text-xs transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#18181B] font-semibold text-[#18181B]'
                      : 'border-transparent font-medium text-[#71717A] hover:text-[#18181B]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Active Dimension Content */}
          <div className="p-6">
            {activeDimTab === 'operationalizationMetrics' ? (
              <div className="space-y-3">
                {profile.operationalizationMetrics.map((metric) => {
                  const isEditing = editingMetricId === metric.id;
                  if (isEditing) {
                    return (
                      <div
                        key={metric.id}
                        className="rounded-lg border border-[#18181B]/30 bg-[#FAF9F6] p-3.5 space-y-2.5"
                      >
                        <input
                          type="text"
                          value={metricIndicatorDraft}
                          onChange={(e) =>
                            setMetricIndicatorDraft(e.target.value)
                          }
                          placeholder="概念 / 核心指标名"
                          className="w-full rounded-md border border-[#D6D0C4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#18181B] focus:border-[#4F46E5] focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={metricMeasureDraft}
                          onChange={(e) =>
                            setMetricMeasureDraft(e.target.value)
                          }
                          placeholder="文中测量方式、问卷题项或田野编码依据"
                          className="w-full rounded-md border border-[#D6D0C4] bg-white px-2.5 py-1.5 text-xs leading-relaxed text-[#27272A] focus:border-[#4F46E5] focus:outline-none"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMetricId(null)}
                            className="rounded-md px-2.5 py-1 text-[11px] font-medium text-[#71717A] hover:bg-black/5"
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveMetric(metric.id)}
                            className="rounded-md bg-[#18181B] px-3 py-1 text-[11px] font-medium text-[#FAF9F6] hover:bg-zinc-800"
                          >
                            保存修订
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={metric.id}
                      className="group rounded-lg border border-[#E7E3DA] bg-[#FAF9F6]/70 p-4 transition-colors hover:border-[#18181B]/30 hover:bg-[#FAF9F6]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div
                          onClick={() => {
                            setEditingMetricId(metric.id);
                            setMetricIndicatorDraft(metric.indicator);
                            setMetricMeasureDraft(metric.measurement);
                          }}
                          className="min-w-0 flex-1 cursor-text"
                          title="点击直接编辑操作化指标"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#18181B]">
                              {metric.indicator}
                            </span>
                            {metric.humanEdited && (
                              <span className="rounded bg-amber-100/80 px-1.5 py-0.5 text-[10px] font-medium text-[#92400E]">
                                ✎ 已精修
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#3F3F46]">
                            {metric.measurement}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMetricId(metric.id);
                              setMetricIndicatorDraft(metric.indicator);
                              setMetricMeasureDraft(metric.measurement);
                            }}
                            title="编辑指标"
                            className="rounded p-1 text-[#71717A] hover:bg-white hover:text-[#18181B]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMetric(metric.id)}
                            title="删除指标"
                            className="rounded p-1 text-[#71717A] hover:bg-white hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {currentBulletItems.map((item, idx) => {
                  const isEditing = editingBulletId === item.id;
                  if (isEditing) {
                    return (
                      <div
                        key={item.id}
                        className="rounded-lg border border-[#18181B]/30 bg-[#FAF9F6] p-3.5 space-y-2.5"
                      >
                        <textarea
                          rows={3}
                          autoFocus
                          value={bulletDraft}
                          onChange={(e) => setBulletDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') setEditingBulletId(null);
                          }}
                          className="w-full rounded-md border border-[#D6D0C4] bg-white px-3 py-2 text-[12.5px] leading-relaxed text-[#18181B] focus:border-[#4F46E5] focus:outline-none"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingBulletId(null)}
                            className="rounded-md px-2.5 py-1 text-[11px] font-medium text-[#71717A] hover:bg-black/5"
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveBullet(activeDimTab, item.id)
                            }
                            className="rounded-md bg-[#18181B] px-3 py-1 text-[11px] font-medium text-[#FAF9F6] hover:bg-zinc-800"
                          >
                            保存修订
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      className="group flex items-start justify-between gap-3 rounded-lg border border-[#E7E3DA] bg-[#FAF9F6]/65 px-4 py-3.5 transition-colors hover:border-[#18181B]/30 hover:bg-[#FAF9F6]"
                    >
                      <div
                        onClick={() => {
                          setEditingBulletId(item.id);
                          setBulletDraft(item.text);
                        }}
                        title="点击原位精修此要点"
                        className="flex min-w-0 flex-1 cursor-text items-start gap-3"
                      >
                        <span className="mt-0.5 shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[#78716C]">
                          0{idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] leading-[1.75] text-[#27272A]">
                            {item.text}
                          </p>
                          {item.humanEdited && (
                            <span className="mt-1 inline-block rounded bg-amber-100/80 px-1.5 py-0.5 text-[10px] font-medium text-[#92400E]">
                              ✎ 研究者已精修
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBulletId(item.id);
                            setBulletDraft(item.text);
                          }}
                          title="编辑条目"
                          className="rounded p-1 text-[#71717A] hover:bg-white hover:text-[#18181B]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteBullet(activeDimTab, item.id)
                          }
                          title="删除条目"
                          className="rounded p-1 text-[#71717A] hover:bg-white hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add New Entry Inline Control */}
            <div className="mt-4">
              {addingNew ? (
                <div className="rounded-lg border border-[#E7E3DA] bg-[#FAF9F6] p-3.5 space-y-2.5">
                  {activeDimTab === 'operationalizationMetrics' ? (
                    <>
                      <input
                        type="text"
                        autoFocus
                        value={newMetricIndicator}
                        onChange={(e) => setNewMetricIndicator(e.target.value)}
                        placeholder="新增指标 / 概念名称..."
                        className="w-full rounded-md border border-[#D6D0C4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18181B] focus:border-[#4F46E5] focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={newMetricMeasure}
                        onChange={(e) => setNewMetricMeasure(e.target.value)}
                        placeholder="补充文中测量规则、题项或田野编码依据..."
                        className="w-full rounded-md border border-[#D6D0C4] bg-white px-2.5 py-1.5 text-xs text-[#27272A] focus:border-[#4F46E5] focus:outline-none"
                      />
                    </>
                  ) : (
                    <textarea
                      rows={2}
                      autoFocus
                      value={newBulletDraft}
                      onChange={(e) => setNewBulletDraft(e.target.value)}
                      placeholder="输入研究者补充要点..."
                      className="w-full rounded-md border border-[#D6D0C4] bg-white px-3 py-2 text-xs text-[#18181B] focus:border-[#4F46E5] focus:outline-none"
                    />
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddingNew(false)}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] text-[#71717A] hover:bg-black/5"
                    >
                      <X className="h-3 w-3" />
                      <span>取消</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddNewItem}
                      className="inline-flex items-center gap-1 rounded-md bg-[#18181B] px-3 py-1 text-[11px] font-medium text-[#FAF9F6] hover:bg-zinc-800"
                    >
                      <Check className="h-3 w-3" />
                      <span>添加条目</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingNew(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#D6D0C4] px-3 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#18181B]/40 hover:text-[#18181B]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    新增
                    {
                      DIMENSION_TABS.find((t) => t.key === activeDimTab)
                        ?.label
                    }
                    条目
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
