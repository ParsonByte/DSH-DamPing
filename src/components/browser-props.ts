import type { Category, ContextHeaders, ContextTimeline } from '../core/context-types'
import type { AttachmentOpener, ContentFetcher, ConversationNodeLike, HeaderFetcher, ImageLoader } from '../client/context-services'
import type { DeltaFetcher, DetailState } from '../client/context-timeline-source'
import type { CatFocus } from './browser-helpers'

export interface ContextBrowserProps {
  locale?: string
  data: ContextTimeline
  headers: ContextHeaders | null
  convNodes?: readonly ConversationNodeLike[]
  fetchContent?: ContentFetcher
  fetchHeader?: HeaderFetcher
  fetchDelta?: DeltaFetcher
  previewSeq?: number | null
  pinSeq?: number | null
  dna?: boolean
  onDnaChange?: (on: boolean) => void
  delta?: boolean
  onDeltaChange?: (on: boolean) => void
  nodeFocus?: { step: number | 'live'; key: string; cat: Category | 'system' | 'tools' } | null
  onNodeFocusHandled?: () => void
  catFocus?: CatFocus | null
  onCatFocusHandled?: () => void
  hoverKey?: string | null
  onHoverKey?: (key: string | null) => void
  onOpenCat?: (cat: string | null) => void
  loadImage?: ImageLoader
  openAttachment?: AttachmentOpener
  detailState?: DetailState
  onDetailRetry?: () => void
  session?: string
}
