import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

/** Notification tone and lifetime; zero duration keeps the notification until dismissed. */
export interface ToastOptions {
  tone?: 'success' | 'error' | 'info'
  duration?: number
}

interface ToastRecord {
  id: number
  text: string
  tone: NonNullable<ToastOptions['tone']>
  duration: number
}

const ToastContext = createContext<{
  items: ToastRecord[]
  toast: (text: string, options?: ToastOptions) => number
  dismiss: (id: number) => void
} | null>(null)

/** Owns portal notifications across route changes; installed once by PortalLayout. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastRecord[]>([])
  const sequence = useRef(0)
  const dismiss = useCallback(
    (id: number) => setItems((current) => current.filter((item) => item.id !== id)),
    [],
  )
  const toast = useCallback((text: string, options: ToastOptions = {}) => {
    const id = ++sequence.current
    const tone = options.tone ?? 'success'
    setItems((current) => [
      ...current,
      { id, text, tone, duration: options.duration ?? (tone === 'error' ? 0 : 5000) },
    ])
    return id
  }, [])
  const value = useMemo(() => ({ items, toast, dismiss }), [items, toast, dismiss])
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}

/** Returns toast(text, options?) and dismiss(id); errors and validation should remain inline. */
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside PortalLayout or ToastProvider')
  return { toast: context.toast, dismiss: context.dismiss }
}

function ToastItem({ item, dismiss }: { item: ToastRecord; dismiss: (id: number) => void }) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (hovered || focused || item.duration <= 0) return
    const timer = setTimeout(() => dismiss(item.id), item.duration)
    return () => clearTimeout(timer)
  }, [hovered, focused, item.id, item.duration, dismiss])
  return (
    <li
      className="portal-toast"
      data-tone={item.tone}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <p>{item.text}</p>
      <button type="button" aria-label={`Dismiss ${item.text}`} onClick={() => dismiss(item.id)}>
        Close
      </button>
    </li>
  )
}

/** One persistent polite live region for paper notifications; PortalLayout already mounts it. */
export function Toaster() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('Toaster must be used inside ToastProvider')
  return (
    <ol
      className="portal-toaster"
      aria-label="Notifications"
      aria-live="polite"
      aria-relevant="additions"
    >
      {context.items.map((item) => (
        <ToastItem key={item.id} item={item} dismiss={context.dismiss} />
      ))}
    </ol>
  )
}
