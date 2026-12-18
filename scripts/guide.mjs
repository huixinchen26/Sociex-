import {parseSync} from 'rolldown/utils';
import {readFileSync, writeFileSync, cpSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

const read = path => readFileSync(path, 'utf8');
const literal = n => n?.type === 'Literal' ? n.value : undefined;
const prop = (n,key) => n.properties?.find(p => p.key?.name === key)?.value;

function* walk(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type) yield node;
  for (const value of Object.values(node)) if (value && typeof value === 'object') yield* walk(value);
}

// Read the visible JSX, never execute the app or send its contents to a model.
function labels(node) {
  if (!node) return [];
  switch (node.type) {
    case 'JSXText': case 'Literal':
      return typeof node.value === 'string' ? [node.value.trim()].filter(Boolean) : [];
    case 'JSXElement': case 'JSXFragment': return node.children.flatMap(labels);
    case 'ParenthesizedExpression': case 'JSXExpressionContainer': return labels(node.expression);
    case 'ConditionalExpression': return [...labels(node.consequent), ...labels(node.alternate)];
    case 'LogicalExpression': return labels(node.right);
    default: return [];
  }
}

function inspect(file, source) {
  const ast = parseSync(file,source);
  if (ast.errors.length) throw Error('Failed to parse '+file);
  const nodes = [...walk(ast.program)];
  const code = n => n ? source.slice(n.start,n.end).replace(/\s/g,'').replaceAll('"',"'") : '';
  const buttons = nodes.filter(n => n.openingElement?.name?.name === 'button').map(n => ({
    click: code(n.openingElement.attributes.find(a=>a.name?.name==='onClick')?.value?.expression),
    attrs: n.openingElement.attributes.map(code),
    text: labels(n)
  }));
  function button(handler, index=0) {
    let found = buttons.filter(b => b.click.includes(handler) || b.attrs.includes(handler));
    if (file==='src/App.tsx' && found.some(b=>b.attrs.some(a=>a.startsWith('title=')))) found=found.filter(b=>b.attrs.some(a=>a.startsWith('title=')));
    const names = [...new Set(found.map(b=>b.text.at(index)).filter(x=>x && x!=='·'))];
    if (names.length!==1) throw Error(file+' • check control '+handler+' → '+names.join(' / '));
    return names[0];
  }
  return {nodes,button,buttons,code,variable: name=>nodes.find(n=>n.type==='VariableDeclarator' && n.id.name===name)?.init};
}

export function extract(load = read) {
  function ui(name) {
    const file = name==='App' ? 'src/App.tsx' : 'src/components/'+name+'.tsx';
    return inspect(file,load(file));
  }
  const app=ui('App'), list=ui('LeftSidebarViews'), table=ui('PanoramaAnswersTab');
  const diff=ui('LiteratureDiffBlock'), graph=ui('HeterogeneousGraphTab'), matrix=ui('TensionMatrixTab');
  const reader=ui('ImmersiveReaderView'), draft=ui('MultiGenreSynthesisTab');
  const data = name => {const f='src/data/'+name+'.ts';return inspect(f, load(f))};
  const route = app.variable('startInLibrary');
  const param = literal(route?.left?.arguments?.[0]), value=literal(route?.right);
  if (!param || !value || route.operator!=='===') throw Error('Check the library deep link in App.tsx');
  const tabs=app.nodes.find(n=>n.type==='ArrayExpression' &&
    n.elements.some(item=>item && literal(prop(item,'id'))==='panorama'))?.elements;
  const canvas=Object.fromEntries(tabs.map(t=>[literal(prop(t,'id')), literal(prop(t,'label'))]));
  const mode=list.nodes.find(n=>n.type==='VariableDeclarator' && n.id.elements?.[0]?.name==='collectionLayoutMode');
  const initial=literal(mode?.init?.arguments[0]);
  const layouts=Object.fromEntries(list.buttons.flatMap(b=>{
    const m=b.click.match(/^[(][)]=>setCollectionLayoutMode\('([\w-]+)'\)$/);
    return m?[[m[1],b.text[0]]]:[];
  }));
  const resets=[];
  // Check reset on collection change independently from the initial state.
  for(const n of list.nodes.filter(n=>n.type==='CallExpression' && n.callee.name==='useEffect')) {
    for(const call of walk(n)) if(call.type==='CallExpression' && call.callee.name==='setCollectionLayoutMode')
      resets.push(literal(call.arguments[0]));
  }
  if(!layouts[initial] || resets.some(r=>r!==initial)) throw Error('Check default collection layout and reset');
  const fields=data('comparisonTable');
  const columns=Object.fromEntries(fields.variable('columns').properties.map(p=>[p.key.name,literal(p.value)]));
  const defaults=prop(fields.variable('initialView'),'columns').elements.map(n=>columns[literal(n)]);
  if(defaults.some(x=>!x)) throw Error('Unknown default column');
  const menus=Object.fromEntries(table.nodes.filter(n=>n.type==='CallExpression' && n.callee.name==='dropdown')
    .map(n=>[literal(n.arguments[0]),labels(n.arguments[2]).at(-1)]));
  const all=data('scholarData').nodes.find(n=>n.type==='ObjectExpression' && literal(prop(n,'id'))==='all' && prop(n,'label'));
  const passage=ui('PassageEvidence');
  const full=passage.nodes.find(n=>n.type==='ConditionalExpression' && passage.code(n.test)==="passage.access==='abstract'" && literal(n.alternate));
  const search=table.nodes.find(n=>n.openingElement?.name?.name==='input' &&
    n.openingElement.attributes.some(a=>table.code(a)==="type='search'"));
  const out={
    search: literal(search?.openingElement.attributes.find(a=>a.name?.name==='aria-label')?.value),
    unlock:draft.button('handleToggleLockParagraph('), hideEvidence:passage.button('setPassage(null)'),
    layoutHint: initial==='table'?'在表格左侧':'切换到「'+layouts.table+'」后，在表格左侧',
    freeExport:app.buttons.find(b=>b.click.includes('setExportMenuOpen('))?.text[1],
    dashboard:app.button("setActiveView('dashboard')"), library:app.button('openComparison'), reader:app.button('openReader'),
    newChat:app.button('handleCreateNewThread(null)'), libraryLink:'../?'+new URLSearchParams([[param,value]]),
    openCanvas:app.button('setCanvasMode((curr)=>',1), closeCanvas:app.button("setCanvasMode('closed')"),
    boundary:app.button("aria-controls='canvas-boundary'"), all:literal(prop(all,'label')),
    ...canvas, tabs:Object.values(canvas).join('、'), layouts:Object.values(layouts).join('、'),
    defaultView:layouts[initial], table:layouts.table, collections:list.button('onSelectCollection(null)'),
    topic:list.button('onEnterTopicWorkbench(activeCollection.linkedTopicId)'),
    ...menus, available:Object.values(columns).join('、'), visible:defaults.join('、'), argument:columns.argument,
    theory:columns.theory, limit:columns.limit, csv:table.button('download'),
    compare:table.button("toggleDiff('picked',"), example:table.button("toggleDiff('example',"),
    libraryExample:table.button("toggleDiff('featured',"), toTable:table.button('onOpenComparison'),
    add:table.button('setCreateOpen(true)'), submit:table.button("type='submit'",1),
    locate:table.button('onLocateInGraph('), notes:table.button('onOpenTrace(card.id)').replace(/\s*\($/,''),
    adopt:diff.button('onViewDraft?.(',1), jump:diff.button('onViewDraft?.(',0), closeDiff:diff.button('onClose'),
    evidence:literal(full?.alternate), newConcept:graph.button('setCreateConceptOpen(true)'), edge:graph.button('onUpdateEdge('),
    addRow:matrix.button('setShowAddForm(true)'), sideBySide:matrix.button('setSelectedId(row.id)'), source:matrix.button('onOpenTrace(row.leftTargetId)'),
    pdf:reader.button("setLeftModeTab('pdf')",1), companion:reader.button('setShowCompanion(open',1),
    importPdf:reader.button('fileInputRef.current?.click()').replace(/^\+\s*/,''), exportNotes:reader.button('handleExportReaderNotes'),
    extractConcept:reader.button('handleSelectionExtractConcept'), saveNote:reader.button('handleSaveAiMessageToNotes(',1),
    settings:labels(draft.nodes.find(n=>n.openingElement?.name?.name==='summary'))[0],
    save:draft.button('handleSaveParagraph'), back:draft.button('onReturnToComparison'),
    journal:draft.button("setWritingMode('journal')"), structured:draft.button("setWritingMode('structured')"),
    apa:draft.button("setCitationStyle('apa')"), trace:draft.button("setCitationStyle('trace')"),
    word:draft.button("handleDownloadFile('docx')"), markdown:draft.button("handleDownloadFile('md')"),
    export:app.buttons.filter(b=>b.click.includes('setExportMenuOpen(')).at(-1)?.text[1], exportChat:app.buttons.filter(b=>b.click==='handleExportThread').at(-1)?.text[0],
    exportDocx:app.button("handleExportSynthesis('docx')"), exportMd:app.button("handleExportSynthesis('md')")
  };
  for (const [key,val] of Object.entries(out))
    if(typeof val!=='string' || !val || /[\n\r<>[\]{}|]/.test(val)) throw Error('Invalid guide field '+key);
  return out;
}

export function compile(fields, root='guide') {
  const nav=JSON.parse(read(join(root,'nav.json')));
  const ids=nav.flatMap(([,items])=>items.map(([id])=>id));
  if (new Set(ids).size!==ids.length || ids.some(id=>!/^[a-z-]+$/.test(id)) ||
      ids.length!==readdirSync(join(root,'pages')).filter(p=>p.endsWith('.md')).length)
    throw Error('Check guide/nav.json and page names');
  const templates={}, pages={}, used=new Set();
  for (const id of ids) {
    const md=templates[id]=read(join(root,'pages',id+'.md'));
    const result=pages[id]=md.replace(/{{(\w+)}}/g,(_,key)=>{
      if (!Object.hasOwn(fields,key) || !fields[key]) throw Error(id+': unresolved '+key);
      used.add(key);
      return fields[key];
    });
    if (!result.startsWith('# ') || result.includes('{{')) throw Error(id+': malformed guide');
    for(const [,link] of result.matchAll(/\]\(#([^)]+)\)/g)) {
      if(!ids.includes(link.split('/')[0])) throw Error(id+': broken link '+link);
    }
  }
  const unused=Object.keys(fields).filter(k=>!used.has(k));
  if (unused.length) throw Error('Unreferenced UI values: '+unused.join(', '));
  return {templates, pages, nav};
}

export function buildGuide(dir='dist') {
  const fields=extract();
  const {templates,pages,nav}=compile(fields);
  const index=join(dir,'index.html'), html=read(index);
  const revision=createHash('sha256').update(JSON.stringify([html,fields,templates,nav,read('guide/app.js'),read('guide/index.html'),read('guide/style.css')])).digest('hex').slice(0,16);
  const manifest=JSON.stringify({schema:1,revision,fields}).replaceAll('<','\\u003c');
  const target=join(dir,'docs');
  cpSync('guide',target,{recursive:true});
  for (const [id,page] of Object.entries(pages)) writeFileSync(join(target,'pages',id+'.md'),page);
  writeFileSync(join(target,'sync.json'),JSON.stringify({schema:1,revision,templates,nav}));
  writeFileSync(join(target,'index.html'),read('guide/index.html').replace('app.js?v=2','app.js?v='+revision));
  writeFileSync(join(dir,'.nojekyll'),'');
  if(!html.includes('</head>') || html.includes('id="sociex-guide"')) throw Error('Check product HTML');
  writeFileSync(index,html.replace('</head>',()=>'<script type="application/json" id="sociex-guide">'+manifest+'</script>\n  </head>'));
  console.info('Sociex guide '+revision+' • '+Object.keys(fields).length+' UI values • '+Object.keys(pages).length+' pages');
}
