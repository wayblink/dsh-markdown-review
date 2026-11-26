import { marked } from 'marked'
import createDOMPurify from 'dompurify'

/** Render GFM and sanitize before it enters this plugin's document. */
export function renderMarkdown(source, environment = window) {
  const purify = createDOMPurify(environment)
  const html = purify.sanitize(marked.parse(source, { gfm: true, breaks: false, async: false }), {
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'button', 'select', 'textarea', 'base', 'meta', 'link'],
    FORBID_ATTR: ['style', 'srcdoc', 'formaction', 'srcset'],
  })
  const template = environment.document.createElement('template')
  template.innerHTML = html
  for (const anchor of template.content.querySelectorAll('a[href]')) {
    if (/^https?:\/\//i.test(anchor.getAttribute('href'))) {
      anchor.setAttribute('target', '_blank')
      anchor.setAttribute('rel', 'noopener noreferrer')
    } else {
      anchor.removeAttribute('href')
    }
  }
  for (const image of template.content.querySelectorAll('img[src]')) {
    if (!/^https?:\/\//i.test(image.getAttribute('src'))) image.removeAttribute('src')
  }
  return template.innerHTML
}
