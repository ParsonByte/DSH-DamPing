import { useEffect, useState } from 'react'

export function usePresence(open: boolean, exitMs: number, reducedMotion: boolean): boolean {
  const [present, setPresent] = useState(open)

  useEffect(() => {
    if (open) setPresent(true)
  }, [open])

  useEffect(() => {
    if (open || !present) return
    if (reducedMotion) {
      setPresent(false)
      return
    }
    const timer = window.setTimeout(() => { setPresent(false) }, exitMs)
    return () => { window.clearTimeout(timer) }
  }, [open, present, exitMs, reducedMotion])

  return open || (!reducedMotion && present)
}
