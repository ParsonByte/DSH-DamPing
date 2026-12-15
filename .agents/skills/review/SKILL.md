---
name: review
description: Review staged or unstaged changes against repository rules, run verification, and report actionable findings without editing code.
---

# Review

Use this skill when the user asks for a code review or a pre-commit quality gate. Do not modify
files unless the user separately asks for fixes.

## 1. Define the Scope

Identify the changes under review. If the user names a base branch or commit, compare against it;
otherwise review both staged and unstaged changes:

```bash
git status --short
git diff --stat
git diff --cached --stat
```

Read the applicable rule files before judging the changes:

- `.agents/rules/code-style.md`
- `.agents/rules/defensive-programming.md`
- `.agents/rules/frontend-ui.md`
- `.agents/rules/comment.md`
- `.agents/rules/logging.md`
- `.agents/rules/security.md`
- `.agents/rules/dependencies.md`
- `.agents/rules/testing.md`
- `.agents/rules/commit.md`

Read only the rules that apply to the changed files.

## 2. Inspect the Change

Review correctness, not formatting preferences:

- Does the change satisfy the requested behavior and preserve existing DSH contracts?
- Does it use the public DSH services and slot priority correctly, without modifying or relying
  on another plugin's internals?
- Are error, loading, locked, no-reasoning, cancel, and pending-selection states correct?
- Are slider, keyboard, focus, Escape, outside-click, and cleanup behavior covered by tests?
- Are theme tokens, both palettes, contrast, reduced motion, and localization handled?
- Are new dependencies and abstractions justified by a present need?
- Do comments follow the comment rule, and did any non-source file gain a comment?
- Are secrets, generated files, temporary files, or unrelated edits included?

## 3. Run Verification

Run the verification commands documented in `AGENTS.md` and record their actual results, plus:

```bash
git diff --check
git diff --cached --check
```

Do not claim a check passed if it was skipped or failed. Live DSH checks and automated checks are
reported separately.

## 4. Report

Lead with findings, ordered by severity:

- `P0`: correctness, security, data loss, or a broken build.
- `P1`: likely bug, missing test coverage for changed behavior, or rule violation.
- `P2`: maintainability concern or concrete suggestion.

For each finding, include the file and line, the problem, its impact, and the expected fix. Avoid
comments that merely restate style preferences not defined by the rules. If there are no
findings, say so and list residual risks. End with the verification commands that were run and
their results.
