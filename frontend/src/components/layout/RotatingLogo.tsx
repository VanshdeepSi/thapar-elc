import { animate, motion, useMotionValue } from 'framer-motion'
import type { AnimationPlaybackControls } from 'framer-motion'
import { useCallback, useEffect, useRef } from 'react'
import type { MouseEventHandler, PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import useReducedMotion from '../../hooks/useReducedMotion'

// Logical coordinates follow the original 544 × 291 artwork; PNGs render at 4× resolution.
const panels = [
  { letter: 'E', x: 34, y: 32, width: 145, height: 173 },
  { letter: 'L', x: 194, y: 27, width: 134, height: 179 },
  { letter: 'C', x: 349, y: 35, width: 157, height: 174 },
]

export default function RotatingLogo({
  compact = false,
  onHomeClick,
}: {
  compact?: boolean
  onHomeClick?: MouseEventHandler<HTMLAnchorElement>
} = {}) {
  const reduced = useReducedMotion()
  const e = useMotionValue(0)
  const l = useMotionValue(0)
  const c = useMotionValue(0)
  const busy = useRef(false)
  const isHovered = useRef(false)
  const generation = useRef(0)
  const animation = useRef<AnimationPlaybackControls | null>(null)
  const initialTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const intervalTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const clearAutoTimers = useCallback(() => {
    if (initialTimerRef.current !== null) {
      clearTimeout(initialTimerRef.current)
      initialTimerRef.current = null
    }
    if (intervalTimerRef.current !== null) {
      clearInterval(intervalTimerRef.current)
      intervalTimerRef.current = null
    }
  }, [])

  const spinLetters = useCallback(async () => {
    if (reduced || busy.current) return
    busy.current = true
    const run = ++generation.current
    try {
      // A block completes its full local-axis spin before the next one begins.
      for (const rotation of [e, l, c]) {
        if (run !== generation.current) return
        animation.current = animate(rotation, 360, {
          duration: 0.85,
          ease: [0.45, 0, 0.2, 1],
        })
        await animation.current
        if (run !== generation.current) return
        rotation.set(0)
      }
    } finally {
      if (run === generation.current) {
        busy.current = false
        animation.current = null
      }
    }
  }, [reduced, e, l, c])

  const triggerAutoSpin = useCallback(() => {
    if (
      document.hidden ||
      reduced ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      isHovered.current ||
      busy.current
    ) {
      return
    }
    void spinLetters()
  }, [reduced, spinLetters])

  const startRepeatingTimer = useCallback(() => {
    clearAutoTimers()
    if (reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    intervalTimerRef.current = setInterval(() => {
      triggerAutoSpin()
    }, 6000)
  }, [clearAutoTimers, reduced, triggerAutoSpin])

  useEffect(() => {
    // Changing the preference during a spin cancels and restores all panels.
    generation.current += 1
    animation.current?.stop()
    busy.current = false
    e.set(0)
    l.set(0)
    c.set(0)
    return () => {
      generation.current += 1
      animation.current?.stop()
      busy.current = false
    }
  }, [reduced, e, l, c])

  useEffect(() => {
    clearAutoTimers()
    if (reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    initialTimerRef.current = setTimeout(() => {
      initialTimerRef.current = null
      triggerAutoSpin()
      startRepeatingTimer()
    }, 1800)

    return () => {
      clearAutoTimers()
    }
  }, [reduced, clearAutoTimers, triggerAutoSpin, startRepeatingTimer])

  const artwork = (
    <span className="logo-object" aria-hidden="true">
      {!compact && (
        <img
          className="logo-caption"
          src="/images/elc-logo-caption-hires.png"
          alt=""
          width="2176"
          height="1164"
          fetchPriority="high"
        />
      )}
      {panels.map((panel, index) => {
        const letterRotation = index === 0 ? e : index === 1 ? l : c
        return (
          <span
            key={panel.letter}
            className="letter-perspective"
            style={{
              left: `${((panel.x - (compact ? 34 : 0)) / (compact ? 472 : 544)) * 100}%`,
              top: `${((panel.y - (compact ? 27 : 0)) / (compact ? 182 : 291)) * 100}%`,
              width: `${(panel.width / (compact ? 472 : 544)) * 100}%`,
              height: `${(panel.height / (compact ? 182 : 291)) * 100}%`,
            }}
          >
            <motion.img
              className="spin-letter"
              data-letter={panel.letter}
              src={`/images/elc-block-${panel.letter.toLowerCase()}-hires.png`}
              alt=""
              width={panel.width * 4}
              height={panel.height * 4}
              fetchPriority="high"
              style={{ rotateX: letterRotation }}
            />
          </span>
        )
      })}
    </span>
  )
  const handlePointerEnter = (event?: PointerEvent<HTMLElement>) => {
    if (!event || event.pointerType === 'mouse') {
      isHovered.current = true
      clearAutoTimers()
      void spinLetters()
    }
  }
  const handlePointerLeave = (event?: PointerEvent<HTMLElement>) => {
    if (!event || event.pointerType === 'mouse' || isHovered.current) {
      isHovered.current = false
      clearAutoTimers()
      if (!reduced && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        initialTimerRef.current = setTimeout(() => {
          initialTimerRef.current = null
          triggerAutoSpin()
          startRepeatingTimer()
        }, 6000)
      }
    }
  }
  if (compact) {
    return (
      <Link
        to="/"
        className="institution-link logo-stage dock-logo"
        aria-label="Experiential Learning Centre — home"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        onMouseEnter={() => handlePointerEnter()}
        onMouseLeave={() => handlePointerLeave()}
        onFocus={() => void spinLetters()}
        onClick={(event) => {
          void spinLetters()
          onHomeClick?.(event)
        }}
      >
        {artwork}
      </Link>
    )
  }
  return (
    <button
      type="button"
      className="logo-stage"
      aria-label="ELC logo. Spin the blue blocks in order: E, then L, then C."
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      onMouseEnter={() => handlePointerEnter()}
      onMouseLeave={() => handlePointerLeave()}
      onClick={() => void spinLetters()}
    >
      {artwork}
    </button>
  )
}
