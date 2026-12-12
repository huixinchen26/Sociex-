import { useState, type SetStateAction } from 'react';
import type { CollectionAlbum, LiteratureCard, ReviewTypology } from './scholarData';
import { EXTRA_TRACE_REFS, LITERATURE_CARDS } from './scholarData';
import type { SynthesisManuscript } from './synthesisPresets';

// Bind writes to the scope that started the action, even after an async response.
// Cross-topic operations (e.g. sending a library note) name their destination.
export function useWorkspaceState<T>(scope: string, initial: T) {
  const [values, setValues] = useState<Record<string, T>>({});
  function update(next: SetStateAction<T>, destination = scope, seed = initial) {
    setValues(previous => {
      const current = previous[destination] ?? seed;
      const value = typeof next === 'function' ? (next as (v: T) => T)(current) : next;
      return { ...previous, [destination]: value };
    });
  }
  return [values[scope] ?? initial, update, values] as const;
}

function blankManuscript(typology: ReviewTypology): SynthesisManuscript {
  return {
    typology, lengthTier: 'standard', injectEvidence: true, source: 'preset', generatedAt: '',
    sections: [{ id: 'introduction', heading: '研究问题与文献对话', subQuestionRef: '综述草稿', paragraphs: [] }]
  };
}

export const emptyDrafts = {
  genealogy: blankManuscript('genealogy'), tension: blankManuscript('tension'),
  method: blankManuscript('method'), gap: blankManuscript('gap')
};

export function collectionMaterials(collection?: CollectionAlbum) {
  const cards = LITERATURE_CARDS.filter(card => collection?.cardIds.includes(card.id));
  const extras = collection?.extraPapers ?? [];
  const refs: typeof EXTRA_TRACE_REFS = Object.fromEntries(extras.flatMap(p =>
    p.traceTargetId && EXTRA_TRACE_REFS[p.traceTargetId]
      ? [[p.traceTargetId, EXTRA_TRACE_REFS[p.traceTargetId]]] : []));
  // The sample collection contains summaries only. Never promote them to quotations.
  for (const paper of extras) {
    if (paper.traceTargetId) continue;
    const card: LiteratureCard = {
      id: paper.id, summaryOnly: true, citationIndex: cards.length + 1, title: paper.title,
      authors: paper.authorsYearShort.split(',')[0], authorsYearShort: paper.authorsYearShort,
      journal: paper.journal, year: paper.year, pages: '待核对',
      explanationPath: 'path-org', subQuestions: [], oneLineAnswer: paper.oneLineSummary,
      graphNodeId: 'lit-' + paper.id,
      basis: {field: paper.field, method: paper.method, theory: paper.theory,
        coreConcept: paper.theory, shortLabel: '示例条目 · 待核对'},
      coreQuestion: [], theoryPerspective: [{text: paper.theory}],
      institutionalBoundary: [{text: paper.field}], coreFindings: [{text: paper.oneLineSummary}],
      sourceExcerpt: {page: '待核对', quote: '暂无原文', contextNote: '仅有示例摘要，书目和结论尚未核实。'},
      operationalization: [], synthesisSentence: paper.oneLineSummary,
      initialStance: 'neutral', initialNotes: []
    };
    cards.push(card);
  }
  return { cards, refs };
}
