import {
  cloneElement, useEffect, useMemo, useRef, useState,
  type CSSProperties, type ReactElement, type ReactNode, type RefObject,
} from 'react'

export interface IconProps {
  size?: number
  className?: string
}

export type StateDotState = 'done' | 'warning' | 'ongoing' | 'error' | 'idle'

export function StateDot({ state, size = 10, className }: {
  state: StateDotState
  size?: number
  className?: string
}): ReactElement {
  const classes = className === undefined ? 'damping-ui-state-dot' : `damping-ui-state-dot ${className}`
  return (
    <span
      className={classes}
      data-state={state}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  )
}

export interface HighlightSpan {
  text: string
  style: CSSProperties
}

export type CodeHighlighter = (code: string) => HighlightSpan[][] | undefined

export function useCodeHighlighter(_grammar: string): CodeHighlighter {
  return useMemo<CodeHighlighter>(() => (code: string) => {
    if (code === '') return []
    return code.split('\n').map(line => (line === '' ? [] : [{ text: line, style: {} }]))
  }, [])
}

export async function writeClipboard(text: string): Promise<boolean> {
  try {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (clipboard !== undefined && typeof clipboard.writeText === 'function') {
      await clipboard.writeText(text)
      return true
    }
  } catch {
    return fallbackCopy(text)
  }
  return fallbackCopy(text)
}

function fallbackCopy(text: string): boolean {
  if (typeof document === 'undefined' || document.body === null) return false
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.append(area)
  area.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
  }
}

export interface JsonTreeLabels {
  copyValue: string
  copyJson: string
  copyPath: string
  copyPrettyJson: string
  copyCompactJson: string
  copied: string
  copyFailed: string
  collapseNode: string
  expandNode: string
  copyButtonTitle: (action: string) => string
}

export function JsonTree({ data, label, className }: {
  data: object | unknown[]
  label?: string
  className?: string
  labels?: JsonTreeLabels
}): ReactElement {
  const pretty = useMemo(() => JSON.stringify(data, null, 2) ?? '', [data])
  return (
    <pre className={className === undefined ? 'damping-ui-json' : `damping-ui-json ${className}`} aria-label={label}>
      <code>{pretty}</code>
    </pre>
  )
}

export interface MarkdownLabels {
  code?: { copyLabel: string; copiedLabel: string }
  footnotes?: string
}

function safeHref(href: string): string | undefined {
  const trimmed = href.trim()
  if (/^(https?:|mailto:)/i.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed
  return undefined
}

function inlineMarkdown(text: string, prefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\s]+\))/g
  let last = 0
  let match: RegExpExecArray | null
  let index = 0
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    const token = match[0]
    if (token.startsWith('`')) {
      nodes.push(<code key={`${prefix}-c${index}`}>{token.slice(1, -1)}</code>)
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={`${prefix}-b${index}`}>{token.slice(2, -2)}</strong>)
    } else {
      const close = token.indexOf('](')
      const label = token.slice(1, close)
      const href = safeHref(token.slice(close + 2, -1))
      nodes.push(href === undefined
        ? <span key={`${prefix}-l${index}`}>{label}</span>
        : <a key={`${prefix}-l${index}`} href={href} rel="noreferrer noopener" target="_blank">{label}</a>)
    }
    last = match.index + token.length
    index += 1
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function markdownBlocks(text: string): ReactElement[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactElement[] = []
  let paragraph: string[] = []
  let listItems: string[] = []
  let ordered = false
  let key = 0
  const flushParagraph = (): void => {
    if (paragraph.length === 0) return
    const value = paragraph.join(' ')
    blocks.push(<p key={`p${key++}`}>{inlineMarkdown(value, `p${key}`)}</p>)
    paragraph = []
  }
  const flushList = (): void => {
    if (listItems.length === 0) return
    const items = listItems.map((item, index) => <li key={index}>{inlineMarkdown(item, `l${key}-${index}`)}</li>)
    blocks.push(ordered ? <ol key={`list${key++}`}>{items}</ol> : <ul key={`list${key++}`}>{items}</ul>)
    listItems = []
  }
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at] ?? ''
    const fence = /^```\s*([\w-]*)/.exec(line)
    if (fence !== null) {
      flushParagraph()
      flushList()
      const code: string[] = []
      at += 1
      while (at < lines.length && !(lines[at] ?? '').startsWith('```')) {
        code.push(lines[at] ?? '')
        at += 1
      }
      blocks.push(
        <pre key={`code${key++}`} data-language={fence[1] === '' ? undefined : fence[1]}>
          <code>{code.join('\n')}</code>
        </pre>,
      )
      continue
    }
    if (line.trim() === '') {
      flushParagraph()
      flushList()
      continue
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line)
    if (heading !== null) {
      flushParagraph()
      flushList()
      const level = Math.min(6, heading[1]?.length ?? 1)
      const content = inlineMarkdown(heading[2] ?? '', `h${key}`)
      if (level === 1) blocks.push(<h1 key={`h${key++}`}>{content}</h1>)
      else if (level === 2) blocks.push(<h2 key={`h${key++}`}>{content}</h2>)
      else if (level === 3) blocks.push(<h3 key={`h${key++}`}>{content}</h3>)
      else if (level === 4) blocks.push(<h4 key={`h${key++}`}>{content}</h4>)
      else if (level === 5) blocks.push(<h5 key={`h${key++}`}>{content}</h5>)
      else blocks.push(<h6 key={`h${key++}`}>{content}</h6>)
      continue
    }
    const bullet = /^\s*[-*+]\s+(.+)$/.exec(line)
    const numbered = /^\s*\d+[.)]\s+(.+)$/.exec(line)
    if (bullet !== null || numbered !== null) {
      flushParagraph()
      const nextOrdered = numbered !== null
      if (listItems.length > 0 && nextOrdered !== ordered) flushList()
      ordered = nextOrdered
      listItems.push((bullet?.[1] ?? numbered?.[1]) ?? '')
      continue
    }
    const quote = /^\s*>\s?(.*)$/.exec(line)
    if (quote !== null) {
      flushParagraph()
      flushList()
      blocks.push(<blockquote key={`q${key++}`}>{inlineMarkdown(quote[1] ?? '', `q${key}`)}</blockquote>)
      continue
    }
    if (/^(?:\s*[-*+]\s*){3,}$/.test(line) || /^(?:\s*_\s*){3,}$/.test(line)) {
      flushParagraph()
      flushList()
      blocks.push(<hr key={`hr${key++}`} />)
      continue
    }
    paragraph.push(line.trim())
  }
  flushParagraph()
  flushList()
  return blocks
}

export function MarkdownText({ text, labels }: { text: string; labels?: MarkdownLabels }): ReactElement {
  const blocks = useMemo(() => markdownBlocks(text), [text])
  return <div className="damping-ui-markdown" data-footnotes={labels?.footnotes}>{blocks}</div>
}

export function useDismissOnOutsidePointer(
  anchorRef: RefObject<HTMLElement | null>,
  open: boolean,
  dismiss: () => void,
  panelRef?: RefObject<HTMLElement | null>,
): void {
  const dismissRef = useRef(dismiss)
  dismissRef.current = dismiss
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (anchorRef.current?.contains(target) === true) return
      if (panelRef?.current?.contains(target) === true) return
      dismissRef.current()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => { document.removeEventListener('pointerdown', onPointerDown) }
  }, [anchorRef, open, panelRef])
}

function SvgIcon({ size = 14, className, children }: IconProps & { children: ReactNode }): ReactElement {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const orbit = <><circle cx="8" cy="8" r="5.4" /><path d="M8 3v5l3 2" /></>
const bars = <><path d="M3.5 12.8V8.4M8 12.8V3.6M12.5 12.8V6.6" /></>
const message = <path d="M2.8 3.4h10.4v7.2H7l-2.8 2.3V10.6H2.8Z" />
const layers = <><path d="M8 2.5 14 5.4 8 8.3 2 5.4Z" /><path d="m2 8.1 6 2.9 6-2.9" /><path d="m2 10.6 6 2.9 6-2.9" /></>

export const IconBranch = (p: IconProps): ReactElement => <SvgIcon {...p}><circle cx="4.2" cy="3.8" r="1.4" /><circle cx="4.2" cy="12.2" r="1.4" /><circle cx="11.8" cy="6" r="1.4" /><path d="M4.2 5.2v5.6M11.8 7.4c0 2.9-7.6 1.3-7.6 3.4" /></SvgIcon>
export const IconPlus = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M8 3.2v9.6M3.2 8h9.6" /></SvgIcon>
export const IconCheck = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="m3.2 8.6 3.1 3.1 6.5-7.3" /></SvgIcon>
export const IconCopy = (p: IconProps): ReactElement => <SvgIcon {...p}><rect x="5.4" y="5.4" width="7.2" height="7.2" rx="1.4" /><path d="M10.6 5.4V4.2a1.2 1.2 0 0 0-1.2-1.2H4.2A1.2 1.2 0 0 0 3 4.2v5.2a1.2 1.2 0 0 0 1.2 1.2h1.2" /></SvgIcon>
export const IconClose = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="m4.2 4.2 7.6 7.6M11.8 4.2l-7.6 7.6" /></SvgIcon>
export const IconSettings = (p: IconProps): ReactElement => <SvgIcon {...p}><circle cx="8" cy="8" r="2.1" /><path d="M8 1.9v1.7M8 12.4v1.7M1.9 8h1.7M12.4 8h1.7M3.7 3.7l1.2 1.2M11.1 11.1l1.2 1.2M12.3 3.7l-1.2 1.2M4.9 11.1l-1.2 1.2" /></SvgIcon>
export const IconChevronDown = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="m4 6 4 4 4-4" /></SvgIcon>
export const IconChevronUp = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="m4 10 4-4 4 4" /></SvgIcon>
export const IconChevronRightRegular = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="m6 4 4 4-4 4" /></SvgIcon>
export const IconChevronUpRegular = IconChevronUp
export const IconSearch = (p: IconProps): ReactElement => <SvgIcon {...p}><circle cx="7" cy="7" r="4" /><path d="m10 10 3.2 3.2" /></SvgIcon>
export const IconShare = (p: IconProps): ReactElement => <SvgIcon {...p}><circle cx="4" cy="8" r="1.4" /><circle cx="12" cy="3.6" r="1.4" /><circle cx="12" cy="12.4" r="1.4" /><path d="m5.2 7.3 5.6-3M5.2 8.7l5.6 3" /></SvgIcon>
export const IconData = (p: IconProps): ReactElement => <SvgIcon {...p}><ellipse cx="8" cy="4.2" rx="4.7" ry="1.9" /><path d="M3.3 4.2v7.6c0 1 2.1 1.9 4.7 1.9s4.7-.9 4.7-1.9V4.2M3.3 8c0 1 2.1 1.9 4.7 1.9S12.7 9 12.7 8" /></SvgIcon>
export const IconDatabase = IconData
export const IconClock = (p: IconProps): ReactElement => <SvgIcon {...p}>{orbit}</SvgIcon>
export const IconGauge = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M2.4 11.4a5.6 5.6 0 1 1 11.2 0" /><path d="m8 8.4 3-2.6" /></SvgIcon>
export const IconBrowse = (p: IconProps): ReactElement => <SvgIcon {...p}><rect x="2.2" y="3" width="11.6" height="10" rx="1.4" /><path d="M2.2 5.8h11.6M5 3v2.8" /></SvgIcon>
export const IconFlatList = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M3 4.2h10M3 8h10M3 11.8h10" /></SvgIcon>
export const IconCompareSplit = (p: IconProps): ReactElement => <SvgIcon {...p}><rect x="2.2" y="2.8" width="11.6" height="10.4" rx="1.4" /><path d="M8 2.8v10.4" /></SvgIcon>
export const IconAgentPreset = (p: IconProps): ReactElement => <SvgIcon {...p}><rect x="2.6" y="2.6" width="10.8" height="10.8" rx="2.4" /><circle cx="8" cy="6.5" r="1.6" /><path d="M5.2 11.2c.5-1.5 1.5-2.2 2.8-2.2s2.3.7 2.8 2.2" /></SvgIcon>
export const IconFolderOpen = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M2.2 4.2a1 1 0 0 1 1-1h3l1.3 1.5h5.3a1 1 0 0 1 1 1V7H2.2Z" /><path d="M2.2 7h11.6l-1.1 5.6a1 1 0 0 1-1 .8H3.3a1 1 0 0 1-1-.8Z" /></SvgIcon>
export const IconWorkspaceTree = (p: IconProps): ReactElement => <SvgIcon {...p}><rect x="2.4" y="2.6" width="4" height="3.4" rx=".8" /><rect x="9.6" y="9.8" width="4" height="3.4" rx=".8" /><path d="M4.4 6v3.2c0 .8.6 1.4 1.4 1.4h3.8" /></SvgIcon>
export const IconApi = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M6 3.4 2.4 8 6 12.6M10 3.4 13.6 8 10 12.6" /></SvgIcon>
export const IconPlugin = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M3 3h4v4h3.4V4.2a1.8 1.8 0 0 1 0 3.6V11H3Z" /><path d="M10.4 9.2h2.4" /></SvgIcon>
export const IconSkill = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M8 1.8 9.4 6l4.2 1.4-4.2 1.4L8 13l-1.4-4.2L2.4 7.4 6.6 6Z" /></SvgIcon>
export const IconSparkle = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M8 2.2 9 6l3.8 1-3.8 1L8 11.8 7 8 3.2 7 7 6Z" /><path d="M12.6 10.8v2.6M11.3 12.1h2.6" /></SvgIcon>
export const IconPanelLeftOutlineRegular = (p: IconProps): ReactElement => <SvgIcon {...p}><rect x="2.2" y="2.8" width="11.6" height="10.4" rx="1.4" /><path d="M6.2 2.8v10.4" /></SvgIcon>
export const IconRightUpOutlineRegular = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M4.2 11.8 11.6 4.4M6.4 4.4h5.2v5.2" /></SvgIcon>
export const IconChecklistOutlineRegular = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="m2.6 4.4 1.3 1.3 2.2-2.4M2.6 9l1.3 1.3L6.1 8M7.8 4.4h5.6M7.8 9h5.6" /></SvgIcon>
export const IconQueueOutlineRegular = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M2.8 4.2h7M2.8 8h7M2.8 11.8h4.4M11.4 6.8l2 1.8-2 1.8" /></SvgIcon>
export const IconUsersOutlineRegular = (p: IconProps): ReactElement => <SvgIcon {...p}><circle cx="6" cy="5.6" r="2" /><path d="M2.2 12.8c.4-2.1 1.8-3.2 3.8-3.2s3.4 1.1 3.8 3.2" /><path d="M10.8 3.8a1.8 1.8 0 0 1 0 3.6M11 9.8c1.6.3 2.5 1.4 2.8 3" /></SvgIcon>
export const IconAgentPresetOutlineRegular = IconAgentPreset
export const IconOverview = (p: IconProps): ReactElement => <SvgIcon {...p}>{bars}</SvgIcon>
export const IconRequests = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M2.4 5.6h10.7M10.4 2.9l2.7 2.7-2.7 2.7M13.6 10.4H2.9M5.6 7.7 2.9 10.4l2.7 2.7" /></SvgIcon>
export const IconSessions = (p: IconProps): ReactElement => <SvgIcon {...p}>{message}</SvgIcon>
export const IconContext = (p: IconProps): ReactElement => <SvgIcon {...p}>{layers}</SvgIcon>

export function FileTypeGlyph({ path, size = 24, className }: {
  path?: string
  kind?: string
  size?: number
  className?: string
}): ReactElement {
  const ext = (path ?? '').split('.').pop()?.slice(0, 3).toUpperCase() ?? ''
  return (
    <span
      className={className === undefined ? 'damping-ui-file-glyph' : `damping-ui-file-glyph ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(7, Math.round(size * 0.28)) }}
      aria-hidden="true"
    >
      {ext === '' ? 'FILE' : ext}
    </span>
  )
}

export function Tooltip({ label, side, children }: { label: string; side?: 'top' | 'bottom'; children: ReactElement }): ReactElement {
  return cloneElement(children as ReactElement<{ title?: string; 'data-tooltip-side'?: string }>, {
    title: label,
    ...(side === undefined ? {} : { 'data-tooltip-side': side }),
  })
}

export interface MenuItem {
  id: string
  label: string
}

export function Menu({ open, onClose, items, selectedId, onSelect, align = 'end', side = 'bottom', anchor }: {
  open: boolean
  onClose: () => void
  items: ReadonlyArray<MenuItem>
  selectedId?: string
  onSelect: (id: string) => void
  align?: 'start' | 'end'
  side?: 'bottom' | 'top'
  anchor: ReactElement
}): ReactElement {
  const rootRef = useRef<HTMLSpanElement | null>(null)
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent): void => {
      const target = event.target
      if (target instanceof Node && rootRef.current?.contains(target) === true) return
      onClose()
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])
  return (
    <span ref={rootRef} className="damping-ui-menu-root">
      {anchor}
      {open && (
        <div className={`damping-ui-menu damping-ui-menu-${align} damping-ui-menu-${side}`} role="menu">
          {items.map(item => (
            <button
              key={item.id}
              type="button"
              role="menuitemradio"
              aria-checked={item.id === selectedId}
              className="damping-ui-menu-item"
              onClick={() => { onSelect(item.id) }}
            >{item.label}</button>
          ))}
        </div>
      )}
    </span>
  )
}

export function isBehindModal(element: Element | null): boolean {
  if (element === null) return false
  try {
    return element.closest('[aria-modal="true"], dialog[open]') !== null
  } catch {
    return false
  }
}

export interface CompositionObserver {
  guards(event: KeyboardEvent): boolean
  dispose(): void
}

export function observeComposition(_doc: Document): CompositionObserver {
  return { guards: () => false, dispose: () => {} }
}
