import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

interface StatItem {
  idx: string
  value: string
  label: string
  detail: string
}

interface StudioWing {
  id: 'wing-a' | 'wing-b' | 'wing-c'
  code: string
  shortLabel: string
  title: string
  subtitle: string
  busbarSpec: string
  equipment: string
  meta: string
}

interface LedgerComparisonRow {
  dimension: string
  conventionalTitle: string
  conventionalText: string
  elcTitle: string
  elcText: string
}

interface CurricularStage {
  stage: string
  term: string
  title: string
  description: string
  builds: string
  outcome: string
  linkTo: string
  linkLabel: string
}

interface DepartmentConvergence {
  code: string
  name: string
  role: string
  tags: [string, string, string]
  coordinators: string
  activityDepartment?: string
}

const institutionalStats: StatItem[] = [
  {
    idx: '01',
    value: '2018',
    label: 'Established January',
    detail: 'Academic alliance conceived with the University of Waterloo, Canada.',
  },
  {
    idx: '02',
    value: '240',
    label: 'Concurrent Builders',
    detail: '60 roof-powered, networked workbenches across central wings.',
  },
  {
    idx: '03',
    value: '07',
    label: 'Participating Disciplines',
    detail: 'Biotech, Chemical, Civil, CSE, EIE, ECE, and Mechanical.',
  },
  {
    idx: '04',
    value: 'Sem 1–5',
    label: 'Curricular Spine',
    detail: 'Mandatory open-ended studio modules for every undergrad.',
  },
]

const studioWings: StudioWing[] = [
  {
    id: 'wing-a',
    code: 'WING A',
    shortLabel: 'Central Activity Core',
    title: 'WING A • CENTRAL ACTIVITY CORE',
    subtitle: '60 Roof-Fed Networked Benches',
    busbarSpec: '60 Benches • Overhead AC/DC Busbars • 1Gbps Ethernet Drop',
    equipment:
      'ESD-safe mat surfaces, 4-student interdisciplinary team pods (240 concurrent seats).',
    meta: '60 BENCHES • 240 SEATS • 1GBPS DROP',
  },
  {
    id: 'wing-b',
    code: 'WING B',
    shortLabel: 'Mechanical & Process Bay',
    title: 'WING B • MECHANICAL & PROCESS BAY',
    subtitle: 'Heavy Fabrication & Testing',
    busbarSpec: 'Three-Phase Tool Drops • Compressed Air • Load-Frame Slab',
    equipment: 'Multi-axis CNC laser cutters, FDM 3D printing farm, benchtop lathes, tensile rigs.',
    meta: 'CNC LASER • LATHE BAY • TENSILE RIGS',
  },
  {
    id: 'wing-c',
    code: 'WING C',
    shortLabel: 'Electronics, IoT & Arena',
    title: 'WING C • ELECTRONICS, IOT & ROBOTICS ARENA',
    subtitle: 'Mechatronics & Edge AI',
    busbarSpec: 'Regulated Bench Rails • Isolated RF Ground • Arena Optical Grid',
    equipment:
      'DSO oscilloscopes, chemical PCB etching station, FPGA benches, drone/rover test grid.',
    meta: 'DSO / PCB LAB • FPGA • TEST ARENA',
  },
]

const corePrinciples = [
  {
    num: '01',
    id: 'feedback' as const,
    tag: 'EARLY IMMERSION',
    title: 'Failure-Safe Risk Taking',
    description:
      'Eliminates the anxiety of conventional exams. Early experiential modules are non-credit and project-graded, encouraging students to fail early, test bold hypotheses, and rebuild working physical hardware.',
  },
  {
    num: '02',
    id: 'synthesis' as const,
    tag: 'CROSS-DISCIPLINARY',
    title: 'Interdisciplinary Synthesis',
    description:
      'Breaks down departmental silos. Mechanical designers, electronics engineers, and computer vision programmers work side-by-side at networked workbenches, mirroring modern industrial R&D teams.',
  },
  {
    num: '03',
    id: 'step' as const,
    tag: 'CONTINUOUS ARC',
    title: 'Cornerstone to Capstone',
    description:
      'Hands-on engineering begins in Semester 1 and builds continuously through Semester 5, directly feeding into summer fellowships, national defense showcases, and flagship Capstone innovations.',
  },
]

const paradigmLedgerRows: LedgerComparisonRow[] = [
  {
    dimension: 'DIMENSION 01: PROBLEM FORMULATION',
    conventionalTitle: 'Prescriptive Manuals',
    conventionalText:
      'Step-by-step "recipe-book" procedures with predetermined answers known before testing begins.',
    elcTitle: 'Unsolved Real-World Problems',
    elcText:
      'Authentic design challenges requiring students to formulate and defend original physical solutions.',
  },
  {
    dimension: 'DIMENSION 02: TEAM TOPOLOGY',
    conventionalTitle: 'Departmental Silos',
    conventionalText:
      'Isolated single-discipline exercises completed purely for routine course compliance.',
    elcTitle: 'Cross-Branch Teams',
    elcText:
      'Mechanical, electrical, and software designers co-locating at 60 networked workbenches.',
  },
  {
    dimension: 'DIMENSION 03: EVALUATION METRIC',
    conventionalTitle: 'Report Formatting',
    conventionalText:
      'Graded on handwriting neatness, boilerplate theory regurgitation, and formula repetition.',
    elcTitle: 'Hardware Validation',
    elcText:
      'Graded on functioning physical prototypes, real-world data collection, and recovery from failure.',
  },
]

const curricularStages: CurricularStage[] = [
  {
    stage: 'STAGE 01',
    term: 'SEM 1–2',
    title: 'Foundational Dissection & Build',
    description:
      'Reverse engineering, basic fabrication, CAD/CAM literacy, and failure-safe non-credit prototyping.',
    builds:
      'Laser-cut mechanical linkages, chemical PCB etching, PVT air chamber, CAD assembly dissection.',
    outcome: 'Failure-safe tool certification.',
    linkTo: '/activities#sem-1',
    linkLabel: 'Explore Sem 1–2 Activities →',
  },
  {
    stage: 'STAGE 02',
    term: 'SEM 3–4',
    title: 'Mechatronics & Sensor Synthesis',
    description:
      'Embedded microcontrollers, actuation, PCB layout, and multi-disciplinary subsystem integration.',
    builds:
      '6-DOF Arduino robotic arm, edge/cloud IoT telemetry, linear power supply, DC motor stator rewinding.',
    outcome: 'Subsystem synthesis.',
    linkTo: '/activities#sem-3',
    linkLabel: 'Explore Sem 3–4 Activities →',
  },
  {
    stage: 'STAGE 03',
    term: 'SEM 5',
    title: 'Autonomous & System-Level Design',
    description:
      'Control algorithms, computer vision, industrial automation, and full-scale physical system validation.',
    builds:
      'Verilog HDL digital clock on FPGA, switch-mode power amplifier, vision & voice autonomous robot.',
    outcome: 'Full-system validation.',
    linkTo: '/activities#sem-5',
    linkLabel: 'Explore Sem 5 Activities →',
  },
  {
    stage: 'STAGE 04',
    term: 'SEM 6–8',
    title: 'Capstone & Research Incubation',
    description:
      'Feeding directly into flagship R&D (THAR-EV, Autonomous Rover, ThaparSat), defense showcases, and honours fellowships.',
    builds:
      '2-door THAR-EV conversion, drive-by-wire outdoor autonomous vehicle, Jee-1 PGIMER ventilator, ThaparSat chamber.',
    outcome: 'Flagship R&D & Capstone.',
    linkTo: '/projects',
    linkLabel: 'Explore Flagship Projects →',
  },
]

const departments: DepartmentConvergence[] = [
  {
    code: 'BT',
    name: 'Biotechnology',
    role: 'Healthcare device validation, biosensor interfaces, and environmental bioprocess instrumentation integrated onto cross-branch hardware pods.',
    tags: ['[JEE-1 VENTILATOR / CIBIOD]', '[EFFLUENT BIOSORPTION]', '[HEALTHCARE SENSING]'],
    coordinators: '2 Faculty Coordinators',
  },
  {
    code: 'CH',
    name: 'Chemical Engineering',
    role: 'Thermodynamic PVT experimental apparatus, industrial storage tank fluid dynamics, wastewater treatment design, and Soxhlet/Clevenger extraction rigs.',
    tags: ['[PVT AIR THERMODYNAMICS]', '[OVERHEAD STORAGE TANK]', '[WASTEWATER & EXTRACTION]'],
    coordinators: '1 Faculty Coordinator',
    activityDepartment: 'Chemical Engineering',
  },
  {
    code: 'CE',
    name: 'Civil Engineering',
    role: 'Structural load framing, material deformation testing assemblies, and hydraulic/environmental civil systems for multidisciplinary capstones.',
    tags: ['[STRUCTURAL LOAD FRAMES]', '[MATERIALS TESTING RIG]', '[FLUID INFRASTRUCTURE]'],
    coordinators: '1 Faculty Coordinator',
  },
  {
    code: 'CS',
    name: 'Computer Science & Engineering',
    role: 'Embedded Arduino & cloud-edge IoT pipelines, OpenCV computer vision, deep-learning NLP, network security, and vision/voice robotics software.',
    tags: ['[ARDUINO ROBOTIC ARM]', '[OPENCV VISION & NLP]', '[CLOUD-EDGE IOT & CYBER]'],
    coordinators: '2 Faculty Coordinators',
    activityDepartment: 'Computer Science',
  },
  {
    code: 'EIC',
    name: 'Electrical & Instrumentation',
    role: 'Smart home IoT switching, DC motor armature rewinding & no-load diagnostics, 4-DOF servo kinematics, and single-phase H-bridge switch-mode inverters.',
    tags: ['[H-BRIDGE INVERTER]', '[DC MOTOR REWINDING]', '[4-DOF SERVO KINEMATICS]'],
    coordinators: '2 Faculty Coordinators',
    activityDepartment: 'Electronics & Instrumentation',
  },
  {
    code: 'ECE',
    name: 'Electronics & Communication',
    role: 'Regulated LM317 power supply assembly, Python shape detection, ESP32 sensor nodes, Xilinx Vivado FPGA clocks, and tuned LC FM RF transmitters.',
    tags: ['[XILINX FPGA HDL CLOCK]', '[FM RF TRANSMITTER]', '[ESP32 IOT & LM317 PSU]'],
    coordinators: '2 Faculty Coordinators',
    activityDepartment: 'Electronics & Communication',
  },
  {
    code: 'ME',
    name: 'Mechanical Engineering',
    role: 'Drive-by-wire vehicle chassis fabrication, kinematic linkages, multi-axis CNC/CAD machining, and instrumented tensile/compression testing rigs.',
    tags: ['[THAR-EV POWERTRAIN]', '[6-DOF KINEMATICS]', '[MATERIALS TESTING RIG]'],
    coordinators: '2 Faculty Coordinators',
  },
]

const BENCH_ROWS = [0, 1, 2, 3, 4, 5]
const BENCH_COLS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

function PrincipleSchematic({ kind }: { kind: 'feedback' | 'synthesis' | 'step' }) {
  if (kind === 'feedback') {
    return (
      <svg
        viewBox="0 0 140 72"
        width="140"
        height="72"
        className="principle-schematic-svg"
        aria-hidden="true"
      >
        <rect
          x="8"
          y="14"
          width="24"
          height="16"
          rx="2"
          fill="#faf9f6"
          stroke="#163354"
          strokeWidth="1.2"
        />
        <rect
          x="44"
          y="14"
          width="24"
          height="16"
          rx="2"
          fill="#faf9f6"
          stroke="#163354"
          strokeWidth="1.2"
        />
        <rect
          x="80"
          y="14"
          width="24"
          height="16"
          rx="2"
          fill="#faf9f6"
          stroke="#163354"
          strokeWidth="1.2"
        />
        <rect
          x="114"
          y="14"
          width="18"
          height="16"
          rx="2"
          fill="#faf9f6"
          stroke="#be1e2d"
          strokeWidth="1.2"
        />
        <line x1="32" y1="22" x2="44" y2="22" stroke="#163354" strokeWidth="1.2" />
        <line x1="68" y1="22" x2="80" y2="22" stroke="#163354" strokeWidth="1.2" />
        <line x1="104" y1="22" x2="114" y2="22" stroke="#163354" strokeWidth="1.2" />
        <text
          x="20"
          y="25"
          textAnchor="middle"
          fontSize="6.5"
          fontFamily="'IBM Plex Mono', monospace"
          fill="#163354"
        >
          HYP
        </text>
        <text
          x="56"
          y="25"
          textAnchor="middle"
          fontSize="6.5"
          fontFamily="'IBM Plex Mono', monospace"
          fill="#163354"
        >
          BLD
        </text>
        <text
          x="92"
          y="25"
          textAnchor="middle"
          fontSize="6.5"
          fontFamily="'IBM Plex Mono', monospace"
          fill="#163354"
        >
          TST
        </text>
        <text
          x="123"
          y="25"
          textAnchor="middle"
          fontSize="6.5"
          fontFamily="'IBM Plex Mono', monospace"
          fill="#be1e2d"
        >
          ITR
        </text>
        {/* Return iteration loop draws on hover */}
        <path
          d="M 123 30 V 50 H 20 V 33"
          fill="none"
          stroke="#dcdad3"
          strokeWidth="1.2"
          strokeDasharray="3 2"
        />
        <path
          className="principle-feedback-arc"
          d="M 123 30 V 50 H 20 V 33"
          fill="none"
          stroke="#be1e2d"
          strokeWidth="1.6"
        />
        <polyline points="17,36 20,31 23,36" fill="none" stroke="#be1e2d" strokeWidth="1.3" />
        <text
          x="70"
          y="62"
          textAnchor="middle"
          fontSize="6.5"
          fontFamily="'IBM Plex Mono', monospace"
          fill="#6b4c4f"
        >
          FAIL-SAFE LOOP
        </text>
      </svg>
    )
  }

  if (kind === 'synthesis') {
    return (
      <svg
        viewBox="0 0 140 72"
        width="140"
        height="72"
        className="principle-schematic-svg"
        aria-hidden="true"
      >
        <text x="10" y="16" fontSize="7" fontFamily="'IBM Plex Mono', monospace" fill="#163354">
          MECH
        </text>
        <text x="10" y="38" fontSize="7" fontFamily="'IBM Plex Mono', monospace" fill="#163354">
          ELEC
        </text>
        <text x="10" y="60" fontSize="7" fontFamily="'IBM Plex Mono', monospace" fill="#163354">
          COMP
        </text>
        <path
          className="principle-vector"
          d="M 34 14 H 56 L 78 36"
          fill="none"
          stroke="#163354"
          strokeWidth="1.2"
        />
        <path
          className="principle-vector"
          d="M 34 36 H 78"
          fill="none"
          stroke="#be1e2d"
          strokeWidth="1.2"
        />
        <path
          className="principle-vector"
          d="M 34 58 H 56 L 78 36"
          fill="none"
          stroke="#163354"
          strokeWidth="1.2"
        />
        <circle
          className="principle-pulse-ring"
          cx="86"
          cy="36"
          r="13"
          fill="rgba(190, 30, 45, 0.08)"
          stroke="#be1e2d"
          strokeWidth="1"
        />
        <circle cx="86" cy="36" r="8" fill="#faf9f6" stroke="#163354" strokeWidth="1.4" />
        <line x1="94" y1="36" x2="112" y2="36" stroke="#163354" strokeWidth="1.4" />
        <rect x="112" y="28" width="22" height="16" rx="2" fill="#163354" />
        <text
          x="123"
          y="39"
          textAnchor="middle"
          fontSize="6.5"
          fontFamily="'IBM Plex Mono', monospace"
          fill="#ffffff"
        >
          SYS
        </text>
      </svg>
    )
  }

  const steps = [
    { x: 10, y: 54, label: 'S1', delay: '0ms' },
    { x: 34, y: 45, label: 'S2', delay: '45ms' },
    { x: 58, y: 36, label: 'S3', delay: '90ms' },
    { x: 82, y: 27, label: 'S4', delay: '135ms' },
    { x: 106, y: 18, label: 'S5', delay: '180ms' },
  ]

  return (
    <svg
      viewBox="0 0 140 72"
      width="140"
      height="72"
      className="principle-schematic-svg"
      aria-hidden="true"
    >
      <line x1="8" y1="62" x2="132" y2="62" stroke="#dcdad3" strokeWidth="1" />
      <path
        d="M 10 54 H 34 V 45 H 58 V 36 H 82 V 27 H 106 V 18 H 128"
        fill="none"
        stroke="#163354"
        strokeWidth="1.3"
      />
      {steps.map((s) => (
        <g key={s.label}>
          <circle
            className="principle-step-node"
            cx={s.x + 8}
            cy={s.y}
            r="3"
            fill="#faf9f6"
            stroke="#163354"
            strokeWidth="1.3"
            style={{ transitionDelay: s.delay }}
          />
          <text
            x={s.x + 8}
            y={s.y + 11}
            textAnchor="middle"
            fontSize="6.5"
            fontFamily="'IBM Plex Mono', monospace"
            fill="#57636d"
          >
            {s.label}
          </text>
        </g>
      ))}
      <rect x="118" y="8" width="16" height="14" rx="2" fill="#be1e2d" />
      <text
        x="126"
        y="18"
        textAnchor="middle"
        fontSize="6"
        fontFamily="'IBM Plex Mono', monospace"
        fill="#ffffff"
      >
        CAP
      </text>
    </svg>
  )
}

export default function AboutPage() {
  const [activeWingId, setActiveWingId] = useState<StudioWing['id']>('wing-a')
  const [activeStage, setActiveStage] = useState<number>(0)
  const [activeDept, setActiveDept] = useState<string>('ALL')

  // Dynamically measure floating header bottom edge for the fixed top paper shield
  useEffect(() => {
    const updateHeaderVar = () => {
      const headerEl = document.querySelector('.site-header') as HTMLElement | null
      const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 94
      document.documentElement.style.setProperty('--header-bottom', `${headerBottom}px`)
    }
    updateHeaderVar()
    const headerEl = document.querySelector('.site-header')
    let observer: ResizeObserver | null = null
    if (headerEl && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateHeaderVar)
      observer.observe(headerEl)
    }
    window.addEventListener('resize', updateHeaderVar, { passive: true })
    return () => {
      if (observer) observer.disconnect()
      window.removeEventListener('resize', updateHeaderVar)
    }
  }, [])

  const activeWing = studioWings.find((w) => w.id === activeWingId) || studioWings[0]
  const currentStage = curricularStages[activeStage]
  const progressPercent = `${((activeStage + 1) / curricularStages.length) * 100}%`

  const selectedDeptObj = departments.find((d) => d.code === activeDept) || null
  const deptLinkTo = selectedDeptObj?.activityDepartment
    ? `/activities?department=${encodeURIComponent(selectedDeptObj.activityDepartment)}`
    : '/activities'

  const handleSvgZoneKey = (e: React.KeyboardEvent, wingId: StudioWing['id']) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setActiveWingId(wingId)
    }
  }

  // Busbar x-positions align with columns 0..7 of .about-dept-pills 8-column grid
  const activeColIdx =
    activeDept === 'ALL' ? 0 : departments.findIndex((d) => d.code === activeDept) + 1
  const activeBusX = activeColIdx * 125 + 62.5

  return (
    <main id="page-content" className="centre-page inner-page about-page-wrapper" tabIndex={-1}>
      {/* ==================================================================
          SECTION 1: SCULPTURAL HERO & OPEN METRIC STRIP
          ================================================================== */}
      <section id="about-mandate" className="about-hero-section" aria-label="Institutional Mandate">
        <div className="centre-kicker font-mono">
          <span aria-hidden="true" />
          ESTABLISHED JANUARY 2018 • TIET PATIALA × UNIVERSITY OF WATERLOO
        </div>

        <h1 className="about-hero-heading font-display">
          An idea becomes <em className="font-serif-italic">understanding</em> when you build it.
        </h1>

        <div className="about-lead-grid">
          <div className="about-lead-col">
            <p className="about-lead-text font-body">
              The Experiential Learning Centre (ELC) is Thapar Institute’s open workshop and
              pedagogical proving ground. Conceived under the mentorship of the University of
              Waterloo, ELC eliminates prescriptive "recipe-book" labs by embedding authentic,
              open-ended design challenges into every semester of the undergraduate curriculum.
            </p>
          </div>
          <div className="about-epigraph-col">
            <div className="about-epigraph-rule" aria-hidden="true" />
            <blockquote className="about-epigraph-quote font-serif-italic">
              “Tell me and I forget. Teach me and I remember. Involve me and I learn.”
            </blockquote>
            <cite className="about-epigraph-author font-mono">Benjamin Franklin</cite>
          </div>
        </div>

        <div className="about-metric-strip" role="region" aria-label="Institutional Key Numbers">
          {institutionalStats.map((stat) => (
            <div key={stat.idx} className="about-metric-item">
              <span className="about-metric-idx font-mono">{stat.idx}</span>
              <div className="about-metric-value font-display">{stat.value}</div>
              <div className="about-metric-label font-body">{stat.label}</div>
              <p className="about-metric-detail font-body">{stat.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================================================================
          SECTION 2: ASYMMETRIC MAGAZINE SPREAD & FULL-SCALE CAD FLOORPLATE
          ================================================================== */}
      <section
        id="about-genesis"
        className="about-section about-genesis-spread"
        aria-label="The Waterloo Genesis"
      >
        <div className="about-spread-header">
          <div className="about-spread-title-col">
            <span className="about-section-kicker font-mono">01 • THE GENESIS</span>
            <h2 className="about-section-title font-display">
              Conceived with Waterloo. Built for <em className="font-serif-italic">real-world</em>{' '}
              impact.
            </h2>
          </div>
          <div className="about-spread-prose-col font-body">
            <p>
              In January 2018, Thapar Institute established the Experiential Learning Centre in
              direct partnership with <strong>Prof. Sanjeev Bedi</strong> (NSERC Design Chair at the
              University of Waterloo, Canada) to pioneer a fundamental transformation in
              undergraduate engineering education.
            </p>
            <p>
              Rather than following predetermined lab manuals with predictable outcomes, ELC was
              architected as an open-ended studio environment where students are handed authentic,
              unsolved design challenges. From their first semester, students test hypotheses at the
              workbench, measure physical loads, and iterate against real-world physics.
            </p>
          </div>
        </div>

        {/* Photographic Anchor + Clean Prof. Sanjeev Bedi Bookplate */}
        <div className="about-panoramic-anchor">
          <img
            src="/images/hero-workbench.jpg"
            alt="Students collaborating at central ELC networked workbenches"
            className="about-panoramic-img"
            width={1920}
            height={730}
            loading="eager"
          />

          <div className="about-spec-plate">
            <span className="about-plate-tag font-mono">FOUNDATIONAL ARCHITECT</span>
            <h3 className="about-plate-name font-display">Prof. Sanjeev Bedi</h3>
            <p className="about-plate-role font-mono">
              NSERC Design Chair • University of Waterloo, Canada
            </p>
            <p className="about-plate-caption font-serif-italic">
              “60 roof-powered, networked workbenches designed for 240 concurrent builders.”
            </p>
          </div>
        </div>

        {/* Full-Width Interactive Studio Floorplate Console */}
        <div
          className="about-floorplate-console"
          role="region"
          aria-label="Interactive CAD Architectural Floorplate"
        >
          {/* Left Column: Stacked Wing Selector Cards */}
          <div className="floorplate-controls" role="tablist" aria-label="ELC Studio Wings">
            <div className="floorplate-kicker font-mono">
              ARCHITECTURAL FLOORPLATE • 3 SPECIALIZED WINGS
            </div>
            <div className="floorplate-wing-list">
              {studioWings.map((wing) => {
                const isSelected = activeWingId === wing.id
                return (
                  <button
                    key={wing.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`floorplate-wing-btn ${isSelected ? 'is-active' : ''}`}
                    onClick={() => setActiveWingId(wing.id)}
                    onMouseEnter={() => setActiveWingId(wing.id)}
                  >
                    <div className="floorplate-wing-head">
                      <span className="floorplate-wing-title font-mono">{wing.title}</span>
                      <span className="floorplate-wing-sub font-display">{wing.subtitle}</span>
                    </div>
                    <p className="floorplate-wing-busbar font-mono">{wing.busbarSpec}</p>
                    <p className="floorplate-wing-equip font-body">{wing.equipment}</p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Column: Full-Scale 560x260 Interactive CAD Floorplan */}
          <div className="floorplate-canvas">
            <div className="floorplate-canvas-topbar">
              <span className="floorplate-canvas-label font-mono">
                ELC STUDIO FOOTPRINT • CAD PLAN VIEW
              </span>
              <span className="floorplate-canvas-badge font-mono">
                {activeWing.code} • {activeWing.shortLabel.toUpperCase()}
              </span>
            </div>

            <svg
              viewBox="0 0 560 260"
              className="floorplate-svg"
              role="group"
              aria-label="Interactive CAD floorplan of ELC Wings A, B, and C"
            >
              {/* Top Architectural Dimension Line */}
              <g aria-hidden="true">
                <line x1="24" y1="14" x2="536" y2="14" stroke="#163354" strokeWidth="0.9" />
                <line x1="24" y1="9" x2="24" y2="19" stroke="#163354" strokeWidth="1" />
                <line x1="536" y1="9" x2="536" y2="19" stroke="#163354" strokeWidth="1" />
                <rect x="155" y="6" width="250" height="16" fill="#faf9f6" />
                <text
                  x="280"
                  y="17"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fontWeight="600"
                  fill="#163354"
                >
                  60 BENCHES • 240 SEATS • 1GBPS DROP
                </text>
              </g>

              {/* Outer Structural Envelope */}
              <rect
                x="18"
                y="24"
                width="524"
                height="210"
                rx="2"
                fill="none"
                stroke="#163354"
                strokeWidth="1.2"
              />

              {/* WING A: Central Activity Core (6x10 Networked Bench Array) */}
              <g
                id="cad-wing-a"
                data-wing="wing-a"
                role="button"
                tabIndex={0}
                aria-label="Select Wing A: Central Activity Core, 60 Roof-Fed Networked Benches"
                className={`cad-wing-zone ${activeWingId === 'wing-a' ? 'is-active' : 'is-dimmed'}`}
                onClick={() => setActiveWingId('wing-a')}
                onKeyDown={(e) => handleSvgZoneKey(e, 'wing-a')}
              >
                <rect
                  x="26"
                  y="32"
                  width="268"
                  height="194"
                  rx="2"
                  fill={activeWingId === 'wing-a' ? 'rgba(190, 30, 45, 0.08)' : '#f7f6f1'}
                  stroke={activeWingId === 'wing-a' ? '#be1e2d' : '#163354'}
                  strokeWidth={activeWingId === 'wing-a' ? 2 : 1}
                />
                <text
                  x="36"
                  y="47"
                  fontSize="8.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fontWeight="600"
                  fill={activeWingId === 'wing-a' ? '#be1e2d' : '#163354'}
                >
                  WING A • CENTRAL ACTIVITY CORE (6×10 ARRAY)
                </text>
                {/* 60 Benches + Overhead Busbar Rails */}
                {BENCH_ROWS.map((rowIdx) => {
                  const rowY = 62 + rowIdx * 25
                  return (
                    <g key={rowIdx}>
                      <line
                        x1="36"
                        y1={rowY + 6}
                        x2="282"
                        y2={rowY + 6}
                        stroke={activeWingId === 'wing-a' ? '#be1e2d' : '#7b8794'}
                        strokeWidth="0.9"
                        strokeDasharray="3 2"
                      />
                      {BENCH_COLS.map((colIdx) => {
                        const benchX = 40 + colIdx * 24
                        return (
                          <g key={colIdx}>
                            <rect
                              x={benchX}
                              y={rowY}
                              width="16"
                              height="12"
                              rx="1"
                              fill="#faf9f6"
                              stroke="#163354"
                              strokeWidth="0.9"
                            />
                            <circle cx={benchX + 4} cy={rowY + 3} r="1" fill="#163354" />
                            <circle cx={benchX + 12} cy={rowY + 3} r="1" fill="#163354" />
                            <circle cx={benchX + 4} cy={rowY + 9} r="1" fill="#163354" />
                            <circle cx={benchX + 12} cy={rowY + 9} r="1" fill="#163354" />
                          </g>
                        )
                      })}
                    </g>
                  )
                })}
                <text
                  x="36"
                  y="218"
                  fontSize="7.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fill="#525e68"
                >
                  ROOF AC/DC BUSBARS • 4-SEAT INTERDISCIPLINARY PODS
                </text>
              </g>

              {/* WING B: Mechanical & Process Bay */}
              <g
                id="cad-wing-b"
                data-wing="wing-b"
                role="button"
                tabIndex={0}
                aria-label="Select Wing B: Mechanical and Process Bay"
                className={`cad-wing-zone ${activeWingId === 'wing-b' ? 'is-active' : 'is-dimmed'}`}
                onClick={() => setActiveWingId('wing-b')}
                onKeyDown={(e) => handleSvgZoneKey(e, 'wing-b')}
              >
                <rect
                  x="302"
                  y="32"
                  width="232"
                  height="94"
                  rx="2"
                  fill={activeWingId === 'wing-b' ? 'rgba(190, 30, 45, 0.08)' : '#f7f6f1'}
                  stroke={activeWingId === 'wing-b' ? '#be1e2d' : '#163354'}
                  strokeWidth={activeWingId === 'wing-b' ? 2 : 1}
                />
                <text
                  x="312"
                  y="47"
                  fontSize="8.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fontWeight="600"
                  fill={activeWingId === 'wing-b' ? '#be1e2d' : '#163354'}
                >
                  WING B • MECHANICAL &amp; PROCESS
                </text>
                {/* CNC Laser Gantry */}
                <rect
                  x="312"
                  y="56"
                  width="66"
                  height="58"
                  rx="1"
                  fill="#faf9f6"
                  stroke="#163354"
                  strokeWidth="1"
                />
                <line x1="312" y1="80" x2="378" y2="80" stroke="#163354" strokeWidth="0.9" />
                <line
                  x1="345"
                  y1="56"
                  x2="345"
                  y2="114"
                  stroke="#be1e2d"
                  strokeWidth="0.9"
                  strokeDasharray="2 2"
                />
                <circle cx="345" cy="80" r="2.5" fill="#be1e2d" />
                <text
                  x="345"
                  y="108"
                  textAnchor="middle"
                  fontSize="6.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fill="#163354"
                >
                  CNC LASER
                </text>

                {/* Lathe Line + Tensile Rig */}
                <rect
                  x="386"
                  y="56"
                  width="76"
                  height="27"
                  rx="1"
                  fill="#faf9f6"
                  stroke="#163354"
                  strokeWidth="1"
                />
                <line x1="394" y1="69" x2="454" y2="69" stroke="#163354" strokeWidth="1.2" />
                <text
                  x="424"
                  y="80"
                  textAnchor="middle"
                  fontSize="6.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fill="#163354"
                >
                  LATHE LINE
                </text>

                <rect
                  x="386"
                  y="88"
                  width="76"
                  height="26"
                  rx="1"
                  fill="#faf9f6"
                  stroke="#163354"
                  strokeWidth="1"
                />
                <rect
                  x="404"
                  y="93"
                  width="40"
                  height="10"
                  fill="none"
                  stroke="#be1e2d"
                  strokeWidth="0.9"
                />
                <text
                  x="424"
                  y="111"
                  textAnchor="middle"
                  fontSize="6.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fill="#163354"
                >
                  TENSILE RIG
                </text>

                {/* FDM Array */}
                <rect
                  x="470"
                  y="56"
                  width="54"
                  height="58"
                  rx="1"
                  fill="#faf9f6"
                  stroke="#163354"
                  strokeWidth="1"
                />
                <rect
                  x="478"
                  y="64"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="#163354"
                  strokeWidth="0.9"
                />
                <rect
                  x="500"
                  y="64"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="#be1e2d"
                  strokeWidth="0.9"
                />
                <rect
                  x="478"
                  y="86"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="#163354"
                  strokeWidth="0.9"
                />
                <rect
                  x="500"
                  y="86"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="#163354"
                  strokeWidth="0.9"
                />
                <text
                  x="497"
                  y="111"
                  textAnchor="middle"
                  fontSize="6.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fill="#163354"
                >
                  FDM ARRAY
                </text>
              </g>

              {/* WING C: Electronics, IoT & Robotics Arena */}
              <g
                id="cad-wing-c"
                data-wing="wing-c"
                role="button"
                tabIndex={0}
                aria-label="Select Wing C: Electronics, IoT and Robotics Arena"
                className={`cad-wing-zone ${activeWingId === 'wing-c' ? 'is-active' : 'is-dimmed'}`}
                onClick={() => setActiveWingId('wing-c')}
                onKeyDown={(e) => handleSvgZoneKey(e, 'wing-c')}
              >
                <rect
                  x="302"
                  y="134"
                  width="232"
                  height="92"
                  rx="2"
                  fill={activeWingId === 'wing-c' ? 'rgba(190, 30, 45, 0.08)' : '#f7f6f1'}
                  stroke={activeWingId === 'wing-c' ? '#be1e2d' : '#163354'}
                  strokeWidth={activeWingId === 'wing-c' ? 2 : 1}
                />
                <text
                  x="312"
                  y="149"
                  fontSize="8.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fontWeight="600"
                  fill={activeWingId === 'wing-c' ? '#be1e2d' : '#163354'}
                >
                  WING C • ELECTRONICS, IOT &amp; ARENA
                </text>
                {/* DSO + FPGA Bench */}
                <rect
                  x="312"
                  y="157"
                  width="80"
                  height="27"
                  rx="1"
                  fill="#faf9f6"
                  stroke="#163354"
                  strokeWidth="1"
                />
                <polyline
                  points="318,170 326,170 330,162 336,176 342,170 356,170"
                  fill="none"
                  stroke="#be1e2d"
                  strokeWidth="1"
                />
                <text
                  x="369"
                  y="173"
                  textAnchor="middle"
                  fontSize="6.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fill="#163354"
                >
                  DSO/FPGA
                </text>

                {/* PCB Etch Station */}
                <rect
                  x="312"
                  y="189"
                  width="80"
                  height="27"
                  rx="1"
                  fill="#faf9f6"
                  stroke="#163354"
                  strokeWidth="1"
                />
                <rect
                  x="319"
                  y="195"
                  width="16"
                  height="14"
                  fill="none"
                  stroke="#163354"
                  strokeWidth="0.9"
                />
                <text
                  x="364"
                  y="205"
                  textAnchor="middle"
                  fontSize="6.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fill="#163354"
                >
                  PCB ETCH
                </text>

                {/* Autonomous Test Arena */}
                <rect
                  x="400"
                  y="157"
                  width="124"
                  height="59"
                  rx="1"
                  fill="#faf9f6"
                  stroke="#163354"
                  strokeWidth="1"
                />
                <line x1="400" y1="176" x2="524" y2="176" stroke="#dcdad3" strokeWidth="0.8" />
                <line x1="400" y1="196" x2="524" y2="196" stroke="#dcdad3" strokeWidth="0.8" />
                <line x1="441" y1="157" x2="441" y2="216" stroke="#dcdad3" strokeWidth="0.8" />
                <line x1="482" y1="157" x2="482" y2="216" stroke="#dcdad3" strokeWidth="0.8" />
                <path
                  d="M 412 206 Q 454 166 510 172"
                  fill="none"
                  stroke="#be1e2d"
                  strokeWidth="1.3"
                  strokeDasharray="3 2"
                />
                <circle cx="510" cy="172" r="2.5" fill="#be1e2d" />
                <text
                  x="462"
                  y="211"
                  textAnchor="middle"
                  fontSize="6.5"
                  fontFamily="'IBM Plex Mono', monospace"
                  fill="#163354"
                >
                  ROVER / DRONE ARENA
                </text>
              </g>

              {/* Bottom Titleblock Strip */}
              <g aria-hidden="true">
                <text
                  x="18"
                  y="250"
                  fontSize="8"
                  fontFamily="'IBM Plex Mono', monospace"
                  fill="#525e68"
                >
                  CAD ARCHITECTURAL PLAN • TIET PATIALA
                </text>
                <rect x="284" y="238" width="258" height="17" rx="2" fill="#163354" />
                <text
                  x="413"
                  y="249.5"
                  textAnchor="middle"
                  fontSize="7.2"
                  fontFamily="'IBM Plex Mono', monospace"
                  fontWeight="600"
                  fill="#ffffff"
                >
                  ACTIVE: {activeWing.code} • {activeWing.meta}
                </text>
              </g>
            </svg>
          </div>
        </div>
      </section>

      {/* ==================================================================
          SECTION 3: FOUNDING PRINCIPLES & SYNCHRONIZED PARADIGM LEDGER
          ================================================================== */}
      <section
        id="about-tenets"
        className="about-section about-pedagogy-section"
        aria-label="Educational Architecture"
      >
        <div className="about-section-header">
          <span className="about-section-kicker font-mono">02 • CORE PRINCIPLES</span>
          <h2 className="about-section-title font-display">
            Three tenets of <em className="font-serif-italic">open engineering</em>.
          </h2>
        </div>

        {/* 4-Column Swiss Exhibition Principle Rows with Kinetic Schematics */}
        <div className="about-principles-rows" role="region" aria-label="Three Founding Principles">
          {corePrinciples.map((principle) => (
            <article key={principle.num} className="about-principle-row">
              <div className="about-principle-ghost font-display">{principle.num}</div>
              <div className="about-principle-lead">
                <span className="about-principle-tag font-mono">{principle.tag}</span>
                <h3 className="about-principle-name font-display">{principle.title}</h3>
              </div>
              <div className="about-principle-body font-body">
                <p>{principle.description}</p>
              </div>
              <div className="about-principle-schematic">
                <PrincipleSchematic kind={principle.id} />
              </div>
            </article>
          ))}
        </div>

        {/* Synchronized 3-Row Architectural Comparison Matrix */}
        <div className="about-paradigm-ledger" role="region" aria-label="Paradigm Shift Comparison">
          <div className="about-ledger-header">
            <div className="about-ledger-head-left">
              <span className="about-panel-tag font-mono">CONVENTIONAL RECIPE LABS</span>
              <h3 className="about-panel-title font-display">What ELC leaves behind</h3>
            </div>
            <div className="about-ledger-head-right">
              <span className="about-panel-tag font-mono">THE ELC STUDIO MODEL</span>
              <h3 className="about-panel-title font-display">How authentic engineering happens</h3>
            </div>
          </div>

          <div className="about-ledger-rows">
            {paradigmLedgerRows.map((row) => (
              <div key={row.dimension} className="about-ledger-row">
                <div className="about-ledger-axis-bar">
                  <div className="about-ledger-axis-left" aria-hidden="true" />
                  <div className="about-ledger-axis-right" aria-hidden="true" />
                  <span className="about-ledger-axis-badge font-mono">{row.dimension}</span>
                </div>
                <div className="about-ledger-cell-left font-body">
                  <span className="about-marker-cross font-mono" aria-hidden="true">
                    ×
                  </span>
                  <div>
                    <strong>{row.conventionalTitle}:</strong> {row.conventionalText}
                  </div>
                </div>
                <div className="about-ledger-cell-right font-body">
                  <span className="about-marker-arrow font-mono" aria-hidden="true">
                    →
                  </span>
                  <div>
                    <strong>{row.elcTitle}:</strong> {row.elcText}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================================================================
          SECTION 4: INTERACTIVE CURRICULAR SPINE & CONVERGENCE BUSBAR
          ================================================================== */}
      <section
        id="about-spine"
        className="about-section about-curriculum-section"
        aria-label="Curricular Spine"
      >
        <div className="about-section-header">
          <span className="about-section-kicker font-mono">03 • CURRICULAR SPINE</span>
          <h2 className="about-section-title font-display">
            From first-year dissection to <em className="font-serif-italic">senior capstone</em>.
          </h2>
          <p className="about-section-subtitle font-body">
            A continuous, multi-semester pedagogical arc engineered to turn freshmen into verified
            hardware builders.
          </p>
        </div>

        {/* Interactive 4-Stage Curricular Spine */}
        <div
          className="about-timeline-track"
          role="region"
          aria-label="4-Stage Progression Timeline"
        >
          <div className="about-timeline-baseline" aria-hidden="true" />
          <div
            className="about-timeline-fill"
            style={{ width: progressPercent }}
            aria-hidden="true"
          />

          <div className="about-timeline-grid">
            {curricularStages.map((stage, index) => {
              const isSelected = activeStage === index
              const isReached = index <= activeStage
              return (
                <button
                  key={stage.stage}
                  type="button"
                  aria-pressed={isSelected}
                  className={`about-timeline-col ${isSelected ? 'is-active' : ''} ${isReached ? 'is-reached' : ''}`}
                  onClick={() => setActiveStage(index)}
                >
                  <div className="about-timeline-node" aria-hidden="true" />
                  <div className="about-timeline-term font-mono">{stage.term}</div>
                  <h4 className="about-timeline-title font-display">{stage.title}</h4>
                  <p className="about-timeline-desc font-body">{stage.description}</p>
                </button>
              )
            })}
          </div>

          <div
            className="about-stage-readout"
            role="region"
            aria-live="polite"
            aria-label="Selected Stage Deliverables"
          >
            <div className="about-stage-readout-main">
              <div className="about-stage-badge font-mono">
                {currentStage.term} ({currentStage.stage.replace('STAGE ', 'Stage ')})
              </div>
              <p className="about-stage-builds font-body">
                <strong>Representative Builds:</strong> {currentStage.builds}
              </p>
              <p className="about-stage-outcome font-body">
                <strong>Outcome:</strong> {currentStage.outcome}
              </p>
            </div>
            <Link to={currentStage.linkTo} className="about-stage-link font-mono">
              {currentStage.linkLabel}
            </Link>
          </div>
        </div>

        {/* Interactive 7-Department Multidisciplinary Convergence Busbar */}
        <div className="about-dept-matrix" role="region" aria-label="7 Participating Departments">
          <div className="about-dept-header">
            <span className="about-dept-kicker font-mono">
              MULTIDISCIPLINARY CONVERGENCE BUSBAR • 7 DEPARTMENTS
            </span>
          </div>

          {/* 8-Column Horizontal Busbar Node Strip */}
          <div className="about-dept-pills">
            <button
              type="button"
              aria-pressed={activeDept === 'ALL'}
              className={`about-dept-reset ${activeDept === 'ALL' ? 'is-active' : ''}`}
              onClick={() => setActiveDept('ALL')}
            >
              <span className="about-dept-code font-mono">ALL</span>
              <span className="about-dept-name font-body">All (07)</span>
            </button>
            {departments.map((dept) => {
              const isSelected = activeDept === dept.code
              return (
                <button
                  key={dept.code}
                  type="button"
                  aria-pressed={isSelected}
                  className={`about-dept-pill ${isSelected ? 'is-active' : ''}`}
                  onClick={() => setActiveDept(dept.code)}
                >
                  <span className="about-dept-code font-mono">{dept.code}</span>
                  <span className="about-dept-name font-body">{dept.name}</span>
                </button>
              )
            })}
          </div>

          {/* Convergence Busbar SVG Schematic (Desktop 8-column feeder alignment) */}
          <svg
            viewBox="0 0 1000 56"
            width="100%"
            height="56"
            preserveAspectRatio="none"
            className="about-dept-busbar-svg"
            aria-hidden="true"
          >
            {/* Inactive baseline feeder lines for ALL (col 0) and 7 departments (cols 1..7) */}
            <line
              x1="62.5"
              y1="0"
              x2="62.5"
              y2="28"
              stroke={activeDept === 'ALL' ? '#163354' : '#cbd1d8'}
              strokeWidth={activeDept === 'ALL' ? 1.5 : 1}
              vectorEffect="non-scaling-stroke"
            />
            {departments.map((dept, idx) => {
              const x = (idx + 1) * 125 + 62.5
              const isAll = activeDept === 'ALL'
              return (
                <line
                  key={dept.code}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="28"
                  stroke={isAll ? '#163354' : '#cbd1d8'}
                  strokeWidth={isAll ? 1.5 : 1}
                  vectorEffect="non-scaling-stroke"
                />
              )
            })}

            {/* Horizontal Convergence Trunk Rail */}
            <line
              x1="62.5"
              y1="28"
              x2="937.5"
              y2="28"
              stroke={activeDept === 'ALL' ? '#163354' : '#cbd1d8'}
              strokeWidth={activeDept === 'ALL' ? 1.6 : 1}
              vectorEffect="non-scaling-stroke"
            />

            {/* Central Trunk Output Drop to Dossier Card */}
            <line
              x1="500"
              y1="28"
              x2="500"
              y2="56"
              stroke={activeDept === 'ALL' ? '#be1e2d' : '#cbd1d8'}
              strokeWidth={activeDept === 'ALL' ? 2 : 1}
              vectorEffect="non-scaling-stroke"
            />

            {/* Active Department Crimson Signal Trace */}
            {activeDept !== 'ALL' && (
              <path
                data-active-dept={activeDept}
                className="busbar-active-path"
                d={`M ${activeBusX} 0 V 28 H 500 V 56`}
                fill="none"
                stroke="#be1e2d"
                strokeWidth="2.25"
                vectorEffect="non-scaling-stroke"
              />
            )}

            {/* Trunk Convergence Marker */}
            <rect x="496" y="24" width="8" height="8" fill="#be1e2d" />
          </svg>

          {/* 3-Column Department Convergence Dossier Card */}
          <div
            className="about-dept-dossier"
            role="region"
            aria-live="polite"
            aria-label="Department Convergence Details"
          >
            <div className="dept-dossier-role-col">
              <div className="dept-dossier-title font-display">
                {selectedDeptObj ? selectedDeptObj.name : 'All 7 TIET Engineering Disciplines'}
              </div>
              <p className="about-dept-dossier-copy font-body">
                {selectedDeptObj
                  ? selectedDeptObj.role
                  : 'Cross-branch cohorts combining chemical processes, mechanical fabrication, embedded hardware, and AI software across 60 networked benches.'}
              </p>
            </div>

            <div className="dept-dossier-modules-col">
              <div className="dept-dossier-tags">
                {(selectedDeptObj
                  ? selectedDeptObj.tags
                  : ['[60 NETWORKED BENCHES]', '[26 CURRICULAR MODULES]', '[FLAGSHIP CAPSTONES]']
                ).map((tag) => (
                  <span key={tag} className="dept-dossier-tag font-mono">
                    {tag}
                  </span>
                ))}
              </div>
              <div className="about-dept-dossier-meta font-mono">
                •{' '}
                {selectedDeptObj
                  ? selectedDeptObj.coordinators
                  : '12 Department Faculty Coordinators'}
              </div>
            </div>

            <div className="dept-dossier-action-col">
              <Link to={deptLinkTo} className="about-dept-dossier-link font-mono">
                Explore {selectedDeptObj ? selectedDeptObj.code : 'ELC'} Activities →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================
          SECTION 5: ARCHITECTURAL STUDIO COLOPHON
          ================================================================== */}
      <section
        id="about-specs"
        className="about-section about-colophon-section"
        aria-label="Facility Specifications"
      >
        <div className="about-colophon-box">
          <div className="about-colophon-left">
            <span className="about-colophon-kicker font-mono">
              04 • ACCESS &amp; SPECIFICATIONS
            </span>
            <h3 className="about-colophon-title font-display">
              Operating Hours &amp; Bench Capacity
            </h3>
            <div className="about-colophon-dl font-mono">
              <div className="about-dl-row">
                <span className="about-dl-label font-body">Central Workbenches</span>
                <span className="about-dl-val">09:00 – 23:00 IST (Daily)</span>
              </div>
              <div className="about-dl-row">
                <span className="about-dl-label font-body">Maker Studios</span>
                <span className="about-dl-val">09:00 – 18:00 IST (Mon–Sat)</span>
              </div>
              <div className="about-dl-row">
                <span className="about-dl-label font-body">Concurrent Capacity</span>
                <span className="about-dl-val">60 Roof-Fed Benches / 240 Students</span>
              </div>
              <div className="about-dl-row">
                <span className="about-dl-label font-body">Power &amp; Data Grid</span>
                <span className="about-dl-val">Roof-fed busbar • 1Gbps bench ethernet</span>
              </div>
            </div>
          </div>

          <div className="about-colophon-right">
            <span className="about-colophon-kicker font-mono">CAMPUS PROTOTYPING QUAD</span>
            <h3 className="about-colophon-title font-display">Physical Coordinates &amp; Access</h3>
            <p className="about-colophon-address font-body">
              Experiential Learning Centre Building, TIET Campus, Bhadson Road, Patiala, Punjab –
              147004.
            </p>
            <p className="about-colophon-protocol font-body">
              Workbenches are open to all registered undergraduate student teams, researchers, and
              project fellows under peer mentorship and machine safety certification.
            </p>
            <div className="about-colophon-actions">
              <Link to="/activities" className="about-btn-solid font-body">
                Browse Studio Activities →
              </Link>
              <Link to="/contact" className="about-btn-outline font-body">
                Contact Centre Leadership →
              </Link>
            </div>
          </div>
        </div>

        <div className="about-signoff-bar font-mono">
          <span>THAPAR EXPERIENTIAL LEARNING CENTRE • PEDAGOGICAL BLUEPRINT</span>
          <span>LEARN BY MAKING. VERIFIED BY HARDWARE.</span>
        </div>
      </section>
    </main>
  )
}
