
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useSyncExternalStore } from 'react'
import { handoffStoreOf } from '../src/client/handoff-store'
import { makeHandoffResult } from '../src/components/handoff-result'
import { zh } from '../src/i18n/messages'
import { installDom, mount, translator } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)

test('the handoff result dialog exposes saved notes and opens the new session', async () => {
  const store = handoffStoreOf('handoff-result-session')
  const opened: string[] = []
  let closed = 0
  let focused = 0
  store.open({
    sessionId: 'new-session-result',
    title: 'Recap workspace',
    noteSaved: true,
    copiedNotes: 2,
    reusedNote: true,
    coveredThroughSeq: 123,
    transcriptTruncated: true,
  })
  const Result = makeHandoffResult(t)
  const mounted = await mount(
    <Result
      useHandoff={selector => useSyncExternalStore(store.subscribe, () => selector(store.getSnapshot()))}
      handoffActions={{
        close: () => { closed += 1; store.close() },
        openSession: (id) => { opened.push(id) },
      }}
      focusComposer={() => { focused += 1 }}
    />,
  )
  try {
    const dialog = document.querySelector('[role="dialog"]')
    assert.ok(dialog)
    assert.equal(mounted.container.contains(dialog), false)
    assert.match(dialog.textContent ?? '', /会话交接完成/)
    assert.match(dialog.textContent ?? '', /已保存并复制 2 条笔记/)
    assert.match(dialog.textContent ?? '', /Recap workspace/)
    assert.match(dialog.textContent ?? '', /已复用现有交接笔记/)
    assert.match(dialog.textContent ?? '', /笔记覆盖到事件 #123/)
    assert.match(dialog.textContent ?? '', /80,000 字符的摘录/)

    const open = [...document.querySelectorAll<HTMLButtonElement>('button')]
      .find(button => button.textContent?.includes('打开新会话'))
    assert.ok(open)
    await act(async () => { open.click() })
    assert.deepEqual(opened, ['new-session-result'])

    const close = document.querySelector<HTMLButtonElement>('.damping-modal-close')
    assert.ok(close)
    await act(async () => { close.click() })
    assert.equal(closed, 1)
    assert.equal(focused, 1)
  } finally {
    store.close()
    await mounted.unmount()
  }
})

test('the pending handoff dialog shows progress and cancels the request', async () => {
  const store = handoffStoreOf('handoff-pending-session')
  let aborted = 0
  let cancelActions = 0
  let focused = 0
  store.begin(() => { aborted += 1 })
  const Result = makeHandoffResult(t)
  const mounted = await mount(
    <Result
      useHandoff={selector => useSyncExternalStore(store.subscribe, () => selector(store.getSnapshot()))}
      handoffActions={{
        close: () => { store.close() },
        cancel: () => { cancelActions += 1; store.cancel() },
        openSession: () => {},
      }}
      focusComposer={() => { focused += 1 }}
    />,
  )
  try {
    const dialog = document.querySelector('[role="dialog"]')
    assert.ok(dialog)
    assert.equal(mounted.container.contains(dialog), false)
    assert.ok(dialog.classList.contains('damping-handoff-dialog'))
    assert.match(dialog.textContent ?? '', /正在生成交接笔记/)
    assert.match(dialog.textContent ?? '', /正在总结当前会话/)
    const copy = dialog.querySelector('.damping-handoff-pending-copy')
    assert.ok(copy)
    assert.match(copy.textContent ?? '', /正在总结当前会话/)
    const cancel = [...document.querySelectorAll<HTMLButtonElement>('button')]
      .find(button => button.textContent?.trim() === '取消交接')
    assert.ok(cancel)
    await act(async () => { cancel.click() })
    assert.equal(cancelActions, 1)
    assert.equal(aborted, 1)
    assert.equal(focused, 1)
    assert.equal(store.getSnapshot().status, 'closed')
  } finally {
    store.close()
    await mounted.unmount()
  }
})

test('the pending handoff dialog switches to the completed result after success', async () => {
  const store = handoffStoreOf('handoff-transition-session')
  store.begin(() => {})
  const Result = makeHandoffResult(t)
  const mounted = await mount(
    <Result
      useHandoff={selector => useSyncExternalStore(store.subscribe, () => selector(store.getSnapshot()))}
      handoffActions={{ close: () => { store.close() }, cancel: () => {}, openSession: () => {} }}
    />,
  )
  try {
    assert.match(document.querySelector('[role="dialog"]')?.textContent ?? '', /正在生成交接笔记/)
    await act(async () => {
      store.open({ sessionId: 'new-session-transition', title: 'Recap workspace', noteSaved: true, copiedNotes: 1 })
    })
    const dialog = document.querySelector('[role="dialog"]')
    assert.match(dialog?.textContent ?? '', /会话交接完成/)
    assert.match(dialog?.textContent ?? '', /Recap workspace/)
  } finally {
    await mounted.unmount()
    store.close()
  }
})
