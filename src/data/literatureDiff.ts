import { uberPassage, riderPassage, comparisonInterpretation, type PassageEvidence } from './passageEvidence';
import type { LiteratureCard, ReferenceTraceItem, TensionRow } from './scholarData';

export interface DiffSide {
  id: string;
  source: string;
  field: string;
  claim: string;
  page: string;
  excerpt: string;
  evidenceLabel: string;
  evidence?: PassageEvidence;
  needsReview?: boolean;
}

export interface LiteratureDiff {
  id: string;
  question: string;
  relation: string;
  left: DiffSide;
  right: DiffSide;
  localized: boolean;
  interpretation?: string;
}

const northAmerica = 'card-rosenblat-2016';
const china = 'card-chen-2020';

type Source = LiteratureCard | ReferenceTraceItem;

function makeSide(card: Source): DiffSide {
  const excerpt = 'sourceExcerpt' in card ? card.sourceExcerpt : {
    precisePage: card.precisePage, page: card.pages, quote: card.quote
  };
  return {
    id: card.id,
    source: card.authorsYearShort.replace(/,\s*(\d{4})$/, ' ($1)'),
    field: card.basis.field,
    claim: 'oneLineAnswer' in card ? card.oneLineAnswer : card.defaultClaim || '',
    page: excerpt.precisePage || excerpt.page,
    excerpt: excerpt.quote,
    evidenceLabel: card.id.startsWith('card-custom') ? '卡片摘录 · 待核对' : '摘录 · 待核对'
  };
}

function buildDiff(leftCard: Source, rightCard: Source, row?: TensionRow): LiteratureDiff {
  const left = makeSide(leftCard);
  const right = makeSide(rightCard);
  const localized = left.id === northAmerica && right.id === china && (!row || row.id === 't1');
  if (row && (!leftCard.humanEdited || row.humanEdited)) left.claim = row.leftSummary;
  if (row && (!rightCard.humanEdited || row.humanEdited)) right.claim = row.rightSummary;
  if (localized) {
    for (const [side, passage] of [[left, uberPassage], [right, riderPassage]] as const) {
      side.evidence = passage;
      side.page = passage.locator;
      side.excerpt = passage.quote;
      side.evidenceLabel = '原文节选';
      side.needsReview = side.claim !== passage.claim;
    }
    left.field = '北美网约车司机';
    right.field = '中国外卖团队骑手';
  }
  return {
    id: row ? 'row-' + row.id : [left.id, right.id].join('--'),
    question: localized && !row?.humanEdited ? '平台怎样影响接单决策与日常管理？' : row?.dimension.replace(/^Q\d+[:：]\s*/, '') || '两篇研究如何解释各自观察到的现象？',
    relation: localized && !row?.humanEdited ? '机制比较 / 边界限定' : row?.relation || '关系待判断',
    interpretation: localized ? (row?.humanEdited ? row.boundaryExplanation : comparisonInterpretation) : undefined,
    left, right, localized
  };
}

export function compareCard(card: LiteratureCard, cards: LiteratureCard[], rows: TensionRow[]): LiteratureDiff | undefined {
  const row = rows.find(r => r.leftTargetId !== r.rightTargetId &&
    (r.leftTargetId === card.id || r.rightTargetId === card.id) &&
    cards.some(c => c.id === r.leftTargetId) && cards.some(c => c.id === r.rightTargetId));
  const leftCard = row ? cards.find(c => c.id === row.leftTargetId)! : card;
  const rightCard = row ? cards.find(c => c.id === row.rightTargetId)! : cards.find(c => c.id !== card.id);
  if (!rightCard) return;
  return buildDiff(leftCard, rightCard, row);
}

export function compareMatrixRow(row: TensionRow, sources: Map<string, Source>): LiteratureDiff | undefined {
  const left = sources.get(row.leftTargetId);
  const right = sources.get(row.rightTargetId);
  if (left && right && left.id !== right.id) return buildDiff(left, right, row);
}

export function citedPassage(diff: LiteratureDiff | undefined, anchor: string) {
  if (!diff) return;
  return [diff.left.evidence, diff.right.evidence].find(source => source?.id === anchor);
}
