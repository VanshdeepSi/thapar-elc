import { useEffect, useRef, useState, useMemo, useCallback } from 'react'

export interface StageNode {
  sem: string
  label: string
  title: string
  topics: string
  count: number
  cumulative: number
  total: number
  nodeIndex: number
}

export const STAGES: StageNode[] = [
  {
    sem: '1',
    label: 'S-I',
    title: 'Fundamental Tools',
    topics: 'Precision hand tools, CAD drafting, chemical PCB etching, microcontroller control.',
    count: 2,
    cumulative: 2,
    total: 26,
    nodeIndex: 0,
  },
  {
    sem: '2',
    label: 'S-II',
    title: 'Robotics & Vision',
    topics: 'Multi-axis robotic arms, mobile application architecture, OpenCV image processing.',
    count: 5,
    cumulative: 7,
    total: 26,
    nodeIndex: 1,
  },
  {
    sem: '3',
    label: 'S-III',
    title: 'Systems & Power',
    topics:
      'Edge & cloud IoT networks, firewall defense, linear power supplies, DC motor rewinding.',
    count: 6,
    cumulative: 13,
    total: 26,
    nodeIndex: 2,
  },
  {
    sem: '4',
    label: 'S-IV',
    title: 'Kinematics & ML',
    topics: 'Wearable ML pipelines, network protocol security, 4-DOF servo kinematics.',
    count: 6,
    cumulative: 19,
    total: 26,
    nodeIndex: 3,
  },
  {
    sem: '5',
    label: 'S-V',
    title: 'Advanced Synthesis',
    topics: 'FPGA Verilog clocks, switch-mode power inverters, voice & vision autonomous systems.',
    count: 7,
    cumulative: 26,
    total: 26,
    nodeIndex: 4,
  },
]

// Curve geometry: rising smoothly from (32, 50) through 5 nodes
export const CURVE_POINTS = [
  { x: 32, y: 50 },
  { x: 96, y: 46 },
  { x: 256, y: 38 },
  { x: 416, y: 28 },
  { x: 576, y: 18 },
  { x: 736, y: 10 },
]

// Monotone cubic Hermite spline interpolation (Fritsch-Carlson algorithm: strictly monotonic, ZERO overshoot)
function buildMonotoneCubicPath(points: Array<{ x: number; y: number }>): string {
  const n = points.length
  if (n < 2) return ''
  const deltas: number[] = []
  const dxs: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const dx = points[i + 1].x - points[i].x
    dxs.push(dx)
    deltas.push((points[i + 1].y - points[i].y) / dx)
  }
  const m = new Array(n)
  m[0] = deltas[0]
  m[n - 1] = deltas[n - 2]
  for (let i = 1; i < n - 1; i++) {
    if (deltas[i - 1] * deltas[i] <= 0) {
      m[i] = 0
    } else {
      m[i] = (deltas[i - 1] + deltas[i]) / 2
    }
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(deltas[i]) < 1e-9) {
      m[i] = 0
      m[i + 1] = 0
    } else {
      const alpha = m[i] / deltas[i]
      const beta = m[i + 1] / deltas[i]
      const dist = alpha * alpha + beta * beta
      if (dist > 9) {
        const tau = 3 / Math.sqrt(dist)
        m[i] = tau * alpha * deltas[i]
        m[i + 1] = tau * beta * deltas[i]
      }
    }
  }
  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`
  for (let i = 0; i < n - 1; i++) {
    const p1 = points[i]
    const p2 = points[i + 1]
    const dx = dxs[i]
    const cp1x = p1.x + dx / 3
    const cp1y = p1.y + (m[i] * dx) / 3
    const cp2x = p2.x - dx / 3
    const cp2y = p2.y - (m[i + 1] * dx) / 3
    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return path
}

// Binary search for exact progress p where path point x equals targetX
function getNodeProgress(path: SVGPathElement, targetX: number): number {
  const totalLen = path.getTotalLength()
  if (totalLen <= 0) return 0
  let low = 0
  let high = totalLen
  for (let iter = 0; iter < 32; iter++) {
    const mid = (low + high) / 2
    const pt = path.getPointAtLength(mid)
    if (pt.x < targetX) {
      low = mid
    } else {
      high = mid
    }
  }
  return (low + high) / 2 / totalLen
}

interface RocketAscentCurveProps {
  selectedSemester?: string
  onSelectSemester?: (semester: string) => void
  visibleSemesters?: string[]
  groupBy?: string
}

export default function RocketAscentCurve({
  selectedSemester: _selectedSemester,
  onSelectSemester: _onSelectSemester,
  visibleSemesters,
  groupBy,
}: RocketAscentCurveProps) {
  const mainSvgRef = useRef<SVGSVGElement>(null)
  const mainPathRef = useRef<SVGPathElement>(null)
  const mainTrailRef = useRef<SVGPathElement>(null)
  const mainRocketRef = useRef<SVGGElement>(null)
  const readoutRef = useRef<HTMLSpanElement>(null)
  const stagePillRef = useRef<HTMLSpanElement>(null)
  const pctRef = useRef<HTMLSpanElement>(null)
  const nodeGroupRefs = useRef<Array<SVGGElement | null>>([])
  const mobileStageRefs = useRef<Array<HTMLSpanElement | null>>([])
  const totalLengthRef = useRef<number>(720)

  const [isMobileView, setIsMobileView] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 768,
  )

  const [flameFrame, setFlameFrame] = useState(0)
  const [spentBoosters, setSpentBoosters] = useState<
    Array<{ id: number; stageIdx: number; x: number; y: number }>
  >([])
  const [pulsingNode, setPulsingNode] = useState<number | null>(null)

  // Single progress state: p in [0, 1]
  const currentPRef = useRef(0)
  const targetPRef = useRef(0)
  const lastPRef = useRef(0)
  const lastCrossedNodeRef = useRef(-1)
  const lastTimeRef = useRef(performance.now())
  const animFrameRef = useRef<number | null>(null)

  // Anchor values p_1..p_5
  const nodeAnchorsRef = useRef<number[]>([0.09, 0.31, 0.54, 0.76, 0.98])

  // Path definition
  const pathD = useMemo(() => buildMonotoneCubicPath(CURVE_POINTS), [])

  // Flame flicker 2-frame loop
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return
    const interval = setInterval(() => {
      setFlameFrame((f) => (f === 0 ? 1 : 0))
    }, 120)
    return () => clearInterval(interval)
  }, [])

  // Compute node anchor fractions p_1..p_5 and true user-space length on mount / resize
  const measureAnchors = useCallback(() => {
    const path = mainPathRef.current
    if (path) {
      const totalLength = path.getTotalLength()
      totalLengthRef.current = totalLength
      if (mainTrailRef.current) {
        mainTrailRef.current.style.strokeDasharray = `${totalLength}`
      }
      nodeAnchorsRef.current = STAGES.map((_s, idx) => {
        const targetX = CURVE_POINTS[idx + 1].x
        return getNodeProgress(path, targetX)
      })
    }
  }, [])

  useEffect(() => {
    const syncViewport = () => {
      setIsMobileView(window.innerWidth <= 768)
      measureAnchors()
    }
    syncViewport()
    window.addEventListener('resize', syncViewport, { passive: true })

    let svgObserver: ResizeObserver | null = null
    if (mainSvgRef.current && typeof ResizeObserver !== 'undefined') {
      svgObserver = new ResizeObserver(measureAnchors)
      svgObserver.observe(mainSvgRef.current)
    }

    return () => {
      window.removeEventListener('resize', syncViewport)
      if (svgObserver) svgObserver.disconnect()
    }
  }, [measureAnchors])

  // Programmatic scroll handler for node clicks: offset is T_i - (stack + 24)
  const handleNodeClick = useCallback((sem: string) => {
    const el = document.getElementById(`sem-${sem}`)
    if (!el) return

    const headerEl = document.querySelector('.site-header') as HTMLElement | null
    const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 94
    const isMobile = window.innerWidth <= 768
    const telemetryH = isMobile ? 116 : 88
    const stack = headerBottom + telemetryH
    const T_i = el.getBoundingClientRect().top + window.scrollY

    window.scrollTo({ top: Math.max(0, T_i - (stack + 24)), behavior: 'smooth' })
  }, [])

  // Update visual elements directly via refs using shared user-space arc-length coordinates
  const updateVisuals = useCallback((p: number) => {
    const clampedP = Math.max(0, Math.min(1, p))
    const path = mainPathRef.current
    if (path) {
      const totalLength =
        totalLengthRef.current > 0 ? totalLengthRef.current : path.getTotalLength()
      if (totalLength > 0) {
        const L = clampedP * totalLength
        const pt = path.getPointAtLength(L)

        const p1 = path.getPointAtLength(Math.max(0, L - 3))
        const p2 = path.getPointAtLength(Math.min(totalLength, L + 3))
        const dy = p2.y - p1.y
        const dx = p2.x - p1.x
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI

        if (mainRocketRef.current) {
          mainRocketRef.current.setAttribute(
            'transform',
            `translate(${pt.x}, ${pt.y}) rotate(${angle})`,
          )
        }
        if (mainTrailRef.current) {
          mainTrailRef.current.style.strokeDasharray = `${totalLength}`
          mainTrailRef.current.style.strokeDashoffset = `${Math.max(0, totalLength - Math.max(0, L - 7))}`
        }
      }
    }

    // Highlight reached nodes and determine active stage
    const pAnchors = nodeAnchorsRef.current
    let activeStageIdx = 0
    for (let i = 0; i < 5; i++) {
      const reached = clampedP >= pAnchors[i] - 0.005
      const nodeEl = nodeGroupRefs.current[i]
      if (nodeEl) {
        nodeEl.classList.toggle('is-reached', reached)
      }
      const mobileStageEl = mobileStageRefs.current[i]
      if (mobileStageEl) {
        mobileStageEl.classList.toggle('is-reached', reached)
      }
      if (clampedP >= pAnchors[i] - 0.02) {
        activeStageIdx = i
      }
    }
    const stage = STAGES[activeStageIdx]
    const semRoman = stage.label.replace('S-', '')

    if (readoutRef.current) {
      readoutRef.current.textContent = `SEM ${semRoman} · ${stage.cumulative} / 26`
    }
    if (stagePillRef.current) {
      stagePillRef.current.textContent = `STAGE 0${activeStageIdx + 1} / 05`
    }
    if (pctRef.current) {
      pctRef.current.textContent = `${Math.round(clampedP * 100)}%`
    }
  }, [])

  // Compute target progress from scroll position: pure function of scroll
  const computeTarget = useCallback(() => {
    const scrollY = window.scrollY || window.pageYOffset

    const headerEl = document.querySelector('.site-header') as HTMLElement | null
    const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 94
    const isMobile = window.innerWidth <= 768
    const telemetryH = isMobile ? 116 : 88
    const stack = headerBottom + telemetryH

    // Reference line: yRef = window.scrollY + stack + 28
    const yRef = scrollY + stack + 28

    // Department / Matrix view mode: map target linearly from top of container to its bottom
    if (groupBy === 'matrix' || groupBy === 'department') {
      const container =
        document.querySelector('.activity-matrix-section') ||
        document.querySelector('.activity-directory-groups')
      if (container) {
        const rect = container.getBoundingClientRect()
        const top = rect.top + scrollY
        const height = rect.height
        const progress = Math.max(0, Math.min(1, (yRef - top) / Math.max(1, height)))
        return progress
      }
      return 0
    }

    const pAnchors = nodeAnchorsRef.current
    const visibleList =
      visibleSemesters && visibleSemesters.length > 0 ? visibleSemesters : ['1', '2', '3', '4', '5']

    const sectionAnchors: Array<{ sem: string; idx: number; p: number; T: number }> = []
    for (const sem of visibleList) {
      const el = document.getElementById(`sem-${sem}`)
      if (el) {
        const rect = el.getBoundingClientRect()
        const T_i = rect.top + scrollY
        const idx = Number(sem) - 1
        sectionAnchors.push({ sem, idx, p: pAnchors[idx], T: T_i })
      }
    }

    if (sectionAnchors.length === 0) return 0
    if (sectionAnchors.length === 1) return sectionAnchors[0].p

    const first = sectionAnchors[0]
    const last = sectionAnchors[sectionAnchors.length - 1]

    // When yRef <= T_1: target = p_1 * clamp((window.scrollY) / Math.max(1, T_1 - stack - 28), 0, 1)
    if (yRef <= first.T) {
      const denom = Math.max(1, first.T - stack - 28)
      const ratio = Math.max(0, Math.min(1, scrollY / denom))
      return first.p * ratio
    }

    // Between T_i and T_(i+1): target = lerp(p_i, p_(i+1), (yRef - T_i) / (T_(i+1) - T_i))
    for (let j = 0; j < sectionAnchors.length - 1; j++) {
      const curr = sectionAnchors[j]
      const next = sectionAnchors[j + 1]
      if (yRef >= curr.T && yRef < next.T) {
        const ratio = (yRef - curr.T) / Math.max(1, next.T - curr.T)
        return curr.p + Math.max(0, Math.min(1, ratio)) * (next.p - curr.p)
      }
    }

    // When yRef >= T_5: target = lerp(p_5, 1.0, clamp((yRef - T_5) / 320, 0, 1))
    const overRatio = Math.max(0, Math.min(1, (yRef - last.T) / 320))
    return last.p + overRatio * (1.0 - last.p)
  }, [groupBy, visibleSemesters])

  // Single rAF smoothing loop
  useEffect(() => {
    const handleScroll = () => {
      targetPRef.current = computeTarget()
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })

    // ResizeObserver on page content to react to DOM layout/filter shifts
    let domObserver: ResizeObserver | null = null
    const pageContent = document.getElementById('page-content')
    if (pageContent && typeof ResizeObserver !== 'undefined') {
      domObserver = new ResizeObserver(handleScroll)
      domObserver.observe(pageContent)
    }

    handleScroll()

    const loop = (now: number) => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (prefersReduced) {
        currentPRef.current = targetPRef.current
        updateVisuals(currentPRef.current)
        animFrameRef.current = requestAnimationFrame(loop)
        return
      }

      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05)
      lastTimeRef.current = now

      const delta = targetPRef.current - currentPRef.current
      if (Math.abs(delta) < 0.0005) {
        currentPRef.current = targetPRef.current
      } else {
        let step = delta * (1 - Math.exp(-dt / 0.12))
        const totalLen = mainPathRef.current?.getTotalLength() || 720
        const maxStepP = 5.5 / totalLen
        if (Math.abs(step) > maxStepP) {
          step = Math.sign(step) * maxStepP
        }
        currentPRef.current += step
      }

      const current = currentPRef.current
      updateVisuals(current)

      // Stage-separation hygiene: only spawn a .spent-booster-glyph when current crosses p_i upward
      const prev = lastPRef.current
      const pAnchors = nodeAnchorsRef.current
      for (let i = 0; i < 5; i++) {
        const p_i = pAnchors[i]
        if (prev < p_i && current >= p_i) {
          if (lastCrossedNodeRef.current !== i) {
            lastCrossedNodeRef.current = i
            const path = mainPathRef.current
            if (path && !prefersReduced && i > 0) {
              const pt = path.getPointAtLength(p_i * path.getTotalLength())
              const boosterId = Date.now() + i
              setSpentBoosters((prevList) => {
                const filtered = prevList.filter((b) => b.stageIdx !== i)
                return [...filtered, { id: boosterId, stageIdx: i, x: pt.x, y: pt.y }]
              })
              setPulsingNode(i)
              setTimeout(() => setPulsingNode(null), 700)
              setTimeout(() => {
                setSpentBoosters((prevList) => prevList.filter((b) => b.id !== boosterId))
              }, 700)
            }
          }
        } else if (current < p_i - 0.02 && lastCrossedNodeRef.current === i) {
          lastCrossedNodeRef.current = i - 1
        }
      }
      lastPRef.current = current

      animFrameRef.current = requestAnimationFrame(loop)
    }

    lastTimeRef.current = performance.now()
    animFrameRef.current = requestAnimationFrame(loop)

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      if (domObserver) domObserver.disconnect()
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [computeTarget, updateVisuals])

  return (
    <div className="telemetry-ribbon" role="region" aria-label="Curricular Trajectory Telemetry">
      {/* Left Column (220px): Kicker + Live Stage Readout */}
      <div className="telemetry-col-left">
        <span className="telemetry-kicker font-mono">CURRICULAR TRAJECTORY</span>
        <span ref={readoutRef} className="telemetry-readout font-mono">
          SEM I · 2 / 26
        </span>
      </div>

      {/* Center Column (1fr): Single SVG Telemetry Graph */}
      <div className="telemetry-col-center">
        <svg
          ref={mainSvgRef}
          id="ascentCurveSvg"
          viewBox={isMobileView ? '24 2 752 56' : '0 0 800 76'}
          preserveAspectRatio="xMidYMid meet"
          role="group"
          aria-label="Five semester cumulative machine building progression"
        >
          {/* Baseline at y = 50 */}
          <line
            x1="24"
            y1="50"
            x2="776"
            y2="50"
            stroke="#D6DAD4"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />

          {/* Vertical dotted drop lines from each node (x_i, y_i + 4) down to baseline (x_i, 50) */}
          {STAGES.map((_s, idx) => {
            const pt = CURVE_POINTS[idx + 1]
            return (
              <line
                key={`dropline-${idx}`}
                x1={pt.x}
                y1={pt.y + 4}
                x2={pt.x}
                y2={50}
                stroke="#CAD5E0"
                strokeWidth="1"
                strokeDasharray="2 2"
                vectorEffect="non-scaling-stroke"
              />
            )
          })}

          {/* Baseline tick marks at (x_i, 47) to (x_i, 54) */}
          {STAGES.map((_s, idx) => {
            const pt = CURVE_POINTS[idx + 1]
            return (
              <line
                key={`tick-${idx}`}
                x1={pt.x}
                y1={47}
                x2={pt.x}
                y2={54}
                stroke="#163354"
                strokeWidth="1.25"
                vectorEffect="non-scaling-stroke"
              />
            )
          })}

          {/* Node labels placed strictly below baseline at y = 68 */}
          {STAGES.map((s, idx) => {
            const pt = CURVE_POINTS[idx + 1]
            return (
              <text
                key={`label-${s.sem}`}
                x={pt.x}
                y={68}
                textAnchor="middle"
                className="ascent-baseline-label font-mono"
                fontSize="11"
                fontFamily="'IBM Plex Mono', monospace"
                fontWeight="600"
                fill="#163354"
              >
                {s.label} · {s.cumulative}/26
              </text>
            )
          })}

          {/* Inactive Base Path */}
          <path
            ref={mainPathRef}
            id="ascentPath"
            d={pathD}
            stroke="#CAD5E0"
            strokeWidth="2"
            fill="none"
          />

          {/* Active Trailing Path */}
          <path
            ref={mainTrailRef}
            id="ascentTrail"
            d={pathD}
            stroke="#163354"
            strokeWidth="2.5"
            fill="none"
            strokeDasharray="1000"
            strokeDashoffset="1000"
          />

          {/* Spent Booster Glyphs */}
          {spentBoosters.map((b) => (
            <g key={b.id} className="spent-booster-glyph" transform={`translate(${b.x}, ${b.y})`}>
              <rect x="-2.5" y="0" width="5" height="3" rx="0.5" fill="#BE1E2D" opacity="0.8" />
            </g>
          ))}

          {/* 5 Stage Nodes on the curve (Points ARE on that path) */}
          {STAGES.map((s, idx) => {
            const pt = CURVE_POINTS[idx + 1]
            const isPulsing = pulsingNode === idx

            return (
              <g
                key={s.sem}
                ref={(el) => {
                  nodeGroupRefs.current[idx] = el
                }}
                className={`ascent-node-group ${isPulsing ? 'is-pulsing' : ''}`}
                transform={`translate(${pt.x}, ${pt.y})`}
              >
                <circle
                  className="ascent-node-ring"
                  r={6}
                  stroke="#163354"
                  strokeWidth="1.5"
                  fill="#FAF9F6"
                />
                <circle className="ascent-node-dot" cx="0" cy="0" r="3" fill="#163354" />
                <circle
                  cx="0"
                  cy="0"
                  r="16"
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`Semester ${s.sem} (${s.label}): ${s.cumulative} of 26 cumulative activities. Click to jump.`}
                  onClick={() => handleNodeClick(s.sem)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleNodeClick(s.sem)
                    }
                  }}
                />
              </g>
            )
          })}

          {/* Red Rocket Follower Glyph */}
          <g
            ref={mainRocketRef}
            className="ascent-rocket-follower"
            transform={`translate(${CURVE_POINTS[0].x}, ${CURVE_POINTS[0].y})`}
          >
            {/* Focal center anchor at exact path point (0, 0) */}
            <circle className="rocket-focal-center" cx="0" cy="0" r="0.1" opacity="0" />

            <g className="rocket-scale-wrap">
              {/* Rocket Body */}
              <path d="M 10 0 L 2 -3 L -8 -3 L -8 3 L 2 3 Z" fill="#BE1E2D" />
              {/* Swept Fins */}
              <path d="M -3 -3 L -10 -6 L -8 -3 Z" fill="#BE1E2D" />
              <path d="M -3 3 L -10 6 L -8 3 Z" fill="#BE1E2D" />
              {/* Nozzle collar */}
              <rect x="-10" y="-1.5" width="2" height="3" fill="#163354" rx="0.5" />
              {/* 2-Frame Oscillating Flame */}
              <path
                d={
                  flameFrame === 0
                    ? 'M -10 -1 L -16 -0.5 L -13 0 L -16 0.5 L -10 1 Z'
                    : 'M -10 -1.5 L -18 -0.8 L -14 0 L -18 0.8 L -10 1.5 Z'
                }
                fill="#E26A2C"
                opacity="0.9"
              />
            </g>
          </g>
        </svg>

        <div className="telemetry-mobile-stages font-mono" aria-hidden="true">
          {STAGES.map((s, idx) => (
            <span
              key={`mob-stage-${s.sem}`}
              ref={(el) => {
                mobileStageRefs.current[idx] = el
              }}
            >
              {s.label} · {s.cumulative}/26
            </span>
          ))}
        </div>
      </div>

      {/* Right Column (150px): Compact Progress Pill */}
      <div className="telemetry-col-right">
        <div className="telemetry-pill font-mono">
          <span ref={stagePillRef}>STAGE 01 / 05</span>
          <span className="telemetry-pill-sep">·</span>
          <span ref={pctRef}>8%</span>
        </div>
      </div>
    </div>
  )
}
