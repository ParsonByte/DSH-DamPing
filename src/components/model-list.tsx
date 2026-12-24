import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Tag, type TagTone } from '@deepseek-ai/dsh-client-ui-primitives'
import { CheckIcon, ChevronLeftIcon, CloseIcon, SearchIcon } from './icons'
import { filterModelGroups, flattenModels, providerDisplayName } from '../core/model-control'
import type {
  CatalogFailure, CatalogModel, DirectoryStatus, ModelSelection, ProviderGroup, Translate,
} from '../core/types'

export interface ModelBadgeProps {
  model: CatalogModel
  resolveText: (text: string | Record<string, string>) => string
  className?: string
}

export function ModelBadge({ model, resolveText, className }: ModelBadgeProps) {
  if (model.badge === undefined) return null
  const text = resolveText(model.badge.text)
  if (text === '') return null
  const validTones: readonly string[] = ['outline', 'solid', 'neutral', 'quiet', 'success', 'info', 'warning', 'danger']
  const tone = model.badge.tone !== undefined && validTones.includes(model.badge.tone) ? model.badge.tone : 'outline'
  return (
    <Tag tone={tone as TagTone} className={className}>{text}</Tag>
  )
}

export interface ModelListProps {
  groups: readonly ProviderGroup[]
  failures: readonly CatalogFailure[]
  current: ModelSelection | null
  pending: ModelSelection | null
  status: DirectoryStatus
  disabled: boolean
  showSearch: boolean
  t: Translate
  resolveText: (text: string | Record<string, string>) => string
  onBack: () => void
  onChoose: (group: ProviderGroup, model: CatalogModel) => void
  onRetry: () => void
}

export function ModelList({
  groups, failures, current, pending, status, disabled, showSearch, t, resolveText, onBack, onChoose, onRetry,
}: ModelListProps) {
  const [query, setQuery] = useState('')
  const visibleGroups = useMemo(() => filterModelGroups(groups, query), [groups, query])
  const choices = useMemo(() => flattenModels(visibleGroups), [visibleGroups])
  const selectedIndex = choices.findIndex(choice =>
    current !== null && choice.group.id === current.provider && choice.model.id === current.model)
  const initialIndex = selectedIndex >= 0 ? selectedIndex : 0
  const [activeIndex, setActiveIndex] = useState(initialIndex)
  const safeActiveIndex = choices.length === 0 ? -1 : Math.min(Math.max(activeIndex, 0), choices.length - 1)
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([])
  const searchRef = useRef<HTMLInputElement | null>(null)
  const backRef = useRef<HTMLButtonElement | null>(null)
  const initialFocusDone = useRef(false)
  const listId = useId()
  const loading = status === 'loading' || status === 'idle'
  const optionId = (index: number): string => `${listId}-option-${index}`

  useEffect(() => {
    if (initialFocusDone.current) return
    if (showSearch) {
      searchRef.current?.focus({ preventScroll: true })
      initialFocusDone.current = true
      return
    }
    if (choices.length === 0) {
      backRef.current?.focus({ preventScroll: true })
      return
    }
    setActiveIndex(initialIndex)
    const target = buttonsRef.current[initialIndex] ?? backRef.current
    target?.focus({ preventScroll: true })
    initialFocusDone.current = true
  }, [showSearch, choices.length, initialIndex])

  useEffect(() => {
    if (safeActiveIndex < 0) return
    buttonsRef.current[safeActiveIndex]?.scrollIntoView?.({ block: 'nearest' })
  }, [safeActiveIndex, choices])

  const moveActive = (delta: number) => {
    if (disabled || choices.length === 0) return
    const from = safeActiveIndex < 0 ? 0 : safeActiveIndex
    setActiveIndex((from + delta + choices.length) % choices.length)
  }

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(event.key === 'ArrowDown' ? 1 : -1)
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      if (!disabled && choices.length > 0) setActiveIndex(event.key === 'Home' ? 0 : choices.length - 1)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const choice = choices[safeActiveIndex]
      if (choice !== undefined && !disabled) onChoose(choice.group, choice.model)
    }
  }

  const handleOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (disabled || choices.length === 0) return
      const next = (index + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length
      setActiveIndex(next)
      buttonsRef.current[next]?.focus()
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      if (disabled || choices.length === 0) return
      const next = event.key === 'Home' ? 0 : choices.length - 1
      setActiveIndex(next)
      buttonsRef.current[next]?.focus()
    }
  }

  const clearQuery = () => {
    setQuery('')
    setActiveIndex(0)
    searchRef.current?.focus()
  }

  const emptyText = query.trim() !== '' && groups.length > 0
    ? t('model.searchEmpty')
    : t('model.empty')
  let flatIndex = -1
  const loadingWithResults = loading && choices.length > 0

  return (
    <div className="damping-pane damping-pane--models">
      <div className="damping-pane-head">
        <button
          ref={backRef}
          type="button"
          className="damping-icon-button"
          aria-label={t('model.back')}
          title={t('model.back')}
          onClick={onBack}
        >
          <ChevronLeftIcon className="damping-icon damping-icon--small" />
        </button>
        <span className="damping-pane-title">{t('model.choose')}</span>
        <span className="damping-head-space" aria-hidden="true" />
      </div>

      {failures.map(failure => (
        <div className="damping-banner damping-banner--warning" key={failure.id}>
          <span>
            {t('warning.group', {
              name: failure.id === 'deepseek-account' ? t('provider.account') : failure.name,
              message: failure.message,
            })}
          </span>
          <button type="button" className="damping-banner-action" onClick={onRetry}>{t('action.retry')}</button>
        </div>
      ))}

      {showSearch && (
        <div className="damping-search">
          <SearchIcon className="damping-search-icon" />
          <input
            ref={searchRef}
            className="damping-search-input"
            type="text"
            role="searchbox"
            aria-label={t('model.searchPlaceholder')}
            aria-controls={listId}
            aria-activedescendant={choices.length > 0 && safeActiveIndex >= 0 ? optionId(safeActiveIndex) : undefined}
            placeholder={t('model.searchPlaceholder')}
            value={query}
            readOnly={disabled}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={handleSearchKeyDown}
          />
          {query !== '' && (
            <button
              type="button"
              className="damping-search-clear"
              aria-label={t('model.searchClear')}
              disabled={disabled}
              onClick={clearQuery}
            >
              <CloseIcon className="damping-icon damping-icon--small" />
            </button>
          )}
        </div>
      )}

      {loading && choices.length === 0 && (
        <div className="damping-models-status" role="status">{t('status.loading')}</div>
      )}

      <div
        id={listId}
        role="menu"
        aria-label={t('model.listAria')}
        aria-busy={loadingWithResults || undefined}
        className="damping-models-scroll"
        hidden={choices.length === 0}
      >
        {visibleGroups.map((group) => {
          const groupName = providerDisplayName(group, t)
          return (
            <div role="group" aria-label={groupName} className="damping-provider-group" key={group.id}>
              <div className="damping-provider-name" aria-hidden="true">{groupName}</div>
              {group.models.map((model) => {
                flatIndex += 1
                const index = flatIndex
                const selected = current !== null && current.provider === group.id && current.model === model.id
                const isPending = pending !== null && pending.provider === group.id && pending.model === model.id
                return (
                  <button
                    key={model.id}
                    ref={(node) => { buttonsRef.current[index] = node }}
                    id={optionId(index)}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    tabIndex={index === safeActiveIndex ? 0 : -1}
                    className="damping-model-option"
                    data-active={index === safeActiveIndex ? '' : undefined}
                    title={model.name}
                    disabled={disabled}
                    onFocus={() => { setActiveIndex(index) }}
                    onMouseMove={() => { if (!disabled && index !== safeActiveIndex) setActiveIndex(index) }}
                    onKeyDown={(event) => { handleOptionKeyDown(event, index) }}
                    onClick={() => { onChoose(group, model) }}
                  >
                    <span className="damping-model-option-copy">
                      <span className="damping-model-option-name">{model.name}</span>
                      <ModelBadge model={model} resolveText={resolveText} />
                    </span>
                    <span className="damping-model-option-check" aria-hidden="true">
                      {isPending ? <span className="damping-spinner damping-spinner--small" /> : selected ? <CheckIcon className="damping-icon" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>

      {choices.length === 0 && !loading && (
        <div className="damping-empty" role="status">{emptyText}</div>
      )}

      {loadingWithResults && (
        <div className="damping-models-status" role="status">{t('status.loading')}</div>
      )}
    </div>
  )
}
