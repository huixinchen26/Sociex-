import { EvidenceArea, PassageButton } from './PassageEvidence';
import { primaryPassage } from '../data/passageEvidence';
import { compareCard, type LiteratureDiff } from '../data/literatureDiff';
import { DiffPanel, Reveal } from './LiteratureDiffBlock';
import type { TensionRow } from '../data/scholarData';
import { useRef, useState, Fragment, useEffect, type ReactNode } from 'react';
import {
  ArrowRight,
  Scale,
  TriangleAlert,
  Check,
  Columns2,
  Columns3,
  Pencil,
  Plus,
  X,
  Layers,
  ListFilter,
  ListOrdered,
  Search,
  Undo2,
  Redo2,
  Download,
  Info,
  FileText,
  Workflow,
  MessageSquareText,
  ChevronDown,
} from 'lucide-react';
import {
  CardStance,
  EXPLANATION_PATHS,
  ExplanationPathId,
  LiteratureCard,
  SubQuestionItem,
} from '../data/scholarData';

import {
  columns,
  values,
  initialView,
  tableGroups,
  tableCSV,
  type Column,
  type TableView,
} from '../data/comparisonTable';
import './comparisonTable.css';

const widths: Record<Column, number> = {
  claim: 200,
  argument: 238,
  method: 150,
  field: 145,
  theory: 160,
  concept: 150,
  path: 160,
  year: 90,
  limit: 190,
};

export interface DepositedAnswerCard {
  id: string;
  title: string;
  answer: string;
  subQuestion: string;
  createdAt: string;
}

interface PanoramaAnswersTabProps {
  collectionSize?: number;
  onOpenComparison?: () => void;
  onRead?: (id: string) => void;
  graphIds?: Set<string>;
  coreQuestion: string;
  onViewDraft: (diffId: string, origin: HTMLButtonElement) => void;
  rows: TensionRow[];
  adoptedIds: string[];
  onAdopt: (diff: LiteratureDiff) => void;
  subQuestions: SubQuestionItem[];
  cards: LiteratureCard[];
  depositedAnswers: DepositedAnswerCard[];
  activeSubQuestion: string;
  stances: Record<string, CardStance>;
  notesByCard: Record<string, string[]>;
  highlightedCardId: string | null;
  onSetStance: (cardId: string, stance: CardStance) => void;
  onOpenTrace: (cardId: string) => void;
  onLocateInGraph: (graphNodeId: string) => void;
  onInspectConcept: (conceptTerm: string, rect: DOMRect) => void;
  onUpdateCard: (
    cardId: string,
    updater: (prev: LiteratureCard) => LiteratureCard,
    syncSummary: string
  ) => void;
  onCreateCard: (payload: {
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
  }) => void;
  onDeleteCard: (cardId: string) => void;
  onMoveCardPath: (cardId: string, newPathId: ExplanationPathId) => void;
}

type EditableCardField = 'argument' | 'oneLineAnswer' | 'field' | 'method' | 'warning';

export function PanoramaAnswersTab({
  coreQuestion,
  collectionSize,
  onOpenComparison,
  onRead,
  graphIds,
  rows,
  adoptedIds,
  onAdopt,
  onViewDraft,
  subQuestions,
  cards,
  depositedAnswers,
  activeSubQuestion,
  stances,
  notesByCard,
  highlightedCardId,
  onSetStance,
  onOpenTrace,
  onLocateInGraph,
  onInspectConcept,
  onUpdateCard,
  onCreateCard,
  onDeleteCard,
  onMoveCardPath,
}: PanoramaAnswersTabProps) {
  const activeSubMeta = subQuestions.find((q) => q.id === activeSubQuestion) || subQuestions[0];

  const visibleCards =
    activeSubQuestion === 'all'
      ? cards
      : cards.filter((c) => c.subQuestions.includes(activeSubQuestion));

  const [editingTarget, setEditingTarget] = useState<{
    cardId: string;
    field: EditableCardField;
  } | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');

  const [openDiff, setOpenDiff] = useState<string | null>(null);
  const diffTrigger = useRef<HTMLButtonElement>(null);
  const toggleDiff = (key: string, trigger: HTMLButtonElement) => {
    diffTrigger.current = trigger;
    setOpenDiff((current) => (current === key ? null : key));
  };
  const closeDiff = () => {
    setOpenDiff(null);
    diffTrigger.current?.focus({ preventScroll: true });
    diffTrigger.current?.scrollIntoView({ block: 'nearest' });
  };
  const [toolsFor, setToolsFor] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [newAuthors, setNewAuthors] = useState<string>('');
  const [newTitle, setNewTitle] = useState<string>('');
  const [newJournal, setNewJournal] = useState<string>('');
  const [newYear, setNewYear] = useState<string>('');
  const [newPages, setNewPages] = useState<string>('');
  const [newPath, setNewPath] = useState<ExplanationPathId>('path-org');
  const [newAnswer, setNewAnswer] = useState<string>('');
  const [newField, setNewField] = useState<string>('');
  const [newMethod, setNewMethod] = useState<string>('');
  const [newConcept, setNewConcept] = useState<string>('');
  const [newWarning, setNewWarning] = useState<string>('');

  const startInlineEdit = (cardId: string, field: EditableCardField, currentVal: string) => {
    setEditingTarget({ cardId, field });
    setEditDraft(currentVal);
  };

  const commitInlineEdit = (card: LiteratureCard) => {
    if (!editingTarget || editingTarget.cardId !== card.id) return;
    const trimmed = editDraft.trim();
    const field = editingTarget.field;
    setEditingTarget(null);

    if (field === 'argument' && trimmed && trimmed !== values(card).argument) {
      onUpdateCard(
        card.id,
        (prev) => ({ ...prev, argumentSummary: trimmed }),
        `修订了「${card.authorsYearShort}」的论证过程`
      );
    } else if (field === 'oneLineAnswer' && trimmed && trimmed !== card.oneLineAnswer) {
      onUpdateCard(
        card.id,
        (prev) => ({ ...prev, oneLineAnswer: trimmed, humanEdited: true }),
        `修订了「${card.authorsYearShort}」的核心论断`
      );
    } else if (field === 'field' && trimmed && trimmed !== card.basis.field) {
      onUpdateCard(
        card.id,
        (prev) => ({
          ...prev,
          basis: { ...prev.basis, field: trimmed },
          humanEdited: true,
        }),
        `修订了「${card.authorsYearShort}」的经验场域`
      );
    } else if (field === 'method' && trimmed && trimmed !== card.basis.method) {
      onUpdateCard(
        card.id,
        (prev) => ({
          ...prev,
          basis: { ...prev.basis, method: trimmed },
          humanEdited: true,
        }),
        `修订了「${card.authorsYearShort}」的研究方法`
      );
    } else if (field === 'warning') {
      if (trimmed !== (card.crossContextWarning || '')) {
        onUpdateCard(
          card.id,
          (prev) => ({
            ...prev,
            crossContextWarning: trimmed || undefined,
            humanEdited: true,
          }),
          `更新了「${card.authorsYearShort}」的跨情境边界警示`
        );
      }
    }
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuthors.trim() || !newAnswer.trim()) return;
    if (view.filter || view.only.length || query) clearFilters();
    onCreateCard({
      authors: newAuthors.trim(),
      title: newTitle.trim() || '题名待补充',
      journal: newJournal.trim() || '期刊待补充',
      year: newYear.trim() || '年份待补充',
      pages: newPages.trim() || '页码待核对',
      explanationPath: newPath,
      oneLineAnswer: newAnswer.trim(),
      field: newField.trim() || '待补充经验场域',
      method: newMethod.trim() || '方法待补充',
      coreConcept: newConcept.trim() || '概念待补充',
      crossContextWarning: newWarning.trim() || undefined,
    });
    setNewAuthors('');
    setNewTitle('');
    setNewJournal('');
    setNewYear('');
    setNewPages('');
    setNewAnswer('');
    setNewField('');
    setNewMethod('');
    setNewConcept('');
    setNewWarning('');
    setCreateOpen(false);
  };

  const [history, setHistory] = useState<{ past: TableView[]; view: TableView; future: TableView[] }>({
    past: [],
    view: initialView,
    future: [],
  });
  const { past, view, future } = history;
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [folded, setFolded] = useState<string[]>([]);
  const toolbar = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const groups = tableGroups(visibleCards, view, query);
  const shown = groups.flatMap(([, list]) => list);
  const picked = visibleCards.filter((c) => selected.includes(c.id) && shown.includes(c));
  const featured = shown.find((c) => c.id === 'card-rosenblat-2016');
  const partner = shown.find((c) => c.id === 'card-chen-2020');
  const diff =
    openDiff === 'featured' && featured && partner
      ? compareCard(featured, [featured, partner], rows)
      : openDiff === 'picked' && picked.length === 2
        ? compareCard(picked[0], picked, rows)
        : undefined;
  useEffect(() => {
    if (!menu) return;
    function outside(e: PointerEvent) {
      if (!toolbar.current?.contains(e.target as Node)) setMenu('');
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenu('');
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [menu]);
  useEffect(() => {
    if (openDiff) detail.current?.scrollIntoView({ block: 'nearest' });
  }, [openDiff]);
  useEffect(() => {
    if (!highlightedCardId) return;
    setQuery('');
    setFolded([]);
    setOpenDiff(null);
    setHistory((h) => ({ ...h, view: { ...h.view, filter: '', only: [] } }));
    const frame = requestAnimationFrame(() =>
      document.getElementById('panorama-card-' + highlightedCardId)?.scrollIntoView({ block: 'nearest' })
    );
    return () => cancelAnimationFrame(frame);
  }, [highlightedCardId]);
  function resetTransient() {
    setMenu('');
    setFolded([]);
    setOpenDiff(null);
    setToolsFor(null);
  }
  function change(patch: Partial<TableView>) {
    resetTransient();
    const next = { ...view, ...patch };
    if (patch.filter !== undefined || patch.only) setSelected([]);
    setHistory({ past: [...past.slice(-49), view], view: next, future: [] });
  }
  function go(redo: boolean) {
    resetTransient();
    setSelected([]);
    setHistory(
      redo
        ? { past: [...past, view], view: future[0], future: future.slice(1) }
        : { past: past.slice(0, -1), view: past[past.length - 1], future: [view, ...future] }
    );
  }
  function clearFilters() {
    setQuery('');
    change({ filter: '', only: [] });
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([tableCSV(shown, view)], { type: 'text/csv;charset=utf-8' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Sociex-文献对比表.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function dropdown(name: string, icon: ReactNode, label: string, options: ReactNode, active = false) {
    return (
      <div className="ct-dropdown">
        <button
          className={'ct-button' + (active ? ' active' : '')}
          onClick={() => setMenu(menu === name ? '' : name)}
          aria-expanded={menu === name}
        >
          {icon}
          {label}
        </button>
        {menu === name && <div className="ct-options">{options}</div>}
      </div>
    );
  }
  function choice(title: string, active: boolean, action: () => void, disabled = false) {
    return (
      <button key={title} aria-pressed={active} onClick={action} disabled={disabled}>
        {active ? <Check size={15} /> : <span />}
        {title}
      </button>
    );
  }
  function renderCell(card: LiteratureCard, key: Column) {
    const passage = primaryPassage(card.id);
    const value = values(card)[key];
    if (key === 'concept')
      return (
        <button
          className="ct-cell"
          onClick={(e) => onInspectConcept(value, e.currentTarget.getBoundingClientRect())}
        >
          {value}
        </button>
      );
    if (passage && (key === 'claim' || key === 'argument'))
      return (
        <PassageButton passage={passage} className="ct-cell">
          {value}
          {key === 'claim' && <sup>{card.citationIndex}</sup>}
        </PassageButton>
      );
    if (key === 'method') {
      const [first, ...rest] = value.split(/\s*\/\s*/);
      return (
        <button className="ct-cell" onClick={() => onOpenTrace(card.id)}>
          <span className="ct-tag">{first}</span>
          {rest.length > 0 && <small>{rest.join(' / ')}</small>}
        </button>
      );
    }
    return (
      <button className="ct-cell" onClick={() => onOpenTrace(card.id)}>
        {value}
      </button>
    );
  }
  function renderTools(card: LiteratureCard) {
    const editing = editingTarget?.cardId === card.id;
    const stance = stances[card.id] || 'neutral';
    return (
      <div className="rc-tools">
        <strong>{card.title}</strong>
        <div>
          <button onClick={() => onOpenTrace(card.id)}>
            摘录与批注 ({(notesByCard[card.id] || []).length})
          </button>
          {onRead && <button onClick={() => onRead(card.id)}>查看来源</button>}
          {(!graphIds || graphIds.has(card.graphNodeId)) && (
            <button onClick={() => onLocateInGraph(card.graphNodeId)}>在图谱中定位</button>
          )}
          <select
            aria-label="文献立场"
            value={stance}
            onChange={(e) => onSetStance(card.id, e.target.value as CardStance)}
          >
            <option value="neutral">待判断</option>
            <option value="adopted">已采纳</option>
            <option value="tension">存疑</option>
          </select>
          <select
            aria-label="切换解释路径分组"
            value={card.explanationPath}
            onChange={(e) => onMoveCardPath(card.id, e.target.value as ExplanationPathId)}
          >
            {EXPLANATION_PATHS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
          {(
            [
              ['oneLineAnswer', '论断', card.oneLineAnswer],
              [
                'argument',
                '论证过程',
                values(card).argument === '待补充论证过程' ? '' : values(card).argument,
              ],
              ['field', '场域', card.basis.field],
              ['method', '方法', card.basis.method],
              ['warning', '边界', card.crossContextWarning || ''],
            ] as const
          ).map(([field, label, value]) => (
            <button key={field} onClick={() => startInlineEdit(card.id, field, value)}>
              <Pencil size={11} /> {label}
            </button>
          ))}
          <button onClick={() => onDeleteCard(card.id)}>
            {onOpenComparison ? '移除回答卡' : '从合集中移除'}
          </button>
        </div>
        {editing && (
          <div>
            <textarea
              aria-label="修订文献"
              autoFocus
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
            />
            <button onClick={() => commitInlineEdit(card)}>保存</button>
            <button onClick={() => setEditingTarget(null)}>取消</button>
          </div>
        )}
      </div>
    );
  }
  const table = !onOpenComparison && (
    <div className="ct-page">
      <div className="ct-heading">
        <h2>文献对比表</h2>
        <span>{shown.length} 篇文献</span>
        <button
          className="ct-button"
          onClick={() => {
            setCreateOpen(true);
          }}
        >
          <Plus size={15} />
          新增文献
        </button>
      </div>
      <p className="ct-question">{activeSubQuestion === 'all' ? coreQuestion : activeSubMeta?.label}</p>
      <div ref={toolbar} className="ct-toolbar">
        {dropdown(
          'columns',
          <Columns3 />,
          '显示列',
          (Object.keys(columns) as Column[]).map((k) => {
            const included = view.columns.includes(k);
            return choice(
              columns[k],
              included,
              () =>
                change({
                  columns: included ? view.columns.filter((c) => c !== k) : [...view.columns, k],
                }),
              included && view.columns.length === 1
            );
          })
        )}
        {dropdown(
          'group',
          <Layers />,
          view.group ? columns[view.group] : '分组',
          (['', 'path', 'method', 'field', 'theory', 'year'] as const).map((k) =>
            choice(k ? columns[k] : '不分组', view.group === k, () => change({ group: k }))
          ),
          !!view.group
        )}
        {dropdown(
          'filter',
          <ListFilter />,
          '筛选',
          <>
            {choice('全部文献', !view.filter && !view.only.length, clearFilters)}
            {(['method', 'field'] as const).map((k) => (
              <Fragment key={k}>
                <b>{columns[k]}</b>
                {[...new Set(visibleCards.map((c) => values(c)[k]))].map((f) =>
                  choice(f, view.filter === f, () => change({ filter: f, only: [] }))
                )}
              </Fragment>
            ))}
          </>,
          !!view.filter || !!view.only.length
        )}
        {dropdown(
          'sort',
          <ListOrdered />,
          '排序',
          (['默认顺序', '年份从新到早', '年份从早到晚'] as const).map((sort) =>
            choice(sort, view.sort === sort, () => change({ sort }))
          ),
          view.sort !== '默认顺序'
        )}
        <div className="ct-spacer" />
        {search && (
          <input
            aria-label="搜索文献"
            type="search"
            autoFocus
            placeholder="搜索文献"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected([]);
              resetTransient();
            }}
          />
        )}
        <button
          title={search ? '关闭搜索' : '搜索文献'}
          onClick={() => {
            setSearch(!search);
            setQuery('');
            resetTransient();
          }}
        >
          {search ? <X /> : <Search />}
        </button>
        <button title="撤销表格视图变更" onClick={() => go(false)} disabled={!past.length}>
          <Undo2 />
        </button>
        <button title="重做表格视图变更" onClick={() => go(true)} disabled={!future.length}>
          <Redo2 />
        </button>
        <button className="ct-button" disabled={!shown.length} onClick={download}>
          <Download />
          导出 CSV
        </button>
      </div>
      {(view.filter || !!view.only.length) && (
        <button className="ct-chip" onClick={clearFilters}>
          {view.filter || '仅看所选'}
          <X size={14} />
        </button>
      )}
      <div className="ct-actions">
        {picked.length > 0 ? (
          <>
            <span>已选 {picked.length} 篇</span>
            <button
              className="ct-button active"
              disabled={picked.length !== 2}
              onClick={(e) => toggleDiff('picked', e.currentTarget)}
            >
              <Columns2 size={15} />
              对比论证
            </button>
            <button onClick={() => change({ only: picked.map((c) => c.id) })}>仅看所选</button>
            <button
              onClick={() => {
                setSelected([]);
                setOpenDiff(null);
              }}
            >
              取消选择
            </button>
          </>
        ) : (
          <>
            <span>
              <Info size={14} />
              点击单元格查看依据，勾选两篇对比论证
            </span>
            {featured && partner && (
              <button
                onClick={(e) => toggleDiff('featured', e.currentTarget)}
                aria-expanded={openDiff === 'featured'}
              >
                <Columns2 size={15} />
                中西方机制对比
              </button>
            )}
          </>
        )}
      </div>
      {diff && (
        <div className="ct-diff" ref={detail}>
          <DiffPanel
            key={diff.id}
            diff={diff}
            onViewDraft={(origin) => onViewDraft(diff.id, origin)}
            onAdopt={() => onAdopt(diff)}
            adopted={adoptedIds.includes(diff.id)}
            onClose={closeDiff}
          />
        </div>
      )}
      <EvidenceArea key={JSON.stringify([view, query, shown.map((c) => c.id)])}>
        <div className="ct-grid overflow-x-auto">
          <table
            aria-label="文献对比表"
            style={{ minWidth: 224 + view.columns.reduce((w, k) => w + widths[k], 0) }}
          >
            <colgroup>
              <col style={{ width: 224 }} />
              {view.columns.map((k) => (
                <col key={k} style={{ width: widths[k] }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!shown.length && picked.length === shown.length}
                      ref={(el) => {
                        if (el) el.indeterminate = !!picked.length && picked.length < shown.length;
                      }}
                      onChange={(e) => {
                        setOpenDiff(null);
                        setSelected(e.target.checked ? shown.map((c) => c.id) : []);
                      }}
                    />
                    文献
                  </label>
                </th>
                {view.columns.map((k) => (
                  <th key={k}>
                    <span>
                      {k === 'claim' ? (
                        <MessageSquareText />
                      ) : k === 'argument' ? (
                        <Workflow />
                      ) : (
                        <FileText />
                      )}
                      {columns[k]}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map(([group, list]) => (
              <tbody key={group}>
                {group && (
                  <tr className="ct-group">
                    <td colSpan={view.columns.length + 1}>
                      <button
                        aria-expanded={!folded.includes(group)}
                        onClick={() =>
                          setFolded(
                            folded.includes(group)
                              ? folded.filter((g) => g !== group)
                              : [...folded, group]
                          )
                        }
                      >
                        {folded.includes(group) ? <Plus size={14} /> : <ChevronDown size={14} />}
                        {group} · {list.length} 篇
                      </button>
                    </td>
                  </tr>
                )}
                {!folded.includes(group) &&
                  list.map((card) => {
                    const details = toolsFor === card.id;
                    const editing = editingTarget?.cardId === card.id;
                    const passage = primaryPassage(card.id);
                    const stance = stances[card.id] || 'neutral';
                    const checked = selected.includes(card.id);
                    return (
                      <Fragment key={card.id}>
                        <tr
                          id={'panorama-card-' + card.id}
                          className={checked || highlightedCardId === card.id ? 'ct-selected' : ''}
                          draggable={!editing}
                          onDragStart={(e) => e.dataTransfer.setData('text/plain', card.id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            const from = e.dataTransfer.getData('text/plain');
                            if (cards.some((c) => c.id === from) && from !== card.id)
                              onMoveCardPath(from, card.explanationPath);
                          }}
                        >
                          <td>
                            <div className="ct-paper">
                              <input
                                type="checkbox"
                                aria-label={'选择 ' + card.authorsYearShort}
                                checked={checked}
                                onChange={() => {
                                  setOpenDiff(null);
                                  setSelected(
                                    checked
                                      ? selected.filter((id) => id !== card.id)
                                      : [...selected, card.id]
                                  );
                                }}
                              />
                              <span className="ct-cover" aria-hidden="true" />
                              <div>
                                <button
                                  className="ct-author"
                                  title={card.title}
                                  onClick={() => onOpenTrace(card.id)}
                                >
                                  <strong>
                                    {card.authorsYearShort.replace(/,\s*(\d{4})$/, ' ($1)')}
                                  </strong>
                                  <small>{card.title}</small>
                                </button>
                                <button
                                  className="ct-state"
                                  aria-expanded={details}
                                  title="展开文献操作"
                                  onClick={() => setToolsFor(details ? null : card.id)}
                                >
                                  {stance === 'adopted'
                                    ? '已采纳'
                                    : stance === 'tension'
                                      ? '存疑'
                                      : '文献操作'}
                                  {!passage
                                    ? ' · 待核对'
                                    : passage.claim !== card.oneLineAnswer
                                      ? ' · 需重新核对'
                                      : ''}
                                  <ChevronDown size={12} />
                                </button>
                              </div>
                            </div>
                          </td>
                          {view.columns.map((k) => (
                            <td key={k}>{renderCell(card, k)}</td>
                          ))}
                        </tr>
                        {details && (
                          <tr>
                            <td colSpan={view.columns.length + 1}>{renderTools(card)}</td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
              </tbody>
            ))}
          </table>
          {!shown.length && (
            <div className="rc-empty">
              {visibleCards.length ? (
                <button onClick={clearFilters}>没有匹配的文献，清除筛选</button>
              ) : (
                '这个合集还没有可比较的文献。点击「新增文献」添加第一篇。'
              )}
            </div>
          )}
        </div>
      </EvidenceArea>
      <div className="ct-end">
        预置论证为示例整理，待核对内容请回查原文。
        <span>
          {shown.length} / {visibleCards.length} 篇
        </span>
      </div>
    </div>
  );
  const example = featured && partner && compareCard(featured, [featured, partner], rows);
  return (
    <>
      {onOpenComparison ? (
        <div className="rc-list">
          <div className="rc-intro">
            <div>
              <h2>文献全景</h2>
              <p>
                {activeSubMeta?.label} <span>·</span> {visibleCards.length} 张卡片{collectionSize !== undefined && " · 范围 " + collectionSize + " 篇"}
              </p>
            </div>
            <div className="rc-intro-actions">
              <button className="rc-quiet" onClick={() => setCreateOpen(true)}>
                <Plus size={15} /> 新增文献
              </button>
              <button className="rc-quiet rc-table-link" onClick={onOpenComparison}>
                <Columns3 size={15} /> 文献对比表
              </button>
            </div>
          </div>
          {example?.localized && (
            <div className="rc-feature">
              <button
                type="button"
                className="rc-feature-trigger"
                aria-expanded={openDiff === 'example'}
                aria-controls="example-comparison"
                onClick={(e) => toggleDiff('example', e.currentTarget)}
              >
                <Columns2 size={18} />
                <span>中西方机制对比</span>
                <ArrowRight size={16} />
              </button>
              <Reveal id="example-comparison" open={openDiff === 'example'}>
                <DiffPanel
                  diff={example}
                  onViewDraft={(origin) => onViewDraft(example.id, origin)}
                  onAdopt={() => onAdopt(example)}
                  adopted={adoptedIds.includes(example.id)}
                  onClose={closeDiff}
                />
              </Reveal>
            </div>
          )}
          {depositedAnswers.map((item) => (
            <article className="rc-note" key={item.id}>
              <small>对话笔记 · {item.createdAt}</small>
              <h3>{item.title}</h3>
              <p>{item.answer}</p>
            </article>
          ))}
          {visibleCards.map((card) => {
            const diff = compareCard(card, visibleCards, rows);
            const passage = primaryPassage(card.id);
            const stance = stances[card.id] || 'neutral';
            const expanded = openDiff === card.id;
            const details = toolsFor === card.id;
            const editing = editingTarget?.cardId === card.id;
            return (
              <article
                key={card.id}
                id={`panorama-card-${card.id}`}
                className={'rc-block' + (highlightedCardId === card.id ? ' located' : '')}
                draggable={!editing && !expanded}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', card.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = e.dataTransfer.getData('text/plain');
                  if (cards.some((c) => c.id === from) && from !== card.id)
                    onMoveCardPath(from, card.explanationPath);
                }}
              >
                <div className="rc-block-head">
                  <button className="rc-byline" onClick={() => onOpenTrace(card.id)} title={card.title}>
                    <strong>{card.authorsYearShort.replace(/,\s*(\d{4})$/, ' ($1)')}</strong>
                    <span> · {card.journal}</span>
                  </button>
                  <div className="rc-block-actions">
                    <button
                      className="rc-state"
                      title="展开文献操作"
                      aria-expanded={details}
                      onClick={() => setToolsFor(details ? null : card.id)}
                    >
                      {card.crossContextWarning || stance === 'tension' ? (
                        <TriangleAlert size={11} />
                      ) : stance === 'adopted' ? (
                        <Check size={11} />
                      ) : null}
                      {card.summaryOnly
                        ? '示例摘要 · 待核对'
                        : card.crossContextWarning
                          ? '边界限定'
                          : stance === 'tension'
                            ? '存疑'
                            : stance === 'adopted'
                              ? '已采纳'
                              : '待判断'}
                    </button>
                    <button
                      type="button"
                      className="rc-diff-action"
                      disabled={!diff}
                      title={diff ? '比较两篇文献' : '需要另一篇文献进行对比'}
                      aria-expanded={expanded}
                      aria-controls={'comparison-' + card.id}
                      onClick={(e) => toggleDiff(card.id, e.currentTarget)}
                    >
                      <Scale size={13} /> 对比
                    </button>
                  </div>
                </div>
                <EvidenceArea>
                  {passage ? (
                    <PassageButton className="rc-claim" passage={passage}>
                      {card.oneLineAnswer}
                    </PassageButton>
                  ) : (
                    <button
                      className="rc-claim"
                      title={card.title + ' · 查看摘录'}
                      onClick={() => onOpenTrace(card.id)}
                    >
                      {card.oneLineAnswer}
                    </button>
                  )}
                  <div className="rc-meta">
                    <span>{card.basis.field}</span>
                    <i>·</i>
                    <span>{card.basis.method}</span>
                    <i>·</i>
                    <button
                      onClick={(e) =>
                        onInspectConcept(card.basis.coreConcept, e.currentTarget.getBoundingClientRect())
                      }
                    >
                      #{card.basis.coreConcept}
                    </button>
                    {passage && <PassageButton passage={passage} />}
                    {passage && card.oneLineAnswer !== passage.claim && <span>需重新核对</span>}
                  </div>
                </EvidenceArea>
                {details && renderTools(card)}
                {diff && (
                  <Reveal id={'comparison-' + card.id} open={expanded}>
                    <DiffPanel
                      diff={diff}
                      onViewDraft={(origin) => onViewDraft(diff.id, origin)}
                      onAdopt={() => onAdopt(diff)}
                      adopted={adoptedIds.includes(diff.id)}
                      onClose={closeDiff}
                    />
                  </Reveal>
                )}
              </article>
            );
          })}
          {!visibleCards.length && (
            <p className="rc-empty">
              当前子问题还没有文献。可在文献库新增文献，或在「问题边界」切换子问题。
            </p>
          )}
        </div>
      ) : (
        table
      )}
      {/* Create New Literature Answer Card Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="新增文献"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-display text-sm font-semibold text-[#111827]">新增文献</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded p-1 text-[#6B7280] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCreate} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#374151]">作者（必填）</label>
                  <input
                    type="text"
                    required
                    value={newAuthors}
                    onChange={(e) => setNewAuthors(e.target.value)}
                    placeholder="如：Wood et al."
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">归属解释路径</label>
                  <select
                    value={newPath}
                    onChange={(e) => setNewPath(e.target.value as ExplanationPathId)}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  >
                    {EXPLANATION_PATHS.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        {ep.code} · {ep.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#374151]">文献篇名</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="如：Good Gig, Bad Gig: Autonomy and Algorithmic Control"
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-[#374151]">期刊</label>
                  <input
                    type="text"
                    value={newJournal}
                    onChange={(e) => setNewJournal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">年份期号</label>
                  <input
                    type="text"
                    value={newYear}
                    onChange={(e) => setNewYear(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">页码</label>
                  <input
                    type="text"
                    value={newPages}
                    onChange={(e) => setNewPages(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#374151]">
                  核心回答（对该研究问题的一句话论断，必填）
                </label>
                <textarea
                  rows={2}
                  required
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder="阐述该研究对核心问题的实证答案..."
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-[#374151]">经验场域</label>
                  <input
                    type="text"
                    value={newField}
                    onChange={(e) => setNewField(e.target.value)}
                    placeholder="东南亚远程零工"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">研究方法</label>
                  <input
                    type="text"
                    value={newMethod}
                    onChange={(e) => setNewMethod(e.target.value)}
                    placeholder="跨国访谈与问卷"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#374151]">核心概念</label>
                  <input
                    type="text"
                    value={newConcept}
                    onChange={(e) => setNewConcept(e.target.value)}
                    placeholder="受控自主性"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#374151]">跨情境边界警示（选填）</label>
                <input
                  type="text"
                  value={newWarning}
                  onChange={(e) => setNewWarning(e.target.value)}
                  placeholder="如：⚠️ 仅适用于跨境远程平台，不可直接外推至本地即时配送"
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-medium text-[#6B7280] hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4F46E5] px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  {onOpenComparison ? '新增回答卡' : '添加到对比表'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
