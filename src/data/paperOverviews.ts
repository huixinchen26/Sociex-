import {
  CollectionExtraPaper,
  LiteratureCard,
  ReferenceTraceItem
} from './scholarData';
import { ReaderPaperDocument } from './readerDocuments';

export type OverviewDimensionKey =
  | 'theoreticalPremises'
  | 'fieldAndSample'
  | 'operationalizationMetrics'
  | 'conclusionsAndBoundaries';

export interface OverviewOperationalMetric {
  id: string;
  indicator: string;
  measurement: string;
  humanEdited?: boolean;
}

export interface OverviewBulletItem {
  id: string;
  text: string;
  humanEdited?: boolean;
}

export interface PaperOverviewProfile {
  paperId: string;
  title: string;
  subtitle?: string;
  authorsDisplay: string;
  journalYearDisplay: string;
  pagesDisplay: string;
  fieldAnchor: string;
  methodSummary: string;
  citationFormatted: string;
  abstractOriginal: string;
  abstractZh: string;
  theoreticalPremises: OverviewBulletItem[];
  fieldAndSample: OverviewBulletItem[];
  operationalizationMetrics: OverviewOperationalMetric[];
  conclusionsAndBoundaries: OverviewBulletItem[];
}

export const INITIAL_PAPER_OVERVIEWS: Record<string, PaperOverviewProfile> = {
  'card-chen-2020': {
    paperId: 'card-chen-2020',
    title: '“数字控制”下的劳动秩序——外卖骑手的劳动控制研究',
    subtitle: 'Labor Order under Digital Control: A Study of Food Delivery Riders',
    authorsDisplay: '陈龙',
    journalYearDisplay: '《社会学研究》 · 2020年第6期',
    pagesDisplay: 'pp. 113–135',
    fieldAnchor: '2018–2020 北京外卖专送站点（中关村 / 五道口商圈）',
    methodSummary: '参与式观察 · 入职骑手民族志（5个半月）',
    citationFormatted:
      '陈龙，2020，《“数字控制”下的劳动秩序——外卖骑手的劳动控制研究》，《社会学研究》第6期，第113–135页。',
    abstractOriginal:
      '伴随互联网平台经济兴起，外卖骑手的劳动过程成为检视数字时代劳动控制转型的重要窗口。本文基于笔者在北京某外卖专送站点历时五个半月的入职参与式观察，揭示平台资本如何通过“数字控制”体系重构骑手劳动秩序：一方面，后台算法借助实时定位、倒计时罚则与积分等级制压缩了传统工业车间中工人保留工时的博弈弹性；另一方面，平台并未真正实现“去组织化”的纯软件统治，而是依托区域代理商与基层专送站长的人格化奖惩与早会规训，形成“算法刚性指令 + 站点组织中介”的双层控制架构。',
    abstractZh:
      '【中文原刊导读精要】本文从新马克思主义劳动过程理论出发，指出外卖平台中的“数字控制”并非单一的技术黑箱压迫，而是高度依赖于中国专送外包体制下的“站长—代理商”层级中介。实时路径追踪、超时重罚与动态积分排名使传统的“赶工游戏”失去了留存工时缓冲带的空间，促成工人“自主服从”与高压竞速并存的新劳动秩序。',
    theoreticalPremises: [
      {
        id: 'chen-tp-1',
        text: '承接布若威（Burawoy, 1979）“赶工游戏”与劳动过程控制谱系，追问数字算法是否仍依赖工人的车间自愿同意。'
      },
      {
        id: 'chen-tp-2',
        text: '批判“技术去人际化”单一叙事：主张平台资本在剥离劳动法雇佣责任的同时，仍需借助线下科层代理网络兜底出勤稳定性。'
      },
      {
        id: 'chen-tp-3',
        text: '核心命题：“数字控制”是由技术算法刚性与基层站点人情裁量共同耦合而成的双层治理结构。'
      }
    ],
    fieldAndSample: [
      {
        id: 'chen-fs-1',
        text: '田野地点：北京市海淀区中关村与五道口周边 2 个美团/饿了么专送站点（高密度高校与写字楼商圈）。'
      },
      {
        id: 'chen-fs-2',
        text: '进入方式与时长：研究者隐匿身份正式应聘全职专送骑手，完成连续 5 个半月跟车与跑单，累计记录田野笔记 14 万字。'
      },
      {
        id: 'chen-fs-3',
        text: '访谈样本：深度访谈专送骑手 38 名、基层站长 4 名及区域调度主管 2 名，涵盖不同积分段位与入职年限。'
      }
    ],
    operationalizationMetrics: [
      {
        id: 'chen-om-1',
        indicator: '算法刚性强制度',
        measurement: '订单秒级倒计时压减幅度、超时阶梯扣款率（2–8元/单）及系统强制派单拒单惩罚权重。'
      },
      {
        id: 'chen-om-2',
        indicator: '站点组织中介强度',
        measurement: '早会考勤点名频次、站长请假/免罚审批裁量权、同站骑手排班连坐约束。'
      },
      {
        id: 'chen-om-3',
        indicator: '同意制造剩余弹性',
        measurement: '骑手跨等级冲单积分跃迁动机 vs 拒绝派单或隐匿工时的制度可行性空间。'
      }
    ],
    conclusionsAndBoundaries: [
      {
        id: 'chen-cb-1',
        text: '核心结论：外卖系统利用实时 GPS 与动态单价削弱了工人调节劳动节奏的缓冲带，使“赶工游戏”退化为高度内卷化的竞速生存。'
      },
      {
        id: 'chen-cb-2',
        text: '组织边界限定：本研究结论高度根植于“全职专送 + 站点外包”模式；对于无固定站长的“众包骑手”，组织中介约束显著减弱。'
      },
      {
        id: 'chen-cb-3',
        text: '空间抽样局限：北京高密度核心商圈订单充沛、单价竞争激烈，三四线低线城市骑手的弹性空间尚需额外检验。'
      }
    ]
  },

  'card-rosenblat-2016': {
    paperId: 'card-rosenblat-2016',
    title:
      'Algorithmic Labor and Information Asymmetries: A Case Study of Uber’s Drivers',
    subtitle: '算法劳动与信息不对称：基于 Uber 司机的案例研究（《算法霸权》实证基准）',
    authorsDisplay: 'Alex Rosenblat & Luke Stark',
    journalYearDisplay: 'International Journal of Communication · 2016 · Vol. 10',
    pagesDisplay: 'pp. 3758–3784',
    fieldAnchor: '北美大都市圈 Uber 网约车平台（2014–2015 线上司机论坛与界面）',
    methodSummary: '数字界面民族志 · 司机在线社群文本追踪（9个月）',
    citationFormatted:
      'Rosenblat, A., & Stark, L. (2016). Algorithmic labor and information asymmetries: A case study of Uber’s drivers. International Journal of Communication, 10, 3758–3784.',
    abstractOriginal:
      'While Uber claims to be a neutral technology intermediary connecting independent contractors with passengers, our ethnographic study of Uber driver forums and app interfaces demonstrates how algorithmic management shapes labor conditions through structural information asymmetries. By deploying blind passenger acceptance, opaque surge pricing notifications, predictive scheduling prompts, and automated deactivation thresholds based on 4.6-star ratings, Uber exercises soft yet pervasive algorithmic control without direct human supervisors.',
    abstractZh:
      '尽管 Uber 宣称自身只是连接独立承包商与乘客的中立技术中介，本文通过对北美司机在线论坛及客户端界面的 9 个月数字民族志观察，揭示平台如何借助结构性信息不对称实施系统性算法管理：通过“盲派接单”（隐匿目的地与预估收益）、不透明的动态溢价热力图、心理助推弹窗以及基于 4.6 星评分的自动停权机制，平台在无需人类工头直接干预的情况下实现了高度精细的软件控制。',
    theoreticalPremises: [
      {
        id: 'ros-tp-1',
        text: '信息不对称（Information Asymmetry）并非市场偶然摩擦，而是平台算法主动设计用以剥夺劳动者议价能力的核心治理工具。'
      },
      {
        id: 'ros-tp-2',
        text: '批判“独立承包商自由接单”的话语修辞：指出形式上的上下线自由被界面交互助推（Nudging）与评分惩罚深度架空。'
      },
      {
        id: 'ros-tp-3',
        text: '去人际化软件规训：提出算法界面可以完全替代传统科层制中的中层工头，实现远程、分散化的控制执行。'
      }
    ],
    fieldAndSample: [
      {
        id: 'ros-fs-1',
        text: '经验场域：北美 UberX / UberBlack 网约车生态（无实体派驻站点，司机以独立承包商身份通过 App 直连平台）。'
      },
      {
        id: 'ros-fs-2',
        text: '数据来源：持续 9 个月追踪 UberPeople 等大型司机论坛讨论帖、App 客户端弹窗截图与司机群组访谈。'
      },
      {
        id: 'ros-fs-3',
        text: '观察窗口：2014 年秋至 2015 年夏，覆盖平台推行盲派规则与多次费率调整的关键周期。'
      }
    ],
    operationalizationMetrics: [
      {
        id: 'ros-om-1',
        indicator: '盲派信息遮蔽度',
        measurement: '司机在 15 秒接单倒计时内无法获知乘客目的地与预估车费比例。'
      },
      {
        id: 'ros-om-2',
        indicator: '动态溢价透明度',
        measurement: '热力图红色峰值区域更新延迟时长与司机赶赴途中溢价消失率。'
      },
      {
        id: 'ros-om-3',
        indicator: '算法停权阈值',
        measurement: '最近 500 单平均星级低于 4.6 星或连续拒单触发系统自动封号概率。'
      }
    ],
    conclusionsAndBoundaries: [
      {
        id: 'ros-cb-1',
        text: '核心发现：平台以不对称信息和软件界面取代人类工头，使分散在各地的独立承包商在形式自主下承受事实上的高度控制。'
      },
      {
        id: 'ros-cb-2',
        text: '跨情境制度警告：北美“平台直连独立承包商”模型缺乏实体站点层级的中间代理商，不宜直接外推至中国专送外包体制。'
      },
      {
        id: 'ros-cb-3',
        text: '能动性盲区：本文侧重平台界面支配与论坛抱怨文本，对高密度城市聚集场域下线下社群互助与集体反制关注较少。'
      }
    ]
  },

  'card-sun-2019': {
    paperId: 'card-sun-2019',
    title: 'Your Order, Their Labor: An Exploration of Algorithms and Laboring on Food Delivery Platforms in China',
    subtitle: '你的订单，他们的劳动：中国外卖平台算法与劳动过程探析（《逆向算法实践》）',
    authorsDisplay: 'Ping Sun（孙萍）',
    journalYearDisplay: 'Chinese Journal of Communication · 2019 · Vol. 12(3)',
    pagesDisplay: 'pp. 308–323（中文译参 pp. 50–61）',
    fieldAnchor: '2017–2019 北京与上海高密度外卖商圈及同城骑手微信群',
    methodSummary: '多点田野民族志 · STS 行动者网络 · 线上微信群参与观察',
    citationFormatted:
      'Sun, P. (2019). Your order, their labor: An exploration of algorithms and laboring on food delivery platforms in China. Chinese Journal of Communication, 12(3), 308–323.',
    abstractOriginal:
      'Focusing on food delivery platforms in China, this article conceptualizes algorithms not as unilateral instruments of domination but as contested sociotechnical assemblages mediated by riders’ embodied tactics. Drawing on multi-sited ethnographic fieldwork in Beijing and Shanghai, I coin the concept of “reverse algorithmic practices” to illuminate how couriers exploit system loopholes—such as cross-platform order switching, pre-emptive arrival clicking, and real-time WeChat group intelligence sharing—to reclaim temporal autonomy and mitigate infrastructural vulnerabilities.',
    abstractZh:
      '本文聚焦中国外卖平台的算法运行与劳动实践，反对将算法视为单向度、铁板一块的统治机器，而是将其界定为充满协商、试探与日常博弈的社会技术集合体。基于在北京与上海多点商圈及骑手微信群开展的长期田野考察，本文提出“逆向算法实践”（Reverse Algorithmic Practices）概念：骑手通过同城微信群路况互助、提前点击“已到店/已送达”卡点报备、多平台接单切换与非正式转单网络，积极利用规则缝隙重夺局部时间自主权。',
    theoreticalPremises: [
      {
        id: 'sun-tp-1',
        text: '引入科学技术研究（STS）与行动者网络视角，强调算法与劳动者身体、手机硬件及城市空间共同构成动态交互网络。'
      },
      {
        id: 'sun-tp-2',
        text: '反驳“算法黑箱必然导致绝对原子化顺从”的悲观判断，提出微观能动性与“逆向算法实践”分析框架。'
      },
      {
        id: 'sun-tp-3',
        text: '空间与通讯社群的中介作用：高密度商圈物理共在与微信群即时通讯网络能够有效降低零工非正式集体互助的门槛。'
      }
    ],
    fieldAndSample: [
      {
        id: 'sun-fs-1',
        text: '田野场域：北京、上海大型商业综合体周边取餐聚点与多个跨区域骑手微信互助群。'
      },
      {
        id: 'sun-fs-2',
        text: '调查方法：结合面对面半结构化访谈（49 名全职与众包骑手）、商圈蹲点跟随及长达两年的线上群聊日志跟踪。'
      },
      {
        id: 'sun-fs-3',
        text: '比较样本：同时覆盖系统约束较强的“专送骑手”与灵活性更高的“众包骑手”。'
      }
    ],
    operationalizationMetrics: [
      {
        id: 'sun-om-1',
        indicator: '系统卡点博弈频次',
        measurement: '在未实际抵达商户或客户门前时提前触发状态上报（“卡点”）及虚假异常报备的使用频率。'
      },
      {
        id: 'sun-om-2',
        indicator: '多平台切单与转单率',
        measurement: '骑手同时开启多个配送 App 挑单或通过微信群私下转派顺路订单的比例。'
      },
      {
        id: 'sun-om-3',
        indicator: '微信社群情报互助密度',
        measurement: '同城微信群内每日共享查车点、保安封控口、出餐慢商户预警等实时非正式信息的频次。'
      }
    ],
    conclusionsAndBoundaries: [
      {
        id: 'sun-cb-1',
        text: '核心发现：骑手并非被算法完全驯服的原子化个体，而是发展出一套依附于城市聚点与微信社群的“逆向算法实践”日常战术。'
      },
      {
        id: 'sun-cb-2',
        text: '结构边界提醒：此类缝隙自主权主要是应对苛刻考核的“生存性调适”，往往需以更长在岗时长或自我加速为代价，难以撼动平台定价主导权。'
      },
      {
        id: 'sun-cb-3',
        text: '城市密度依赖：当场域转向订单稀疏的低线城市或分散区域时，物理聚点与群聊互助网络的支撑力会明显下降。'
      }
    ]
  },

  'card-zhang-2025': {
    paperId: 'card-zhang-2025',
    title: '大语言模型模拟与平台劳动者行为预测的效度边界检验',
    subtitle: 'Validity Boundaries of LLM-Based Multi-Agent Simulations in Platform Labor Research',
    authorsDisplay: '张某、李某等',
    journalYearDisplay: '《计算社会科学前沿》（待刊工作论文） · 2025',
    pagesDisplay: 'pp. 1–24（重点 Table 2 & Section 4）',
    fieldAnchor: '中文外卖田野语料校准集 vs GPT-4o / Claude 多智能体仿真实验',
    methodSummary: '计算社会科学 · 多智能体仿真（ABM）与田野基准对照',
    citationFormatted:
      '张某、李某等，2025，《大语言模型模拟与平台劳动者行为预测的效度边界检验》，《计算社会科学前沿》工作论文，第1–24页。',
    abstractOriginal:
      '大语言模型驱动的多智能体仿真（LLM-based ABM）正越来越多地被用于政策冲击预测与劳动行为推演，但其在非西方、高度制度嵌套场景中的外部效度尚未得到系统检验。本文通过对比未经本土边界校准的通用 LLM 智能体仿真与真实外卖骑手田野观测数据，发现纯 LLM 模拟在预测超时拒单率、站点人情顺从度与极端天气跑单弹性时存在显著的“硅基同质化偏误”（Silicon Sampling Bias）：智能体过度依循理性经济人假设而低估了基层站长裁量、家庭生计刚性与身体耐受极限的约束效应。',
    abstractZh:
      '【方法论校准核心提示】本研究检验大语言模型多智能体模拟能否替代真实田野考察。实验结果表明，仅输入通用平台规则而不注入“中国专送站点人情惩罚”“家庭刚性生计约束”与“身体疲劳累积”参数的 LLM 智能体，会出现显著的“硅基同质化偏误”——即模拟骑手比真实骑手更像“理性经济人”，从而严重高估了策略性拒单比例而低估了组织规训的有效性。',
    theoreticalPremises: [
      {
        id: 'zhang-tp-1',
        text: '反思“硅基样本”（Silicon Samples）替代人类被试的方法论乐观主义，确立计算模拟的“制度边界校准”前提。'
      },
      {
        id: 'zhang-tp-2',
        text: '主张多智能体仿真与传统质性民族志应构成“先导假说推演—田野归纳校准”的混合研究闭环，而非相互替代。'
      },
      {
        id: 'zhang-tp-3',
        text: '揭示大模型预训练语料中西方独立承包商与理性选择偏见对本土劳动行为模拟的隐性扭曲。'
      }
    ],
    fieldAndSample: [
      {
        id: 'zhang-fs-1',
        text: '实验组（纯通用提示 LLM 智能体）：构建 300 个未注入本土站点规则与身体约束参数的模拟骑手代理，运行 30 天派单压力测试。'
      },
      {
        id: 'zhang-fs-2',
        text: '对照组（田野校准智能体 + 真实观测基准）：对照陈龙（2020）与孙萍（2019）实证田野参数，检验不同惩罚梯度下的策略分布拟合度。'
      },
      {
        id: 'zhang-fs-3',
        text: '核心回归表（Table 2）：检验“站点层级惩罚感知”“生计刚性约束”与“硅基同质化残差”之间的统计显著性。'
      }
    ],
    operationalizationMetrics: [
      {
        id: 'zhang-om-1',
        indicator: '硅基同质化偏误指数',
        measurement: 'LLM 智能体群体决策方差与真实田野骑手群组策略方差之间的KL散度偏离值。'
      },
      {
        id: 'zhang-om-2',
        indicator: '超时拒单模拟误差率',
        measurement: '模拟条件下骑手触发拒单阈值的预测比例与真实专送站点观测拒单率（p < 0.01）之差。'
      },
      {
        id: 'zhang-om-3',
        indicator: '制度参数校准增益',
        measurement: '引入“站长人情罚则 + 身体疲劳系数”后模型决策分布拟合度（R²）提升幅度。'
      }
    ],
    conclusionsAndBoundaries: [
      {
        id: 'zhang-cb-1',
        text: '核心结论：未经本土制度参数与身体风险校准的 LLM 模拟会系统性低估科层中介与生计压力，存在严重的“硅基同质化偏误”。'
      },
      {
        id: 'zhang-cb-2',
        text: '方法论建议：计算社科研究应先以参与式田野提炼情景变量，再交由多智能体开展反事实压力测试。'
      },
      {
        id: 'zhang-cb-3',
        text: '模型代际局限：实验主要基于 2024–2025 年主流闭源大模型快照，未穷尽未来推理型长上下文模型的参数敏感度。'
      }
    ]
  },

  'ref-burawoy-1979': {
    paperId: 'ref-burawoy-1979',
    title: 'Manufacturing Consent: Changes in the Labor Process under Monopoly Capitalism',
    subtitle: '制造同意：垄断资本主义下劳动过程的变迁（经典理论基线）',
    authorsDisplay: 'Michael Burawoy（迈克尔·布若威）',
    journalYearDisplay: 'University of Chicago Press · 1979',
    pagesDisplay: 'pp. 51–74（第4章：Thirty Years of Making Out）',
    fieldAnchor: '1974–1975 美国芝加哥联合引擎公司（Allied）机械制造车间',
    methodSummary: '车间民族志 · 参与式观察（重返布莱尔30年后同一工厂）',
    citationFormatted:
      'Burawoy, M. (1979). Manufacturing consent: Changes in the labor process under monopoly capitalism. University of Chicago Press.',
    abstractOriginal:
      'Why do workers work as hard as they do? Challenging Braverman’s exclusive emphasis on coercive managerial deskilling, Burawoy draws on his ten-month participant observation as a machine operator in a Chicago factory to argue that control under monopoly capitalism operates by manufacturing consent on the shop floor. Through playing the game of “making out”—striving to exceed piece-rate quotas within informal rules and shop-floor autonomy—workers actively obscure and secure surplus value extraction while reproducing managerial order.',
    abstractZh:
      '工人为什么愿意如此卖力地工作？针对布雷弗曼（Braverman）偏重资方强制控制与去技能化的论断，布若威基于在芝加哥一家垄断资本机械厂担任十个月车床操作工的亲身民族志，提出垄断资本主义车间通过“制造同意”而非单纯强迫来维系控制：资方通过内部劳动力市场与局部让渡车间自主权，引导工人自愿投身于追求超额计件定额的“赶工游戏”（Making Out），在日常竞赛快感中亲手再生产出剩余价值剥削与资本统治秩序。',
    theoreticalPremises: [
      {
        id: 'bur-tp-1',
        text: '批判传统强制控制视角：提出“掩蔽与获取剩余价值”不仅依赖惩罚威胁，更依赖工人主体的自愿配合（Consent）。'
      },
      {
        id: 'bur-tp-2',
        text: '“赶工游戏”（Making Out）机制：只要游戏规则保有一定弹性且带来心理成就感，参与者便会在竞赛中认同规则本身。'
      },
      {
        id: 'bur-tp-3',
        text: '内部劳动力市场与“内部国家”：将车间矛盾转化为工人之间或班组内部的技术/定额博弈，消解阶级对抗。'
      }
    ],
    fieldAndSample: [
      {
        id: 'bur-fs-1',
        text: '田野地点：芝加哥南部重工业区联合公司（Allied Corporation）引擎制造部门机械加工车间。'
      },
      {
        id: 'bur-fs-2',
        text: '历时纵向对照：恰逢唐纳德·罗伊（Donald Roy）1944–1945 年在同一家工厂（Geer）开展研究整整三十年后，形成经典跨代比较。'
      },
      {
        id: 'bur-fs-3',
        text: '田野角色：研究者全职操作立式转塔车床十个月，直接参与计件定额结算与工友间“存留工时”（Bank/Kitty）互助。'
      }
    ],
    operationalizationMetrics: [
      {
        id: 'bur-om-1',
        indicator: '超额计件达成率（Making Out Rate）',
        measurement: '工人单班产出超过 100% 基准定额并稳定维持在 125%–140% 奖金甜蜜区的班次占比。'
      },
      {
        id: 'bur-om-2',
        indicator: '“存留工时”缓冲带（The Kitty）',
        measurement: '工人在易完成定额的工序中隐瞒超额工时并转结至难加工工序以平滑收益波动的操作空间。'
      },
      {
        id: 'bur-om-3',
        indicator: '辅助工段横向冲突频次',
        measurement: '操作工与领料员、质检员、调度员围绕工时定额分配产生的水平摩擦替代劳资纵向冲突的程度。'
      }
    ],
    conclusionsAndBoundaries: [
      {
        id: 'bur-cb-1',
        text: '经典基线结论：“同意”是在生产点内部通过相对自主的游戏参与制造出来的，而非单纯来自外部意识形态灌输。'
      },
      {
        id: 'bur-cb-2',
        text: '数字时代的演进张力：1970s 机械车间具有相对稳定的纸面计件定额与物理隐瞒工时空间，这正是陈龙（2020）指出数字平台已大幅压缩的前置条件。'
      },
      {
        id: 'bur-cb-3',
        text: '雇佣制度前提：该车间具备强工会保护与稳定内部晋升阶梯，与现代平台经济的零工契约高度异质。'
      }
    ]
  },

  'extra-gov-1': {
    paperId: 'extra-gov-1',
    title: '“指尖上的形式主义”：政务 APP 留痕考核与基层科层避责逻辑',
    subtitle: 'Digital Formalism and Blame Avoidance in Chinese Grassroots Governance',
    authorsDisplay: '基层治理研究组',
    journalYearDisplay: '《公共管理学报》 · 2023年第3期',
    pagesDisplay: 'pp. 44–58',
    fieldAnchor: '华中某县级市 4 个街镇及 12 个行政村政务工作群',
    methodSummary: '蹲点调研 · 深度访谈（52 人次）· 政务留痕台账梳理',
    citationFormatted:
      '基层治理研究组，2023，《“指尖上的形式主义”：政务 APP 留痕考核与基层科层避责逻辑》，《公共管理学报》第3期，第44–58页。',
    abstractOriginal:
      '政务信息化原本旨在打破基层信息孤岛、提升行政响应效率，但在压力型体制与高频可视化考核的叠加下，多地基层却演化出普遍的“指尖上的形式主义”。本文基于华中某县级市四个街镇的蹲点调研，剖析政务 APP 留痕考核如何诱导街镇干部将大量行政精力转向拍照打卡、电子台账美化和即时回传，形成“重留痕、轻实质”的防御性避责执行逻辑。',
    abstractZh:
      '本研究揭示在“属地管理 + 责任倒查”体制下，政务数字化工具并未自动带来高效减负，反而因上级部门对“可见性证据”的刚性偏好，促使基层干部将“电子留痕合规”置于“实际问题解决”之前，把技术工具转化为自保式的避责缓冲盾。',
    theoreticalPremises: [
      {
        id: 'gov1-tp-1',
        text: '整合“压力型体制”与街头官僚避责理论（Blame Avoidance），解释技术透明化为何意外催生形式化留痕。'
      },
      {
        id: 'gov1-tp-2',
        text: '区分“工具性效率”与“问责性留痕”：当考核权重高度绑定系统可见指标时，目标置换成为理性生存策略。'
      }
    ],
    fieldAndSample: [
      {
        id: 'gov1-fs-1',
        text: '田野地点：华中地区某县级市 4 个街镇政府办、综治网格中心及下辖 12 个村居。'
      },
      {
        id: 'gov1-fs-2',
        text: '调查方式：驻点跟班调研 45 天，核查各类政务 APP 日均上报频次并访谈 52 名基层工作人员。'
      }
    ],
    operationalizationMetrics: [
      {
        id: 'gov1-om-1',
        indicator: '数字留痕行政负荷比',
        measurement: '基层工作人员每日用于拍照上传、填表打卡耗时占总有效工时百分比。'
      },
      {
        id: 'gov1-om-2',
        indicator: '防御性留痕密度',
        measurement: '非考核明确要求但为防范追责而主动留存微信截图与工作照片的冗余台账比例。'
      }
    ],
    conclusionsAndBoundaries: [
      {
        id: 'gov1-cb-1',
        text: '数字留痕把不可见的现场协调成本转嫁给基层，推动科层运行逻辑从“解决导向”滑向“合规自保导向”。'
      },
      {
        id: 'gov1-cb-2',
        text: '制度边界：该发现主要适用于考核指标碎片化且追责机制严厉的县乡综合岗位，专业垂直执法部门表现有所差异。'
      }
    ]
  },

  'extra-gov-2': {
    paperId: 'extra-gov-2',
    title: '技术赋能抑或技术赋压？县域网格化治理中的条块张力分析',
    subtitle: 'Empowerment or Pressure? Tiao-Kuai Tensions in County Grid Governance',
    authorsDisplay: '周某 & 李某',
    journalYearDisplay: '《社会学研究》 · 2024年第1期',
    pagesDisplay: 'pp. 76–98',
    fieldAnchor: '长三角某区县社会治理综合网格中心',
    methodSummary: '组织民族志 · 3.2 万条网格派单流转日志量化分析',
    citationFormatted:
      '周某、李某，2024，《技术赋能抑或技术赋压？县域网格化治理中的条块张力分析》，《社会学研究》第1期，第76–98页。',
    abstractOriginal:
      '依托区县网格化平台收集的 3.2 万条事件派单与流转日志，结合在网格中心的组织民族志观察，本文检验了平台派单机制如何重构中国基层治理中的“条块关系”。研究表明，数字派单使原本分散于不同职能“条线”的巡查与处置责任通过标准工单直接下沉至“块上”社区网格员，在压缩属地非正式协调弹性的同时，加剧了责任超载与推诿返工。',
    abstractZh:
      '【定性+日志混合研究摘要】本文打破“数字派单必然扁平提效”的假设，指出条线部门借助统一工单系统将大量跨部门灰色事项合规转派至基层网格员，反而引发了新型“技术赋压”与工单空转现象。',
    theoreticalPremises: [
      {
        id: 'gov2-tp-1',
        text: '从组织社会学“条块关系”与不完全契约视角切入，分析工单系统对基层属地自由裁量权的制度收编。'
      }
    ],
    fieldAndSample: [
      {
        id: 'gov2-fs-1',
        text: '样本数据：长三角某区县网格中心连续 12 个月 32,418 条流转工单日志 + 28 名网格员与科室负责人访谈。'
      }
    ],
    operationalizationMetrics: [
      {
        id: 'gov2-om-1',
        indicator: '条线下沉工单占比',
        measurement: '原属条线职能部门但经平台流转由社区网格员兜底巡查处置的工单比例。'
      },
      {
        id: 'gov2-om-2',
        indicator: '工单退回重派率',
        measurement: '因权责边界模糊在部门间往返退回超过 2 次以上的争议事件占比。'
      }
    ],
    conclusionsAndBoundaries: [
      {
        id: 'gov2-cb-1',
        text: '技术系统若未同步改革条块权责清单与考核激励，工单透明化极易演变为单向度的压力下沉工具。'
      }
    ]
  },

  'extra-wood-2019': {
    paperId: 'extra-wood-2019',
    title: 'Good Gig, Bad Gig: Autonomy and Algorithmic Control in the Global Gig Economy',
    subtitle: '好零工，坏零工：全球远程零工经济中的自主性与算法控制',
    authorsDisplay: 'Alex J. Wood, Mark Graham, Vili Lehdonvirta & Isis Hjorth',
    journalYearDisplay: 'Work, Employment and Society · 2019 · Vol. 33(1)',
    pagesDisplay: 'pp. 56–75',
    fieldAnchor: '东南亚与撒哈拉以南非洲跨境远程零工市场（Upwork / Fiverr）',
    methodSummary: '跨国半结构化访谈（107人）与大规模问卷调查（679份）',
    citationFormatted:
      'Wood, A. J., Graham, M., Lehdonvirta, V., & Hjorth, I. (2019). Good gig, bad gig: Autonomy and algorithmic control in the global gig economy. Work, Employment and Society, 33(1), 56–75.',
    abstractOriginal:
      'Based on cross-national interviews (n = 107) and survey data (n = 679) across Southeast Asia and Sub-Saharan Africa, this study examines how algorithmic management operates in remote digital gig work. We show that algorithmic rating systems and global competition simultaneously foster high perceived task autonomy while intensifying extreme work hours, social isolation, and income volatility.',
    abstractZh:
      '基于对东南亚与撒哈拉以南非洲 6 个国家 107 名远程零工劳动者的深度访谈与 679 份跨国问卷，本文揭示远程众包平台如何通过算法评分排名与全球劳动力套利同时制造“高自主性体验”与“极端自我加班、低议价力及社会孤立”的悖论图景。',
    theoreticalPremises: [
      {
        id: 'wood-tp-1',
        text: '挑战“远程数字零工 vs 线下配送零工”二分法：指出基于声誉评分与订单排名的算法控制在远程高技能市场同样强烈，但表现为“高任务自主+高压自我延长工时”。'
      }
    ],
    fieldAndSample: [
      {
        id: 'wood-fs-1',
        text: '调研地区：菲律宾、马来西亚、越南、南非、肯尼亚与尼日利亚等 6 个全球南方国家远程接单劳动者。'
      }
    ],
    operationalizationMetrics: [
      {
        id: 'wood-om-1',
        indicator: '算法声誉依赖度',
        measurement: '平台星级评分波动对次月订单邀约数与时薪报价能力的边际弹性影响。'
      },
      {
        id: 'wood-om-2',
        indicator: '非同步超长工时占比',
        measurement: '为配合欧美发包方时区而处于深夜连续在线抢单状态的比例。'
      }
    ],
    conclusionsAndBoundaries: [
      {
        id: 'wood-cb-1',
        text: '与需要线下集聚的本地配送骑手不同，跨国远程零工缺乏地理共在空间，算法控制更容易导致彻底的社会原子化与过度自我剥削。'
      }
    ]
  }
};

export function resolvePaperOverview(
  paperId: string,
  cards: LiteratureCard[],
  extraRefs: Record<string, ReferenceTraceItem>,
  extraPapers: CollectionExtraPaper[],
  uploadedDoc?: ReaderPaperDocument
): PaperOverviewProfile {
  if (INITIAL_PAPER_OVERVIEWS[paperId]) {
    return INITIAL_PAPER_OVERVIEWS[paperId];
  }

  const matchedCard = cards.find((c) => c.id === paperId);
  if (matchedCard) {
    return {
      paperId: matchedCard.id,
      title: matchedCard.title,
      authorsDisplay: matchedCard.authorsYearShort,
      journalYearDisplay: `${matchedCard.journal} · ${matchedCard.year}`,
      pagesDisplay: matchedCard.pages,
      fieldAnchor: matchedCard.basis.field,
      methodSummary: `${matchedCard.basis.method} · ${matchedCard.basis.theory}`,
      citationFormatted: `${matchedCard.authorsYearShort}, 《${matchedCard.title}》，${matchedCard.journal}（${matchedCard.year}），${matchedCard.pages}。`,
      abstractOriginal: `${matchedCard.oneLineAnswer} 依据「${matchedCard.basis.field}」田野证据与「${matchedCard.basis.method}」分析，该研究在「${matchedCard.basis.theory}」脉络下界定了核心命题边界：${matchedCard.crossContextWarning || '需结合经验场域与制度边界条件审慎外推。'}`,
      abstractZh: `${matchedCard.oneLineAnswer}（田野场域：${matchedCard.basis.field}；方法路径：${matchedCard.basis.method}）。`,
      theoreticalPremises: [
        {
          id: `${paperId}-tp-1`,
          text: `依托「${matchedCard.basis.theory}」构建核心解释路径，回应子问题「${matchedCard.subQuestions.map((s) => s.toUpperCase()).join(' / ') || 'CORE'}」。`
        }
      ],
      fieldAndSample: [
        {
          id: `${paperId}-fs-1`,
          text: `经验场域：${matchedCard.basis.field}（研究方法：${matchedCard.basis.method}）。`
        }
      ],
      operationalizationMetrics: matchedCard.operationalization.map((c, idx) => ({
        id: `${paperId}-om-${idx + 1}`,
        indicator: c.indicator,
        measurement: c.measurement
      })),
      conclusionsAndBoundaries: [
        {
          id: `${paperId}-cb-1`,
          text: `核心结论：${matchedCard.oneLineAnswer}`
        },
        {
          id: `${paperId}-cb-2`,
          text: `外推边界提醒：${matchedCard.crossContextWarning || '需结合具体制度与市场环境限定外推范围。'}`
        }
      ]
    };
  }

  const matchedExtra = extraPapers.find(
    (p) => p.id === paperId || p.traceTargetId === paperId
  );
  if (matchedExtra) {
    return {
      paperId: matchedExtra.id,
      title: matchedExtra.title,
      authorsDisplay: matchedExtra.authorsYearShort,
      journalYearDisplay: `${matchedExtra.journal} · ${matchedExtra.year}`,
      pagesDisplay: matchedExtra.year,
      fieldAnchor: matchedExtra.field,
      methodSummary: `${matchedExtra.method} · ${matchedExtra.theory}`,
      citationFormatted: `${matchedExtra.authorsYearShort}. ${matchedExtra.title}. ${matchedExtra.journal} (${matchedExtra.year}).`,
      abstractOriginal: matchedExtra.oneLineSummary,
      abstractZh: `${matchedExtra.oneLineSummary}（场域：${matchedExtra.field}；方法：${matchedExtra.method}）。`,
      theoreticalPremises: [
        {
          id: `${paperId}-tp-1`,
          text: `理论对话脉络：${matchedExtra.theory}。`
        }
      ],
      fieldAndSample: [
        {
          id: `${paperId}-fs-1`,
          text: `经验场域与方法：${matchedExtra.field}（${matchedExtra.method}）。`
        }
      ],
      operationalizationMetrics: [
        {
          id: `${paperId}-om-1`,
          indicator: matchedExtra.theory,
          measurement: matchedExtra.oneLineSummary
        }
      ],
      conclusionsAndBoundaries: [
        {
          id: `${paperId}-cb-1`,
          text: matchedExtra.oneLineSummary
        }
      ]
    };
  }

  const matchedRef = extraRefs[paperId];
  if (matchedRef) {
    return {
      paperId: matchedRef.id,
      title: matchedRef.title,
      authorsDisplay: matchedRef.authorsYearShort,
      journalYearDisplay: `${matchedRef.journal} · ${matchedRef.year}`,
      pagesDisplay: matchedRef.pages,
      fieldAnchor: matchedRef.basis.field,
      methodSummary: `${matchedRef.basis.method} · ${matchedRef.basis.theory}`,
      citationFormatted: `${matchedRef.authorsYearShort}. ${matchedRef.title}. ${matchedRef.journal}, ${matchedRef.pages}.`,
      abstractOriginal: matchedRef.quote,
      abstractZh: matchedRef.quoteTranslation || matchedRef.quote,
      theoreticalPremises: [
        {
          id: `${paperId}-tp-1`,
          text: `理论定位：${matchedRef.basis.theory}（引证位置：${matchedRef.pages}）。`
        }
      ],
      fieldAndSample: [
        {
          id: `${paperId}-fs-1`,
          text: `田野场域与研究方法：${matchedRef.basis.field}（${matchedRef.basis.method}）。`
        }
      ],
      operationalizationMetrics: matchedRef.operationalization.map((op, idx) => ({
        id: `${paperId}-om-${idx + 1}`,
        indicator: op.indicator,
        measurement: op.measurement
      })),
      conclusionsAndBoundaries: [
        {
          id: `${paperId}-cb-1`,
          text: matchedRef.contextNote
        }
      ]
    };
  }

  if (uploadedDoc) {
    const firstPageSnippet = uploadedDoc.pages
      .slice(0, 2)
      .flatMap((p) => p.blocks.map((b) => b.text))
      .join(' ')
      .slice(0, 420);

    return {
      paperId: uploadedDoc.paperId,
      title: uploadedDoc.title,
      authorsDisplay: uploadedDoc.authorsYear,
      journalYearDisplay: `${uploadedDoc.journal} · ${uploadedDoc.year}`,
      pagesDisplay: uploadedDoc.pageRangeLabel,
      fieldAnchor: '本地导入 PDF 文献（支持全文划词与框选解析）',
      methodSummary: '本地学术文本 · 待人工标注方法论锚点',
      citationFormatted: `${uploadedDoc.authorsYear}，《${uploadedDoc.title}》，${uploadedDoc.journal}（${uploadedDoc.year}）。`,
      abstractOriginal:
        firstPageSnippet ||
        '已载入本地 PDF 文本，可直接点击各结构化维度进行人工精修，或切换至「PDF 原文精读」划词与提问。',
      abstractZh:
        firstPageSnippet ||
        '已载入本地 PDF 文本，可使用右侧 Chat Paper 对全篇方法、样本与结论做即时溯源拆解。',
      theoreticalPremises: [
        {
          id: `${paperId}-tp-1`,
          text: '待梳理核心理论对话脉络（点击此处直接输入或借助右侧 Chat Paper 拆解）。'
        }
      ],
      fieldAndSample: [
        {
          id: `${paperId}-fs-1`,
          text: `文档页数与范围：${uploadedDoc.pageRangeLabel}（点击记录具体田野地点与样本量）。`
        }
      ],
      operationalizationMetrics: [
        {
          id: `${paperId}-om-1`,
          indicator: '核心变量 / 概念',
          measurement: '点击编辑补充文中操作化定义、题项或田野编码规则。'
        }
      ],
      conclusionsAndBoundaries: [
        {
          id: `${paperId}-cb-1`,
          text: '点击补充本文主要发现与跨情境外推边界条件。'
        }
      ]
    };
  }

  return INITIAL_PAPER_OVERVIEWS['card-chen-2020'];
}

export function buildFallbackReaderDoc(
  paperId: string,
  overview: PaperOverviewProfile
): ReaderPaperDocument {
  return {
    paperId,
    title: overview.title,
    englishTitle: overview.subtitle,
    authorsYear: overview.authorsDisplay,
    journal: overview.journalYearDisplay,
    year: overview.journalYearDisplay.match(/\d{4}/)?.[0] || '2024',
    pageRangeLabel: overview.pagesDisplay,
    totalPages: 1,
    defaultStartPage: 1,
    pages: [
      {
        pageNumber: 1,
        sectionTitle: '全文导读与结构化档案摘要页',
        runningHeader: `${overview.authorsDisplay} · ${overview.journalYearDisplay}`,
        blocks: [
          {
            anchorId: `${paperId}-p1-abs`,
            kind: 'abstract',
            column: 1,
            heading: '文献摘要（Abstract）',
            text: overview.abstractOriginal
          },
          {
            anchorId: `${paperId}-p1-zh`,
            kind: 'fieldnote',
            column: 1,
            heading: '中文核心精要',
            text: overview.abstractZh
          },
          {
            anchorId: `${paperId}-p1-theory`,
            kind: 'prose',
            column: 2,
            heading: '理论预设与方法路径',
            text: overview.theoreticalPremises.map((t) => t.text).join(' ')
          },
          {
            anchorId: `${paperId}-p1-field`,
            kind: 'prose',
            column: 2,
            heading: '经验场域与研究边界',
            text: [
              ...overview.fieldAndSample.map((f) => f.text),
              ...overview.conclusionsAndBoundaries.map((c) => c.text)
            ].join(' ')
          }
        ]
      }
    ]
  };
}
