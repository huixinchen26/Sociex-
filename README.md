# Sociex（经纬）

**社科版 Codex · A research workbench for social science literature reviews**

[在线演示 / Live demo](https://huixinchen26.github.io/Sociex-/) · [使用指南 / Docs](https://huixinchen26.github.io/Sociex-/docs/) · [中文](#中文) · [English](#english) · [本地运行 / Quick start](#quick-start)

## 中文

Sociex 是一款面向社会科学文献综述的研究工作台原型。围绕一个研究问题，你可以并排读两篇论文，检查各自的证据，决定哪些比较值得写进综述。写完后，仍能从段落中的引文回到对应材料。

打开[文献库](https://huixinchen26.github.io/Sociex-/?view=library)，默认以对比表展示合集中有具体记录的文献。可调整列、分组、筛选、排序、导出 CSV，或勾选两篇后点「对比论证」。点击作者下方的状态可修订论证过程。点击「全部合集」切换私人库与共享库。「全景」保留课题回答卡及前往对比表的入口。

### 用两篇论文写一段综述

打开在线演示，进入默认课题 **数字劳动与算法控制综述**。下面的操作无需密钥。

1. **比较论点。** 在「全景」点击「查看中西方机制 Diff 对比」。Rosenblat 与 Stark 讨论 Uber 司机接单前能看到什么，陈龙讨论外卖站点和平台系统如何分工。
2. **核对证据。** 分别打开「查看原文 · p. 3762」和「查看原文 · 团队骑手段」，查看节选与上下文。点击「机制比较 / 边界限定」展开研究者的解释。这两段能说明平台如何管理劳动，却不足以判断哪一方劳动者更顺从。
3. **写入综述。** 点击「采纳此张力写入综述」，再点「查看写入段落」。检查段落中是否保留两处定位。你可以改写解释，在「写作设置与导出」中导出 Word 或 Markdown，再检查来源链接。

还可以在「图谱」连接文献与概念，在「矩阵」修订研究之间的关系，或在「综述」切换理论谱系、学术争议、方法检视、研究缺口四种写法。

**材料边界。** 默认课题的卡片、图谱和初始综述均为预置示例。主对话按当前资料范围回答年份、研究方法、观点等问题，并支持示例图解。未发送草稿按对话隔离，界面中的 Zotero 标签不代表已连接个人文献库。上例有两处预设原文定位，其他标有「待核对」或「暂无原文」的材料须另查原文。当前改动保存在会话内，刷新前请导出。

**后续方向。** 将段落级溯源扩展到用户导入的论文，支持跨会话保存课题和真实文献库同步。

## English

Sociex is a prototype for writing social science literature reviews. Start with a question, compare how different studies answer it, then decide which claims belong in your draft. The example below keeps a link from each claim to its source passage.

Open **Collections 文献库** to compare the records in a collection. Switch to **全部合集** to choose another collection. Configure columns, group, filter, sort or export a CSV. Select two rows and choose **对比论证** to compare them. The topic overview retains its answer cards and a shortcut to the library.

### Try the comparison without an API key

The interface is in Chinese. Open the [demo](https://huixinchen26.github.io/Sociex-/) with the default digital labor project selected.

1. In **全景** (Overview), choose **查看中西方机制 Diff 对比**. Compare what Uber drivers know before accepting a trip with how delivery stations and platform software divide management tasks.
2. Open **查看原文** for **p. 3762** and **团队骑手段** (the team riders passage). Expand **机制比较 / 边界限定** to read the interpretation. The excerpts describe two forms of control. They cannot establish which workers are more compliant.
3. Select **采纳此张力写入综述** (add to review), then **查看写入段落** (jump to paragraph). Check both citations, edit the paragraph and open **写作设置与导出** to export Word or Markdown. Look for both source links in the export.

Use **图谱** to connect papers and concepts, **矩阵** to revise comparisons, and **综述** to switch between four review structures covering theoretical lineages, debates, methods and research gaps.

**Evidence limits.** The sample cards, graph and initial drafts are bundled examples. Main chat replies use local rules. Zotero labels refer to sample collections. Only the featured pair has the two passage links shown above. Check summaries and unverified excerpts against the originals. Export edits before refreshing.

**Future work.** Extend passage tracing to imported papers, save projects across sessions and connect external reference libraries.

## Quick start

### 运行模式 / Runtime modes

| 模式 / Mode | 可用功能 / What to expect |
| --- | --- |
| GitHub Pages · `npm run preview` | 静态前端。可比较、编辑、导出及本地阅读 PDF。无 Express API，生成、扩写及多模态问答不可用。 / Static UI with comparison, editing, export and local PDF reading. No Express API. |
| Express · 无密钥 / No key | 同一前端和四个 API。有效请求会收到缺少密钥的 503 提示。 / Same UI and four routes. Valid requests return 503 when the key is missing. |
| Express · 已配置 / Configured | 可请求 Gemini 生成或扩写综述、回答精读问题、分析框选区域。 / Gemini requests for drafting, expansion, paper Q&A and region analysis require model access and quota. |

### 安装与启动 / Install and run

下列命令使用 Node.js 24、npm 和仓库的 `bun.lock`。如需复现[示例版本](https://github.com/huixinchen26/Sociex-/tree/94d44a3aa74f568b5afeffb4b137da4a947e3361)，在安装依赖前运行 `git switch --detach 94d44a3`。

Use Node.js 24 with npm on macOS or Linux. To reproduce the example revision, run `git switch --detach 94d44a3` after entering the directory and before installing dependencies.

```bash
git clone https://github.com/huixinchen26/Sociex-.git
cd Sociex-
npx --yes bun@1.4.5 install --frozen-lockfile
SOCIEX_HOST=127.0.0.1 node --import tsx server.ts
```

打开 / Open [http://127.0.0.1:3000](http://127.0.0.1:3000). 无需创建 `.env` 即可试用示例。 / The sample works without an `.env` file.

- **安装 / Install** — 仅使用 npm 时，可将安装步骤替换为 `npm install --legacy-peer-deps`，绕过 Vite 与 esbuild 的依赖冲突。此方式不读取 Bun 锁文件。 / This npm alternative bypasses the Vite–esbuild peer conflict and resolves versions independently of `bun.lock`.
- **启动 / Startup** — 也可以用 `SOCIEX_HOST=127.0.0.1 npm run dev`。如出现 `listen EPERM`，请用上方的 Node 命令。 / The npm dev script starts the same server. The Node command above avoids the tsx CLI pipe in restricted environments.

### 启用 Gemini / Enable Gemini

复制 `.env.example` 为项目根目录的 `.env`，填入 `GEMINI_API_KEY` 并重启服务。可在「原文精读空间」提问，或在综述段落选择「补充证据」。若失败，请检查 [server.ts](server.ts) 指定的模型 `gemini-4-hydrogen` 是否对你的账户开放。

Copy `.env.example` to `.env` at the repository root, set `GEMINI_API_KEY` and restart Express. Ask a question in **原文精读空间** or choose **补充证据** on a review paragraph. Check that your account can use the model named above.

> **数据与密钥 / Data and credentials**  
> PDF.js 在浏览器内解析文件。发起 AI 请求时，服务端可能将多页正文、框选截图或综述材料发送给 Gemini。仅使用获准共享的内容。密钥仅放服务端，切勿提交或嵌入静态页面。  
> PDF.js reads files locally. AI actions can send text from multiple pages, selected images or draft materials to Gemini through Express. Use only material you may share. Keep the key server-side and out of Git and client bundles.

### 检查与构建 / Checks and builds

```bash
npm run lint
node --import tsx --test tests/workspace.test.mjs
npm run build
```

`lint` 执行 TypeScript 类型检查。[回归测试](tests/workspace.test.mjs)覆盖引文删除、课题隔离与导出定位，运行时无需密钥。  
`lint` runs the TypeScript checker. The tests cover citation removal, topic isolation and passage links in exports without calling Gemini.

| 目标 / Target | 构建或启动命令 / Command |
| --- | --- |
| 本地静态预览 / Preview `dist/` | `npm run build` → `npm run preview` |
| 本地完整服务 / Serve UI and API | `npm run build` → `NODE_ENV=production SOCIEX_HOST=127.0.0.1 npm start` |
| Pages 子路径 / Static build for `/Sociex-/` | `npm run build -- --base=/Sociex-/` |

使用指南随产品构建。Vite 从界面源码提取按钮、入口、默认视图和比较列，生成 `dist/docs/`。运行 `npm run test:guide` 测试同步，构建后用 `node scripts/verify-guide.mjs dist` 检查版本和正文。将完整 `dist/` 内容发布到 `gh-pages`。请修改 [指南源文件](guide/pages)，不要手改发布产物。/ [Editing and release guide](guide/README.md) · Publish the whole build, including docs and the product manifest.

## Architecture

| 模块 / Layer | 职责 / Responsibility |
| --- | --- |
| [React + TypeScript](src/App.tsx) · [Vite + Tailwind CSS](vite.config.ts) | 研究画布、对话与[课题状态](src/data/workspace.ts) / Canvas, chat and per-topic state |
| [文献比较 / Comparison](src/data/literatureDiff.ts) · [证据 / Evidence](src/data/passageEvidence.ts) | 区分原文节选、论断和比较解释 / Source passages, claims and interpretations |
| [精读 / Reader](src/components/ImmersiveReaderView.tsx) · [综述 / Review](src/components/MultiGenreSynthesisTab.tsx) | PDF.js、段落编辑与[导出](src/utils/synthesisFormatter.ts) / PDF reading, editing and export |
| [Express + Google Gen AI](server.ts) | 同源 POST / Same-origin POST · `/api/reader/ask` · `/api/reader/analyze-region` · `/api/synthesis/generate` · `/api/synthesis/expand` |
