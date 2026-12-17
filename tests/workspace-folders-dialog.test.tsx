import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, type ReactNode } from 'react'
import {
  makeWorkspaceFoldersView,
  type WorkspaceFoldersSaveRequest,
} from '../src/core/workspace-folders'
import {
  createWorkspaceFoldersService,
  type WorkspaceFoldersCapabilities,
  type WorkspaceFoldersWorkspace,
} from '../src/core/workspace-folders-control'
import { WorkspaceFoldersDialog } from '../src/components/workspace-folders-dialog'
import { zh } from '../src/i18n/messages'
import { flush, installDom, mount, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })
const t = translator(zh as unknown as Record<string, string>)
const TestPortal = ({ children }: { children?: ReactNode }) => <>{children}</>

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

async function setInputValue(input: HTMLInputElement, value: string): Promise<void> {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
    setter?.call(input, value)
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
}

async function setSelectValue(select: HTMLSelectElement, value: string): Promise<void> {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')?.set
    setter?.call(select, value)
    select.dispatchEvent(new window.Event('change', { bubbles: true }))
  })
}

function workspace(workspaceId: string, title: string, path: string): WorkspaceFoldersWorkspace {
  return { workspaceId, title, path }
}

test('the workspace folder dialog edits permissions, primary, removals, additions, and saves the complete workspace', async () => {
  const anchor = '/work/anchor'
  const a = '/work/a'
  const b = '/work/b'
  const c = '/work/c'
  const renames: Array<[string, string]> = []
  let pickQueue = [c, c]
  const puts: WorkspaceFoldersSaveRequest[] = []
  const fetchCalls: string[] = []
  const service = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      fetchCalls.push(`${init?.method ?? 'GET'} ${String(init?.body ?? '')}`)
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as WorkspaceFoldersSaveRequest
        puts.push(body)
        return jsonResponse(200, {
          workspaces: [makeWorkspaceFoldersView('ws-1', anchor, body.folders, body.primaryPath)],
        })
      }
      return jsonResponse(200, {
        workspaces: [makeWorkspaceFoldersView('ws-1', anchor, [
          { path: a, access: 'read-write' },
          { path: b, access: 'read-only' },
        ], a)],
      })
    },
  })
  const caps: WorkspaceFoldersCapabilities = {
    listWorkspaces: () => [workspace('ws-1', '记忆库架构', anchor), workspace('ws-2', 'Other', '/work/other')],
    renameWorkspace: async (workspaceId, title) => { renames.push([workspaceId, title]) },
    deleteWorkspace: async () => {},
  }
  service.configure(caps)
  service.openEditor('ws-1')
  await service.load()
  const mounted = await mount(
    <WorkspaceFoldersDialog
      workspaceFolders={service}
      useDocumentPortal={() => TestPortal}
      renderFactorySlot={(_name, flow) => flow.open
        ? (
          <button
            type="button"
            data-testid="fake-directory-flow"
            onClick={() => { flow.onPicked(pickQueue.shift() ?? '') }}
          >
            pick
          </button>
        )
        : null}
      t={t}
    />,
  )
  try {
    await flush()
    const dialog = mounted.container.querySelector<HTMLElement>('.damping-workspace-folders-dialog')
    assert.ok(dialog)
    assert.equal(dialog.getAttribute('role'), 'dialog')
    assert.equal(dialog.getAttribute('aria-modal'), 'true')
    assert.match(dialog.textContent ?? '', /编辑工作区/u)
    assert.match(dialog.textContent ?? '', /工作区名称/u)
    assert.match(dialog.textContent ?? '', /权限变更会立即作用于该工作区的既有会话/u)

    const titleInput = dialog.querySelector<HTMLInputElement>('.damping-workspace-folders-name')
    assert.ok(titleInput)
    assert.equal(titleInput.value, '记忆库架构')
    assert.equal(document.activeElement, titleInput)
    const rows = () => [...dialog.querySelectorAll<HTMLElement>('.damping-workspace-folders-row')]
    assert.equal(rows().length, 2)
    assert.match(rows()[0]?.textContent ?? '', /work\/a/u)
    assert.match(rows()[1]?.textContent ?? '', /work\/b/u)
    const accessControl = (row: HTMLElement | undefined): HTMLElement | null =>
      row?.querySelector<HTMLElement>('.damping-workspace-folders-access') ?? null
    assert.equal(accessControl(rows()[0])?.getAttribute('data-locked'), 'true')
    assert.equal(accessControl(rows()[0])?.textContent, '读写')
    assert.equal(rows()[0]?.querySelector('select'), null)
    let select = rows()[1]?.querySelector<HTMLSelectElement>('select')
    assert.equal(select?.value, 'read-only')
    assert.equal(rows()[0]?.querySelector<HTMLInputElement>('input[type="radio"]')?.checked, true)
    assert.equal(rows()[1]?.querySelector<HTMLInputElement>('input[type="radio"]')?.checked, false)
    assert.equal(rows()[0]?.querySelector<HTMLButtonElement>('.damping-workspace-folders-remove')?.disabled, false)
    const addButton = dialog.querySelector<HTMLButtonElement>('.damping-workspace-folders-add')
    assert.ok(addButton)

    await setInputValue(titleInput, '新项目')
    await setSelectValue(select!, 'write-only')
    assert.equal(select!.value, 'write-only')
    await act(async () => {
      rows()[1]?.querySelector<HTMLInputElement>('input[type="radio"]')?.click()
    })
    assert.equal(rows()[1]?.querySelector<HTMLInputElement>('input[type="radio"]')?.checked, true)
    assert.equal(rows()[0]?.getAttribute('data-primary'), null)
    assert.equal(rows()[1]?.getAttribute('data-primary'), 'true')
    assert.equal(accessControl(rows()[1])?.getAttribute('data-locked'), 'true')
    assert.equal(accessControl(rows()[1])?.textContent, '读写')
    assert.equal(rows()[1]?.querySelector('select'), null)
    assert.equal(rows()[0]?.querySelector<HTMLSelectElement>('select')?.value, 'read-write')
    assert.match(dialog.querySelector('[role="status"]')?.textContent ?? '', /已将文件夹 b 设为主要文件夹，并设为读写/u)

    await act(async () => {
      rows()[0]?.querySelector<HTMLButtonElement>('.damping-workspace-folders-remove')?.click()
    })
    assert.equal(rows().length, 1)
    assert.match(rows()[0]?.textContent ?? '', /work\/b/u)
    assert.equal(accessControl(rows()[0])?.getAttribute('data-locked'), 'true')
    assert.equal(accessControl(rows()[0])?.textContent, '读写')
    assert.equal(rows()[0]?.querySelector<HTMLButtonElement>('.damping-workspace-folders-remove')?.disabled, false)
    assert.equal(document.activeElement, rows()[0]?.querySelector<HTMLButtonElement>('.damping-workspace-folders-remove'))
    assert.match(dialog.querySelector('[role="status"]')?.textContent ?? '', /已移除文件夹 a/u)
    assert.match(dialog.textContent ?? '', /权限仅在 DSH 文件工具和命令工具层面生效/u)

    await act(async () => { addButton.click() })
    await flush()
    const fakePicker = mounted.container.querySelector<HTMLButtonElement>('[data-testid="fake-directory-flow"]')
    assert.ok(fakePicker)
    const outside = document.createElement('button')
    outside.textContent = 'outside'
    document.body.append(outside)
    outside.focus()
    await act(async () => {
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    })
    assert.equal(document.activeElement, outside)
    assert.equal(dialog.hasAttribute('inert'), true)
    outside.remove()
    await act(async () => { fakePicker.click() })
    await flush()
    assert.equal(document.activeElement, addButton)
    assert.equal(rows().length, 2)
    assert.match(rows()[1]?.textContent ?? '', /work\/c/u)
    select = rows()[1]?.querySelector<HTMLSelectElement>('select')
    assert.equal(select?.value, 'read-write')
    assert.equal(rows()[1]?.querySelector<HTMLInputElement>('input[type="radio"]')?.checked, false)

    await act(async () => { addButton.click() })
    await flush()
    const duplicatePicker = mounted.container.querySelector<HTMLButtonElement>('[data-testid="fake-directory-flow"]')
    assert.ok(duplicatePicker)
    await act(async () => { duplicatePicker.click() })
    await flush()
    assert.equal(rows().length, 2)
    assert.match(dialog.querySelector('.damping-workspace-folders-error')?.textContent ?? '', /该文件夹已在列表中/u)

    const saveButton = [...dialog.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
      .find(button => button.textContent === '保存')
    assert.ok(saveButton)
    assert.equal(saveButton.disabled, false)
    await act(async () => { saveButton.click() })
    await waitFor(() => service.getSnapshot().editor === null)
    await flush()
    assert.deepEqual(renames, [['ws-1', '新项目']])
    assert.equal(puts.length, 1)
    assert.deepEqual(puts[0], {
      workspaceId: 'ws-1',
      folders: [
        { path: b, access: 'read-write' },
        { path: c, access: 'read-write' },
      ],
      primaryPath: b,
    })
    assert.equal(service.getSnapshot().views['ws-1']?.primaryPath, b)
    assert.equal(mounted.container.querySelector('.damping-workspace-folders-dialog'), null)
    assert.ok(fetchCalls.some(call => call.startsWith('PUT ')))
  } finally {
    await mounted.unmount()
    service.dispose()
  }
})

test('the dialog traps Escape, restores focus, and leaves validation errors inline without sending a request', async () => {
  const service = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      if (init?.method === 'PUT') return jsonResponse(500, { error: 'storage' })
      return jsonResponse(200, {
        workspaces: [makeWorkspaceFoldersView('ws-1', '/work/anchor', [
          { path: '/work/a', access: 'read-write' },
        ], '/work/a')],
      })
    },
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => {},
  })
  const trigger = document.createElement('button')
  trigger.textContent = 'trigger'
  document.body.append(trigger)
  trigger.focus()
  service.openEditor('ws-1')
  await service.load()
  const mounted = await mount(
    <WorkspaceFoldersDialog workspaceFolders={service} useDocumentPortal={() => TestPortal} t={t} />,
  )
  try {
    await flush()
    const dialog = mounted.container.querySelector<HTMLElement>('.damping-workspace-folders-dialog')
    assert.ok(dialog)
    const titleInput = dialog.querySelector<HTMLInputElement>('.damping-workspace-folders-name')
    assert.ok(titleInput)
    await setInputValue(titleInput, '   ')
    const saveButton = [...dialog.querySelectorAll<HTMLButtonElement>('button')]
      .find(button => button.textContent === '保存')
    assert.ok(saveButton)
    await act(async () => { saveButton.click() })
    assert.match(dialog.querySelector('.damping-workspace-folders-error')?.textContent ?? '', /工作区名称不能为空/u)
    assert.equal(service.getSnapshot().editor?.workspaceId, 'ws-1')

    await act(async () => {
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    assert.equal(service.getSnapshot().editor, null)
    await flush()
    assert.equal(mounted.container.querySelector('.damping-workspace-folders-dialog'), null)
    assert.equal(document.activeElement, trigger)
  } finally {
    await mounted.unmount()
    trigger.remove()
    service.dispose()
  }
})

test('the dialog shows a load failure and retries into the editable form', async () => {
  let fail = true
  const service = createWorkspaceFoldersService({
    fetch: async () => {
      if (fail) return jsonResponse(500, { error: 'storage' })
      return jsonResponse(200, {
        workspaces: [makeWorkspaceFoldersView('ws-1', '/work/anchor', [
          { path: '/work/a', access: 'read-write' },
        ], '/work/a')],
      })
    },
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => {},
  })
  service.openEditor('ws-1')
  await flush()
  const mounted = await mount(
    <WorkspaceFoldersDialog workspaceFolders={service} useDocumentPortal={() => TestPortal} t={t} />,
  )
  try {
    await waitFor(() => mounted.container.querySelector('.damping-workspace-folders-state[role="alert"]') !== null)
    const dialog = mounted.container.querySelector<HTMLElement>('.damping-workspace-folders-dialog')
    assert.ok(dialog)
    assert.match(dialog.textContent ?? '', /无法读取工作区文件夹/u)
    assert.equal(dialog.querySelector('.damping-workspace-folders-name'), null)
    const retry = [...dialog.querySelectorAll<HTMLButtonElement>('button')]
      .find(button => button.textContent === '重试')
    assert.ok(retry)
    assert.equal(document.activeElement, retry)
    fail = false
    await act(async () => { retry.click() })
    await waitFor(() => mounted.container.querySelector('.damping-workspace-folders-name') !== null)
    const titleInput = mounted.container.querySelector<HTMLInputElement>('.damping-workspace-folders-name')
    assert.equal(titleInput?.value, 'Project')
    assert.equal(document.activeElement, titleInput)
  } finally {
    await mounted.unmount()
    service.dispose()
  }
})

test('the add-folder action reports unavailability when no directory factory is mounted', async () => {
  const service = createWorkspaceFoldersService({
    fetch: async () => jsonResponse(200, {
      workspaces: [makeWorkspaceFoldersView('ws-1', '/work/anchor', [
        { path: '/work/a', access: 'read-write' },
      ], '/work/a')],
    }),
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => {},
  })
  service.openEditor('ws-1')
  await service.load()
  const mounted = await mount(
    <WorkspaceFoldersDialog workspaceFolders={service} useDocumentPortal={() => TestPortal} t={t} />,
  )
  try {
    await flush()
    const addButton = mounted.container.querySelector<HTMLButtonElement>('.damping-workspace-folders-add')
    assert.ok(addButton)
    await act(async () => { addButton.click() })
    await flush()
    assert.match(mounted.container.querySelector('.damping-workspace-folders-error')?.textContent ?? '', /当前环境暂不支持此操作/u)
    assert.equal(mounted.container.querySelectorAll('.damping-workspace-folders-row').length, 1)
  } finally {
    await mounted.unmount()
    service.dispose()
  }
})

test('the dialog receives initial focus while folders are still loading', async () => {
  const service = createWorkspaceFoldersService({
    fetch: async (_url, init) => await new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => { reject(new Error('aborted')) }, { once: true })
    }),
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => {},
  })
  service.openEditor('ws-1')
  const mounted = await mount(
    <WorkspaceFoldersDialog workspaceFolders={service} useDocumentPortal={() => TestPortal} t={t} />,
  )
  try {
    await flush()
    const dialog = mounted.container.querySelector<HTMLElement>('.damping-workspace-folders-dialog')
    assert.ok(dialog)
    assert.equal(document.activeElement, dialog)
    assert.match(dialog.textContent ?? '', /正在读取工作区文件夹/u)
  } finally {
    await mounted.unmount()
    service.dispose()
  }
})

test('removing the primary folder promotes the first remaining folder and forces it to read-write', async () => {
  const a = '/work/a'
  const b = '/work/b'
  const c = '/work/c'
  const initialView = makeWorkspaceFoldersView('ws-1', '/work/anchor', [
    { path: a, access: 'read-only' },
    { path: b, access: 'read-write' },
    { path: c, access: 'write-only' },
  ], b)
  const putBodies: unknown[] = []
  const service = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as WorkspaceFoldersSaveRequest
        putBodies.push(body)
        return jsonResponse(200, {
          workspaces: [makeWorkspaceFoldersView('ws-1', '/work/anchor', body.folders, body.primaryPath)],
        })
      }
      return jsonResponse(200, { workspaces: [initialView] })
    },
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => {},
  })
  service.openEditor('ws-1')
  await service.load()
  const mounted = await mount(
    <WorkspaceFoldersDialog workspaceFolders={service} useDocumentPortal={() => TestPortal} t={t} />,
  )
  try {
    await flush()
    const dialog = mounted.container.querySelector<HTMLElement>('.damping-workspace-folders-dialog')
    assert.ok(dialog)
    const rows = () => [...dialog.querySelectorAll<HTMLElement>('.damping-workspace-folders-row')]
    await act(async () => {
      rows()[1]?.querySelector<HTMLButtonElement>('.damping-workspace-folders-remove')?.click()
    })
    await flush()
    assert.equal(rows().length, 2)
    assert.match(rows()[0]?.textContent ?? '', /work\/a/u)
    assert.equal(rows()[0]?.getAttribute('data-primary'), 'true')
    assert.equal(rows()[0]?.querySelector<HTMLInputElement>('input[type="radio"]')?.checked, true)
    assert.equal(rows()[0]?.querySelector<HTMLElement>('.damping-workspace-folders-access--primary')?.textContent, '读写')
    assert.equal(rows()[0]?.querySelector('select'), null)
    assert.equal(rows()[1]?.querySelector<HTMLSelectElement>('select')?.value, 'write-only')
    assert.match(dialog.querySelector('[role="status"]')?.textContent ?? '', /已移除文件夹 b；主要文件夹已改为 a，并设为读写/u)
    const saveButton = [...dialog.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
      .find(button => button.textContent === '保存')
    assert.ok(saveButton)
    await act(async () => { saveButton.click() })
    await waitFor(() => service.getSnapshot().editor === null)
    assert.deepEqual(putBodies, [{
      workspaceId: 'ws-1',
      folders: [{ path: a, access: 'read-write' }, { path: c, access: 'write-only' }],
      primaryPath: a,
    }])
  } finally {
    await mounted.unmount()
    service.dispose()
  }
})

test('removing the last folder shows the ZCode-style empty state and saves a workspace with no primary folder', async () => {
  const initialView = makeWorkspaceFoldersView('ws-1', '/work/anchor', [
    { path: '/work/a', access: 'read-write' },
  ], '/work/a')
  const putBodies: unknown[] = []
  const queue = ['/work/first']
  const service = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as { folders: Array<{ path: string; access: 'read-write' }>; primaryPath: string }
        putBodies.push(body)
        return jsonResponse(200, {
          workspaces: [makeWorkspaceFoldersView('ws-1', '/work/anchor', body.folders, body.primaryPath)],
        })
      }
      return jsonResponse(200, { workspaces: [initialView] })
    },
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => {},
  })
  service.openEditor('ws-1')
  await service.load()
  const mounted = await mount(
    <WorkspaceFoldersDialog
      workspaceFolders={service}
      useDocumentPortal={() => TestPortal}
      renderFactorySlot={(_name, flow) => flow.open
        ? (
          <button
            type="button"
            data-testid="fake-directory-flow"
            onClick={() => { flow.onPicked(queue.shift() ?? '') }}
          >
            pick
          </button>
        )
        : null}
      t={t}
    />,
  )
  try {
    await flush()
    const dialog = mounted.container.querySelector<HTMLElement>('.damping-workspace-folders-dialog')
    assert.ok(dialog)
    const rows = () => [...dialog.querySelectorAll<HTMLElement>('.damping-workspace-folders-row')]
    assert.equal(rows().length, 1)
    await act(async () => {
      rows()[0]?.querySelector<HTMLButtonElement>('.damping-workspace-folders-remove')?.click()
    })
    await flush()
    assert.equal(rows().length, 0)
    const addButton = dialog.querySelector<HTMLButtonElement>('.damping-workspace-folders-add')
    assert.ok(addButton)
    assert.equal(addButton.classList.contains('damping-workspace-folders-add--empty'), true)
    assert.match(addButton.textContent ?? '', /选择文件夹/u)
    assert.match(addButton.textContent ?? '', /工作区可读取和编辑这些文件夹/u)
    assert.equal(document.activeElement, addButton)
    assert.match(dialog.querySelector('[role="status"]')?.textContent ?? '', /已移除最后一个文件夹 a/u)
    assert.match(dialog.textContent ?? '', /当前没有源文件夹/u)

    await act(async () => { addButton.click() })
    await flush()
    const fakePicker = mounted.container.querySelector<HTMLButtonElement>('[data-testid="fake-directory-flow"]')
    assert.ok(fakePicker)
    await act(async () => { fakePicker.click() })
    await flush()
    assert.equal(rows().length, 1)
    assert.match(rows()[0]?.textContent ?? '', /work\/first/u)
    assert.equal(rows()[0]?.querySelector<HTMLInputElement>('input[type="radio"]')?.checked, true)
    assert.equal(rows()[0]?.querySelector<HTMLElement>('.damping-workspace-folders-access--primary')?.textContent, '读写')
    assert.equal(rows()[0]?.querySelector('select'), null)

    await act(async () => {
      rows()[0]?.querySelector<HTMLButtonElement>('.damping-workspace-folders-remove')?.click()
    })
    await flush()
    assert.equal(rows().length, 0)
    const saveButton = [...dialog.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
      .find(button => button.textContent === '保存')
    assert.ok(saveButton)
    await act(async () => { saveButton.click() })
    await waitFor(() => service.getSnapshot().editor === null)
    assert.deepEqual(putBodies, [{ workspaceId: 'ws-1', folders: [], primaryPath: '' }])
    assert.deepEqual(service.getSnapshot().views['ws-1']?.folders, [])
    assert.equal(service.getSnapshot().views['ws-1']?.primaryPath, '')
  } finally {
    await mounted.unmount()
    service.dispose()
  }
})

test('the footer remove-workspace action deletes through DSH and surfaces failures inline', async () => {
  const initialView = makeWorkspaceFoldersView('ws-1', '/work/anchor', [
    { path: '/work/a', access: 'read-write' },
  ], '/work/a')
  const deleted: string[] = []
  const trigger = document.createElement('button')
  trigger.textContent = 'workspace trigger'
  const survivor = document.createElement('button')
  survivor.textContent = 'surviving focus target'
  document.body.append(trigger, survivor)
  trigger.focus()
  const service = createWorkspaceFoldersService({
    fetch: async () => jsonResponse(200, { workspaces: [initialView] }),
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async (workspaceId) => { deleted.push(workspaceId); trigger.remove() },
  })
  service.openEditor('ws-1')
  await service.load()
  const mounted = await mount(
    <WorkspaceFoldersDialog workspaceFolders={service} useDocumentPortal={() => TestPortal} t={t} />,
  )
  try {
    await flush()
    const removeWorkspace = [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
      .find(button => button.textContent === '移除工作区')
    assert.ok(removeWorkspace)
    assert.match(removeWorkspace.getAttribute('title') ?? '', /不删除文件与会话/u)
    await act(async () => { removeWorkspace.click() })
    assert.deepEqual(deleted, [])
    const footerButton = (container: ParentNode, label: string): HTMLButtonElement | undefined =>
      [...container.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
        .find(button => button.textContent === label)
    const confirmCancel = footerButton(mounted.container, '取消')
    const confirmRemove = footerButton(mounted.container, '确认移除工作区')
    assert.ok(confirmCancel)
    assert.ok(confirmRemove)
    assert.equal(document.activeElement, confirmCancel)
    assert.match(confirmRemove.getAttribute('title') ?? '', /不删除文件与会话/u)
    assert.match(mounted.container.querySelector('.damping-workspace-folders-sr-only')?.textContent ?? '', /选择“确认移除工作区”/u)
    await act(async () => { confirmRemove.click() })
    await waitFor(() => service.getSnapshot().editor === null)
    assert.deepEqual(deleted, ['ws-1'])
    assert.equal(mounted.container.querySelector('.damping-workspace-folders-dialog'), null)
    assert.equal(document.activeElement, survivor)
  } finally {
    await mounted.unmount()
    service.dispose()
    trigger.remove()
    survivor.remove()
  }

  const failing = createWorkspaceFoldersService({
    fetch: async () => jsonResponse(200, { workspaces: [initialView] }),
  })
  failing.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => { throw new Error('no') },
  })
  failing.openEditor('ws-1')
  await failing.load()
  const mountedFail = await mount(
    <WorkspaceFoldersDialog workspaceFolders={failing} useDocumentPortal={() => TestPortal} t={t} />,
  )
  try {
    await flush()
    const removeWorkspace = [...mountedFail.container.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
      .find(button => button.textContent === '移除工作区')
    assert.ok(removeWorkspace)
    const titleInput = mountedFail.container.querySelector<HTMLInputElement>('.damping-workspace-folders-name')
    assert.ok(titleInput)
    await setInputValue(titleInput, '')
    const saveButton = [...mountedFail.container.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
      .find(button => button.textContent === '保存')
    assert.ok(saveButton)
    await act(async () => { saveButton.click() })
    assert.match(mountedFail.container.querySelector('.damping-workspace-folders-error')?.textContent ?? '', /工作区名称不能为空/u)
    await act(async () => { removeWorkspace.click() })
    assert.equal(mountedFail.container.querySelector('.damping-workspace-folders-error'), null)
    const confirmRemove = [...mountedFail.container.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
      .find(button => button.textContent === '确认移除工作区')
    assert.ok(confirmRemove)
    await act(async () => { confirmRemove.click() })
    await waitFor(() => mountedFail.container.querySelector('.damping-workspace-folders-error') !== null)
    assert.match(mountedFail.container.querySelector('.damping-workspace-folders-error')?.textContent ?? '', /无法移除工作区/u)
    assert.doesNotMatch(mountedFail.container.querySelector('.damping-workspace-folders-error')?.textContent ?? '', /工作区名称不能为空/u)
    assert.equal(failing.getSnapshot().editor?.workspaceId, 'ws-1')
    const restoredRemove = [...mountedFail.container.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
      .find(button => button.textContent === '移除工作区')
    assert.ok(restoredRemove)
    assert.equal(restoredRemove.disabled, false)
    assert.equal(document.activeElement, restoredRemove)
  } finally {
    await mountedFail.unmount()
    failing.dispose()
  }
})

test('the footer remove-workspace action stays disabled until the editor is ready', async () => {
  const initialView = makeWorkspaceFoldersView('ws-1', '/work/anchor', [
    { path: '/work/a', access: 'read-write' },
  ], '/work/a')
  let resolveLoad: (response: Response) => void = () => {}
  let loadStarted: (() => void) | undefined
  const started = new Promise<void>((resolve) => { loadStarted = resolve })
  let deleteCalls = 0
  const service = createWorkspaceFoldersService({
    fetch: () => new Promise<Response>((resolve) => {
      resolveLoad = resolve
      loadStarted?.()
    }),
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => { deleteCalls += 1; throw new Error('no') },
  })
  service.openEditor('ws-1')
  await started
  const mounted = await mount(
    <WorkspaceFoldersDialog workspaceFolders={service} useDocumentPortal={() => TestPortal} t={t} />,
  )
  try {
    await flush()
    assert.equal(service.getSnapshot().phase, 'loading')
    const footerButton = (label: string): HTMLButtonElement | undefined =>
      [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
        .find(button => button.textContent === label)
    const loadingRemove = footerButton('移除工作区')
    assert.ok(loadingRemove)
    assert.equal(loadingRemove.disabled, true)
    await act(async () => { loadingRemove.click() })
    assert.equal(deleteCalls, 0)
    assert.equal(service.getSnapshot().deleting, false)
    resolveLoad(jsonResponse(200, { workspaces: [initialView] }))
    await waitFor(() => footerButton('移除工作区')?.disabled === false)
    const removeWorkspace = footerButton('移除工作区')
    assert.ok(removeWorkspace)
    await act(async () => { removeWorkspace.click() })
    assert.equal(deleteCalls, 0)
    const confirmRemove = footerButton('确认移除工作区')
    assert.ok(confirmRemove)
    await act(async () => { confirmRemove.click() })
    await waitFor(() => mounted.container.querySelector('.damping-workspace-folders-error') !== null)
    assert.match(mounted.container.querySelector('.damping-workspace-folders-error')?.textContent ?? '', /无法移除工作区/u)
    assert.equal(deleteCalls, 1)
    assert.equal(service.getSnapshot().editor?.workspaceId, 'ws-1')
  } finally {
    await mounted.unmount()
    service.dispose()
  }
})

test('opening the editor shows cached folders while refreshing and adopts untouched fresh data', async () => {
  const anchor = '/work/anchor'
  const cached = makeWorkspaceFoldersView('ws-1', anchor, [
    { path: '/work/a', access: 'read-write' },
    { path: '/work/b', access: 'read-only' },
  ], '/work/a')
  const refreshed = makeWorkspaceFoldersView('ws-1', anchor, [
    { path: '/work/a', access: 'read-write' },
    { path: '/work/c', access: 'write-only' },
  ], '/work/a')
  let resolveSecond: (response: Response) => void = () => {}
  let calls = 0
  const service = createWorkspaceFoldersService({
    fetch: async () => {
      calls += 1
      if (calls === 1) return jsonResponse(200, { workspaces: [cached] })
      return await new Promise<Response>((resolve) => { resolveSecond = resolve })
    },
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', anchor)],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => {},
  })
  service.openEditor('ws-1')
  await service.load()
  assert.equal(service.getSnapshot().phase, 'ready')
  service.closeEditor()
  service.openEditor('ws-1')
  assert.equal(service.getSnapshot().phase, 'loading')
  const mounted = await mount(
    <WorkspaceFoldersDialog workspaceFolders={service} useDocumentPortal={() => TestPortal} t={t} />,
  )
  try {
    await flush()
    const title = (): HTMLInputElement | null =>
      mounted.container.querySelector<HTMLInputElement>('.damping-workspace-folders-name')
    const titleInput = title()
    assert.ok(titleInput)
    assert.equal(titleInput.value, 'Project')
    assert.match(mounted.container.textContent ?? '', /work\/b/u)
    assert.match(mounted.container.textContent ?? '', /正在读取工作区文件夹/u)
    const accessSelect = mounted.container.querySelector<HTMLSelectElement>('select.damping-workspace-folders-access')
    assert.ok(accessSelect)
    assert.equal(accessSelect.disabled, true)
    const saveButton = (): HTMLButtonElement | undefined =>
      [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
        .find(button => button.textContent === '保存')
    assert.equal(saveButton()?.disabled, true)
    await setInputValue(titleInput, 'Renamed Project')
    await act(async () => { resolveSecond(jsonResponse(200, { workspaces: [refreshed] })) })
    await waitFor(() => (mounted.container.textContent ?? '').includes('work/c'))
    assert.doesNotMatch(mounted.container.textContent ?? '', /work\/b/u)
    const renamedTitle = title()
    assert.ok(renamedTitle)
    assert.equal(renamedTitle.value, 'Renamed Project')
    const refreshedSelect = mounted.container.querySelector<HTMLSelectElement>('select.damping-workspace-folders-access')
    assert.ok(refreshedSelect)
    assert.equal(refreshedSelect.disabled, false)
    assert.equal(saveButton()?.disabled, false)
  } finally {
    await mounted.unmount()
    service.dispose()
  }
})

test('the removal confirmation can be cancelled with Escape or an edit without closing the editor', async () => {
  const initialView = makeWorkspaceFoldersView('ws-1', '/work/anchor', [
    { path: '/work/a', access: 'read-write' },
  ], '/work/a')
  let deleteCalls = 0
  const service = createWorkspaceFoldersService({
    fetch: async () => jsonResponse(200, { workspaces: [initialView] }),
  })
  service.configure({
    listWorkspaces: () => [workspace('ws-1', 'Project', '/work/anchor')],
    renameWorkspace: async () => {},
    deleteWorkspace: async () => { deleteCalls += 1 },
  })
  service.openEditor('ws-1')
  await service.load()
  const mounted = await mount(
    <WorkspaceFoldersDialog workspaceFolders={service} useDocumentPortal={() => TestPortal} t={t} />,
  )
  const footerButton = (label: string): HTMLButtonElement | undefined =>
    [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-footer button')]
      .find(button => button.textContent === label)
  try {
    await flush()
    const removeWorkspace = footerButton('移除工作区')
    assert.ok(removeWorkspace)
    await act(async () => { removeWorkspace.click() })
    assert.ok(footerButton('确认移除工作区'))
    await act(async () => {
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    assert.ok(footerButton('移除工作区'))
    assert.equal(footerButton('确认移除工作区'), undefined)
    assert.equal(service.getSnapshot().editor?.workspaceId, 'ws-1')
    assert.equal(document.activeElement, footerButton('移除工作区'))
    assert.equal(mounted.container.querySelector('.damping-workspace-folders-sr-only')?.textContent, '')

    const armed = footerButton('移除工作区')
    assert.ok(armed)
    await act(async () => { armed.click() })
    const titleInput = mounted.container.querySelector<HTMLInputElement>('.damping-workspace-folders-name')
    assert.ok(titleInput)
    await setInputValue(titleInput, 'Changed')
    assert.ok(footerButton('移除工作区'))
    assert.equal(footerButton('确认移除工作区'), undefined)
    assert.equal(mounted.container.querySelector('.damping-workspace-folders-sr-only')?.textContent, '')

    const again = footerButton('移除工作区')
    assert.ok(again)
    await act(async () => { again.click() })
    const cancelConfirm = footerButton('取消')
    assert.ok(cancelConfirm)
    await act(async () => { cancelConfirm.click() })
    assert.ok(footerButton('移除工作区'))
    assert.equal(footerButton('确认移除工作区'), undefined)
    assert.equal(service.getSnapshot().editor?.workspaceId, 'ws-1')
    assert.equal(titleInput.value, 'Changed')
    assert.equal(mounted.container.querySelector('.damping-workspace-folders-sr-only')?.textContent, '')
    assert.equal(deleteCalls, 0)
  } finally {
    await mounted.unmount()
    service.dispose()
  }
})
