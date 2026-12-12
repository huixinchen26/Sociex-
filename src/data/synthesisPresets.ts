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
      label: `${foundCard.authorsYearShort} | ${foundCard.basis.shortLabel}`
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
    generatedAt: '期刊级示范稿 · 已注入全量原文抽屉证据',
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
            content:
              '围绕“数字平台中的算法控制如何重塑零工劳动者的自主性与同意制造”，既有研究首先承接了新马克思主义劳动过程理论关于“控制与同意辩证法”的经典提问。迈克尔·布若威立足垄断资本主义时期的工厂车间，旨在解释工人为何并未持续反抗剥削，而是自愿投入高强度劳动；其理论预设在于，只要管理方在定额博弈中让渡有限的车间自主权，工人便会通过主动参与超额竞赛“制造同意”，从而在表面自由中再生产剩余价值控制秩序 [[cite:ref-burawoy-1979]]。',
            citationIds: ['ref-burawoy-1979']
          },
          {
            id: 'gen-1-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content:
              '为检验该构念在去工厂化数字平台中的解释力，布若威当年在芝加哥机械加工厂展开参与式车间民族志，重点测度工人自发设定超额产量目标的“赶工游戏（making out）”参与度以及对定额调整的工时保留弹性（p. 51–74） [[cite:ref-burawoy-1979]]。与之接续，陈龙于 2018 至 2020 年间通过亲身入职北京全职外卖专送站点的深度参与式观察与骑手民族志，把研究焦点推进到移动终端、GPS 实时轨迹追踪与后台自动派单系统。陈龙在操作化层面细致追踪了超时扣款梯度、系统自动派单拒单惩罚次数以及骑手跨区调配自由度，揭示出后台算法完成了派单权与定价权的绝对集中，大幅压缩了传统车间可供工人“隐瞒工时”或微调定额的缓冲空间，进而提出区别于柔性同意的“数字控制”概念（p. 118, p. 129） [[cite:card-chen-2020]]。',
            citationIds: ['ref-burawoy-1979', 'card-chen-2020']
          },
          {
            id: 'gen-1-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content:
              '然而，将布若威与陈龙置于同一理论坐标系下比对可见，后者对前者并非全盘推翻，而是基于技术监控颗粒度跃升作出的条件性理论修正。在垄断资本机械车间中，工人仍拥有物理空间隐蔽性与班组议价缓冲；与之形成鲜明对照的是，当经验场域转向即时配送平台后，秒级倒计时、动态单价压低与消费者差评直接将博弈弹性收窄，使“赶工游戏”所依赖的局部自主性退化为受控的生存竞速。同时必须警惕的是，陈龙的修正结论严格嵌入“北京全职专送站点”这一强组织边界之中——算法指令并非孤立奏效，而是依托站长早会点名、请假审批与排班裁量才转化为出勤秩序，一旦外推至无站长约束的纯众包场景，其数字刚性与组织中介的耦合强度仍需重新校准 [[cite:card-chen-2020]]。',
            citationIds: ['card-chen-2020', 'ref-burawoy-1979']
          },
          {
            id: 'gen-1-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content:
              '综上所述，“赶工游戏”向“数字控制”的谱系演进清晰表明，数字技术并未消解劳动过程控制，而是重塑了同意制造的弹性边界。但这一脉络主要解释了强组织约束下的控制收紧，尚未充分回答当平台界面声称完全“去人际化”以及劳动者面对算法黑箱时，零工究竟是陷入绝对原子化顺从，还是发展出了新的微观反制机制，这正是下文概念拆分转向所聚焦的核心议题。',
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
            content:
              '进入平台界面统治与劳动者能动性的谱系分支，学界形成了两条理论预设截然不同的概念路径。Rosenblat 与 Stark 立足信息不对称与算法管理视角，试图拆穿平台宣称“独立承包商自由工作”的法律修辞，预设软件架构本身即可独立承担全部科层监督职能，形成不依赖人类工头的“去人际化控制” [[cite:card-rosenblat-2016]]；而孙萍则引入科学技术研究（STS）与行动者网络理论（ANT），拒绝将算法视为单向压迫的铁笼，转而将算法视作与人类骑手持续共构博弈的非人行动者 [[cite:card-sun-2019]]。',
            citationIds: ['card-rosenblat-2016', 'card-sun-2019']
          },
          {
            id: 'gen-2-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content:
              '在经验论证上，Rosenblat 与 Stark 于 2014 至 2016 年针对北美网约车司机群体开展数字民族志与在线论坛文本分析，精准操作化了平台界面中的“盲派设计”（接单前隐藏乘客目的地与预估车费）、下线前“再接一单”弹窗诱导频率（Nudge）以及评分低于 4.6 星即触发系统自动停权的去人际化惩戒阈值，证实平台凭借单向不透明界面即可剥夺司机议价能力（p. 3761, p. 3774） [[cite:card-rosenblat-2016]]。相反，孙萍在 2017 至 2018 年对北京、上海两地美团与饿了么骑手（涵盖众包与专送）进行深度访谈与数字田野考察，重点测量骑手在“逆向透明”焦虑下的卡点提前报备频次、多平台切换抢单策略以及同城微信群实时异常路况通报密度，发现骑手借此在日常配送中持续展开夺回局部时间自主权的“逆向算法实践”（p. 54–55） [[cite:card-sun-2019]]。',
            citationIds: ['card-rosenblat-2016', 'card-sun-2019']
          },
          {
            id: 'gen-2-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content:
              '将这两项经验研究直接对话可见，概念演进在此发生关键拆分：北美研究假定分散接单必然导致零工高度原子化，然而当经验场域转向京沪高密度商圈时，高频率的实体取餐聚点与即时通讯社群大大降低了策略共享门槛，孙萍所揭示的非正式互助网络对“绝对原子化顺从”构成了直接经验反驳 [[cite:card-sun-2019]]。同时，把 Rosenblat 与 Stark 的“去人际化”概念与中国专送体系对比时更暴露出制度错位风险——北美样本受制于独立承包商契约且无任何线下实体站点，而中国外卖专送深嵌于“平台—区域代理商—专送站点”多层外包结构之中，若忽略站长面对面的惩罚与人情缓冲，便会高估软件界面的单向自动化统治力 [[cite:card-rosenblat-2016]] [[cite:card-chen-2020]]。',
            citationIds: ['card-sun-2019', 'card-rosenblat-2016', 'card-chen-2020']
          },
          {
            id: 'gen-2-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content:
              '由此可见，现有概念谱系虽已拆解出“数字控制”“去人际化控制”与“逆向算法实践”三大核心构念，但微观能动性研究往往侧重一线城市高峰商圈的个体叙事与社群策略，对代理商层面的资本核算压力及低线城市稀疏订单下的实践门槛缺乏制度化测量，亟需在后续章节进一步从争议张力与方法操作化维度予以厘清。',
            citationIds: ['card-sun-2019']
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
    generatedAt: '期刊级示范稿 · 已注入张力矩阵与边界变量',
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
            content:
              '当前零工经济研究的首要理论张力，集中于“算法管理究竟彻底消除了人类中层管理者，还是必须借助线下组织中介方能落地”。以 Rosenblat 与 Stark 为代表的纯粹技术治理派预设算法软件已完整吸纳了监督、奖惩与调度权力，劳动关系简化为“个体司机—算法界面”的二元去人际化结构 [[cite:card-rosenblat-2016]]；而以陈龙为代表的中国本土劳动过程研究则坚持组织社会学预设，认为任何技术指令在转化为稳定出勤秩序前，都必然穿过本土雇佣体制中的权力转包与人际规训层 [[cite:card-chen-2020]]。',
            citationIds: ['card-rosenblat-2016', 'card-chen-2020']
          },
          {
            id: 'ten-1-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content:
              '在经验支撑上，Rosenblat 与 Stark 依托对北美网约车司机的数字民族志和在线论坛语料梳理，指出司机面对目的地隐藏、不透明动态溢价预测与低星自动停权时，几乎无法触及任何人类申诉节点，管理者被彻底封装在代码之后（p. 3761, p. 3774） [[cite:card-rosenblat-2016]]。与之形成鲜明对比的是，陈龙在北京外卖专送站点长达数年的参与式入职观察记录下另一套微观现实：尽管后台算法集中了派单权与定价权，但站点每天清晨的早会点名、站长对请假与排班的自由裁量、以及因差评或拒单引发的线下连带罚扣，才是维系高峰期出勤率与同辈竞争压力的真正抓手（p. 118, p. 129） [[cite:card-chen-2020]]。',
            citationIds: ['card-rosenblat-2016', 'card-chen-2020']
          },
          {
            id: 'ten-1-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content:
              '然而，把这两组看似针锋相对的经验发现并置剖析，便会发现它们并非“非此即彼”的逻辑矛盾，而是**在各自雇佣制度边界下条件性成立**。北美网约车推行直连平台的独立承包商契约，平台为规避雇主法律责任刻意取消任何实体站点与班组长；反观中国外卖专送，平台资本借助“平台—区域代理商—基层站点”的三级转包架构，把劳资冲突风险与日常考勤管理下沉给加盟站长，站长的人情调解与威权训斥遂成为算法指令落地的必要转译环节 [[cite:card-rosenblat-2016]] [[cite:card-chen-2020]]。若忽略“是否存在线下实体站点组织中介”这一前置控制变量而直接进行跨文化理论移植，势必造成严重的制度归因偏差。',
            citationIds: ['card-rosenblat-2016', 'card-chen-2020']
          },
          {
            id: 'ten-1-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content:
              '本组交锋揭示出制度架构对算法治理形态的决定性塑形作用：技术控制从来不是真空中的代码运行，而是嵌入特定用工契约与转包链条之中。不过，当把视野从站点管理进一步推向劳动者的日常反应时，关于算法黑箱是否必然瓦解群体反抗、以及计算模拟能否捕捉这种复杂人情博弈的次生争议随即浮现。',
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
            content:
              '围绕信息不对称是否必然把零工压缩为原子化的顺从主体，学界呈现出“单向技术支配论”与“关系型微观抵抗论”的直接对抗；与此同时，近期兴起的大语言模型社会模拟研究则试图借助多智能体推演来预测规则调整下的群体行为，从而引出了计算仿真与质性田野之间的方法论边界之争 [[cite:card-rosenblat-2016]] [[cite:card-sun-2019]] [[cite:card-zhang-2025]]。',
            citationIds: ['card-rosenblat-2016', 'card-sun-2019', 'card-zhang-2025']
          },
          {
            id: 'ten-2-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content:
              '针对绝对原子化命题，孙萍在京沪两地展开的深度访谈发现，外卖骑手在商户等餐、小区门禁和同城微信群中建立了高密度非正式连带，当面临系统路径估算偏差与暗箱降权焦虑时，骑手通过卡点提前报备、分享交警查车与拥堵路况以及跨平台切换抢单展开“逆向算法实践”（p. 54–55） [[cite:card-sun-2019]]。而在方法论层面，张某等基于跨语料仿真基准测试，检验了大语言模型智能体对平台派单规则变更的群体策略响应，发现在静态经济激励博弈中模拟拟合度较高，但当情境涉及骑手身体疲惫极限、站点人情面子与非正式社群互助时，未校准的模型表现出显著的“硅基同质化偏误”，大幅高估了劳动者的纯经济理性退出率（p. 45） [[cite:card-zhang-2025]]。',
            citationIds: ['card-sun-2019', 'card-zhang-2025']
          },
          {
            id: 'ten-2-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content:
              '由此观之，孙萍的田野证据在空间组织维度上对 Rosenblat 与 Stark 的原子化推论作出了有力经验反驳：北美网约车司机高度分散于流动车厢内，而中国高密度商圈配送创造了高频率物理共在空间，城市空间订单密度直接调节着非正式集体行动的门槛 [[cite:card-sun-2019]] [[cite:card-rosenblat-2016]]。与此同时，张某等的研究为新兴计算方法划定了清晰的边界限定：大语言模型社会模拟不能在脱离参与式田野边界的情况下直接替代真实劳工样本，唯有将站长扣款、人情顾忌等本土制度参数显式编码入仿真环境，计算推演方能作为田野假说的压力测试工具 [[cite:card-zhang-2025]]。',
            citationIds: ['card-sun-2019', 'card-rosenblat-2016', 'card-zhang-2025']
          },
          {
            id: 'ten-2-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content:
              '两类张力共同表明，无论是技术支配强度还是抵抗可行性，都高度依赖空间密度与制度约束条件；然而现有文献在跨研究操作化口径上仍缺乏统一的可比标尺，亟待通过专门的概念操作化与方法检视加以系统梳理。',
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
    generatedAt: '期刊级示范稿 · 已注入操作化指标与方法论局限',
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
            content:
              '在平台劳动研究中，“算法控制”与“劳动自主性”并非不证自明的操作化变量，研究者的认识论预设与田野进入路径直接决定了其捕捉到的控制维度。立足劳动过程理论、信息不对称理论或行动者网络理论的学者，分别将测量重心投向了组织惩罚结构、软件界面交互与日常微观博弈实践 [[cite:card-chen-2020]] [[cite:card-rosenblat-2016]] [[cite:card-sun-2019]]。',
            citationIds: ['card-chen-2020', 'card-rosenblat-2016', 'card-sun-2019']
          },
          {
            id: 'met-1-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content:
              '具体检视各研究的操作化指标体系可见显著差异：陈龙依托北京全职专送站点的参与式入职观察，将“数字刚性控制”操作化为超时扣款梯度与自动派单拒单惩罚次数，同时把“线下组织中介权重”测量为站长早会点名频率及请假排班裁量权（p. 118, p. 129） [[cite:card-chen-2020]]；Rosenblat 与 Stark 通过界面截屏记录与论坛文本民族志，将“去人际化控制”操作化为接单前目的地隐藏比例、下线前弹窗助推频次以及 4.6 星自动停权阈值（p. 3761, p. 3774） [[cite:card-rosenblat-2016]]；孙萍则通过京沪深度访谈编码“逆向透明焦虑度”、卡点提前报备频次与同城微信群路况通报密度，捕捉骑手夺取微观自主性的可观测行为（p. 54–55） [[cite:card-sun-2019]]。',
            citationIds: ['card-chen-2020', 'card-rosenblat-2016', 'card-sun-2019']
          },
          {
            id: 'met-1-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content:
              '横向对比上述三套测量工具，可以发现各自的方法盲区形成互补：界面数字民族志精于拆解算法前端的信息不对称设计，却因未能进入线下代理商管理场域而易低估人际协调成本；专送站点参与式观察深度还原了全职骑手的组织嵌入式束缚，但对流动性极高的众包骑手与跨平台套利机制覆盖有限；而侧重叙事的深度访谈虽成功显影了微信群互助与情感劳动，却在代理商财务核算与罚扣链条的硬数据测度上着墨较浅 [[cite:card-rosenblat-2016]] [[cite:card-chen-2020]] [[cite:card-sun-2019]]。',
            citationIds: ['card-rosenblat-2016', 'card-chen-2020', 'card-sun-2019']
          },
          {
            id: 'met-1-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content:
              '因此，单一质性方法往往只能切中“系统—组织—社群”三层结构中的某一截面；当学界试图借助大语言模型开展大规模反事实机制推演时，如何把上述田野操作化指标无损转译为仿真参数便成为新的方法论瓶颈。',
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
            content:
              '随着大语言模型（LLM）进入社会科学研究工具箱，部分学者主张利用多智能体社会模拟解决传统田野难以开展规则反事实实验的困境，预设语言模型能够基于既有语料复现劳动者在算法规则变更下的策略演化 [[cite:card-zhang-2025]]。',
            citationIds: ['card-zhang-2025']
          },
          {
            id: 'met-2-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content:
              '张某等在计算社科基准测试研究中，专门设立了两项操作化诊断指标：“硅基同质化偏误”（模拟群体策略分布方差与真实田野分布方差之偏差）以及“制度约束编码率”（站点考勤扣款与人情变量在智能体提示词中的参数占比）。实证对比表明，当模拟提示词仅依据西方公开契约语料设定效用函数时，智能体面对单价下调会呈现出高度整齐划一的退出决策；而真实北京专送田野中的骑手却受限于宿舍押金、站长人情关系与生计刚性呈现出高粘性留存（p. 45） [[cite:card-zhang-2025]] [[cite:card-chen-2020]]。',
            citationIds: ['card-zhang-2025', 'card-chen-2020']
          },
          {
            id: 'met-2-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content:
              '将计算模拟与前文质性田野成果对照可知，LLM 模拟并非具备独立效度的经验替代品：训练语料中的西方中心主义倾向与纯经济理性预设，极易抹除发展中国家劳动力市场中的身体疲惫承受极限、家庭生计负担及站长面子约束。唯有遵循“田野归纳制度边界指标 → 注入多智能体参数校准 → 反事实压力测试回流田野验证”的闭环混合设计，计算模拟才能避免沦为脱离本土经验的空中楼阁 [[cite:card-zhang-2025]] [[cite:card-sun-2019]]。',
            citationIds: ['card-zhang-2025', 'card-sun-2019']
          },
          {
            id: 'met-2-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content:
              '综上，构建兼顾界面机制测度、线下组织中介权重与本土校准计算推演的多方法测量框架，是突破现有平台劳动研究效度天花板的关键所在。',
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
    generatedAt: '期刊级示范稿 · 已注入边界失效与导论立论池',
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
            content:
              '导论问题化（problematization）的首要切口，在于检视既有国际权威文献隐含的制度预设能否跨越地域边界。以 Rosenblat 与 Stark 为代表的英文零工劳动研究通常预设平台与劳动者之间不存在实体科层组织，控制权完全寄寓于软件黑箱与算法不对称之中 [[cite:card-rosenblat-2016]]。',
            citationIds: ['card-rosenblat-2016']
          },
          {
            id: 'gap-1-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content:
              '然而，对照原文抽屉中的田野细节可以发现，Rosenblat 与 Stark 的北美网约车样本实行典型的独立承包商法律身份，司机直连平台 App，评估其受控程度的核心指标集中于盲派接单设计、下线助推弹窗及 4.6 星系统自动停权（p. 3761, p. 3774） [[cite:card-rosenblat-2016]]。一旦把视线移至陈龙所考察的中国北京外卖专送站点，就会观察到截然不同的组织图景：骑手虽同样面对毫秒级派单与超时扣款，但日常劳动秩序的维持高度依赖区域代理商辖下的专送站长通过早会点名、排班倾斜与线下惩罚来消解异常风险（p. 118, p. 129） [[cite:card-chen-2020]]。',
            citationIds: ['card-rosenblat-2016', 'card-chen-2020']
          },
          {
            id: 'gap-1-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content:
              '当“去人际化控制”这一跨情境概念被不加限定地套用于中国专送外包体制时，便会产生双重的理论失灵：一方面，它遮蔽了平台资本借多层外包将管理成本与劳资风险转嫁给地方代理商及基层站长的制度机制；另一方面，它忽略了站长在严苛算法指标与骑手突发事故之间充当“人情缓冲阀”与“威权执行者”的双重角色，使得纯粹技术决定论的解释力在中国情境下出现明显折损 [[cite:card-rosenblat-2016]] [[cite:card-chen-2020]]。',
            citationIds: ['card-rosenblat-2016', 'card-chen-2020']
          },
          {
            id: 'gap-1-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content:
              '因此，将“多层转包制度边界”与“站点人情中介变量”从背景注记提升为核心解释机制，构成了本土化推进平台劳动理论的首要立论缺口。',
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
            content:
              '在制度错位之外，既有经验研究在空间抽样分布与分析尺度耦合上亦留下显着空白，这为后续实证设计与计算推演提供了清晰的切入空间 [[cite:card-sun-2019]] [[cite:card-zhang-2025]]。',
            citationIds: ['card-sun-2019', 'card-zhang-2025']
          },
          {
            id: 'gap-2-evidence',
            moveType: 'evidence',
            moveTitle: '方法与经验证据展开',
            content:
              '从田野取样与方法注记来看，陈龙的观察深度聚焦于北京全职专送站点，对缺乏组织束缚的纯众包骑手覆盖有限（p. 118） [[cite:card-chen-2020]]；孙萍的京沪田野虽然捕捉到了骑手在补贴退坡窗口期依托微信群与卡点报备展开的“逆向算法实践”（p. 54–55），但其分析偏重微观情绪与个体能动性叙事，较少触及上游代理商的资本核算压力 [[cite:card-sun-2019]]；而张某等的前沿仿真研究亦警示，未经本土身体风险与转包约束校准的 LLM 模拟会产生理性退出率高估偏误（p. 45） [[cite:card-zhang-2025]]。',
            citationIds: ['card-chen-2020', 'card-sun-2019', 'card-zhang-2025']
          },
          {
            id: 'gap-2-dialogue',
            moveType: 'dialogue',
            moveTitle: '跨文献对话与边界批判',
            content:
              '综合审视可见，现有文献在三个关键交界处存在断层：其一，一线超大城市高密度商圈之外，三四线城市低订单密度环境中的骑手是否仍具备建立微信群互助与跨平台切单反制的条件，尚无系统检验；其二，宏观算法定价迭代与中观站长绩效考核、微观骑手“缝隙自主”之间的实时联动机制仍被拆散在各自孤立的个案中；其三，田野经验参数尚未实现向可复现计算模拟模型的规范转化 [[cite:card-sun-2019]] [[cite:card-chen-2020]] [[cite:card-zhang-2025]]。',
            citationIds: ['card-sun-2019', 'card-chen-2020', 'card-zhang-2025']
          },
          {
            id: 'gap-2-gap',
            moveType: 'gap',
            moveTitle: '阶段性小结与缺口指向',
            content:
              '正基于此，本研究拟打通“中观多层转包站点治理—微观逆向算法实践—本土参数校准仿真”三层研究设计，以补足既有平台劳动研究在跨情境比较与跨尺度整合上的核心缺口。',
            citationIds: ['card-zhang-2025']
          }
        ]
      }
    ]
  }
};
