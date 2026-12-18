'use strict';
const $ = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const repo = 'https://github.com/huixinchen26/Sociex-';
const icons = {
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  bolt:'M14 2 4 14h7l-1 8 10-13h-7z',
  layout:'M3 4h18v16H3zM3 9h18M9 9v11',
  library:'M4 4v16M9 4v16M14 5l5 15',
  file:'M5 2h9l5 5v15H5zM13 2v6h6M9 12h6M9 16h5',
  chat:'M21 5v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM8 9h8M8 13h5',
  compare:'M3 4h18v16H3zM12 4v16M5.5 12h4m5 0h4m-2-2v4',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  graph:'M5 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6m14 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6M9 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6M8 6l8 1M6 8l2 8m3 1 6-6',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  pen:'M15 5l4 4M3 21l5-1L21 7a2 2 0 0 0-4-4L4 16z',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  link:'M10 14l4-4m-5 1-4 4a4 4 0 0 0 5 5l4-4m1-3 4-4a4 4 0 0 0-5-5l-4 4',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01',
  menu:'M3 6h18M3 12h18M3 18h18',out:'M5 19 19 5M6 5h13v13',
  moon:'M21 13A9 9 0 0 1 11 3a9.2 9.2 0 1 0 10 10z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0zM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  copy:'M8 8h12v13H8zM5 16H3V3h12v2',
  next:'M9 5l7 7-7 7',arrow:'M4 12h16m-6-6 6 6-6 6',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5'
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+(icons[name]||icons.file)+'"/></svg>';
const escapeText = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function hydrate(root) {
  root.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
}
hydrate(document);
function theme(dark) {
  document.documentElement.classList.toggle('dark',dark);
  $('#theme').innerHTML = icon(dark?'sun':'moon');
  $('#theme').ariaLabel = $('#theme').title = dark?'切换浅色模式':'切换深色模式';
}
let preference;
try { preference = localStorage.getItem('sociex-docs-theme'); } catch {}
theme(preference ? preference==='dark' : matchMedia('(prefers-color-scheme:dark)').matches);
$('#theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark');
  theme(dark);
  try { localStorage.setItem('sociex-docs-theme',dark?'dark':'light'); } catch {}
};
if(!/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd').textContent='Ctrl K';
const side=$('#side'), article=$('article'), dialog=$('#finder'), input=$('input'), results=$('#results');
function drawer(open) {
  document.body.classList.toggle('drawer',open);
  $('#shade').hidden=!open;
  $('#menu').setAttribute('aria-expanded',String(open));
  $('#menu').ariaLabel=open?'收起导航':'展开导航';
  if(open) side.querySelector('.active')?.focus();
}
$('#menu').onclick=()=>drawer($('#shade').hidden);
$('#shade').onclick=()=>drawer(false);
matchMedia('(max-width:820px)').addEventListener('change',()=>drawer(false));
// The root HTML ships with every product release, even when the publisher
// only replaces index.html and assets. Do not run the product in a hidden tab.
let livePages=null, productRevision='', templateRevision='', refreshing=false;
async function product() {
  const html=await read('../index.html');
  const raw=html.match(/<script type="application\/json" id="sociex-guide">([^<]+)<\/script>/);
  if(!raw) throw Error('Product manifest missing');
  const data=JSON.parse(raw[1]);
  if(data.schema!==1 || !/^[a-f0-9]{16}$/.test(data.revision)) throw Error('Unknown product manifest');
  return data;
}
function materialize(snapshot,release) {
  if(snapshot.schema!==1) throw Error('Unknown guide snapshot');
  const pages={};
  for(const [id,template] of Object.entries(snapshot.templates)){
    pages[id]=template.replace(/{{(\w+)}}/g,(_,key)=>{
      const value=release.fields[key];
      if(typeof value!=='string' || !value || /[\r\n<>[\]{}|]/.test(value)) throw Error('Missing value '+key);
      return value;
    });
  }
  if(snapshot.nav.flatMap(([,items])=>items).some(([id])=>!pages[id])) throw Error('Incomplete guide');
  livePages=pages;
  productRevision=release.revision;
  templateRevision=snapshot.revision;
  document.documentElement.dataset.productRevision=productRevision;
  return snapshot.nav;
}
async function refreshGuide(){
  if(document.hidden || refreshing) return;
  refreshing=true;
  try {
    const release=await product();
    if(release.revision===productRevision && templateRevision===productRevision) return;
    const snapshot=JSON.parse(await read('./sync.json'));
    if(release.revision===productRevision && snapshot.revision===templateRevision) return;
    if(JSON.stringify(snapshot.nav)!==JSON.stringify(groups) || (templateRevision && templateRevision!==snapshot.revision)){
      location.reload();
      return;
    }
    materialize(snapshot,release);
    cache.clear();
    await Promise.all(pages.map(loadPage));
    const page=pages.find(p=>p.id===current);
    if(page) {render(page,livePages[current]);track();}
    if(dialog.open) search();
    notify('使用指南已更新');
  } catch { /* Keep the last complete copy during a partial deployment. */ }
  finally { refreshing=false; }
}
let groups;
const pages=[], cache=new Map();
let current='', sequence=0, timer;
function notify(msg) {
  clearTimeout(timer);
  $('#notice').textContent=msg;
  timer=setTimeout(()=>$('#notice').textContent='',2600);
}
async function read(path) {
  const response=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(8000)});
  if(!response.ok) throw new Error(path);
  return response.text();
}
function loadPage(p) {
  if(!cache.has(p.id)) cache.set(p.id, (livePages ? Promise.resolve(livePages[p.id]) : read('pages/'+p.id+'.md')).then(md=>{
    p.text=md.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*#|\x60>]/g,'').replace(/\s+/g,' ');
    return md;
  }).catch(error=>{ cache.delete(p.id); throw error; }));
  return cache.get(p.id);
}
function loadError() {
  article.innerHTML='<h1>这篇文档暂时无法打开</h1><p><button id="retry">重新加载</button>，或<a href="'+repo+'/tree/gh-pages/docs/pages">在 GitHub 阅读</a>。</p>';
  $('#retry').onclick=()=>location.reload();
  for(const id of ['#pager','#toc','#tools','#crumb']) $(id).replaceChildren();
  current='';
}
function demo() {
  const fragment=$('#demo').content.cloneNode(true);
  hydrate(fragment);
  const tabs=fragment.querySelectorAll('button'), panels=fragment.querySelectorAll('.pair');
  tabs.forEach((tab,i)=>tab.onclick=()=>{
    tabs.forEach((t,j)=>t.setAttribute('aria-pressed',String(i===j)));
    panels.forEach((p,j)=>p.hidden=i!==j);
  });
  article.querySelector('h2')?.before(fragment);
  const links=article.querySelector('ul');
  if(!links) return;
  links.className='cards';
  links.querySelectorAll('li').forEach(li=>{
    const a=li.querySelector('a');
    if(!a) return;
    const glyph=pages.find(p=>'#'+p.id===a.hash)?.glyph;
    const label=escapeText(a.textContent);
    a.remove();
    a.className='card';
    a.innerHTML='<span class="cardtop">'+icon(glyph)+'<b>'+label+'</b><i class="next">'+icon('arrow')+'</i></span>'+escapeText(li.textContent.trim());
    li.replaceChildren(a);
  });
}
function active(el,yes) {
  el.classList.toggle('active',yes);
  if(yes) el.setAttribute('aria-current','page'); else el.removeAttribute('aria-current');
}
function track() {
  const headings=all('article h2');
  let index=0;
  headings.forEach((h,i)=>{ if(h.getBoundingClientRect().top<=112) index=i; });
  if(scrollY>0 && innerHeight+scrollY>=document.documentElement.scrollHeight-2) index=headings.length-1;
  all('#toc a').forEach((a,i)=>active(a,index===i));
}
addEventListener('scroll',track,{passive:true});
function render(p,md) {
  const i=pages.indexOf(p);
  document.title=p.title+' · Sociex 使用指南';
  all('#side a').forEach(a=>active(a,a.hash==='#'+p.id));
  all('.tabs a').forEach((a,n)=>active(a,n===(p.group==='研究实践'?1:p.group==='帮助'?2:0)));
  $('#crumb').innerHTML='<a href="#overview">文档</a>'+icon('next')+'<span>'+escapeText(p.group)+'</span>';
  const renderer=new marked.Renderer();
  renderer.html=token=>escapeText(token.text);
  article.innerHTML=marked.parse(md,{renderer});
  article.querySelectorAll('a').forEach(a=>{
    if(!['http:','https:'].includes(a.protocol)) a.removeAttribute('href');
    else if(!a.getAttribute('href').startsWith('#')) {a.target='_blank';a.rel='noopener noreferrer';}
  });
  article.querySelectorAll('table').forEach(t=>{
    const wrap=document.createElement('div');
    wrap.className='table';
    t.before(wrap); wrap.append(t);
  });
  if(p.id==='overview') demo();
  const toc=all('article h2').map((h,n)=>{
    const link='#'+p.id+'/s'+(n+1), title=escapeText(h.textContent);
    h.id=link.slice(1);
    h.innerHTML='<a class="anchor" href="'+link+'">'+title+'</a>';
    return '<a href="'+link+'">'+title+'</a>';
  });
  $('#toc').innerHTML='<div class="toc-title">'+icon('list')+'本页目录</div>'+toc.join('');
  const path='docs/pages/'+p.id+'.md';
  $('#tools').innerHTML='<button id="copy" class="tool">'+icon('copy')+'复制 Markdown</button>'+
    '<a class="tool" target="_blank" rel="noopener" href="'+repo+'/blob/gh-pages/'+path+'">'+icon('file')+'查看 Markdown</a>'+
    '<a class="tool" target="_blank" rel="noopener" href="'+repo+'/edit/main/guide/pages/'+p.id+'.md'+'">'+icon('pen')+'编辑此页</a>';
  $('#copy').onclick=async()=>{
    try {await navigator.clipboard.writeText(md);notify('已复制本页 Markdown');}
    catch {notify('复制受限，请打开「查看 Markdown」手动复制');}
  };
  const nav=(page,prev)=>page?'<a class="'+(prev?'prev':'')+'" href="#'+page.id+'">'+(prev?'← 上一篇':'下一篇 →')+'<b>'+escapeText(page.title)+'</b></a>':'';
  $('#pager').innerHTML=nav(pages[i-1],true)+nav(pages[i+1],false);
}
async function route() {
  const token=++sequence;
  drawer(false);
  const [id,anchor]=location.hash.slice(1).split('/');
  const p=pages.find(x=>x.id===id)||pages[0];
  if(current!==p.id) {
    try {
      const md=await loadPage(p);
      if(token!==sequence) return;
      render(p,md); current=p.id;
    } catch {if(token===sequence) loadError();return;}
  }
  $('#main').focus({preventScroll:true});
  const heading=document.getElementById(p.id+'/'+anchor);
  if(heading) heading.scrollIntoView(); else scrollTo(0,0);
  track();
}
document.addEventListener('click',event=>{
  const a=event.target.closest('a[href^="#"]');
  if(!a || event.metaKey || event.ctrlKey) return;
  drawer(false);
  if(!event.defaultPrevented && a.hash===location.hash){event.preventDefault();route();}
});
$('.skip').onclick=event=>{event.preventDefault();$('#main').focus();};
let selected=0;
function select(i,scroll=true) {
  const rows=all('#results a');
  if(!rows.length) return;
  selected=(i+rows.length)%rows.length;
  rows.forEach((r,j)=>r.setAttribute('aria-selected',String(j===selected)));
  input.setAttribute('aria-activedescendant',rows[selected].id);
  if(scroll) rows[selected].scrollIntoView({block:'nearest'});
}
function search() {
  const q=input.value.trim().toLowerCase();
  const hits=pages.map(p=>{
    const title=p.title.toLowerCase(), pos=(p.text||'').toLowerCase().indexOf(q);
    return {p,pos,rank:title.includes(q)?0:pos>=0?1:2};
  }).filter(hit=>hit.rank<2).sort((a,b)=>a.rank-b.rank);
  const label=!q?'浏览文档':hits.length?'找到 '+hits.length+' 篇文档':pages.some(p=>!p.text)?'部分文档尚未载入':'没有匹配的文档，试试「引文」或「矩阵」';
  results.innerHTML='<div class="resultlabel">'+label+'</div>';
  input.removeAttribute('aria-activedescendant');
  hits.forEach(({p,pos},i)=>{
    const row=document.createElement('a');
    row.id='result-'+p.id; row.href='#'+p.id; row.setAttribute('role','option');row.tabIndex=-1;
    const start=Math.max(0,pos-16);
    const snippet=q&&pos>=0?(start?'…':'')+escapeText(p.text.slice(start,pos))+'<mark>'+escapeText(p.text.slice(pos,pos+q.length))+'</mark>'+escapeText(p.text.slice(pos+q.length,pos+q.length+48)):escapeText(p.group);
    row.innerHTML='<b>'+escapeText(p.title)+'</b><small>'+snippet+'</small>';
    row.onmousemove=()=>select(i,false);
    row.onclick=()=>dialog.close();
    results.append(row);
  });
  results.scrollTop=0;
  select(0,false);
}
function openSearch() {
  if(dialog.open) return;
  drawer(false);input.value='';dialog.showModal();input.focus();search();
  if(pages.some(p=>!p.text)) Promise.allSettled(pages.map(loadPage)).then(()=>{if(dialog.open) search();});
}
$('#search').onclick=openSearch;
$('#exit').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog) dialog.close();};
input.oninput=search;
document.addEventListener('keydown',e=>{
  if(e.isComposing) return;
  if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')||(!dialog.open&&e.key==='/')){e.preventDefault();openSearch();}
  else if(dialog.open&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();select(selected+(e.key==='ArrowDown'?1:-1));}
  else if(dialog.open&&e.key==='Enter'&&e.target===input){e.preventDefault();all('#results a')[selected]?.click();}
  else if(e.key==='Escape'&&document.body.classList.contains('drawer')){drawer(false);$('#menu').focus();}
});
async function start(){
  try {
    const [snapshot,release]=await Promise.all([read('./sync.json'),product()]);
    groups=materialize(JSON.parse(snapshot),release);
  } catch {
    groups=JSON.parse(await read('./nav.json'));
    notify('暂时无法核对产品版本，正在显示已发布的指南');
  }
  for(const [group,items] of groups) {
    const title=document.createElement('h3');
    title.textContent=group; side.append(title);
    for(const [id,title,glyph] of items){
      pages.push({id,title,glyph,group});
      const a=document.createElement('a');
      a.href='#'+id;a.innerHTML=icon(glyph)+escapeText(title);side.append(a);
    }
  }
  history.scrollRestoration='manual';
  addEventListener('hashchange',route);
  await route();
  Promise.allSettled(pages.map(loadPage));
  document.addEventListener('visibilitychange',refreshGuide);
  setInterval(refreshGuide,60000);
}
start().catch(loadError);
