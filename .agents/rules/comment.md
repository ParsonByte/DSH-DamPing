# Comment Rules

These rules apply whenever a comment is added, changed, or reviewed.

## Scope

- Comments are allowed only in source code files.
- Never add comments to JSON, YAML, TOML, XML/SVG, Markdown, or build scripts, and never put
  comments inside the CSS string returned by `styles.ts`. Descriptive fields inside committed
  documents are content rather than comments and follow their own document rules.
- Existing comments outside source code are not permission to add more.
- This rule applies to new and changed code. Do not mass-rewrite untouched files.

## Format

- Default to no comment. Add one only when the code cannot express the why by itself.
- The permitted form is a short, single-line comment in the source language's line-comment
  syntax (`// ...`). Do not use block comments, JSDoc blocks, consecutive comment lines, banners,
  separators, disabled code, or decorative runs.
- Keep one idea per comment. If the idea needs a paragraph, improve the code or move the
  explanation to the change description or `AGENTS.md`.

## Content

- Explain why the code exists, the constraint it preserves, or the failure it prevents.
- Non-obvious DSH constraints are good candidates: a priority that shadows an official slot, the
  reason a listener is attached to `document`, or a focus rule the host requires. Do not restate
  what a clear name already says.
- Update or delete a comment when the code changes; stale comments are defects.
- Do not leave commented-out code. Delete it; version control keeps the history.
- A `TODO` or `FIXME` is allowed only when it names a tracked task and a concrete reason the work
  cannot be completed now.
- Do not add generated, boilerplate, or author-tag comments.

## Generated-code exemption

- Files emitted by code generators, including everything under `dist/` and the esbuild wrapper in
  the built Client bundle, may keep the comments the generator emits. Never hand-edit build
  output to add comments; change the source or build script instead.

## Review

- When a change adds a comment, confirm it explains a non-obvious why and cannot be replaced by a
  clearer name or structure.
- Inspect the diff for comment additions in non-source files and remove them.
