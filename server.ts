import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface CardContextPayload {
  id: string;
  citationIndex: number;
  title: string;
  authors: string;
  authorsYearShort: string;
  journal: string;
  year: string;
  pages: string;
  oneLineAnswer: string;
  crossContextWarning?: string;
  basis: {
    field: string;
    method: string;
    theory: string;
    coreConcept: string;
    shortLabel: string;
  };
  sourceExcerpt: {
    page: string;
    quote: string;
    contextNote: string;
  };
  operationalization: Array<{ indicator: string; measurement: string }>;
  stance?: string;
  notes?: string[];
}

interface ExtraRefPayload {
  id: string;
  title: string;
  authors: string;
  authorsYearShort: string;
  journal: string;
  year: string;
  pages: string;
  basis: {
    field: string;
    method: string;
    theory: string;
    coreConcept: string;
    shortLabel: string;
  };
  quote: string;
  contextNote: string;
  operationalization: Array<{ indicator: string; measurement: string }>;
  notes?: string[];
}

interface TensionPayload {
  id: string;
  dimension: string;
  relation: string;
  leftSource: string;
  leftTargetId: string;
  leftSummary: string;
  rightSource: string;
  rightTargetId: string;
  rightSummary: string;
  boundaryExplanation: string;
  methodologyNote: string;
}

interface WikiConceptPayload {
  id: string;
  term: string;
  englishName: string;
  scholars: string;
  origin: string;
  definition: string;
  operationalizationSummary: string;
  relevance: string;
}

interface EdgePayload {
  relation: string;
  basisMicroNote: string;
  fromId: string;
  toId: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      '未检测到有效的 GEMINI_API_KEY，请在 AI Studio 的 Settings > Secrets 面板中配置后重试。'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('429') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('RESOURCE_EXHAUSTED');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function formatFullResearchContext(body: {
  coreQuestion: string;
  coreScope: string;
  subQuestions: Array<{ id: string; label: string; focusHint: string }>;
  cards: CardContextPayload[];
  extraRefs: ExtraRefPayload[];
  tensionMatrix: TensionPayload[];
  conceptAnchors: WikiConceptPayload[];
  graphEdges: EdgePayload[];
  injectEvidence: boolean;
}) {
  const {
    coreQuestion,
    coreScope,
    subQuestions,
    cards,
    extraRefs,
    tensionMatrix,
    conceptAnchors,
    graphEdges,
    injectEvidence
  } = body;

  const subQBlock = subQuestions
    .filter((q) => q.id !== 'all')
    .map((q) => `- ${q.label}（聚焦：${q.focusHint}）`)
    .join('\n');

  const litBlock = cards
    .map((c) => {
      const base = [
        `[${c.id}] ${c.authorsYearShort}《${c.title}》（${c.journal}, ${c.year}, ${c.pages}）`,
        `  讨论基石：经验场域=${c.basis.field} | 研究方法=${c.basis.method} | 理论预设=${c.basis.theory} | 核心概念=${c.basis.coreConcept}`,
        `  核心回答：${c.oneLineAnswer}`,
        `  研究者当前立场：${c.stance === 'adopted' ? '已采纳' : c.stance === 'tension' ? '存在张力/存疑' : '待裁定'}`
      ];
      if (c.crossContextWarning) {
        base.push(`  跨情境边界警告：${c.crossContextWarning}`);
      }
      if (injectEvidence) {
        base.push(
          `  原文摘录（${c.sourceExcerpt.page}）：${c.sourceExcerpt.quote}`,
          `  方法论与语境注记：${c.sourceExcerpt.contextNote}`,
          `  操作化测量指标：${c.operationalization
            .map((op) => `${op.indicator}（${op.measurement}）`)
            .join('；')}`
        );
      }
      if (c.notes && c.notes.length > 0) {
        base.push(`  研究者批注：${c.notes.join(' | ')}`);
      }
      return base.join('\n');
    })
    .join('\n\n');

  const extraBlock = extraRefs
    .map((r) => {
      const lines = [
        `[${r.id}] ${r.authorsYearShort}《${r.title}》（${r.journal}, ${r.year}, ${r.pages}）`,
        `  讨论基石：经验场域=${r.basis.field} | 研究方法=${r.basis.method} | 理论预设=${r.basis.theory}`
      ];
      if (injectEvidence) {
        lines.push(
          `  原文摘录（${r.pages}）：${r.quote}`,
          `  方法与语境说明：${r.contextNote}`,
          `  操作化指标：${r.operationalization
            .map((op) => `${op.indicator}（${op.measurement}）`)
            .join('；')}`
        );
      }
      if (r.notes && r.notes.length > 0) {
        lines.push(`  研究者批注：${r.notes.join(' | ')}`);
      }
      return lines.join('\n');
    })
    .join('\n\n');

  const tensionBlock = tensionMatrix
    .map(
      (t) =>
        `- 议题：${t.dimension} | 关系：${t.relation}\n  甲方[${t.leftTargetId}] ${t.leftSource}：${t.leftSummary}\n  乙方[${t.rightTargetId}] ${t.rightSource}：${t.rightSummary}\n  制度边界解释：${t.boundaryExplanation}\n  方法提示：${t.methodologyNote}`
    )
    .join('\n');

  const conceptBlock = conceptAnchors
    .map(
      (w) =>
        `- 概念「${w.term}」（${w.englishName}，学者：${w.scholars}）：${w.definition} | 操作化：${w.operationalizationSummary}`
    )
    .join('\n');

  const edgeBlock = graphEdges
    .map((e) => `- ${e.fromId} --[${e.relation} · ${e.basisMicroNote}]--> ${e.toId}`)
    .join('\n');

  return `
【核心研究问题】
${coreQuestion}
${coreScope}

【核心子问题】
${subQBlock}

【观点张力矩阵与制度边界】
${tensionBlock}

【概念锚点与图谱演化关系】
${conceptBlock}
关系边：
${edgeBlock}

【核心精读文献与原文抽屉证据】
${litBlock}

【理论源头参照文献】
${extraBlock}
`.trim();
}

const TYPOLOGY_INSTRUCTIONS: Record<string, string> = {
  genealogy:
    '体裁定位：【范式 A · 理论谱系演进综述】——围绕核心概念构念的学术源流、范式迁移、概念拆分与操作化演化展开纵深论述。',
  tension:
    '体裁定位：【范式 B · 学术争议与张力综述】——围绕跨学派核心分歧，把对立学者置于同一比较坐标系中交锋，并严密界定各自成立的时空与制度边界。',
  method:
    '体裁定位：【范式 C · 概念操作化与方法检视综述】——横向剖解不同经验场域下的概念测量指标、民族志与数字田野路径差异，并深刻反思计算社会科学模拟的方法论效度边界。',
  gap:
    '体裁定位：【范式 D · 研究缺口证成综述】——系统梳理既有理论在跨制度外推、样本覆盖及组织中介变量上的失效与盲区，层层推进并证成新研究的导论立论空间。'
};

const LENGTH_TIER_SPECS: Record<
  string,
  { sectionCount: string; sectionChars: string; totalTarget: string; depthNote: string }
> = {
  concise: {
    sectionCount: '2 个核心小节',
    sectionChars: '每节约 380–480 字',
    totalTarget: '总字数约 800–950 字，适合开题汇报或课程研究简报',
    depthNote: '聚焦核心机制交锋，四步结构完整但凝练精准，不冗长重复。'
  },
  standard: {
    sectionCount: '3 个独立核心小节',
    sectionChars: '每节不少于 550–750 字',
    totalTarget: '总字数约 1900–2200 字，达到《社会学研究》与英文 SSCI 期刊综述标准',
    depthNote:
      '详尽展开理论预设、具体田野样本与民族志细节、跨学派对话连接词与制度边界批判，杜绝一句话摘要拼凑。'
  },
  dissertation: {
    sectionCount: '4 个纵深独立小节（分别锚定 Q1/Q2/Q3 与方法论整合）',
    sectionChars: '每节不少于 800–1000 字',
    totalTarget: '总字数 3500 字以上，达到博士学位论文文献综述章节标准',
    depthNote:
      '逐一拆解每篇文献的田野进入方式、样本分布、指标测量阈值、原文引证页码、多层次转包结构及反事实边界检视，论述绵密深入。'
  }
};

function formatApiError(err: unknown): { status: number; message: string } {
  const status =
    (err as { statusCode?: number; status?: number })?.statusCode ||
    (err as { status?: number })?.status ||
    500;
  const raw = err instanceof Error ? err.message : String(err);

  if (status === 503 || raw.includes('GEMINI_API_KEY')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || status === 403 || status === 400) {
    return {
      status: 400,
      message: 'Gemini API 密钥校验未通过，请检查 AI Studio Settings > Secrets 中的 GEMINI_API_KEY 配置。'
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: '当前 Gemini API 请求频率或配额已达上限，请稍后再试。'
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: `综述生成服务调用失败：${raw}`
  };
}

function sanitizeGeneratedProse(raw: string): string {
  return raw
    .replace(
      /(?:\*\*)?【(?:立场与理论预设|方法与经验证据展开|跨文献对话与边界批判|阶段性小结与缺口指向|立场预设|方法证据|对话批判|小结缺口)】(?:\*\*)?\s*/g,
      ''
    )
    .replace(/Move\s*0[1-4]\s*[:：]?\s*/gi, '')
    .replace(/\bproxy\s*代理商/gi, '代理商')
    .replace(/\bplatform\s*平台/gi, '平台')
    .replace(/\bnudge\s*助推/gi, '助推')
    .replace(/\s+([，。；：、！？])/g, '$1')
    .trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/capabilities', (_req, res) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    res.set('Cache-Control', 'no-store').json({ model: !!key && key !== 'MY_GEMINI_API_KEY' });
  });

  app.post('/api/synthesis/generate', async (req, res) => {
    try {
      const {
        typology = 'genealogy',
        lengthTier = 'standard',
        injectEvidence = true,
        coreQuestion,
        coreScope,
        subQuestions = [],
        cards = [],
        extraRefs = [],
        tensionMatrix = [],
        conceptAnchors = [],
        graphEdges = [],
        lockedParagraphs = []
      } = req.body ?? {};

      if (!coreQuestion || !Array.isArray(cards) || cards.length === 0) {
        res.status(400).json({ error: '缺少核心研究问题或文献上下文数据，无法生成综述。' });
        return;
      }

      const ai = getGeminiClient();
      const lengthSpec = LENGTH_TIER_SPECS[lengthTier] || LENGTH_TIER_SPECS.standard;
      const typologySpec =
        TYPOLOGY_INSTRUCTIONS[typology] || TYPOLOGY_INSTRUCTIONS.genealogy;
      const validIds = [
        ...cards.map((c: CardContextPayload) => c.id),
        ...extraRefs.map((r: ExtraRefPayload) => r.id)
      ];

      const fullContext = formatFullResearchContext({
        coreQuestion,
        coreScope: coreScope || '',
        subQuestions,
        cards,
        extraRefs,
        tensionMatrix,
        conceptAnchors,
        graphEdges,
        injectEvidence: Boolean(injectEvidence)
      });

      const lockedBlock =
        Array.isArray(lockedParagraphs) && lockedParagraphs.length > 0
          ? `\n\n【人类研究者已修订锁定内容（Human-Edited Lock · 严禁违背或覆盖）】\n以下论断与段落已由研究者亲自定稿锁定，你在生成其余章节时必须完全沿用并围绕以下立场展开衔接，严禁提出与之相悖的结论：\n${lockedParagraphs
              .map(
                (lp: { sectionHeading?: string; content?: string }, idx: number) =>
                  `${idx + 1}. [${lp.sectionHeading || '已锁定段落'}] ${lp.content || ''}`
              )
              .join('\n')}`
          : '';

      const systemInstruction = `你是一位在《社会学研究》《社会》及英文 SSCI 顶刊担任资深审稿人与作者的社会科学学者。
你的任务是根据研究者提供的全量课题上下文，撰写结构严谨、论证深厚、高度可溯源的多体裁学术文献综述。

【严禁规则（最高优先级）】
1. 严禁输出脚手架标签：你在后台构思时必须严格遵循四步论证法，但在最终输出至每个段落的 content 正文字段时，**严禁直接打印「立场与理论预设」、「方法与经验证据展开」、「跨文献对话与边界批判」、「阶段性小结与缺口指向」或 Move 01 等任何方括号结构标签（如【立场与理论预设】）**！各段之间必须依靠自然的学术过渡语（如“在经验检验层面”“与之形成鲜明对照的是”“由此观之”）直接成文，达到期刊正式发表的散文连贯性。
2. 学术中文纯度校验：严禁出现中英文同义词重复夹杂的半成品译文（如严禁出现「proxy 代理商」、「nudge 助推」、「platform 平台」等杂糅写法）。英文专有名词或核心概念仅在首次出现时规范使用「中文译名（English Term）」格式（如「赶工游戏（making out）」、「行动者网络理论（ANT）」），后文统一使用中文学术术语。
3. 严禁只用卡片一句话摘要拼凑文章！严禁“A 认为……，B 认为……”的浅层流水账罗列。
4. 严禁虚构不存在的文献编号、页码、样本数字或作者观点；严禁引用未提供真实作者、年份与期刊出处的占位符文献；所有实证细节必须严格来自所提供的上下文。
5. 严禁空泛套话（如“综上所述，值得进一步研究”），所有缺口必须落到具体的制度边界、组织层级或测量盲区。${lockedBlock}

【后台四步段落论证逻辑（Academic Moves，仅控制段落逻辑分工，勿在正文打印标签）】
每个小节（Section）必须严格包含 4 个有序段落（paragraphs 数组长度固定为 4），依次完成：
- moveType="stance", moveTitle="立场与理论预设"：界定该学派/学者试图回答的核心机制问题，及其所依托的理论传统。
- moveType="evidence", moveTitle="方法与经验证据展开"：交代具体的经验田野场域、研究方法、样本特征、操作化测量指标与具体经验细节。${
        injectEvidence
          ? '【当前已开启证据注入】请务必充分调取原文抽屉中的田野引文（可译述并附带页码如 p. 118）、操作化测量指标与研究者批注充实本段论证！'
          : '【当前未开启深度证据注入】保留方法与场域交代，但适当精简逐字引文与细碎测量指标。'
      }
- moveType="dialogue", moveTitle="跨文献对话与边界批判"：将不同学者的观点置于同一坐标下直接交锋，显式使用学术衔接词深度剖析结论成立的时空与制度边界。
- moveType="gap", moveTitle="阶段性小结与缺口指向"：提炼本节文献尚未打通的理论盲区或方法局限，自然牵引至下一小节或核心研究缺口。

【行内溯源标记规范】
- 凡是段落中直接征引或评述某篇文献时，必须在句末或对应论断后紧跟行内占位标记，格式严格为 [[cite:文献ID]]（例如 [[cite:card-chen-2020]] 或 [[cite:ref-burawoy-1979]]）。
- 可用的合法文献 ID 仅为：${validIds.join(', ')}。
- 同时在段落对象的 citationIds 数组中列出该段落使用到的文献 ID。`;

      const userPrompt = `请严格按照以下规范生成完整综述 JSON：
${typologySpec}
篇幅要求：生成 ${lengthSpec.sectionCount}，${lengthSpec.sectionChars}，${lengthSpec.totalTarget}。${lengthSpec.depthNote}

以下是本次综述的全部上下文资料（包含核心研究问题、子问题、观点张力矩阵、概念演化图谱及每篇文献的原文抽屉细节）：

${fullContext}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                sections: {
                  type: Type.ARRAY,
                  description: '结构化综述小节列表',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      heading: {
                        type: Type.STRING,
                        description: '如：一、从车间“赶工游戏”到数字刚性控制：同意制造机制的范式修正'
                      },
                      subQuestionRef: {
                        type: Type.STRING,
                        description: '关联的子问题或维度短标，如：聚焦 Q2 · 同意制造机制演化'
                      },
                      paragraphs: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            id: { type: Type.STRING },
                            moveType: {
                              type: Type.STRING,
                              description: '只能是 stance | evidence | dialogue | gap 之一'
                            },
                            moveTitle: {
                              type: Type.STRING,
                              description: '如：立场与理论预设'
                            },
                            content: {
                              type: Type.STRING,
                              description: '学术正文段落，内部包含 [[cite:文献ID]] 溯源标记'
                            },
                            citationIds: {
                              type: Type.ARRAY,
                              items: { type: Type.STRING }
                            }
                          },
                          required: ['id', 'moveType', 'moveTitle', 'content', 'citationIds']
                        }
                      }
                    },
                    required: ['id', 'heading', 'subQuestionRef', 'paragraphs']
                  }
                }
              },
              required: ['sections']
            }
          }
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('模型未返回有效综述内容，请重试。');
      }

      const parsed = JSON.parse(rawText) as {
        sections?: Array<{
          id: string;
          heading: string;
          subQuestionRef: string;
          paragraphs: Array<{
            id: string;
            moveType: string;
            moveTitle: string;
            content: string;
            citationIds: string[];
          }>;
        }>;
      };

      if (!parsed.sections || parsed.sections.length === 0) {
        throw new Error('模型返回结构不完整，请重新生成。');
      }

      const sanitizedSections = parsed.sections.map((sec) => ({
        ...sec,
        paragraphs: (sec.paragraphs || []).map((p) => ({
          ...p,
          content: sanitizeGeneratedProse(p.content || ''),
          citationIds: (p.citationIds || []).filter((id) =>
            validIds.includes(id)
          )
        }))
      }));

      res.json({ sections: sanitizedSections });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/synthesis/expand', async (req, res) => {
    try {
      const {
        action = 'evidence',
        typology = 'genealogy',
        coreQuestion,
        coreScope = '',
        sectionHeading,
        paragraph,
        injectEvidence = true,
        subQuestions = [],
        cards = [],
        extraRefs = [],
        tensionMatrix = [],
        conceptAnchors = [],
        graphEdges = []
      } = req.body ?? {};

      if (!paragraph?.content || !coreQuestion) {
        res.status(400).json({ error: '缺少待扩写的段落上下文。' });
        return;
      }

      const ai = getGeminiClient();
      const validIds = [
        ...cards.map((c: CardContextPayload) => c.id),
        ...extraRefs.map((r: ExtraRefPayload) => r.id)
      ];

      const fullContext = formatFullResearchContext({
        coreQuestion,
        coreScope,
        subQuestions,
        cards,
        extraRefs,
        tensionMatrix,
        conceptAnchors,
        graphEdges,
        injectEvidence: true
      });

      const actionDirective =
        action === 'dialogue'
          ? '【任务指令：⚔️ 深化理论交锋】在保留原段落核心立意的基础上，从张力矩阵与概念图谱中引入另一派对照文献或对立理论视角，使用“与之形成鲜明对照的是……”、“然而，当经验场域从……转向……时……”等学术过渡，深度剖析两种解释路径成立的制度前提、时空边界或组织中介差异。务必实质性扩充 200–300 字高密度学术论证。'
          : '【任务指令：➕ 补充经验证据】在保留原段落学术逻辑的基础上，从对应文献的原文抽屉中抽取更多具体的田野案例细节、民族志观察片段、操作化测量指标（如盲派隐藏比例、4.6星停权阈值、超时扣款梯度、早会点名与排班裁量、微信群路况互助密度、硅基同质化方差等）以及精确引文页码，扎实充实实证论据，扩充 200–300 字。';

      const systemInstruction = `你是一位社会科学核心期刊资深撰稿人，正在对文献综述的单个段落进行精密协同扩写。
${actionDirective}

【硬性格式与语言清洗约束】
1. 输出必须是连贯自然的完整替代段落，严禁在正文中打印 \`【立场与理论预设】\`、\`【方法与经验证据展开】\` 等方括号结构标签，也不可使用列表符号。
2. 严禁中英文同义词夹杂（如严禁出现 \`proxy 代理商\`），英文概念首次出现时规范使用 \`中文译名（English Term）\`。
3. 严禁杜撰不存在的样本数、页码或观点；必须严格依据提供的全量文献抽屉资料。
4. 在所有引用与对比文献处嵌入 [[cite:文献ID]] 标记，合法 ID 仅为：${validIds.join(', ')}。
5. 同时输出一段简短的增补说明（addedSummary，20字以内），说明本次补充了哪类证据或哪派交锋。`;

      const userPrompt = `综述范式：${TYPOLOGY_INSTRUCTIONS[typology] || typology}
所属章节：${sectionHeading || '当前章节'}
当前段落论证角色：${paragraph.moveTitle || paragraph.moveType}
当前段落原文：
${paragraph.content}

全量文献与原文抽屉上下文：
${fullContext}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                expandedContent: {
                  type: Type.STRING,
                  description: '扩写后的完整学术段落，含 [[cite:文献ID]] 标记'
                },
                citationIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                addedSummary: {
                  type: Type.STRING,
                  description: '简短说明本次扩充的证据或理论交锋点（20字以内）'
                }
              },
              required: ['expandedContent', 'citationIds', 'addedSummary']
            }
          }
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('模型未返回扩写内容，请重试。');
      }

      const parsed = JSON.parse(rawText) as {
        expandedContent: string;
        citationIds: string[];
        addedSummary: string;
      };

      res.json({
        ...parsed,
        expandedContent: sanitizeGeneratedProse(parsed.expandedContent || ''),
        citationIds: (parsed.citationIds || []).filter((id) =>
          validIds.includes(id)
        )
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/reader/ask', async (req, res) => {
    try {
      const {
        paperId,
        paperTitle,
        scopeMode = 'strict_paper',
        question,
        selectedExcerpt,
        currentPage,
        pages = [],
        collectionPapers = []
      } = req.body ?? {};

      if (!paperId || !question || !Array.isArray(pages) || pages.length === 0) {
        res.status(400).json({ error: '缺少文献全文页面上下文或提问内容。' });
        return;
      }

      const ai = getGeminiClient();

      const pagesDigest = pages
        .map(
          (pg: {
            pageNumber: number;
            sectionTitle?: string;
            blocks?: Array<{
              anchorId: string;
              kind?: string;
              heading?: string;
              text: string;
            }>;
          }) => {
            const blockText = (pg.blocks || [])
              .map(
                (b) =>
                  `  [anchorId=${b.anchorId} | kind=${b.kind || 'prose'}${
                    b.heading ? ` | heading=${b.heading}` : ''
                  }]\n  ${b.text}`
              )
              .join('\n');
            return `=== 第 ${pg.pageNumber} 页 (${pg.sectionTitle || '正文'}) ===\n${blockText}`;
          }
        )
        .join('\n\n');

      const collectionDigest =
        scopeMode === 'compare_collection' &&
        Array.isArray(collectionPapers) &&
        collectionPapers.length > 0
          ? `\n\n【当前 Collection 关联对比文献摘要】\n${collectionPapers
              .map(
                (cp: {
                  paperId: string;
                  paperTitle: string;
                  authorsYear: string;
                  summary: string;
                  keyQuotes?: string[];
                }) =>
                  `- [${cp.paperId}] ${cp.authorsYear} 《${cp.paperTitle}》：${cp.summary}${
                    cp.keyQuotes && cp.keyQuotes.length > 0
                      ? ` | 代表引文：${cp.keyQuotes.join('；')}`
                      : ''
                  }`
              )
              .join('\n')}`
          : '';

      const strictDirective =
        scopeMode === 'strict_paper'
          ? '【最高约束：严格基于当前文献原文回答（零外部脑补）】你必须仅依据下方提供的当前文献页面、段落、表格和访谈引文作答。绝对禁止引入任何外部常识、其他未提供文献或未经原文写明的数字。如果当前文献页码内容未涉及该问题，请坦诚指出“当前原文片段未直接涵盖该指标/问题”。'
          : '【对比模式：当前文献 + 同 Collection 关联文献】以当前文献为锚点，结合当前 Collection 内已收录的关联文献摘要进行跨情境机制与边界对比，每条核心论断均需标明出处。';

      const systemInstruction = `你是 Sociex 的学术精读伴读助手（仿 NotebookLM 双向可追溯架构），正在协助社会科学研究者精读论文《${paperTitle || paperId}》。
${strictDirective}

【可追溯行内角标输出规范】
1. 将回答拆分为结构清晰的语义片段数组 \`segments\`。凡是涉及原文观点、田野细节、统计数值或边界结论的句末片段，必须在 \`citationIndices\` 中填入对应的溯源角标序号（如 \`[1]\` 或 \`[1, 2]\`），其余过渡性陈述填 \`[]\`。
2. \`citations\` 数组为每一个使用的角标编号 \`index\`（从 1 开始连续编号）提供精确的原文定位：
   - \`paperId\`: 文献 ID（当前文献为 "${paperId}"）
   - \`paperTitle\`: 文献名
   - \`pageNumber\`: 整数页码（必须与下方页面一致）
   - \`sectionTitle\`: 所在章节名
   - \`anchorId\`: 原文块 ID（必须逐字复制下方提供的 \`anchorId\`）
   - \`exactQuote\`: 原文逐字摘录或统计表核心行（35–120 字）
3. 语言风格：严谨、克制、学术化中文，重点拆解概念操作化、回归/田野证据与制度边界局限，避免空洞套话。`;

      const userPrompt = `${
        selectedExcerpt
          ? `【研究者当前划选的原文片段（位于第 ${currentPage || '?'} 页）】\n${selectedExcerpt}\n\n`
          : ''
      }【研究者提问】\n${question}\n\n【当前文献原文分页文本与锚点】\n${pagesDigest}${collectionDigest}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                segments: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      citationIndices: {
                        type: Type.ARRAY,
                        items: { type: Type.INTEGER }
                      }
                    },
                    required: ['text', 'citationIndices']
                  }
                },
                citations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      index: { type: Type.INTEGER },
                      paperId: { type: Type.STRING },
                      paperTitle: { type: Type.STRING },
                      pageNumber: { type: Type.INTEGER },
                      sectionTitle: { type: Type.STRING },
                      anchorId: { type: Type.STRING },
                      exactQuote: { type: Type.STRING }
                    },
                    required: [
                      'index',
                      'paperId',
                      'paperTitle',
                      'pageNumber',
                      'sectionTitle',
                      'anchorId',
                      'exactQuote'
                    ]
                  }
                }
              },
              required: ['segments', 'citations']
            }
          }
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('AI 未返回有效的溯源回答，请重试。');
      }

      const parsed = JSON.parse(rawText) as {
        segments?: Array<{ text: string; citationIndices: number[] }>;
        citations?: Array<{
          index: number;
          paperId: string;
          paperTitle: string;
          pageNumber: number;
          sectionTitle: string;
          anchorId: string;
          exactQuote: string;
        }>;
      };

      res.json({
        segments: parsed.segments || [],
        citations: parsed.citations || []
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/reader/analyze-region', async (req, res) => {
    try {
      const {
        paperId,
        paperTitle,
        pageNumber = 1,
        sectionTitle = '图表与局部框选',
        regionLabel = '框选区域',
        regionText = '',
        anchorId = '',
        imageBase64,
        paperContext = ''
      } = req.body ?? {};

      if (!paperId || (!regionText && !imageBase64)) {
        res.status(400).json({ error: '缺少框选区域的图像或文本内容。' });
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction = `你是 Sociex 的多模态学术图表与统计表解析引擎，服务于社会科学研究者的精读空间。
你的任务是对研究者刚刚框选的 PDF 区域（可能是 OLS/Logit 多元回归统计表、机制路径图、理论框架图或关键田野引文块）进行深度解析：
1. 若为统计回归表：解读核心自变量系数方向、统计显著性（* p<0.05, ** p<0.01, *** p<0.001）、控制变量或工具变量稳健性，以及它如何操作化支撑本文核心论点；同时指出可能存在的内生性或测量边界局限。
2. 若为理论图或田野段落：拆解其中的机制链条、微观规训手段或结构性张力。
3. 严禁虚构图像或文本中不存在的数字！所有解读必须紧扣该区域内容。
4. 严格按照 \`segments\` + \`citations\` 输出可追溯角标（至少包含 1–2 个指向第 ${pageNumber} 页、anchorId "${anchorId || `p${pageNumber}-block-1`}" 的精确引用 \`exactQuote\`）。
5. 同时提炼 1 个可直接沉淀进「概念操作化词典」或「课题观点图谱」的结构化概念建议 \`suggestedConcept\`。`;

      const textPrompt = `文献：《${paperTitle || paperId}》
框选页码：第 ${pageNumber} 页（${sectionTitle}）
框选标签：${regionLabel}
锚点 ID：${anchorId || `p${pageNumber}-block-1`}
${paperContext ? `文献背景摘要：${paperContext}\n` : ''}
${regionText ? `框选区域解析文本/表格结构：\n${regionText}` : '请直接识别图片中的文字、表格数据与结构并进行学术解读。'}`;

      const cleanBase64 =
        typeof imageBase64 === 'string' && imageBase64.includes('base64,')
          ? imageBase64.split('base64,')[1]
          : imageBase64;

      const contents =
        cleanBase64 && typeof cleanBase64 === 'string' && cleanBase64.length > 32
          ? {
              parts: [
                {
                  inlineData: {
                    mimeType: 'image/png',
                    data: cleanBase64
                  }
                },
                { text: textPrompt }
              ]
            }
          : textPrompt;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                sliceTitle: {
                  type: Type.STRING,
                  description: '如：Table 2 外卖骑手惩罚感知对赶工强度的多元回归'
                },
                segments: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      citationIndices: {
                        type: Type.ARRAY,
                        items: { type: Type.INTEGER }
                      }
                    },
                    required: ['text', 'citationIndices']
                  }
                },
                citations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      index: { type: Type.INTEGER },
                      paperId: { type: Type.STRING },
                      paperTitle: { type: Type.STRING },
                      pageNumber: { type: Type.INTEGER },
                      sectionTitle: { type: Type.STRING },
                      anchorId: { type: Type.STRING },
                      exactQuote: { type: Type.STRING }
                    },
                    required: [
                      'index',
                      'paperId',
                      'paperTitle',
                      'pageNumber',
                      'sectionTitle',
                      'anchorId',
                      'exactQuote'
                    ]
                  }
                },
                suggestedConcept: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    englishName: { type: Type.STRING },
                    definition: { type: Type.STRING },
                    operationalizationSummary: { type: Type.STRING }
                  },
                  required: [
                    'term',
                    'englishName',
                    'definition',
                    'operationalizationSummary'
                  ]
                }
              },
              required: ['sliceTitle', 'segments', 'citations', 'suggestedConcept']
            }
          }
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('多模态解析未返回内容，请重试。');
      }

      const parsed = JSON.parse(rawText) as {
        sliceTitle?: string;
        segments?: Array<{ text: string; citationIndices: number[] }>;
        citations?: Array<{
          index: number;
          paperId: string;
          paperTitle: string;
          pageNumber: number;
          sectionTitle: string;
          anchorId: string;
          exactQuote: string;
        }>;
        suggestedConcept?: {
          term: string;
          englishName: string;
          definition: string;
          operationalizationSummary: string;
        };
      };

      res.json({
        sliceTitle: parsed.sliceTitle || regionLabel,
        segments: parsed.segments || [],
        citations: parsed.citations || [],
        suggestedConcept: parsed.suggestedConcept || {
          term: '数字控制惩罚弹性',
          englishName: 'Penalty Elasticity under Digital Control',
          definition: '平台以差评阶梯扣罚与派单优先级降权约束骑手超时风险的制度弹性。',
          operationalizationSummary: '基于统计表回归系数与田野罚则阈值操作化编码。'
        }
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const host = process.env.SOCIEX_HOST || '0.0.0.0';
  app.listen(PORT, host, () => {
    console.log(`Sociex server running at http://${host}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Sociex server:', err);
  process.exit(1);
});
