import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../scripts/release-notes.mjs', import.meta.url))

test('release notes include both changelog translations with anchors and a compare link', () => {
  const output = execFileSync(process.execPath, [script, '0.1.0', 'v0.0.0'], { encoding: 'utf8' })
  assert.match(output, /^\[中文\]\(#cn-v0\.1\.0\) \| \[English\]\(#en-v0\.1\.0\)/)
  assert.match(output, /<h3 id="cn-v0\.1\.0">新增功能<\/h3>/)
  assert.match(output, /<h3 id="en-v0\.1\.0">New Features<\/h3>/)
  assert.match(output, /compare\/v0\.0\.0\.\.\.v0\.1\.0/)
  assert.doesNotMatch(output, /^## /m)
})

test('release notes reject a version missing from the changelogs', () => {
  const result = spawnSync(process.execPath, [script, '9.9.9'], { encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /missing section for version 9\.9\.9/)
})
