import {
  CollectionExtraPaper,
  LiteratureCard,
  ReferenceTraceItem
} from './scholarData';
import { ReaderPaperDocument } from './readerDocuments';

export type OverviewDimensionKey =
  | 'theoreticalPremises'
  | 'fieldAndSample'
  | 'operationalizationMetrics'
  | 'conclusionsAndBoundaries';

export interface OverviewOperationalMetric {
  id: string;
  indicator: string;
  measurement: string;
  humanEdited?: boolean;
}

export interface OverviewBulletItem {
  id: string;
  text: string;
  humanEdited?: boolean;
}

export interface PaperOverviewProfile {
  paperId: string;
  title: string;
  subtitle?: string;
  authorsDisplay: string;
  journalYearDisplay: string;
  pagesDisplay: string;
  fieldAnchor: string;
  methodSummary: string;
  citationFormatted: string;
  abstractOriginal: string;
  abstractZh: string;
  theoreticalPremises: OverviewBulletItem[];
  fieldAndSample: OverviewBulletItem[];
  operationalizationMetrics: OverviewOperationalMetric[];
  conclusionsAndBoundaries: OverviewBulletItem[];
}

export function resolvePaperOverview(
  paperId: string,
  cards: LiteratureCard[],
  extraRefs: Record<string, ReferenceTraceItem>,
  extraPapers: CollectionExtraPaper[],
  uploadedDoc?: ReaderPaperDocument
): PaperOverviewProfile {
  const matchedCard = cards.find((c) => c.id === paperId);
  if (matchedCard) {
    return {
      paperId: matchedCard.id,
      title: matchedCard.title,
      authorsDisplay: matchedCard.authorsYearShort,
      journalYearDisplay: `${matchedCard.journal} · ${matchedCard.year}`,
      pagesDisplay: matchedCard.pages,
      fieldAnchor: matchedCard.basis.field,
      methodSummary: `${matchedCard.basis.method} · ${matchedCard.basis.theory}`,
      citationFormatted: `${matchedCard.authorsYearShort}, 《${matchedCard.title}》，${matchedCard.journal}（${matchedCard.year}），${matchedCard.pages}。`,
      abstractOriginal: matchedCard.oneLineAnswer,
      abstractZh: `${matchedCard.oneLineAnswer}（田野场域：${matchedCard.basis.field}；方法路径：${matchedCard.basis.method}）。`,
      theoreticalPremises: [
        {
          id: `${paperId}-tp-1`,
          text: `依托「${matchedCard.basis.theory}」构建核心解释路径，回应子问题「${matchedCard.subQuestions.map((s) => s.toUpperCase()).join(' / ') || 'CORE'}」。`
        }
      ],
      fieldAndSample: [
        {
          id: `${paperId}-fs-1`,
          text: `经验场域：${matchedCard.basis.field}（研究方法：${matchedCard.basis.method}）。`
        }
      ],
      operationalizationMetrics: matchedCard.operationalization.map((c, idx) => ({
        id: `${paperId}-om-${idx + 1}`,
        indicator: c.indicator,
        measurement: c.measurement
      })),
      conclusionsAndBoundaries: [
        {
          id: `${paperId}-cb-1`,
          text: `核心结论：${matchedCard.oneLineAnswer}`
        },
        {
          id: `${paperId}-cb-2`,
          text: `外推边界提醒：${matchedCard.crossContextWarning || '需结合具体制度与市场环境限定外推范围。'}`
        }
      ]
    };
  }

  const matchedExtra = extraPapers.find(
    (p) => p.id === paperId || p.traceTargetId === paperId
  );
  if (matchedExtra && !extraRefs[paperId]) {
    return {
      paperId,
      title: matchedExtra.title,
      authorsDisplay: matchedExtra.authorsYearShort,
      journalYearDisplay: `${matchedExtra.journal} · ${matchedExtra.year}`,
      pagesDisplay: '页码待核对',
      fieldAnchor: matchedExtra.field,
      methodSummary: `${matchedExtra.method} · ${matchedExtra.theory}`,
      citationFormatted: `${matchedExtra.authorsYearShort}. ${matchedExtra.title}. ${matchedExtra.journal} (${matchedExtra.year}).`,
      abstractOriginal: matchedExtra.oneLineSummary,
      abstractZh: `${matchedExtra.oneLineSummary}（场域：${matchedExtra.field}；方法：${matchedExtra.method}）。`,
      theoreticalPremises: [
        {
          id: `${paperId}-tp-1`,
          text: `理论对话脉络：${matchedExtra.theory}。`
        }
      ],
      fieldAndSample: [
        {
          id: `${paperId}-fs-1`,
          text: `经验场域与方法：${matchedExtra.field}（${matchedExtra.method}）。`
        }
      ],
      operationalizationMetrics: [
        {
          id: `${paperId}-om-1`,
          indicator: matchedExtra.theory,
          measurement: matchedExtra.oneLineSummary
        }
      ],
      conclusionsAndBoundaries: [
        {
          id: `${paperId}-cb-1`,
          text: matchedExtra.oneLineSummary
        }
      ]
    };
  }

  const matchedRef = extraRefs[paperId];
  if (matchedRef) {
    return {
      paperId: matchedRef.id,
      title: matchedRef.title,
      authorsDisplay: matchedRef.authorsYearShort,
      journalYearDisplay: `${matchedRef.journal} · ${matchedRef.year}`,
      pagesDisplay: matchedRef.pages,
      fieldAnchor: matchedRef.basis.field,
      methodSummary: `${matchedRef.basis.method} · ${matchedRef.basis.theory}`,
      citationFormatted: `${matchedRef.authorsYearShort}. ${matchedRef.title}. ${matchedRef.journal}, ${matchedRef.pages}.`,
      abstractOriginal: matchedRef.defaultClaim || matchedRef.quote,
      abstractZh: matchedRef.defaultClaim || matchedRef.quote,
      theoreticalPremises: [
        {
          id: `${paperId}-tp-1`,
          text: `理论定位：${matchedRef.basis.theory}（引证位置：${matchedRef.pages}）。`
        }
      ],
      fieldAndSample: [
        {
          id: `${paperId}-fs-1`,
          text: `田野场域与研究方法：${matchedRef.basis.field}（${matchedRef.basis.method}）。`
        }
      ],
      operationalizationMetrics: matchedRef.operationalization.map((op, idx) => ({
        id: `${paperId}-om-${idx + 1}`,
        indicator: op.indicator,
        measurement: op.measurement
      })),
      conclusionsAndBoundaries: [
        {
          id: `${paperId}-cb-1`,
          text: matchedRef.contextNote
        }
      ]
    };
  }

  if (uploadedDoc) {
    const firstPageSnippet = uploadedDoc.pages
      .slice(0, 2)
      .flatMap((p) => p.blocks.map((b) => b.text))
      .join(' ')
      .slice(0, 420);

    return {
      paperId: uploadedDoc.paperId,
      title: uploadedDoc.title,
      authorsDisplay: uploadedDoc.authorsYear,
      journalYearDisplay: `${uploadedDoc.journal} · ${uploadedDoc.year}`,
      pagesDisplay: uploadedDoc.pageRangeLabel,
      fieldAnchor: '本地导入 PDF 文献（支持全文划词与框选解析）',
      methodSummary: '本地学术文本 · 待人工标注方法论锚点',
      citationFormatted: `${uploadedDoc.authorsYear}，《${uploadedDoc.title}》，${uploadedDoc.journal}（${uploadedDoc.year}）。`,
      abstractOriginal:
        firstPageSnippet ||
        '已载入本地 PDF 文本，可直接点击各结构化维度进行人工精修，或切换至「PDF 原文精读」划词与提问。',
      abstractZh:
        firstPageSnippet ||
        '已载入本地 PDF 文本，可使用右侧 Chat Paper 对全篇方法、样本与结论做即时溯源拆解。',
      theoreticalPremises: [
        {
          id: `${paperId}-tp-1`,
          text: '待梳理核心理论对话脉络（点击此处直接输入或借助右侧 Chat Paper 拆解）。'
        }
      ],
      fieldAndSample: [
        {
          id: `${paperId}-fs-1`,
          text: `文档页数与范围：${uploadedDoc.pageRangeLabel}（点击记录具体田野地点与样本量）。`
        }
      ],
      operationalizationMetrics: [
        {
          id: `${paperId}-om-1`,
          indicator: '核心变量 / 概念',
          measurement: '点击编辑补充文中操作化定义、题项或田野编码规则。'
        }
      ],
      conclusionsAndBoundaries: [
        {
          id: `${paperId}-cb-1`,
          text: '点击补充本文主要发现与跨情境外推边界条件。'
        }
      ]
    };
  }

  return {
    paperId, title:'尚未选择文献', authorsDisplay:'', journalYearDisplay:'',
    pagesDisplay:'', fieldAnchor:'', methodSummary:'', citationFormatted:'',
    abstractOriginal:'请从上方菜单选择文献或导入本地 PDF。', abstractZh:'',
    theoreticalPremises:[], fieldAndSample:[], operationalizationMetrics:[], conclusionsAndBoundaries:[]
  };
}

// A catalog record has no PDF pages. Never invent a page number or a transcription.
export function buildFallbackReaderDoc(paperId: string, overview: PaperOverviewProfile): ReaderPaperDocument {
  return {
    paperId, title:overview.title, authorsYear:overview.authorsDisplay,
    journal:overview.journalYearDisplay, year:overview.journalYearDisplay.match(/\d{4}/)?.[0] || '',
    pageRangeLabel:overview.pagesDisplay, totalPages:0, defaultStartPage:0, pages:[]
  };
}
