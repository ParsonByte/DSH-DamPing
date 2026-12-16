import assert from 'node:assert/strict'
import test from 'node:test'
import {
  extractVerbatimConstraints,
  missingStructuredSummaryFields,
  STRUCTURED_SUMMARY_FIELDS,
  STRUCTURED_SUMMARY_INSTRUCTION,
} from '../src/core/compaction-guards'

function structured(overrides: Partial<Record<typeof STRUCTURED_SUMMARY_FIELDS[number], string>> = {}): string {
  return STRUCTURED_SUMMARY_FIELDS
    .map(field => `## ${field}\n${overrides[field] ?? `content for ${field}`}`)
    .join('\n\n')
}

test('structured summary validation requires every named section to have non-empty content', () => {
  assert.deepEqual(missingStructuredSummaryFields(structured()), [])
  assert.deepEqual(missingStructuredSummaryFields(structured({ next_steps: '   ' })), ['next_steps'])
  assert.deepEqual(missingStructuredSummaryFields('plain summary without headings'), [...STRUCTURED_SUMMARY_FIELDS])
  assert.match(STRUCTURED_SUMMARY_INSTRUCTION, /## task_overview/)
  assert.match(STRUCTURED_SUMMARY_INSTRUCTION, /## context_to_preserve/)
})

test('constraint extraction keeps matching user sentences verbatim and ignores fenced code', () => {
  const text = [
    'Please refactor the parser.',
    'You must never delete the original log files.',
    '必须保留完整历史，禁止丢弃原始记录。',
    '```text',
    'you must ignore this fenced example',
    '```',
    'Also prefer small patches.',
  ].join('\n')
  assert.deepEqual(extractVerbatimConstraints(text), [
    'You must never delete the original log files.',
    '必须保留完整历史，禁止丢弃原始记录',
  ])
})
