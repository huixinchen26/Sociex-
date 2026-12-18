# Sociex 使用指南的发布方式

[在线文档](https://huixinchen26.github.io/Sociex-/docs/) · [编辑源文件](https://github.com/huixinchen26/Sociex-/tree/main/guide/pages) · [构建脚本](https://github.com/huixinchen26/Sociex-/blob/main/scripts/guide.mjs)

## 更新产品

在 main 安装依赖后运行以下命令。使用 Node 24。

```sh
npm run test:guide
npm run build -- --base=/Sociex-/
node scripts/verify-guide.mjs dist
```

Vite 会解析产品里的控件、路由和列定义，随后把同一批数据写入产品首页与指南。请将 dist 的内容作为一次提交发布到 gh-pages 根目录，包含 index.html、assets、docs 和 .nojekyll。保留仓库中的其他独立文件。不要用旧版 index.html 或手动修改已打包的 JS。产品发布仍由原有的 gh-pages 分支控制。

## 修改内容

- 章节源文件放在 main 的 guide/pages。保留双花括号里的字段名。要新增章节，请同时更新 guide/nav.json。每篇使用一个一级标题和若干二级标题，内部链接写成 [比较](#compare)。
- 以文献库为例，修改选择视图的按钮或 comparisonTable.ts 的列配置后，重新构建即可更新相关说明。新增独立功能、改变操作语义或重构事件处理函数时，请同步更新 scripts/guide.mjs 的提取规则、文章和测试。操作说明不能仅凭按钮名推断。
- 构建会检查导航、章节链接和字段引用。遇到找不到的关键控件、多个候选标签或未绑定的字段，先修复对应的产品或指南，再发布。
- gh-pages/docs/pages 下的 Markdown 是生成结果。「编辑此页」指向 main 的模板。打开文档时会读取同源产品首页的版本和字段。即使只替换产品首页和资源，已有模板也能使用新版字段。已打开的前台标签页每分钟复查一次，切回标签页时也会检查。新增模板必须连同 docs 发布。
- 构建和浏览器均无需模型密钥。只提取源码中指定的界面文字与配置，不读取浏览器中的研究资料。
