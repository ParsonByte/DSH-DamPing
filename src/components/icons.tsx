import type { Ref } from 'react'

interface IconProps {
  className?: string
  ref?: Ref<SVGSVGElement>
}

export function PanelMarkIcon({ className, size = 16 }: IconProps & { size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="3 3 30 30" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.4 11.3a4.8 4.8 0 0 1 4.8-4.8h7.6a4.8 4.8 0 0 1 4.8 4.8v8.2a4.8 4.8 0 0 1-1.7 3.6" />
        <rect x="6.4" y="11.3" width="21.6" height="18" rx="5" />
        <path d="M15.3 15.2h7.8" />
        <path d="M10.6 22.8C12.5 20.6 14.4 20.7 16.1 22.3C18.1 24.1 20 24.1 22.3 22.3C23.8 21.1 25 20.7 26.4 21" />
      </g>
    </svg>
  )
}

export function OverviewIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.5 12.8V8.6M8 12.8V3.8M12.5 12.8V6.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function RequestsIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.4 5.6h10.7M10.4 2.9l2.7 2.7-2.7 2.7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.6 10.4H2.9M5.6 7.7 2.9 10.4l2.7 2.7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function SessionsIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.1 3h9.8a1.5 1.5 0 0 1 1.5 1.5v5.7a1.5 1.5 0 0 1-1.5 1.5H7.2l-3 2.4v-2.4H3.1a1.5 1.5 0 0 1-1.5-1.5V4.5A1.5 1.5 0 0 1 3.1 3Z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ContextIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.4 14.1 5.5 8 8.6 1.9 5.5 8 2.4Z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m1.9 8.1 6.1 3.1 6.1-3.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m1.9 10.7 6.1 3.1 6.1-3.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ChevronDownIcon({ className, ref }: IconProps) {
  return (
    <svg ref={ref} className={className} width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2.5 4.25 6 7.75l3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg className={className} width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M4.25 2.5 7.75 6l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <svg className={className} width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M7.75 2.5 4.25 6l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.5 8.5 6.5 11.5l6-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ResetIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M12.3 5.2A5.2 5.2 0 1 0 13 9.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12.6 2.3v3.3H9.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 2.5 13.5 13.5M13.5 2.5 2.5 13.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

export function MinimizeIcon({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="m10.2 10.2 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function SlidersIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 5h5.2M11.3 5h2.2M2.5 11h2.2M8.3 11h5.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="10" cy="5" r="1.8" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="7" cy="11" r="1.8" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

export function TeamIcon({ className, ref }: IconProps) {
  return (
    <svg ref={ref} className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="6" cy="5.4" r="2.1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2.1 12.7c.4-2.2 1.9-3.4 3.9-3.4s3.5 1.2 3.9 3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M10.1 3.8a2 2 0 0 1 0 3.3M11.6 9.7c1.1.4 1.8 1.4 2 2.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export function BtwIcon({ className, size = 16 }: IconProps & { size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 3.2h10a1.4 1.4 0 0 1 1.4 1.4v5.2a1.4 1.4 0 0 1-1.4 1.4H7.1L4.3 13v-1.8H3a1.4 1.4 0 0 1-1.4-1.4V4.6A1.4 1.4 0 0 1 3 3.2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M5.9 6.1a2.1 2.1 0 1 1 3.3 1.8c-.7.5-1.1.8-1.1 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="8.1" cy="10.3" r="0.7" fill="currentColor" />
    </svg>
  )
}

export function WarningIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 4.3v5.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="8" cy="11.7" r="0.75" fill="currentColor" />
    </svg>
  )
}

export function ImageIcon({ className, ref }: IconProps) {
  return (
    <svg ref={ref} className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="12" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="5.4" cy="6.5" r="1" fill="currentColor" />
      <path d="m3 11.3 3.1-2.9 2.3 2.1 2-1.8 2.6 2.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function UploadIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.2v7.4M5.2 4.9 8 2.2l2.8 2.7M3 9.4v2.4c0 .9.7 1.6 1.6 1.6h6.8c.9 0 1.6-.7 1.6-1.6V9.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function PauseIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="4.3" y="3" width="2.6" height="10" rx="1" fill="currentColor" />
      <rect x="9.1" y="3" width="2.6" height="10" rx="1" fill="currentColor" />
    </svg>
  )
}

export function SparklesIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M6.65 1.25c.4 2.5 1.65 3.75 4.15 4.15-2.5.4-3.75 1.65-4.15 4.15-.4-2.5-1.65-3.75-4.15-4.15 2.5-.4 3.75-1.65 4.15-4.15Z" fill="currentColor" />
      <path d="M11.9 7.85c.22 1.35.9 2.03 2.25 2.25-1.35.22-2.03.9-2.25 2.25-.22-1.35-.9-2.03-2.25-2.25 1.35-.22 2.03-.9 2.25-2.25Z" fill="currentColor" />
      <path d="M3.5 9.15c.17 1.05.7 1.58 1.75 1.75-1.05.17-1.58.7-1.75 1.75-.17-1.05-.7-1.58-1.75-1.75 1.05-.17 1.58-.7 1.75-1.75Z" fill="currentColor" />
    </svg>
  )
}

export function UndoIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M5.3 3.3 2.5 6l2.8 2.7M2.8 6h6.3a3.9 3.9 0 0 1 0 7.8H7.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function FolderIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.1 4.4c0-.8.6-1.4 1.4-1.4h2.7l1.3 1.5h4.9c.8 0 1.4.6 1.4 1.4v5.7c0 .8-.6 1.4-1.4 1.4H3.5c-.8 0-1.4-.6-1.4-1.4V4.4Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  )
}

export function FolderPlusIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.1 4.4c0-.8.6-1.4 1.4-1.4h2.7l1.3 1.5h4.9c.8 0 1.4.6 1.4 1.4v5.7c0 .8-.6 1.4-1.4 1.4H3.5c-.8 0-1.4-.6-1.4-1.4V4.4Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M8 6.8v4M6 8.8h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

export function PrimaryStarIcon({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m8 2.3 1.7 3.5 3.9.5-2.8 2.8.7 3.9L8 11.2 4.5 13l.7-3.9-2.8-2.8 3.9-.5L8 2.3Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
    </svg>
  )
}

export function LockIcon({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="3.2" y="7" width="9.6" height="6.3" rx="1.7" stroke="currentColor" strokeWidth="1.25" />
      <path d="M5.4 7V5.2a2.6 2.6 0 0 1 5.2 0V7" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      <circle cx="8" cy="10.1" r="0.8" fill="currentColor" />
    </svg>
  )
}
