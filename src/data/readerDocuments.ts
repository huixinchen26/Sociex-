export type HighlightColorId = 'amber' | 'sage' | 'crimson';

export interface HighlightColorMeta {
  id: HighlightColorId;
  label: string;
  meaning: string;
  swatchHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export const HIGHLIGHT_COLORS: Record<HighlightColorId, HighlightColorMeta> = {
  amber: {
    id: 'amber',
    label: '陶土琥珀',
    meaning: '核心概念',
    swatchHex: '#D97706',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#F59E0B]/45',
    textClass: 'text-[#92400E]'
  },
  sage: {
    id: 'sage',
    label: '鼠尾草绿',
    meaning: '经验证据',
    swatchHex: '#059669',
    bgClass: 'bg-[#DCFCE7]',
    borderClass: 'border-[#10B981]/45',
    textClass: 'text-[#065F46]'
  },
  crimson: {
    id: 'crimson',
    label: '绛红灰',
    meaning: '制度边界存疑',
    swatchHex: '#BE123C',
    bgClass: 'bg-[#FFE4E6]',
    borderClass: 'border-[#F43F5E]/40',
    textClass: 'text-[#9F1239]'
  }
};

export interface ReaderCitation {
  index: number;
  paperId: string;
  paperTitle: string;
  pageNumber: number;
  sectionTitle: string;
  anchorId: string;
  exactQuote: string;
}

export interface ReaderSegment {
  text: string;
  citationIndices: number[];
}

export interface ReaderTableData {
  tableNumber: string;
  caption: string;
  headers: string[];
  rows: string[][];
  footnote: string;
}

export interface ReaderPageBlock {
  anchorId: string;
  kind: 'abstract' | 'heading' | 'prose' | 'fieldnote' | 'table';
  column: 1 | 2;
  heading?: string;
  text: string;
  tableData?: ReaderTableData;
}

export interface ReaderPage {
  pageNumber: number;
  sectionTitle: string;
  runningHeader: string;
  blocks: ReaderPageBlock[];
}

export interface ReaderPaperDocument {
  paperId: string;
  title: string;
  englishTitle?: string;
  authorsYear: string;
  journal: string;
  year: string;
  pageRangeLabel: string;
  totalPages: number;
  defaultStartPage: number;
  isUploadedPdf?: boolean;
  pages: ReaderPage[];
}

export interface ReaderHighlightItem {
  id: string;
  paperId: string;
  pageNumber: number;
  anchorId?: string;
  color: HighlightColorId;
  quote: string;
  note?: string;
  createdAt: string;
  syncedToTopic?: boolean;
}

export interface ReaderSliceItem {
  id: string;
  sliceNumber: number;
  paperId: string;
  pageNumber: number;
  sectionTitle: string;
  regionLabel: string;
  anchorId?: string;
  imageDataUrl: string;
  extractedText: string;
  createdAt: string;
}

export interface ReaderChatMessage {
  id: string;
  role: 'user' | 'assistant';
  timestamp: string;
  scopeMode: 'strict_paper' | 'compare_collection';
  contentText?: string;
  segments?: ReaderSegment[];
  citations?: ReaderCitation[];
  sliceCard?: ReaderSliceItem;
  suggestedConcept?: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
  };
  savedToNotes?: boolean;
  errorText?: string;
}

export interface ReaderNoteCard {
  id: string;
  paperId: string;
  pageNumber: number;
  anchorId?: string;
  kind: 'highlight' | 'slice_analysis' | 'saved_ai' | 'quick_thought';
  color?: HighlightColorId;
  title: string;
  bodyText?: string;
  segments?: ReaderSegment[];
  citations?: ReaderCitation[];
  quoteExcerpt?: string;
  sliceImageUrl?: string;
  suggestedConcept?: {
    term: string;
    englishName: string;
    definition: string;
    operationalizationSummary: string;
  };
  createdAt: string;
  syncedTo?: 'graph' | 'dictionary';
}

export const BUILTIN_READER_PAPERS: Record<string, ReaderPaperDocument> = {
  'card-chen-2020': {
    paperId: 'card-chen-2020',
    title: '“数字控制”下的劳动秩序——外卖骑手的劳动控制研究',
    englishTitle: 'Labor Order under Digital Control: A Study of Takeout Delivery Riders',
    authorsYear: '陈龙, 2020',
    journal: '社会学研究',
    year: '2020',
    pageRangeLabel: '第35卷第6期 · pp. 113–130',
    totalPages: 18,
    defaultStartPage: 118,
    pages: [
      {
        pageNumber: 113,
        sectionTitle: '一、问题提出与理论脉络',
        runningHeader: '陈 龙：“数字控制”下的劳动秩序——外卖骑手的劳动控制研究',
        blocks: [
          {
            anchorId: 'p113-abs',
            kind: 'abstract',
            column: 1,
            heading: '内容提要',
            text: '本文基于对北京某外卖专送站点的长期参与式观察，探讨平台经济中“数字控制”如何重构劳动过程与车间同意机制。研究发现，平台算法并非在真空中直接支配骑手，而是通过精细化的时间压缩、评分惩罚与线下站点的组织规训相嵌套，塑造出高度刚性的劳动秩序。'
          },
          {
            anchorId: 'p113-intro-1',
            kind: 'prose',
            column: 1,
            heading: '（一）从布若威“赶工游戏”到数字劳动控制',
            text: '自布若威（Michael Burawoy）提出“制造同意”（manufacturing consent）以来，劳动过程理论的核心关切始终在于：资方如何在遮蔽剩余价值榨取的同时激发工人的主观自愿性。在工业车间中，工人在有限自主权内围绕定额展开“赶工游戏”。然而，当生产场域迁移至由算法实时调度的即时配送平台时，这一同意机制的前提条件发生了结构性转移。'
          },
          {
            anchorId: 'p113-intro-2',
            kind: 'prose',
            column: 2,
            text: '既有西方平台劳工研究（如 Rosenblat & Stark, 2016）侧重强调平台通过信息不对称与“独立承包商”身份实现去人际化的算法隐蔽控制。但是，与中国本土高度密集的餐饮配送生态不同，中国外卖平台在“算法系统”之下还保留了庞大的专送加盟站点体系。本文追问：当数字系统嵌入线下科层化站点后，“数字控制”究竟采取了何种复合形态？'
          }
        ]
      },
      {
        pageNumber: 118,
        sectionTitle: '三、算法刚性与线下站点的嵌套规训',
        runningHeader: '社会学研究 · 2020 年第 6 期',
        blocks: [
          {
            anchorId: 'p118-sec-head',
            kind: 'heading',
            column: 1,
            text: '（二）“数字系统”与站长晨会：双重规训的咬合点'
          },
          {
            anchorId: 'p118-prose-1',
            kind: 'prose',
            column: 1,
            text: '在外卖平台的表层叙事中，骑手只需服从手机端 App 的派单指令即可完成劳动。但田野观察表明，专送骑手的日常工作节奏首先被嵌入在每日上午 9:30 的线下站点早会之中。站长将系统后台导出的前一日“准时率、拒单率与顾客差评”投影或口头通报，并在站点微信群中实时点名。'
          },
          {
            anchorId: 'p118-field-1',
            kind: 'fieldnote',
            column: 1,
            heading: '田野访谈摘录 · 北京海淀某专送站点（2019年11月）',
            text: '“系统说你超时两分钟扣两块，但真正让你不敢慢下来的不是这两块钱，而是站长早上点名说你拉低了全站‘准时达’考核，下次高峰期好单、顺路大单就不一定排给你了。”（骑手访谈记录，L师傅，入职14个月，2019-11-18）'
          },
          {
            anchorId: 'p118-prose-2',
            kind: 'prose',
            column: 2,
            text: '由此可见，平台数字控制并非彻底去人际化的“算法自动机”。相反，线下站长掌握着排班调整、请假审批与高峰期派单权重分配等关键组织裁量权。算法负责将每一单的配送时间压缩至生理极限，而站点科层则通过早会点名、月度全勤奖绑定以及人情面子压力，把冰冷的算法指标转化为具身化的组织约束。'
          },
          {
            anchorId: 'p118-prose-3',
            kind: 'prose',
            column: 2,
            text: '正是在这种“算法刚性+组织中介”的复合控制结构下，骑手即便在接单界面看到不合理的逆向路线，也极少行使“转单”或“拒单”权。原本在布若威工厂中被工人视为博弈空间的“自主调整余地”，在数字控制场域中已被压缩为对高单价激励的被动顺从。'
          }
        ]
      },
      {
        pageNumber: 124,
        sectionTitle: '四、量化核验：惩罚感知与赶工强度的统计分析',
        runningHeader: '陈 龙：“数字控制”下的劳动秩序——外卖骑手的劳动控制研究',
        blocks: [
          {
            anchorId: 'p124-prose-1',
            kind: 'prose',
            column: 1,
            text: '为了进一步检验民族志田野中观察到的机制在更大样本中的稳健性，本文对 412 名全职专送骑手与众包骑手进行了分层抽样问卷调查。表 2 汇报了以“日均超速/逆行风险赶工频率”为因变量的多元线性回归（OLS）结果，分别考察技术算法压力、惩罚感知弹性与站点科层中介的净效应。'
          },
          {
            anchorId: 'p124-table-2',
            kind: 'table',
            column: 1,
            text: 'Table 2 外卖骑手数字控制维度对高强度赶工频率的 OLS 多元回归分析（N = 412）：模型1仅纳入个体控制变量；模型2加入算法时间压缩与惩罚感知变量，惩罚扣款敏感度系数 β = 0.342*** (p < 0.001)，系统预计时间压迫感 β = 0.289*** (p < 0.001)；模型3加入“站点早会通报频次”与“专送身份虚拟变量”，发现专送站长点名规训效应显著（β = 0.214**, p < 0.01），且惩罚敏感度系数从 0.342 略微下降至 0.268**，表明线下站点中介承担了约 21.6% 的部分中介效应。R² 由 0.084 提升至 0.418。',
            tableData: {
              tableNumber: 'Table 2',
              caption: '外卖骑手数字控制维度对高强度赶工频率的 OLS 回归模型（N = 412）',
              headers: ['自变量 / 控制变量', '模型 1 (基准)', '模型 2 (算法维度)', '模型 3 (嵌套中介)'],
              rows: [
                ['系统预计时间压迫感 (1–5分)', '—', '0.289*** (0.048)', '0.241*** (0.045)'],
                ['差评与超时惩罚感知 (1–5分)', '—', '0.342*** (0.051)', '0.268** (0.053)'],
                ['站点早会点名规训频次', '—', '—', '0.214** (0.062)'],
                ['专送骑手身份 (参照: 众包)', '0.146* (0.069)', '0.122* (0.058)', '0.074 (0.061)'],
                ['单日在线接单时长 (小时)', '0.183** (0.055)', '0.119* (0.049)', '0.105* (0.047)'],
                ['城市商圈密度控制变量', '已控制', '已控制', '已控制'],
                ['调整后 R²', '0.084', '0.362', '0.418']
              ],
              footnote: '注：括号内为稳健标准误；* p < 0.05，** p < 0.01，*** p < 0.001。数据来源：2019 年京沪平台骑手抽样调研。'
            }
          },
          {
            anchorId: 'p124-prose-2',
            kind: 'prose',
            column: 2,
            text: '从表 2 模型 2 与模型 3 的系数演化可以看出：一旦纳入“站点早会点名规训频次”，专送骑手虚拟变量对赶工强度的直接显著性（β = 0.122* → 0.074）不再显著，说明专送骑手之所以承受更高的赶工强迫，关键机制正是线下站点的科层式中介通报放大了算法的隐性威慑力。'
          }
        ]
      },
      {
        pageNumber: 129,
        sectionTitle: '五、结论与制度边界讨论',
        runningHeader: '社会学研究 · 2020 年第 6 期',
        blocks: [
          {
            anchorId: 'p129-prose-1',
            kind: 'prose',
            column: 1,
            text: '综上所述，“数字控制”并非单一的技术决定论过程。在传统车间中，工人在相对透明的计件规则中通过“玩转”制度制造同意；而在外卖平台上，动态定价、路线预测与差评惩罚的叠加，剥夺了劳动者对规则本身的议价可见性。'
          },
          {
            anchorId: 'p129-prose-2',
            kind: 'prose',
            column: 2,
            text: '需要特别指出本研究的经验边界：本文田野主要集中于北京核心城区的高密度专送站点，受制于平台外包层级的区域差异，在三四线城市县域代理站或纯众包零散运力场景中，站长的科层控制力度与系统派单密集度可能会出现显著衰减，这一制度边界有待后续跨区域比较研究进一步检验。'
          }
        ]
      }
    ]
  },

  'card-rosenblat-2016': {
    paperId: 'card-rosenblat-2016',
    title: 'Algorithmic Labor and Information Asymmetries: A Case Study of Uber’s Drivers',
    authorsYear: 'Rosenblat & Stark, 2016',
    journal: 'International Journal of Communication',
    year: '2016',
    pageRangeLabel: 'Vol. 10 · pp. 3758–3784',
    totalPages: 27,
    defaultStartPage: 3762,
    pages: [
      {
        pageNumber: 3762,
        sectionTitle: 'Information Asymmetries & Blind Acceptance',
        runningHeader: 'Rosenblat & Stark · Algorithmic Labor and Information Asymmetries',
        blocks: [
          {
            anchorId: 'p3762-prose-1',
            kind: 'prose',
            column: 1,
            heading: 'Blind Passenger Acceptance & Asymmetric Risk',
            text: 'Through the mechanism of blind acceptance, Uber withholds destination and fare estimates until after the driver commits to a ride, creating structural information asymmetries that compel drivers to absorb deadhead risk while preserving the legal fiction of entrepreneurial autonomy.'
          },
          {
            anchorId: 'p3762-prose-2',
            kind: 'prose',
            column: 2,
            text: 'Unlike traditional dispatch firms with human supervisors, Uber exercises soft control via algorithmic nudges, phantom surge heatmaps, and automated deactivation warnings triggered when driver acceptance drops below 80% or star ratings dip under 4.6.'
          }
        ]
      },
      {
        pageNumber: 3771,
        sectionTitle: 'The 4.6 Star Rating Threshold & Soft Nudges',
        runningHeader: 'International Journal of Communication · 2016',
        blocks: [
          {
            anchorId: 'p3771-prose-1',
            kind: 'prose',
            column: 1,
            text: 'In forum logs collected across U.S. metropolitan markets, drivers frequently describe the 4.6-star rating threshold not as objective quality feedback, but as an opaque disciplinary sword suspended over every interpersonal interaction inside the vehicle.'
          },
          {
            anchorId: 'p3771-prose-2',
            kind: 'prose',
            column: 2,
            text: 'Boundary caveat: Because North American Uber drivers operate without physical depot foremen or local franchise bosses, algorithmic behavioral nudging substitutes directly for face-to-face management—a sharp contrast to subcontracted Chinese delivery depots.'
          }
        ]
      }
    ]
  },

  'card-sun-2019': {
    paperId: 'card-sun-2019',
    title: 'Your Order, Their Labor: An Exploration of Algorithms and Laboring on Food Delivery Platforms in China',
    authorsYear: 'Sun, 2019',
    journal: 'Chinese Journal of Communication',
    year: '2019',
    pageRangeLabel: 'Vol. 12, No. 3 · pp. 308–323',
    totalPages: 16,
    defaultStartPage: 314,
    pages: [
      {
        pageNumber: 314,
        sectionTitle: 'Algo-activism & Rider Mutual-Aid Networks',
        runningHeader: 'Ping Sun · Algorithms and Laboring on Food Delivery Platforms in China',
        blocks: [
          {
            anchorId: 'p314-prose-1',
            kind: 'prose',
            column: 1,
            heading: 'Everyday Tactical Counter-Algorithms',
            text: 'Delivery couriers are not merely passive subjects of algorithmic calculation; they develop organic tactical literacy—what may be termed “algo-activism”—by sharing hidden merchant wait-times, elevator shortcuts, and dispatch loopholes across peer WeChat groups.'
          },
          {
            anchorId: 'p314-prose-2',
            kind: 'prose',
            column: 2,
            text: 'Through fake-delivery clicks near customer compounds and coordinated offline phone calls negotiating early arrival confirmations, couriers carve out micro-pockets of temporal autonomy within platform deadlines.'
          }
        ]
      }
    ]
  },

  'card-zhang-2025': {
    paperId: 'card-zhang-2025',
    title: 'Agentic Platform Capitalism: Generative AI Co-Pilots and Micro-Task Commodification',
    authorsYear: 'Zhang & Lin, 2025',
    journal: 'New Media & Society',
    year: '2025',
    pageRangeLabel: 'Vol. 27, No. 2 · pp. 210–231',
    totalPages: 22,
    defaultStartPage: 215,
    pages: [
      {
        pageNumber: 215,
        sectionTitle: 'From Algorithmic Dispatch to Agentic Framing',
        runningHeader: 'Zhang & Lin · Agentic Platform Capitalism',
        blocks: [
          {
            anchorId: 'p215-prose-1',
            kind: 'prose',
            column: 1,
            heading: 'Cognitive Homogenization in Knowledge Gig Work',
            text: 'When generative AI co-pilots move from passive routing tools to autonomous cognitive drafters, digital knowledge gig workers experience a dual shift: output velocity surges, yet human stylistic variance collapses toward silicon-based consensus phrasing.'
          },
          {
            anchorId: 'p215-prose-2',
            kind: 'prose',
            column: 2,
            text: 'Crucially, this silicon-labor boundary applies primarily to text-mediated knowledge crowdsourcing platforms, and cannot be mechanically extrapolated to embodied physical delivery work.'
          }
        ]
      }
    ]
  },

  'ref-burawoy-1979': {
    paperId: 'ref-burawoy-1979',
    title: 'Manufacturing Consent: Changes in the Labor Process under Monopoly Capitalism',
    authorsYear: 'Burawoy, 1979',
    journal: 'University of Chicago Press',
    year: '1979',
    pageRangeLabel: 'Chapter 4 · pp. 46–76',
    totalPages: 31,
    defaultStartPage: 64,
    pages: [
      {
        pageNumber: 64,
        sectionTitle: 'Thirty Years of Making Out at Allied Corporation',
        runningHeader: 'Michael Burawoy · Manufacturing Consent',
        blocks: [
          {
            anchorId: 'p64-prose-1',
            kind: 'prose',
            column: 1,
            heading: 'The Shopfloor Game of Making Out',
            text: 'Once the rules of piece-rate production are treated as a taken-for-granted game, workers actively invest skill and lateral cooperation in “making out”—beating output quotas within bounded shopfloor autonomy—which simultaneously obscures the extraction of surplus value.'
          },
          {
            anchorId: 'p64-prose-2',
            kind: 'prose',
            column: 2,
            text: 'Shopfloor foremen tolerate selective rule-bending (“chiseling” and informal machine setups) precisely because lateral worker competition secures consent far more reliably than overt coercion.'
          }
        ]
      }
    ]
  }
};

export const INITIAL_READER_MESSAGES_BY_PAPER: Record<string, ReaderChatMessage[]> = {
  'card-chen-2020': [
    {
      id: 'rm-welcome-chen',
      role: 'assistant',
      timestamp: '已载入 · p.118',
      scopeMode: 'strict_paper',
      segments: [
        {
          text: '已锚定陈龙（2020）全文 18 页文本与图表。本文核心突破在于揭示中国外卖平台的“数字控制”并非纯算法自动运行，而是将时间压缩算法嵌套在每日 9:30 的线下专送站点早会与站长排班裁量之中',
          citationIndices: [1]
        },
        {
          text: '。在第 124 页 Table 2 的 OLS 回归中（N=412），当纳入“站点早会点名规训频次”（β = 0.214**, p < 0.01）后，专送身份虚拟变量的直接效应变得不再显著，证实了线下科层中介吸收了约 21.6% 的系统惩罚压力',
          citationIndices: [2]
        },
        {
          text: '。不过作者亦在文末提示，该发现以北京核心城区高密度专送站点为经验边界，不可机械外推至低密度县域运力场景',
          citationIndices: [3]
        },
        {
          text: '。您可以直接划选左侧正文提问，或开启「框选图表解析」截取第 124 页回归表。',
          citationIndices: []
        }
      ],
      citations: [
        {
          index: 1,
          paperId: 'card-chen-2020',
          paperTitle: '“数字控制”下的劳动秩序',
          pageNumber: 118,
          sectionTitle: '三、算法刚性与线下站点的嵌套规训',
          anchorId: 'p118-field-1',
          exactQuote:
            '“系统说你超时两分钟扣两块，但真正让你不敢慢下来的不是这两块钱，而是站长早上点名说你拉低了全站‘准时达’考核，下次高峰期好单、顺路大单就不一定排给你了。”'
        },
        {
          index: 2,
          paperId: 'card-chen-2020',
          paperTitle: '“数字控制”下的劳动秩序',
          pageNumber: 124,
          sectionTitle: '四、量化核验：惩罚感知与赶工强度的统计分析',
          anchorId: 'p124-table-2',
          exactQuote:
            'Table 2 模型3：站点早会点名规训频次 β = 0.214** (0.062)，专送骑手身份虚拟变量由 0.122* 降至 0.074（不显著），调整后 R² = 0.418。'
        },
        {
          index: 3,
          paperId: 'card-chen-2020',
          paperTitle: '“数字控制”下的劳动秩序',
          pageNumber: 129,
          sectionTitle: '五、结论与制度边界讨论',
          anchorId: 'p129-prose-2',
          exactQuote:
            '本文田野主要集中于北京核心城区的高密度专送站点……在三四线城市县域代理站或纯众包零散运力场景中，站长的科层控制力度与系统派单密集度可能会出现显著衰减。'
        }
      ],
      suggestedConcept: {
        term: '嵌套式科层算法控制',
        englishName: 'Nested Bureaucratic-Algorithmic Control',
        definition: '平台将刚性时间算法嵌入线下站点早会通报、排班裁量与绩效面子压力的复合控制架构。',
        operationalizationSummary: '测量指标：系统预计时间压迫感、惩罚扣款敏感度、站长早会点名通报频次。'
      }
    }
  ]
};

export const INITIAL_READER_HIGHLIGHTS: ReaderHighlightItem[] = [
  {
    id: 'rh-1',
    paperId: 'card-chen-2020',
    pageNumber: 118,
    anchorId: 'p118-field-1',
    color: 'sage',
    quote:
      '真正让你不敢慢下来的不是这两块钱，而是站长早上点名说你拉低了全站‘准时达’考核，下次高峰期好单、顺路大单就不一定排给你了。',
    note: '关键经验证据：证明线下站长裁量权才是算法威慑落地的中介开关。',
    createdAt: '昨日 21:14'
  },
  {
    id: 'rh-2',
    paperId: 'card-chen-2020',
    pageNumber: 129,
    anchorId: 'p129-prose-2',
    color: 'crimson',
    quote:
      '在三四线城市县域代理站或纯众包零散运力场景中，站长的科层控制力度与系统派单密集度可能会出现显著衰减。',
    note: '外推存疑边界：需在《张力矩阵》中与北美去人际化模式对照。',
    createdAt: '昨日 21:30'
  }
];

export const INITIAL_READER_NOTES: ReaderNoteCard[] = [
  {
    id: 'rn-1',
    paperId: 'card-chen-2020',
    pageNumber: 118,
    anchorId: 'p118-field-1',
    kind: 'highlight',
    color: 'sage',
    title: '经验证据 · 站点早会点名与派单裁量权',
    quoteExcerpt:
      '“真正让你不敢慢下来的不是这两块钱，而是站长早上点名说你拉低了全站‘准时达’考核，下次高峰期好单、顺路大单就不一定排给你了。”',
    bodyText: '证明中国专送体系的算法控制高度依赖线下站长对高峰期好单的二次分配权。',
    createdAt: '昨日 21:14'
  },
  {
    id: 'rn-2',
    paperId: 'card-chen-2020',
    pageNumber: 124,
    anchorId: 'p124-table-2',
    kind: 'saved_ai',
    title: 'AI 可追溯析出 · Table 2 站点科层中介效应',
    segments: [
      {
        text: 'Table 2 显示，纳入「站点早会点名规训频次」后（β = 0.214**），专送骑手身份虚拟变量由显著变为不显著（0.122* → 0.074），提示科层中介承担了约 21.6% 的惩罚传导',
        citationIndices: [1]
      },
      {
        text: '。',
        citationIndices: []
      }
    ],
    citations: [
      {
        index: 1,
        paperId: 'card-chen-2020',
        paperTitle: '“数字控制”下的劳动秩序',
        pageNumber: 124,
        sectionTitle: '四、量化核验：惩罚感知与赶工强度的统计分析',
        anchorId: 'p124-table-2',
        exactQuote:
          'Table 2 模型3：站点早会点名规训频次 β = 0.214** (0.062)，专送骑手身份虚拟变量降至 0.074，R² = 0.418。'
      }
    ],
    suggestedConcept: {
      term: '站点科层中介效应',
      englishName: 'Depot-Level Bureaucratic Mediation',
      definition: '线下站点通过早会点名与派单权重裁量，将抽象算法惩罚转化为具身化组织压力的中介机制。',
      operationalizationSummary: '操作化测量：站长早会点名频次（周/次）与高峰大单分配倾斜度。'
    },
    createdAt: '昨日 21:22'
  },
  {
    id: 'rn-3',
    paperId: 'card-chen-2020',
    pageNumber: 129,
    anchorId: 'p129-prose-2',
    kind: 'highlight',
    color: 'crimson',
    title: '制度边界存疑 · 北京高密度城区样本外推局限',
    quoteExcerpt:
      '“在三四线城市县域代理站或纯众包零散运力场景中，站长的科层控制力度与系统派单密集度可能会出现显著衰减。”',
    bodyText: '下一步可对比 Rosenblat (2016) 北美去人际化场景，检验外包层级作为调节变量的作用。',
    createdAt: '昨日 21:30'
  }
];
