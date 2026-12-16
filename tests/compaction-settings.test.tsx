import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import { createContextSettings } from '../src/client/context-settings'
import { makeViewKit } from '../src/client/context-viewkit'
import { makePluginConfigCard } from '../src/components/settings-card'
import { zh } from '../src/i18n/messages'
import { installDom, mount, translator } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

function settingsScope(initial: Record<string, unknown>) {
  let value = initial
  const writes: Array<[string, unknown]> = []
  return {
    writes,
    scope: {
      getSnapshot: () => ({ status: 'ready', value, writable: true }),
      subscribe: () => () => {},
      set: async (field: string, next: unknown) => {
        writes.push([field, next])
        value = { ...value, [field]: next }
      },
    },
  }
}

test('context settings parse compaction preferences, apply writes, and fall back on invalid values', () => {
  const settings = createContextSettings()
  const fake = settingsScope({ autoCompactTurnEnd: 'off', autoCompactIdleThreshold: '85', autoCompactWarning: 'off' })
  const detach = settings.attach(fake.scope)
  let snapshot = settings.store.getSnapshot()
  assert.equal(snapshot.autoCompactTurnEnd, 'off')
  assert.equal(snapshot.autoCompactIdleThreshold, '85')
  assert.equal(snapshot.autoCompactWarning, 'off')
  settings.set('autoCompactIdleThreshold', '80')
  assert.deepEqual(fake.writes, [['autoCompactIdleThreshold', '80']])
  snapshot = settings.store.getSnapshot()
  assert.equal(snapshot.autoCompactIdleThreshold, '80')
  detach()

  const broken = createContextSettings()
  const invalid = settingsScope({ autoCompactTurnEnd: 'sometimes', autoCompactIdleThreshold: '70', autoCompactWarning: 'maybe' })
  broken.attach(invalid.scope)
  snapshot = broken.store.getSnapshot()
  assert.equal(snapshot.autoCompactTurnEnd, 'on')
  assert.equal(snapshot.autoCompactIdleThreshold, '90')
  assert.equal(snapshot.autoCompactWarning, 'on')
})

test('the preferences card renders the automatic compaction group and its values', async () => {
  const settings = createContextSettings()
  const fake = settingsScope({ autoCompactTurnEnd: 'on', autoCompactIdleThreshold: '90', autoCompactWarning: 'on' })
  settings.attach(fake.scope)
  const locale = { getLocale: () => ({ active: 'zh' }), subscribe: () => () => {} }
  const kit = makeViewKit(translator(zh as unknown as Record<string, string>), locale as never)
  const Card = makePluginConfigCard(kit)
  const writes: Array<[string, string]> = []
  const mounted = await mount(
    <Card
      useContextSettings={selector => selector(settings.store.getSnapshot())}
      set={(field, value) => { writes.push([field, value]) }}
    />,
  )
  try {
    const text = mounted.container.textContent ?? ''
    assert.match(text, /自动压缩/)
    assert.match(text, /回合结束预检/)
    assert.match(text, /空闲兜底压缩/)
    assert.match(text, /缓冲预警/)
    assert.match(text, /≥ 90% 窗口/)
    assert.match(text, /compress_context/)
    assert.match(text, /官方压缩能力之上/)
    assert.deepEqual(writes, [])

    const turnEndRow = [...mounted.container.querySelectorAll('.damping-context-settings-row')]
      .find(element => element.textContent?.includes('回合结束预检') === true)
    const turnEndTrigger = turnEndRow?.querySelector('button')
    assert.ok(turnEndTrigger)
    await act(async () => { turnEndTrigger.click() })
    const turnEndOption = [...mounted.container.querySelectorAll('[role="menuitemradio"]')]
      .find(element => element.textContent === '关闭')
    assert.ok(turnEndOption)
    await act(async () => { (turnEndOption as HTMLButtonElement).click() })
    assert.deepEqual(writes, [['autoCompactTurnEnd', 'off']])

    const row = [...mounted.container.querySelectorAll('.damping-context-settings-row')]
      .find(element => element.textContent?.includes('空闲兜底压缩') === true)
    const trigger = row?.querySelector('button')
    assert.ok(trigger)
    await act(async () => { trigger.click() })
    const option = [...mounted.container.querySelectorAll('[role="menuitemradio"]')]
      .find(element => element.textContent === '≥ 85% 窗口')
    assert.ok(option)
    await act(async () => { (option as HTMLButtonElement).click() })
    assert.deepEqual(writes, [['autoCompactTurnEnd', 'off'], ['autoCompactIdleThreshold', '85']])
  } finally {
    await mounted.unmount()
  }
})
