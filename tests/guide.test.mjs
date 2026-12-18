import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {buildGuide, compile, extract} from '../scripts/guide.mjs';

const read = file => readFileSync(file,'utf8');
const replace = (file, fn) => path => path.endsWith(file) ? fn(read(path)) : read(path);
const fields = extract(), guide = compile(fields);

test('Every chapter resolves. The product route and comparison action reach the relevant pages',()=>{
  for(const [id,page] of Object.entries(guide.pages)) assert(!page.includes('{{'),id);
  assert(guide.pages.library.includes(fields.libraryLink));
  assert(guide.pages.quickstart.includes(fields.compare));
  assert(guide.pages.library.includes(fields.visible));
  assert(guide.pages.export.includes(fields.exportDocx));
});

test('Renaming only the compare action updates every affected chapter',()=>{
  const renamed=extract(replace('PanoramaAnswersTab.tsx',s=>s.replaceAll(fields.compare,'测试比较按钮')));
  const {pages}=compile(renamed);
  const affected=Object.keys(pages).filter(id=>guide.templates[id].includes('{{compare}}'));
  assert(affected.length>=3);
  for (const id of affected) {
    assert(pages[id].includes('测试比较按钮'),id);
    assert(!pages[id].includes(fields.compare),id);
  }
  assert.equal(pages.reader,guide.pages.reader);
});

test('New and reordered table dimensions come from actual data definitions',()=>{
  const changed=extract(replace('comparisonTable.ts',s=>s.replace(/(const columns\s*=\s*{)/,"$1 test: '测试维度',")
    .replace(/(columns:\s*\[)(['"]claim['"])/,"$1'test', $2")));
  assert(changed.visible.startsWith('测试维度、'));
  assert(compile(changed).pages.library.includes(changed.visible));
});

test('A changed deep link is reflected across the guide',()=>{
  const changed=extract(replace('App.tsx',s=>s.replace(/(startInLibrary\s*=.*?===\s*)['"][^'"]+['"]/,"$1'library-test'")));
  assert(compile(changed).pages.compare.includes('=library-test)'));
});

test('Removed controls, unknown fields and a stale default cannot silently publish',()=>{
  assert.throws(()=>extract(replace('PanoramaAnswersTab.tsx',s=>s.replaceAll("toggleDiff('picked',","removed('picked',"))),/check control/);
  assert.throws(()=>compile({...fields,compare:undefined}),/unresolved/);
  assert.throws(()=>extract(replace('LeftSidebarViews.tsx',s=>s.replace(/setCollectionLayoutMode\('table'\);/,"setCollectionLayoutMode('unknown');"))),/default collection/);
});

test('Product HTML, static Markdown and the live renderer agree, including an index-only update',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'sociex-guide-'));
  try {
    const index=join(dir,'index.html');
    writeFileSync(index,'<html><head></head></html>');
    buildGuide(dir);
    const snapshot=JSON.parse(read(join(dir,'docs/sync.json')));
    const app=read(join(dir,'docs/app.js'));
    const segment=app.slice(app.indexOf('let livePages='),app.indexOf('async function refreshGuide'));
    const {render,product}=runInNewContext(segment+'\n({render:(s,r)=>{materialize(s,r);return livePages;},product})',
      {document:{documentElement:{dataset:{}}},read:()=>read(index)});
    await product().then(release=>{
      assert.equal(release.revision,snapshot.revision);
      const pages=render(snapshot,release);
      for(const [id,page] of Object.entries(pages)) assert.equal(read(join(dir,'docs/pages',id+'.md')),page);
      assert(render(snapshot,{...release,fields:{...release.fields,compare:'仅更新产品'}}).library.includes('仅更新产品'));
      assert.throws(()=>render(snapshot,{...release,fields:{}}),/Missing value/);
    });
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
