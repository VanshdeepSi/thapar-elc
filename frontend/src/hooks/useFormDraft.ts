import { useCallback, useEffect, useRef, useState } from 'react'
import { useSession } from './useSession'

/**
 * Keeps a long form's unsaved values in this browser tab (sessionStorage, per account), so an
 * expired session or an accidental reload does not lose them. Values are saved only once they
 * differ from what the form started with, restored once the form is ready, and removed after a
 * successful save with `clear()`. Files are never stored; leave them out of `value`.
 */
export default function useFormDraft<T>(
  key: string | null,
  value: T,
  restore: (saved: T) => void,
  ready = true,
) {
  const { user } = useSession()
  const storageKey = key && user ? `elc-draft:${user.id}:${key}` : null
  const baseline = useRef<string | null>(null)
  const cleared = useRef(false)
  const [restored, setRestored] = useState(false)
  const serialized = JSON.stringify(value)

  useEffect(() => {
    if (!storageKey || !ready || baseline.current !== null) return
    baseline.current = serialized
    try {
      const saved = sessionStorage.getItem(storageKey)
      if (saved && saved !== serialized) {
        restore(JSON.parse(saved) as T)
        setRestored(true)
      }
    } catch {
      // Storage can be unavailable or hold an outdated shape; the form starts empty instead.
    }
    // Restore runs once per form, when its initial values are known.
  }, [storageKey, ready])

  useEffect(() => {
    if (!storageKey || baseline.current === null || cleared.current) return
    const timer = window.setTimeout(() => {
      try {
        if (serialized === baseline.current) sessionStorage.removeItem(storageKey)
        else sessionStorage.setItem(storageKey, serialized)
      } catch {
        // A full or blocked storage only means no draft is kept.
      }
    }, 250)
    return () => window.clearTimeout(timer)
  }, [storageKey, serialized])

  const clear = useCallback(() => {
    cleared.current = true
    setRestored(false)
    if (!storageKey) return
    try {
      sessionStorage.removeItem(storageKey)
    } catch {
      // Nothing to remove.
    }
  }, [storageKey])

  /** Hide the "restored" notice; resetting the form to its start values also drops the draft. */
  const dismiss = useCallback(() => setRestored(false), [])

  return { restored, clear, dismiss }
}
