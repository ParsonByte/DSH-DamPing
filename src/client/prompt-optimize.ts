import {
  PROMPT_OPTIMIZE_ROUTE,
  normalizePromptOptimizeImages,
  type PromptOptimizeImage,
} from '../core/prompt-optimize'

export class PromptOptimizeError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
    this.name = 'PromptOptimizeError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export async function requestPromptOptimization(
  sessionId: string,
  prompt: string,
  images: readonly PromptOptimizeImage[],
  signal: AbortSignal,
): Promise<string> {
  let response: Response
  try {
    response = await fetch(PROMPT_OPTIMIZE_ROUTE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId, prompt, ...(images.length === 0 ? {} : { images }) }),
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new PromptOptimizeError('network', 'prompt optimization request failed')
  }
  let parsed: unknown
  try {
    parsed = await response.json()
  } catch {
    throw new PromptOptimizeError('invalid-response', 'prompt optimization returned invalid JSON')
  }
  const envelope = isRecord(parsed) ? parsed : null
  if (!response.ok) throw new PromptOptimizeError(String(response.status), 'prompt optimization failed')
  if (envelope?.ok !== true) {
    const error = isRecord(envelope?.error) ? envelope.error : null
    throw new PromptOptimizeError(
      typeof error?.code === 'string' ? error.code : 'optimize-failed',
      typeof error?.message === 'string' ? error.message : 'prompt optimization failed',
    )
  }
  if (typeof envelope.optimized !== 'string' || envelope.optimized.trim() === '') {
    throw new PromptOptimizeError('optimize-empty', 'prompt optimization returned no text')
  }
  return envelope.optimized
}

export function promptOptimizeImagesOf(attachments: readonly unknown[]): readonly PromptOptimizeImage[] {
  const images = attachments.filter(attachment => {
    if (attachment === null || typeof attachment !== 'object' || Array.isArray(attachment)) return false
    return (attachment as { type?: unknown }).type === 'image'
  })
  if (images.length === 0) return []
  const normalized = normalizePromptOptimizeImages(images)
  if (!normalized.ok) throw new PromptOptimizeError(normalized.code, normalized.message)
  return normalized.images
}

export function promptOptimizeErrorKey(error: unknown): string {
  const code = error instanceof PromptOptimizeError ? error.code : ''
  if (code === 'dsh-damping/prompt-too-long' || code === 'dsh-damping/prompt-optimize-too-long') {
    return 'prompt.errorTooLong'
  }
  if (code === 'dsh-damping/prompt-optimize-timeout') return 'prompt.errorTimeout'
  if (code === 'dsh-damping/session-unavailable' || code === 'dsh-damping/model-unavailable') {
    return 'prompt.errorUnavailable'
  }
  if (code === 'dsh-damping/prompt-images-too-many'
    || code === 'dsh-damping/prompt-images-too-large'
    || code === 'dsh-damping/prompt-images-invalid'
    || code === 'dsh-damping/prompt-images-unavailable') return 'prompt.errorImages'
  return 'prompt.error'
}
