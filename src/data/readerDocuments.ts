export type HighlightColorId = 'amber' | 'sage' | 'crimson';

export interface HighlightColorMeta {
  id: HighlightColorId;
  label: string;
  meaning: string;
  swatchHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export const HIGHLIGHT_COLORS: Record<HighlightColorId, HighlightColorMeta> = {
  amber: {
    id: 'amber',
    label: '陶土琥珀',
    meaning: '核心概念',
    swatchHex: '#D97706',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#F59E0B]/45',
    textClass: 'text-[#92400E]'
  },
  sage: {
    id: 'sage',
    label: '鼠尾草绿',
    meaning: '经验证据',
    swatchHex: '#059669',
    bgClass: 'bg-[#DCFCE7]',
    borderClass: 'border-[#10B981]/45',
    textClass: 'text-[#065F46]'
  },
  crimson: {
    id: 'crimson',
    label: '绛红灰',
    meaning: '制度边界存疑',
    swatchHex: '#BE123C',
    bgClass: 'bg-[#FFE4E6]',
    borderClass: 'border-[#F43F5E]/40',
    textClass: 'text-[#9F1239]'
  }
};

export interface ReaderCitation {
  index: number;
  paperId: string;
  paperTitle: string;
  pageNumber: number;
  sectionTitle: string;
  anchorId: string;
  exactQuote: string;
}

export interface ReaderSegment {
  text: string;
  citationIndices: number[];
}

export interface ReaderTableData {
  tableNumber: string;
  caption: string;
  headers: string[];
  rows: string[][];
  footnote: string;
}

export interface ReaderPageBlock {
  anchorId: string;
  kind: 'abstract' | 'heading' | 'prose' | 'fieldnote' | 'table';
  column: 1 | 2;
  heading?: string;
  text: string;
  tableData?: ReaderTableData;
}

export interface ReaderPage {
  pageNumber: number;
  sectionTitle: string;
  runningHeader: string;
  blocks: ReaderPageBlock[];
}

export interface ReaderPaperDocument {
  paperId: string;
  title: string;
  englishTitle?: string;
  authorsYear: string;
  journal: string;
  year: string;
  pageRangeLabel: string;
  totalPages: number;
  defaultStartPage: number;
  isUploadedPdf?: boolean;
  pages: ReaderPage[];
}

export interface ReaderHighlightItem {
  id: string;
  paperId: string;
  pageNumber: number;
  anchorId?: string;
  color: HighlightColorId;
  quote: string;
  note?: string;
  createdAt: string;
  syncedToTopic?: boolean;
}

export interface ReaderSliceItem {
  id: string;
  sliceNumber: number;
  paperId: string;
  pageNumber: number;
  sectionTitle: string;
  regionLabel: string;
  anchorId?: string;
  imageDataUrl: string;
  extractedText: string;
  createdAt: string;
}

export interface ReaderChatMessage {
  id: string;
  role: 'user' | 'assistant';
  timestamp: string;
  scopeMode: 'strict_paper' | 'compare_collection';
  contentText?: string;
  segments?: ReaderSegment[];
  citations?: ReaderCitation[];
  sliceCard?: ReaderSliceItem;
  suggestedConcept?: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
  };
  savedToNotes?: boolean;
  errorText?: string;
}

export interface ReaderNoteCard {
  id: string;
  paperId: string;
  pageNumber: number;
  anchorId?: string;
  kind: 'highlight' | 'slice_analysis' | 'saved_ai' | 'quick_thought';
  color?: HighlightColorId;
  title: string;
  bodyText?: string;
  segments?: ReaderSegment[];
  citations?: ReaderCitation[];
  quoteExcerpt?: string;
  sliceImageUrl?: string;
  suggestedConcept?: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
  };
  createdAt: string;
  syncedTo?: 'graph' | 'dictionary';
}
