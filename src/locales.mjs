export const NS = 'markdownReview'
export const zh = {
  preview: 'Markdown 预览', close: '返回差异', before: '修改前', after: '修改后',
  snapshot: '本轮历史快照', complete: '完整内容', partial: '仅变更片段：未改动的正文未包含在此预览中；各片段独立渲染。',
  absent: '本轮此时文件尚不存在。', empty: '本侧内容为空。', emptyPartial: '本侧没有可显示的变更片段。',
  loading: '正在读取 Markdown 改动…', missing: '这轮改动的快照已不可用。', error: '无法读取预览，请重试。', retry: '重试',
  unavailable: '此文件为二进制或超出宿主快照大小限制，无法预览。', oversized: '内容超过预览上限，请使用差异视图。', invalid: '快照数据不完整，无法生成预览。',
  lines: '第 {start}–{end} 行', diagramError: 'Mermaid 无法渲染，保留源码。', diagramLimit: '图表过大，保留源码。',
}
export const en = {
  preview: 'Markdown preview', close: 'Back to diff', before: 'Before', after: 'After',
  snapshot: 'Historical snapshot for this turn', complete: 'Complete content', partial: 'Changed excerpts only: unchanged content is omitted. Each excerpt is rendered separately.',
  absent: 'The file did not exist at this point in the turn.', empty: 'This side is empty.', emptyPartial: 'This side has no changed excerpts to display.',
  loading: 'Reading Markdown changes…', missing: 'The snapshot for this turn is no longer available.', error: 'Could not read the preview. Try again.', retry: 'Retry',
  unavailable: 'The file is binary or exceeds the Host snapshot limit.', oversized: 'The content exceeds the preview limit. Use the diff view.', invalid: 'The snapshot is incomplete and cannot be previewed.',
  lines: 'Lines {start}–{end}', diagramError: 'Could not render Mermaid; source is preserved.', diagramLimit: 'Diagram too large; source is preserved.',
}
