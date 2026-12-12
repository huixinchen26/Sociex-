export type CardStance = 'neutral' | 'adopted' | 'doubt';

export type RelationType =
  | '继承'
  | '理论修正'
  | '条件性成立'
  | '经验反驳'
  | '概念拆分'
  | '边界限定';

export interface RelationStyleConfig {
  type: RelationType;
  shortLabel: string;
  stroke: string;
  badgeClass: string;
  pillText: string;
  description: string;
}

export const RELATION_REGISTRY: Record<RelationType, RelationStyleConfig> = {
  继承: {
    type: '继承',
    shortLabel: '继承',
    stroke: '#059669',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    pillText: '#047857',
    description: '延续核心理论预设并拓展至新经验场域'
  },
  理论修正: {
    type: '理论修正',
    shortLabel: '修正',
    stroke: '#0284C7',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-700',
    pillText: '#0369A1',
    description: '在新技术或组织条件下对经典理论进行修订'
  },
  条件性成立: {
    type: '条件性成立',
    shortLabel: '条件性成立',
    stroke: '#4F46E5',
    badgeClass: 'border-indigo-200 bg-indigo-50 text-[#4F46E5]',
    pillText: '#4F46E5',
    description: '在各自制度或契约边界内同时成立'
  },
  经验反驳: {
    type: '经验反驳',
    shortLabel: '经验反驳',
    stroke: '#D97706',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    pillText: '#B45309',
    description: '实证田野发现直接否定或缩限既有推论'
  },
  概念拆分: {
    type: '概念拆分',
    shortLabel: '概念拆分',
    stroke: '#7C3AED',
    badgeClass: 'border-violet-200 bg-violet-50 text-violet-700',
    pillText: '#6D28D9',
    description: '将笼统概念拆解为多维可观测机制'
  },
  边界限定: {
    type: '边界限定',
    shortLabel: '边界限定',
    stroke: '#0D9488',
    badgeClass: 'border-teal-200 bg-teal-50 text-teal-700',
    pillText: '#0F766E',
    description: '明确限定结论可跨情境外推的制度前提'
  }
};

export interface ConceptDefinition {
  term: string;
  englishName: string;
  origin: string;
  scholars: string;
  definition: string;
  relevance: string;
}

export interface TextSegment {
  text: string;
  conceptKey?: string;
}

export interface OperationalizationMetric {
  indicator: string;
  measurement: string;
}

export interface LiteratureCardData {
  id: string;
  citationIndex: number;
  title: string;
  authors: string;
  journal: string;
  year: string;
  pages: string;
  coreQuestion: TextSegment[];
  theoryPerspective: TextSegment[];
  institutionalBoundary: TextSegment[];
  coreFindings: TextSegment[];
  sourceExcerpt: {
    page: string;
    quote: string;
    contextNote: string;
  };
  operationalization: OperationalizationMetric[];
  synthesisSentence: string;
  initialStance: CardStance;
  initialNotes: string[];
}

export interface ReferenceTraceItem {
  id: string;
  title: string;
  authors: string;
  journal: string;
  year: string;
  pages: string;
  quote: string;
  contextNote: string;
  operationalization: OperationalizationMetric[];
  initialNotes: string[];
}

export interface TensionRow {
  id: string;
  dimension: string;
  relation: RelationType;
  leftClaim: {
    source: string;
    targetId: string;
    summary: string;
  };
  rightClaim: {
    source: string;
    targetId: string;
    summary: string;
  };
  boundaryExplanation: string;
  methodologyNote: string;
}

export interface GraphNodeData {
  id: string;
  traceTargetId: string;
  authorsYear: string;
  titleShort: string;
  proposition: string;
  boundaryLabel: string;
  evidenceCount: number;
  x: number;
  y: number;
  kind: 'classic' | 'empirical' | 'comparative';
}

export interface GraphEdgeData {
  id: string;
  from: string;
  to: string;
  relation: RelationType;
  note: string;
}

export interface ExecutionStep {
  id: string;
  label: string;
  status: 'done' | 'running';
  duration: string;
  details: string[];
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'agent';
  timestamp: string;
  content: string;
  steps?: ExecutionStep[];
}

export interface ZoteroItem {
  id: string;
  authors: string;
  year: string;
  title: string;
  publication: string;
  tag: string;
}

export interface MemoryPreferenceItem {
  id: string;
  label: string;
  muted: boolean;
  suggestedPrompt: string;
}

export interface TopicWorkspaceData {
  id: string;
  title: string;
  subtitle: string;
  zoteroCount: number;
  zoteroItems: ZoteroItem[];
  taskProgress: string;
  resumeNotice: string;
  resumeTargetCardId?: string;
  memoryPreferences: MemoryPreferenceItem[];
  memoryReminder: {
    timeLabel: string;
    text: string;
    targetCardId: string;
  };
  messages: AgentMessage[];
  cards: LiteratureCardData[];
  extraTraceRefs: Record<string, ReferenceTraceItem>;
  tensions: TensionRow[];
  graphNodes: GraphNodeData[];
  graphEdges: GraphEdgeData[];
  synthesisTitle: string;
  synthesisLead: string;
}

export const CONCEPT_GLOSSARY: Record<string, ConceptDefinition> = {
  '赶工游戏': {
    term: '赶工游戏',
    englishName: 'Making Out',
    origin: '《制造同意》(Manufacturing Consent, 1979)',
    scholars: 'Michael Burawoy（迈克尔·布若威）',
    definition:
      '指工人在计件工资与生产定额制度下，将日常枯燥劳动转化为自我设限、追逐超额回报的“游戏”，进而在主动参与中无意识地再生产了资方的剩余价值控制。',
    relevance:
      '外卖研究常以此为理论参照系，检验数字平台的积分冲单与等级奖励究竟是延续了“制造同意”，还是转向了刚性强制。'
  },
  '数字控制': {
    term: '数字控制',
    englishName: 'Digital Control',
    origin: '《“数字控制”下的劳动秩序》(2020)',
    scholars: '陈龙（《社会学研究》）',
    definition:
      '依托移动终端、GPS定位、实时派单算法与顾客评价数据构成的精细化劳动控制体系，特点是监控全时化、指令即时化与奖惩刚性化。',
    relevance:
      '揭示了去工厂化时代平台如何通过技术基础设施重建比传统流水线更严密的劳动秩序。'
  },
  '逆向算法实践': {
    term: '逆向算法实践',
    englishName: 'Reverse Algorithmic Practice',
    origin: '《“算法逻辑”下的数字劳动》(2019)',
    scholars: '孙萍（《思想战线》）',
    definition:
      '劳动者在面对平台不透明的派单与惩罚机制时，通过长期经验摸索系统漏洞、借助社群共享信息或切换多平台来重夺局部自主权的日常策略。',
    relevance:
      '纠正了“算法全能论”的单一视角，证明骑手并非完全被动的技术客体，而是具备微观能动性的行动者。'
  },
  '算法管理': {
    term: '算法管理',
    englishName: 'Algorithmic Management',
    origin: 'Working with Machines (CHI 2015) / Uberland (2018)',
    scholars: 'Min Kyung Lee 等；Alex Rosenblat & Luke Stark',
    definition:
      '将传统中层管理者的任务分配、绩效评估、动态定价与纪律惩戒职能全面编码进软件算法中，从而大规模协调分散劳动力的治理模式。',
    relevance:
      '西方零工研究的核心分析框架，但在跨文化移植时必须考察其与本土线下转包组织之间的张力。'
  },
  '算法霸权': {
    term: '算法霸权',
    englishName: 'Algorithmic Hegemony / Information Asymmetry',
    origin: 'The Black Box Society (2015) / Rosenblat & Stark (2016)',
    scholars: 'Frank Pasquale；Alex Rosenblat；Luke Stark',
    definition:
      '平台凭借代码封闭性与单向数据透明，将原本属于劳资谈判的规则制定权隐蔽在技术中立叙事背后，形成不可申诉的结构性支配。',
    relevance:
      '工作台记忆提示：您此前对该概念“完全去人际化”的推论在中国专送站点情境下的适用性标记了存疑。'
  },
  '技术治理': {
    term: '技术治理',
    englishName: 'Technological Governance',
    origin: '中国基层治理与组织社会学讨论',
    scholars: '渠敬东、周雪光、黄晓春等',
    definition:
      '通过量化指标、数字网格、在线留痕与考核可视化等技术工具来提高行政执行力与科层透明度的治理策略。',
    relevance:
      '用于辨析数字平台工具是真正降低了基层行政负担，还是制造了新的“指尖形式主义”。'
  },
  '目标替代': {
    term: '目标替代',
    englishName: 'Goal Displacement',
    origin: '《官僚制与人格》(1940)',
    scholars: 'Robert K. Merton（罗伯特·默顿）',
    definition:
      '组织成员将本应作为服务实质目标的规章、程序或考核数据视为最终目的本身，导致“合规留痕”压倒实际公共服务成效。',
    relevance:
      '解释基层数字留痕考核为何在客观上催生了“向上负责、重痕不重绩”的避责行为。'
  }
};

export const TOPICS_DATA: Record<string, TopicWorkspaceData> = {
  'digital-labor': {
    id: 'digital-labor',
    title: '数字劳动与算法控制综述',
    subtitle: '外卖骑手劳动过程、平台治理机制与跨制度边界比较',
    zoteroCount: 12,
    taskProgress: '任务进度：文献解构与图谱演进比对 (4/4 完成)',
    resumeNotice: '跨天回访续接 · 已恢复 12月9日 审阅状态，上次对《算法霸权》跨情境外推标记了存疑',
    resumeTargetCardId: 'card-rosenblat-2016',
    memoryPreferences: [
      {
        id: 'pref-labor',
        label: '劳动社会学视角',
        muted: false,
        suggestedPrompt: '追问劳动过程控制与剩余价值隐蔽机制'
      },
      {
        id: 'pref-boundary',
        label: '关注制度边界',
        muted: false,
        suggestedPrompt: '检验中西方用工契约与站点组织边界差异'
      },
      {
        id: 'pref-method',
        label: '习惯先看方法论局限',
        muted: false,
        suggestedPrompt: '列出当前三篇核心田野的抽样与方法论局限'
      }
    ],
    memoryReminder: {
      timeLabel: '2天前',
      text: '对《算法霸权》结论标记了存疑',
      targetCardId: 'card-rosenblat-2016'
    },
    zoteroItems: [
      { id: 'z1', authors: '陈龙', year: '2020', title: '“数字控制”下的劳动秩序——外卖骑手的劳动控制研究', publication: '社会学研究 (6)', tag: '核心田野' },
      { id: 'z2', authors: '孙萍', year: '2019', title: '“算法逻辑”下的数字劳动：一项对平台经济下外卖送餐员的研究', publication: '思想战线 (6)', tag: '核心田野' },
      { id: 'z3', authors: 'Rosenblat, A. & Stark, L.', year: '2016', title: 'Algorithmic Labor and Information Asymmetries: A Case Study of Uber’s Drivers', publication: 'IJOC (10)', tag: '理论对照' },
      { id: 'z4', authors: 'Burawoy, M.', year: '1979', title: 'Manufacturing Consent: Changes in the Labor Process under Monopoly Capitalism', publication: 'Univ. of Chicago Press', tag: '奠基理论' },
      { id: 'z5', authors: 'Wood, A. J., Graham, M., et al.', year: '2019', title: 'Good Gig, Bad Gig: Autonomy and Algorithmic Control in the Global Gig Economy', publication: 'Work, Employment and Society', tag: '跨国比较' },
      { id: 'z6', authors: 'Veen, A., Barratt, T., & Goods, C.', year: '2020', title: 'Platform-Capital’s “App-etite” for Control: A Labour Process Analysis', publication: 'Work, Employment and Society', tag: '劳动过程' },
      { id: 'z7', authors: '吴清军, 李贞', year: '2018', title: '分享经济下的劳动控制与工作自主性——关于网约车司机工作的混合研究', publication: '社会学研究 (5)', tag: '经验参照' },
      { id: 'z8', authors: '冯向楠, 詹婧', year: '2019', title: '人工智能时代互联网平台劳动过程研究——以平台外卖骑手为例', publication: '社会发展研究 (3)', tag: '补充田野' },
      { id: 'z9', authors: 'Griesbach, K., Reich, A., et al.', year: '2019', title: 'Algorithmic Control in Platform Food Delivery Work', publication: 'Socius (5)', tag: '美国样本' },
      { id: 'z10', authors: 'Lee, M. K., Kusbit, D., et al.', year: '2015', title: 'Working with Machines: The Impact of Algorithmic and Data-Driven Management', publication: 'CHI Proceedings', tag: '概念源头' },
      { id: 'z11', authors: 'Kellogg, K. C., Valentine, M. A.', year: '2020', title: 'Algorithms at Work: The New Contested Terrain of Control', publication: 'Academy of Management Annals', tag: '综述框架' },
      { id: 'z12', authors: '梁萌', year: '2019', title: '强控制与弱契约：互联网技术影响下的家政业用工模式研究', publication: '妇女研究论丛 (5)', tag: '中国平台' }
    ],
    messages: [
      {
        id: 'm1',
        role: 'user',
        timestamp: '12月9日 21:58',
        content: '帮我围绕“外卖骑手与算法控制”，优先从劳动社会学与制度边界出发，拆解 Zotero 库里最有代表性的中西文献，标出它们的方法论局限与理论演进脉络。'
      },
      {
        id: 'm2',
        role: 'agent',
        timestamp: '12月9日 22:02',
        content:
          '已完成 12 篇 Zotero 文献筛选与理论演进梳理：从布若威 (1979) 传统车间控制到 Lee 等 (2015) 算法管理概念，再到陈龙 (2020) 与孙萍 (2019) 对中国多层转包与微观抵抗的经验修正。您可在右侧切换「理论观点图谱」与「跨文献张力矩阵」，点击任意文献溯源角标核对原文与操作化指标。',
        steps: [
          {
            id: 's1',
            label: '检索并解析 Zotero 文献元数据',
            status: 'done',
            duration: '12 篇已索引',
            details: [
              '匹配主题标签：劳动过程理论、算法控制、外卖骑手田野（中文 6 篇 / 英文 6 篇）',
              '保留 3 篇高引实证核心文本及 2 篇理论源头文献构成演进主轴'
            ]
          },
          {
            id: 's2',
            label: '提取理论预设、操作化指标与制度边界',
            status: 'done',
            duration: '5 个节点已对齐',
            details: [
              '对齐概念操作化：派单盲派率、超时扣款函数、站长早会训诫与社群互助频率',
              '标注田野时空限定：北京专送多层转包（2018-2019）vs 北美独立承包商市场（2014-2016）'
            ]
          },
          {
            id: 's3',
            label: '构建观点张力矩阵与理论演进图谱',
            status: 'done',
            duration: '6 类关系边',
            details: [
              '识别“去人际化控制”结论在中国专送体系中的边界限定节点（条件性成立）',
              '关联您 2 天前对《算法霸权》外推适用性的存疑批注'
            ]
          }
        ]
      }
    ],
    cards: [
      {
        id: 'card-chen-2020',
        citationIndex: 1,
        title: '“数字控制”下的劳动秩序——外卖骑手的劳动控制研究',
        authors: '陈龙',
        journal: '《社会学研究》',
        year: '2020年第6期',
        pages: 'p. 113–135',
        coreQuestion: [
          { text: '去工厂化与灵活用工背景下，平台经济如何通过数字基础设施重建严密的车间级劳动控制秩序？' }
        ],
        theoryPerspective: [
          { text: '从布若威（Burawoy）劳动过程理论与' },
          { text: '赶工游戏', conceptKey: '赶工游戏' },
          { text: '预设出发，但提出平台已从“制造同意”转向基于实时数据监控与刚性惩罚的' },
          { text: '数字控制', conceptKey: '数字控制' },
          { text: '。' }
        ],
        institutionalBoundary: [
          { text: '2018–2019年北京外卖专送站点参与式观察（作者亲身入职骑手）；高度依赖中国特有的“平台—区域代理商—专送站点”多层转包与半军事化早会考勤制度。' }
        ],
        coreFindings: [
          { text: '骑手在系统自动派单、配送倒计时与顾客差评的三重约束下形成“受控的自主性”；但纯算法无法独立运转，站点站长的排班裁量、人情协调与线下训诫仍是控制落地的关键组织中介。' }
        ],
        sourceExcerpt: {
          page: 'p. 118, p. 129',
          quote:
            '“平台通过数字系统完成了派单权与定价权的绝对集中，但算法指令最终仍须经由专送站点的早会点名、站长扣罚与同辈竞争压力才能转化为稳定的出勤秩序。”',
          contextNote: '方法论局限提示：样本高度集中于北京全职专送站点，对低线城市或纯众包骑手的组织松散度覆盖有限。'
        },
        operationalization: [
          { indicator: '数字刚性控制强度', measurement: '超时扣款梯度、系统自动派单拒单惩罚次数、客户差评扣分权重' },
          { indicator: '线下组织中介介入', measurement: '站点早会点名频率、站长请假审批权与奖惩裁量空间' },
          { indicator: '受控自主性边界', measurement: '高峰期跨区调配自由度与订单顺路组合的微观微调空间' }
        ],
        synthesisSentence:
          '围绕平台劳动控制的核心机制，陈龙（2020）通过北京专送站点的参与式观察指出，平台借助实时位置追踪与超时扣罚构建了严密的“数字控制”体系，并依托“平台—代理商—站点”的多层转包与站长人格化规训使算法指令得以在场落地 [1]。',
        initialStance: 'adopted',
        initialNotes: [
          '关键贡献在于打破“算法自动统治”迷思，证明中国专送体系中线下站长与代理商仍是核心中介。'
        ]
      },
      {
        id: 'card-sun-2019',
        citationIndex: 2,
        title: '“算法逻辑”下的数字劳动：一项对平台经济下外卖送餐员的研究',
        authors: '孙萍',
        journal: '《思想战线》',
        year: '2019年第6期',
        pages: 'p. 50–57',
        coreQuestion: [
          { text: '算法如何作为具备能动性的技术行动者，重塑外卖骑手的身体感知、情感劳动与微观抵抗实践？' }
        ],
        theoryPerspective: [
          { text: '采用 STS（科学技术研究）与行动者网络理论（ANT）认识论，将算法视作嵌入式非人行动者，聚焦人机博弈中涌现的' },
          { text: '逆向算法实践', conceptKey: '逆向算法实践' },
          { text: '。' }
        ],
        institutionalBoundary: [
          { text: '2017–2018年北京、上海美团与饿了么混合样本（同时覆盖众包与专送）；处于平台补贴退坡、派单算法进入精细化压榨的转型窗口期。' }
        ],
        coreFindings: [
          { text: '平台建构了“逆向透明”（骑手轨迹被全面曝光，派单规则却处于黑箱）的焦虑场域；骑手则通过微信群共享异常路况、卡点提前点击送达、多平台切单等方式开展日常反制。' }
        ],
        sourceExcerpt: {
          page: 'p. 54–55',
          quote:
            '“骑手在日常配送中并非单向承受算法压力，而是通过卡点报备、经验试探与非正式社群互助，持续开展针对系统规则的‘逆向算法实践’以争取喘息空间。”',
          contextNote: '方法论局限提示：侧重微观能动性与情感体验叙事，对代理商层面的资本核算与劳资法律契约结构着墨较浅。'
        },
        operationalization: [
          { indicator: '逆向透明焦虑度', measurement: '骑手对系统路径估算偏差及隐性降权规则的感知不确定性' },
          { indicator: '逆向算法实践频次', measurement: '提前点击“已送达”卡点报备、外挂抢单/多平台切换频率' },
          { indicator: '非正式社群连带', measurement: '同城骑手微信群实时异常路况通报与申诉互助频次' }
        ],
        synthesisSentence:
          '然而，控制并非单向度的绝对服从。孙萍（2019）基于京沪两地的田野调查发现，在系统规则不透明引发持续焦虑的同时，骑手依托同城非正式社群与多平台切单经验发展出“逆向算法实践”，从而在技术黑箱的缝隙中重新争夺局部时间自主权 [2]。',
        initialStance: 'adopted',
        initialNotes: [
          '补充了众包骑手利用微信群进行微观互助的机制，可与陈龙的强站点控制形成维度互补。'
        ]
      },
      {
        id: 'card-rosenblat-2016',
        citationIndex: 3,
        title: 'Algorithmic Labor and Information Asymmetries（《算法霸权》代表性实证）',
        authors: 'Alex Rosenblat & Luke Stark',
        journal: 'International Journal of Communication',
        year: '2016, Vol. 10',
        pages: 'p. 3758–3784',
        coreQuestion: [
          { text: '零工平台宣称的“独立承包商自由工作”承诺，如何通过界面设计与信息黑箱转化为隐蔽的雇佣控制？' }
        ],
        theoryPerspective: [
          { text: '立足信息不对称与' },
          { text: '算法管理', conceptKey: '算法管理' },
          { text: '视角，论证去人格化的软件界面与动态激励构成了难以申诉的' },
          { text: '算法霸权', conceptKey: '算法霸权' },
          { text: '。' }
        ],
        institutionalBoundary: [
          { text: '2014–2016年北美及西欧城市网约车市场；劳动者为法律意义上的独立承包商，自带交通工具，高度原子化且不存在线下实体站点或班组长。' }
        ],
        coreFindings: [
          { text: '平台依靠盲派目的地、动态溢价“诱饵”与低星自动停权机制实现去人际化的纯粹技术控制；劳动者因缺乏共同工作空间而难以形成集体议价能力。' }
        ],
        sourceExcerpt: {
          page: 'p. 3761, p. 3774',
          quote:
            '“Through blind passenger acceptance and opaque surge predictions, the platform exercises managerial control via software design while legally framing drivers as autonomous contractors.”',
          contextNote: '方法论局限提示：基于北美网约车论坛文本与访谈，直接外推至东亚多层转包外卖体系存在显著制度错位。'
        },
        operationalization: [
          { indicator: '界面信息不对称度', measurement: '接单前目的地与预估车费隐藏比例（盲派设计）' },
          { indicator: '行为助推（Nudge）机制', measurement: '下线前“再接一单”弹窗诱导与动态溢价热力图闪烁频率' },
          { indicator: '去人际化惩戒阈值', measurement: '乘客评分低于 4.6 星后系统自动停权（Deactivation）触发线' }
        ],
        synthesisSentence:
          '对比北美零工研究可见制度边界的决定性作用：Rosenblat 与 Stark（2016）所揭示的“去人际化纯粹算法管理”高度依赖独立承包商与无实体站点的用工契约 [3]，这一机制在中国外卖专送的外包层级中必须经由线下组织中介转译。',
        initialStance: 'doubt',
        initialNotes: [
          '存疑：该文得出的“去人际化纯粹算法统治”结论仅在北美独立承包商制度下成立，不能直接解释中国专送站点的“站长+算法”双层控制。'
        ]
      }
    ],
    extraTraceRefs: {
      'ref-burawoy-1979': {
        id: 'ref-burawoy-1979',
        title: 'Manufacturing Consent: Changes in the Labor Process under Monopoly Capitalism',
        authors: 'Michael Burawoy（迈克尔·布若威）',
        journal: 'University of Chicago Press',
        year: '1979',
        pages: 'p. 51–74',
        quote:
          '“Workers participate in the game of making out not because they are coerced at every second, but because the shop-floor rules allow bounded autonomy that obscures the extraction of surplus value.”',
        contextNote: '理论源头文献：工业垄断资本主义时期芝加哥机械加工厂田野；假设存在物理车间空间与班组计件博弈缓冲带。',
        operationalization: [
          { indicator: '赶工游戏参与度', measurement: '工人自发设定高于底线定额的超产目标并形成同辈声望竞争' },
          { indicator: '车间博弈弹性', measurement: '工人对定额调整的隐蔽抵制与工具/工时保留策略' }
        ],
        initialNotes: ['作为劳动过程理论的参照基准：用于检验平台经济究竟是“重塑同意”还是“取消同意空间”。']
      },
      'ref-lee-2015': {
        id: 'ref-lee-2015',
        title: 'Working with Machines: The Impact of Algorithmic and Data-Driven Management on Human Workers',
        authors: 'Min Kyung Lee 等',
        journal: 'ACM CHI Proceedings',
        year: '2015',
        pages: 'p. 1603–1612',
        quote:
          '“Algorithmic management assigns work, evaluates performance, and nudges driver behavior at scale without human middle managers.”',
        contextNote: '概念源头文献：首次系统提出“Algorithmic Management”概念，聚焦人机交互界面如何承担派单、评估与激励职能。',
        operationalization: [
          { indicator: '算法替代管理职能比', measurement: '派单分配、绩效打分与奖惩通知由软件自动执行的比例' }
        ],
        initialNotes: ['注意该文献偏 HCI 与管理效率视角，后续被社会学拆分为“信息不对称”与“组织中介”两条路径。']
      }
    },
    tensions: [
      {
        id: 't1',
        dimension: '控制机制是否“去人际化”',
        relation: '条件性成立',
        leftClaim: {
          source: 'Rosenblat & Stark (2016)',
          targetId: 'card-rosenblat-2016',
          summary: '软件界面与盲派算法完全取代了人类工头，实现去人际化的纯粹技术治理。'
        },
        rightClaim: {
          source: '陈龙 (2020)',
          targetId: 'card-chen-2020',
          summary: '算法指令高度依赖专送站长的早会点名、排班裁量与人情调解方能稳定运行。'
        },
        boundaryExplanation:
          '北美网约车实行劳动者直连平台的“独立承包商”制度，无实体站点设置；中国外卖专送依托“平台—区域代理商—专送站点”多层转包架构，需要中层管理者承担风险兜底与考勤维稳。两种结论在各自雇佣制度边界下均条件性成立。',
        methodologyNote: '跨情境比较提示：切勿将北美纯软件控制模型无条件套用于中国组织化外包骑手。'
      },
      {
        id: 't2',
        dimension: '数字时代是否延续“赶工游戏”',
        relation: '理论修正',
        leftClaim: {
          source: 'Burawoy (1979)',
          targetId: 'ref-burawoy-1979',
          summary: '工人通过自主参与定额博弈制造同意，资方给予局部车间自主以换取超额产出。'
        },
        rightClaim: {
          source: '陈龙 (2020)',
          targetId: 'card-chen-2020',
          summary: '实时 GPS 与单向降价算法压缩了工人的博弈弹性，控制正从“制造同意”滑向刚性强制。'
        },
        boundaryExplanation:
          '陈龙并非推翻劳动过程理论，而是依据数字监控颗粒度的跃升进行理论修正：当计件单价、路线规划与奖惩阈值由后台实时动态锁定，劳动者不再拥有传统车间“隐瞒工时”的缓冲带。',
        methodologyNote: '建议在综述中明确界定“数字控制”是对经典劳动过程同意机制的边界修正而非完全替代。'
      },
      {
        id: 't3',
        dimension: '算法黑箱是否必然导致原子化顺从',
        relation: '经验反驳',
        leftClaim: {
          source: 'Rosenblat & Stark (2016)',
          targetId: 'card-rosenblat-2016',
          summary: '单向信息不对称与分散接单彻底瓦解了劳动者的集体协商与抵抗可能。'
        },
        rightClaim: {
          source: '孙萍 (2019)',
          targetId: 'card-sun-2019',
          summary: '骑手通过同城微信群情报互助、卡点报备与多平台切单开展“逆向算法实践”。'
        },
        boundaryExplanation:
          '孙萍基于京沪高密度配送空间的田野对“完全原子化”命题构成直接的经验反驳：尽管缺乏正式工会，商圈等餐聚集点与即时通讯社群依然培育出日常的集体策略共享网络。',
        methodologyNote: '空间密度变量（高密度商圈集聚 vs 北美分散郊区驾驶）是调节集体行动门槛的关键。'
      },
      {
        id: 't4',
        dimension: '平台用工的自主性悖论',
        relation: '边界限定',
        leftClaim: {
          source: '陈龙 (2020) 专送样本',
          targetId: 'card-chen-2020',
          summary: '骑手受困于固定排班与站长考勤，“自由”几乎被压缩为零。'
        },
        rightClaim: {
          source: '孙萍 (2019) 众包混合样本',
          targetId: 'card-sun-2019',
          summary: '众包骑手仍保有较高上下线切换与跨平台挑单自由。'
        },
        boundaryExplanation:
          '用工契约形态直接划定了自主性边界：专送骑手以固定在岗服从换取底薪与稳定派单优先级；众包骑手放弃底薪保障以保留时间碎片化自主权，但二者均受制于同一套后台超时惩罚函数。',
        methodologyNote: '撰写文献综述时必须严格区分“专送”与“众包”两组异质样本，不可混同讨论。'
      }
    ],
    graphNodes: [
      {
        id: 'node-burawoy',
        traceTargetId: 'ref-burawoy-1979',
        authorsYear: 'Burawoy (1979)',
        titleShort: '传统车间赶工游戏理论',
        proposition: '计件定额下工人通过主动博弈“制造同意”，从而隐蔽再生产控制秩序。',
        boundaryLabel: '工业工厂 · 物理车间与班组缓冲',
        evidenceCount: 1,
        x: 60,
        y: 80,
        kind: 'classic'
      },
      {
        id: 'node-lee',
        traceTargetId: 'ref-lee-2015',
        authorsYear: 'Lee et al. (2015)',
        titleShort: '算法管理概念奠基',
        proposition: '软件算法接管任务分配、绩效评估与实时激励等传统中层管理职能。',
        boundaryLabel: '北美早期零工 · HCI 技术架构视角',
        evidenceCount: 1,
        x: 60,
        y: 330,
        kind: 'classic'
      },
      {
        id: 'node-chen',
        traceTargetId: 'card-chen-2020',
        authorsYear: '陈龙 (2020)',
        titleShort: '数字刚性控制与站点中介',
        proposition: '算法压缩同意博弈空间，但仍需依靠专送站长的人格化规训方能落地。',
        boundaryLabel: '2018-19 北京专送 · 多层转包体系',
        evidenceCount: 2,
        x: 420,
        y: 65,
        kind: 'empirical'
      },
      {
        id: 'node-rosenblat',
        traceTargetId: 'card-rosenblat-2016',
        authorsYear: 'Rosenblat & Stark (2016)',
        titleShort: '信息不对称与《算法霸权》',
        proposition: '盲派与动态溢价实现完全去人际化的纯粹技术控制与劳动原子化。',
        boundaryLabel: '2014-16 北美网约车 · 独立承包商',
        evidenceCount: 2,
        x: 420,
        y: 345,
        kind: 'comparative'
      },
      {
        id: 'node-sun',
        traceTargetId: 'card-sun-2019',
        authorsYear: '孙萍 (2019)',
        titleShort: '逆向算法实践与微观能动性',
        proposition: '骑手通过社群情报共享、卡点报备与跨平台切单反制不透明黑箱。',
        boundaryLabel: '2017-18 京沪混合样本 · 众包/专送',
        evidenceCount: 2,
        x: 760,
        y: 205,
        kind: 'empirical'
      }
    ],
    graphEdges: [
      {
        id: 'e1',
        from: 'node-burawoy',
        to: 'node-chen',
        relation: '理论修正',
        note: '从车间“制造同意”修正为高压实时监控下的“数字刚性控制”'
      },
      {
        id: 'e2',
        from: 'node-lee',
        to: 'node-rosenblat',
        relation: '概念拆分',
        note: '将中性的“算法管理”拆分为盲派信息不对称与单向支配机制'
      },
      {
        id: 'e3',
        from: 'node-rosenblat',
        to: 'node-chen',
        relation: '条件性成立',
        note: '去人际化纯粹算法统治仅在无实体站点前提下成立；中国专送须依赖站长中介'
      },
      {
        id: 'e4',
        from: 'node-rosenblat',
        to: 'node-sun',
        relation: '经验反驳',
        note: '京沪高密度商圈催生微信群互助与逆向实践，反驳绝对原子化顺从推论'
      },
      {
        id: 'e5',
        from: 'node-chen',
        to: 'node-sun',
        relation: '边界限定',
        note: '区分全职专送（强组织约束）与众包骑手（碎片化时间套利）的自主性边界'
      },
      {
        id: 'e6',
        from: 'node-burawoy',
        to: 'node-sun',
        relation: '继承',
        note: '延续劳动者日常微观博弈传统，在算法时代转译为逆向实践'
      }
    ],
    synthesisTitle: '中国语境下的平台劳动控制：从“算法决定论”到制度中介与微观实践',
    synthesisLead:
      '本综述段落基于您在工作台标记为 [采纳观点] 的核心文献自动综合，所有学术判断均保留原始田野边界与页码溯源：'
  },
  'grassroots-governance': {
    id: 'grassroots-governance',
    title: '基层治理数字化转型',
    subtitle: '网格化技术治理、“指尖形式主义”与科层避责机制',
    zoteroCount: 8,
    taskProgress: '任务进度：制度逻辑抽取与图谱建构 (2/2 完成)',
    resumeNotice: '已载入历史课题上下文 · 上次编辑于 12月5日，保留 2 篇核心文献卡片',
    resumeTargetCardId: 'card-huang-2020',
    memoryPreferences: [
      {
        id: 'gpref-org',
        label: '组织社会学视角',
        muted: false,
        suggestedPrompt: '剖析多条线科层问责如何重塑技术工具使用'
      },
      {
        id: 'gpref-informal',
        label: '区分正式制度与非正式运作',
        muted: false,
        suggestedPrompt: '对比正式留痕考核与网格员非正式应对策略'
      },
      {
        id: 'gpref-blame',
        label: '关注考核指标与避责行为',
        muted: false,
        suggestedPrompt: '梳理“拍照留痕免责”引发的目标替代机制'
      }
    ],
    memoryReminder: {
      timeLabel: '6天前',
      text: '对“技术赋能必然减负”假设标记了存疑',
      targetCardId: 'card-huang-2020'
    },
    zoteroItems: [
      { id: 'g1', authors: '黄晓春, 嵇丽君', year: '2020', title: '技术治理的运作逻辑与基层行政负担演化', publication: '社会学研究 (4)', tag: '核心田野' },
      { id: 'g2', authors: '周雪光', year: '2017', title: '中国国家治理的制度逻辑：一个组织学研究', publication: '生活·读书·新知三联书店', tag: '奠基理论' },
      { id: 'g3', authors: '王雨磊', year: '2016', title: '数字下乡：农村精准扶贫中的技术治理', publication: '社会学研究 (6)', tag: '基层样本' },
      { id: 'g4', authors: '陈那波, 卢施羽', year: '2013', title: '“多中心工作”与基层政府的时间分配', publication: '公共行政评论', tag: '科层负担' },
      { id: 'g5', authors: '渠敬东, 周飞舟, 应星', year: '2009', title: '从总体支配到技术治理', publication: '中国社会科学 (6)', tag: '宏观脉络' },
      { id: 'g6', authors: 'Merton, R. K.', year: '1940', title: 'Bureaucratic Structure and Personality', publication: 'Social Forces', tag: '经典理论' },
      { id: 'g7', authors: '荀丽丽', year: '2021', title: '平台化政务与街道网格员的日常应对', publication: '开放时代 (2)', tag: '城市网格' },
      { id: 'g8', authors: '倪星, 王锐', year: '2017', title: '从邀功到避责：基层政府官员行为变化研究', publication: '政治学研究 (2)', tag: '避责逻辑' }
    ],
    messages: [
      {
        id: 'gm1',
        role: 'user',
        timestamp: '12月5日 16:20',
        content: '梳理“数字平台嵌入基层治理”为何常出现“技术减负预期”与“指尖留痕负担”并存的悖论。'
      },
      {
        id: 'gm2',
        role: 'agent',
        timestamp: '12月5日 16:23',
        content:
          '已从《基层治理数字化转型》Zotero 库提取核心文献，重点对比“技术工具效率论”与“科层目标替代机制”之间的制度张力与理论脉络。',
        steps: [
          {
            id: 'gs1',
            label: '检索并解析 Zotero 文献元数据',
            status: 'done',
            duration: '8 篇已索引',
            details: ['锁定城市网格员政务 App 与农村数字扶贫两类基层田野样本']
          },
          {
            id: 'gs2',
            label: '提取理论预设、操作化指标与图谱关系',
            status: 'done',
            duration: '3 个节点已对齐',
            details: ['对比“技术赋能效率预期”与默顿“目标替代”组织逻辑']
          }
        ]
      }
    ],
    cards: [
      {
        id: 'card-qu-2009',
        citationIndex: 1,
        title: '从总体支配到技术治理——基于中国30年改革经验的社会学分析',
        authors: '渠敬东、周飞舟、应星',
        journal: '《中国社会科学》',
        year: '2009年第6期',
        pages: 'p. 104–127',
        coreQuestion: [
          { text: '改革开放以来国家治理如何从政治动员型支配转向以标准化、量化指标为特征的治理体系？' }
        ],
        theoryPerspective: [
          { text: '从国家—社会关系与组织社会学出发，提出' },
          { text: '技术治理', conceptKey: '技术治理' },
          { text: '概念，强调科层制通过数字统计与项目评估实现可计算的控制。' }
        ],
        institutionalBoundary: [
          { text: '1978–2008年财政分权与项目制演进宏观背景；讨论的是广义的量化指标与项目制技术，尚早于移动互联网政务 App 全面普及期。' }
        ],
        coreFindings: [
          { text: '技术治理在提升可核查性的同时，促使基层政府将“应付上级指标评估”置于优先位置，埋下了形式化运作的结构诱因。' }
        ],
        sourceExcerpt: {
          page: 'p. 119',
          quote:
            '“当技术化治理手段成为上下级之间主要的问责依据时，基层组织便倾向于围绕‘可测量指标’重构日常工作重心。”',
          contextNote: '适用边界：偏宏观制度演化分析，对具体一线数字平台的交互设计负担未作微观展开。'
        },
        operationalization: [
          { indicator: '指标问责刚性', measurement: '上级专项资金分配与量化考核排名挂钩程度' },
          { indicator: '项目制可测性', measurement: '工作成果转化为标准化表格、档案与数字台账的比例' }
        ],
        synthesisSentence:
          '渠敬东等（2009）从国家治理转型的宏观脉络指出，量化指标与标准化核查构成现代“技术治理”的核心基石，但也促使基层组织围绕可测指标重构工作重心 [1]。',
        initialStance: 'adopted',
        initialNotes: ['为理解后续“指尖形式主义”提供了上游制度背景：App 只是把指标问责高频化、实时化了。']
      },
      {
        id: 'card-huang-2020',
        citationIndex: 2,
        title: '技术治理的运作逻辑与基层行政负担演化',
        authors: '黄晓春、嵇丽君',
        journal: '《社会学研究》',
        year: '2020年第4期',
        pages: 'p. 88–112',
        coreQuestion: [
          { text: '标榜“无纸化减负”的政务平台与移动打卡系统，为何在基层实践中被异化为新的时间消耗？' }
        ],
        theoryPerspective: [
          { text: '引入组织社会学中的' },
          { text: '目标替代', conceptKey: '目标替代' },
          { text: '与科层避责机制，剖析数字留痕如何重新分配基层网格员的注意力。' }
        ],
        institutionalBoundary: [
          { text: '2018–2019年长三角城市街道与社区网格中心田野；多部门条线独立开发政务 App 且互相缺乏数据互通的阶段。' }
        ],
        coreFindings: [
          { text: '由于多头派单与“照片留痕即免责”的考核逻辑，数字工具未减少实质协调成本，反而诱发“为留痕而巡查”的行政内卷。' }
        ],
        sourceExcerpt: {
          page: 'p. 102',
          quote:
            '“在多条线压力叠加下，移动终端的实时留痕功能被基层普遍用作‘合规避责’凭证，技术手段反而固化了重痕不重绩的目标替代。”',
          contextNote: '方法论局限：聚焦经济较发达地区高密度社区，对欠发达县域财政与人力约束下的数字化运作仍需补充。'
        },
        operationalization: [
          { indicator: '多平台重复填报度', measurement: '网格员日均同时维护的互不联通条线 App 数量' },
          { indicator: '避责留痕耗时比', measurement: '拍照定位上传工时占全部实地走访工时的比重' }
        ],
        synthesisSentence:
          '进一步落到移动政务平台情境，黄晓春与嵇丽君（2020）通过街道田野揭示，多条线独立派单与实时留痕问责诱发了基层“合规避责”式的目标替代，使数字工具反而在客观上加重了指尖负担 [2]。',
        initialStance: 'adopted',
        initialNotes: ['注意区分“技术本身失效”与“多条线科层问责结构耦合”两个解释层面。']
      }
    ],
    extraTraceRefs: {
      'ref-merton-1940': {
        id: 'ref-merton-1940',
        title: 'Bureaucratic Structure and Personality',
        authors: 'Robert K. Merton（罗伯特·默顿）',
        journal: 'Social Forces',
        year: '1940',
        pages: 'p. 560–568',
        quote:
          '“Adherence to the rules, originally conceived as a means, becomes transformed into an end-in-itself; there occurs the familiar process of displacement of goals.”',
        contextNote: '经典组织社会学理论：提出“目标替代”概念，揭示科层制规章仪式化如何取代实质绩效目标。',
        operationalization: [
          { indicator: '规则仪式化程度', measurement: '成员优先满足程序合规而非服务实质结果的决策倾向' }
        ],
        initialNotes: ['为解释“指尖留痕免责”提供了经典组织学理论支点。']
      }
    },
    tensions: [
      {
        id: 'gt1',
        dimension: '数字平台对基层工作量的净效应',
        relation: '经验反驳',
        leftClaim: {
          source: 'Merton (1940) / 效率工具预期',
          targetId: 'ref-merton-1940',
          summary: '标准化程序与数据归集预期提升科层处理效率并释放基层人力。'
        },
        rightClaim: {
          source: '黄晓春、嵇丽君 (2020)',
          targetId: 'card-huang-2020',
          summary: '跨部门数据壁垒与高频拍照留痕显著增加了前端填报与核验负担。'
        },
        boundaryExplanation:
          '当后台数据库未实现条线打通，且考核重心偏向“即时留痕免责”时，技术效率红利被重复录入与形式合规成本完全抵消。',
        methodologyNote: '综述时需区分“单一部门内部信息化”与“多条线并发派单”两种治理情境。'
      },
      {
        id: 'gt2',
        dimension: '技术治理的宏观演进延续性',
        relation: '条件性成立',
        leftClaim: {
          source: '渠敬东等 (2009)',
          targetId: 'card-qu-2009',
          summary: '技术治理体现为项目制与统计指标驱动的科层理性化。'
        },
        rightClaim: {
          source: '黄晓春、嵇丽君 (2020)',
          targetId: 'card-huang-2020',
          summary: '移动政务阶段演变为高频实时打卡与避责驱动的“平台内卷”。'
        },
        boundaryExplanation:
          '前者刻画的是前移动互联网时代的年度/季度目标考核；后者捕捉的是实时在线留痕基础设施普及后的日常微观变异，两者在各自技术代际下均条件性成立。',
        methodologyNote: '可作为综述中“技术代际更迭如何放大科层避责”的纵向线索。'
      }
    ],
    graphNodes: [
      {
        id: 'gnode-merton',
        traceTargetId: 'ref-merton-1940',
        authorsYear: 'Merton (1940)',
        titleShort: '官僚制目标替代理论',
        proposition: '科层规章由实现目标的工具异化为目的本身，催生形式合规倾向。',
        boundaryLabel: '经典科层组织 · 正式规则体系',
        evidenceCount: 1,
        x: 70,
        y: 200,
        kind: 'classic'
      },
      {
        id: 'gnode-qu',
        traceTargetId: 'card-qu-2009',
        authorsYear: '渠敬东等 (2009)',
        titleShort: '项目制与技术治理转向',
        proposition: '国家治理转向以可测指标和项目评估为核心的可计算控制体系。',
        boundaryLabel: '1978-2008 宏观财政与项目制',
        evidenceCount: 1,
        x: 410,
        y: 80,
        kind: 'empirical'
      },
      {
        id: 'gnode-huang',
        traceTargetId: 'card-huang-2020',
        authorsYear: '黄晓春、嵇丽君 (2020)',
        titleShort: '移动政务留痕与平台内卷',
        proposition: '多条线独立 App 与实时拍照免责将技术减负转化为高频指尖负担。',
        boundaryLabel: '2018-19 长三角街道网格中心',
        evidenceCount: 2,
        x: 730,
        y: 200,
        kind: 'empirical'
      }
    ],
    graphEdges: [
      {
        id: 'ge1',
        from: 'gnode-merton',
        to: 'gnode-huang',
        relation: '继承',
        note: '将经典“目标替代”逻辑延伸至移动互联网多条线政务 App 场景'
      },
      {
        id: 'ge2',
        from: 'gnode-qu',
        to: 'gnode-huang',
        relation: '条件性成立',
        note: '移动终端普及后，宏观指标考核高频化为实时打卡避责'
      }
    ],
    synthesisTitle: '基层数字治理的悖论：技术理性预期与科层避责逻辑的耦合',
    synthesisLead:
      '本综述段落基于您在工作台标记为 [采纳观点] 的核心文献自动综合，所有学术判断均保留原始田野边界与页码溯源：'
  }
};
