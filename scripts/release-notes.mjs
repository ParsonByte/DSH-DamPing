#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const FILES = { zh: 'CHANGELOG.md', en: 'CHANGELOG.en.md' }
const CATEGORIES = {
  zh: ['新增功能', '体验优化', '问题修复', '其他变更'],
  en: ['New Features', 'Improvements', 'Bug Fixes', 'Chores'],
}
const ANCHORS = { zh: 'cn', en: 'en' }

function extractBody(language, version) {
  const path = resolve(ROOT, FILES[language])
  const text = readFileSync(path, 'utf8')
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const heading = new RegExp(`^## \\[${escaped}\\][^\\n]*$`, 'm').exec(text)
  if (heading === null) throw new Error(`${FILES[language]}: missing section for version ${version}`)
  const start = heading.index + heading[0].length
  const next = /^## \[/m.exec(text.slice(start))
  const end = next === null ? text.length : start + next.index
  const body = text.slice(start, end).trim()
  if (body === '') throw new Error(`${FILES[language]}: empty section for version ${version}`)

  const allowed = CATEGORIES[language]
  const seen = []
  for (const line of body.split('\n')) {
    if (line.startsWith('### ')) {
      const title = line.slice(4).trim()
      if (!allowed.includes(title)) {
        throw new Error(`${FILES[language]}: unsupported section heading ${JSON.stringify(title)} for version ${version}`)
      }
      seen.push(title)
    } else if (line.startsWith('#')) {
      throw new Error(`${FILES[language]}: unexpected heading ${JSON.stringify(line)} for version ${version}`)
    }
  }
  if (seen.length === 0) throw new Error(`${FILES[language]}: no category heading for version ${version}`)
  for (let index = 1; index < seen.length; index += 1) {
    if (allowed.indexOf(seen[index]) < allowed.indexOf(seen[index - 1])) {
      throw new Error(`${FILES[language]}: category headings are out of order for version ${version}`)
    }
  }
  return body
}

function addAnchor(body, language, tag) {
  const lines = body.split('\n')
  const index = lines.findIndex(line => line.startsWith('### '))
  lines[index] = `<h3 id="${ANCHORS[language]}-${tag}">${lines[index].slice(4).trim()}</h3>`
  return lines.join('\n')
}

function render(version, previousTag = '', repository = process.env.GITHUB_REPOSITORY ?? 'ParsonByte/dsh-damping') {
  const clean = version.replace(/^v/, '')
  const tag = `v${clean}`
  const zh = addAnchor(extractBody('zh', clean), 'zh', tag)
  const en = addAnchor(extractBody('en', clean), 'en', tag)
  const compare = previousTag === ''
    ? `https://github.com/${repository}/commits/${tag}`
    : `https://github.com/${repository}/compare/${previousTag}...${tag}`
  return [
    `[中文](#cn-${tag}) | [English](#en-${tag})`,
    '',
    zh,
    '',
    en,
    '',
    `Full Changelog: ${compare}`,
    '',
  ].join('\n')
}

const args = process.argv.slice(2)
if (args.length < 1 || args.length > 2) {
  console.error('usage: release-notes.mjs <version> [previous-tag]')
  process.exit(2)
}
try {
  process.stdout.write(render(args[0], args[1] ?? ''))
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}
