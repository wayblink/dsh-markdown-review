# Markdown 变更预览

适用于 DeepSeek Harness 0.2.2-rc.5 的原生“第 N 轮改动”页。打开 Markdown 文件的改动后，工具栏出现“Markdown 预览”；点击打开阅读窗口，可切换“修改后 / 修改前”，按 Escape 或点击“返回差异”回到原来的 diff。

显示的内容来自当前轮次的 changes.diff 历史快照，不读取磁盘上的最新文件。新增文件显示本轮结束时的全文，删除文件显示删除前的全文；普通局部编辑只返回差异 hunk，因此明确显示“仅变更片段”，各片段独立渲染。二进制、超大文件和失效的历史记录不提供伪造的全文。每侧正文超过 1,000,000 个字符时停止预览。

支持 GFM 标题、列表、表格、引用、代码块和 Mermaid。Markdown HTML 经过 DOMPurify 清理。HTTP(S) 链接在新页面打开；本地链接和本地图片不会通过此预览读取，也不会带离 DSH 页面。Mermaid 解析失败时保留原始代码。

插件使用 DSH 已提供的 deliverables.review.file.actions 工具栏插槽，保留原生 diff、换行、文件打开等功能。它读取原生公开的 changes.summary / changes.diff GET 路由，不调用文件打开 POST，不修改会话或项目文件。

安装：在当前 profile 的插件管理中添加此本地目录，安装完成后刷新 DSH 页面。开发：pnpm install --ignore-scripts、pnpm test、pnpm build。客户端产物随本地包提供，不需要运行安装脚本。
