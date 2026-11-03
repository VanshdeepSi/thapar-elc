import { useRef } from 'react'
import { useInView } from 'framer-motion'
import useReducedMotion from '../hooks/useReducedMotion'

export default function HeroBackdrop() {
  const backdrop = useRef<HTMLDivElement>(null)
  const visible = useInView(backdrop)
  const reducedMotion = useReducedMotion()

  return (
    <div
      ref={backdrop}
      className="hero-backdrop"
      aria-hidden="true"
      data-animate={visible && !reducedMotion}
    >
      <span className="hero-dot-grid" />
    </div>
  )
}
