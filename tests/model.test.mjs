import test from 'node:test'
import assert from 'node:assert/strict'
import { previewSide, reviewUrls } from '../src/model.mjs'

const hunk = (lines, oldStart = 1, newStart = 1) => ({ oldStart, newStart, oldLines: lines.filter(l => !l.startsWith('+')).length, newLines: lines.filter(l => !l.startsWith('-')).length, lines })
const textDiff = (extra = {}) => ({ kind: 'text', path: 'notes.md', display: 'notes.md', before: true, after: true, coarse: false, hunks: [], ...extra })

test('new Markdown restores every line without stripping authored list markers', () => {
  const result = previewSide(textDiff({ before: false, hunks: [hunk(['+# Plan', '+', '++ plus item', '+- minus item'], 0)] }), 'after')
  assert.equal(result.complete, true)
  assert.deepEqual(result.sections.map(s => s.text), ['# Plan\n\n+ plus item\n- minus item'])
})

test('separated edits stay separate and never claim a complete document', () => {
  const result = previewSide(textDiff({ hunks: [hunk([' # First', '-old', '+new']), hunk(['-second old', '+second new'], 50, 50)] }), 'after')
  assert.equal(result.complete, false)
  assert.deepEqual(result.sections.map(s => [s.start, s.text]), [[1, '# First\nnew'], [50, 'second new']])
})

test('deleted files expose the before snapshot and distinguish absence from empty files', () => {
  const diff = textDiff({ after: false, hunks: [hunk(['-# Removed', '-body'], 1, 0)] })
  assert.equal(previewSide(diff, 'after').status, 'absent')
  assert.equal(previewSide(diff, 'before').complete, true)
  assert.equal(previewSide(diff, 'before').sections[0].text, '# Removed\nbody')
  assert.equal(previewSide(textDiff({ before: false }), 'after').status, 'empty')
})

test('coarse replacements are complete; malformed and oversized responses are refused', () => {
  const diff = textDiff({ coarse: true, hunks: [hunk(['-before', '+after'])] })
  assert.equal(previewSide(diff, 'after').complete, true)
  assert.equal(previewSide({ kind: 'binary' }, 'after').status, 'unavailable')
  assert.equal(previewSide(textDiff({ hunks: [{ ...hunk(['+ok']), newLines: 9 }] }), 'after').status, 'invalid')
  assert.equal(previewSide(textDiff({ hunks: [hunk(['+x'.repeat(100)])] }), 'after', 10).status, 'oversized')
})

test('read-only URLs retain reverse proxy prefix and exact native coordinates', () => {
  const result = reviewUrls('api/changes.open?sessionId=s%2Fone&seq=42&index=3', 'https://example.test/dsh/')
  assert.equal(result.diff, 'https://example.test/dsh/api/changes.diff?sessionId=s%2Fone&seq=42&index=3')
  assert.equal(result.summary, 'https://example.test/dsh/api/changes.summary?sessionId=s%2Fone&seq=42')
  assert.equal(result.index, 3)
  assert.equal(reviewUrls('https://other.test/api/changes.open?sessionId=s&seq=1&index=0', 'https://example.test/'), null)
  assert.equal(reviewUrls('api/changes.open?sessionId=s&seq=1&index=-1', 'https://example.test/'), null)
})
