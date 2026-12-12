export type CardStance = 'neutral' | 'adopted' | 'tension';

export type TensionRelation = '条件性成立' | '理论修正' | '经验反驳' | '边界限定';

export type GraphRelationType =
  | '提出概念'
  | '继承'
  | '理论修正'
  | '经验反驳'
  | '概念拆分'
  | '条件性成立';

export type ReviewTypology = 'genealogy' | 'tension' | 'method' | 'gap';

export type ExplanationPathId = 'path-tech' | 'path-org' | 'path-resist';

export interface SubQuestionItem {
  id: string;
  code: string;
  label: string;
  focusHint: string;
  humanEdited?: boolean;
}

export interface TextSegment {
  text: string;
  conceptKey?: string;
}

export interface BasisOfDiscussion {
  field: string;
  method: string;
  theory: string;
  coreConcept: string;
  shortLabel: string;
}

export interface OperationalizationMetric {
  indicator: string;
  measurement: string;
}

export interface WikiEntry {
  id: string;
  term: string;
  englishName: string;
  origin: string;
  scholars: string;
  definition: string;
  operationalizationSummary: string;
  relevance: string;
  linkedSourceTitle: string;
  savedAt: string;
  subQuestions: string[];
  graphPosition?: { x: number; y: number };
  humanEdited?: boolean;
}

export interface LiteratureCard {
  id: string;
  citationIndex: number;
  title: string;
  authors: string;
  authorsYearShort: string;
  journal: string;
  year: string;
  pages: string;
  explanationPath: ExplanationPathId;
  subQuestions: string[];
  oneLineAnswer: string;
  crossContextWarning?: string;
  graphNodeId: string;
  basis: BasisOfDiscussion;
  coreQuestion: TextSegment[];
  theoryPerspective: TextSegment[];
  institutionalBoundary: TextSegment[];
  coreFindings: TextSegment[];
  sourceExcerpt: {
    page: string;
    precisePage?: string;
    quote: string;
    highlightPhrases?: string[];
    quoteTranslation?: string;
    contextNote: string;
  };
  operationalization: OperationalizationMetric[];
  synthesisSentence: string;
  initialStance: CardStance;
  initialNotes: string[];
  humanEdited?: boolean;
}

export interface ReferenceTraceItem {
  id: string;
  title: string;
  authors: string;
  authorsYearShort: string;
  journal: string;
  year: string;
  pages: string;
  precisePage?: string;
  basis: BasisOfDiscussion;
  quote: string;
  highlightPhrases?: string[];
  quoteTranslation?: string;
  defaultClaim?: string;
  contextNote: string;
  operationalization: OperationalizationMetric[];
  initialNotes: string[];
  humanEdited?: boolean;
}

export interface LiteratureGraphNode {
  id: string;
  traceTargetId: string;
  authorsYear: string;
  titleShort: string;
  proposition: string;
  basis: BasisOfDiscussion;
  subQuestions: string[];
  x: number;
  y: number;
  humanEdited?: boolean;
}

export interface HeteroGraphEdge {
  id: string;
  fromType: 'question' | 'literature' | 'concept';
  fromId: string;
  toType: 'literature' | 'concept';
  toId: string;
  relation: GraphRelationType;
  basisMicroNote: string;
  focusCategory: 'backbone' | 'conflict' | 'both';
  humanEdited?: boolean;
}

export interface TensionRow {
  id: string;
  dimension: string;
  relation: TensionRelation;
  leftSource: string;
  leftTargetId: string;
  leftSummary: string;
  rightSource: string;
  rightTargetId: string;
  rightSummary: string;
  boundaryExplanation: string;
  methodologyNote: string;
  humanEdited?: boolean;
}

export interface ExplanationPathGroup {
  id: ExplanationPathId;
  code: string;
  title: string;
  subtitle: string;
}

export interface AgentLensItem {
  id: string;
  label: string;
  prompt: string;
  replySummary: string;
  depositCardTitle: string;
  depositCardAnswer: string;
  depositConceptTerm: string;
  depositConceptDef: string;
}

export interface ExecutionStep {
  id: string;
  label: string;
  status: 'done';
  meta: string;
  details: string[];
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'agent';
  timestamp: string;
  content: string;
  isSyncNotice?: boolean;
  steps?: ExecutionStep[];
  depositable?: {
    cardTitle: string;
    cardAnswer: string;
    conceptTerm: string;
    conceptDef: string;
    depositedToCard?: boolean;
    depositedToGraph?: boolean;
  };
}

export interface TimelineActivity {
  id: string;
  timeLabel: string;
  actionText: string;
  detail: string;
  targetView: 'panorama' | 'graph' | 'matrix' | 'synthesis';
  targetCardId?: string;
  topicTitle?: string;
  targetTopicId?: string;
  threadTitle?: string;
  targetThreadId?: string;
}

export interface ResearchThread {
  id: string;
  topicId: string | null;
  mountedCollectionId?: string | null;
  title: string;
  updatedAt: string;
  isAutoTitled?: boolean;
  messages: AgentMessage[];
}

export interface TopicConfig {
  id: string;
  title: string;
  defaultQuestion: string;
  defaultScope: string;
  collectionName: string;
  paperCount: number;
}

export interface CollectionExtraPaper {
  id: string;
  title: string;
  authorsYearShort: string;
  journal: string;
  year: string;
  field: string;
  method: string;
  theory: string;
  oneLineSummary: string;
  traceTargetId?: string;
}

export interface CollectionAlbum {
  id: string;
  name: string;
  scope: 'private' | 'shared';
  ownerLabel?: string;
  description: string;
  paperCount: number;
  updatedAt: string;
  linkedTopicId: string;
  linkedTopicTitle: string;
  cardIds: string[];
  extraPapers: CollectionExtraPaper[];
}

export interface ColdStartStarter {
  id: string;
  iconType: 'compass' | 'scale' | 'pen';
  title: string;
  description: string;
  autoThreadTitle: string;
  userPrompt: string;
  agentReply: string;
  stepLabel: string;
  stepMeta: string;
  stepDetails: string[];
  depositable: {
    cardTitle: string;
    cardAnswer: string;
    conceptTerm: string;
    conceptDef: string;
  };
}

export interface FollowedSchoolUpdate {
  id: string;
  school: string;
  scholars: string;
  latestFocus: string;
  recentPaper: string;
  updatedAt: string;
}

export const INITIAL_CORE_QUESTION =
  '数字平台中的算法控制如何重塑零工劳动者的自主性与同意制造？';

export const CORE_QUESTION_SCOPE =
  '研究边界：聚焦中国外卖专送/众包骑手与北美网约车零工的跨制度比较';

export const SUB_QUESTIONS: SubQuestionItem[] = [
  {
    id: 'all',
    code: '全部',
    label: '全部子问题',
    focusHint: '全景呈现所有解释路径对中心研究问题的回应'
  },
  {
    id: 'q1',
    code: 'Q1',
    label: 'Q1: 控制机制是否去人际化？',
    focusHint: '聚焦软件界面替代工头 vs 专送站长组织中介的交锋'
  },
  {
    id: 'q2',
    code: 'Q2',
    label: 'Q2: 数字时代是否延续赶工游戏？',
    focusHint: '检验布若威车间“制造同意”预设在实时算法监控下的修正'
  },
  {
    id: 'q3',
    code: 'Q3',
    label: 'Q3: 算法黑箱是否必然导致原子化？',
    focusHint: '考察微弱反抗、社群互助与计算模拟的效度边界'
  }
];

export const EXPLANATION_PATHS: ExplanationPathGroup[] = [
  {
    id: 'path-tech',
    code: '路径 A',
    title: '纯粹技术治理派',
    subtitle: '主张算法界面、盲派调度与动态定价取代人类管理，形成单向技术支配'
  },
  {
    id: 'path-org',
    code: '路径 B',
    title: '组织与人情中介派',
    subtitle: '强调算法必须嵌入本土多层转包与站点人际规训方能落地，修正经典同意机制'
  },
  {
    id: 'path-resist',
    code: '路径 C',
    title: '日常抵抗与方法反思派',
    subtitle: '揭示骑手借助非正式社群展开逆向实践，并检视计算模拟的本土效度盲区'
  }
];

export const GRAPH_RELATION_STYLE: Record<
  GraphRelationType,
  { stroke: string; badgeClass: string; textHex: string; dashed?: boolean }
> = {
  提出概念: {
    stroke: '#D97706',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    textHex: '#B45309'
  },
  继承: {
    stroke: '#059669',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    textHex: '#047857'
  },
  理论修正: {
    stroke: '#0284C7',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-700',
    textHex: '#0369A1'
  },
  经验反驳: {
    stroke: '#DC2626',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
    textHex: '#BE123C'
  },
  概念拆分: {
    stroke: '#7C3AED',
    badgeClass: 'border-violet-200 bg-violet-50 text-violet-700',
    textHex: '#6D28D9'
  },
  条件性成立: {
    stroke: '#4F46E5',
    badgeClass: 'border-indigo-200 bg-[#EEF2FF] text-[#4F46E5]',
    textHex: '#4F46E5',
    dashed: true
  }
};

export const CONCEPT_GLOSSARY: Record<string, Omit<WikiEntry, 'id' | 'savedAt'>> = {
  赶工游戏: {
    term: '赶工游戏',
    englishName: 'Making Out',
    origin: '《制造同意》(Manufacturing Consent, 1979)',
    scholars: 'Michael Burawoy（迈克尔·布若威）',
    definition:
      '从工业车间计件博弈演化为平台积分冲单对照基石：工人主动参与超额竞赛，在表面自由中再生产控制秩序。',
    operationalizationSummary: '测量维度：计件冲单奖励参与率 / 超时扣款刚性 / 工时保留空间',
    relevance: '检验数字平台是延续“制造同意”还是转向刚性技术强制。',
    linkedSourceTitle: 'Burawoy (1979) -> 陈龙 (2020)',
    subQuestions: ['q2'],
    graphPosition: { x: 425, y: 185 }
  },
  去人际化控制: {
    term: '去人际化控制',
    englishName: 'Depersonalized Control',
    origin: 'Algorithmic Labor (2016) 与中国专送田野对话',
    scholars: 'Rosenblat & Stark；陈龙',
    definition:
      '核心争论构念：北美研究假定软件界面完全替代工头，中国专送田野证明站长人格化规训仍与算法并存。',
    operationalizationSummary: '测量维度：盲派比例 / 动态溢价诱导频次 / 站长早会与排班裁量权重',
    relevance: '区分北美独立承包商与东亚多层转包制度边界的中心枢纽。',
    linkedSourceTitle: 'Rosenblat & Stark (2016) vs 陈龙 (2020)',
    subQuestions: ['q1'],
    graphPosition: { x: 85, y: 215 }
  },
  逆向算法实践: {
    term: '逆向算法实践',
    englishName: 'Reverse Algorithmic Practice',
    origin: '《“算法逻辑”下的数字劳动》(2019)',
    scholars: '孙萍（《思想战线》）',
    definition:
      '面对单向“逆向透明”黑箱时，骑手借卡点报备、微信群共享路况与跨平台切单争夺微观自主权。',
    operationalizationSummary: '测量维度：卡点提前报备频次 / 微信群路况互助密度 / 切单套利比',
    relevance: '反驳“算法必然导致绝对原子化顺从”的关键经验构念。',
    linkedSourceTitle: '孙萍 (2019)《“算法逻辑”下的数字劳动》',
    subQuestions: ['q3'],
    graphPosition: { x: 765, y: 215 }
  },
  制度边界: {
    term: '制度边界',
    englishName: 'Institutional Boundary',
    origin: '比较组织社会学与平台劳动研究',
    scholars: '陈龙；Wood et al.；周雪光',
    definition:
      '决定实证机制成立的特定用工契约、多层转包架构与线下站点前提；跨出边界需重新校准结论。',
    operationalizationSummary: '测量维度：用工契约类型（独立承包商 vs 专送外包）/ 实体站点有无',
    relevance: '防止跨文化外推失真。',
    linkedSourceTitle: 'Rosenblat & Stark (2016) / 陈龙 (2020)',
    subQuestions: ['q1', 'q2', 'q3']
  },
  数字控制: {
    term: '数字控制',
    englishName: 'Digital Control',
    origin: '《“数字控制”下的劳动秩序》(2020)',
    scholars: '陈龙（《社会学研究》）',
    definition:
      '依托移动终端、GPS 轨迹与实时派单构建的全时化、刚性化劳动控制体系，需站点组织中介协同落地。',
    operationalizationSummary: '测量维度：超时扣款梯度 / 自动派单拒单惩罚 / 差评扣分权重',
    relevance: '修正布若威工业车间理论，指出同意空间被数字监控压低。',
    linkedSourceTitle: '陈龙 (2020)',
    subQuestions: ['q1', 'q2']
  },
  大语言模型社会模拟: {
    term: '大语言模型社会模拟',
    englishName: 'LLM-Based Social Simulation',
    origin: '《计算社科(大语言模型)》(2025)',
    scholars: '张某 等',
    definition:
      '利用大语言模型扮演异质行动者进行反事实推演，但面临忽略身体风险与人情的“硅基同质化偏误”。',
    operationalizationSummary: '测量维度：模拟退出率与田野真实留存率偏差 / 制度约束编码率',
    relevance: '提醒计算模拟需与参与式田野边界严格校准。',
    linkedSourceTitle: '张某 等 (2025)',
    subQuestions: ['q3']
  }
};

export const INITIAL_WIKI_ENTRIES: WikiEntry[] = [
  { id: 'w-1', ...CONCEPT_GLOSSARY['赶工游戏'], savedAt: '2天前' },
  { id: 'w-2', ...CONCEPT_GLOSSARY['去人际化控制'], savedAt: '昨天' },
  { id: 'w-3', ...CONCEPT_GLOSSARY['逆向算法实践'], savedAt: '3天前' },
  { id: 'w-4', ...CONCEPT_GLOSSARY['制度边界'], savedAt: '昨天' },
  { id: 'w-5', ...CONCEPT_GLOSSARY['数字控制'], savedAt: '3天前' }
];

export const LITERATURE_CARDS: LiteratureCard[] = [
  {
    id: 'card-rosenblat-2016',
    citationIndex: 1,
    title: 'Algorithmic Labor and Information Asymmetries（《算法霸权》实证基准）',
    authors: 'Alex Rosenblat & Luke Stark',
    authorsYearShort: 'Rosenblat & Stark, 2016',
    journal: 'International Journal of Communication',
    year: '2016, Vol. 10',
    pages: 'p. 3758–3784',
    explanationPath: 'path-tech',
    subQuestions: ['q1', 'q3'],
    graphNodeId: 'lit-rosenblat',
    oneLineAnswer:
      '平台通过盲派界面、动态溢价“诱饵”与低星自动停权实现了去人际化的纯粹软件控制，零工在信息不对称下呈原子化顺从。',
    crossContextWarning: '⚠️ 不可无条件外推至中国专送骑手：北美样本无实体站点与多层代理商转包结构。',
    basis: {
      field: '2014-16 北美网约车市场',
      method: '数字民族志 / 论坛文本分析',
      theory: '信息不对称与算法管理',
      coreConcept: '去人际化控制',
      shortLabel: '北美网约车·数字民族志'
    },
    coreQuestion: [
      { text: '零工平台宣称的“独立承包商自由工作”如何通过软件界面与动态激励转化为隐蔽控制？' }
    ],
    theoryPerspective: [
      { text: '立足信息不对称视角，论证盲派调度与动态定价构成了不可申诉的' },
      { text: '去人际化控制', conceptKey: '去人际化控制' },
      { text: '。' }
    ],
    institutionalBoundary: [
      { text: '北美独立承包商制度，无实体站点或班组长，属于典型的跨语境' },
      { text: '制度边界', conceptKey: '制度边界' },
      { text: '样本。' }
    ],
    coreFindings: [
      { text: '软件界面取代中层人类管理者，劳动者高度原子化且议价能力被系统剥夺。' }
    ],
    sourceExcerpt: {
      page: 'p. 3761, p. 3774',
      precisePage: 'p. 3761',
      quote:
        '“Through blind passenger acceptance and opaque surge predictions, the platform exercises managerial control via software design while legally framing drivers as autonomous contractors.”',
      highlightPhrases: [
        'blind passenger acceptance',
        'managerial control via software design',
        'autonomous contractors'
      ],
      quoteTranslation:
        '中文意译：平台通过盲派接单设计与不透明的动态溢价预测，在法律上将司机界定为独立承包商的同时，借助软件界面架构行使实质性的管理控制。',
      contextNote: '方法论局限：基于北美独立承包商制度，外推至中国专送外包体系存在制度错位。'
    },
    operationalization: [
      { indicator: '界面信息不对称度', measurement: '接单前目的地与预估车费隐藏比例（盲派设计）' },
      { indicator: '行为助推（Nudge）机制', measurement: '下线前“再接一单”弹窗诱导频率' },
      { indicator: '去人际化惩戒阈值', measurement: '评分低于 4.6 星后系统自动停权触发线' }
    ],
    synthesisSentence:
      'Rosenblat 与 Stark（2016）基于北美网约车研究指出，平台通过盲派调度与动态激励构建了去人际化控制，但在独立承包商之外的用工体制中存在适用边界 [1]。',
    initialStance: 'tension',
    initialNotes: ['制度边界存疑：北美去人际化模型无法解释中国专送站长的人格化规训。']
  },
  {
    id: 'card-chen-2020',
    citationIndex: 2,
    title: '“数字控制”下的劳动秩序——外卖骑手的劳动控制研究',
    authors: '陈龙',
    authorsYearShort: '陈龙, 2020',
    journal: '《社会学研究》',
    year: '2020年第6期',
    pages: 'p. 113–135',
    explanationPath: 'path-org',
    subQuestions: ['q1', 'q2'],
    graphNodeId: 'lit-chen',
    oneLineAnswer:
      '算法实时监控压缩了车间“赶工游戏”的同意空间，形成刚性“数字控制”，但算法落地仍高度依赖专送站长的人格化组织中介。',
    basis: {
      field: '2018-20 北京专送站点',
      method: '参与式观察 / 骑手民族志',
      theory: '劳动过程理论',
      coreConcept: '数字控制',
      shortLabel: '北京专送站点·参与式观察'
    },
    coreQuestion: [
      { text: '去工厂化与灵活用工背景下，平台经济如何通过数字技术重建严密的车间级劳动控制秩序？' }
    ],
    theoryPerspective: [
      { text: '修正布若威' },
      { text: '赶工游戏', conceptKey: '赶工游戏' },
      { text: '同意预设，提出高颗粒度监控下的' },
      { text: '数字控制', conceptKey: '数字控制' },
      { text: '。' }
    ],
    institutionalBoundary: [
      { text: '北京专送站点参与式入职田野；嵌入“平台—区域代理商—专送站点”多层转包' },
      { text: '制度边界', conceptKey: '制度边界' },
      { text: '。' }
    ],
    coreFindings: [
      { text: '站长早会训话、排班裁量与线下罚扣仍是算法指令转化为出勤秩序的必要组织中介。' }
    ],
    sourceExcerpt: {
      page: 'p. 118, p. 129',
      precisePage: 'p. 118',
      quote:
        '“平台通过数字系统完成了派单权与定价权的绝对集中，但算法指令最终仍须经由专送站点的早会点名、站长扣罚与同辈竞争压力才能转化为稳定的出勤秩序。”',
      highlightPhrases: [
        '派单权与定价权的绝对集中',
        '早会点名、站长扣罚',
        '稳定的出勤秩序'
      ],
      quoteTranslation:
        '核心要义：后端算法完成了派单与定价集中化，但指令落地中国专送场景仍须倚赖站长的人格化规训与站点组织中介。',
      contextNote: '方法论局限：样本集中于北京全职专送站点，对纯众包松散骑手覆盖有限。'
    },
    operationalization: [
      { indicator: '数字刚性控制强度', measurement: '超时扣款梯度、系统自动派单拒单惩罚次数' },
      { indicator: '线下组织中介权重', measurement: '站点早会点名频率、站长请假审批与排班裁量权' },
      { indicator: '受控自主性边界', measurement: '高峰跨区调配自由度与订单顺路组合微调空间' }
    ],
    synthesisSentence:
      '陈龙（2020）通过北京专送站点的参与式观察指出，实时位置追踪与超时扣罚压缩了同意制造弹性，使控制转向“数字控制”，且需依托站长人格化规训方能落地 [2]。',
    initialStance: 'adopted',
    initialNotes: ['打破“算法自动统治”迷思，证明中国专送体系中线下站长仍是核心组织中介。']
  },
  {
    id: 'card-sun-2019',
    citationIndex: 3,
    title: '“算法逻辑”下的数字劳动：一项对平台经济下外卖送餐员的研究',
    authors: '孙萍',
    authorsYearShort: '孙萍, 2019',
    journal: '《思想战线》',
    year: '2019年第6期',
    pages: 'p. 50–57',
    explanationPath: 'path-resist',
    subQuestions: ['q3'],
    graphNodeId: 'lit-sun',
    oneLineAnswer:
      '骑手并非原子化被动客体，而是通过同城微信群情报互助、卡点报备与跨平台切单开展“逆向算法实践”，争夺局部时间自主权。',
    basis: {
      field: '2017-18 京沪众包/专送混样',
      method: '深度访谈 / 数字田野',
      theory: 'STS 与行动者网络 (ANT)',
      coreConcept: '逆向算法实践',
      shortLabel: '京沪混样·深度访谈'
    },
    coreQuestion: [
      { text: '算法作为非人技术行动者，如何重塑外卖骑手的日常时间感知、情感劳动与微观抵抗？' }
    ],
    theoryPerspective: [
      { text: '采用 STS 与 ANT 认识论，聚焦人机博弈中涌现的' },
      { text: '逆向算法实践', conceptKey: '逆向算法实践' },
      { text: '。' }
    ],
    institutionalBoundary: [
      { text: '京沪两地美团与饿了么混合样本（含众包与专送）；处于补贴退坡转型窗口期。' }
    ],
    coreFindings: [
      { text: '算法制造“逆向透明”焦虑，骑手则借非正式社群互助与经验试探消解部分技术垄断。' }
    ],
    sourceExcerpt: {
      page: 'p. 54–55',
      precisePage: 'p. 54',
      quote:
        '“骑手在日常配送中并非单向承受算法压力，而是通过卡点报备、经验试探与非正式社群互助，持续开展针对系统规则的‘逆向算法实践’。”',
      highlightPhrases: ['卡点报备、经验试探', '非正式社群互助', '逆向算法实践'],
      quoteTranslation:
        '核心要义：骑手在等餐聚点与同城微信群中发展出高度组织化的情报共享与跨平台切单策略，反制算法黑箱焦虑。',
      contextNote: '方法论局限：侧重微观能动性与情感叙事，对代理商层面的资本核算着墨较浅。'
    },
    operationalization: [
      { indicator: '逆向透明焦虑度', measurement: '骑手对系统路径估算偏差与降权黑箱的感知不确定性' },
      { indicator: '逆向算法实践频次', measurement: '卡点提前报备与多平台切换抢单频率' },
      { indicator: '非正式社群连带', measurement: '同城骑手微信群实时异常路况通报频次' }
    ],
    synthesisSentence:
      '孙萍（2019）基于京沪田野调查对绝对原子化命题作出经验反驳，表明骑手依托非正式社群与多平台切单经验发展出“逆向算法实践”，重夺时间自主权 [3]。',
    initialStance: 'adopted',
    initialNotes: ['补充众包骑手微观互助机制，可与陈龙的强站点组织控制形成对比。']
  },
  {
    id: 'card-zhang-2025',
    citationIndex: 4,
    title: '计算社科(大语言模型): 2025_张——大语言模型驱动的社会科学模拟与方法论反思',
    authors: '张某 等',
    authorsYearShort: '张某 等, 2025',
    journal: '《社会学评论》（计算社科专刊）',
    year: '2025年第2期',
    pages: 'p. 34–52',
    explanationPath: 'path-resist',
    subQuestions: ['q2', 'q3'],
    graphNodeId: 'lit-zhang',
    oneLineAnswer:
      'LLM 多智能体可辅助推演派单规则变更下的群体响应，但若未编码本土转包约束与身体极限，会出现“理性过度拟合”的硅基偏误。',
    crossContextWarning: '⚠️ 方法论局限：未经本土田野参数校准的 LLM 模拟不可直接替代真实劳工样本。',
    basis: {
      field: '2024-25 跨语料仿真环境',
      method: '多智能体仿真 / 基准测试',
      theory: '计算社会科学范式反思',
      coreConcept: '大语言模型社会模拟',
      shortLabel: '跨语料仿真·多智能体基准'
    },
    coreQuestion: [
      { text: '大语言模型能否作为可靠的方法论工具，用以模拟平台劳动者在算法规则变更下的群体策略演化？' }
    ],
    theoryPerspective: [
      { text: '评估' },
      { text: '大语言模型社会模拟', conceptKey: '大语言模型社会模拟' },
      { text: '在规则反事实推演中的效度边界。' }
    ],
    institutionalBoundary: [
      { text: '受限于基座模型训练语料的西方中心主义偏误，需结合本土田野' },
      { text: '制度边界', conceptKey: '制度边界' },
      { text: '校准。' }
    ],
    coreFindings: [
      { text: '模型在静态博弈复现上准确，但在涉及身体疲惫、人情面子与社群互助时显著失真。' }
    ],
    sourceExcerpt: {
      page: 'p. 45',
      precisePage: 'p. 45',
      quote:
        '“若未将本土多层转包约束与身体风险感知编码入提示词环境，大语言模型模拟往往会高估劳动者的纯经济理性退出率。”',
      highlightPhrases: ['本土多层转包约束', '身体风险感知', '纯经济理性退出率'],
      quoteTranslation:
        '核心要义：大语言模型社会模拟容易陷入西方中心主义与纯经济理性预设，必须依托本土田野制度边界变量加以校准。',
      contextNote: '方法论警示：LLM 模拟仅可作为田野假说生成辅助，不可替代质性观察证据。'
    },
    operationalization: [
      { indicator: '硅基同质化偏误', measurement: 'LLM 模拟群体方差与真实田野骑手策略分布方差之偏差' },
      { indicator: '制度约束编码率', measurement: '站点考勤扣款与人情变量在提示词中的参数占比' }
    ],
    synthesisSentence:
      '在方法论层面，张某等（2025）指出大语言模型社会模拟若缺乏本土制度边界校准，易产生忽略身体风险与组织人情的“硅基偏误” [4]。',
    initialStance: 'adopted',
    initialNotes: ['可作为综述“研究方法展望”部分的严谨收束论据，强调田野与计算模拟结合。']
  }
];

export const EXTRA_TRACE_REFS: Record<string, ReferenceTraceItem> = {
  'ref-burawoy-1979': {
    id: 'ref-burawoy-1979',
    title: 'Manufacturing Consent: Changes in the Labor Process under Monopoly Capitalism',
    authors: 'Michael Burawoy',
    authorsYearShort: 'Burawoy, 1979',
    journal: 'University of Chicago Press',
    year: '1979',
    pages: 'p. 51–74',
    precisePage: 'p. 64',
    basis: {
      field: '1974–75 芝加哥机械加工厂',
      method: '车间民族志 / 参与式观察',
      theory: '新马克思主义劳动过程理论',
      coreConcept: '赶工游戏',
      shortLabel: '芝加哥机械厂·车间民族志'
    },
    quote:
      '“Workers participate in the game of making out not because they are coerced at every second, but because the shop-floor rules allow bounded autonomy that obscures the extraction of surplus value.”',
    highlightPhrases: [
      'bounded autonomy',
      'obscures the extraction of surplus value'
    ],
    quoteTranslation:
      '中文意译：工人参与“赶工游戏”并非因为每时每刻受到直接强制，而是车间规则保留了有限的自主弹性，从而在超额竞赛中掩盖了剩余价值的榨取。',
    defaultClaim:
      '只要管理方在定额博弈中让渡有限的车间自主权，工人便会通过主动参与超额竞赛“制造同意”，从而在表面自由中再生产剩余价值控制秩序。',
    contextNote: '理论源头基石：存在物理车间空间与班组计件缓冲带，外推至算法平台需重新校准。',
    operationalization: [
      { indicator: '赶工游戏参与度', measurement: '工人自发设定超额产出目标并形成同辈声望竞争' },
      { indicator: '车间博弈弹性', measurement: '工人对定额调整的隐蔽抵制与工时保留策略' }
    ],
    initialNotes: ['作为劳动过程理论的参照基准：用于检验平台经济究竟是“重塑同意”还是“取消同意空间”。']
  }
};

// Radial Gravity Graph Nodes: Question Center at top (x: 425, y: 24), Concept Anchors in middle ring, Literature Nodes radiating around!
export const INITIAL_LIT_GRAPH_NODES: LiteratureGraphNode[] = [
  {
    id: 'lit-rosenblat',
    traceTargetId: 'card-rosenblat-2016',
    authorsYear: 'Rosenblat & Stark (2016)',
    titleShort: '软件界面不对称与算法霸权',
    proposition: '盲派调度与动态溢价完全取代人类工头，零工呈现原子化顺从。',
    basis: {
      field: '2014-16 北美网约车',
      method: '数字民族志',
      theory: '信息不对称视角',
      coreConcept: '去人际化控制',
      shortLabel: '北美网约车·数字民族志'
    },
    subQuestions: ['q1', 'q3'],
    x: 45,
    y: 425
  },
  {
    id: 'lit-burawoy',
    traceTargetId: 'ref-burawoy-1979',
    authorsYear: 'Burawoy (1979)',
    titleShort: '传统车间“制造同意”理论',
    proposition: '计件定额下工人主动参与“赶工游戏”，在局部自主中再生产控制。',
    basis: {
      field: '1974-75 芝加哥机械厂',
      method: '车间民族志',
      theory: '劳动过程理论',
      coreConcept: '赶工游戏',
      shortLabel: '芝加哥机械厂·车间民族志'
    },
    subQuestions: ['q2'],
    x: 345,
    y: 425
  },
  {
    id: 'lit-chen',
    traceTargetId: 'card-chen-2020',
    authorsYear: '陈龙 (2020)',
    titleShort: '数字刚性控制与站长中介',
    proposition: '实时监控压缩车间同意弹性，但仍需依靠专送站长人格化规训落地。',
    basis: {
      field: '2018-20 北京专送站点',
      method: '参与式观察',
      theory: '劳动过程理论',
      coreConcept: '数字控制',
      shortLabel: '北京专送站点·参与式观察'
    },
    subQuestions: ['q1', 'q2'],
    x: 645,
    y: 425
  },
  {
    id: 'lit-sun',
    traceTargetId: 'card-sun-2019',
    authorsYear: '孙萍 (2019)',
    titleShort: '算法逻辑下的微观抵抗',
    proposition: '骑手借微信群情报共享与卡点报备形成非正式反制，并非原子化顺从。',
    basis: {
      field: '2017-18 京沪混样',
      method: '深度访谈 / ANT',
      theory: 'STS 行动者网络',
      coreConcept: '逆向算法实践',
      shortLabel: '京沪混样·深度访谈'
    },
    subQuestions: ['q3'],
    x: 940,
    y: 425
  }
];

export const INITIAL_HETERO_EDGES: HeteroGraphEdge[] = [
  {
    id: 'he-q1',
    fromType: 'question',
    fromId: 'core-question',
    toType: 'concept',
    toId: 'w-2',
    relation: '概念拆分',
    basisMicroNote: '子问题 Q1：控制是否去人际化？',
    focusCategory: 'conflict'
  },
  {
    id: 'he-q2',
    fromType: 'question',
    fromId: 'core-question',
    toType: 'concept',
    toId: 'w-1',
    relation: '继承',
    basisMicroNote: '子问题 Q2：同意制造机制是否延续？',
    focusCategory: 'backbone'
  },
  {
    id: 'he-q3',
    fromType: 'question',
    fromId: 'core-question',
    toType: 'concept',
    toId: 'w-3',
    relation: '概念拆分',
    basisMicroNote: '子问题 Q3：黑箱下自主空间如何重组？',
    focusCategory: 'backbone'
  },
  {
    id: 'he-1',
    fromType: 'literature',
    fromId: 'lit-rosenblat',
    toType: 'concept',
    toId: 'w-2',
    relation: '提出概念',
    basisMicroNote: '基于北美独立承包商软件界面分析',
    focusCategory: 'both'
  },
  {
    id: 'he-2',
    fromType: 'literature',
    fromId: 'lit-burawoy',
    toType: 'concept',
    toId: 'w-1',
    relation: '提出概念',
    basisMicroNote: '基于 1970s 机械厂计件车间民族志',
    focusCategory: 'backbone'
  },
  {
    id: 'he-3',
    fromType: 'concept',
    fromId: 'w-1',
    toType: 'literature',
    toId: 'lit-chen',
    relation: '理论修正',
    basisMicroNote: '基于经验场域从工厂转向实时平台',
    focusCategory: 'backbone'
  },
  {
    id: 'he-4',
    fromType: 'concept',
    fromId: 'w-2',
    toType: 'literature',
    toId: 'lit-chen',
    relation: '条件性成立',
    basisMicroNote: '受限于中国专送站点多层转包人情中介',
    focusCategory: 'conflict'
  },
  {
    id: 'he-5',
    fromType: 'literature',
    fromId: 'lit-sun',
    toType: 'concept',
    toId: 'w-3',
    relation: '提出概念',
    basisMicroNote: '基于 ANT 视角下的骑手日常试探策略',
    focusCategory: 'backbone'
  },
  {
    id: 'he-6',
    fromType: 'literature',
    fromId: 'lit-rosenblat',
    toType: 'literature',
    toId: 'lit-sun',
    relation: '经验反驳',
    basisMicroNote: '基于京沪高密度商圈社群互助变量',
    focusCategory: 'conflict'
  }
];

export const TENSION_MATRIX: TensionRow[] = [
  {
    id: 't1',
    dimension: 'Q1: 控制机制是否“去人际化”',
    relation: '条件性成立',
    leftSource: 'Rosenblat & Stark (2016)',
    leftTargetId: 'card-rosenblat-2016',
    leftSummary: '软件界面与盲派算法完全取代人类工头，实现去人际化的纯粹技术控制。',
    rightSource: '陈龙 (2020)',
    rightTargetId: 'card-chen-2020',
    rightSummary: '算法指令高度依赖专送站长的早会点名、排班裁量与人情调解方能落地。',
    boundaryExplanation:
      '北美网约车实行直连平台的独立承包商制度，无实体站点；中国外卖专送依托多层代理商转包，需要站长承担考勤维稳与风险兜底。两项结论在各自雇佣制度边界下均成立。',
    methodologyNote: '跨文化比较时需把“是否存在线下站点组织中介”作为前置控制变量。'
  },
  {
    id: 't2',
    dimension: 'Q2: 数字时代是否延续“赶工游戏”',
    relation: '理论修正',
    leftSource: 'Burawoy (1979)',
    leftTargetId: 'ref-burawoy-1979',
    leftSummary: '工人通过自主参与定额博弈“制造同意”，资方给予局部车间自主空间。',
    rightSource: '陈龙 (2020)',
    rightTargetId: 'card-chen-2020',
    rightSummary: '实时 GPS 与单向降价算法压缩了工人的博弈弹性，控制转向刚性强制。',
    boundaryExplanation:
      '陈龙并非推翻劳动过程理论，而是依据数字监控颗粒度跃升做出理论修正：当定价与惩罚阈值由后台实时锁定，传统车间“隐瞒工时”的缓冲带大幅收窄。',
    methodologyNote: '综述中应界定“数字控制”是对经典同意机制的边界修正而非全面否定。'
  },
  {
    id: 't3',
    dimension: 'Q3: 算法黑箱是否必然导致原子化顺从',
    relation: '经验反驳',
    leftSource: 'Rosenblat & Stark (2016)',
    leftTargetId: 'card-rosenblat-2016',
    leftSummary: '单向信息不对称与分散接单彻底瓦解了零工的集体抵抗能力。',
    rightSource: '孙萍 (2019)',
    rightTargetId: 'card-sun-2019',
    rightSummary: '骑手通过同城微信群情报互助、卡点报备与多平台切单开展“逆向算法实践”。',
    boundaryExplanation:
      '京沪高密度商圈聚集与高频即时通讯社群培育出非正式策略共享网络，对“绝对原子化顺从”推论形成直接经验反驳。',
    methodologyNote: '城市空间配送密度是调节零工非正式集体行动门槛的关键情境因素。'
  },
  {
    id: 't4',
    dimension: 'Q3: 计算模拟能否替代田野考察',
    relation: '边界限定',
    leftSource: 'LLM 仿真乐观预期',
    leftTargetId: 'card-zhang-2025',
    leftSummary: '多智能体模拟可快速复现群体策略响应并预测规则调整效果。',
    rightSource: '张某等 (2025)',
    rightTargetId: 'card-zhang-2025',
    rightSummary: '未经本土制度边界与身体风险校准的模拟存在显著“硅基同质化偏误”。',
    boundaryExplanation:
      '明确限定 LLM 模拟仅适用于先导假说推演，涉及非正式人情、身体极限与多层转包时必须回归参与式田野校验。',
    methodologyNote: '建议采用“田野归纳边界 + LLM 反事实压力测试”的混合研究设计。'
  }
];

export const AGENT_LENSES: AgentLensItem[] = [
  {
    id: 'lens-labor',
    label: '@劳动过程视角',
    prompt: '请调用 @劳动过程视角 分析平台积分派单与传统计件制在“制造同意”上的本质差异。',
    replySummary:
      '通过【劳动过程视角】比对发现：传统车间依靠定额“宽松带”诱发工人自我竞赛，而外卖算法通过动态压低单价与实时倒计时把“同意博弈”压缩为高压生存竞速，控制重心由心理同意转向数字刚性强制。',
    depositCardTitle: 'Agent 透镜补充：平台动态压价对同意制造的挤压效应',
    depositCardAnswer:
      '不同于工厂稳定计件定额，平台动态调价与秒级倒计时剥夺了劳动者“留存工时缓冲”的余地，使同意机制退化为高压下的被迫竞速。',
    depositConceptTerm: '算法刚性竞速',
    depositConceptDef: '由实时动态降价与超时惩罚共同驱动、压缩车间弹性缓冲带的数字劳动节奏控制机制。'
  },
  {
    id: 'lens-boundary',
    label: '@制度边界校验',
    prompt: '请调用 @制度边界校验 评估将北美 Uber 研究结论套用于中国外卖专送的风险。',
    replySummary:
      '通过【制度边界校验】核查：北美网约车属于法律直连的独立承包商结构（无实体站点），而中国专送嵌入“平台—代理商—站点”三级转包；若忽略站长考勤与人情裁量变量，将严重误判控制权分配结构。',
    depositCardTitle: 'Agent 透镜补充：多层转包体制下的控制权转译边界',
    depositCardAnswer:
      '中国专送体系中，平台资本通过代理商考核将管理风险下沉至站长，算法霸权必须经由“站长+系统”双层结构方能奏效。',
    depositConceptTerm: '双层转译控制',
    depositConceptDef: '后台算法指令经由区域代理商与基层站长的人格化奖惩裁量进行二次落地的本土控制结构。'
  },
  {
    id: 'lens-method',
    label: '@方法论局限检视',
    prompt: '请调用 @方法论局限检视 梳理当前四篇核心文献在抽样与操作化上的主要盲区。',
    replySummary:
      '通过【方法论局限检视】归纳：现有田野高度集中于京沪一线城市高峰时段，对三四线低线城市骑手弹性与 LLM 模拟中的身体风险参数仍存在明显测量盲区。',
    depositCardTitle: 'Agent 透镜补充：一线城市抽样偏误与测量校准需求',
    depositCardAnswer:
      '现有质性田野多聚焦北上广深高密度商圈，低线城市订单稀疏环境下的“逆向算法实践”门槛仍有待实证检验。',
    depositConceptTerm: '商圈密度调节效应',
    depositConceptDef: '城市订单密度与骑手物理聚集度对非正式社群互助及微观抵抗可行性的调节机制。'
  }
];

export const FOLLOWED_SCHOOLS: FollowedSchoolUpdate[] = [
  {
    id: 'fs-1',
    school: '劳动过程学派 · 本土转包研究',
    scholars: '陈龙、吴清军、梁萌',
    latestFocus: '平台—代理商—站长三层治理下的风险转嫁与情绪劳动',
    recentPaper: '《数字平台与灵活用工中的组织化中介再生产》(2026)',
    updatedAt: '3天前'
  },
  {
    id: 'fs-2',
    school: 'STS 与行动者网络 · 微观能动性',
    scholars: '孙萍、邱林川',
    latestFocus: '算法黑箱下的“逆向透明”焦虑与同城骑手互助社群韧性',
    recentPaper: '《算法时代的零工身体规训与日常抵抗》(2025)',
    updatedAt: '1周前'
  },
  {
    id: 'fs-3',
    school: '欧美平台监管与算法管理',
    scholars: 'Alex Rosenblat、Luke Stark、Alex J. Wood',
    latestFocus: '独立承包商契约下的界面助推、盲派与评分停权机制',
    recentPaper: '《Algorithmic Control Across Global Gig Platforms》(2025)',
    updatedAt: '2周前'
  }
];

export const TIMELINE_ACTIVITIES: TimelineActivity[] = [
  {
    id: 'act-1',
    timeLabel: '昨天',
    actionText: '在《算法霸权》中标记了“制度边界存疑”',
    detail: '针对北美去人际化模型添加了中国专送站点组织中介限定条件。',
    targetView: 'panorama',
    targetCardId: 'card-rosenblat-2016',
    topicTitle: '数字劳动与算法控制综述',
    targetTopicId: 'digital-labor',
    threadTitle: '拆解中西方制度边界张力',
    targetThreadId: 'thread-boundary'
  },
  {
    id: 'act-2',
    timeLabel: '2天前',
    actionText: '锚定核心概念“赶工游戏”并关联图谱对话基石',
    detail: '从 Burawoy (1979) 车间民族志衔接至陈龙 (2020) 数字控制理论修正。',
    targetView: 'graph',
    targetCardId: 'card-chen-2020',
    topicTitle: '数字劳动与算法控制综述',
    targetTopicId: 'digital-labor',
    threadTitle: '赶工游戏概念操作化梳理',
    targetThreadId: 'thread-making-out'
  },
  {
    id: 'act-3',
    timeLabel: '3天前',
    actionText: '梳理跨文献观点张力矩阵（Q1–Q3）',
    detail: '明确区分“条件性成立”“理论修正”与“经验反驳”三类学派对话关系。',
    targetView: 'matrix',
    topicTitle: '数字劳动与算法控制综述',
    targetTopicId: 'digital-labor',
    threadTitle: '拆解中西方制度边界张力',
    targetThreadId: 'thread-boundary'
  },
  {
    id: 'act-4',
    timeLabel: '4天前',
    actionText: '将《计算社科(大语言模型): 2025_张...》纳入方法检视池',
    detail: '用于多体裁综述“范式 C：概念操作化与方法检视”的效度对照。',
    targetView: 'synthesis',
    targetCardId: 'card-zhang-2025',
    topicTitle: '数字劳动与算法控制综述',
    targetTopicId: 'digital-labor',
    threadTitle: '综述草稿结构推演',
    targetThreadId: 'thread-outline'
  }
];

export const INITIAL_AGENT_MESSAGES: AgentMessage[] = [
  {
    id: 'msg-1',
    role: 'user',
    timestamp: '昨天 21:40',
    content: '围绕“数字平台中的算法控制如何重塑零工劳动者的自主性与同意制造”，先梳理各派文献的核心回答，再呈现概念演进图谱。'
  },
  {
    id: 'msg-2',
    role: 'agent',
    timestamp: '昨天 21:42',
    content:
      '已按“问题中枢 → 解释路径全景 → 概念演化图谱”重构研究动线。目前识别出三大解释路径（纯粹技术治理派、组织与人情中介派、日常抵抗与方法反思派），并已将 Q1–Q3 子问题与图谱节点实时绑定。您可以点击下方按钮直接把新洞察固定到右侧画布。',
    steps: [
      {
        id: 'step-1',
        label: '拆解核心问题与 Q1–Q3 子问题边界',
        status: 'done',
        meta: '3 个子问题',
        details: [
          'Q1 去人际化控制边界 / Q2 赶工游戏同意机制修正 / Q3 算法黑箱原子化检验'
        ]
      },
      {
        id: 'step-2',
        label: '按解释路径聚类 Zotero 文献回答',
        status: 'done',
        meta: '4 篇核心文献',
        details: [
          '提取每篇回答的讨论基石（经验场域 + 研究方法 + 核心概念）与跨情境警告标'
        ]
      }
    ],
    depositable: {
      cardTitle: 'Agent 综合发现：中国专送骑手的“双层控制与缝隙自主”',
      cardAnswer:
        '算法控制并非单纯技术取代人工，而是在中国专送外包体制中与站长规训形成“双层耦合”，同时骑手借助社群互助保留了缝隙式微观自主权。',
      conceptTerm: '缝隙自主权',
      conceptDef:
        '劳动者在刚性算法排班与线下站点规训的夹缝中，通过社群信息共享与卡点操作争取到的微观自主空间。'
    }
  }
];

export const INITIAL_RESEARCH_THREADS: ResearchThread[] = [
  {
    id: 'free-ethics',
    topicId: null,
    mountedCollectionId: 'col-css-methods',
    title: '探讨算法伦理与社会学交叉选题',
    updatedAt: '今天 09:45',
    isAutoTitled: true,
    messages: [
      {
        id: 'fe-1',
        role: 'user',
        timestamp: '今天 09:42',
        content:
          '我想做一个计算机算法公平性（Algorithmic Fairness）与劳动社会学交叉的新选题，现有工程文献偏重技术去偏，社会学视角该从哪切入？'
      },
      {
        id: 'fe-2',
        role: 'agent',
        timestamp: '今天 09:45',
        content:
          '这是一个非常有潜力的交叉切口。计算机科学通常把“公平性”操作化为混淆矩阵中的统计均等（Statistical Parity），但社会学研究指出：即便派单算法满足形式上的随机公平，当经验场域嵌入了站长人情考核或历史区域单价差异时，形式均等反而会固化结构性劳动风险转移。建议从“统计去偏 vs 制度性风险分配”这一张力切入，如需要可以一键升格为正式研究课题并开启对照矩阵。',
        steps: [
          {
            id: 'step-fe-1',
            label: '跨库扫描算法公平性与劳动社会学核心文献张力',
            status: 'done',
            meta: '自由探索模式',
            details: [
              '比对 Rosenblat & Stark (2016) 界面信息不对称与张某等 (2025) 硅基同质化偏误',
              '提炼交叉选题核心张力：形式算法公平 vs 实质组织分配正义'
            ]
          }
        ],
        depositable: {
          cardTitle: '自由探索沉淀：形式算法公平与结构性劳动风险的错位',
          cardAnswer:
            '技术层面的去偏指标无法消除外包层级与定价权不对等带来的结构性风险转嫁，“算法伦理”需要落地到组织中介与制度边界中进行检验。',
          conceptTerm: '制度化算法公平',
          conceptDef:
            '超越纯数学统计均等指标、将算法分配后果置于具体雇佣契约与组织代理层级中评估的社会学分析框架。'
        }
      }
    ]
  },
  {
    id: 'free-regression',
    topicId: null,
    mountedCollectionId: null,
    title: '多元回归交互项诊断',
    updatedAt: '昨天 18:10',
    isAutoTitled: true,
    messages: [
      {
        id: 'fr-1',
        role: 'user',
        timestamp: '昨天 18:08',
        content:
          '在检验“商圈订单密度”对“算法控制强度 → 骑手超时焦虑”的调节效应时，放入交互项后主效应不显著但交互项显著，如何规范汇报和作边际效应诊断？'
      },
      {
        id: 'fr-2',
        role: 'agent',
        timestamp: '昨天 18:10',
        content:
          '在包含调节交互项（X × M）的线性模型中，主效应 β1 代表的是“当调节变量 M = 0 时的条件效应”，因此若未对核心连续变量作均值中心化（Mean Centering），β1 不显著完全正常，并不意味着主关系失效。建议：① 对 X 与 M 进行均值中心化后重估回归；② 绘制带 95% 置信区间的边际效应图（Marginal Effects Plot）而非仅看星号；③ 用 Johnson-Neyman 区间检验报告调节效应在哪些商圈密度阈值以上才显著。',
        steps: [
          {
            id: 'step-fr-1',
            label: '校验调节模型中心化与边际效应汇报规范',
            status: 'done',
            meta: '方法论自由诊断',
            details: [
              '确认条件主效应解释边界（M = 0 基准误区）',
              '建议补充 Johnson-Neyman 显著区间与稳健标准误检验'
            ]
          }
        ],
        depositable: {
          cardTitle: '方法论诊断：连续调节变量中心化与条件边际效应汇报',
          cardAnswer:
            '交互模型中主效应系数取决于调节变量零点设定，必须通过均值中心化与边际效应置信区间图呈现真实调节斜率变化。',
          conceptTerm: '条件边际效应阈值',
          conceptDef:
            '在调节变量不同取值区间内自变量对因变量产生统计显著影响的临界边界（Johnson-Neyman 区间）。'
        }
      }
    ]
  },
  {
    id: 'thread-boundary',
    topicId: 'digital-labor',
    title: '拆解中西方制度边界张力',
    updatedAt: '昨天 21:42',
    isAutoTitled: true,
    messages: INITIAL_AGENT_MESSAGES
  },
  {
    id: 'thread-making-out',
    topicId: 'digital-labor',
    title: '赶工游戏概念操作化梳理',
    updatedAt: '2天前',
    isAutoTitled: true,
    messages: [
      {
        id: 'mo-1',
        role: 'user',
        timestamp: '2天前 16:15',
        content: '对比 Burawoy (1979) 机械厂计件博弈与陈龙 (2020) 外卖冲单，“赶工游戏”的操作化指标发生了哪些实质变化？'
      },
      {
        id: 'mo-2',
        role: 'agent',
        timestamp: '2天前 16:17',
        content:
          '在 Burawoy 的芝加哥机械厂田野中，“赶工游戏”依托稳定的计件定额与工人保留工时的空间实现自愿竞赛；而陈龙（2020）指出，外卖系统将定额博弈转化为动态压价与秒级超时扣款，压缩了车间的弹性缓冲带，使“同意制造”退化为受控的生存竞速。',
        steps: [
          {
            id: 'step-mo-1',
            label: '比对 Burawoy (1979) 与陈龙 (2020) 操作化测量维度',
            status: 'done',
            meta: '2 篇文献',
            details: [
              '工业车间：定额博弈弹性 / 隐瞒工时缓冲带',
              '外卖专送：超时扣款梯度 / 自动派单拒单惩罚 / 站长排班裁量'
            ]
          }
        ],
        depositable: {
          cardTitle: '操作化比较：从“定额宽松带”到“秒级超时扣款梯度”',
          cardAnswer:
            '传统车间的赶工游戏依赖工人保留工时的缓冲带，而数字控制下的积分冲单通过实时动态定价与超时惩罚压缩了博弈空间。',
          conceptTerm: '缓冲带压缩率',
          conceptDef:
            '衡量数字派单与动态计价对传统车间“隐瞒工时、调节定额”自主弹性空间的挤压程度。'
        }
      }
    ]
  },
  {
    id: 'thread-outline',
    topicId: 'digital-labor',
    title: '综述草稿结构推演',
    updatedAt: '4天前',
    isAutoTitled: true,
    messages: [
      {
        id: 'ol-1',
        role: 'user',
        timestamp: '4天前 10:20',
        content: '如果要写一篇面向《社会学研究》的文献综述，四篇核心文献与 Burawoy 源头文献应该如何排布论证链条？'
      },
      {
        id: 'ol-2',
        role: 'agent',
        timestamp: '4天前 10:22',
        content:
          '建议采用“四步论证链”组织章节：先以 Burawoy (1979) 确立同意制造基线，继而用陈龙 (2020) 呈现中国专送下的数字刚性修正，再用 Rosenblat & Stark (2016) 与孙萍 (2019) 对话“去人际化 vs 微观抵抗”，最后由张某等 (2025) 收束计算模拟的方法论效度边界。',
        steps: [
          {
            id: 'step-ol-1',
            label: '生成“立场—证据—交锋—缺口”四步章节结构',
            status: 'done',
            meta: '4 篇 + 1 源头',
            details: [
              '匹配右侧「④ 多体裁综述撰写」范式 A 与范式 D 的导论立论逻辑'
            ]
          }
        ],
        depositable: {
          cardTitle: '综述结构锚点：理论源流→本土修正→能动反驳→方法校准',
          cardAnswer:
            '按照“车间同意基线—数字控制修正—去人际化 vs 逆向实践交锋—LLM 模拟本土校准”推进，可形成严谨的期刊综述论证闭环。',
          conceptTerm: '跨尺度论证闭环',
          conceptDef:
            '打通宏观制度契约、中观站点组织中介与微观骑手日常反抗的三层综述结构框架。'
        }
      }
    ]
  },
  {
    id: 'thread-gov-1',
    topicId: 'grassroots-gov',
    title: '网格化留痕与科层避责机制',
    updatedAt: '5天前',
    isAutoTitled: true,
    messages: [
      {
        id: 'gov-1',
        role: 'user',
        timestamp: '5天前 14:10',
        content: '围绕基层治理数字化转型，初步梳理政务平台留痕与基层“形式主义避责”之间的机制张力。'
      },
      {
        id: 'gov-2',
        role: 'agent',
        timestamp: '5天前 14:12',
        content:
          '当前已为您挂载该课题的核心问题中枢。建议从“向上级可视化问责”与“向下级弹性裁量空间压缩”两条脉络切入，重点对比街镇网格员在考核留痕压力下的选择性执行策略。',
        steps: [
          {
            id: 'step-gov-1',
            label: '初始化基层治理数字化课题上下文',
            status: 'done',
            meta: '条块协同边界',
            details: ['聚焦县乡政务 APP 留痕考核与自由裁量权变化']
          }
        ]
      }
    ]
  }
];

export const COLD_START_STARTERS: ColdStartStarter[] = [
  {
    id: 'starter-blindspot',
    iconType: 'compass',
    title: '探索新子问题',
    description: '围绕当前挂载文献，帮你提出尚未被回答的理论盲区',
    autoThreadTitle: '探索未解理论盲区',
    userPrompt: '请结合当前 Zotero 文献库中的四篇核心文献，识别现有研究尚未回答的理论盲区，并提出一个值得追问的新子问题。',
    agentReply:
      '比对当前挂载文献后，我识别出一个关键理论盲区（建议增补为 Q4）：既有田野几乎全部聚焦于北上广深等一线高密度商圈（陈龙 2020；孙萍 2019），却忽略了“低线城市订单稀疏场域”的边界检验——当商圈物理聚点消失、站长人际控制减弱且同城微信群连带稀薄时，算法控制会退回北美式的原子化支配，还是演化出新型家庭/熟人互助弹性？',
    stepLabel: '交叉扫描四篇文献的经验场域与样本盲区',
    stepMeta: '发现 1 个核心盲区',
    stepDetails: [
      '样本覆盖核查：北京专送站点 / 京沪混样 / 北美网约车 / 跨语料仿真',
      '缺口定位：低线城市稀疏订单下的组织中介与反抗门槛变迁'
    ],
    depositable: {
      cardTitle: '新子问题盲区（Q4）：低线城市订单稀疏场域的控制形态',
      cardAnswer:
        '一线城市高密度商圈培育了骑手社群互助，但在低线城市订单稀疏且站长管理弱化的情境下，“逆向算法实践”的群体门槛与控制机制仍有待检验。',
      conceptTerm: '订单稀疏度调节',
      conceptDef:
        '低线城市空间分布离散与派单密度下降对骑手非正式集体行动门槛及站长控制成本的调节机制。'
    }
  },
  {
    id: 'starter-boundary',
    iconType: 'scale',
    title: '专项边界检视',
    description: '挑选两篇核心文献，专门对比其经验场域与方法论差异',
    autoThreadTitle: '中美平台制度边界专项比对',
    userPrompt: '请专门对比 Rosenblat & Stark (2016) 与陈龙 (2020) 的经验场域、抽样方法与制度边界差异。',
    agentReply:
      '专项比对显示两项研究的结论冲突完全根植于雇佣制度与研究方法差异：Rosenblat & Stark (2016) 通过界面数字民族志与司机论坛分析考察北美独立承包商（无实体站点，平台直连个体），捕捉到盲派与 4.6 星自动停权等纯粹软件控制；而陈龙 (2020) 通过北京全职专送站点参与式入职观察，揭示中国“平台—代理商—站点”三级转包使站长早会训话与人情调解成为算法落地的中介前提。',
    stepLabel: '对齐两篇文献的田野方法与制度边界变量',
    stepMeta: '2 篇专项比对',
    stepDetails: [
      '田野方法：数字界面民族志 vs 专送站点参与式观察',
      '前置控制变量：独立承包商直连契约 vs 三级代理商外包架构'
    ],
    depositable: {
      cardTitle: '边界专项检视：独立承包商与三级外包的控制权分化',
      cardAnswer:
        '软件去人际化控制仅在无实体站点的独立承包商契约下成立；在中国三级外包体系中，站长的人格化规训是算法转化为出勤秩序的必要中介。',
      conceptTerm: '组织中介阈值',
      conceptDef:
        '决定平台算法控制究竟以纯代码界面还是“系统+站长”双层耦合形态落地的雇佣转包制度门槛。'
    }
  },
  {
    id: 'starter-draft',
    iconType: 'pen',
    title: '局部段落起草',
    description: '直接针对某个子问题生成一段带溯源的学术综述草稿',
    autoThreadTitle: 'Q3 局部综述段落起草',
    userPrompt: '请针对子问题 Q3（算法黑箱是否必然导致原子化），起草一段带精准文献溯源的学术综述段落。',
    agentReply:
      '已为您起草 Q3 核心段落草稿（可直接固定至右侧画布或用于综述微调）：“围绕算法信息不对称是否必然将零工压缩为原子化的被动客体，既有研究呈现出显著的情境分化。Rosenblat 与 Stark（2016）基于北美网约车的数字民族志指出，盲派界面与低星自动停权削弱了分散司机的集体议价能力；然而，当经验场域转向中国高密度城市商圈时，孙萍（2019）通过京沪骑手田野对绝对原子化命题提出了直接经验反驳，揭示骑手依托同城微信群路况互助、卡点提前报备与跨平台切单开展‘逆向算法实践’，在算法缝隙中重夺局部时间自主权。”',
    stepLabel: '调用原文摘录与页码依据起草 Q3 学术段落',
    stepMeta: '已嵌入 2 条溯源',
    stepDetails: [
      '征引依据：Rosenblat & Stark (2016, p. 3761) / 孙萍 (2019, p. 54–55)'
    ],
    depositable: {
      cardTitle: 'Q3 段落草稿：空间密度与微信群社群对原子化的反制',
      cardAnswer:
        '高密度商圈的物理共在空间与微信群情报共享降低了集体行动门槛，使中国外卖骑手在算法黑箱下依然保有着“逆向算法实践”的缝隙能动性。',
      conceptTerm: '物理共在社群韧性',
      conceptDef:
        '依托城市高密度取餐聚点与即时通讯群组形成的非正式互助网络对算法原子化效应的抵消能力。'
    }
  }
];

export const FREE_CHAT_STARTERS: ColdStartStarter[] = [
  {
    id: 'free-starter-brainstorm',
    iconType: 'compass',
    title: '跨学科选题脑暴',
    description: '不受既有课题约束，自由发散新的社科研究切口与张力问题',
    autoThreadTitle: '跨学科研究选题探索',
    userPrompt:
      '请帮我围绕“AI 工具普及与基层/平台知识工作者的技能重构”，脑暴 2 个适合社会学期刊投递的创新研究问题与切口。',
    agentReply:
      '可以重点考虑两个具备强理论张力的切口：①「透明性悖论与隐性技能再分层」——生成式 AI 表面降低了初级文案或编码门槛，却提高了“高阶提示校验与责任兜底”的隐性要求，究竟拉平还是扩大了组织内部分化？②「可问责的算力裁量」——当基层人员或专业人士使用 AI 辅助决策，出现失误时组织如何界定“人机责任归属”？如果对其中一条感兴趣，可直接点击右上角「归入课题」升格为独立研究课题。',
    stepLabel: '生成跨学科选题脑暴与期刊问题切口',
    stepMeta: '自由探索模式',
    stepDetails: [
      '聚焦理论缺口与可操作化检验路径',
      '支持随时点击右上角升格为结构化课题画布'
    ],
    depositable: {
      cardTitle: '选题脑暴：AI 普及下的隐性技能再分层与责任归属',
      cardAnswer:
        'AI 辅助工具在降低表面操作门槛的同时，将核心竞争转移至高阶判断、结果校验与组织追责兜底能力。',
      conceptTerm: '人机责任归属边界',
      conceptDef:
        '算法或大模型辅助参与决策流程后，组织科层对错误后果进行追责与裁量的制度划分规则。'
    }
  },
  {
    id: 'free-starter-method',
    iconType: 'scale',
    title: '方法论与计量诊断',
    description: '探讨研究设计、工具变量、调节效应或质性编码信度校准',
    autoThreadTitle: '研究设计与方法论诊断',
    userPrompt:
      '如果我想把质性田野提炼的“组织中介强度”变量纳入定量回归或 ABM 模拟校准，应该如何设计操作化测量才经得起审稿人检验？',
    agentReply:
      '建议采用三步校验设计：① **维度拆解**：把“组织中介强度”拆成可观测的基层裁量指标（如排班调整频次、例外免罚审批率、早会/群内训诫强度）；② **三角互证**：将骑手自陈问卷（主观感知裁量）与站点实际派单/考勤台账（客观约束）交叉检验；③ **反事实边界测试**：对照无站点众包样本作为对照组。您可以随时输入 @ 引用任意文献库论文来补充实证依据。',
    stepLabel: '构建“质性构念 → 定量测量”方法论校验方案',
    stepMeta: '方法诊断',
    stepDetails: [
      '对齐操作化信度、构念效度与对照组设置原则',
      '可随时挂载 Collection 文献对比现有测量指标'
    ],
    depositable: {
      cardTitle: '方法校准：从质性田野构念到可测量操作化指标',
      cardAnswer:
        '通过“可观测裁量行为拆解 + 主客观指标三角互证 + 对照组边界对照”，可有效桥接民族志构念与量化回归校验。',
      conceptTerm: '组织中介强度量表',
      conceptDef:
        '综合衡量基层管理层在排班调配、例外免罚与日常考勤裁量上对后台算法执行进行二次转译强度的多维指标。'
    }
  },
  {
    id: 'free-starter-polish',
    iconType: 'pen',
    title: '学术段落润色与跨库引用',
    description: '打磨摘要、引言立论，或输入 @ 临时调用任意 Collection 文献',
    autoThreadTitle: '学术表达润色与跨库论证',
    userPrompt:
      '请帮我结合 @陈龙, 2020 与 @Rosenblat & Stark, 2016 的核心差异，写一段紧凑的导论文献对话衔接段落。',
    agentReply:
      '为您草拟了一段适合期刊导论部分的文献对话过渡段（已自动区分制度边界）：\n\n“既有关于平台算法控制的研究虽普遍指出数字技术削弱了劳动者议价权（Rosenblat & Stark, 2016），但这一判断往往隐含着北美‘平台—独立承包商’直连契约的前置设定。当经验场域转向中国专送外包体制时，陈龙（2020）通过长期站点参与式观察揭示，算法指令并非以去人际化的纯粹代码形态直接奏效，而是必须经由区域代理商与基层站长的人格化奖惩与早会规训方能落地为日常劳动秩序。”',
    stepLabel: '跨库检索文献差异并生成期刊导论衔接段落',
    stepMeta: '已引用 2 篇文献',
    stepDetails: [
      '调用 Rosenblat & Stark (2016) 与 陈龙 (2020) 讨论基石',
      '按《社会学研究》/ SSCI 文献对话范式润色衔接'
    ],
    depositable: {
      cardTitle: '段落草稿：去人际化软件控制 vs 双层组织中介对话段',
      cardAnswer:
        '对比北美直连契约与中国三级转包体系，论证组织中介变量在解释平台算法落地形态中的关键调节作用。',
      conceptTerm: '直连契约 vs 外包中介',
      conceptDef:
        '区分平台直接面对个体承包商与通过多层代理站点转包管理的两种基础用工制度架构。'
    }
  }
];

export const INITIAL_TOPICS: TopicConfig[] = [
  {
    id: 'digital-labor',
    title: '数字劳动与算法控制综述',
    defaultQuestion: INITIAL_CORE_QUESTION,
    defaultScope: CORE_QUESTION_SCOPE,
    collectionName: '数字劳动与算法控制核心集',
    paperCount: 12
  },
  {
    id: 'grassroots-gov',
    title: '基层治理数字化转型',
    defaultQuestion:
      '政务平台网格化与数字留痕如何重塑基层街镇的自由裁量权与科层避责行为？',
    defaultScope: '研究边界：聚焦中国县乡“条块协同”与政务 APP 考核场景（示例切换课题）',
    collectionName: '基层治理与数字科层专题',
    paperCount: 9
  }
];

export const COLLECTIONS_DATA: CollectionAlbum[] = [
  {
    id: 'col-digital-labor',
    name: '数字劳动与算法控制核心集',
    scope: 'private',
    ownerLabel: '个人 Zotero 同步库',
    description:
      '聚焦外卖骑手、网约车司机与计算模拟效度的核心文献合集，已完成讨论基石拆解与页码溯源绑定。',
    paperCount: 12,
    updatedAt: '昨天同步',
    linkedTopicId: 'digital-labor',
    linkedTopicTitle: '数字劳动与算法控制综述',
    cardIds: [
      'card-rosenblat-2016',
      'card-chen-2020',
      'card-sun-2019',
      'card-zhang-2025'
    ],
    extraPapers: [
      {
        id: 'extra-burawoy-1979',
        title:
          'Manufacturing Consent: Changes in the Labor Process under Monopoly Capitalism',
        authorsYearShort: 'Burawoy, 1979',
        journal: 'University of Chicago Press',
        year: '1979 · p. 51–74',
        field: '1974-75 芝加哥机械厂',
        method: '车间民族志 / 参与式观察',
        theory: '新马克思主义劳动过程理论',
        oneLineSummary:
          '确立“赶工游戏”理论基准：工人通过局部自主博弈主动参与超额竞赛，在日常同意中再生产控制秩序。',
        traceTargetId: 'ref-burawoy-1979'
      }
    ]
  },
  {
    id: 'col-grassroots-gov',
    name: '基层治理与数字科层专题',
    scope: 'private',
    ownerLabel: '个人 Zotero 同步库',
    description:
      '收录中国县乡条块协同、政务平台数字留痕、网格化问责与基层避责策略的代表性实证研究。',
    paperCount: 9,
    updatedAt: '5天前同步',
    linkedTopicId: 'grassroots-gov',
    linkedTopicTitle: '基层治理数字化转型',
    cardIds: [],
    extraPapers: [
      {
        id: 'extra-gov-1',
        title: '“指尖上的形式主义”：政务 APP 留痕考核与基层科层避责逻辑',
        authorsYearShort: '基层治理研究组, 2023',
        journal: '《公共管理学报》',
        year: '2023年第3期',
        field: '华中某县级市 4 个街镇',
        method: '蹲点调研 / 深度访谈',
        theory: '街头官僚与避责理论',
        oneLineSummary:
          '指出高频拍照打卡与系统留痕并未消除信息不对称，反而诱发基层工作人员“重留痕、轻实质”的防御性执行。'
      },
      {
        id: 'extra-gov-2',
        title: '技术赋能抑或技术赋压？县域网格化治理中的条块张力分析',
        authorsYearShort: '周某 & 李某, 2024',
        journal: '《社会学研究》',
        year: '2024年第1期',
        field: '长三角某区县网格中心',
        method: '组织民族志与派单日志分析',
        theory: '组织社会学条块关系',
        oneLineSummary:
          '平台派单机制把条线部门的考核压力直接下沉至社区网格员，压缩了属地非正式协调裁量空间。'
      }
    ]
  },
  {
    id: 'col-labor-process',
    name: '经典劳动过程与组织社会学',
    scope: 'shared',
    ownerLabel: '劳动社会学读书会 · 4 位协作者',
    description:
      '涵盖车间制造同意、多层转包治理与全球零工比较研究，为跨制度边界校对提供理论源头与对照样本。',
    paperCount: 8,
    updatedAt: '3天前同步',
    linkedTopicId: 'digital-labor',
    linkedTopicTitle: '数字劳动与算法控制综述',
    cardIds: ['card-chen-2020', 'card-rosenblat-2016'],
    extraPapers: [
      {
        id: 'extra-burawoy-1979-2',
        title:
          'Manufacturing Consent: Changes in the Labor Process under Monopoly Capitalism',
        authorsYearShort: 'Burawoy, 1979',
        journal: 'University of Chicago Press',
        year: '1979 · p. 51–74',
        field: '1974-75 芝加哥机械厂',
        method: '车间民族志',
        theory: '劳动过程理论',
        oneLineSummary:
          '垄断资本主义车间中的“赶工游戏”揭示了非强制性同意制造的微观车间规则基础。',
        traceTargetId: 'ref-burawoy-1979'
      },
      {
        id: 'extra-wood-2019',
        title:
          'Good Gig, Bad Gig: Autonomy and Algorithmic Control in the Global Gig Economy',
        authorsYearShort: 'Wood et al., 2019',
        journal: 'Work, Employment and Society',
        year: '2019 · Vol. 33(1)',
        field: '东南亚与撒哈拉以南远程零工市场',
        method: '跨国半结构化访谈与问卷',
        theory: '全球劳动过程比较',
        oneLineSummary:
          '揭示算法评分与跨境发包如何在远程自由职业市场中同时制造高自主性错觉与极端工时竞争。'
      }
    ]
  },
  {
    id: 'col-css-methods',
    name: '计算社科与方法论校准共享库',
    scope: 'shared',
    ownerLabel: '方法论教研组 · 6 位协作者',
    description:
      '汇总大语言模型多智能体模拟、数字民族志信效度检验与本土田野边界校准专题论文。',
    paperCount: 6,
    updatedAt: '1周前同步',
    linkedTopicId: 'digital-labor',
    linkedTopicTitle: '数字劳动与算法控制综述',
    cardIds: ['card-zhang-2025', 'card-sun-2019'],
    extraPapers: []
  }
];
