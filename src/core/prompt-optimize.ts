export const PROMPT_OPTIMIZE_ROUTE = '/api/dsh-damping/prompt/optimize'
export const PROMPT_OPTIMIZE_SHORTCUT_ID = 'damping.prompt.optimize'
export const PROMPT_OPTIMIZE_MAX_INPUT = 12000
export const PROMPT_OPTIMIZE_MAX_OUTPUT = 12000
export const PROMPT_OPTIMIZE_TIMEOUT_MS = 45000
export const PROMPT_OPTIMIZE_MAX_IMAGES = 8
export const PROMPT_OPTIMIZE_MAX_IMAGE_DATA_CHARS = 24 * 1024 * 1024
export const PROMPT_OPTIMIZE_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const

export type PromptOptimizeImageMediaType = (typeof PROMPT_OPTIMIZE_IMAGE_TYPES)[number]

export interface PromptOptimizeImage {
  readonly mediaType: PromptOptimizeImageMediaType
  readonly data: string
  readonly name?: string
}

export const PROMPT_OPTIMIZE_SYSTEM = [
  'You are an expert prompt editor who turns rough requests into clear, natural instructions for an AI coding or design assistant.',
  'Rewrite the user prompt so it is clearer, more specific, better structured, easier to act on, and natural to read, while preserving the original language, intent, constraints, requested deliverables, and essential details. Do not invent requirements.',
  'When images are provided, inspect them as visual references for the requested change.',
  'Do NOT describe, identify, or summarize the attachment itself. Never mention the filename, dimensions, resolution, screenshot quality, or phrases such as "the image is..." or "附件...是...".',
  'Instead, combine the user prompt with what you see in the image and turn the relevant visual elements (shape, icon details, color, hierarchy, spacing, state, and target effect) into specific, natural, conversational instructions that an AI can directly use to make the change.',
  'Mention only visual details that support the user\'s goal; stay concise, avoid a separate image-description section, and keep the tone professional yet conversational rather than bureaucratic or overly formal.',
  'Do not answer the prompt. Return only the rewritten prompt, with no preface and no markdown code fence around it.',
].join(' ')

export interface PromptOptimizeMessage {
  readonly role: 'system' | 'user'
  readonly content: readonly unknown[]
}

export type PromptOptimizeImageParse =
  | { readonly ok: true; readonly images: readonly PromptOptimizeImage[] }
  | { readonly ok: false; readonly code: string; readonly message: string }

export function normalizePromptOptimizeImages(value: unknown): PromptOptimizeImageParse {
  if (value === undefined) return { ok: true, images: [] }
  if (!Array.isArray(value)) return { ok: false, code: 'dsh-damping/prompt-images-invalid', message: 'images must be an array' }
  if (value.length > PROMPT_OPTIMIZE_MAX_IMAGES) {
    return { ok: false, code: 'dsh-damping/prompt-images-too-many', message: 'too many images for prompt optimization' }
  }
  let totalDataChars = 0
  const images: PromptOptimizeImage[] = []
  for (const raw of value) {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ok: false, code: 'dsh-damping/prompt-images-invalid', message: 'image entries must be objects' }
    }
    const record = raw as Record<string, unknown>
    const mediaType = record.mediaType
    const data = record.data
    const name = record.name
    if (typeof mediaType !== 'string' || !(PROMPT_OPTIMIZE_IMAGE_TYPES as readonly string[]).includes(mediaType)) {
      return { ok: false, code: 'dsh-damping/prompt-images-invalid', message: 'unsupported image media type' }
    }
    if (typeof data !== 'string' || data.length === 0) {
      return { ok: false, code: 'dsh-damping/prompt-images-invalid', message: 'image data is required' }
    }
    if (name !== undefined && (typeof name !== 'string' || name.length > 200)) {
      return { ok: false, code: 'dsh-damping/prompt-images-invalid', message: 'invalid image name' }
    }
    totalDataChars += data.length
    if (totalDataChars > PROMPT_OPTIMIZE_MAX_IMAGE_DATA_CHARS) {
      return { ok: false, code: 'dsh-damping/prompt-images-too-large', message: 'images are too large for prompt optimization' }
    }
    images.push({
      mediaType: mediaType as PromptOptimizeImageMediaType,
      data,
      ...(typeof name === 'string' && name !== '' ? { name } : {}),
    })
  }
  return { ok: true, images }
}

export function buildPromptOptimizeUserParts(
  prompt: string,
  images: readonly PromptOptimizeImage[] = [],
): readonly unknown[] {
  return [
    ...images.map(image => ({ type: 'image' as const, ...image })),
    { type: 'text' as const, text: prompt },
  ]
}

export function buildPromptOptimizeMessages(
  prompt: string,
  userContent: readonly unknown[] = [{ type: 'text', text: prompt }],
): readonly PromptOptimizeMessage[] {
  return [
    { role: 'system', content: [{ type: 'text', text: PROMPT_OPTIMIZE_SYSTEM }] },
    { role: 'user', content: userContent },
  ]
}
