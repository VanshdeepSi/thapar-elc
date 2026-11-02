import { motion, useReducedMotion, useSpring } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'

export default function MagneticLink({
  href,
  children,
  className = '',
  motionEnabled = true,
  ariaLabel,
}: {
  href: string
  children: ReactNode
  className?: string
  motionEnabled?: boolean
  ariaLabel?: string
}) {
  const x = useSpring(0, { stiffness: 160, damping: 20 })
  const y = useSpring(0, { stiffness: 160, damping: 20 })
  const reduced = useReducedMotion()
  return (
    <motion.a
      href={href}
      className={`magnetic-link ${className}`}
      style={{ x, y }}
      aria-label={ariaLabel}
      onPointerMove={(event) => {
        if (!motionEnabled || reduced || event.pointerType !== 'mouse') return
        const rect = event.currentTarget.getBoundingClientRect()
        x.set((event.clientX - rect.left - rect.width / 2) * 0.12)
        y.set((event.clientY - rect.top - rect.height / 2) * 0.18)
      }}
      onPointerLeave={() => {
        x.set(0)
        y.set(0)
      }}
    >
      <span>{children}</span>
      <span className="button-arrow">
        <ArrowUpRight size={19} strokeWidth={1.5} />
      </span>
    </motion.a>
  )
}
