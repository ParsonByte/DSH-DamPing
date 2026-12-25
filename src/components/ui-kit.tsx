import type { ReactElement, ReactNode } from 'react'

// DSH 0.4 exposes ui-primitives as a baseline browser module (see the web
// client's PLATFORM_MODULES). Keep the shared atoms re-exported under the
// call-site names used by the plugin so its UI follows the native controls.
export {
  IconAgentPresetOutlineRegular,
  IconAgentsOutlineRegular,
  IconArchiveOutlineRegular,
  IconCheckCircleOutlineRegular,
  IconChecklistOutlineRegular,
  IconClockOutlineRegular,
  IconCodeOutlineRegular,
  IconCordisPluginOutlineRegular,
  IconCubeOutlineRegular,
  IconDatabaseOutlineRegular,
  IconDeliverDocRegular,
  IconFilesDiffOutlineRegular,
  IconFolderOpenRegular,
  IconGaugeOutlineRegular,
  IconInfoOutlineRegular,
  IconLayersOutlineRegular,
  IconListPenOutlineRegular,
  IconPanelLeftOutlineRegular,
  IconPaperclipOutlineRegular,
  IconPlayOutlineRegular,
  IconQueueOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconScreenshotOutlineRegular,
  IconSkillOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconSpeakerOutlineRegular,
  IconTrashOutlineRegular,
  IconUsersOutlineRegular,
  IconWarningTriangleOutlineRegular,
  JsonTree,
  MarkdownText,
  Menu,
  MenuItemButton,
  StateDot,
  Tooltip,
  observeComposition,
  useCodeHighlighter,
  useDismissOnOutsidePointer,
  writeClipboard,
} from '@deepseek-ai/dsh-client-ui-primitives'
export type {
  CodeHighlighter,
  HighlightSpan,
  JsonTreeLabels,
  MarkdownLabels,
  MenuItem,
  StateDotState,
} from '@deepseek-ai/dsh-client-ui-primitives'

export interface IconProps {
  size?: number
  className?: string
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
export const IconOverview = (p: IconProps): ReactElement => <SvgIcon {...p}>{bars}</SvgIcon>
export const IconRequests = (p: IconProps): ReactElement => <SvgIcon {...p}><path d="M2.4 5.6h10.7M10.4 2.9l2.7 2.7-2.7 2.7M13.6 10.4H2.9M5.6 7.7 2.9 10.4l2.7 2.7" /></SvgIcon>
export const IconSessions = (p: IconProps): ReactElement => <SvgIcon {...p}>{message}</SvgIcon>
export const IconContext = (p: IconProps): ReactElement => <SvgIcon {...p}>{layers}</SvgIcon>

export function isBehindModal(element: Element | null): boolean {
  if (element === null) return false
  try {
    return element.closest('[aria-modal="true"], dialog[open]') !== null
  } catch {
    return false
  }
}
