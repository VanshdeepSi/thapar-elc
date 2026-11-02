import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion'
import type { AnimationPlaybackControls } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Rotate3D } from 'lucide-react'

export default function RotatingLogo({ motionEnabled }: { motionEnabled: boolean }) {
  const reduced = useReducedMotion()
  const enabled = motionEnabled && !reduced
  const e = useMotionValue(0)
  const l = useMotionValue(0)
  const c = useMotionValue(0)
  const rotations = [e, l, c]
  const busy = useRef(false)
  const generation = useRef(0)
  const animation = useRef<AnimationPlaybackControls | null>(null)
  const [activeLetter, setActiveLetter] = useState(-1)

  useEffect(() => {
    if (!enabled) {
      generation.current += 1
      animation.current?.stop()
      busy.current = false
      e.set(0)
      l.set(0)
      c.set(0)
      setActiveLetter(-1)
    }
    return () => {
      generation.current += 1
      animation.current?.stop()
      busy.current = false
    }
  }, [enabled, e, l, c])

  async function spinLetters() {
    if (!enabled || busy.current) return
    busy.current = true
    const run = ++generation.current
    try {
      // Each local axis completes a full roll before the next one starts.
      for (let index = 0; index < rotations.length; index += 1) {
        if (run !== generation.current) return
        setActiveLetter(index)
        animation.current = animate(rotations[index], 360, {
          duration: 0.85,
          ease: [0.45, 0, 0.2, 1],
        })
        await animation.current
        if (run !== generation.current) return
        rotations[index].set(0)
      }
    } finally {
      if (run === generation.current) {
        busy.current = false
        animation.current = null
        setActiveLetter(-1)
      }
    }
  }

  return (
    <div className="logo-experience">
      <motion.button
        type="button"
        className="logo-stage"
        aria-label="Spin the ELC letters in order: E, then L, then C. Hover, tap, or press Enter."
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') void spinLetters()
        }}
        onClick={() => void spinLetters()}
        initial={{ opacity: 0, y: enabled ? 24 : 0 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.15 }}
      >
        <div className="logo-object" aria-hidden="true">
          {['E', 'L', 'C'].map((letter, index) => (
            <div key={letter} className="letter-perspective">
              <motion.div
                className={`spin-letter spin-letter-${letter.toLowerCase()}`}
                data-letter={letter}
                data-spinning={activeLetter === index ? 'true' : 'false'}
                style={{ rotateX: enabled ? rotations[index] : 0 }}
              >
                {Array.from({ length: 10 }, (_, depth) => (
                  <span
                    key={depth}
                    className="letter-depth"
                    style={{ transform: `translateZ(${-depth * 2}px)` }}
                  >
                    {letter}
                  </span>
                ))}
                <span className="letter-face">{letter}</span>
                <span className="letter-back">{letter}</span>
              </motion.div>
              <span className="letter-word">{['Experiential', 'Learning', 'Centre'][index]}</span>
            </div>
          ))}
        </div>
      </motion.button>
      <div className="logo-caption">
        <Rotate3D size={15} strokeWidth={1.5} />
        <span>
          {activeLetter === -1
            ? 'A little nudge. A new perspective.'
            : `${['E', 'L', 'C'][activeLetter]} is taking a turn.`}
        </span>
        <span className="spin-order" aria-hidden="true">
          E <ArrowRight size={10} /> L <ArrowRight size={10} /> C
        </span>
      </div>
    </div>
  )
}
