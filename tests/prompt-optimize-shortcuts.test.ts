import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createPromptOptimizeCommandService,
  registerPromptOptimizeShortcut,
  type PromptOptimizeShortcutsFace,
} from '../src/client/prompt-optimize-shortcuts'
import { PROMPT_OPTIMIZE_SHORTCUT_ID } from '../src/core/prompt-optimize'
import { zh } from '../src/i18n/messages'
import { translator } from './support/test-env'

const t = translator(zh)

test('the prompt optimize shortcut registers with DSH defaults and dispatches the optimizer action', () => {
  const commands: Array<Parameters<PromptOptimizeShortcutsFace['register']>[0]> = []
  let disposed = false
  const shortcuts: PromptOptimizeShortcutsFace = {
    register(next) {
      commands.push(next)
      return () => { disposed = true }
    },
  }
  const commandService = createPromptOptimizeCommandService()
  const dispose = registerPromptOptimizeShortcut(shortcuts, t, commandService)
  const [command] = commands
  assert.ok(command)
  assert.equal(command.id, PROMPT_OPTIMIZE_SHORTCUT_ID)
  assert.equal(command.label(), '优化提示词')
  assert.ok(command.aliases.includes('优化提示词'))
  assert.ok(command.aliases.includes('optimize prompt'))
  assert.deepEqual(command.regions, ['page', 'editable'])
  assert.deepEqual(command.modals, [])
  assert.deepEqual(command.defaults, {
    'desktop:macos': { code: 'KeyE', modifiers: ['primary', 'shift'] },
    'desktop:windows': { code: 'KeyE', modifiers: ['primary', 'shift'] },
    'desktop:linux': { code: 'KeyE', modifiers: ['primary', 'shift'] },
    'web:macos': { code: 'KeyE', modifiers: ['primary', 'shift'] },
    'web:windows': { code: 'KeyE', modifiers: ['primary', 'shift'] },
  })

  const unavailable = command.resolve({ modal: null, region: 'editable' })
  assert.equal(unavailable.status, 'blocked')
  assert.equal(unavailable.reason, '当前没有可用的提示词草稿')

  let triggered = 0
  const unsubscribe = commandService.subscribe(() => { triggered += 1 })
  const available = command.resolve({ modal: null, region: 'editable' })
  assert.equal(available.status, 'handled')
  available.run()
  assert.equal(triggered, 1)
  commandService.trigger()
  assert.equal(triggered, 2)
  unsubscribe()
  assert.equal(command.resolve({ modal: null, region: 'editable' }).status, 'blocked')

  dispose()
  assert.equal(disposed, true)
})
