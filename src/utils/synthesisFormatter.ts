import { citedPassage } from '../data/literatureDiff';
import { primaryPassage, type PassageEvidence } from '../data/passageEvidence';
import {
  EXTRA_TRACE_REFS,
  LITERATURE_CARDS,
  LiteratureCard
} from '../data/scholarData';
import {
  BibliographyEntry,
  SynthesisManuscript,
  SynthesisParagraph,
  buildBibliographyList,
  resolveCitationBadge
} from '../data/synthesisPresets';

export type SynthesisWritingMode = 'journal' | 'structured';
export type SynthesisCitationStyle = 'apa' | 'trace';

export interface ProseToken {
  type: 'text' | 'citation-group';
  text?: string;
  items?: Array<{
    traceTargetId: string;
    label: string;
    pages?: string;
    evidence?: PassageEvidence;
  }>;
}

const SCAFFOLD_TAG_REGEX =
  /(?:\*\*)?【(?:立场与理论预设|方法与经验证据展开|跨文献对话与边界批判|阶段性小结与缺口指向|立场预设|方法证据|对话批判|小结缺口)】(?:\*\*)?\s*/g;

const BILINGUAL_REDUNDANCY_MAP: Array<[RegExp, string]> = [
  [/\bproxy\s*代理商/gi, '代理商'],
  [/\bplatform\s*平台/gi, '平台'],
  [/\bnudge\s*助推/gi, '助推'],
  [/\bmaking out\s*赶工游戏/gi, '赶工游戏（making out）'],
  [/\balgorithmic control\s*算法控制/gi, '算法控制'],
  [/\bworker\s*劳动者/gi, '劳动者']
];

export function cleanAcademicProse(raw: string): string {
  let out = raw.replace(SCAFFOLD_TAG_REGEX, '');
  out = out.replace(/Move\s*0[1-4]\s*[:：]?\s*/gi, '');
  for (const [pattern, replacement] of BILINGUAL_REDUNDANCY_MAP) {
    out = out.replace(pattern, replacement);
  }
  // Clean stray multiple spaces before Chinese punctuation
  out = out.replace(/\s+([，。；：、！？])/g, '$1');
  return out.trim();
}

function normalizePageString(rawPage: string): string {
  return rawPage
    .replace(/\bpp?\.\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getShortCitationAuthorYear(
  targetId: string,
  cards: LiteratureCard[],
  extraRefs: typeof EXTRA_TRACE_REFS
): string | null {
  const card = cards.find((c) => c.id === targetId);
  if (card) {
    return card.authorsYearShort + (card.summaryOnly ? ' · 示例摘要待核' : '');
  }
  const extra = extraRefs[targetId];
  if (extra) {
    return extra.authorsYearShort;
  }
  return null;
}

function getDefaultPagesForRef(
  targetId: string,
  cards: LiteratureCard[],
  extraRefs: typeof EXTRA_TRACE_REFS
): string | undefined {
  if (primaryPassage(targetId)) return undefined;
  const card = cards.find((c) => c.id === targetId);
  if (card?.summaryOnly) return undefined;
  if (card?.sourceExcerpt?.page) {
    return normalizePageString(card.sourceExcerpt.page);
  }
  const extra = extraRefs[targetId];
  if (extra?.pages && !extra.pages.includes('待核对')) {
    return normalizePageString(extra.pages);
  }
  return undefined;
}

export function normalizeApaPlainText(raw: string): string {
  let out = raw;
  // Clean stray spaces before Chinese punctuation
  out = out.replace(/\s+([，。；：、！？])/g, '$1');

  // 1. Merge consecutive citation parentheses separated by period/semicolon/space:
  // e.g. `(A, 2020)。(B, 1979)` -> `(A, 2020; B, 1979)。`
  let prev: string;
  do {
    prev = out;
    out = out.replace(
      /\(([^()]*[,，]\s*(?:19|20)\d{2}[^()]*)\)\s*([。；;、,\s]*)\(([^()]*[,，]\s*(?:19|20)\d{2}[^()]*)\)([。；;，,、！？]?)/g,
      (_m, c1: string, sep: string, c2: string, afterPunct: string) => {
        const merged = `(${c1.trim()}; ${c2.trim()})`;
        if (afterPunct) return `${merged}${afterPunct}`;
        if (sep.includes('。')) return `${merged}。`;
        if (sep.includes('；') || sep.includes(';')) return `${merged}；`;
        return merged;
      }
    );
  } while (out !== prev);

  // 2. Ensure `(Author, Year)` is followed by proper Chinese punctuation and never glued to next text
  out = out.replace(
    /\(([^()]*[,，]\s*(?:19|20)\d{2}[^()]*)\)\s*(?![，。；：、！？）】」”’.,;:!?])/g,
    '($1)。'
  );

  // 3. Clean accidental duplicate periods and stray spaces after Chinese punctuation before CJK text
  out = out.replace(/。{2,}/g, '。');
  out = out.replace(/([，。；：、！？])\s+(?=[\u4e00-\u9fa5])/g, '$1');

  return out;
}

function coalesceTextTokens(tokens: ProseToken[]): ProseToken[] {
  const out: ProseToken[] = [];
  for (const tk of tokens) {
    if (tk.type === 'text') {
      const textVal = tk.text ?? '';
      if (!textVal) continue;
      const last = out[out.length - 1];
      if (last && last.type === 'text') {
        last.text = `${last.text ?? ''}${textVal}`;
      } else {
        out.push({ type: 'text', text: textVal });
      }
    } else {
      out.push({
        type: 'citation-group',
        items: [...(tk.items ?? [])]
      });
    }
  }
  return out;
}

function mergeCitationItems(
  a: NonNullable<ProseToken['items']>,
  b: NonNullable<ProseToken['items']>
): NonNullable<ProseToken['items']> {
  const merged = [...a];
  for (const item of b) {
    if (!merged.some((x) => x.traceTargetId === item.traceTargetId)) {
      merged.push(item);
    }
  }
  return merged;
}

function normalizeApaTokens(rawTokens: ProseToken[]): ProseToken[] {
  let tokens = coalesceTextTokens(rawTokens);

  // Pass 1: Merge consecutive citation-groups separated only by whitespace/punctuation (e.g. `(A, 2020)。(B, 1979)`)
  let changed = true;
  while (changed) {
    changed = false;
    const next: ProseToken[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const curr = tokens[i];
      const prev = next[next.length - 1];

      if (
        curr.type === 'citation-group' &&
        prev?.type === 'citation-group'
      ) {
        prev.items = mergeCitationItems(prev.items ?? [], curr.items ?? []);
        changed = true;
        continue;
      }

      if (
        curr.type === 'text' &&
        prev?.type === 'citation-group' &&
        /^[\s。；;，,、.]+$/.test(curr.text ?? '') &&
        tokens[i + 1]?.type === 'citation-group'
      ) {
        const sep = curr.text ?? '';
        const rightGroup = tokens[i + 1];
        prev.items = mergeCitationItems(
          prev.items ?? [],
          rightGroup.items ?? []
        );

        const afterRight = tokens[i + 2];
        const afterStartsWithPunct =
          afterRight?.type === 'text' &&
          /^\s*[，。；：、！？.,;:!?]/.test(afterRight.text ?? '');

        if (!afterStartsWithPunct) {
          const restoredPunct = sep.includes('。')
            ? '。'
            : sep.includes('；') || sep.includes(';')
              ? '；'
              : sep.includes('，')
                ? '，'
                : '';
          if (restoredPunct) {
            next.push({ type: 'text', text: restoredPunct });
          }
        }
        i += 1; // skip rightGroup
        changed = true;
        continue;
      }

      next.push(curr);
    }
    tokens = coalesceTextTokens(next);
  }

  // Pass 2: Normalize literal citation parentheses inside text tokens
  tokens = tokens.map((tk) =>
    tk.type === 'text' && tk.text
      ? { type: 'text', text: normalizeApaPlainText(tk.text) }
      : tk
  );

  // Pass 3: Ensure clean spacing BEFORE citation-group and proper punctuation AFTER citation-group
  const finalTokens: ProseToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.type !== 'citation-group') {
      finalTokens.push(tk);
      continue;
    }

    // Space before `(Author, Year)` if preceded by Chinese/Latin character
    const prev = finalTokens[finalTokens.length - 1];
    if (prev && prev.type === 'text' && prev.text) {
      if (!/[\s（「“‘]$/.test(prev.text)) {
        prev.text = `${prev.text} `;
      }
    }

    finalTokens.push(tk);

    const nextTk = tokens[i + 1];
    if (!nextTk) {
      // Paragraph ends right after citation -> append period
      finalTokens.push({ type: 'text', text: '。' });
    } else if (nextTk.type === 'text') {
      const trimmed = (nextTk.text ?? '').replace(/^\s+/, '');
      if (!trimmed) {
        tokens[i + 1] = { type: 'text', text: '。' };
      } else if (/^[，。；：、！？）】」”’.,;:!?]/.test(trimmed)) {
        // Already followed by punctuation -> remove stray leading space before punctuation
        tokens[i + 1] = {
          type: 'text',
          text: trimmed.replace(/^。{2,}/, '。')
        };
      } else {
        // Bracket would glue directly onto next sentence text -> insert Chinese period
        tokens[i + 1] = { type: 'text', text: `。${trimmed}` };
      }
    }
  }

  return coalesceTextTokens(finalTokens);
}

/**
 * Merges inline `(p. XX) [[cite:id1]] [[cite:id2]]` patterns into clean,
 * clickable citation groups for either APA/Journal style or Research Trace style.
 */
export function tokenizeParagraphForUI(
  paragraph: SynthesisParagraph,
  citationStyle: SynthesisCitationStyle,
  cards: LiteratureCard[] = LITERATURE_CARDS,
  extraRefs = EXTRA_TRACE_REFS
): ProseToken[] {
  const cleaned = cleanAcademicProse(paragraph.content);

  // Match an optional preceding page parenthetical like `（p. 118, p. 129）` or `(p. 51–74)`
  // followed by one or more consecutive `[[cite:...]]` markers.
  const clusterRegex =
    /(?:[（(]\s*(?:pp?\.\s*[\d–\-,\s]+(?:p\.\s*[\d–\-,\s]+)*)\s*[）)]\s*)?((?:\[\[cite:[a-zA-Z0-9_-]+\]\][\s、,;；]*)+)/g;

  const tokens: ProseToken[] = [];
  const usedIds = new Set<string>();
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = clusterRegex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      let textSlice = cleaned.slice(lastIndex, match.index);
      if (citationStyle === 'apa') {
        // Strip any stray duplicate page-only parentheses inside prose when APA mode is active
        textSlice = textSlice.replace(
          /[（(]\s*pp?\.\s*[\d–\-,\s]+(?:p\.\s*[\d–\-,\s]+)*\s*[）)]/g,
          ''
        );
      }
      if (textSlice) {
        tokens.push({ type: 'text', text: textSlice });
      }
    }

    const fullCluster = match[0];
    const citeBlock = match[1];

    // Extract optional preceding page string from this match
    const pageMatch = fullCluster.match(
      /^[（(]\s*(pp?\.\s*[\d–\-,\s]+(?:p\.\s*[\d–\-,\s]+)*)\s*[）)]/
    );
    const absorbedPage = pageMatch ? normalizePageString(pageMatch[1]) : undefined;

    // Extract all cite IDs in this cluster
    const idMatches = Array.from(
      citeBlock.matchAll(/\[\[cite:([a-zA-Z0-9_-]+)\]\]/g)
    ).map((m) => m[1]);

    const items: NonNullable<ProseToken['items']> = [];

    idMatches.forEach((anchor, idx) => {
      const evidence = citedPassage(paragraph.diff, anchor);
      const id = evidence?.paperId ?? anchor;
      usedIds.add(id);
      if (evidence) {
        items.push({traceTargetId: id, evidence, pages: evidence.locator,
          label: citationStyle === 'trace' ? evidence.author + ' · ' + evidence.locator
            : (getShortCitationAuthorYear(id, cards, extraRefs) ?? evidence.author) + ' · ' + evidence.locator});
        return;
      }
      if (citationStyle === 'trace') {
        const badge = resolveCitationBadge(id, cards, extraRefs);
        items.push({
          traceTargetId: id,
          label: badge.label
        });
      } else {
        const authorYear = getShortCitationAuthorYear(id, cards, extraRefs);
        if (!authorYear) {
          items.push({traceTargetId: id, label: '来源未关联'});
          return;
        }
        const pageStr =
          idx === 0 && absorbedPage
            ? absorbedPage
            : getDefaultPagesForRef(id, cards, extraRefs);
        const label = pageStr ? `${authorYear}: ${pageStr}` : authorYear;
        // Deduplicate within the same parenthetical cluster
        if (!items.some((x) => x.traceTargetId === id)) {
          items.push({
            traceTargetId: id,
            label,
            pages: pageStr
          });
        }
      }
    });

    // If trace mode and there was an absorbed page parenthetical, keep it in text before the badges
    if (citationStyle === 'trace' && pageMatch) {
      tokens.push({ type: 'text', text: `${pageMatch[0]} ` });
    }

    if (items.length > 0) {
      tokens.push({ type: 'citation-group', items });
    }

    lastIndex = match.index + fullCluster.length;
  }

  if (lastIndex < cleaned.length) {
    let tail = cleaned.slice(lastIndex);
    if (citationStyle === 'apa') {
      tail = tail.replace(
        /[（(]\s*pp?\.\s*[\d–\-,\s]+(?:p\.\s*[\d–\-,\s]+)*\s*[）)]/g,
        ''
      );
    }
    if (tail) {
      tokens.push({ type: 'text', text: tail });
    }
  }

  // Handle trailing citationIds not embedded inline
  const trailingIds = (paragraph.citationIds || []).filter(
    (id) => !usedIds.has(id)
  );
  if (trailingIds.length > 0) {
    const trailingItems: Array<{
      traceTargetId: string;
      label: string;
      pages?: string;
    }> = [];
    trailingIds.forEach((id) => {
      if (citationStyle === 'trace') {
        trailingItems.push({
          traceTargetId: id,
          label: resolveCitationBadge(id, cards, extraRefs).label
        });
      } else {
        const ay = getShortCitationAuthorYear(id, cards, extraRefs);
        if (!ay) {
          trailingItems.push({traceTargetId: id, label: '来源未关联'});
          return;
        }
        const pStr = getDefaultPagesForRef(id, cards, extraRefs);
        trailingItems.push({
          traceTargetId: id,
          label: pStr ? `${ay}: ${pStr}` : ay,
          pages: pStr
        });
      }
    });

    if (trailingItems.length > 0) {
      if (citationStyle === 'apa' && tokens.length > 0) {
        const lastTk = tokens[tokens.length - 1];
        if (lastTk.type === 'text' && lastTk.text) {
          const punctMatch = lastTk.text.match(/([。；;！!？?]+)\s*$/);
          if (punctMatch) {
            const savedPunct = punctMatch[1];
            lastTk.text = lastTk.text.slice(
              0,
              lastTk.text.length - punctMatch[0].length
            );
            if (!lastTk.text) {
              tokens.pop();
            }
            tokens.push({ type: 'citation-group', items: trailingItems });
            tokens.push({ type: 'text', text: savedPunct });
          } else {
            tokens.push({ type: 'citation-group', items: trailingItems });
          }
        } else {
          tokens.push({ type: 'citation-group', items: trailingItems });
        }
      } else {
        tokens.push({ type: 'citation-group', items: trailingItems });
      }
    }
  }

  if (citationStyle === 'apa') {
    return normalizeApaTokens(tokens);
  }

  return tokens;
}

export function renderParagraphAsPlainText(
  paragraph: SynthesisParagraph,
  writingMode: SynthesisWritingMode,
  citationStyle: SynthesisCitationStyle,
  cards: LiteratureCard[] = LITERATURE_CARDS,
  extraRefs = EXTRA_TRACE_REFS
): string {
  const tokens = tokenizeParagraphForUI(paragraph, citationStyle, cards, extraRefs);
  let body = tokens
    .map((tk) => {
      if (tk.type === 'text') return tk.text || '';
      if (!tk.items || tk.items.length === 0) return '';
      if (citationStyle === 'trace') {
        return tk.items.map((it) => `[${it.label}]`).join(' ');
      }
      return `(${tk.items.map((it) => it.label).join('; ')})`;
    })
    .join('')
    .replace(/\s+([，。；：、！？])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (citationStyle === 'apa') {
    body = normalizeApaPlainText(body);
  }

  if (writingMode === 'structured') {
    return `【${paragraph.moveTitle}】 ${body}`;
  }
  return body;
}

function manuscriptSources(manuscript: SynthesisManuscript) {
  const sources = new Map<string, PassageEvidence>();
  for (const section of manuscript.sections) {
    for (const paragraph of section.paragraphs) {
      for (const match of paragraph.content.matchAll(/\[\[cite:([a-zA-Z0-9_-]+)\]\]/g)) {
        const passage = citedPassage(paragraph.diff, match[1]);
        if (passage) sources.set(passage.id, passage);
      }
    }
  }
  return [...sources.values()];
}

export function buildPublicationMarkdown(
  manuscript: SynthesisManuscript,
  title: string,
  coreQuestion: string,
  cards: LiteratureCard[] = LITERATURE_CARDS,
  writingMode: SynthesisWritingMode = 'journal',
  citationStyle: SynthesisCitationStyle = 'apa',
  extraRefs = EXTRA_TRACE_REFS
): string {
  const sectionsText = manuscript.sections
    .map((sec) => {
      const paras = sec.paragraphs
        .map((p) =>
          renderParagraphAsPlainText(p, writingMode, citationStyle, cards, extraRefs)
        )
        .join('\n\n');
      return `## ${sec.heading}\n\n${paras}`;
    })
    .join('\n\n');

  const bibList: BibliographyEntry[] = buildBibliographyList(
    manuscript.sections,
    cards,
    extraRefs
  );

  const bibSection =
    bibList.length > 0
      ? `\n\n## 参考文献\n\n` +
        bibList
          .map((b) =>
            citationStyle === 'trace'
              ? `[${b.index}] ${b.formattedReference}（${b.citedPages}）`
              : `${b.formattedReference}`
          )
          .join('\n\n')
      : '';

  const sources = manuscriptSources(manuscript);
  const evidenceList = sources.length ? '\n\n## 对比段落原文依据\n\n' +
    sources.map(p => '- [' + p.author + ' · ' + p.locator + '](' + p.url + ') · ' + p.version + ' · ' + p.section).join('\n') : '';
  return `# ${title}\n\n> 核心研究问题：${coreQuestion}\n\n${sectionsText}${bibSection}${evidenceList}\n`;
}

// ============================================================================
// Pure Browser OOXML (.docx) Generator (Zero External Dependencies)
// ============================================================================

function xmlEscape(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createUncompressedZip(
  entries: Array<{ name: string; data: Uint8Array }>
): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // store (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const result = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of localParts) {
    result.set(p, pos);
    pos += p.length;
  }
  for (const p of centralParts) {
    result.set(p, pos);
    pos += p.length;
  }
  result.set(eocd, pos);
  return result;
}

function makeDocxParagraphXml(
  text: string,
  options?: { bold?: boolean; sizePt?: number; indentFirstLine?: boolean; spaceAfterPt?: number }
): string {
  const sz = (options?.sizePt ?? 11) * 2; // half-points
  const spaceAfter = (options?.spaceAfterPt ?? 8) * 20; // twips
  const indentXml = options?.indentFirstLine
    ? '<w:ind w:firstLine="420"/>'
    : '';
  const boldXml = options?.bold ? '<w:b/>' : '';
  return `<w:p>
    <w:pPr>
      <w:spacing w:after="${spaceAfter}" w:line="360" w:lineRule="auto"/>
      ${indentXml}
    </w:pPr>
    <w:r>
      <w:rPr>
        <w:rFonts w:ascii="Times New Roman" w:eastAsia="宋体" w:hAnsi="Times New Roman"/>
        ${boldXml}
        <w:sz w:val="${sz}"/>
        <w:szCs w:val="${sz}"/>
      </w:rPr>
      <w:t xml:space="preserve">${xmlEscape(text)}</w:t>
    </w:r>
  </w:p>`;
}

export function buildPublicationDocxBlob(
  manuscript: SynthesisManuscript,
  title: string,
  coreQuestion: string,
  cards: LiteratureCard[] = LITERATURE_CARDS,
  extraRefs = EXTRA_TRACE_REFS
): Blob {
  const bodyParagraphs: string[] = [];

  // Title & Core Research Question
  bodyParagraphs.push(
    makeDocxParagraphXml(title, { bold: true, sizePt: 16, spaceAfterPt: 10 })
  );
  bodyParagraphs.push(
    makeDocxParagraphXml(`核心研究问题：${coreQuestion}`, {
      bold: false,
      sizePt: 10.5,
      spaceAfterPt: 14
    })
  );

  // Sections always exported in Journal Prose Mode + Standard Journal Citations
  manuscript.sections.forEach((sec) => {
    bodyParagraphs.push(
      makeDocxParagraphXml(sec.heading, {
        bold: true,
        sizePt: 13,
        spaceAfterPt: 8
      })
    );
    sec.paragraphs.forEach((p) => {
      const cleanProse = renderParagraphAsPlainText(
        p,
        'journal',
        'apa',
        cards,
        extraRefs
      );
      bodyParagraphs.push(
        makeDocxParagraphXml(cleanProse, {
          sizePt: 11,
          indentFirstLine: true,
          spaceAfterPt: 8
        })
      );
    });
  });

  // Verified Bibliography
  const bibList = buildBibliographyList(manuscript.sections, cards, extraRefs);
  if (bibList.length > 0) {
    bodyParagraphs.push(
      makeDocxParagraphXml('参考文献', {
        bold: true,
        sizePt: 13,
        spaceAfterPt: 8
      })
    );
    bibList.forEach((b) => {
      bodyParagraphs.push(
        makeDocxParagraphXml(b.formattedReference, {
          sizePt: 10.5,
          spaceAfterPt: 6
        })
      );
    });
  }

  const evidence = manuscriptSources(manuscript);
  const relType = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  if (evidence.length) {
    bodyParagraphs.push(makeDocxParagraphXml('对比段落原文依据', {bold: true}));
    evidence.forEach((p, i) => {
      const label = xmlEscape(p.author + ' · ' + p.locator + ' · ' + p.version + ' · ' + p.section);
      bodyParagraphs.push(`<w:p><w:hyperlink r:id="evidence${i}"><w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t>${label}</w:t></w:r></w:hyperlink></w:p>`);
    });
  }
  const evidenceRels = '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    evidence.map((p, i) => `<Relationship Id="evidence${i}" Type="${relType}/hyperlink" Target="${xmlEscape(p.url)}" TargetMode="External"/>`).join('') +
    '</Relationships>';

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:r="${relType}" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParagraphs.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const encoder = new TextEncoder();
  const zipBytes = createUncompressedZip([
    { name: '[Content_Types].xml', data: encoder.encode(contentTypesXml) },
    { name: '_rels/.rels', data: encoder.encode(relsXml) },
    ...(evidence.length ? [{name: 'word/_rels/document.xml.rels', data: encoder.encode(evidenceRels)}] : []),
    { name: 'word/document.xml', data: encoder.encode(documentXml) }
  ]);

  const arrayBuffer = zipBytes.buffer.slice(
    zipBytes.byteOffset,
    zipBytes.byteOffset + zipBytes.byteLength
  ) as ArrayBuffer;

  return new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
}
