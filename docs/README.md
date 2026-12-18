# Sociex 使用指南

[线上文档](https://huixinchen26.github.io/Sociex-/docs/) · [工作台](https://huixinchen26.github.io/Sociex-/)

## 修改文章

在文档页点击「编辑此页」，登录 GitHub，修改 Markdown 并提交到 `gh-pages`。若选择新分支，请将改动合并进 `gh-pages`。GitHub Pages 会自动发布。可在 [Actions](https://github.com/huixinchen26/Sociex-/actions) 查看 pages build and deployment 的进度。成功后刷新文档即可看到新版。

- 每篇文章在 [pages](./pages) 中独立维护。首行用一个一级标题，二级标题自动生成页内目录。
- 新增文章时，在 [nav.json](./nav.json) 对应分组中加入 `["文件名不含扩展名", "导航标题", "file"]`。文件名用小写英文和短横线。导航顺序同时决定翻页顺序。搜索索引在打开站点时自动生成。
- 页间链接使用 `[文献对比](#compare)`。首页第一个列表会显示为入口卡片。首页互动示例位于 [index.html](./index.html) 的 demo 模板中。
- 如需本地预览，在该分支根目录运行 `python3 -m http.server 8000` 并访问 `http://localhost:8000/docs/`。文档使用本地附带的 Marked 及其许可证，无需安装依赖或构建。

## 发布工作台时保留文档

文档的发布源是本分支的 `docs/`。未来从 main 构建并发布工作台时，保留 gh-pages 上的 `docs/` 和 `.nojekyll`。若部署工具会清空分支，发布前先将最新的 docs 目录带入构建产物。不要向公开文档提交私有研究材料。
