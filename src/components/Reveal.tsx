import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import useReducedMotion from '../hooks/useReducedMotion'

export default function Reveal({
  children,
  className,
  id,
}: {
  children: ReactNode
  className?: string
  id?: string
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      id={id}
      className={className}
      initial={reduced ? false : { opacity: 0, y: 16 }}
      animate={reduced ? { opacity: 1, y: 0 } : undefined}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: reduced ? 0 : 0.45, ease: [0.2, 0.65, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}
