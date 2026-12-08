# dsh-markdown-review

[English](README.md) · [中文](README.zh-CN.md)

> 审阅 Markdown 改动，看渲染后的文档，而不是一堆 diff 行。

`dsh-markdown-review` 在 DeepSeek Harness 原生「第 N 轮改动」的工具栏里加一个 **Markdown 预览**按钮。选中的文件是 Markdown 时，点开就能读到这一轮记录下来的快照——标题、表格、列表、图表都按排版显示，源码 diff 原样留在下面。

它读的是这一轮的历史快照，不是磁盘上的当前文件。三天后再打开第三轮，看到的仍是第三轮当时的内容，这正是审阅文档改动（而不是审阅工作区）的意义。

![从“本轮改动”工具栏打开 Markdown 预览](docs/images/preview.png)

*按历史快照渲染的 GFM 文档，背后仍是原生 diff。*

## 功能

- **预览就长在 diff 旁边。** 按钮注册进原生 `deliverables.review.file.actions` 插槽，原生 diff、换行、打开文件都照常可用；它是多出来的一个动作，不是另起一个审阅页。
- **修改前 / 修改后切换。** 同一轮可以来回切。新增文件默认显示本轮结束时的全文，删除文件默认显示删除前的全文，并保留「已删除」状态。
- **读历史，不读磁盘。** 两侧内容都来自这一轮的 `changes.diff` 快照。插件只读公开的 `changes.summary` / `changes.diff` GET 路由，不调用打开文件的 POST，因此不会误把当前工作区的文件内容拉进来。
- **缺正文就说缺。** 普通局部编辑只带 diff hunk，此时页面明确标注 **仅变更片段**，每个片段带行号独立渲染，不会把中间的空白当成完整文档。
- **不编造内容。** 二进制文件、超出宿主快照上限、历史已失效，都给明确状态，不猜、不伪造全文。
- **GFM 与 Mermaid。** 标题、列表、表格、引用、代码块按 Markdown 渲染；`mermaid` 代码块懒加载成图表。HTML 经 DOMPurify 清理，图表按 strict 安全级渲染，解析失败时保留原始代码。
- **不出这个页面。** HTTP(S) 链接在新标签页打开；本地链接和本地图片不会被读取——预览既读不到本地文件，也不会把 DSH 页面带走。
- **中英文文案**，走 DSH 客户端的 locale 服务。

## 安装

要求 DeepSeek Harness `0.2.2-rc.5`（精确版本，原因见下）和 Node.js 22 以上。

从本地仓库目录安装：

```sh
git clone https://github.com/wayblink/dsh-markdown-review.git
cd dsh-markdown-review
dsh plugin --profile desktop add link:$PWD
```

`--profile` 用你实际在跑的那套（App 是 `desktop`，`dsh web` 是 `web`），也可以在 App 的插件页面用 **Add plugin** 选这个目录。装完刷新 DSH 页面。

### 兼容性风险

这个插件钉死在一个已知的 DSH 版本上，而且从两处伸进了 DSH 内部：

- `package.json` 写的是 `"engines": { "dsh": "0.2.2-rc.5" }` —— 精确版本，不是范围。换一个 DSH 版本可能直接拒绝安装或加载异常。
- `dsh.client.inject` 依赖三个内部包：`@deepseek-ai/dsh-client-ui-deliverables`、`@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-client-ui-slots`。它们不是稳定的第三方 API，插槽 id、action 参数、`changes.*` 路由都可能随 DSH 版本变化。

实际后果是：仓库一行没改，DSH 升级后按钮就可能消失或预览报错。这个插件只认一个 DSH 版本——每次升级 DSH 都去「本轮改动」工具栏确认按钮还在；坏了就更新插件。插件本身不改会话、不改项目文件。

## 使用

1. 在对话里让模型新建或修改一个 Markdown 文件。
2. 打开那一轮的改动视图（原生「第 N 轮改动」）。
3. 选中 `.md` / `.markdown` 文件，文件操作栏出现 **Markdown 预览**。
4. 点开，用 **修改前 / 修改后** 切换，按 `Esc` 或 **返回差异** 关闭。

只有原生 summary 把该文件列为 Markdown、非二进制、且没超过宿主快照大小时，按钮才出现。改名后不带 `.md` 后缀、二进制、超限的文件保持纯 diff —— 这是有意为之。

## 工作原理

工具栏 action 拿到的是原生 `changes.open` 地址，里面带着 `sessionId`、`seq`、`index`。插件校验它与页面同源、路径以 `/api/changes.open` 结尾，再把路径改成 `changes.diff` 和 `changes.summary`；summary 用来定位选中的文件条目，diff 用来读取记录下来的两侧内容。

`previewSide` 负责投影一侧：校验 hunk 坐标和行数，滤掉属于另一侧的行，把 hunk 之间被省略的区域保持为独立片段；只有 diff 是 coarse、或另一侧根本不存在时，才标记为「完整内容」。渲染链是 `marked`（GFM）→ DOMPurify，只有文档里真的出现围栏图表时才懒加载 `mermaid`。

`client.js` 是构建好并提交进仓库的，装完不需要再跑构建。

## 限制

- 每一侧上限 1,000,000 个字符，超过就只能回 diff 视图。
- 单份文档最多渲染 20 个 Mermaid 图，单图上限 20,000 字符，其余保留源码。
- 预览内容取决于宿主为这一轮记录了什么。DSH 已经丢掉快照时，插件会明说并给重试，而不是回头去读磁盘文件。
- 没有设置项，也没有数据文件：插件不存任何东西，也不往外发任何东西。

## 开发

```sh
pnpm install --ignore-scripts
pnpm test    # node --test --test-concurrency=4 tests/*.test.mjs
pnpm build   # esbuild → client.js
```

两个测试文件分别覆盖快照投影（`tests/model.test.mjs`）和 Markdown 渲染链（`tests/markdown.test.mjs`），都跑在 jsdom 里。这个插件最初的需求与取舍记录在 [feedback.md](feedback.md)。

## 许可证

MIT —— 声明在 [`package.json`](package.json) 里。
