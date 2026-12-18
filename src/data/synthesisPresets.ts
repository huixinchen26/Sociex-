import { citedPassage, type LiteratureDiff } from './literatureDiff';
import {
  EXTRA_TRACE_REFS,
  LITERATURE_CARDS,
  LiteratureCard,
  ReviewTypology
} from './scholarData';

export type ReviewLengthTier = 'concise' | 'standard' | 'dissertation';

export type AcademicMoveType = 'stance' | 'evidence' | 'dialogue' | 'gap';

export interface SynthesisCitationBadge {
  traceTargetId: string;
  label: string;
}

export interface SynthesisParagraph {
  diff?: LiteratureDiff;
  evidenceBaseline?: string;
  id: string;
  moveType: AcademicMoveType;
  moveTitle: string;
  content: string;
  citationIds: string[];
  previousContent?: string;
  previousCitationIds?: string[];
  lastActionLabel?: string;
  humanEdited?: boolean;
}

// Passage anchors resolve to papers in the bibliography, but stay intact in the text.
export function inlineSourceIds(content: string, diff?: LiteratureDiff) {
  const matches = content.matchAll(/\[\[cite:([\w-]+)\]\]/g);
  return [...new Set(Array.from(matches, ([, id]) => citedPassage(diff, id)?.paperId ?? id))];
}

export function editableParagraphText(paragraph: SynthesisParagraph) {
  const inline = new Set(inlineSourceIds(paragraph.content, paragraph.diff));
  const trailing = paragraph.citationIds.filter(id => !inline.has(id));
  return paragraph.content + trailing.map(id => '[[cite:' + id + ']]').join('');
}

export interface SynthesisSection {
  id: string;
  heading: string;
  subQuestionRef: string;
  paragraphs: SynthesisParagraph[];
  humanEdited?: boolean;
}

export interface SynthesisManuscript {
  typology: ReviewTypology;
  lengthTier: ReviewLengthTier;
  injectEvidence: boolean;
  source: 'preset' | 'gemini';
  generatedAt: string;
  sections: SynthesisSection[];
}

export const LENGTH_TIER_OPTIONS: {
  id: ReviewLengthTier;
  label: string;
  wordCountHint: string;
  description: string;
}[] = [
  {
    id: 'concise',
    label: '精炼版',
    wordCountHint: '~800字',
    description: '适合开题汇报或课程研究简报'
  },
  {
    id: 'standard',
    label: '标准期刊版',
    wordCountHint: '~2000字',
    description: '含详细学派交锋与方法论评述'
  },
  {
    id: 'dissertation',
    label: '深度学位论文版',
    wordCountHint: '3500字+',
    description: '逐一展开田野/实证细节与边界拆解'
  }
];

export const ACADEMIC_MOVE_META: Record<
  AcademicMoveType,
  { code: string; title: string; hint: string }
> = {
  stance: {
    code: 'Move 01',
    title: '立场与理论预设',
    hint: '界定研究问题归属与所依托的社会学理论传统'
  },
  evidence: {
    code: 'Move 02',
    title: '方法与经验证据展开',
    hint: '交代田野场域、抽样特征、操作化指标与民族志观察细节'
  },
  dialogue: {
    code: 'Move 03',
    title: '跨文献对话与边界批判',
    hint: '将不同学派置于同一坐标交锋，剖析时空与制度适用边界'
  },
  gap: {
    code: 'Move 04',
    title: '阶段性小结与缺口指向',
    hint: '提炼既有文献未解盲区，自然引出下一节或核心研究缺口'
  }
};

export function resolveCitationBadge(
  traceTargetId: string,
  cards: LiteratureCard[] = LITERATURE_CARDS,
  extraRefs = EXTRA_TRACE_REFS
): SynthesisCitationBadge {
  const foundCard = cards.find((c) => c.id === traceTargetId);
  if (foundCard) {
    return {
      traceTargetId: foundCard.id,
      label: `${foundCard.authorsYearShort} | ${foundCard.summaryOnly ? '示例摘要待核' : foundCard.basis.shortLabel}`
    };
  }
  const extra = extraRefs[traceTargetId];
  if (extra) {
    return {
      traceTargetId: extra.id,
      label: `${extra.authorsYearShort} | ${extra.basis.shortLabel}`
    };
  }
  return { traceTargetId, label: '来源未关联' };
}

export interface BibliographyEntry {
  index: number;
  traceTargetId: string;
  formattedReference: string;
  citedPages: string;
}

function isValidVerifiedReference(ref: {
  title?: string;
  authors?: string;
  journal?: string;
  year?: string;
}): boolean {
  const fields = [ref.title, ref.authors, ref.journal, ref.year];
  const placeholderRegex = /待补充|占位|placeholder|TODO|TBD|未知|示例|N\/A/i;
  return fields.every(
    (val) => typeof val === 'string' && val.trim().length > 0 && !placeholderRegex.test(val)
  );
}

export function cleanBibliographyTitle(rawTitle: string): string {
  return rawTitle
    .replace(
      /\s*[（(][^（）()]*(?:《[^》]+》|实证基准|基准|别名|简称|译注|示范|笔记|导读|注记)[^（）()]*[）)]\s*/g,
      ''
    )
    .replace(/\s*（[^（）]+）\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function buildBibliographyList(
  sections: SynthesisSection[],
  cards: LiteratureCard[] = LITERATURE_CARDS,
  extraRefs = EXTRA_TRACE_REFS
): BibliographyEntry[] {
  const seen = new Set<string>();
  const orderedIds: string[] = [];

  for (const section of sections) {
    for (const paragraph of section.paragraphs) {
      const inline = inlineSourceIds(paragraph.content, paragraph.diff);
      for (const id of [...inline, ...paragraph.citationIds]) {
        if (seen.has(id)) continue;
        seen.add(id);
        orderedIds.push(id);
      }
    }
  }

  const validEntries = orderedIds
    .map((id) => {
      const card = cards.find((c) => c.id === id);
      if (card && !card.summaryOnly && isValidVerifiedReference(card)) {
        const cleanTitle = cleanBibliographyTitle(card.title);
        return {
          traceTargetId: id,
          formattedReference: `${card.authors}（${card.year}）. ${cleanTitle}. ${card.journal}, ${card.pages}.`,
          citedPages: `文献主摘录：${card.sourceExcerpt.page}`
        };
      }
      const extra = extraRefs[id];
      if (extra && isValidVerifiedReference(extra)) {
        const cleanTitle = cleanBibliographyTitle(extra.title);
        return {
          traceTargetId: id,
          formattedReference: `${extra.authors} (${extra.year}). ${cleanTitle}. ${extra.journal}, ${extra.pages}.`,
          citedPages: `原文引证页码：${extra.pages}`
        };
      }
      return null;
    })
    .filter(
      (item): item is Omit<BibliographyEntry, 'index'> => item !== null
    );

  return validEntries.map((item, idx) => ({
    index: idx + 1,
    ...item
  }));
}

export const PRESET_STANDARD_MANUSCRIPTS: Record<
  ReviewTypology,
  SynthesisManuscript
> = {
  genealogy: {
    typology: 'genealogy',
    lengthTier: 'standard',
    injectEvidence: true,
    source: 'preset',
    generatedAt: '写作示例 · 仅供结构参考，请核对原文',
    sections: [
      {
        id: 'gen-sec-1',
        heading: '一、从车间“赶工游戏”到数字刚性控制：同意制造机制的范式修正',
        subQuestionRef: '聚焦 Q2 · 核心概念演化与劳动过程修正',
        paragraphs: [
          {
            id: 'gen-1-stance',
            moveType: 'stance',
            moveTitle: '立场与理论预设',
            content: '研究劳动自主性，可以从一个具体问题开始。劳动者能够选择怎样完成任务时，又有哪些条件已经由管理者设定？“赶工游戏”提供了一个讨论这一问题的理论起点。 [[cite:ref-burawoy-1979]]',
            citationIds: ['ref-burawoy-1979']
          },
          {
            id: 'gen-1-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content: '陈龙描述的团队骑手仍需参加晨会，站点在高峰期也会人工调单，其他日常管理多由平台系统承担。 [[cite:card-chen-2020]]',
            citationIds: ['card-chen-2020']
          },
          {
            id: 'gen-1-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content: '这段材料能说明管理职能如何分配。要用“制造同意”解释骑手的行动，还需了解他们怎样理解和参与规则。',
            citationIds: []
          },
          {
            id: 'gen-1-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content: '下一步可以比较骑手主动接单和接受调单时的解释，考察他们认为什么是可选择的。',
            citationIds: []
          }
        ]
      },
      {
        id: 'gen-sec-2',
        heading: '二、从“去人际化控制”到“逆向算法实践”：概念拆分与能动性转向',
        subQuestionRef: '聚焦 Q1 & Q3 · 界面支配与日常微观反抗',
        paragraphs: [
          {
            id: 'gen-2-stance',
            moveType: 'stance',
            moveTitle: '立场与理论预设',
            content: '软件界面会影响劳动者如何作出判断。分析这种影响，先要分清平台展示了什么、劳动者还能够从哪里获得信息。',
            citationIds: []
          },
          {
            id: 'gen-2-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content: 'Rosenblat 与 Stark 记录的 Uber 司机在接单前看不到目的地和车费。司机要在收益尚不明确时作出决定。 [[cite:card-rosenblat-2016]]',
            citationIds: ['card-rosenblat-2016']
          },
          {
            id: 'gen-2-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content: '孙萍的示例卡片提出同伴互助这一线索，尚需回查原文，确认信息交换的具体形式及其作用。 [[cite:card-sun-2019]]',
            citationIds: ['card-sun-2019']
          },
          {
            id: 'gen-2-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content: '值得进一步考察的是，同伴提供的信息能否赶在决策之前到达，以及收到信息的人能否改变选择。',
            citationIds: []
          }
        ]
      }
    ]
  },

  tension: {
    typology: 'tension',
    lengthTier: 'standard',
    injectEvidence: true,
    source: 'preset',
    generatedAt: '写作示例 · 仅供结构参考，请核对原文',
    sections: [
      {
        id: 'ten-sec-1',
        heading: '一、控制机制“去人际化”抑或“组织化中介”：雇佣制度边界下的学派交锋',
        subQuestionRef: '聚焦 Q1 · 独立承包商 vs 多层转包体系',
        paragraphs: [
          {
            id: 'ten-1-stance',
            moveType: 'stance',
            moveTitle: '立场与理论预设',
            content: '平台如何组织劳动？一种解释重视劳动者看到的信息，另一种解释重视站点和系统的分工。',
            citationIds: []
          },
          {
            id: 'ten-1-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content: '司机接单前无法看见目的地和车费。 [[cite:card-rosenblat-2016]] 在团队骑手的案例中，站点保留晨会考勤和高峰期人工调单。 [[cite:card-chen-2020]]',
            citationIds: ['card-rosenblat-2016', 'card-chen-2020']
          },
          {
            id: 'ten-1-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content: '两篇研究分别呈现了接单决策与日常管理。两种机制可以同时存在，现有节选不能判定哪一种作用更大。',
            citationIds: []
          },
          {
            id: 'ten-1-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content: '若要检验两种解释，需要观察同一类订单在有无站点介入时的处理过程。',
            citationIds: []
          }
        ]
      },
      {
        id: 'ten-sec-2',
        heading: '二、原子化顺从还是缝隙抵抗：算法黑箱效应与方法校准张力',
        subQuestionRef: '聚焦 Q3 · 日常抵抗与模拟边界限定',
        paragraphs: [
          {
            id: 'ten-2-stance',
            moveType: 'stance',
            moveTitle: '立场与理论预设',
            content: '个体在接单时缺少信息，是否必然意味着劳动者彼此孤立？回答这个问题需要额外的材料。',
            citationIds: []
          },
          {
            id: 'ten-2-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content: '现有节选确认了接单界面隐藏部分信息，却没有交代司机之间如何交流。 [[cite:card-rosenblat-2016]]',
            citationIds: ['card-rosenblat-2016']
          },
          {
            id: 'ten-2-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content: '孙萍卡片中关于社群互助的说法可作为待核对的反例线索，不能据此断言骑手已经改变平台规则。 [[cite:card-sun-2019]]',
            citationIds: ['card-sun-2019']
          },
          {
            id: 'ten-2-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content: '可进一步比较信息分享、共同协商和集体行动的发生条件。',
            citationIds: []
          }
        ]
      }
    ]
  },

  method: {
    typology: 'method',
    lengthTier: 'standard',
    injectEvidence: true,
    source: 'preset',
    generatedAt: '写作示例 · 仅供结构参考，请核对原文',
    sections: [
      {
        id: 'met-sec-1',
        heading: '一、质性田野视角下的“算法控制”操作化测量分叉',
        subQuestionRef: '方法检视 · 参与式观察 vs 界面民族志 vs ANT 访谈',
        paragraphs: [
          {
            id: 'met-1-stance',
            moveType: 'stance',
            moveTitle: '立场与理论预设',
            content: '将算法控制转化为可观察的变量时，研究者需要先说明观察的是平台、站点，还是一笔订单。',
            citationIds: []
          },
          {
            id: 'met-1-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content: '在司机接单的场景中，可以记录界面是否展示目的地与车费。 [[cite:card-rosenblat-2016]] 在骑手管理的场景中，可以记录站点何时人工调单。 [[cite:card-chen-2020]]',
            citationIds: ['card-rosenblat-2016', 'card-chen-2020']
          },
          {
            id: 'met-1-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content: '前者衡量信息可见性，后者反映调度权限。直接把两者加总会掩盖管理发生在哪个环节。',
            citationIds: []
          },
          {
            id: 'met-1-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content: '如果以订单为单位，可以分别记录决策前的信息、调单主体和最后的处理结果。',
            citationIds: []
          }
        ]
      },
      {
        id: 'met-sec-2',
        heading: '二、计算社会科学模拟的效度边界与混合校准路径',
        subQuestionRef: '前沿方法反思 · 多智能体仿真与硅基偏误检视',
        paragraphs: [
          {
            id: 'met-2-stance',
            moveType: 'stance',
            moveTitle: '立场与理论预设',
            content: '模拟可以用来提出关于派单规则的假设。验证假设仍需与实际的派单过程对照。',
            citationIds: []
          },
          {
            id: 'met-2-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content: '陈龙的团队骑手段提供了一个可用于模型设定的条件，即站点在高峰期可以人工调单。 [[cite:card-chen-2020]]',
            citationIds: ['card-chen-2020']
          },
          {
            id: 'met-2-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content: '张某的条目仅作方法示例，尚无可核对的原文或实验数据。可将有无人工调单设为两个待比较的情境。 [[cite:card-zhang-2025]]',
            citationIds: ['card-zhang-2025']
          },
          {
            id: 'met-2-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content: '在获得现场记录前，模拟结果只能说明设定条件下的模型行为。',
            citationIds: []
          }
        ]
      }
    ]
  },

  gap: {
    typology: 'gap',
    lengthTier: 'standard',
    injectEvidence: true,
    source: 'preset',
    generatedAt: '写作示例 · 仅供结构参考，请核对原文',
    sections: [
      {
        id: 'gap-sec-1',
        heading: '一、西方零工支配理论跨情境外推的制度失灵',
        subQuestionRef: '研究缺口一 · 独立承包商前提在中国的失效',
        paragraphs: [
          {
            id: 'gap-1-stance',
            moveType: 'stance',
            moveTitle: '立场与理论预设',
            content: '跨地区比较容易把职业差异、合同差异和平台规则差异混在一起。',
            citationIds: []
          },
          {
            id: 'gap-1-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content: '一份材料涉及网约车司机接单前的信息。 [[cite:card-rosenblat-2016]] 另一份材料描述团队骑手与站点的管理关系。 [[cite:card-chen-2020]]',
            citationIds: ['card-rosenblat-2016', 'card-chen-2020']
          },
          {
            id: 'gap-1-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content: '这两处观察既涉及不同职业，也处在不同工作环节。单凭节选无法将差异归因于地区制度。',
            citationIds: []
          },
          {
            id: 'gap-1-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content: '可以先在同一职业内比较组织安排，再检验观察到的关系能否跨地区成立。',
            citationIds: []
          }
        ]
      },
      {
        id: 'gap-sec-2',
        heading: '二、既有样本时空偏误与微观—宏观耦合研究盲区',
        subQuestionRef: '研究缺口二 · 一线城市聚焦与动态机制缺失',
        paragraphs: [
          {
            id: 'gap-2-stance',
            moveType: 'stance',
            moveTitle: '立场与理论预设',
            content: '现有节选还不能回答管理安排在不同时间、不同地点如何变化。',
            citationIds: []
          },
          {
            id: 'gap-2-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content: '团队骑手段将高峰期人工调单与日常平台管理区分开来，提示时间条件可能影响管理方式。 [[cite:card-chen-2020]]',
            citationIds: ['card-chen-2020']
          },
          {
            id: 'gap-2-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content: '可以在同一站点比较高峰和非高峰时段，再在相同时段比较不同站点，以区分订单压力和组织安排的影响。',
            citationIds: []
          },
          {
            id: 'gap-2-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content: '这一问题来自当前材料的局限。要判断它是否构成已有研究的缺口，还需扩大检索范围。',
            citationIds: []
          }
        ]
      }
    ]
  }
};
