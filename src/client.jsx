import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import createDOMPurify from 'dompurify'
import { previewSide, reviewUrls } from './model.mjs'
import { renderMarkdown } from './markdown.mjs'
import { NS, zh, en } from './locales.mjs'
import styles from './styles.css'

const h = React.createElement

async function readJson(url, signal) {
  const response = await fetch(url, { credentials: 'same-origin', signal })
  if (response.status === 404) throw new Error('missing')
  if (!response.ok) throw new Error('error')
  return response.json()
}

function Markdown({ text, t }) {
  const ref = useRef(null)
  const html = useMemo(() => renderMarkdown(text), [text])
  useEffect(() => {
    let cancelled = false
    const container = ref.current
    const blocks = [...container.querySelectorAll('pre > code.language-mermaid')]
    if (blocks.length === 0) return
    async function draw() {
      const { default: mermaid } = await import('mermaid')
      if (cancelled) return
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'neutral', suppressErrorRendering: true, maxTextSize: 20_000, flowchart: { htmlLabels: false }, secure: ['securityLevel', 'startOnLoad', 'themeCSS', 'maxTextSize'] })
      for (const [index, block] of blocks.entries()) {
        if (cancelled) return
        const source = block.textContent ?? ''
        try {
          if (index >= 20 || source.length > 20_000) throw new Error('limit')
          const { svg } = await mermaid.render(`mdreview-${crypto.randomUUID()}`, source)
          if (cancelled || !block.isConnected) return
          const figure = document.createElement('figure')
          figure.className = 'mdreview-diagram'
          figure.innerHTML = createDOMPurify(window).sanitize(svg, { USE_PROFILES: { svg: true, svgFilters: true }, FORBID_TAGS: ['foreignObject', 'script'] })
          figure.setAttribute('role', 'img')
          figure.setAttribute('aria-label', source)
          block.parentElement.replaceWith(figure)
        } catch (error) {
          if (cancelled || !block.isConnected) return
          const notice = document.createElement('p')
          notice.className = 'mdreview-note'
          notice.textContent = t(error.message === 'limit' ? 'diagramLimit' : 'diagramError')
          block.parentElement.before(notice)
        }
      }
    }
    void draw().catch(() => {
      // A lazy diagram failure leaves the authored, readable fenced code in place.
    })
    return () => { cancelled = true }
  }, [html, t])
  return <div className="mdreview-document" ref={ref} dangerouslySetInnerHTML={{ __html: html }} />
}

function PreviewDialog({ urls, file, t, onClose }) {
  const dialog = useRef(null)
  const titleId = useId()
  const [side, setSide] = useState('after')
  const [attempt, setAttempt] = useState(0)
  const [data, setData] = useState(null)
  const [failure, setFailure] = useState(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    setData(null)
    setFailure(null)
    readJson(urls.diff, controller.signal).then(value => {
      if (controller.signal.aborted) return
      if (value?.path !== file.path) { setFailure('invalid'); return }
      setData(value)
      if (value.before && !value.after) setSide('before')
    }).catch(error => {
      if (!controller.signal.aborted) setFailure(error.message === 'missing' ? 'missing' : 'error')
    })
    return () => { controller.abort() }
  }, [urls.diff, file.path, attempt])
  const preview = useMemo(() => data === null ? null : previewSide(data, side), [data, side])
  const close = () => { dialog.current.close(); onClose() }
  return <dialog className="mdreview-dialog" ref={dialog} aria-labelledby={titleId} onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }} onCancel={event => { event.preventDefault(); close() }} onClick={event => { if (event.target === dialog.current) { const rect = event.target.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close() } }}>
    <div className="mdreview-panel">
      <header className="mdreview-header">
        <div className="mdreview-title"><strong id={titleId}>{t('preview')}</strong><span title={file.display ?? file.path}>{file.display ?? file.path}</span></div>
        <button type="button" className="mdreview-button" onClick={close} autoFocus>{t('close')} ×</button>
      </header>
      <div className="mdreview-toolbar">
        <div className="mdreview-sides" role="group" aria-label={t('snapshot')}>
          <button type="button" className="mdreview-button" aria-pressed={side === 'after'} onClick={() => setSide('after')}>{t('after')}</button>
          <button type="button" className="mdreview-button" aria-pressed={side === 'before'} onClick={() => setSide('before')}>{t('before')}</button>
        </div>
        <span className="mdreview-note">{t('snapshot')}{preview?.complete === true ? ` · ${t('complete')}` : ''}</span>
      </div>
      {preview?.complete === false && <p className="mdreview-warning" role="note">{t('partial')}</p>}
      <div className="mdreview-scroll" key={`${urls.diff}:${side}`}>
        {failure !== null ? <div className="mdreview-status" role="alert">{t(failure)}{failure !== 'missing' && <button type="button" className="mdreview-button" onClick={() => setAttempt(value => value + 1)}>{t('retry')}</button>}</div>
          : preview === null ? <p className="mdreview-status" role="status">{t('loading')}</p>
          : preview.status !== 'ready' ? <p className="mdreview-status" role="status">{t(preview.status === 'empty' && preview.complete === false ? 'emptyPartial' : preview.status)}</p>
          : preview.sections.map((section, index) => <section className="mdreview-section" key={`${section.start}:${index}`}>
            {!preview.complete && <p className="mdreview-range">{t('lines', { start: String(section.start), end: String(section.end) })}</p>}
            <Markdown text={section.text} t={t} />
          </section>)}
      </div>
    </div>
  </dialog>
}

function PreviewAction({ actionUrl, t }) {
  const trigger = useRef(null)
  const urls = useMemo(() => reviewUrls(actionUrl, document.baseURI), [actionUrl])
  const [loaded, setLoaded] = useState(null)
  const file = loaded?.url === urls?.diff ? loaded.file : null
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setLoaded(null)
    setOpen(false)
    if (urls !== null) readJson(urls.summary, controller.signal).then(value => {
      if (controller.signal.aborted) return
      const entry = value?.files?.[urls.index]
      if (typeof entry?.path === 'string' && /\.(md|markdown)$/i.test(entry.path) && !entry.binary && !entry.oversized) setLoaded({ url: urls.diff, file: entry })
    }).catch(() => {
      // Unavailable native summaries offer no preview, just as the owning review tab does.
    })
    return () => { controller.abort() }
  }, [urls])
  if (file === null || urls === null) return null
  return <span className="mdreview-action">
    <button ref={trigger} className="mdreview-launch" type="button" aria-haspopup="dialog" title={t('preview')} onClick={() => setOpen(true)}>{t('preview')}</button>
    {open && <PreviewDialog key={urls.diff} urls={urls} file={file} t={t} onClose={() => { setOpen(false); if (trigger.current?.isConnected) trigger.current.focus() }} />}
  </span>
}

export const inject = ['slots', 'locale']
export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'Markdown review: localized labels')
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.dshPlugin = 'markdown-review'
    style.textContent = styles
    document.head.append(style)
    return () => style.remove()
  }, 'Markdown review: scoped styles')
  ctx.slots.inject('deliverables.review.file.actions', () => ctx.slots.register({
    name: 'deliverables.review.file.actions', id: '@wayblink/dsh-markdown-review', order: -20, locale: NS,
  }, PreviewAction))
}
