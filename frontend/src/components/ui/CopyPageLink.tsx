import { useEffect, useRef, useState } from 'react'

export default function CopyPageLink({ path }: { path: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fallback = useRef<HTMLInputElement>(null)
  const url = new URL(path, window.location.origin).href
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  useEffect(() => {
    if (state === 'manual') {
      fallback.current?.focus()
      fallback.current?.select()
    }
  }, [state])
  return (
    <div className="copy-page-link">
      <button
        className="folio-button secondary"
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            setState('copied')
            if (timer.current) clearTimeout(timer.current)
            timer.current = setTimeout(() => setState('idle'), 2500)
          } catch {
            setState('manual')
          }
        }}
      >
        {state === 'copied' ? 'Link copied' : 'Copy page link'}{' '}
        <span aria-hidden="true">{state === 'copied' ? '✓' : '↗'}</span>
      </button>
      <span className="visually-hidden" role="status">
        {state === 'copied'
          ? 'Page link copied to clipboard.'
          : state === 'manual'
            ? 'Select and copy the page link below.'
            : ''}
      </span>
      {state === 'manual' && (
        <label>
          Page link
          <input
            ref={fallback}
            value={url}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
      )}
    </div>
  )
}
