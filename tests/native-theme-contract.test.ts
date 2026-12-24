import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { STYLES } from '../src/styles/styles'
import { NATIVE_THEME_TOKENS } from './support/native-theme-tokens'

const sourceRoot = fileURLToPath(new URL('../src', import.meta.url))
const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))

function sourceFiles(directory: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) out.push(...sourceFiles(path))
    else if (/\.(?:ts|tsx)$/u.test(entry.name)) out.push(path)
  }
  return out
}

const allSource = () => sourceFiles(sourceRoot).map(path => readFileSync(path, 'utf8')).join('\n')

// Runtime variables supplied by DSH layout/composer/button/scrollbar frames.
// They are not theme sheets, but are documented public feature variables read
// by the native components this plugin composes with.
const DSH_RUNTIME_VARS: ReadonlySet<string> = new Set([
  '--dsh-button-outline-color',
  '--dsh-composer-model-icon-display',
  '--dsh-composer-model-text-display',
  '--dsh-frame-chrome-top',
  '--dsh-frame-overlay-top',
  '--dsh-frame-top-clearance',
  '--dsh-hairline-width',
])

test('plugin theme variables all exist in the pinned DSH 0.4 theme or its runtime seam', () => {
  const source = allSource()
  const used = new Set([...source.matchAll(/--(?:dsw|dsh|ds)-[a-z0-9-]+/gu)].map(match => match[0]))
  const unknown = [...used].filter(name => !NATIVE_THEME_TOKENS.has(name) && !DSH_RUNTIME_VARS.has(name)).sort()
  assert.deepEqual(unknown, [], 'only DSH theme/runtime tokens may be referenced')

  for (const retired of [
    '--dsw-alias-state-warning-primary',
    '--dsw-font-family-mono',
    '--dsw-shadow-lv1',
    '--dsw-shadow-lv2',
    '--dsw-shadow-lv3',
    '--dsw-alias-brand-primary',
  ]) {
    assert.ok(!source.includes(retired), `retired plugin token must not return: ${retired}`)
  }
})

test('plugin feature CSS contains no literal color outside the documented slider artwork', () => {
  const withoutArtwork = STYLES
    .replace(/\.damping-track\s*\{[^}]*\}/gu, '')
    .replace(/\.damping-knob\s*\{[^}]*\}/gu, '')
  assert.doesNotMatch(withoutArtwork, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/iu)
  assert.doesNotMatch(withoutArtwork, /(?<![-\w])(?:white|black)(?![-\w])/u)
  assert.doesNotMatch(STYLES, /--color-[a-z]+-\d+\s*:/u, 'the removed local palette must not be redeclared')
})

test('static palette is limited to the background layer and theme-attribute CSS to the documented Timeline exception', () => {
  const withoutBackground = STYLES
    .replace(/\.damping-background-layer \{[^}]*\}/gu, '')
    .replace(/\.damping-background-scrim \{[^}]*\}/gu, '')
  assert.doesNotMatch(withoutBackground, /--dsw-static-/u)
  const withoutTimeline = STYLES.replace(/body\[data-ds-dark-theme\] \.dsh-timeline \.timeline-tree-picker select[^{]*\{[^}]*\}/gu, '')
  assert.doesNotMatch(withoutTimeline, /data-ds-dark-theme/u)
  assert.match(STYLES, /background: light-dark\(var\(--dsw-static-neutral-bluish-50\), var\(--dsw-static-neutral-bluish-950\)\)/u)
})

test('client build consumes the native 0.4 shared module table without redeclaring it as an explicit feature external', () => {
  const pkg = JSON.parse(readFileSync(join(repositoryRoot, 'package.json'), 'utf8')) as {
    devDependencies?: Record<string, string>
    dsh?: { client?: { external?: readonly string[] } }
  }
  assert.equal(pkg.devDependencies?.['@deepseek-ai/dsh-client-ui-primitives'], '0.4.0-alpha.1')
  const build = readFileSync(join(repositoryRoot, 'scripts/build-client.mjs'), 'utf8')
  assert.match(build, /'@deepseek-ai\/dsh-client-ui-primitives'/u)
  assert.notEqual(
    pkg.dsh?.client?.external?.includes('@deepseek-ai/dsh-client-ui-primitives'),
    true,
    'ui-primitives is an implicit PLATFORM_MODULES external',
  )
})
