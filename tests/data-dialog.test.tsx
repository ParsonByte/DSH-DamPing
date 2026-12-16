import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useState, type ReactNode } from 'react'
import { DataDialog } from '../src/components/data-dialog'
import { zh } from '../src/i18n/messages'
import { flush, installDom, mount, translator } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })
const t = translator(zh)

function DialogHarness(): ReactNode {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="dialog-trigger" onClick={() => { setOpen(true) }}>open</button>
      <DataDialog
        open={open}
        title="按时间段查看数据"
        subtitle="Token 用量趋势"
        onClose={() => { setOpen(false) }}
        t={t}
      >
        <p>dialog body</p>
      </DataDialog>
    </>
  )
}

test('DataDialog manages modal semantics, Escape close, and focus return', async () => {
  const mounted = await mount(<DialogHarness />)
  try {
    const trigger = mounted.container.querySelector<HTMLButtonElement>('.dialog-trigger')
    assert.ok(trigger)
    trigger.focus()
    await act(async () => { trigger.click() })
    await flush()
    const dialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(dialog)
    assert.equal(dialog.getAttribute('aria-modal'), 'true')
    assert.match(dialog.getAttribute('aria-labelledby') ?? '', /./u)
    assert.match(dialog.textContent ?? '', /按时间段查看数据/u)
    assert.match(dialog.textContent ?? '', /Token 用量趋势/u)
    const close = dialog.querySelector<HTMLButtonElement>('.damping-modal-close')
    assert.ok(close)
    assert.equal(close.getAttribute('aria-label'), '关闭弹窗')
    assert.equal(document.activeElement, close)

    await act(async () => {
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    await flush()
    assert.equal(mounted.container.querySelector('[role="dialog"]'), null)
    assert.equal(document.activeElement, trigger)

    await act(async () => { trigger.click() })
    await flush()
    const second = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(second)
    await act(async () => { second.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await flush()
    assert.equal(mounted.container.querySelector('[role="dialog"]'), null)
  } finally {
    await mounted.unmount()
  }
})
