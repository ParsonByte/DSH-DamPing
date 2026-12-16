export const PANEL_ID = 'damping'
export const PANEL_ORDER = 30

export const PANEL_SECTION_ORDER = ['overview', 'requests', 'sessions', 'context'] as const

export type PanelSectionId = (typeof PANEL_SECTION_ORDER)[number]

export const PANEL_SECTION_LABELS: Record<PanelSectionId, string> = {
  overview: 'panel.section.overview',
  requests: 'panel.section.requests',
  sessions: 'panel.section.sessions',
  context: 'panel.section.context',
}
