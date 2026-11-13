import { motion } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import useReducedMotion from '../../hooks/useReducedMotion'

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
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(reduced)

  useEffect(() => {
    if (reduced || visible) return
    const el = ref.current
    if (!el) return

    const checkVisible = () => {
      const rect = el.getBoundingClientRect()
      const winH = window.innerHeight || document.documentElement.clientHeight
      if (rect.top <= winH - 40 && rect.bottom > 0) {
        setVisible(true)
        return true
      }
      if (rect.top < 0) {
        setVisible(true)
        return true
      }
      return false
    }

    if (checkVisible()) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight - 40) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
    )

    observer.observe(el)
    const onScroll = () => {
      if (checkVisible()) {
        observer.disconnect()
        window.removeEventListener('scroll', onScroll)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [reduced, visible])

  return (
    <motion.div
      ref={ref}
      id={id}
      className={className}
      initial={reduced ? false : { opacity: 0, y: 16 }}
      animate={reduced || visible ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
      transition={{ duration: reduced ? 0 : 0.45, ease: [0.2, 0.65, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}
