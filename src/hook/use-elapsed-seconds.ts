import { useEffect, useState } from 'react'

/** Seconds since the active wait began, for an unobtrusive progress cue. */
export function useElapsedSeconds(active: boolean): number {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!active) {
      setSeconds(0)
      return
    }
    const start = Date.now()
    setSeconds(0)
    const timer = setInterval(() => {
      setSeconds(Math.floor((Date.now() - start) / 1000))
    }, 1000)
    return () => { clearInterval(timer) }
  }, [active])
  return seconds
}
