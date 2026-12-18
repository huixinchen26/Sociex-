import { EXPLANATION_PATHS, type LiteratureCard } from './scholarData';
import { primaryPassage } from './passageEvidence';

export const columns = {
  claim: '核心观点',
  argument: '论证过程',
  method: '研究方法',
  field: '研究场域',
  theory: '理论视角',
  path: '解释路径',
  limit: '解释局限',
  concept: '核心概念',
  year: '年份',
};
export type Column = keyof typeof columns;
export interface TableView {
  columns: Column[];
  group: Column | '';
  filter: string;
  sort: '默认顺序' | '年份从早到晚' | '年份从新到早';
  only: string[];
}
export const initialView: TableView = {
  columns: ['claim', 'argument', 'method'],
  group: '',
  filter: '',
  sort: '默认顺序',
  only: [],
};

// Explanatory summaries for the bundled examples only. Never infer a quote for an import.
const reasoning: Record<string, string> = {
  'card-rosenblat-2016':
    '司机只有很短时间决定是否接单，远距离接驾却可能只接到短途单。作者借这种收入风险说明，平台能通过信息差影响决策。',
  'card-chen-2020':
    '从站点与系统的分工入手，对照晨会、人工调单与系统派单、路线规划和绩效奖惩，说明日常管理如何转移到平台。',
  'card-sun-2019':
    '从骑手如何交换消息、试探平台规则和调整报备时间入手，解释非正式协作如何帮助骑手争取时间自主权。',
  'card-zhang-2025':
    '对照静态博弈与涉及疲劳、人情和互助的情境，分析模型在哪些条件下偏离田野观察，界定仿真的适用范围。',
};
export function values(c: LiteratureCard): Record<Column, string> {
  return {
    claim: c.oneLineAnswer,
    argument: c.argumentSummary || reasoning[c.id] || '待补充论证过程',
    method: c.basis.method,
    field: c.basis.field,
    theory: c.basis.theory,
    path: EXPLANATION_PATHS.find((p) => p.id === c.explanationPath)?.title || '未分组',
    limit: c.crossContextWarning?.replace(/^⚠️\s*/, '') || '未标注',
    concept: c.basis.coreConcept,
    year: c.year.match(/\d{4}/)?.[0] || c.year,
  };
}
export function tableGroups(cards: LiteratureCard[], view: TableView, query: string) {
  const needle = query.trim().toLowerCase();
  const visible = cards.filter(
    (c) =>
      (!view.only.length || view.only.includes(c.id)) &&
      (!view.filter || [c.basis.method, c.basis.field].includes(view.filter)) &&
      (!needle ||
        [c.title, c.authorsYearShort, c.authors, c.journal, ...Object.values(values(c))]
          .join(' ')
          .toLowerCase()
          .includes(needle))
  );
  if (view.sort !== '默认顺序')
    visible.sort(
      (a, b) => values(a).year.localeCompare(values(b).year) * (view.sort === '年份从早到晚' ? 1 : -1)
    );
  const groups = new Map<string, LiteratureCard[]>();
  for (const card of visible) {
    const label = view.group ? values(card)[view.group] : '';
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push(card);
  }
  return [...groups];
}
export function tableCSV(cards: LiteratureCard[], view: TableView) {
  const keys =
    view.group && !view.columns.includes(view.group) ? [view.group, ...view.columns] : view.columns;
  function line(fields: string[]) {
    return fields
      .map((value) => '"' + (/^[\s]*[=+@-]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"')
      .join(',');
  }
  return (
    '\ufeff' +
    [
      line(['作者与年份', '篇名', ...keys.map((key) => columns[key]), '出处', '核对状态', '来源链接']),
      ...cards.map((c) => {
        const p = primaryPassage(c.id);
        return line([
          c.authorsYearShort,
          c.title,
          ...keys.map((key) => values(c)[key]),
          c.journal,
          p && p.claim === c.oneLineAnswer ? '核心观点有预设原文定位' : '待核对',
          p?.url ?? '',
        ]);
      }),
    ].join('\r\n')
  );
}
