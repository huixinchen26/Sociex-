export interface PassageEvidence {
  id: string;
  paperId: string;
  author: string;
  title: string;
  version: string;
  access: 'passage' | 'abstract';
  locator: string;
  section: string;
  quote: string;
  context: string;
  claim: string;
  url: string;
}

export const uberPassage: PassageEvidence = {
  id: 'rosenblat-stark-2016-ijoc-p3762-blind-acceptance',
  paperId: 'card-rosenblat-2016',
  author: 'Rosenblat & Stark (2016)',
  title: 'Algorithmic Labor and Information Asymmetries: A Case Study of Uber’s Drivers',
  version: 'International Journal of Communication · 2016 · 期刊 PDF',
  access: 'passage',
  locator: 'p. 3762',
  section: 'Blind Passenger Acceptance and Minimum Fares · 首段',
  quote: 'drivers are not shown destination or fare information before they accept a ride',
  context: '作者先交代司机通常只有约十五秒决定是否接单，随后引用一位司机的经历，解释行驶较远却接到短途订单的收入风险。',
  claim: '在该研究记录的 Uber 接单流程中，司机接受订单前看不到目的地和车费，因此要在收益未知时作决定。',
  url: 'https://ijoc.org/index.php/ijoc/article/download/4892/1739#page=5'
};

export const riderPassage: PassageEvidence = {
  id: 'chen-2020-ruc-web-team-riders-station',
  paperId: 'card-chen-2020',
  author: '陈龙 (2020)',
  title: '“数字控制”下的劳动秩序——外卖骑手的劳动控制研究',
  version: '《社会学研究》2020 年第 6 期 · 人大社会学视野网转载正文',
  access: 'passage',
  locator: '团队骑手段',
  section: '第二节之前 · 以“通常情况下，团队骑手”起首的段落',
  quote: '管理逐步局限在晨会考勤和高峰期人工调单上',
  context: '作者在这里讨论团队骑手与所在站点的关系。紧接着，他将派单、定价、路线规划及绩效奖惩列为平台系统承担的任务。',
  claim: '在陈龙观察的团队骑手中，站点仍负责晨会考勤和高峰期调单，大部分日常管理交给了平台系统。',
  url: 'https://sociologyol.ruc.edu.cn/shxyj/fzshx/wlshx/883c6fafe2e74b0b9868fd3b6f1dbfae.htm#:~:text=' + encodeURIComponent('管理逐步局限在晨会考勤和高峰期人工调单上')
};

export const comparisonInterpretation = '两篇材料呈现了平台管理的不同环节：前者说明接单前的信息怎样影响决策，后者说明系统与站点怎样分工。仅据这两段，尚不能断定两地劳动者的顺从程度，或站长人情是算法生效的必要条件。';

export function primaryPassage(paperId: string) {
  return [uberPassage, riderPassage].find(passage => passage.paperId === paperId);
}
