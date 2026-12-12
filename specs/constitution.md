---
assurance: prototype
approved: yes
fingerprint: 7f88199053a2
approved_level: prototype
---

# Constitution

Non-negotiable rules for this project. Every SDD phase checks against them.
The operator approves this file and every change to it.

## Vision

帮助社会科学学生和研究者把多篇文献的原文依据、比较判断和综述写作连起来，每个论断都能回查。

## Domain

以社会科学文献阅读与综述写作为领域，依据论文原文、研究者明确标注和已确认的 Sociex 需求，示例仅作演示。

- Source: 论文原文及其可核对的位置
- Source: 研究者的明确标注
- Source: 经用户确认的 Sociex 产品需求

## UI

## Assurance level: `prototype`

Demo, experiment or learning; may be thrown away. Happy-path tests come first, and each change keeps a Known gaps list instead of failure cases.

This is set once for the project. A single change may raise its own level
(for example, payment code inside an internal tool). Lowering it needs a
recorded operator waiver.

## Article 1 — Test-first

No production code without a failing test that names the scenario it proves
(e.g. `test_REQ_CHK_007_S1_guest_pays`). Every task records its failing (red)
run and its passing (green) run. At `prototype`, this applies to happy-path
scenarios.

## Article 2 — Negative coverage

Every requirement covers the failure categories its assurance level requires,
or records `N/A <category>: <reason>`. At `prototype`, every change keeps a
Known gaps list instead.

## Article 3 — The spec is the contract

Behavior changes only through an approved change in `specs/changes/`. If
implementation shows the spec is wrong or incomplete, work stops and the
operator decides.

## Project rules

- 区分原文、作者论断、研究者比较判断与演示内容。缺失依据时明确提示。
- 先在独立的 `ui-preview/` 预览 SDD 界面标准。未经用户验收，不替换现有站点。
- 使用仓库所有者账号，仅推送功能分支。更新主分支或发布站点需另行确认。

## Approvals
| Gate | Date | Evidence |
| --- | --- | --- |
| constitution | 2026-12-13 | 2026-12-13 Codex 会话，用户在项目章程确认项选择「批准章程，继续启动独立 UI 预览，界面设计另行验收」 · fingerprint 7f88199053a2 · level prototype |
