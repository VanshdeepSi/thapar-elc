import { useEffect, useRef, useState } from 'react'
import { projects } from '../content'
import { drawRocketStage, drawTharEV, ROCKET_CYCLE_SECONDS } from './engineeringArtwork'
import useReducedMotion from '../hooks/useReducedMotion'

type SceneFrame = {
  width: number
  height: number
  time: number
  flight: number | null
  displayScale: number
}

// An illustrative engineering landscape, drawn in CSS-pixel coordinates at the display's DPR.
function drawScene(
  ctx: CanvasRenderingContext2D,
  { width: w, height: h, time, flight, displayScale }: SceneFrame,
) {
  const ink = '#163354'
  const base = h * 0.8
  const scale =
    w < 600
      ? 0.95
      : Math.min(1.8 * displayScale, Math.max(1.25, w / 800), (h * 0.8 - 50 * displayScale) / 182)
  const carScale =
    w < 600
      ? Math.max(0.74, w / 420)
      : Math.min(2.1 * displayScale, Math.max(1.4, w / 780), (h * 0.8 - 24) / 125)
  const roadTravel = time * 24 * displayScale
  const wave = (x: number, offset = 0) =>
    base +
    Math.sin(((x + roadTravel) / w) * Math.PI * 2.4 + offset) * 19 * displayScale +
    Math.sin(((x + roadTravel) / w) * Math.PI * 5) * 6 * displayScale
  const line = (points: number[][], color = ink, thickness = 1) => {
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.strokeStyle = color
    ctx.lineWidth = thickness
    ctx.stroke()
  }
  ctx.clearRect(0, 0, w, h)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Sparse registration marks keep the scene light and grounded in a technical drawing.
  for (let x = 24; x < w; x += 64) {
    line(
      [
        [x, base + 53],
        [x, base + 57],
      ],
      '#16335420',
    )
  }
  line(
    [
      [0, base + 55],
      [w, base + 55],
    ],
    '#16335412',
  )
  for (let n = 2; n >= 0; n--) {
    ctx.beginPath()
    for (let x = 0; x <= w + 3; x += 3) {
      const y = wave(x, n * 0.7) + n * 9
      if (!x) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = n === 0 ? '#163354a6' : '#16335420'
    ctx.lineWidth = n === 0 ? 1.3 : 0.8
    ctx.stroke()
    if (n === 0) {
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.closePath()
      const tint = ctx.createLinearGradient(0, base - 20, 0, h)
      tint.addColorStop(0, '#16335407')
      tint.addColorStop(1, '#16335400')
      ctx.fillStyle = tint
      ctx.fill()
    }
  }

  const towerX = w * 0.79
  const { rocketTop } = drawRocketStage(ctx, {
    x: towerX,
    floor: base + 8,
    scale,
    flight,
    height: h,
    width: w,
  })
  const carX = w * (w < 600 ? 0.28 : 0.23) + Math.sin(time * 0.2) * w * 0.006
  const rearContact = wave(carX - 51 * carScale)
  const frontContact = wave(carX + 47 * carScale)
  const slope = Math.atan2(frontContact - rearContact, 98 * carScale)
  const carY = (rearContact + frontContact) / 2
  drawTharEV(ctx, { x: carX, y: carY, pitch: slope, scale: carScale, distance: roadTravel })
  return { carX, carY, carScale, rocketX: towerX, rocketTop }
}

const thar = projects.find((project) => project.id === 'thar-ev')!

export default function EngineeringScene() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const inspector = useRef<HTMLDivElement>(null)
  const carButton = useRef<HTMLButtonElement>(null)
  const projectCard = useRef<HTMLDivElement>(null)
  const launchButton = useRef<HTMLButtonElement>(null)
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const suppressFocus = useRef(false)
  const pinned = useRef(false)
  const [inspecting, setInspecting] = useState(false)
  const cancelClose = () => {
    if (leaveTimer.current !== null) clearTimeout(leaveTimer.current)
    leaveTimer.current = null
  }
  const dismiss = (restoreFocus = false) => {
    cancelClose()
    pinned.current = false
    setInspecting(false)
    if (restoreFocus) {
      suppressFocus.current = true
      carButton.current?.focus({ preventScroll: true })
      suppressFocus.current = false
    }
  }
  useEffect(
    () => () => {
      if (leaveTimer.current !== null) clearTimeout(leaveTimer.current)
    },
    [],
  )
  useEffect(() => {
    if (!inspecting) return
    const closeOutside = (event: globalThis.PointerEvent) => {
      if (!inspector.current?.contains(event.target as Node)) dismiss()
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [inspecting])
  const clock = useRef(0)
  const flight = useRef<number | null>(null)
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const [running, setRunning] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    const el = canvas.current
    const context = el?.getContext('2d')
    if (!el || !context) return
    let frame = 0
    let visible = false
    let last = 0
    let width = 0
    let height = 0
    let displayScale = 1
    if (reduced) {
      flight.current = null
      setLaunching(false)
      setAnnouncement('')
    }
    const paint = () => {
      if (!width || !height) return
      const geometry = drawScene(context, {
        width,
        height,
        displayScale,
        time: clock.current,
        flight: flight.current,
      })
      if (inspector.current) {
        const size = 194 * geometry.carScale
        const left = Math.max(10, Math.min(width - size - 10, geometry.carX - size / 2))
        inspector.current.style.left = `${left}px`
        inspector.current.style.top = `${geometry.carY - 115 * geometry.carScale}px`
        inspector.current.style.width = `${size}px`
        inspector.current.style.height = `${125 * geometry.carScale}px`
        if (projectCard.current) {
          const cardWidth = projectCard.current.offsetWidth
          const cardLeft = Math.max(
            16,
            Math.min(width - cardWidth - 16, geometry.carX - cardWidth / 2),
          )
          projectCard.current.style.left = `${cardLeft - left}px`
        }
      }
      if (launchButton.current) {
        launchButton.current.style.left = `${geometry.rocketX}px`
        launchButton.current.style.top = `${Math.max(4, geometry.rocketTop - 70 * displayScale)}px`
      }
    }
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0
      last = now
      clock.current += dt
      if (flight.current !== null) {
        flight.current += dt
        if (flight.current >= ROCKET_CYCLE_SECONDS) {
          flight.current = null
          setLaunching(false)
          setAnnouncement('Flight complete. Ready for another launch.')
        }
      }
      paint()
      frame = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      last = 0
      const active = visible && !document.hidden && !reduced && !paused && !inspecting
      setRunning(active)
      paint()
      if (active) frame = requestAnimationFrame(tick)
    }
    const resize = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect()
      width = rect.width
      height = rect.height
      displayScale =
        width >= 1800 ? Math.max(1, Math.min(width / 1920, window.innerHeight / 1080, 2.5)) : 1
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      el.width = Math.round(width * dpr)
      el.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      paint()
    })
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    resize.observe(el)
    visibility.observe(el)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      visibility.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [reduced, paused, inspecting])

  return (
    <div className="engineering-scene" data-running={running}>
      <div className="scene-canvas-wrap">
        <canvas
          ref={canvas}
          role="img"
          aria-label="Engineering illustration: THAR-EV on a harmonic landscape beside a rocket launch platform."
        />
        <div
          ref={inspector}
          className="car-inspector"
          onPointerEnter={(event) => {
            cancelClose()
            if (event.pointerType === 'mouse') setInspecting(true)
          }}
          onPointerLeave={() => {
            if (!pinned.current && !inspector.current?.contains(document.activeElement)) {
              leaveTimer.current = setTimeout(() => setInspecting(false), 180)
            }
          }}
          onFocusCapture={() => {
            cancelClose()
            if (!suppressFocus.current) setInspecting(true)
          }}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) dismiss()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              dismiss(true)
            }
          }}
        >
          <button
            ref={carButton}
            className="car-hotspot"
            type="button"
            aria-label="Explore THAR-EV"
            aria-expanded={inspecting}
            aria-controls="thar-ev-preview"
            onClick={() => {
              pinned.current = true
              cancelClose()
              setInspecting(true)
            }}
          >
            <span className="car-tag">
              <strong>THAR-EV</strong>
              <span aria-hidden="true">+</span>
            </span>
          </button>
          {inspecting && (
            <div
              ref={projectCard}
              className="car-project-card"
              id="thar-ev-preview"
              role="region"
              aria-labelledby="thar-preview-title"
            >
              <div className="car-card-heading">
                <p>BUILT AT ELC / ELECTRIC MOBILITY</p>
                <button
                  className="car-card-close"
                  type="button"
                  aria-label="Close THAR-EV preview"
                  onClick={() => dismiss(true)}
                >
                  ×
                </button>
              </div>
              <img
                src={thar.photo.preview}
                alt={thar.photo.alt}
                width={thar.photo.width}
                height={thar.photo.height}
              />
              <h2 id="thar-preview-title">A Thar. Re-engineered.</h2>
              <p>
                A diesel Thar, converted into a working electric vehicle by an interdisciplinary
                student team.
              </p>
              <div className="car-card-footer">
                <span>2018—2023</span>
                <a href="#project-thar-ev" onClick={() => dismiss()}>
                  Explore the project ↗
                </a>
              </div>
            </div>
          )}
        </div>
        <button
          ref={launchButton}
          className="scene-launch"
          type="button"
          aria-label={launching ? 'In flight' : 'Launch rocket'}
          aria-description="Conceptual rocket illustration representing the Vertical Flight Society 2025 flight-systems project."
          title="Vertical Flight Society 2025 — flight systems"
          disabled={reduced || paused || launching || inspecting}
          onClick={() => {
            flight.current = 0
            setLaunching(true)
            setAnnouncement('Rocket launched.')
          }}
        >
          <strong className="rocket-project-name">VFS 2025</strong>
          <span>
            {launching ? 'In flight' : 'Launch rocket'} <span aria-hidden="true">↗</span>
          </span>
        </button>
      </div>
      <div className="scene-bottomline">
        <button
          className="scene-pause"
          type="button"
          disabled={reduced}
          aria-pressed={paused || reduced}
          onClick={() => setPaused(!paused)}
        >
          <span aria-hidden="true">{paused || reduced ? '▷' : 'Ⅱ'}</span>{' '}
          {reduced ? 'Motion reduced' : paused ? 'Play animation' : 'Pause animation'}
        </button>
      </div>
      <span className="visually-hidden" role="status">
        {announcement}
      </span>
    </div>
  )
}
