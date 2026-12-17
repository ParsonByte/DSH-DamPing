import {
  useCallback, useEffect, useId, useRef, useState, useSyncExternalStore,
  type ComponentType, type KeyboardEvent, type ReactNode,
} from 'react'
import {
  WORKSPACE_FOLDER_ACCESS,
  WORKSPACE_FOLDER_LIMIT,
  folderNameOf,
  isWorkspaceFolderPolicyActive,
  workspaceFolderPathKey,
  type WorkspaceFolderAccess,
  type WorkspaceFoldersView,
} from '../core/workspace-folders'
import type {
  WorkspaceFoldersClientErrorCode,
  WorkspaceFoldersEditor,
  WorkspaceFoldersService,
} from '../core/workspace-folders-control'
import type { Translate } from '../core/types'
import {
  ChevronDownIcon, CloseIcon, FolderIcon, FolderPlusIcon, LockIcon, PrimaryStarIcon,
} from './icons'

export interface WorkspaceFoldersDialogProps {
  workspaceFolders: WorkspaceFoldersService
  useDocumentPortal: () => ComponentType<{ children?: ReactNode }>
  renderFactorySlot?: (
    name: 'directory.browser',
    props: {
      readonly open: boolean
      readonly busy: boolean
      readonly onPicked: (path: string) => void
      readonly onCancel: () => void
      readonly onError: (message: string) => void
    },
    options?: { readonly fallback?: ReactNode },
  ) => ReactNode
  t: Translate
}

interface DraftFolder {
  readonly key: string
  readonly path: string
  readonly name: string
  readonly access: WorkspaceFolderAccess
}

const FOCUSABLE = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function errorMessage(t: Translate, code: WorkspaceFoldersClientErrorCode): string {
  return t(`workspaceFolders.error.${code}`, { count: WORKSPACE_FOLDER_LIMIT })
}

function restoreFocusAfterClose(previous: HTMLElement | null): void {
  if (previous !== null && previous !== document.body && previous.isConnected
    && !previous.hasAttribute('disabled')) {
    previous.focus({ preventScroll: true })
    if (document.activeElement === previous) return
  }
  const candidates = document.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]')
  for (const candidate of candidates) {
    if (candidate.hasAttribute('disabled') || candidate.tabIndex < 0
      || candidate.closest('.damping-workspace-folders-root, [hidden], [inert]') !== null
      || candidate.getAttribute('aria-hidden') === 'true') continue
    candidate.focus({ preventScroll: true })
    if (document.activeElement === candidate) return
  }
}

function emptyDraftFolders(view: WorkspaceFoldersView | undefined): DraftFolder[] {
  if (view === undefined) return []
  return view.folders.map((folder, index) => ({
    key: `saved-${index}-${folder.path}`,
    path: folder.path,
    name: folder.name,
    access: folder.access,
  }))
}

function DirectoryFlowUnavailable({ onUnavailable }: { onUnavailable: () => void }): ReactNode {
  useEffect(() => { onUnavailable() }, [onUnavailable])
  return null
}

export function WorkspaceFoldersDialog({
  workspaceFolders: service,
  useDocumentPortal,
  renderFactorySlot,
  t,
}: WorkspaceFoldersDialogProps): ReactNode {
  const snapshot = useSyncExternalStore(service.subscribe, service.getSnapshot)
  const Portal = useDocumentPortal()
  const titleId = useId()
  const descriptionId = useId()
  const titleInputId = useId()
  const radioName = useId()
  const foldersLabelId = useId()
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const titleInputRef = useRef<HTMLInputElement | null>(null)
  const addButtonRef = useRef<HTMLButtonElement | null>(null)
  const retryButtonRef = useRef<HTMLButtonElement | null>(null)
  const removeWorkspaceRef = useRef<HTMLButtonElement | null>(null)
  const confirmCancelRef = useRef<HTMLButtonElement | null>(null)
  const wasConfirmingDeleteRef = useRef(false)
  const pendingRemoveFocusRef = useRef<string | null>(null)
  const pickerWasOpenRef = useRef(false)
  const focusedEditorRef = useRef<WorkspaceFoldersEditor | null>(null)
  const folderKeyRef = useRef(0)
  const composingRef = useRef(false)
  const [title, setTitle] = useState('')
  const [folders, setFolders] = useState<DraftFolder[]>([])
  const [primaryPath, setPrimaryPath] = useState('')
  const [hydrated, setHydrated] = useState(false)
  const [validationCode, setValidationCode] = useState<WorkspaceFoldersClientErrorCode | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  const editor = snapshot.editor
  const open = editor !== null
  const busy = snapshot.saving || snapshot.deleting || pickerOpen
  const errorCode = validationCode ?? snapshot.saveError ?? snapshot.deleteError
  const activeView = editor === null ? undefined : snapshot.views[editor.workspaceId]
  const formVisible = editor !== null && hydrated && activeView !== undefined && snapshot.phase !== 'error'
  const formReady = formVisible && snapshot.phase === 'ready'
  const folderControlsDisabled = busy || snapshot.phase !== 'ready'
  const missing = editor !== null && hydrated && snapshot.phase === 'ready' && activeView === undefined
  const policyActive = editor !== null && isWorkspaceFolderPolicyActive(folders, primaryPath, editor.anchorPath)
  const hintKey = folders.length === 0
    ? 'workspaceFolders.hintEmpty'
    : policyActive ? 'workspaceFolders.hintManaged' : 'workspaceFolders.hintDefault'
  const clearDeleteConfirmation = (): void => {
    setConfirmingDelete(false)
    setStatusMessage(current => current === t('workspaceFolders.confirmRemoveWorkspaceAnnouncement') ? '' : current)
  }

  useEffect(() => {
    if (editor === null) {
      setTitle('')
      setFolders([])
      setPrimaryPath('')
      setHydrated(false)
      setValidationCode(null)
      setPickerOpen(false)
      setConfirmingDelete(false)
      setStatusMessage('')
      pendingRemoveFocusRef.current = null
      focusedEditorRef.current = null
      return
    }
    setTitle(editor.title)
    setFolders([])
    setPrimaryPath('')
    setHydrated(false)
    setValidationCode(null)
    setPickerOpen(false)
    setConfirmingDelete(false)
    setStatusMessage('')
    pendingRemoveFocusRef.current = null
  }, [editor])

  useEffect(() => {
    if (snapshot.phase !== 'ready' || snapshot.deleteError !== null) clearDeleteConfirmation()
  }, [snapshot.phase, snapshot.deleteError])

  useEffect(() => {
    if (editor === null || snapshot.phase === 'error') return
    const view = snapshot.views[editor.workspaceId]
    if (view === undefined) {
      if (snapshot.phase === 'ready' && !hydrated) setHydrated(true)
      return
    }
    if (hydrated && snapshot.phase !== 'ready') return
    if (!hydrated) setTitle(editor.title)
    setFolders(emptyDraftFolders(view))
    setPrimaryPath(view.primaryPath)
    setHydrated(true)
  }, [editor, hydrated, snapshot.phase, snapshot.views])

  useEffect(() => {
    if (confirmingDelete) {
      wasConfirmingDeleteRef.current = true
      confirmCancelRef.current?.focus({ preventScroll: true })
      return
    }
    if (!wasConfirmingDeleteRef.current) return
    wasConfirmingDeleteRef.current = false
    if (document.activeElement === null || document.activeElement === document.body) {
      removeWorkspaceRef.current?.focus({ preventScroll: true })
    }
  }, [confirmingDelete])

  useEffect(() => {
    if (snapshot.deleting || snapshot.deleteError === null) return
    const dialog = dialogRef.current
    if (dialog === null) return
    const active = document.activeElement
    if (active !== null && active !== document.body && dialog.contains(active)) return
    removeWorkspaceRef.current?.focus({ preventScroll: true })
  }, [snapshot.deleting, snapshot.deleteError])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialogRef.current?.focus({ preventScroll: true })
    return () => {
      restoreFocusAfterClose(previous)
    }
  }, [open])

  useEffect(() => {
    if (editor === null) return
    if (snapshot.phase === 'loading') {
      dialogRef.current?.focus({ preventScroll: true })
    } else if (snapshot.phase === 'error') {
      retryButtonRef.current?.focus({ preventScroll: true })
    }
  }, [editor, snapshot.phase])

  useEffect(() => {
    if (editor === null || !hydrated || activeView === undefined) return
    if (focusedEditorRef.current === editor) return
    focusedEditorRef.current = editor
    titleInputRef.current?.focus({ preventScroll: true })
  }, [activeView, editor, hydrated])

  useEffect(() => {
    if (!open || editor === null) return
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (pickerOpen) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        if (confirmingDelete) {
          clearDeleteConfirmation()
          return
        }
        if (!busy) service.closeEditor()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (dialog === null) return
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)]
        .filter(item => item.closest('[inert], [hidden]') === null && !item.hasAttribute('disabled'))
      const first = items[0] ?? dialog
      const last = items.at(-1) ?? dialog
      const active = document.activeElement
      const atEdge = event.shiftKey ? active === first : active === last
      if (active === dialog || !dialog.contains(active) || atEdge) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown) }
  }, [busy, confirmingDelete, editor, open, pickerOpen, service])

  useEffect(() => {
    const pendingPath = pendingRemoveFocusRef.current
    if (pendingPath === null || dialogRef.current === null) return
    pendingRemoveFocusRef.current = null
    const removeButtons = [...dialogRef.current.querySelectorAll<HTMLButtonElement>('.damping-workspace-folders-remove')]
    const neighbor = removeButtons.find(button => button.dataset.folderPath === pendingPath && !button.disabled)
    if (neighbor !== undefined) neighbor.focus({ preventScroll: true })
    else addButtonRef.current?.focus({ preventScroll: true })
  }, [folders])

  useEffect(() => {
    const wasOpen = pickerWasOpenRef.current
    pickerWasOpenRef.current = pickerOpen
    if (!wasOpen || pickerOpen || editor === null) return
    const active = document.activeElement
    if (active instanceof HTMLElement && dialogRef.current?.contains(active) === true) return
    addButtonRef.current?.focus({ preventScroll: true })
  }, [editor, pickerOpen])

  const nextFolderKey = (): string => {
    folderKeyRef.current += 1
    return `draft-${folderKeyRef.current}`
  }

  const changeAccess = (key: string, access: WorkspaceFolderAccess): void => {
    clearDeleteConfirmation()
    setFolders(current => current.map(folder => {
      if (folder.key !== key) return folder
      return { ...folder, access: folder.path === primaryPath ? 'read-write' : access }
    }))
    setValidationCode(null)
  }

  const choosePrimary = (path: string): void => {
    const chosen = folders.find(folder => folder.path === path)
    if (chosen === undefined) return
    clearDeleteConfirmation()
    setPrimaryPath(path)
    setFolders(current => current.map(folder => (
      folder.path === path ? { ...folder, access: 'read-write' } : folder
    )))
    setStatusMessage(t('workspaceFolders.primaryAnnouncement', { name: chosen.name }))
    setValidationCode(null)
  }

  const removeFolder = (key: string): void => {
    const removedIndex = folders.findIndex(folder => folder.key === key)
    const removed = folders.find(folder => folder.key === key)
    const remaining = folders.filter(folder => folder.key !== key)
    if (removed === undefined) return
    clearDeleteConfirmation()
    const wasPrimary = primaryPath === removed.path
    const newPrimary = wasPrimary ? remaining[0] : undefined
    pendingRemoveFocusRef.current = remaining[Math.min(Math.max(removedIndex, 0), remaining.length - 1)]?.path ?? ''
    setFolders(newPrimary === undefined
      ? remaining
      : remaining.map(folder => folder.path === newPrimary.path ? { ...folder, access: 'read-write' } : folder))
    if (wasPrimary) {
      setPrimaryPath(newPrimary?.path ?? '')
    }
    setStatusMessage(remaining.length === 0
      ? t('workspaceFolders.removedLastAnnouncement', { name: removed.name })
      : newPrimary !== undefined
        ? t('workspaceFolders.removedPrimaryAnnouncement', { name: removed.name, primary: newPrimary.name })
        : t('workspaceFolders.removedAnnouncement', { name: removed.name }))
    setValidationCode(null)
  }

  const pickFromFlow = useCallback((picked: string): void => {
    setPickerOpen(false)
    const pickedKey = workspaceFolderPathKey(picked)
    if (folders.some(folder => workspaceFolderPathKey(folder.path) === pickedKey)) {
      setValidationCode('duplicate-folder')
      return
    }
    if (folders.length >= WORKSPACE_FOLDER_LIMIT) {
      setValidationCode('too-many-folders')
      return
    }
    const name = folderNameOf(picked)
    clearDeleteConfirmation()
    setFolders(current => [...current, {
      key: nextFolderKey(),
      path: picked,
      name,
      access: 'read-write',
    }])
    setPrimaryPath(current => current === '' ? picked : current)
  }, [folders])

  const markPickerUnavailable = useCallback((): void => {
    setPickerOpen(false)
    setValidationCode('unavailable')
  }, [])

  const addFolder = (): void => {
    if (busy || snapshot.phase !== 'ready') return
    clearDeleteConfirmation()
    setValidationCode(null)
    if (folders.length >= WORKSPACE_FOLDER_LIMIT) {
      setValidationCode('too-many-folders')
      return
    }
    if (renderFactorySlot === undefined) {
      setValidationCode('unavailable')
      return
    }
    setPickerOpen(true)
  }

  const save = async (): Promise<void> => {
    if (editor === null || busy || !formReady) return
    clearDeleteConfirmation()
    setValidationCode(null)
    const trimmedTitle = title.trim()
    if (trimmedTitle === '') {
      setValidationCode('invalid-title')
      titleInputRef.current?.focus({ preventScroll: true })
      return
    }
    await service.saveEditor({
      title: trimmedTitle,
      folders: folders.map(folder => ({ path: folder.path, access: folder.access })),
      primaryPath,
    })
  }

  const close = (): void => {
    if (!busy) service.closeEditor()
  }

  const dismiss = (): void => {
    if (confirmingDelete) {
      clearDeleteConfirmation()
      return
    }
    close()
  }

  if (editor === null) return null

  return (
    <Portal>
      <div className="damping-modal-root damping-workspace-folders-root" role="presentation" data-state="open">
        <div className="damping-modal-mask" aria-hidden="true" onClick={dismiss} />
        <div
          ref={dialogRef}
          className="damping-modal-dialog damping-workspace-folders-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          aria-busy={busy || snapshot.phase === 'loading' || undefined}
          inert={pickerOpen || undefined}
          tabIndex={-1}
        >
          <div className="damping-modal-content">
            <div className="damping-modal-header">
              <h2 id={titleId} className="damping-modal-title">{t('workspaceFolders.title')}</h2>
              <button
                type="button"
                className="damping-modal-close"
                aria-label={t('workspaceFolders.close')}
                title={t('workspaceFolders.close')}
                disabled={busy}
                onClick={dismiss}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="damping-modal-body damping-workspace-folders-body">
              <span className="damping-workspace-folders-sr-only" role="status" aria-live="polite">{statusMessage}</span>
              {snapshot.phase === 'error' && (
                <div className="damping-workspace-folders-state" role="alert">
                  <span>{t('workspaceFolders.loadError')}</span>
                  <button
                    ref={retryButtonRef}
                    type="button"
                    className="damping-modal-button damping-modal-button--outline"
                    onClick={() => { void service.load(true) }}
                  >
                    {t('workspaceFolders.retry')}
                  </button>
                </div>
              )}
              {snapshot.phase === 'loading' && (
                <div className="damping-workspace-folders-state" role="status">
                  <span className="damping-workspace-folders-spinner" aria-hidden="true" />
                  <span>{t('workspaceFolders.loading')}</span>
                </div>
              )}
              {missing && (
                <div className="damping-workspace-folders-state" role="alert">
                  <span>{t('workspaceFolders.folderMissing')}</span>
                </div>
              )}
              {formVisible && (
                <>
                  <label className="damping-workspace-folders-label" htmlFor={titleInputId}>
                    {t('workspaceFolders.workspaceName')}
                  </label>
                  <input
                    id={titleInputId}
                    ref={titleInputRef}
                    className="damping-workspace-folders-name"
                    type="text"
                    value={title}
                    maxLength={200}
                    disabled={busy}
                    aria-invalid={validationCode === 'invalid-title' || validationCode === 'duplicate-title' || snapshot.saveError === 'invalid-title' || snapshot.saveError === 'duplicate-title' || undefined}
                    onChange={(event) => {
                      clearDeleteConfirmation()
                      setTitle(event.target.value)
                      setValidationCode(null)
                    }}
                    onCompositionStart={() => { composingRef.current = true }}
                    onCompositionEnd={() => { composingRef.current = false }}
                    onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                      if (event.key === 'Enter' && !composingRef.current) {
                        event.preventDefault()
                        void save()
                      }
                    }}
                  />
                  <div id={foldersLabelId} className="damping-workspace-folders-label">{t('workspaceFolders.sourceFolders')}</div>
                  {folders.length > 0 && (
                    <ul className="damping-workspace-folders-list" aria-labelledby={foldersLabelId}>
                      {folders.map(folder => {
                      const primary = folder.path === primaryPath
                      return (
                        <li
                          key={folder.key}
                          className={`damping-workspace-folders-row${primary ? ' damping-workspace-folders-row--primary' : ''}`}
                          data-primary={primary ? 'true' : undefined}
                        >
                          <span className="damping-workspace-folders-folder-icon" aria-hidden="true">
                            <FolderIcon />
                          </span>
                          <div className="damping-workspace-folders-copy">
                            <span className="damping-workspace-folders-folder-name">{folder.name}</span>
                            <span className="damping-workspace-folders-path" title={folder.path}>{folder.path}</span>
                          </div>
                          <div className="damping-workspace-folders-controls">
                            <label
                              className="damping-workspace-folders-primary"
                              title={t('workspaceFolders.setPrimaryAria', { name: folder.name })}
                            >
                              <input
                                type="radio"
                                name={radioName}
                                checked={primary}
                                disabled={folderControlsDisabled}
                                aria-label={t('workspaceFolders.setPrimaryAria', { name: folder.name })}
                                onChange={() => { choosePrimary(folder.path) }}
                              />
                              <PrimaryStarIcon className="damping-workspace-folders-star" />
                              <span>{t(primary ? 'workspaceFolders.primary' : 'workspaceFolders.setPrimary')}</span>
                            </label>
                            {primary
                              ? (
                                <span
                                  className="damping-workspace-folders-access damping-workspace-folders-access--primary"
                                  data-locked="true"
                                  aria-label={t('workspaceFolders.primaryAccessAria', { name: folder.name })}
                                  title={t('workspaceFolders.primaryAccessHint')}
                                >
                                  <LockIcon className="damping-workspace-folders-access-lock" />
                                  {t('workspaceFolders.access.read-write')}
                                </span>
                              )
                              : (
                                <span className="damping-workspace-folders-access-wrap">
                                  <select
                                    className="damping-workspace-folders-access"
                                    value={folder.access}
                                    disabled={folderControlsDisabled}
                                    aria-label={t('workspaceFolders.permissionAria', { name: folder.name })}
                                    onChange={(event) => {
                                      const access = event.target.value
                                      if (WORKSPACE_FOLDER_ACCESS.includes(access as WorkspaceFolderAccess)) {
                                        changeAccess(folder.key, access as WorkspaceFolderAccess)
                                      }
                                    }}
                                  >
                                    {WORKSPACE_FOLDER_ACCESS.map(access => (
                                      <option key={access} value={access}>
                                        {t(`workspaceFolders.access.${access}`)}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDownIcon className="damping-workspace-folders-access-chevron" />
                                </span>
                              )}
                            <button
                              type="button"
                              className="damping-workspace-folders-remove"
                              data-folder-path={folder.path}
                              aria-label={t('workspaceFolders.removeAria', { name: folder.name })}
                              title={t('workspaceFolders.removeAria', { name: folder.name })}
                              disabled={folderControlsDisabled}
                              onClick={() => { removeFolder(folder.key) }}
                            >
                              <CloseIcon />
                            </button>
                          </div>
                        </li>
                      )
                      })}
                    </ul>
                  )}
                  <button
                    ref={addButtonRef}
                    type="button"
                    className={`damping-workspace-folders-add${folders.length === 0 ? ' damping-workspace-folders-add--empty' : ''}`}
                    disabled={folderControlsDisabled}
                    aria-busy={pickerOpen || undefined}
                    onClick={addFolder}
                  >
                    {folders.length === 0
                      ? (
                        <>
                          <span className="damping-workspace-folders-add-icon" aria-hidden="true">
                            {pickerOpen
                              ? <span className="damping-workspace-folders-spinner" aria-hidden="true" />
                              : <FolderPlusIcon />}
                          </span>
                          <span className="damping-workspace-folders-add-copy">
                            <span className="damping-workspace-folders-add-title">
                              {t(pickerOpen ? 'workspaceFolders.adding' : 'workspaceFolders.chooseFolder')}
                            </span>
                            <span className="damping-workspace-folders-add-subtitle">
                              {t('workspaceFolders.chooseFolderHint')}
                            </span>
                          </span>
                        </>
                      )
                      : (
                        <>
                          {pickerOpen
                            ? <span className="damping-workspace-folders-spinner" aria-hidden="true" />
                            : <FolderPlusIcon />}
                          <span>{t(pickerOpen ? 'workspaceFolders.adding' : 'workspaceFolders.add')}</span>
                        </>
                      )}
                  </button>
                </>
              )}
              <p id={descriptionId} className="damping-workspace-folders-hint">
                {t(hintKey)}
              </p>
              {errorCode !== null && (formVisible || snapshot.deleteError === errorCode) && (
                <div className="damping-modal-error damping-workspace-folders-error" role="alert">
                  {errorMessage(t, errorCode)}
                </div>
              )}
            </div>
          </div>
          <div className="damping-modal-footer damping-workspace-folders-footer">
            {confirmingDelete
              ? (
                <div className="damping-workspace-folders-confirm">
                  <button
                    ref={confirmCancelRef}
                    type="button"
                    className="damping-modal-button damping-modal-button--outline"
                    disabled={busy}
                    onClick={clearDeleteConfirmation}
                  >
                    {t('workspaceFolders.cancel')}
                  </button>
                  <button
                    type="button"
                    className="damping-modal-button damping-workspace-folders-remove-workspace damping-workspace-folders-remove-workspace--confirm"
                    title={t('workspaceFolders.confirmRemoveWorkspaceHint')}
                    disabled={busy}
                    onClick={() => {
                      setConfirmingDelete(false)
                      setValidationCode(null)
                      setStatusMessage('')
                      void service.deleteEditor()
                    }}
                  >
                    {t(snapshot.deleting ? 'workspaceFolders.removingWorkspace' : 'workspaceFolders.confirmRemoveWorkspace')}
                  </button>
                </div>
              )
              : (
                <>
                  <button
                    ref={removeWorkspaceRef}
                    type="button"
                    className="damping-modal-button damping-workspace-folders-remove-workspace"
                    title={t('workspaceFolders.removeWorkspaceHint')}
                    disabled={busy || !formReady}
                    onClick={() => {
                      setValidationCode(null)
                      setStatusMessage(t('workspaceFolders.confirmRemoveWorkspaceAnnouncement'))
                      setConfirmingDelete(true)
                    }}
                  >
                    {t(snapshot.deleting ? 'workspaceFolders.removingWorkspace' : 'workspaceFolders.removeWorkspace')}
                  </button>
                  <button
                    type="button"
                    className="damping-modal-button damping-modal-button--outline"
                    disabled={busy}
                    onClick={close}
                  >
                    {t('workspaceFolders.cancel')}
                  </button>
                  <button
                    type="button"
                    className="damping-modal-button damping-modal-button--primary"
                    disabled={busy || !formReady}
                    aria-busy={snapshot.saving || undefined}
                    onClick={() => { void save() }}
                  >
                    {t(snapshot.saving ? 'workspaceFolders.saving' : 'workspaceFolders.save')}
                  </button>
                </>
              )}
          </div>
        </div>
        {renderFactorySlot?.('directory.browser', {
          open: pickerOpen,
          busy: false,
          onPicked: pickFromFlow,
          onCancel: () => { setPickerOpen(false) },
          onError: () => {
            setPickerOpen(false)
            setValidationCode('pick-failed')
          },
        }, {
          fallback: pickerOpen
            ? <DirectoryFlowUnavailable onUnavailable={markPickerUnavailable} />
            : null,
        })}
      </div>
    </Portal>
  )
}
