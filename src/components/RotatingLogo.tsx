import { animate, motion, useMotionValue } from 'framer-motion'
import type { AnimationPlaybackControls } from 'framer-motion'
import { useEffect, useRef } from 'react'
import useReducedMotion from '../hooks/useReducedMotion'

// Logical coordinates follow the original 544 × 291 artwork; PNGs render at 4× resolution.
const panels = [
  { letter: 'E', x: 34, y: 32, width: 145, height: 173 },
  { letter: 'L', x: 194, y: 27, width: 134, height: 179 },
  { letter: 'C', x: 349, y: 35, width: 157, height: 174 },
]

export default function RotatingLogo() {
  const reduced = useReducedMotion()
  const e = useMotionValue(0)
  const l = useMotionValue(0)
  const c = useMotionValue(0)
  const rotations = [e, l, c]
  const busy = useRef(false)
  const generation = useRef(0)
  const animation = useRef<AnimationPlaybackControls | null>(null)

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

  async function spinLetters() {
    if (reduced || busy.current) return
    busy.current = true
    const run = ++generation.current
    try {
      // A block completes its full local-axis spin before the next one begins.
      for (const rotation of rotations) {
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
  }

  return (
    <button
      type="button"
      className="logo-stage"
      aria-label="ELC logo. Spin the blue blocks in order: E, then L, then C."
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') void spinLetters()
      }}
      onClick={() => void spinLetters()}
    >
      <span className="logo-object" aria-hidden="true">
        <img
          className="logo-caption"
          src="/images/elc-logo-caption-hires.png"
          alt=""
          width="2176"
          height="1164"
          fetchPriority="high"
        />
        {panels.map((panel, index) => (
          <span
            key={panel.letter}
            className="letter-perspective"
            style={{
              left: `${(panel.x / 544) * 100}%`,
              top: `${(panel.y / 291) * 100}%`,
              width: `${(panel.width / 544) * 100}%`,
              height: `${(panel.height / 291) * 100}%`,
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
              style={{ rotateX: rotations[index] }}
            />
          </span>
        ))}
      </span>
    </button>
  )
}
