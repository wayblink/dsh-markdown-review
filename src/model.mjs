/** Read native review coordinates without invoking its file-open POST. */
export function reviewUrls(actionUrl, base) {
  try {
    const origin = new URL(base)
    const url = new URL(actionUrl, origin)
    if (url.origin !== origin.origin || url.protocol !== origin.protocol || url.host !== origin.host || !url.pathname.endsWith('/api/changes.open')) return null
    const sessionId = url.searchParams.get('sessionId')
    const seq = url.searchParams.get('seq')
    const index = url.searchParams.get('index')
    if (!sessionId || !/^\d+$/.test(seq ?? '') || !/^\d+$/.test(index ?? '') || !Number.isSafeInteger(Number(seq)) || !Number.isSafeInteger(Number(index))) return null
    const diff = new URL(url)
    diff.pathname = diff.pathname.replace(/changes\.open$/, 'changes.diff')
    const summary = new URL(diff)
    summary.pathname = summary.pathname.replace(/changes\.diff$/, 'changes.summary')
    summary.searchParams.delete('index')
    return { diff: diff.href, summary: summary.href, index: Number(index) }
  } catch {
    return null
  }
}

/** Project one recorded side, keeping omitted regions between hunks separate. */
export function previewSide(diff, side, maxChars = 1_000_000) {
  if (diff?.kind !== 'text') return { status: 'unavailable', sections: [] }
  if (!['before', 'after'].includes(side) || typeof diff.before !== 'boolean' || typeof diff.after !== 'boolean' || !Array.isArray(diff.hunks)) return { status: 'invalid', sections: [] }
  if (!diff[side]) return { status: 'absent', sections: [] }
  const after = side === 'after'
  const complete = diff.coarse === true || !(after ? diff.before : diff.after)
  const sections = []
  let size = 0
  for (const hunk of diff.hunks) {
    if (!['oldStart', 'newStart', 'oldLines', 'newLines'].every(key => Number.isSafeInteger(hunk?.[key]) && hunk[key] >= 0) || !Array.isArray(hunk.lines) || !hunk.lines.every(line => typeof line === 'string' && /^[+ -]/.test(line))) return { status: 'invalid', sections: [] }
    if (hunk.lines.filter(line => line[0] !== '+').length !== hunk.oldLines || hunk.lines.filter(line => line[0] !== '-').length !== hunk.newLines) return { status: 'invalid', sections: [] }
    const lines = hunk.lines.filter(line => line[0] !== (after ? '-' : '+')).map(line => line.slice(1))
    const text = lines.join('\n')
    size += text.length
    if (size > maxChars) return { status: 'oversized', sections: [] }
    if (lines.length > 0) sections.push({ start: after ? hunk.newStart : hunk.oldStart, end: (after ? hunk.newStart : hunk.oldStart) + lines.length - 1, text })
  }
  return { status: sections.length === 0 || sections.every(section => section.text === '') ? 'empty' : 'ready', complete, sections }
}
