import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registerContextCommand } from '../src/client/context-command'
import type { BtwCommandController } from '../src/client/btw-command'
import type { BtwStartResult } from '../src/client/btw-native'
import type { ClientCtx } from '../src/client/context-services'
import type { ViewKit } from '../src/client/context-viewkit'
import { zh } from '../src/i18n/messages'
import { translator } from './support/test-env'

const t = translator(zh)

interface Candidate {
  name: string
  label?: string
  description?: string
  section?: string
  icon?: unknown
}

interface Claim {
  name: string
  token: string
  hint?: string
  submit(args: string, actx: unknown, attachments: readonly unknown[]): Promise<{ kind: string; text?: string }>
}

interface CapturedSource {
  trigger: string
  name: string
  order?: number
  candidates(session: { sessionId: string }, req: { query: string; position: string; signal: AbortSignal }): Promise<readonly Candidate[]>
  onPick(pick: unknown): unknown
  matchEnter(session: { sessionId: string }, line: string, signal: AbortSignal, envelope: { attachments: number }): Promise<unknown>
}

function commandHarness(controller?: BtwCommandController) {
  let source: CapturedSource | undefined
  let effects = 0
  const fakeScope = {
    get: (name: string) => name === 'inputTriggers'
      ? { registerSource: (next: CapturedSource) => { source = next; return () => {} } }
      : undefined,
    effect: (callback: () => void | (() => void)) => {
      effects += 1
      callback()
    },
  }
  const ctx = {
    inject: (deps: string[], callback: (scope: unknown) => unknown) => {
      assert.deepEqual(deps, ['inputTriggers'])
      callback(fakeScope)
    },
  }
  registerContextCommand(ctx as unknown as ClientCtx, { t } as unknown as ViewKit, controller)
  assert.ok(source)
  return { source, effects }
}

test('the btw candidate shares the 星澜 slash-menu source and section with /damping', async () => {
  const h = commandHarness()
  const signal = new AbortController().signal
  assert.equal(h.source.trigger, '/')
  assert.equal(h.source.name, 'damping')
  assert.equal(h.source.order, 1)
  assert.equal(h.effects, 1)
  const all = await h.source.candidates({ sessionId: 'session-1' }, { query: '', position: 'leading', signal })
  assert.deepEqual(all.map(candidate => candidate.name), ['damping', 'damping btw', 'recap', 'handoff'])
  assert.equal(all[1]?.label, t('btw.command.label'))
  assert.equal(all[1]?.description, t('btw.command.desc'))
  assert.equal(all[0]?.section, t('cmd.section'))
  assert.equal(all[1]?.section, t('cmd.section'))
  assert.equal(typeof all[1]?.icon, 'function')
  assert.deepEqual((await h.source.candidates({ sessionId: 'session-1' }, { query: 'BT', position: 'leading', signal })).map(candidate => candidate.name), ['damping btw'])
  assert.deepEqual((await h.source.candidates({ sessionId: 'session-1' }, { query: 'dam', position: 'leading', signal })).map(candidate => candidate.name), ['damping', 'damping btw'])
  assert.deepEqual(await h.source.candidates({ sessionId: 'session-1' }, { query: 'zz', position: 'leading', signal }), [])
  assert.deepEqual(await h.source.candidates({ sessionId: 'session-1' }, { query: '', position: 'trailing', signal }), [])
})

test('picking the btw row returns a composer command claim and only starts after it is submitted', async () => {
  const calls: Array<{ sessionId: string; question: string }> = []
  const h = commandHarness({
    start: async (sessionId, question) => {
      calls.push({ sessionId, question })
      return { ok: true }
    },
  })
  const picked = h.source.onPick({
    candidate: { name: 'damping btw' },
    session: { sessionId: 'session-pick' },
    span: { start: 0, end: 4, draftRev: 7 },
  }) as { claim?: Claim } | undefined
  assert.ok(picked?.claim, 'picking the row returns the command claim')
  assert.equal(picked.claim.name, 'damping btw')
  assert.equal(picked.claim.token, '/damping btw ')
  assert.equal(picked.claim.hint, t('btw.command.hint'))
  assert.equal(calls.length, 0)
  assert.deepEqual(await picked.claim.submit(' Why? ', {}, []), { kind: 'success' })
  assert.deepEqual(calls, [{ sessionId: 'session-pick', question: 'Why?' }])
})

test('typing /damping btw or /btw returns matching claims and passes the question to the native controller', async () => {
  const calls: Array<{ sessionId: string; question: string }> = []
  let next: BtwStartResult = { ok: true }
  const h = commandHarness({
    start: async (sessionId, question) => {
      calls.push({ sessionId, question })
      return next
    },
  })
  const signal = new AbortController().signal
  const session = { sessionId: 'session-enter' }
  assert.equal(await h.source.matchEnter(session, '/btwish', signal, { attachments: 0 }), undefined)
  assert.equal(await h.source.matchEnter(session, '/damping btwish', signal, { attachments: 0 }), undefined)
  assert.equal(await h.source.matchEnter(session, '/other /damping btw', signal, { attachments: 0 }), undefined)
  const nested = await h.source.matchEnter(session, '/damping btw   Why now?  ', signal, { attachments: 0 }) as { claim?: Claim }
  assert.ok(nested.claim)
  assert.equal(nested.claim.name, 'damping btw')
  assert.equal(nested.claim.token, '/damping btw ')
  assert.equal(nested.claim.hint, t('btw.command.hint'))
  const alias = await h.source.matchEnter(session, '/btw   Why now?  ', signal, { attachments: 0 }) as { claim?: Claim }
  assert.ok(alias.claim)
  assert.equal(alias.claim.token, '/btw ')
  const bare = await h.source.matchEnter(session, '/damping btw', signal, { attachments: 0 }) as { claim?: Claim }
  assert.ok(bare.claim)
  assert.deepEqual(await nested.claim.submit('Why now?', {}, []), { kind: 'success' })
  assert.deepEqual(await alias.claim.submit('Why now?', {}, []), { kind: 'success' })
  assert.deepEqual(await bare.claim.submit('', {}, []), { kind: 'success' })
  assert.deepEqual(calls, [
    { sessionId: 'session-enter', question: 'Why now?' },
    { sessionId: 'session-enter', question: 'Why now?' },
    { sessionId: 'session-enter', question: '' },
  ])
  assert.deepEqual(await nested.claim.submit('Why now?', {}, [{}]), { kind: 'error', text: t('btw.errorAttachments') })
  await assert.rejects(
    Promise.resolve(h.source.matchEnter(session, '/damping btw Why?', signal, { attachments: 1 })),
    new RegExp(t('btw.errorAttachments')),
  )
  next = { ok: false, errorKey: 'btw.errorNoConversation' }
  assert.deepEqual(await nested.claim.submit('Why now?', {}, []), { kind: 'error', text: t('btw.errorNoConversation') })
  const noController = commandHarness()
  const claim = await noController.source.matchEnter(session, '/damping btw Why?', signal, { attachments: 0 }) as { claim?: Claim }
  assert.ok(claim.claim)
  assert.deepEqual(await claim.claim.submit('Why?', {}, []), { kind: 'error', text: t('btw.errorUnavailable') })
})
