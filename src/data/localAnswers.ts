import type { LiteratureCard } from './scholarData';
import { primaryPassage } from './passageEvidence';

export function namedCards(query: string, cards: LiteratureCard[]) {
  const q = query.toLowerCase();
  return cards.filter(c => {
    const names = [c.title, c.authors, c.authorsYearShort.split(',')[0]];
    if (c.id === 'ref-burawoy-1979') names.push('布若威','布洛维','布洛威','制造同意','manufacturing consent');
    if (c.id === 'card-rosenblat-2016') names.push('Rosenblat','Stark','Uber');
    if (c.id === 'card-zhang-2025') names.push('张某');
    return names.some(name => name.trim().length >= 2 && !name.includes('待补充') && q.includes(name.toLowerCase()));
  });
}

// Only answer supported questions from records in the active scope.
export function localAnswer(q: string, cards: LiteratureCard[], previous: string[] = []) {
  if (/多少篇|有几篇|篇数|文献数量/.test(q)) return '当前范围共 ' + cards.length + ' 篇文献。';
  if (/列出.*(全部|所有|文献清单)|有哪些文献/.test(q))
    return cards.map(c=>c.authorsYearShort+' · '+c.title).join('\n') || '当前范围暂无文献。';
  const named = namedCards(q, cards);
  const selected = named.length ? named :
    /这篇|这本|该文|它的|上一[篇本]/.test(q) && previous.length === 1
      ? cards.filter(c=>previous.includes(c.id)) : [];
  const year = /年份|出版于|哪年|哪一年|何时出版|什么时候出版|出版时间|发表时间|出版年|发表年|year of publication/i;
  const requests: [RegExp, (c:LiteratureCard)=>string][] = [
    [year, c=>c.year.match(/\d{4}/)?.[0] || '年份待核对'],
    [/作者是谁|谁写|哪位作者/, c=>c.authors],
    [/篇名|书名|题名|标题/, c=>c.title],
    [/出版[社方]|哪[份个本]期刊|发表在|期刊名/, c=>c.journal],
    [/研究方法|用了什么方法|如何研究|怎么研究|研究设计/, c=>'卡片记录的研究方法为'+c.basis.method+'。'],
    [/研究对象|研究场域|研究了谁/, c=>c.basis.field],
    [/哪一页|哪页|页码|原文链接|原文在哪/, c=>{
      const p=primaryPassage(c.id);
      return p ? [p.version,p.locator,p.url].join(' · ') : '当前没有可核对的原文定位。';
    }],
    [/主要观点|核心观点|核心结论|研究发现|主要结论|讲了什么/, c=>
      (primaryPassage(c.id)?.claim === c.oneLineAnswer ? '节选概述' : '卡片观点（待核对）')+' · '+c.oneLineAnswer]
  ];
  const fields = requests.filter(([re])=>re.test(q));
  if (!fields.length || /精读|画图|对比|比较|论证图|论证过程/.test(q)) return;
  if (!selected.length) return '请用 @ 选择当前范围内的文献，再查询书目信息。';
  return selected.map(c=>(selected.length>1 ? c.authors+' · ' : '')+
    fields.map(([,get])=>get(c)).join(' · ')).join('\n');
}
