import assert from 'node:assert/strict'
import test from 'node:test'
import { handoffNoteWithExtra } from '../src/core/handoff'

test('handoffNoteWithExtra appends notes that already occur in the generated note', () => {
  const base = '## Task objective and current phase\n\nRead tests and README.'
  const result = handoffNoteWithExtra(base, 'tests')
  assert.equal(result, base + '\n\n## Additional user notes\ntests')
  assert.equal(result.split('## Additional user notes').length - 1, 1)
})

test('handoffNoteWithExtra replaces an earlier appended section and keeps one heading', () => {
  const first = handoffNoteWithExtra('Base note', 'First note')
  const second = handoffNoteWithExtra(first, 'Second note')
  assert.equal(second, 'Base note\n\n## Additional user notes\nSecond note')
  assert.equal(second.split('## Additional user notes').length - 1, 1)
  assert.equal(handoffNoteWithExtra(second, 'Second note'), second)
  assert.equal(handoffNoteWithExtra(second, ''), 'Base note')
})

test('handoffNoteWithExtra collapses legacy duplicate extra sections', () => {
  const legacy = 'Base note\n\n## Additional user notes\nOne\n\n## Additional user notes\nTwo'
  assert.equal(
    handoffNoteWithExtra(legacy, 'Three'),
    'Base note\n\n## Additional user notes\nThree',
  )
})
