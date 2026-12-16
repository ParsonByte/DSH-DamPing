export const STRUCTURED_SUMMARY_FIELDS = [
  'task_overview',
  'current_state',
  'important_discoveries',
  'next_steps',
  'context_to_preserve',
] as const

export const STRUCTURED_SUMMARY_INSTRUCTION = [
  '',
  'ADDITIONAL OUTPUT CONTRACT (mandatory):',
  'Structure the checkpoint text with these exact Markdown headings and populate every section:',
  ...STRUCTURED_SUMMARY_FIELDS.map(field => `## ${field}`),
  'Keep each section concise but complete. Do not leave a section empty.',
  'Output only the checkpoint text. Do not call any tool.',
].join('\n')

const SECTION_HEADING = /^[ \t]{0,3}#{1,6}[ \t]+([a-z_]+)[ \t]*$/i

function sectionBodies(text: string): Map<string, string> {
  const sections = new Map<string, string[]>()
  let current: string | null = null
  for (const line of text.split(/\r?\n/)) {
    const heading = SECTION_HEADING.exec(line)
    if (heading !== null) {
      const name = (heading[1] ?? '').toLowerCase()
      current = (STRUCTURED_SUMMARY_FIELDS as readonly string[]).includes(name) ? name : null
      if (current !== null && !sections.has(current)) sections.set(current, [])
      continue
    }
    if (current !== null) sections.get(current)?.push(line)
  }
  const bodies = new Map<string, string>()
  for (const [name, lines] of sections) bodies.set(name, lines.join('\n').trim())
  return bodies
}

export function missingStructuredSummaryFields(text: string): string[] {
  const bodies = sectionBodies(text)
  return STRUCTURED_SUMMARY_FIELDS.filter(field => (bodies.get(field) ?? '').replace(/[-*_\s`#]/g, '').length === 0)
}

const CONSTRAINT_HINT = /(?:\b(?:must|never|always|required?|shall|should not|must not|do not|don['’]t|cannot|can['’]t|prohibit(?:ed)?|forbid(?:den)?|ensure)\b)|(?:必须|务必|不得|不要|禁止|一定要|请勿|严禁|不可删除|不可丢弃|不能删除|不能丢弃)/i

export function extractVerbatimConstraints(text: string): string[] {
  const found: string[] = []
  const seen = new Set<string>()
  const withoutFences = text.replace(/```[\s\S]*?```/g, '')
  const pieces = withoutFences.split(/\r?\n|[。！？!?；;]+|(?<=[.!?])\s+/u)
  for (const piece of pieces) {
    const constraint = piece.trim()
    if (constraint.length === 0 || constraint.length > 500 || !CONSTRAINT_HINT.test(constraint)) continue
    if (seen.has(constraint)) continue
    seen.add(constraint)
    found.push(constraint)
  }
  return found
}
