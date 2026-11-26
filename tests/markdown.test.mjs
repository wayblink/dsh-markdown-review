import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { renderMarkdown } from '../src/markdown.mjs'

const window = new JSDOM('').window

test('renders authored Markdown headings, tables, lists and code', () => {
  const html = renderMarkdown('# Plan\n\n| Name | Value |\n|---|---|\n| a | b |\n\n- item\n\n```js\nconst x = 1\n```', window)
  assert.match(html, /<h1>Plan<\/h1>/)
  assert.match(html, /<table>/)
  assert.match(html, /<li>item<\/li>/)
  assert.match(html, /<code class="language-js">const x = 1/)
})

test('removes executable HTML and prevents relative links from navigating the GUI', () => {
  const html = renderMarkdown('<script>alert(1)</script>\n\n<img src="x" onerror="alert(2)">\n\n[bad](javascript:alert%281%29) [local](../secret.md) [web](https://example.test)', window)
  assert.doesNotMatch(html, /<script|onerror|javascript:|href="\.\./i)
  assert.match(html, /href="https:\/\/example.test"/)
  assert.match(html, /rel="noopener noreferrer"/)
})

test('preserves Mermaid source as code before the diagram renderer loads', () => {
  const html = renderMarkdown('```mermaid\nflowchart LR\n  A --> B\n```', window)
  assert.match(html, /language-mermaid/)
  assert.match(html, /A --&gt; B/)
})
