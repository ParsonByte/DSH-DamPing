import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import { zh } from '../src/i18n/messages'
import {
  BackgroundSettingsRow,
  BackgroundSurface,
} from '../src/components/background'
import {
  BACKGROUND_THEME_OVERRIDES,
  BACKGROUND_THEME_SOURCE,
  type BackgroundResult,
  type BackgroundService,
  type BackgroundSnapshot,
} from '../src/core/background-control'
import type { BackgroundMetadata } from '../src/core/background'
import type { ThemeTokenModes } from '../src/core/types'
import { installDom, mount, stubMatchMedia, translator } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])

const staticMetadata: BackgroundMetadata = {
  revision: 'a'.repeat(32),
  name: 'wall.png',
  mime: 'image/png',
  size: PNG.length,
  kind: 'image',
  motion: 'static',
  updatedAt: '2026-12-16T00:00:00.000Z',
}

const dynamicMetadata: BackgroundMetadata = {
  revision: 'b'.repeat(32),
  name: 'motion.webm',
  mime: 'video/webm',
  size: 40,
  kind: 'video',
  motion: 'dynamic',
  updatedAt: '2026-12-16T00:00:00.000Z',
}

function BodyPortal({ children }: { children?: ReactNode }) {
  return createPortal(<>{children}</>, document.body)
}
const useBodyPortal = () => BodyPortal

function createFakeService(initial: Partial<BackgroundSnapshot> = {}) {
  let snapshot: BackgroundSnapshot = {
    metadata: null,
    loaded: true,
    loading: false,
    saving: false,
    loadError: null,
    operationError: null,
    playbackError: null,
    ...initial,
  }
  const listeners = new Set<() => void>()
  const calls = { apply: [] as File[], clear: 0, load: 0, cancelPending: 0, playback: [] as string[] }
  let applyResult: BackgroundResult = { ok: true }
  let clearResult: BackgroundResult = { ok: true }
  let appliedSnapshot: Partial<BackgroundSnapshot> = {}

  const update = (patch: Partial<BackgroundSnapshot>): void => {
    snapshot = { ...snapshot, ...patch }
    for (const listener of [...listeners]) listener()
  }
  const service: BackgroundService = {
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: () => snapshot,
    async load() {
      calls.load += 1
      return { ok: true }
    },
    async apply(file) {
      calls.apply.push(file)
      if (applyResult.ok) update(appliedSnapshot)
      else update({ operationError: applyResult.error, saving: false })
      return applyResult
    },
    async clear() {
      calls.clear += 1
      if (clearResult.ok) update({ metadata: null, playbackError: null, operationError: null })
      else update({ operationError: clearResult.error, saving: false })
      return clearResult
    },
    cancelPending() {
      calls.cancelPending += 1
      if (snapshot.saving) update({ saving: false })
    },
    reportPlaybackError(revision) {
      calls.playback.push(revision)
      if (snapshot.metadata?.revision === revision) update({ playbackError: revision })
    },
    dispose() {},
  }
  return {
    service,
    calls,
    update,
    onApply(result: BackgroundResult, snapshotPatch: Partial<BackgroundSnapshot> = {}) {
      applyResult = result
      appliedSnapshot = snapshotPatch
    },
    onClear(result: BackgroundResult) {
      clearResult = result
    },
  }
}

function createFakeTheme() {
  const calls: { source: string; tokens: Readonly<Record<string, ThemeTokenModes>> }[] = []
  let disposed = 0
  return {
    calls,
    get disposed() { return disposed },
    theme: {
      overrideTokens(source: string, tokens: Readonly<Record<string, ThemeTokenModes>>) {
        calls.push({ source, tokens })
        let active = true
        return () => {
          if (!active) return
          active = false
          disposed += 1
        }
      },
    },
  }
}

async function click(element: Element): Promise<void> {
  await act(async () => {
    element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    await Promise.resolve()
    await Promise.resolve()
  })
}

async function keydown(target: EventTarget, key: string, shiftKey = false): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new window.KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }))
    await Promise.resolve()
  })
}

async function waitFor(check: () => boolean, timeoutMs = 800): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (!check()) {
    if (Date.now() > deadline) assert.ok(check(), 'observable UI condition did not arrive')
    await act(async () => {
      await new Promise<void>((resolve) => { setTimeout(resolve, 10) })
    })
  }
}

function buttonWithText(root: ParentNode, text: string): HTMLButtonElement {
  const button = [...root.querySelectorAll<HTMLButtonElement>('button')]
    .find(candidate => candidate.textContent?.trim() === text)
  if (button === undefined) throw new Error(`button "${text}" missing`)
  return button
}

async function chooseFile(input: HTMLInputElement, file: File): Promise<void> {
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  await act(async () => {
    input.dispatchEvent(new window.Event('change', { bubbles: true }))
    await Promise.resolve()
  })
}

async function readyPreview(root: ParentNode, eventName: 'load' | 'loadeddata' = 'load'): Promise<void> {
  const media = root.querySelector('.damping-bg-preview-media')
  assert.ok(media !== null)
  await act(async () => {
    media.dispatchEvent(new window.Event(eventName))
    await Promise.resolve()
  })
}

test('BackgroundSurface portals a static cover layer, applies tokens, and cleans up', async () => {
  const fake = createFakeService({ metadata: staticMetadata })
  const theme = createFakeTheme()
  const mounted = await mount(
    <BackgroundSurface background={fake.service} theme={theme.theme} useDocumentPortal={useBodyPortal} />,
  )
  assert.equal(theme.calls.length, 0)
  const layer = document.body.querySelector('.damping-background-layer')
  assert.ok(layer !== null)
  const image = layer.querySelector<HTMLImageElement>('img.damping-background-media')
  assert.ok(image !== null)
  assert.equal(image.getAttribute('src'), `/api/dsh-damping/background?v=${staticMetadata.revision}`)
  assert.equal(image.getAttribute('alt'), '')
  assert.equal(layer.getAttribute('style'), 'pointer-events: none;')
  assert.ok(layer.querySelector('.damping-background-scrim') !== null)
  await act(async () => {
    image.dispatchEvent(new window.Event('load'))
    await Promise.resolve()
  })
  assert.equal(theme.calls.length, 1)
  assert.equal(theme.calls[0]?.source, BACKGROUND_THEME_SOURCE)
  assert.deepEqual(theme.calls[0]?.tokens, BACKGROUND_THEME_OVERRIDES)
  assert.equal(theme.disposed, 0)
  await mounted.unmount()
  assert.equal(theme.disposed, 1)
  assert.equal(document.body.querySelector('.damping-background-layer'), null)
})

test('BackgroundSurface loops video and pauses dynamic backgrounds under reduced motion', async () => {
  const fake = createFakeService({ metadata: dynamicMetadata })
  const theme = createFakeTheme()
  const mounted = await mount(
    <BackgroundSurface background={fake.service} theme={theme.theme} useDocumentPortal={useBodyPortal} />,
  )
  const video = document.body.querySelector<HTMLVideoElement>('video.damping-background-media')
  assert.ok(video !== null)
  assert.equal(video.autoplay, true)
  assert.equal(video.loop, true)
  assert.equal(video.muted, true)
  assert.equal(video.getAttribute('playsinline'), '')
  assert.equal(document.body.querySelector('.damping-background-layer')?.getAttribute('data-motion'), 'dynamic')
  await mounted.unmount()

  const restore = stubMatchMedia(true)
  try {
    const reducedTheme = createFakeTheme()
    const reduced = await mount(
      <BackgroundSurface background={fake.service} theme={reducedTheme.theme} useDocumentPortal={useBodyPortal} />,
    )
    assert.equal(reducedTheme.calls.length, 0)
    assert.equal(document.body.querySelector('.damping-background-layer'), null)
    await reduced.unmount()
  } finally {
    restore()
  }
})

test('BackgroundSurface removes tokens and layer after a media playback error', async () => {
  const fake = createFakeService({ metadata: staticMetadata })
  const theme = createFakeTheme()
  const mounted = await mount(
    <BackgroundSurface background={fake.service} theme={theme.theme} useDocumentPortal={useBodyPortal} />,
  )
  const image = document.body.querySelector('img.damping-background-media')
  assert.ok(image !== null)
  await act(async () => {
    image.dispatchEvent(new window.Event('load'))
    await Promise.resolve()
  })
  assert.equal(theme.calls.length, 1)
  await act(async () => {
    image.dispatchEvent(new window.Event('error', { bubbles: true }))
    await Promise.resolve()
  })
  assert.deepEqual(fake.calls.playback, [staticMetadata.revision])
  await waitFor(() => theme.disposed === 1 && document.body.querySelector('.damping-background-layer') === null)
  await mounted.unmount()
})

test('BackgroundSurface preloads a replacement and crossfades without re-applying theme tokens', async () => {
  const fake = createFakeService({ metadata: staticMetadata })
  const theme = createFakeTheme()
  const mounted = await mount(
    <BackgroundSurface background={fake.service} theme={theme.theme} useDocumentPortal={useBodyPortal} />,
  )
  try {
    const first = document.body.querySelector<HTMLImageElement>('img.damping-background-media')
    assert.ok(first)
    await act(async () => {
      first.dispatchEvent(new window.Event('load'))
      await Promise.resolve()
    })
    assert.equal(theme.calls.length, 1)
    const replacement: BackgroundMetadata = { ...staticMetadata, revision: 'c'.repeat(32) }
    await act(async () => { fake.update({ metadata: replacement }) })
    const images = [...document.body.querySelectorAll<HTMLImageElement>('img.damping-background-media')]
    assert.equal(images.length, 2)
    assert.equal(images[1]?.getAttribute('src'), `/api/dsh-damping/background?v=${replacement.revision}`)
    assert.equal(images[1]?.closest('.damping-background-slide')?.hasAttribute('data-pending'), true)
    assert.equal(theme.calls.length, 1)

    await act(async () => {
      images[1]?.dispatchEvent(new window.Event('load'))
      await Promise.resolve()
    })
    await waitFor(() => document.body.querySelectorAll('img.damping-background-media').length === 1)
    const finalImage = document.body.querySelector<HTMLImageElement>('img.damping-background-media')
    assert.equal(finalImage?.getAttribute('src'), `/api/dsh-damping/background?v=${replacement.revision}`)
    assert.equal(theme.calls.length, 1)
    assert.equal(theme.disposed, 0)
  } finally {
    await mounted.unmount()
  }
  assert.equal(theme.disposed, 1)
})

test('BackgroundSurface fades out before releasing the theme override on removal', async () => {
  const fake = createFakeService({ metadata: staticMetadata })
  const theme = createFakeTheme()
  const mounted = await mount(
    <BackgroundSurface background={fake.service} theme={theme.theme} useDocumentPortal={useBodyPortal} />,
  )
  try {
    const image = document.body.querySelector<HTMLImageElement>('img.damping-background-media')
    assert.ok(image)
    await act(async () => {
      image.dispatchEvent(new window.Event('load'))
      await Promise.resolve()
    })
    await act(async () => { fake.update({ metadata: null }) })
    assert.ok(document.body.querySelector('.damping-background-layer') !== null)
    assert.equal(theme.disposed, 0)
    await waitFor(() => document.body.querySelector('.damping-background-layer') === null)
    assert.equal(theme.disposed, 1)
  } finally {
    await mounted.unmount()
  }
})

test('BackgroundSurface restores the current layer when a replacement crossfade is cancelled', async () => {
  const fake = createFakeService({ metadata: staticMetadata })
  const theme = createFakeTheme()
  const mounted = await mount(
    <BackgroundSurface background={fake.service} theme={theme.theme} useDocumentPortal={useBodyPortal} />,
  )
  try {
    const first = document.body.querySelector<HTMLImageElement>('img.damping-background-media')
    assert.ok(first)
    await act(async () => {
      first.dispatchEvent(new window.Event('load'))
      await Promise.resolve()
    })
    const replacement: BackgroundMetadata = { ...staticMetadata, revision: 'd'.repeat(32) }
    await act(async () => { fake.update({ metadata: replacement }) })
    const incoming = [...document.body.querySelectorAll<HTMLImageElement>('img.damping-background-media')][1]
    assert.ok(incoming)
    await act(async () => {
      incoming.dispatchEvent(new window.Event('load'))
      await Promise.resolve()
    })
    await act(async () => { await new Promise<void>((resolve) => { setTimeout(resolve, 40) }) })
    await act(async () => { fake.update({ metadata: staticMetadata }) })
    await waitFor(() => document.body.querySelectorAll('img.damping-background-media').length === 1)
    const restored = document.body.querySelector<HTMLImageElement>('img.damping-background-media')
    assert.equal(restored?.getAttribute('src'), `/api/dsh-damping/background?v=${staticMetadata.revision}`)
    assert.equal(restored?.style.opacity, '')
    assert.equal(theme.disposed, 0)
  } finally {
    await mounted.unmount()
  }
})

test('settings row opens an accessible picker, selects a file, applies it, and restores focus', async () => {
  const fake = createFakeService()
  fake.onApply({ ok: true }, { metadata: staticMetadata })
  const mounted = await mount(
    <BackgroundSettingsRow t={t} background={fake.service} useDocumentPortal={useBodyPortal} />,
  )
  const choose = buttonWithText(mounted.container, zh['background.choose'])
  await click(choose)
  const dialog = document.body.querySelector<HTMLDivElement>('[role="dialog"]')
  assert.ok(dialog !== null)
  assert.equal(document.activeElement, dialog)
  assert.equal(dialog.getAttribute('aria-modal'), 'true')
  assert.equal(dialog.getAttribute('aria-labelledby') !== null, true)
  const heading = document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')
  assert.equal(heading?.textContent, zh['background.modalTitle'])
  const input = dialog.querySelector<HTMLInputElement>('input[type="file"]')
  assert.ok(input !== null)
  assert.match(input.getAttribute('accept') ?? '', /image\/png/u)
  assert.match(input.getAttribute('accept') ?? '', /video\/mp4/u)
  const apply = buttonWithText(dialog, zh['background.apply'])
  assert.equal(apply.disabled, true)

  await chooseFile(input, new File([PNG], 'wall.png', { type: 'image/png' }))
  await waitFor(() => dialog.querySelector('.damping-bg-preview-media') !== null)
  assert.equal(dialog.querySelector('.damping-bg-tag')?.textContent, zh['background.static'])
  assert.equal(apply.disabled, true)
  await readyPreview(dialog)
  assert.equal(apply.disabled, false)
  assert.equal(fake.calls.apply.length, 0)
  await click(apply)
  await waitFor(() => document.body.querySelector('[role="dialog"]') === null)
  assert.equal(fake.calls.apply.length, 1)
  assert.equal(fake.calls.apply[0]?.name, 'wall.png')
  assert.equal(document.activeElement, buttonWithText(mounted.container, zh['background.change']))
  assert.ok(buttonWithText(mounted.container, zh['background.remove']) !== null)
  await mounted.unmount()
})

test('settings picker reports unsupported files and upload failures, then Escape restores focus', async () => {
  const fake = createFakeService()
  fake.onApply({ ok: false, error: 'storage' })
  const mounted = await mount(
    <BackgroundSettingsRow t={t} background={fake.service} useDocumentPortal={useBodyPortal} />,
  )
  const choose = buttonWithText(mounted.container, zh['background.choose'])
  await click(choose)
  const dialog = document.body.querySelector<HTMLDivElement>('[role="dialog"]')
  assert.ok(dialog !== null)
  const input = dialog.querySelector<HTMLInputElement>('input[type="file"]')
  assert.ok(input !== null)

  await chooseFile(input, new File(['plain text'], 'note.txt', { type: 'text/plain' }))
  await waitFor(() => dialog.querySelector('[role="alert"]') !== null)
  assert.equal(dialog.querySelector('[role="alert"]')?.textContent, zh['background.error.unsupported'])
  assert.equal(buttonWithText(dialog, zh['background.apply']).disabled, true)

  await chooseFile(input, new File([PNG], 'wall.png', { type: 'image/png' }))
  await waitFor(() => dialog.querySelector('.damping-bg-preview-media') !== null)
  assert.equal(dialog.querySelector('[role="alert"]'), null)
  await readyPreview(dialog)
  await click(buttonWithText(dialog, zh['background.apply']))
  await waitFor(() => dialog.querySelector('[role="alert"]') !== null)
  assert.equal(dialog.querySelector('[role="alert"]')?.textContent, zh['background.error.storage'])
  assert.equal(fake.calls.apply.length, 1)
  assert.equal(document.body.querySelector('[role="dialog"]'), dialog)

  await keydown(dialog, 'Escape')
  await waitFor(() => document.body.querySelector('[role="dialog"]') === null)
  assert.equal(document.activeElement, choose)
  assert.equal(mounted.container.querySelector('[role="alert"]')?.textContent, zh['background.error.storage'])
  await mounted.unmount()
})

test('settings picker traps Tab, restores focus from cancel, and shows a paused dynamic preview', async () => {
  const restore = stubMatchMedia(true)
  try {
    const fake = createFakeService({ metadata: dynamicMetadata })
    const mounted = await mount(
      <BackgroundSettingsRow t={t} background={fake.service} useDocumentPortal={useBodyPortal} />,
    )
    assert.equal(mounted.container.querySelector('.damping-bg-thumb-media'), null)
    assert.ok(mounted.container.textContent?.includes(zh['background.paused']))
    const choose = buttonWithText(mounted.container, zh['background.change'])
    await click(choose)
    const dialog = document.body.querySelector<HTMLDivElement>('[role="dialog"]')
    assert.ok(dialog !== null)
    assert.ok(dialog.textContent?.includes(zh['background.reducedMotion']))
    assert.ok(dialog.querySelector('.damping-bg-paused') !== null)
    await keydown(dialog, 'Tab')
    assert.equal(document.activeElement, dialog.querySelector('.damping-modal-close'))
    await keydown(document.activeElement ?? dialog, 'Tab', true)
    assert.equal(document.activeElement, buttonWithText(dialog, zh['background.cancel']))
    await click(buttonWithText(dialog, zh['background.cancel']))
    await waitFor(() => document.body.querySelector('[role="dialog"]') === null)
    assert.equal(document.activeElement, choose)
    await mounted.unmount()
  } finally {
    restore()
  }
})

test('settings row removes the background and returns focus; load failures offer retry', async () => {
  const fake = createFakeService({ metadata: staticMetadata })
  const mounted = await mount(
    <BackgroundSettingsRow t={t} background={fake.service} useDocumentPortal={useBodyPortal} />,
  )
  await click(buttonWithText(mounted.container, zh['background.remove']))
  assert.equal(fake.calls.clear, 0)
  assert.ok(buttonWithText(mounted.container, zh['background.confirmRemove']) !== null)
  assert.equal(document.activeElement, buttonWithText(mounted.container, zh['background.cancel']))
  await click(buttonWithText(mounted.container, zh['background.cancel']))
  assert.equal(fake.calls.clear, 0)
  assert.ok(buttonWithText(mounted.container, zh['background.remove']) !== null)
  assert.equal(document.activeElement, buttonWithText(mounted.container, zh['background.remove']))
  await click(buttonWithText(mounted.container, zh['background.remove']))
  assert.equal(document.activeElement, buttonWithText(mounted.container, zh['background.cancel']))
  await click(buttonWithText(mounted.container, zh['background.confirmRemove']))
  await waitFor(() => buttonWithText(mounted.container, zh['background.choose']) !== null)
  assert.equal(fake.calls.clear, 1)
  assert.equal(document.activeElement, buttonWithText(mounted.container, zh['background.choose']))
  await mounted.unmount()

  const failed = createFakeService({ loaded: true, loadError: 'network' })
  const failedMount = await mount(
    <BackgroundSettingsRow t={t} background={failed.service} useDocumentPortal={useBodyPortal} />,
  )
  assert.equal(failedMount.container.querySelector('[role="alert"]')?.textContent, zh['background.error.network'])
  assert.equal(buttonWithText(failedMount.container, zh['background.choose']).disabled, true)
  await click(buttonWithText(failedMount.container, zh['background.retry']))
  assert.equal(failed.calls.load, 1)
  await failedMount.unmount()

  const loading = createFakeService({ loaded: false, loading: true })
  const loadingMount = await mount(
    <BackgroundSettingsRow t={t} background={loading.service} useDocumentPortal={useBodyPortal} />,
  )
  assert.equal(loadingMount.container.querySelector('[role="status"]')?.textContent, zh['background.loading'])
  assert.equal(buttonWithText(loadingMount.container, zh['background.choose']).disabled, true)
  await loadingMount.unmount()
})

test('settings picker accepts a dropped media file', async () => {
  const fake = createFakeService()
  const mounted = await mount(
    <BackgroundSettingsRow t={t} background={fake.service} useDocumentPortal={useBodyPortal} />,
  )
  await click(buttonWithText(mounted.container, zh['background.choose']))
  const drop = document.body.querySelector<HTMLDivElement>('.damping-bg-drop')
  assert.ok(drop !== null)
  const file = new File([PNG], 'dropped.png', { type: 'image/png' })
  await act(async () => {
    const event = new window.Event('drop', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'dataTransfer', { value: { files: [file] } })
    drop.dispatchEvent(event)
  })
  await waitFor(() => drop.querySelector('.damping-bg-preview-media') !== null)
  assert.ok(drop.textContent?.includes('dropped.png'))
  await readyPreview(drop)
  await mounted.unmount()
})

test('picker blocks Apply and explains when a draft preview fails to load', async () => {
  const fake = createFakeService()
  const mounted = await mount(
    <BackgroundSettingsRow t={t} background={fake.service} useDocumentPortal={useBodyPortal} />,
  )
  await click(buttonWithText(mounted.container, zh['background.choose']))
  const dialog = document.body.querySelector<HTMLDivElement>('[role="dialog"]')
  assert.ok(dialog !== null)
  const input = dialog.querySelector<HTMLInputElement>('input[type="file"]')
  assert.ok(input !== null)
  await chooseFile(input, new File([PNG], 'broken.png', { type: 'image/png' }))
  await waitFor(() => dialog.querySelector('.damping-bg-preview-media') !== null)
  const media = dialog.querySelector('.damping-bg-preview-media')
  assert.ok(media !== null)
  await act(async () => {
    media.dispatchEvent(new window.Event('error'))
    await Promise.resolve()
  })
  await waitFor(() => dialog.querySelector('[role="alert"]') !== null)
  assert.equal(dialog.querySelector('[role="alert"]')?.textContent, zh['background.error.media'])
  const apply = buttonWithText(dialog, zh['background.apply'])
  assert.equal(apply.disabled, true)
  assert.equal(fake.calls.apply.length, 0)

  await chooseFile(input, new File([PNG], 'good.png', { type: 'image/png' }))
  await waitFor(() => dialog.querySelector('.damping-bg-preview-media') !== null)
  assert.equal(dialog.querySelector('[role="alert"]'), null)
  await readyPreview(dialog)
  assert.equal(buttonWithText(dialog, zh['background.apply']).disabled, false)
  await mounted.unmount()
})

test('picker traps focus from outside while saving and Cancel aborts the pending upload', async () => {
  const fake = createFakeService()
  const mounted = await mount(
    <BackgroundSettingsRow t={t} background={fake.service} useDocumentPortal={useBodyPortal} />,
  )
  const choose = buttonWithText(mounted.container, zh['background.choose'])
  await click(choose)
  const dialog = document.body.querySelector<HTMLDivElement>('[role="dialog"]')
  assert.ok(dialog !== null)
  await act(async () => {
    fake.update({ saving: true })
    await Promise.resolve()
  })
  assert.equal(document.activeElement, dialog)
  await act(async () => {
    dialog.blur()
    await Promise.resolve()
  })
  assert.equal(document.activeElement, document.body)
  await keydown(document.body, 'Tab')
  assert.ok(dialog.contains(document.activeElement))
  const cancel = buttonWithText(dialog, zh['background.cancel'])
  assert.equal(cancel.disabled, false)
  await click(cancel)
  assert.equal(fake.calls.cancelPending, 1)
  await waitFor(() => document.body.querySelector('[role="dialog"]') === null)
  await waitFor(() => document.activeElement === choose)
  await mounted.unmount()
})
