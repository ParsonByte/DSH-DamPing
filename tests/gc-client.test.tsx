import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import {
  GC_CLEAN_ROUTE,
  GC_SCAN_ROUTE,
  GC_SECTION_ID,
  GC_SECTION_ORDER,
  type GcCleanResult,
  type GcReport,
} from '../src/core/gc'
import {
  GcRequestError,
  formatGcBytes,
  formatGcShare,
  gcBarWidth,
  gcErrorText,
  gcFailureText,
  isGcCleanResult,
  isGcReport,
} from '../src/core/gc-control'
import type { ClientSlotRegistration, DshClientContext } from '../src/core/types'
import { zh } from '../src/i18n/messages'
import { applyGcClient } from '../src/client/gc'
import { GcSection, GcSettingsIcon } from '../src/components/gc-section'
import { flush, installDom, mount, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })
const t = translator(zh)

function makeReport(mode: 'garbage' | 'clean' = 'garbage'): GcReport {
  const clean = mode === 'clean'
  return {
    home: '~/.dsh',
    generatedAt: 1790000000000,
    total: clean
      ? { bytes: 4 * 1024 * 1024, files: 99 }
      : { bytes: 5 * 1024 * 1024, files: 102 },
    categories: [
      { id: 'sessions', bytes: 3 * 1024 * 1024, files: 10 },
      { id: 'attachments', bytes: 2 * 1024 * 1024, files: 5 },
      { id: 'custom', bytes: 1, files: 1 },
    ],
    types: [
      { id: 'session', bytes: 3 * 1024 * 1024, files: 10 },
      { id: 'image', bytes: 2 * 1024 * 1024, files: 5 },
    ],
    garbage: {
      bytes: clean ? 0 : 1024 * 1024,
      files: clean ? 0 : 4,
      orphanCheck: clean ? 'ok' : 'no-sessions',
      buckets: [
        { id: 'cache', bytes: clean ? 0 : 1024 * 1024, files: clean ? 0 : 3 },
        { id: 'logs', bytes: 0, files: 0 },
        { id: 'temp', bytes: 0, files: 0 },
        { id: 'orphans', bytes: 0, files: 0 },
      ],
    },
  }
}

function makeCleanResult(): GcCleanResult {
  return {
    freed: { bytes: 1024 * 1024, files: 3 },
    failed: [],
    scan: makeReport('clean'),
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function buttonWithText(root: ParentNode, text: string): HTMLButtonElement | undefined {
  for (const button of root.querySelectorAll('button')) {
    if ((button.textContent ?? '').includes(text)) return button
  }
  return undefined
}

test('GC client registers the disk usage settings section and its nav icon', () => {
  const registrations: Array<{ options: ClientSlotRegistration; component: unknown }> = []
  const injected: string[] = []
  const ctx = {
    slots: {
      inject(name: string, callback: () => void): void {
        injected.push(name)
        callback()
      },
      register(options: ClientSlotRegistration, component: unknown) {
        registrations.push({ options, component })
        return () => {}
      },
    },
  } as unknown as DshClientContext
  applyGcClient(ctx, t)
  assert.deepEqual(injected, ['settings.section', 'settings.section.icon'])
  assert.equal(registrations.length, 2)
  const section = registrations.find(entry => entry.options.name === 'settings.section')
  const icon = registrations.find(entry => entry.options.name === 'settings.section.icon')
  assert.ok(section)
  assert.ok(icon)
  const options = section.options as { id: string; order: number; locale?: string; label: () => string }
  assert.equal(options.id, GC_SECTION_ID)
  assert.equal(options.order, GC_SECTION_ORDER)
  assert.equal(options.locale, 'damping')
  assert.equal(options.label(), zh['gc.nav'])
  assert.equal(section.component, GcSection)
  assert.equal((icon.options as { id: string }).id, GC_SECTION_ID)
  assert.equal(icon.component, GcSettingsIcon)
})

test('GC formatting, payload guards, and error copy stay stable', () => {
  assert.equal(formatGcBytes(0), '0 B')
  assert.equal(formatGcBytes(1024), '1.0 KB')
  assert.equal(formatGcBytes(5 * 1024 * 1024), '5.0 MB')
  assert.equal(formatGcBytes(100 * 1024 * 1024), '100 MB')
  assert.equal(formatGcBytes(Number.NaN), '0 B')
  assert.equal(formatGcShare(0, 100), '0%')
  assert.equal(formatGcShare(1, 1000), '<1%')
  assert.equal(formatGcShare(25, 100), '25%')
  assert.equal(gcBarWidth(200, 100), '100%')
  assert.equal(gcBarWidth(25, 100), '25%')
  const report = makeReport()
  assert.equal(isGcReport(report), true)
  assert.equal(isGcReport({ ...report, garbage: { ...report.garbage, orphanCheck: 'maybe' } }), false)
  assert.equal(isGcReport({ ...report, total: { bytes: -1, files: 0 } }), false)
  const cleaned = makeCleanResult()
  assert.equal(isGcCleanResult(cleaned), true)
  assert.equal(isGcCleanResult({ ...cleaned, failed: [{ reason: 'nope' }] }), false)
  assert.equal(isGcCleanResult({ ...cleaned, scan: null }), false)
  assert.equal(gcErrorText(new GcRequestError('permission'), 'scan', t), zh['gc.errPermission'])
  assert.equal(gcErrorText(new GcRequestError('permission'), 'clean', t), zh['gc.errDeletePermission'])
  assert.equal(gcErrorText(new GcRequestError('missing'), 'scan', t), zh['gc.errMissing'])
  assert.equal(gcErrorText(new GcRequestError('missing'), 'clean', t), zh['gc.errDeleteMissing'])
  assert.equal(gcErrorText(new GcRequestError('http', 500), 'scan', t), 'Host 没有响应（HTTP 500）')
  assert.equal(gcErrorText(new GcRequestError('bad-request'), 'clean', t), zh['gc.errBadRequest'])
  assert.equal(gcErrorText(new GcRequestError('invalid-response'), 'scan', t), zh['gc.errInvalidResponse'])
  assert.equal(gcErrorText(new Error('raw detail'), 'scan', t), zh['gc.errFailed'])
  assert.equal(gcFailureText('space', t), zh['gc.errSpace'])
  assert.equal(gcFailureText('failed', t), zh['gc.errFailed'])
})

test('GC settings section scans, switches breakdown, and renders cleanup hints', async (tctx) => {
  const original = globalThis.fetch
  const calls: Array<{ url: string; method: string }> = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), method: init?.method ?? 'GET' })
    return jsonResponse(makeReport())
  }) as typeof fetch
  tctx.after(() => { globalThis.fetch = original })
  const mounted = await mount(<GcSection t={t} />)
  try {
    await waitFor(() => (mounted.container.textContent ?? '').includes('5.0 MB'))
    let text = mounted.container.textContent ?? ''
    assert.match(text, /总占用/)
    assert.match(text, /可释放空间/)
    assert.match(text, /占总占用 20%/)
    assert.match(text, /102 个文件/)
    assert.match(text, /~\/\.dsh/)
    assert.match(text, /扫描于/)
    assert.match(text, /会话记录/)
    assert.match(text, /附件/)
    assert.match(text, /缓存文件/)
    assert.match(text, /可以随时重建的图片请求缓存/)
    assert.match(text, /没有可用的本地会话日志/)
    assert.equal(calls.length, 1)
    assert.equal(calls[0]?.url, GC_SCAN_ROUTE)
    assert.equal(calls[0]?.method, 'GET')

    const typesButton = buttonWithText(mounted.container, zh['gc.types'])
    assert.ok(typesButton)
    await act(async () => { typesButton.click() })
    text = mounted.container.textContent ?? ''
    assert.match(text, /会话日志/)
    assert.match(text, /图片/)
    assert.doesNotMatch(text, /会话记录/)
    const active = [...mounted.container.querySelectorAll('.damping-gc-switch button')]
      .find(button => button.getAttribute('aria-pressed') === 'true')
    assert.equal(active?.textContent, zh['gc.types'])
  } finally {
    await mounted.unmount()
  }
})

test('GC cleanup needs two clicks, focuses cancel first, and reports freed space', async (tctx) => {
  const original = globalThis.fetch
  const requests: Array<{ url: string; method: string; body?: string; contentType: string | null }> = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    requests.push({
      url,
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? init.body : undefined,
      contentType: new Headers(init?.headers).get('content-type'),
    })
    return jsonResponse(url === GC_CLEAN_ROUTE ? makeCleanResult() : makeReport())
  }) as typeof fetch
  tctx.after(() => { globalThis.fetch = original })
  const mounted = await mount(<GcSection t={t} />)
  try {
    await waitFor(() => (mounted.container.textContent ?? '').includes('5.0 MB'))
    const clean = buttonWithText(mounted.container, '清理 1.0 MB')
    assert.ok(clean)
    await act(async () => { clean.click() })
    await waitFor(() => (mounted.container.textContent ?? '').includes(zh['gc.confirmTitle']))
    await flush()
    const cancel = buttonWithText(mounted.container, zh['gc.cancel'])
    assert.ok(cancel)
    assert.equal(document.activeElement, cancel)
    assert.match(mounted.container.textContent ?? '', /永久删除这些文件？/)
    assert.match(mounted.container.textContent ?? '', /缓存、旧日志、临时文件和超过 30 天/)
    const confirm = buttonWithText(mounted.container, '确认删除 1.0 MB')
    assert.ok(confirm)

    await act(async () => { cancel.click() })
    await waitFor(() => !(mounted.container.textContent ?? '').includes(zh['gc.confirmTitle']))
    await flush()
    const cleanAgain = buttonWithText(mounted.container, '清理 1.0 MB')
    assert.ok(cleanAgain)
    assert.equal(document.activeElement, cleanAgain)
    assert.equal(requests.filter(request => request.method === 'POST').length, 0)

    await act(async () => { cleanAgain.click() })
    await waitFor(() => (mounted.container.textContent ?? '').includes(zh['gc.confirmTitle']))
    const confirmAgain = buttonWithText(mounted.container, '确认删除 1.0 MB')
    assert.ok(confirmAgain)
    await act(async () => { confirmAgain.click() })
    await waitFor(() => (mounted.container.textContent ?? '').includes('已释放 1.0 MB，删除 3 个文件。'))
    await flush()
    const text = mounted.container.textContent ?? ''
    assert.match(text, /4\.0 MB/)
    assert.match(text, /没有发现可以清理的垃圾。/)
    assert.doesNotMatch(text, /确认删除 1\.0 MB/)
    const rescan = buttonWithText(mounted.container, zh['gc.rescan'])
    assert.ok(rescan)
    assert.equal(document.activeElement, rescan)
    const post = requests.filter(request => request.method === 'POST')
    assert.equal(post.length, 1)
    assert.equal(post[0]?.url, GC_CLEAN_ROUTE)
    assert.equal(post[0]?.body, '{}')
    assert.equal(post[0]?.contentType, 'application/json')
  } finally {
    await mounted.unmount()
  }
})

test('GC scan and cleanup failures surface localized messages', async (tctx) => {
  const original = globalThis.fetch
  let scanCalls = 0
  let cleanShouldFail = false
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === GC_SCAN_ROUTE) {
      scanCalls += 1
      if (scanCalls === 1) return jsonResponse({ error: 'permission' }, 500)
      return jsonResponse(makeReport())
    }
    if (init?.method === 'POST' && cleanShouldFail) return jsonResponse({ error: 'space' }, 500)
    return jsonResponse(makeCleanResult())
  }) as typeof fetch
  tctx.after(() => { globalThis.fetch = original })
  const mounted = await mount(<GcSection t={t} />)
  try {
    await waitFor(() => (mounted.container.textContent ?? '').includes(zh['gc.scanFailed'].replace('{message}', zh['gc.errPermission'])))
    const alert = mounted.container.querySelector('[role="alert"]')
    assert.ok(alert)
    assert.match(alert.textContent ?? '', /没有权限读取数据目录/)
    const retry = buttonWithText(mounted.container, zh['gc.retry'])
    assert.ok(retry)
    await act(async () => { retry.click() })
    await waitFor(() => (mounted.container.textContent ?? '').includes('5.0 MB'))
    assert.equal(scanCalls, 2)

    cleanShouldFail = true
    const clean = buttonWithText(mounted.container, '清理 1.0 MB')
    assert.ok(clean)
    await act(async () => { clean.click() })
    await waitFor(() => (mounted.container.textContent ?? '').includes(zh['gc.confirmTitle']))
    const confirm = buttonWithText(mounted.container, '确认删除 1.0 MB')
    assert.ok(confirm)
    await act(async () => { confirm.click() })
    await waitFor(() => (mounted.container.textContent ?? '').includes(zh['gc.cleanFailed'].replace('{message}', zh['gc.errSpace'])))
    await flush()
    assert.match(mounted.container.textContent ?? '', /5\.0 MB/)
    const rescan = buttonWithText(mounted.container, zh['gc.rescan'])
    assert.ok(rescan)
    assert.equal(document.activeElement, rescan)
  } finally {
    await mounted.unmount()
  }
})
