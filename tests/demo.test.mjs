import test from 'node:test';
import assert from 'node:assert/strict';
import { comparisonRows } from '../src/data/workspace.ts';
import { COLLECTIONS_DATA, EXTRA_TRACE_REFS, LITERATURE_CARDS, TENSION_MATRIX } from '../src/data/scholarData.ts';
import { buildFallbackReaderDoc, resolvePaperOverview } from '../src/data/paperOverviews.ts';
import { PRESET_STANDARD_MANUSCRIPTS, inlineSourceIds } from '../src/data/synthesisPresets.ts';
import { localAnswer } from '../src/data/localAnswers.ts';
import { modelResponse } from '../src/utils/backend.ts';
import { compareCard } from '../src/data/literatureDiff.ts';
const records = album => comparisonRows(album, LITERATURE_CARDS, EXTRA_TRACE_REFS);
const [labor, gov] = COLLECTIONS_DATA.map(records);
const extras = COLLECTIONS_DATA.flatMap(c=>c.extraPapers);

test('An album row and its reader share identity, without invented PDF pages', () => {
  for(const card of COLLECTIONS_DATA.flatMap(records)){
    const overview=resolvePaperOverview(card.id,LITERATURE_CARDS,EXTRA_TRACE_REFS,extras);
    const doc=buildFallbackReaderDoc(card.id,overview);
    assert.equal(overview.paperId,card.id);
    assert.equal(doc.title,card.title);
    assert.equal(doc.authorsYear,card.authorsYearShort);
    assert.ok(doc.journal.includes(card.journal));
    assert.equal(doc.pages.length,0);
    assert.equal(doc.totalPages,0);
  }
  assert.equal(resolvePaperOverview('missing',[],{},[]).paperId,'missing');
});
test('Unverified records have no invented quotes, and mixed comparisons keep the other source', ()=>{
  for(const card of labor.slice(2)){
    assert.equal(card.sourceExcerpt.quote,'暂无原文');
    assert.equal(card.sourceExcerpt.precisePage,undefined);
  }
  const mixed=compareCard(labor[1],labor.slice(1,3),TENSION_MATRIX);
  assert.equal(mixed.left.evidence.paperId,labor[1].id);
  assert.equal(mixed.right.evidence,undefined);
  for(const doc of Object.values(PRESET_STANDARD_MANUSCRIPTS)){
    assert.doesNotMatch(JSON.stringify(doc),/p\. (?:45|54|118|129|3761)|N\s*=\s*412|0\.214/);
    for(const p of doc.sections.flatMap(s=>s.paragraphs)) assert.deepEqual(inlineSourceIds(p.content),p.citationIds);
  }
});
test('Metadata uses named sources and cannot cross collection boundaries',()=>{
  const q='只列出 Burawoy 这本书的出版年份，不要讨论其他作者。';
  assert.equal(localAnswer(q,labor),'1979');
  assert.equal(localAnswer('布若威哪年出版？',labor),'1979');
  assert.doesNotMatch(localAnswer(q,gov),/1979/);
  assert.match(localAnswer('陈龙的研究方法是什么？',labor),/参与式观察/);
  assert.equal(localAnswer('这篇的年份',labor,[labor[0].id]),'2016');
  assert.equal(localAnswer('为什么天空是蓝色？',labor),undefined);
});
test('Album counts track the deduplicated row set including additions and removals',()=>{
  assert.deepEqual(COLLECTIONS_DATA.map(a=>records(a).length),[5,2,4,2]);
  const a=COLLECTIONS_DATA[0];
  assert.equal(records({...a,extraPapers:[]}).length,4);
  assert.equal(records({...a,extraPapers:extras.filter(e=>e.traceTargetId==='ref-burawoy-1979')}).length,5);
  assert.match(localAnswer('有几篇文献？',gov),/2 篇/);
});
test('No raw parser failure when static hosting responds with HTML',async()=>{
  for(const response of [new Response('<html>'),new Response('<html>',{headers:{'Content-Type':'application/json'}})]){
    await assert.rejects(modelResponse(response),/无法连接 AI 服务/);
  }
  assert.deepEqual(await modelResponse(Response.json({sections:[]})),{sections:[]});
});
