// Run with node --import tsx --test tests/workspace.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { comparisonRows, collectionMaterials, emptyDrafts } from '../src/data/workspace.ts';
import { COLLECTIONS_DATA, EXTRA_TRACE_REFS, LITERATURE_CARDS, TENSION_MATRIX } from '../src/data/scholarData.ts';
import { compareCard, compareMatrixRow } from '../src/data/literatureDiff.ts';
import { buildBibliographyList, editableParagraphText, inlineSourceIds } from '../src/data/synthesisPresets.ts';
import { buildPublicationMarkdown, buildPublicationDocxBlob, tokenizeParagraphForUI } from '../src/utils/synthesisFormatter.ts';

const materials = id => collectionMaterials(COLLECTIONS_DATA.find(c => c.linkedTopicId === id));
const paragraph = (content, citationIds = inlineSourceIds(content)) =>
  ({ id: 'p', moveType: 'dialogue', moveTitle: '评述', content, citationIds });
const draft = p => ({ ...emptyDrafts.genealogy, sections: [{...emptyDrafts.genealogy.sections[0], paragraphs: [p]}] });
const burawoy = 'ref-burawoy-1979';

test('Removing the final marker also removes legacy trailing citations and export entries', async () => {
  const original = paragraph('研究者评述', [burawoy]);
  const text = editableParagraphText(original);
  assert.deepEqual(inlineSourceIds(text), [burawoy]);
  const updated = paragraph(text.replace('[[cite:' + burawoy + ']]', ''));
  assert.deepEqual(updated.citationIds, []);
  assert.equal(editableParagraphText(updated), original.content);
  const manuscript = draft(updated);
  assert.deepEqual(buildBibliographyList(manuscript.sections), []);
  assert.doesNotMatch(buildPublicationMarkdown(manuscript, '测试', '问题'), /Burawoy|陈龙|Rosenblat/);
  const doc = buildPublicationDocxBlob(manuscript, '测试', '问题');
  assert.doesNotMatch(await doc.text(), /Burawoy|陈龙|Rosenblat/);
});

test('An extra reference keeps its own ID and cannot be resolved from another topic', () => {
  const p = paragraph('评述 [[cite:' + burawoy + ']]');
  const { cards, refs } = materials('grassroots-gov');
  for (const style of ['apa', 'trace']) {
    const items = tokenizeParagraphForUI(p, style).flatMap(t => t.items || []);
    assert.equal(items[0].traceTargetId, burawoy);
    assert.match(items[0].label, /Burawoy/);
    const md = buildPublicationMarkdown(draft(p), '测试', '问题', cards, 'journal', style, refs);
    assert.doesNotMatch(md, /Burawoy|Manufacturing Consent/);
    assert.match(md, /来源未关联/);
  }
});

test('Only explicitly linked materials populate the new topic and all four drafts start empty', () => {
  const { cards, refs } = materials('grassroots-gov');
  assert.deepEqual(cards.map(c => c.id), ['extra-gov-1', 'extra-gov-2']);
  assert.equal(Object.keys(refs).length, 0);
  assert.ok(cards.every(c => c.summaryOnly && c.sourceExcerpt.quote === '暂无原文'));
  const p = paragraph('观点 [[cite:extra-gov-1]]');
  assert.deepEqual(buildBibliographyList(draft(p).sections, cards, refs), []);
  assert.ok(Object.values(emptyDrafts).every(d => d.sections.length && !d.sections[0].paragraphs.length));
  assert.deepEqual(collectionMaterials(), { cards: [], refs: {} });
});

test('Matrix and panorama keep passage anchors through edit, bibliography and export', async () => {
  const sources = new Map([...Object.values(EXTRA_TRACE_REFS), ...LITERATURE_CARDS].map(c => [c.id,c]));
  const diff = compareCard(LITERATURE_CARDS[0], LITERATURE_CARDS, TENSION_MATRIX);
  assert.deepEqual(diff, compareMatrixRow(TENSION_MATRIX[0], sources));
  const passages = [diff.left.evidence, diff.right.evidence];
  const content = passages.map(e => e.claim + ' [[cite:' + e.id + ']]').join(' ');
  const p = { ...paragraph(content, inlineSourceIds(content, diff)), diff };
  assert.equal(editableParagraphText(p), content);
  assert.deepEqual(p.citationIds, passages.map(e => e.paperId));
  const manuscript = draft(p);
  assert.deepEqual(buildBibliographyList(manuscript.sections).map(e => e.traceTargetId), p.citationIds);
  const md = buildPublicationMarkdown(manuscript, '测试', '问题');
  const doc = await buildPublicationDocxBlob(manuscript, '测试', '问题').text();
  for (const e of passages) {
    assert.ok(md.includes(e.url) && md.includes(e.locator));
    assert.ok(doc.includes(e.url) && doc.includes(e.locator));
  }
});

import { initialView, tableGroups, tableCSV, values } from '../src/data/comparisonTable.ts';

test('Table groups, sorts and searches only the cards in scope', () => {
  const sorted = { ...initialView, group: 'path', sort: '年份从新到早' };
  const groups = tableGroups(LITERATURE_CARDS, sorted, '');
  assert.equal(groups.length, 3);
  assert.deepEqual(groups[0][1].map(c => values(c).year), ['2025', '2019']);
  const filtered = tableGroups(LITERATURE_CARDS, {...sorted, only: [LITERATURE_CARDS[2].id]}, '孙萍');
  assert.deepEqual(filtered[0][1], [LITERATURE_CARDS[2]]);
  assert.deepEqual(tableGroups(materials('grassroots-gov').cards, sorted, '孙萍'), []);
  assert.equal(values(LITERATURE_CARDS[0]).year, '2016');
});

test('A hand-picked pair keeps both identities and exports only the requested columns', () => {
  const pair = [LITERATURE_CARDS[1], LITERATURE_CARDS[2]];
  const diff = compareCard(pair[0], pair, TENSION_MATRIX);
  assert.deepEqual([diff.left.id, diff.right.id].sort(),pair.map(c=>c.id).sort());
  const csv = tableCSV(pair, {...initialView, columns: ['claim'], group:'path'});
  assert.match(csv, /解释路径/);
  assert.doesNotMatch(csv, /论证过程|Rosenblat/);
  assert.match(csv, /待核对/);
  assert.match(csv, /孙萍/);
  const custom = {...pair[0], id:'custom', title:'=5+6'};
  assert.match(values(custom).argument, /待补充/);
  assert.equal(values({...custom, argumentSummary:'个人笔记'}).argument, '个人笔记');
  assert.match(tableCSV([custom], initialView), /'=5\+6/);
});

test('The comparison table uses collection membership and canonical reference IDs', () => {
  const [labor, gov, shared, methods] = COLLECTIONS_DATA;
  const source = LITERATURE_CARDS.map(c => ({...c, argumentSummary:'笔记'}));
  const rows = c => comparisonRows(c, source, EXTRA_TRACE_REFS);
  assert.equal(rows(labor).length, 5);
  assert.equal(rows(labor)[0].argumentSummary, '笔记');
  assert.deepEqual(rows(gov).map(c=>c.id), ['extra-gov-1','extra-gov-2']);
  assert.deepEqual(rows(shared).map(c=>c.id), [...shared.cardIds, burawoy,'extra-wood-2019']);
  assert.deepEqual(rows(methods).map(c=>c.id), methods.cardIds);
  assert.ok(rows(gov).every(c=>c.summaryOnly && c.sourceExcerpt.quote === '暂无原文'));
  assert.equal(rows(labor).at(-1).id, burawoy);
  assert.deepEqual(rows({...labor,cardIds:[],extraPapers:[]}), []);
  assert.equal(rows(labor).length, 5);
});
