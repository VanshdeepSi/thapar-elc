import { useRef, type ReactNode, type PointerEvent } from 'react'
import useReducedMotion from '../../hooks/useReducedMotion'

/** Pointer position changes the light and surface angle, never the hit target. */
export default function SpotlightCard({
  children,
  className = '',
  id,
}: {
  children: ReactNode
  className?: string
  id?: string
}) {
  const surface = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  function move(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType !== 'mouse') return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width))
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height))
    const style = surface.current!.style
    style.setProperty('--light-x', `${x * 100}%`)
    style.setProperty('--light-y', `${y * 100}%`)
    style.setProperty('--tilt-x', `${(0.5 - y) * 2.4}deg`)
    style.setProperty('--tilt-y', `${(x - 0.5) * 2.4}deg`)
  }
  function reset() {
    surface.current?.style.setProperty('--tilt-x', '0deg')
    surface.current?.style.setProperty('--tilt-y', '0deg')
  }
  return (
    <article
      id={id}
      className={`spotlight-card ${className}`}
      onPointerMove={move}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <div className="spotlight-surface" ref={surface}>
        {children}
      </div>
    </article>
  )
}
