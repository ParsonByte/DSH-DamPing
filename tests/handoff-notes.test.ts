import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { HandoffNoteStore, type HandoffCompletion } from '../src/host/handoff-notes'

test('handoff note store round-trips the latest memo and keeps manual notes', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-notes-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new HandoffNoteStore(dir)
  await store.saveState('session-a', {
    notes: ['first automatic note'],
    handoff: { note: 'first automatic note', cursor: 7, language: 'en' },
  })
  assert.deepEqual(await store.loadState('session-a'), {
    notes: ['first automatic note'],
    handoff: { note: 'first automatic note', cursor: 7, language: 'en' },
  })
  await store.save('session-a', ['first automatic note', 'manual note'])
  assert.deepEqual(await store.load('session-a'), ['first automatic note', 'manual note'])
  assert.equal((await store.loadState('session-a')).handoff?.cursor, 7)
  await store.saveState('session-a', {
    notes: ['new automatic note', 'manual note'],
    handoff: { note: 'new automatic note', cursor: 9, language: 'zh' },
  })
  assert.deepEqual((await store.loadState('session-a')).handoff, { note: 'new automatic note', cursor: 9, language: 'zh' })
})

test('handoff note store reads legacy records without a memo marker', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-notes-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new HandoffNoteStore(dir)
  await store.save('session-b', ['legacy note'])
  assert.deepEqual(await store.loadState('session-b'), { notes: ['legacy note'] })
  const file = join(dir, createHash('sha256').update('session-b').digest('hex') + '.json')
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), { version: 1, notes: ['legacy note'] })
})

test('handoff note store keeps legacy memos without language and rejects unknown language values', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-notes-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new HandoffNoteStore(dir)
  await store.saveState('session-legacy-memo', {
    notes: ['legacy automatic'],
    handoff: { note: 'legacy automatic', cursor: 3 },
  })
  assert.deepEqual((await store.loadState('session-legacy-memo')).handoff, {
    note: 'legacy automatic',
    cursor: 3,
  })
  await store.saveState('session-bad-language', {
    notes: ['automatic'],
    handoff: { note: 'automatic', cursor: 3, language: 'fr' as never },
  })
  await assert.rejects(() => store.loadState('session-bad-language'), /invalid handoff memo/)
})

test('handoff note store persists completed handoff records across note updates and reloads', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-notes-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new HandoffNoteStore(dir)
  const completion: HandoffCompletion = {
    handoffId: 'handoff-saved-1',
    extra: 'Keep this constraint.',
    language: 'en',
    result: {
      sessionId: 'new-session-saved',
      title: 'Handoff',
      noteSaved: true,
      copiedNotes: 1,
      coveredThroughSeq: 4,
    },
  }
  await store.recordCompleted('session-e', [completion])
  assert.deepEqual((await store.loadState('session-e')).completed, [completion])
  await store.replaceAutomaticNote('session-e', { note: 'automatic note', cursor: 4, language: 'en' }, 20)
  await store.appendNote('session-e', 'manual note', 20)
  assert.deepEqual((await store.loadState('session-e')).completed, [completion])
  assert.deepEqual((await new HandoffNoteStore(dir).loadState('session-e')).completed, [completion])
})

test('handoff note store rejects an invalid completed handoff record', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-notes-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new HandoffNoteStore(dir)
  await store.saveState('session-bad-completed', {
    notes: [],
    completed: [{ handoffId: 'handoff-bad' }] as never,
  })
  await assert.rejects(() => store.loadState('session-bad-completed'), /invalid completed handoffs/)
})

test('handoff note store serializes manual appends with an automatic-note replacement', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-notes-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new HandoffNoteStore(dir)
  await store.saveState('session-c', {
    notes: ['old automatic', 'existing manual'],
    handoff: { note: 'old automatic', cursor: 1 },
  })
  const appends = Promise.all([
    store.appendNote('session-c', 'manual during generation', 20),
    store.appendNote('session-c', 'second manual during generation', 20),
  ])
  const replaced = store.replaceAutomaticNote('session-c', { note: 'new automatic', cursor: 8 }, 20)
  await Promise.all([appends, replaced])
  const state = await store.loadState('session-c')
  assert.deepEqual(state.handoff, { note: 'new automatic', cursor: 8 })
  assert.equal(state.notes.length, 4)
  assert.ok(state.notes.includes('existing manual'))
  assert.ok(state.notes.includes('manual during generation'))
  assert.ok(state.notes.includes('second manual during generation'))
  assert.ok(state.notes.includes('new automatic'))
  assert.equal(state.notes.includes('old automatic'), false)
})

test('handoff note append keeps the automatic memo and enforces the entry limit', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-notes-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new HandoffNoteStore(dir)
  await store.saveState('session-d', {
    notes: ['automatic'],
    handoff: { note: 'automatic', cursor: 3 },
  })
  const first = await store.appendNote('session-d', 'manual', 20)
  assert.equal(first.added, true)
  const duplicate = await store.appendNote('session-d', 'manual', 20)
  assert.equal(duplicate.added, false)
  assert.deepEqual(await store.load('session-d'), ['automatic', 'manual'])
  await assert.rejects(() => store.appendNote('session-d', 'overflow', 2), /limited to 2 entries/)
})

test('handoff note copy merges target notes, deduplicates them, and replaces its old automatic note', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-notes-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new HandoffNoteStore(dir)
  await store.saveState('target', {
    notes: ['older automatic note', 'manual note in target'],
    handoff: { note: 'older automatic note', cursor: -1 },
  })
  const merged = await store.mergeCopiedNotes('target', ['source automatic', 'manual note in target'], {
    note: 'source automatic',
    cursor: -1,
  }, 20)
  assert.deepEqual(merged.notes, ['manual note in target', 'source automatic'])
  assert.deepEqual(merged.handoff, { note: 'source automatic', cursor: -1 })
  assert.deepEqual(await store.load('target'), ['manual note in target', 'source automatic'])
  await assert.rejects(
    () => store.mergeCopiedNotes('target', ['another note'], { note: 'another note', cursor: -1 }, 1),
    /limited to 1 entries/,
  )
  assert.deepEqual(await store.load('target'), ['manual note in target', 'source automatic'])
})
