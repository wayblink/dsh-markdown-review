# dsh-markdown-review

[English](README.md) · [中文](README.zh-CN.md)

> Review Markdown changes as rendered pages, not as raw diff lines.

`dsh-markdown-review` adds a **Markdown preview** button to the native turn-changes toolbar in DeepSeek Harness. When the file you are reviewing is Markdown, the button opens a reading view of the recorded snapshot for that turn — headings, tables, lists and diagrams rendered, while the source diff stays exactly where it was.

The preview is a snapshot, not the current file on disk. Opening round three a week later still shows what round three contained, which is the point of reviewing a document change instead of the workspace.

![Markdown preview opened from the turn-changes toolbar](docs/images/preview.png)

*A GFM document rendered from the recorded before/after snapshot, with the native diff still behind it.*

## Features

- **Preview beside the diff.** The button lives in the native `deliverables.review.file.actions` slot, so diff, line wrapping and open-file keep working; the preview is one more action, not a replacement review page.
- **Before / After toggle.** Switch sides for the same turn. A newly added file opens on the full “after” text; a deleted file opens on the “before” text and keeps its deleted state.
- **Historical, not live.** Both sides come from the turn's `changes.diff` snapshot. The plugin reads the public `changes.summary` and `changes.diff` GET routes and never calls the file-open POST, so it cannot pull the current workspace file in by accident.
- **Honest about partial content.** Ordinary edits only carry diff hunks. The preview then says **changed excerpts only**, renders each excerpt separately with its line range, and never presents the gaps as a complete document.
- **No invented content.** Binary files, snapshots over the Host limit, and expired history get an explicit status instead of a guessed render.
- **GFM and Mermaid.** Headings, lists, tables, quotes and fenced code render as Markdown; fenced `mermaid` blocks render as diagrams lazily. HTML is sanitized with DOMPurify, diagrams are rendered with a strict security level, and a diagram that fails to parse keeps its source code on screen.
- **Stays inside the page.** HTTP(S) links open in a new tab; local links and local images are not fetched — the preview cannot read files or navigate the DSH page.
- **English and Chinese labels**, through the DSH client locale service.

## Install

Requirements: DeepSeek Harness `0.2.2-rc.5` (pinned exactly, see below) and Node.js 22 or newer.

Install from a local checkout:

```sh
git clone https://github.com/wayblink/dsh-markdown-review.git
cd dsh-markdown-review
dsh plugin --profile desktop add link:$PWD
```

Use the profile you actually run (`desktop` for the app, `web` for `dsh web`), or point the app's **Add plugin** at this directory. Refresh the DSH page after installing.

### Compatibility risk

This plugin is pinned to one exact DSH build, and it reaches into DSH internals in two ways:

- `package.json` declares `"engines": { "dsh": "0.2.2-rc.5" }` — an exact version, not a range. A different DSH may refuse or misload the plugin.
- Its `dsh.client.inject` list names three internal client packages: `@deepseek-ai/dsh-client-ui-deliverables`, `@deepseek-ai/dsh-client-locale` and `@deepseek-ai/dsh-client-ui-slots`. Those are not a stable third-party API; the slot id, the action props and the `changes.*` routes can change in any DSH release.

In practice, a DSH upgrade can make the button disappear or the preview fail while nothing in this repository changed. Treat the plugin as tied to one DSH build: check the button in the turn-changes toolbar after every DSH upgrade, and update the plugin when it breaks. The plugin does not modify sessions, projects or files.

## Usage

1. In a conversation, ask the model to edit or create a Markdown file.
2. Open that turn's changes view (the native “turn N changes” review tab).
3. Select a `.md` or `.markdown` file; **Markdown preview** appears in the file action toolbar.
4. Open it, toggle **Before** / **After**, and close it with **Esc** or **Back to diff**.

The button only appears when the native summary lists the file as Markdown, non-binary and within the Host's snapshot size. Files renamed without a `.md` suffix, binary files and oversized files keep the plain diff — that is intentional.

## How it works

The toolbar action receives the native `changes.open` URL, which carries `sessionId`, `seq` and `index`. The plugin validates that the URL is same-origin and ends in `/api/changes.open`, then rewrites its path to `changes.diff` and `changes.summary`; it uses the summary to find the selected file entry and the diff to read the recorded sides.

`previewSide` projects one side of the diff: it validates the hunk coordinates and line counts, drops the lines belonging to the other side, keeps omitted regions between hunks as separate sections, and reports a side as `complete` only when the diff is coarse or the other side does not exist. Rendering is `marked` (GFM) → DOMPurify, with `mermaid` imported lazily only when a fenced diagram is present.

The client bundle in `client.js` is built and committed, so the installed plugin runs without a build step.

## Limitations

- Each side is capped at 1,000,000 characters; beyond that the diff view is the only option.
- At most 20 Mermaid diagrams per document, 20,000 characters per diagram; the rest keep their source.
- Preview content is whatever the Host recorded for that turn. If DSH has already dropped the snapshot, the plugin says so and offers a retry rather than reading the file from disk.
- No settings and no data files: the plugin stores nothing and sends nothing anywhere.

## Development

```sh
pnpm install --ignore-scripts
pnpm test    # node --test --test-concurrency=4 tests/*.test.mjs
pnpm build   # esbuild → client.js
```

The two test files cover the snapshot projection (`tests/model.test.mjs`) and the Markdown pipeline (`tests/markdown.test.mjs`); both run in a jsdom environment. The design notes that led to the plugin are in [feedback.md](feedback.md).

## License

MIT — declared in [`package.json`](package.json).
