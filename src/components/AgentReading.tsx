import { namedCards } from '../data/localAnswers';
import { useRef, useState, type ReactNode } from 'react';
import { Bookmark, BookOpen, Check, Copy, FileText, GitFork,
  Layers, ListFilter, Maximize2, MessageSquare, NotebookPen, Pencil, Quote,
  Scale, Sunrise, Table2, X, Route, Building2, Smartphone, Info } from 'lucide-react';
import { primaryPassage, riderPassage, uberPassage, comparisonInterpretation } from '../data/passageEvidence';
import { values } from '../data/comparisonTable';
import type { LiteratureCard } from '../data/scholarData';
import './agentReading.css';

type Point = {
  label: string; hint: string; heading: string; explanation: string;
  limit: string; evidence: string; locator: string; href?: string;
};
export type ChatFigure = {
  title: string; byline: string; caption: string; points: Point[];
  paperIds: string[]; node: number; detail?: 'limit' | 'evidence'; example?: boolean;
};
type Fill = (text: string) => void;
const fallback = '当前只有文献卡片，请回到原文核对样本、分析过程与结论的适用范围。';
const chenLimit = '材料说明了两种管理方式如何分工。仅凭这一段，不能认定每个站点都保留同样的权力，也不能确定骑手是否认可这套规则。';
const uberLimit = '这段证据涉及司机接单时可见的信息。它不能直接说明外卖站点怎样运作，也不能代表所有时期的派单政策。';

function passagePoint(card: LiteratureCard, label: string, hint: string, heading: string, explanation: string): Point {
  const passage = primaryPassage(card.id);
  const data = values(card);
  return {
    label, hint, heading, explanation,
    evidence: passage ? '“' + passage.quote + '”　' + passage.context : data.argument + '。本条来自现有卡片，未核对原文。',
    limit: passage === riderPassage ? chenLimit : passage === uberPassage ? uberLimit :
      data.limit === '未标注' ? fallback : data.limit,
    href: passage?.url, locator: passage?.locator ?? '卡片导读'
  };
}

export function paperFigure(c: LiteratureCard): ChatFigure {
  const data = values(c);
  const point = (label:string,hint:string,heading:string,body:string) => passagePoint(c,label,hint,heading,body);
  const base = {title:c.title, byline:c.authorsYearShort + ' · ' + c.journal, paperIds:[c.id]};
  if(c.id === riderPassage.paperId) return {...base, node:4,
    caption:'依据团队骑手段整理，两条线表示管理分工。',
    points:[
      point('平台系统','日常调度','平台接手了哪些工作？','平台系统承担派单、定价和路线规划，也管理绩效与奖惩。骑手在接单和送餐过程中不断与系统打交道。'),
      point('数字控制','派单与绩效管理','为什么系统能影响劳动过程？','从派单到路线安排，再到绩效奖惩，系统参与了任务分配和评价。看这些环节比只看骑手能否自由上线更能说明管理怎样发生。'),
      point('线下站点','现场管理','站点还在做什么？','在文中讨论的团队骑手中，站点仍要组织晨会考勤，并在高峰时人工调单。'),
      point('人工协调','晨会与高峰调单','人工调单意味着什么？','日常派单交给系统后，站点在高峰期仍能介入。判断一个环节由谁管理，需要区分常态和高峰时段。'),
      point('劳动秩序','系统与站点分工','平台接手管理后，站点消失了吗？',data.claim)
    ]};
  if(c.id === uberPassage.paperId) return {...base, node:2, caption:'依据期刊第 3762 页整理。',
    points:[
      point('接单前','目的地、车费不可见','司机缺少哪些信息？',uberPassage.claim),
      point('短时决策','约十五秒内选择','短时间如何放大信息差？',uberPassage.context),
      point('收入风险','远距离接驾也可能是短单','信息差如何影响自主性？','司机能选择接单，却很难在接单前权衡这趟行程值不值得。文章用这一决策环节说明平台怎样影响选择。')
    ]};
  return {...base, node:2, caption:'基于已有文献卡片整理，原文待核对。',
    points:[
      point('研究对象',data.field,'研究关注谁？',c.coreQuestion.map(s=>s.text).join('') || data.field),
      point('研究方法',data.method,'研究如何展开？',data.argument),
      point('主要发现',data.concept,'卡片记录了什么结论？',data.claim)
    ]};
}

export function comparisonFigure(cards: LiteratureCard[]): ChatFigure | undefined {
  if(!cards.length) return;
  if(cards.length===1) return paperFigure(cards[0]);
  const uber=cards.find(c=>c.id===uberPassage.paperId);
  const chen=cards.find(c=>c.id===riderPassage.paperId);
  if(uber && chen && cards.length===2) return {
    title:'平台如何影响劳动者的选择？', byline:'Rosenblat & Stark, 2016 · 陈龙, 2020',
    paperIds:[uber.id,chen.id], node:4, caption:'两段材料分别涉及接单决策和管理分工。',
    points:[
      passagePoint(uber,'网约车司机','接单前','司机能看到什么？',uberPassage.claim),
      passagePoint(uber,'信息差','收益尚不明确','接单为何有风险？',uberPassage.context),
      passagePoint(chen,'团队骑手','配送中','站点和系统怎样分工？',riderPassage.claim),
      passagePoint(chen,'组织分工','系统派单与人工协调','站点还保留哪些职责？',riderPassage.context),
      {label:'自主性',hint:'选择受什么限制？',heading:'两篇论文在回答同一个问题吗？',explanation:comparisonInterpretation,
       evidence:'分别点选“信息差”和“组织分工”，可回查两篇论文的具体段落。',limit:'两个场景涉及不同职业与管理环节，无法据此排列两地劳动者的自主性高低。',locator:'跨篇解读'}
    ]};
  return {title:'不同研究如何论证？',byline:cards.length+' 篇文献 · 按研究材料对照',
    paperIds:cards.map(c=>c.id), node:0,caption:'点选文献，查看其论证过程和适用范围。',
    points:cards.map(c=>passagePoint(c,c.authorsYearShort,c.basis.coreConcept,c.title,values(c).claim+' '+values(c).argument))};
}

// Optional example from the approved chat prototype. Never added to library collections.
const fullPaper='https://www.tsyzm.cn/fileup/1004-2229/NEWS/20220118000927.pdf'
const detailNodes=[
 ['抵抗型','仍想成功，机会受限','为什么仍然想成功，却选择不再努力？','作者把目标认同和实现目标的机会分开。青年仍接受主流的成功标准，却感觉可行的路径被堵住，于是用停止投入表达不满。','认可这个目标，是否就一定想借退出表达抗议？要区分主动抗议和无力继续，还要看当事人怎样描述自己的选择。','第 71 页 · 发生逻辑','71','目标认同'],
 ['自我调适','逐渐降低原先的期待','降低期待如何缓解挫败？','沿着上一条路径看，原先的成功标准仍在，行动却已经停下。作者认为，部分人会尝试把目标看淡，使期待与处境重新接近。','在不同时间点追踪同一人的说法，才能分辨目标真的改变了，还是当下在安慰自己。','第 70 页 · 自我调适','70','降低期待'],
 ['仪式型','转向享受当下','另一条路从哪里开始？','这条路径的起点是成功标准发生变化。作者讨论的青年把生活享受放在更重要的位置，减少对主流成就的追逐。维持这种生活需要一定资源。','只看到一个人减少工作，无法分辨他是改变了生活目标，还是暂时找不到合适机会。','第 71 页 · 发生逻辑','71','改变目标'],
 ['实践反思','生活开销促使人重新工作','重新工作就意味着重新认同原来的目标吗？','作者描述了这样一种处境。原先希望离开竞争、享受生活的人，发现资源难以支撑开销，于是又回到工作中，却未必重新把职业成功放在首位。','重返岗位可以出于经济需要。若要判断价值观有没有改变，还要追问他重新工作是为了什么。','第 70–71 页 · 实践反思','70','重返工作'],
 ['摇摆型','在接受和放下目标之间徘徊','为什么两条路都可能通向“摇摆”？','原本想成功的人尝试放低期待，原本想退出竞争的人又开始工作。作者用“摇摆”概括两种处境下对成功目标的不确定态度。','这是作者提出的两种可能路径。仅凭一次“我躺平了”的表述，无法判断一个人经历过哪条路径，更无法推断它们各占多少。','第 71–72 页 · 结论与表 3','71','两种过渡']
]
const references = ['在结论中找到抵抗型的段落，分别标出青年认可的目标和他们遇到的机会限制。','在第 70 页第二小节核对作者如何从行动和观念的冲突推到降低期待。','在第 71 页仪式型一段找到作者提出的物质前提，辨别目标变化与资源限制。','对照第 70 页末的辞职例子与下一页开头，留意作者怎样从生活成本推到重新就业。','先读第 71 页结论对两条过渡路径的解释，再核对第 72 页表 3 的微观机制列。表格归纳了类型，没有给出转变概率。'];
export function readingExample(): ChatFigure {
  return {title:'分型与逻辑：“躺平”何以发生',byline:'王钰文、王茂福 · 2021 · 《探索与争鸣》 · 精读示例',
    caption:'据第 70–72 页重绘，连线表示可能的转变。',paperIds:[],node:4,example:true,
    points:detailNodes.map(([label,hint,heading,explanation,limit,locator,page],i)=>({
      label,hint,heading,explanation,limit,locator,evidence:references[i],href:fullPaper+'#page='+(Number(page)-62)
    }))};
}
export function interpretPrompt(q:string, cards:LiteratureCard[], previous?:ChatFigure):ChatFigure|undefined {
  if(previous && !previous.paperIds.every(id=>cards.some(c=>c.id===id))) previous=undefined;
  const explicit = namedCards(q,cards);
  const example=/王钰文|王茂福|躺平何以发生|分型与逻辑/.test(q);
  const detail=/局限|推论边界|不能推断|证据边界/.test(q)?'limit':/原文|回查|核对|依据|证据/.test(q)?'evidence':undefined;
  const comparing=/比较|对比|对照|跨篇|分歧/.test(q);
  const reading=/精读|导读|读一下|读这篇|帮我读|画出|梳理|论证图|论证路径|图解/.test(q);
  let fig:ChatFigure|undefined;
  if(example) fig=readingExample();
  else if(explicit.length>1 && (comparing||reading||detail||/论断|分别/.test(q)))fig=comparisonFigure(explicit);
  else if(comparing && !explicit.length && /当前文献|所有文献|全部文献|各篇|这几篇/.test(q)) fig=comparisonFigure(cards);
  else if(explicit.length===1 && (reading||detail||/论证|如何解释/.test(q))) fig=paperFigure(explicit[0]);
  else if(!explicit.length && previous && (detail && /这一步|这个|上述|上面|该文|这篇|推论边界/.test(q)||/这一步|这个节点|这个观点|^为什么[？?]?$|^怎么理解[？?]?$/.test(q)||
    previous.points.some(p=>q.includes(p.label))||(reading&&(previous.example||previous.paperIds.length===1)))) fig=previous;
  else if(reading && cards.length===1 && /这篇|当前文献/.test(q)) fig=paperFigure(cards[0]);
  if(!fig)return;
  const point=fig.points.findIndex(p=>q.includes(p.label));
  return {...fig,node:point>=0?point:fig.node,detail};
}

function Modal({children,close,label}:{children:ReactNode;close:()=>void;label:string}){
  const dialog=useRef<HTMLDialogElement>(null);
  return <dialog className="sx-chat-modal" aria-label={label} ref={el=>{dialog.current=el;if(el&&!el.open)el.showModal()}}
    onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}><div>{children}</div></dialog>
}
type PaperListProps={cards:LiteratureCard[];fill:Fill;close:()=>void};
function PaperList({cards,fill,close}:PaperListProps){
  return <Modal close={close} label="选择精读文献"><div className="sx-picker">
    <div className="sx-row"><strong>选择精读文献</strong><button type="button" aria-label="关闭" onClick={close}><X/></button></div>
    {cards.map(c=><button type="button" key={c.id} onClick={()=>{fill('精读 @'+c.authorsYearShort+'，先画论证图，再解释作者的观点。');close()}}>
      <FileText/><span>{c.title}<small>{c.authorsYearShort} · {primaryPassage(c.id)?'原文片段':'卡片导读'}</small></span></button>)}
    <button type="button" onClick={()=>{fill('精读王钰文、王茂福的《分型与逻辑：“躺平”何以发生》，作者怎样解释“摇摆型”躺平？');close()}}>
      <BookOpen/><span>分型与逻辑：“躺平”何以发生<small>王钰文、王茂福 · 2021 · 独立精读示例</small></span></button>
  </div></Modal>
}

type ReadingShelf = {notes:Record<string,string>; saved:Record<string,ChatFigure>};
export function useReadingShelf(scope:string) {
  const storageKey='sociex:chat:reading:'+scope;
  const [cache,setCache]=useState<Record<string,ReadingShelf>>({});
  const read=():ReadingShelf=>{
    try {
      const existing=JSON.parse(localStorage.getItem(storageKey)||'null');
      if(existing?.saved && existing?.notes) return existing;
    }catch{}
    return {notes:{},saved:{}};
  };
  const shelf=cache[storageKey]??read();
  return {...shelf,write:(update:Partial<ReadingShelf>)=>{
    const next={...shelf,...update};
    setCache(prev=>({...prev,[storageKey]:next}));
    try{localStorage.setItem(storageKey,JSON.stringify(next));return true}catch{return false}
  }};
}
type Shelf=ReturnType<typeof useReadingShelf>;

export function ChatPrompts({cards,fill,current,starters,shelf,reopen}:{shelf:Shelf;reopen:(f:ChatFigure)=>void;cards:LiteratureCard[];fill:Fill;current?:ChatFigure;starters:{title:string;userPrompt:string}[]}){
  const [menu,setMenu]=useState<'paper'|'more'|'saved'>();
  const saved=Object.values(shelf.saved).filter(f=>f.paperIds.every(id=>cards.some(c=>c.id===id)));
  const point=current?.points[current.node];
  return <div className="sx-prompts">
    <button type="button" onClick={()=>setMenu('paper')}><BookOpen/>单篇精读</button>
    {saved.length>0&&<button type="button" onClick={()=>setMenu('saved')}><Bookmark/>已保存</button>}
    {menu==='saved'&&<Modal label="已保存的视图" close={()=>setMenu(undefined)}><div className="sx-picker">
      <div className="sx-row"><strong>已保存的视图</strong><button type="button" aria-label="关闭" onClick={()=>setMenu(undefined)}><X/></button></div>
      {saved.map((f,i)=><button type="button" key={i} onClick={()=>{reopen(f);setMenu(undefined)}}><Bookmark/><span>{f.title}<small>{f.points[f.node].label} · {f.byline}</small></span></button>)}
    </div></Modal>}
    {point&&<><button type="button" onClick={()=>fill('请核对“'+point.label+'”这一步的原文依据。')}><Quote/>这一步的依据</button>
      <button type="button" onClick={()=>fill('关于“'+point.label+'”，推论边界在哪里？')}><Scale/>有什么局限？</button></>}
    {cards.length>1&&<button type="button" onClick={()=>fill('比较当前文献的核心观点和论证过程，标出各篇的解释局限。')}><Table2/>比较各篇论证</button>}
    {starters.length>0&&<button type="button" onClick={()=>setMenu('more')}><ListFilter/>更多提示</button>}
    {menu==='paper'&&<PaperList cards={cards} fill={fill} close={()=>setMenu(undefined)}/>}
    {menu==='more'&&<Modal label="更多提示" close={()=>setMenu(undefined)}><div className="sx-picker">
      <div className="sx-row"><strong>更多提示</strong><button type="button" aria-label="关闭" onClick={()=>setMenu(undefined)}><X/></button></div>
      {starters.map(s=><button type="button" key={s.title} onClick={()=>{fill(s.userPrompt);setMenu(undefined)}}><MessageSquare/><span>{s.title}<small>{s.userPrompt}</small></span></button>)}
    </div></Modal>}
  </div>
}

export function ChatQuestion({question,fill}:{question:string;fill:Fill}){
  const [copied,setCopied]=useState(false);
  return <div className="sx-question"><p>{question}</p><div>
    <button type="button" aria-label="复制问题" title="复制问题" onClick={async()=>{
      try{await navigator.clipboard.writeText(question);setCopied(true);setTimeout(()=>setCopied(false),1800)}catch{fill(question)}
    }}>{copied?<Check/>:<Copy/>}</button>
    <button type="button" aria-label="编辑问题" title="编辑后重新发送" onClick={()=>fill(question)}><Pencil/></button>
  </div></div>
}
const symbols=[Route,GitFork,Building2,Smartphone,Scale];
function Diagram({fig,choose}:{fig:ChatFigure;choose:(k:number)=>void}){
  const fork=fig.points.length===5 && fig.paperIds.length<=2;
  return <div className={'sx-grid '+(fork?'sx-fork':fig.paperIds.length>1?'sx-list':'sx-line')}>
    {fork&&<svg className="sx-wire" viewBox="0 0 1000 230" preserveAspectRatio="none" aria-hidden="true">
      <path stroke="#978ee6" d="M248 53H339 M614 53H645C704 53 661 115 720 115H730 M329 48L337 53 329 58"/>
      <path stroke="#67b7ac" d="M248 177H339 M614 177H645C704 177 661 115 720 115H730 M329 172L337 177 329 182"/>
      <path stroke="#757eb7" d="M716 110L724 115 716 120"/>
    </svg>}
    {fig.points.map((p,i)=>{
      const Icon=fig.example&&i===2?Sunrise:!fork?Layers:symbols[i];
      return <button key={i} type="button" className={'sx-node sx-n'+i} aria-pressed={i===fig.node} onClick={()=>choose(i)}>
        {(!fork||i%2===0)&&<Icon/>}<span><strong>{p.label}</strong><small>{p.hint}</small></span>
      </button>
    })}
  </div>
}

export function AgentReading({figure,change,cards,fill,shelf}:{figure:ChatFigure;change:(f:ChatFigure)=>void;cards:LiteratureCard[];fill:Fill;shelf:Shelf}){
  const [wide,setWide]=useState(false);
  const [pick,setPick]=useState(false);
  const [editing,setEditing]=useState(false);
  const [notice,setNotice]=useState('');
  const {notes,saved,write}=shelf;
  const explanation=useRef<HTMLDivElement>(null);
  const reveal=()=>requestAnimationFrame(()=>explanation.current?.scrollIntoView({block:'nearest'}));
  const p=figure.points[figure.node];
  const key=JSON.stringify([figure.title,figure.paperIds,figure.node]);
  const pinLabel=saved[key]?'取消保存':'保存视图';
  const body=<article className="sx-reading">
    <section className="sx-paper">
      <div className="sx-row sx-bar">
        <div><h3>{figure.title}</h3><small>{figure.byline}</small></div>
        <button type="button" aria-label={pinLabel} title={pinLabel} aria-pressed={!!saved[key]} onClick={()=>{
          const next={...saved};
          if(next[key]) delete next[key];else next[key]=figure;
          const persisted=write({saved:next});
          setNotice(!persisted?'仅本次会话有效':next[key]?'视图已保存至本机':'已取消保存');
        }}>{saved[key]?<Check/>:<Bookmark/>}</button>
        <button type="button" aria-label={wide?'关闭大图':'放大视图'} title={wide?'关闭大图':'放大视图'} onClick={()=>setWide(!wide)}>{wide?<X/>:<Maximize2/>}</button>
      </div>
      <Diagram fig={figure} choose={node=>{setEditing(false);setNotice('');change({...figure,node,detail:undefined});reveal()}}/>
      <div className="sx-row sx-legend"><Info/><span>{figure.caption}</span><button type="button" onClick={()=>{setWide(false);setPick(true)}}><BookOpen/>换一篇</button></div>
    </section>
    <div ref={explanation} className="sx-explain" aria-live="polite">
      <div className="sx-claim"><h4>{p.heading}</h4>
        {p.href?<a target="_blank" rel="noopener noreferrer" href={p.href}><BookOpen/>{p.locator}</a>:<small>{p.locator}</small>}
      </div>
      <p>{p.explanation}</p>
      {figure.detail&&<div className="sx-note"><strong>{figure.detail==='limit'?'推论边界':'文献依据'}</strong><p>{figure.detail==='limit'?p.limit:p.evidence}</p></div>}
      <div className="sx-tools">
        <button type="button" aria-pressed={figure.detail==='limit'} onClick={()=>{reveal();change({...figure,detail:figure.detail==='limit'?undefined:'limit'})}}><Scale/>推论边界</button>
        <button type="button" aria-pressed={figure.detail==='evidence'} onClick={()=>{reveal();change({...figure,detail:figure.detail==='evidence'?undefined:'evidence'})}}><Quote/>查看依据</button>
        <button type="button" onClick={()=>{setNotice('');setEditing(!editing);reveal()}}><NotebookPen/>{notes[key]?'我的批注':'写批注'}</button>
      </div>
      {editing&&<form className="sx-annotation" onSubmit={e=>{
        e.preventDefault();const next={...notes,[key]:String(new FormData(e.currentTarget).get('note')||'').trim()};
        setNotice(write({notes:next})?'已保存至本机':'仅保留在当前页面')
      }}>
        <textarea key={key} rows={3} name="note" aria-label="节点批注" defaultValue={notes[key]} placeholder={'记录你对“'+p.label+'”的判断…'}/>
        <button type="submit">保存批注</button>
      </form>}
      {notice&&<small role="status">{notice}</small>}
    </div>
  </article>;
  return <>{wide?<Modal label="论证图" close={()=>setWide(false)}>{body}</Modal>:body}
    {pick&&<PaperList cards={cards} fill={fill} close={()=>setPick(false)}/>}</>
}
