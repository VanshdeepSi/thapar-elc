import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  CircuitBoard,
  MapPin,
  Menu,
  MoveUpRight,
  Pause,
  Play,
  Plus,
  Radar,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import BackgroundPaths from './components/ui/background-paths'
import RotatingLogo from './components/RotatingLogo'
import MagneticLink from './components/MagneticLink'
import { projects, semesters, spaces } from './content'

const ease = [0.22, 1, 0.36, 1] as const
const navigation = [
  { label: 'The centre', href: '#about' },
  { label: 'Our projects', href: '#projects' },
  { label: 'The spaces', href: '#spaces' },
]

function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduced ? 0 : 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.8, delay, ease }}
    >
      {children}
    </motion.div>
  )
}

function SectionLabel({
  number,
  children,
  light = false,
}: {
  number: string
  children: ReactNode
  light?: boolean
}) {
  return (
    <div className={`section-label mono ${light ? 'on-light' : ''}`}>
      <span className="section-dot" />
      <span>
        {number} / {children}
      </span>
    </div>
  )
}

function Header({
  motionEnabled,
  onToggleMotion,
}: {
  motionEnabled: boolean
  onToggleMotion: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const menu = menuRef.current
    const links = menu?.querySelectorAll<HTMLElement>('a, button')
    links?.[0]?.focus()
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
      if (event.key === 'Tab' && links?.length) {
        const first = links[0]
        const last = links[links.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', keyboard)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', keyboard)
    }
  }, [menuOpen])

  return (
    <>
      <header className={`header ${scrolled ? 'scrolled' : ''}`}>
        <a className="brand" href="#home" aria-label="ELC home">
          <span className="brand-mark">
            <span>E</span>
            <span>L</span>
            <span>C</span>
          </span>
          <span className="brand-name">
            Experiential
            <br />
            Learning Centre<span className="brand-institution">TIET, PATIALA</span>
          </span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
              <span className="nav-dot" />
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <button
            className="motion-toggle mono"
            type="button"
            onClick={onToggleMotion}
            aria-pressed={motionEnabled}
            aria-label={motionEnabled ? 'Turn animations off' : 'Turn animations on'}
          >
            {motionEnabled ? (
              <Pause size={11} fill="currentColor" />
            ) : (
              <Play size={11} fill="currentColor" />
            )}
            <span>MOTION {motionEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <a href="#journey" className="header-cta">
            Come explore
            <ArrowUpRight size={16} />
          </a>
          <button
            ref={menuButtonRef}
            className="menu-button"
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={23} />
          </button>
        </div>
      </header>
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            className="mobile-menu"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25 }}
          >
            <div className="mobile-menu-top">
              <span className="mono">EXPLORE ELC</span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => {
                  setMenuOpen(false)
                  menuButtonRef.current?.focus()
                }}
              >
                <X />
              </button>
            </div>
            {[...navigation, { label: 'Your learning journey', href: '#journey' }].map(
              (item, i) => (
                <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
                  <span className="mono">0{i + 1}</span>
                  {item.label}
                  <ArrowUpRight />
                </a>
              ),
            )}
            <p className="mono">
              THAPAR INSTITUTE OF ENGINEERING & TECHNOLOGY
              <br />
              PATIALA, INDIA
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function Hero({ motionEnabled }: { motionEnabled: boolean }) {
  return (
    <section className="hero" id="home" aria-labelledby="hero-heading">
      <div className="hero-topline mono">
        <span>
          <span className="live-dot" /> A DIFFERENT KIND OF CLASSROOM
        </span>
        <span>TIET, PATIALA · EST. 2018</span>
      </div>
      <Reveal className="hero-heading">
        <h1 id="hero-heading">
          Made for the <span className="serif-word">curious.</span>
        </h1>
        <p>Big ideas start with a little “what if”.</p>
      </Reveal>
      <div className="hero-playground">
        <BackgroundPaths
          className="hero-paths"
          count={18}
          spread={0.7}
          angle={4}
          speed={motionEnabled ? 0.2 : 0}
          interactive={motionEnabled}
          children={null}
        />
        <motion.a
          href="#projects"
          className="hero-snapshot snapshot-left"
          initial={{ opacity: 0, rotate: -12, y: 30 }}
          animate={{ opacity: 1, rotate: -9, y: 0 }}
          whileHover={motionEnabled ? { rotate: -3, y: -7 } : undefined}
          transition={{ duration: 0.8, delay: 0.5 }}
          aria-label="Discover our autonomous vehicle project"
        >
          <span className="snapshot-tape" aria-hidden="true" />
          <img src="/images/autonomous-vehicle.webp" alt="Students with their autonomous vehicle" />
          <span>
            Less theory. More possibility.
            <ArrowUpRight size={13} />
          </span>
        </motion.a>
        <RotatingLogo motionEnabled={motionEnabled} />
        <motion.div
          className="spin-sticker"
          aria-hidden="true"
          initial={{ scale: 0.8, opacity: 0, rotate: 12 }}
          animate={{ scale: 1, opacity: 1, rotate: 8 }}
          transition={{ delay: 0.7, duration: 0.6 }}
        >
          <span>
            GO ON,
            <br />
            GIVE IT
            <br />
            <em>A SPIN.</em>
          </span>
          <ArrowDownRight size={29} strokeWidth={1.2} />
        </motion.div>
        <motion.a
          href="#projects"
          className="hero-snapshot snapshot-right"
          initial={{ opacity: 0, rotate: 12, y: 30 }}
          animate={{ opacity: 1, rotate: 7, y: 0 }}
          whileHover={motionEnabled ? { rotate: 1, y: -7 } : undefined}
          transition={{ duration: 0.8, delay: 0.7 }}
          aria-label="Discover the Thar electric vehicle project"
        >
          <img src="/images/thar-ev.webp" alt="The student-built Thar electric vehicle" />
          <span>
            Built here. For the real world.
            <ArrowUpRight size={13} />
          </span>
        </motion.a>
        <span className="hero-doodle" aria-hidden="true">
          ✳
        </span>
      </div>
      <Reveal className="hero-bottom">
        <p>
          Get your hands busy. Get your mind moving.
          <br />
          This is where engineering comes to life.
        </p>
        <div className="hero-buttons">
          <MagneticLink href="#projects" className="primary-button" motionEnabled={motionEnabled}>
            Discover what we build
          </MagneticLink>
          <a href="#journey" className="secondary-button">
            Find your starting point
            <ArrowRight size={16} />
          </a>
        </div>
      </Reveal>
      <div className="hero-foot mono">
        <a href="#about">
          <ArrowDown size={14} /> KEEP YOUR CURIOSITY SCROLLING
        </a>
        <span>THINK IT. MAKE IT. MATTER.</span>
      </div>
    </section>
  )
}

function Stats() {
  return (
    <div className="stats-band">
      <Reveal className="stats-grid">
        {[
          { value: '2018', label: 'A spark became a centre' },
          { value: '240', label: 'Student activity capacity' },
          { value: '03', label: 'Spaces built for makers' },
          { value: '05', label: 'Semesters of discovery' },
        ].map((item) => (
          <div key={item.value}>
            <span className="stat-number">{item.value}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </Reveal>
    </div>
  )
}

function About({ motionEnabled }: { motionEnabled: boolean }) {
  return (
    <section className="about-section section-pad" id="about" aria-labelledby="about-heading">
      <Reveal className="about-image">
        <div className="about-photo">
          <img
            src="/images/student-team.webp"
            alt="TIET students and faculty with their materials testing machine project"
            loading="lazy"
            width="1000"
            height="750"
          />
          <span className="about-photo-label">
            Good things happen
            <br />
            when we build together.
          </span>
        </div>
        <div className="about-note">
          <span aria-hidden="true">✳</span>
          <p>
            A space to try.
            <br />
            The freedom to figure it out.
          </p>
        </div>
      </Reveal>
      <Reveal className="about-copy">
        <SectionLabel number="01">WELCOME TO ELC</SectionLabel>
        <h2 id="about-heading">
          Learning is better
          <br />
          with a little <span className="serif-word">doing.</span>
        </h2>
        <p className="large-copy">
          A real challenge. A team of curious minds.
          <br />
          And the tools to make something happen.
        </p>
        <p>
          At Thapar’s Experiential Learning Centre, you don’t just study engineering. You get to
          explore it — through hands-on activities, open-ended problems, and projects that live
          beyond a classroom.
        </p>
        <p>
          Start small in your first semester. Build your confidence. Then take on something you
          never thought you could.
        </p>
        <MagneticLink href="#journey" className="text-link" motionEnabled={motionEnabled}>
          Your journey starts here
        </MagneticLink>
      </Reveal>
    </section>
  )
}

function ProjectDialog({
  project,
  onClose,
}: {
  project: (typeof projects)[number] | null
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (!project || !element) return
    const focused = document.activeElement as HTMLElement | null
    element.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      element.close()
      document.body.style.overflow = previous
      focused?.focus()
    }
  }, [project])
  return (
    <dialog
      className="project-dialog"
      ref={dialog}
      onCancel={onClose}
      aria-labelledby="project-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const rect = event.currentTarget.getBoundingClientRect()
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            onClose()
        }
      }}
    >
      {project && (
        <>
          <button
            className="dialog-close"
            type="button"
            aria-label="Close project details"
            onClick={onClose}
          >
            <X size={21} />
          </button>
          <img
            className="dialog-image"
            src={project.image}
            alt={
              project.name === 'THAR–EV'
                ? 'Students and faculty with the converted Thar electric vehicle'
                : project.name === 'AUTONOMOUS VEHICLE'
                  ? 'Students and faculty with their outdoor autonomous vehicle'
                  : 'The Jee-1 mechanical ventilator prototype'
            }
          />
          <div className="dialog-body">
            <span className="mono dialog-eyebrow">
              {project.category} / {project.year}
            </span>
            <h2 id="project-dialog-title">{project.name}</h2>
            <p>{project.detail}</p>
            <div className="dialog-outcome">
              <span className="mono">WHAT CAME TO LIFE</span>
              <p>{project.outcome}</p>
            </div>
            <div className="dialog-mentors">
              <span className="mono">MENTORED BY</span>
              <p>{project.mentors}</p>
            </div>
            <button type="button" className="dialog-done" onClick={onClose}>
              Back to exploring
              <ArrowRight size={17} />
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}

function Projects() {
  const [selected, setSelected] = useState<(typeof projects)[number] | null>(null)
  return (
    <section
      className="projects-section section-pad"
      id="projects"
      aria-labelledby="projects-heading"
    >
      <Reveal className="section-heading">
        <div>
          <SectionLabel number="02">A FEW OF OUR WHAT IFS</SectionLabel>
          <h2 id="projects-heading">
            Real ideas.
            <br />
            Real <span className="serif-word">possibilities.</span>
          </h2>
        </div>
        <div className="section-heading-aside">
          <p>
            Built by students. Mentored by experts.
            <br />
            Made to make a difference.
          </p>
          <span className="mono">
            <span className="live-dot" />
            SELECTED PROJECTS / 01–03
          </span>
        </div>
      </Reveal>
      <div className="project-grid">
        {projects.map((project, index) => (
          <Reveal key={project.id} delay={index * 0.08}>
            <button
              type="button"
              className="project-card"
              onClick={() => setSelected(project)}
              aria-label={`Explore ${project.name}`}
            >
              <div className="project-image-wrap">
                <img
                  src={project.image}
                  alt={
                    index === 0
                      ? 'The Thar-EV project team with their electric vehicle'
                      : index === 1
                        ? 'The outdoor autonomous vehicle with its student and faculty team'
                        : 'Jee-1 Ambu-bag based mechanical ventilator'
                  }
                  loading="lazy"
                  width="800"
                  height="600"
                />
                <span className="project-number mono">/{project.number}</span>
                <span className="project-open">
                  <ArrowUpRight size={22} />
                </span>
                <span className="project-image-title mono">{project.name}</span>
              </div>
              <div className="project-meta mono">
                <span>{project.category}</span>
                <span>{project.year}</span>
              </div>
              <h3>{project.title}</h3>
              <p>{project.description}</p>
              <span className="project-read">
                Inside the project
                <ArrowUpRight size={15} />
              </span>
            </button>
          </Reveal>
        ))}
      </div>
      <ProjectDialog project={selected} onClose={() => setSelected(null)} />
    </section>
  )
}

function Journey() {
  const [semester, setSemester] = useState(0)
  const [expanded, setExpanded] = useState<number | null>(null)
  const current = semesters[semester]
  return (
    <section className="journey-section section-pad" id="journey" aria-labelledby="journey-heading">
      <Reveal className="journey-heading">
        <SectionLabel number="03">YOUR LEARNING, IN MOTION</SectionLabel>
        <h2 id="journey-heading">
          Small beginnings.
          <br />
          <span className="serif-word">Bigger possibilities.</span>
        </h2>
        <p>
          A little hands-on experience, every semester.
          <br />A whole new way to see engineering.
        </p>
      </Reveal>
      <Reveal className="journey-content">
        <div className="semester-tabs" role="tablist" aria-label="Choose a semester">
          {semesters.map((_, index) => (
            <button
              type="button"
              key={index}
              id={`semester-tab-${index}`}
              role="tab"
              aria-selected={semester === index}
              aria-controls="semester-panel"
              tabIndex={semester === index ? 0 : -1}
              onClick={() => {
                setSemester(index)
                setExpanded(null)
              }}
              onKeyDown={(event) => {
                let next: number | null = null
                if (event.key === 'ArrowRight') next = (index + 1) % 5
                if (event.key === 'ArrowLeft') next = (index + 4) % 5
                if (event.key === 'Home') next = 0
                if (event.key === 'End') next = 4
                if (next !== null) {
                  event.preventDefault()
                  setSemester(next)
                  setExpanded(null)
                  document.getElementById(`semester-tab-${next}`)?.focus()
                }
              }}
            >
              <span className="mono">SEMESTER</span>
              <span className="semester-number">0{index + 1}</span>
              {semester === index && (
                <motion.span
                  className="tab-indicator"
                  layoutId="semester-indicator"
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                />
              )}
            </button>
          ))}
        </div>
        <div id="semester-panel" role="tabpanel" aria-labelledby={`semester-tab-${semester}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={semester}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <div className="semester-intro">
                <h3>{current.title}</h3>
                <p>{current.description}</p>
              </div>
              <div className="activity-list">
                {current.activities.map((activity, index) => (
                  <div
                    className={`activity ${expanded === index ? 'expanded' : ''}`}
                    key={activity.name}
                  >
                    <button
                      type="button"
                      aria-expanded={expanded === index}
                      aria-controls={`activity-detail-${semester}-${index}`}
                      onClick={() => setExpanded(expanded === index ? null : index)}
                    >
                      <span className="activity-number mono">0{index + 1}</span>
                      <span className="activity-title">{activity.name}</span>
                      <span className="activity-department mono">{activity.department}</span>
                      <Plus size={18} className="activity-plus" />
                    </button>
                    <AnimatePresence>
                      {expanded === index && (
                        <motion.div
                          id={`activity-detail-${semester}-${index}`}
                          className="activity-detail"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                        >
                          <p>{activity.detail}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="journey-note mono">
          <Check size={13} />
          CURRICULUM-CONNECTED. OPEN-ENDED. HANDS-ON.
        </div>
      </Reveal>
    </section>
  )
}

function Spaces({ motionEnabled }: { motionEnabled: boolean }) {
  const imageRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: imageRef, offset: ['start end', 'end start'] })
  const imageY = useTransform(
    scrollYProgress,
    [0, 1],
    [motionEnabled ? -35 : 0, motionEnabled ? 35 : 0],
  )
  return (
    <section className="spaces-section section-pad" id="spaces" aria-labelledby="spaces-heading">
      <Reveal className="section-heading">
        <div>
          <SectionLabel number="04" light>
            ROOM TO MAKE IT HAPPEN
          </SectionLabel>
          <h2 id="spaces-heading">
            Make a little mess.
            <br />
            Make something <span className="serif-word">great.</span>
          </h2>
        </div>
        <div className="section-heading-aside">
          <p>
            Industrial tools. A collaborative spirit.
            <br />
            And plenty of room to experiment.
          </p>
          <span className="mono">03 MAKERSPACES. ENDLESS POSSIBILITIES.</span>
        </div>
      </Reveal>
      <Reveal className="spaces-photo">
        <div className="spaces-photo-inner" ref={imageRef}>
          <motion.img
            style={{ y: imageY }}
            src="/images/elc-building.webp"
            alt="The Experiential Learning Centre building at TIET, Patiala"
            loading="lazy"
            width="1102"
            height="826"
          />
          <div className="photo-wash" />
          <span className="photo-coordinate mono">
            <MapPin size={13} /> YOUR NEXT BIG IDEA STARTS HERE.
          </span>
          <div className="photo-label">
            <span className="mono">THE EXPERIENTIAL LEARNING CENTRE</span>
            <span>
              Make yourself
              <br />
              <span className="serif-word">at home.</span>
            </span>
          </div>
          <div className="photo-sticker mono">
            <span className="live-dot" />
            ACTIVITY SPACES
            <br />
            <strong>9 AM — 11 PM</strong>
          </div>
        </div>
      </Reveal>
      <div className="spaces-grid">
        {spaces.map((space, index) => {
          const Icon =
            space.icon === 'mechanical' ? Box : space.icon === 'electrical' ? CircuitBoard : Radar
          return (
            <Reveal key={space.number} delay={index * 0.08} className="space-card">
              <div className="space-top">
                <span className="mono">/{space.number}</span>
                <Icon size={28} strokeWidth={1} />
              </div>
              <h3>{space.title}</h3>
              <p>{space.text}</p>
              <div className="space-equipment mono">{space.equipment}</div>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}

function Marquee({ motionEnabled }: { motionEnabled: boolean }) {
  return (
    <div className={`marquee ${!motionEnabled ? 'is-paused' : ''}`} aria-hidden="true">
      <div className="marquee-track">
        {Array.from({ length: 4 }, (_, index) => (
          <span key={index}>
            THINK.<span className="marquee-star">✳</span>BUILD.
            <span className="marquee-star">✳</span>TEST.<span className="marquee-star">✳</span>
            REPEAT.<span className="marquee-star">✳</span>
          </span>
        ))}
      </div>
    </div>
  )
}

function Footer({ motionEnabled }: { motionEnabled: boolean }) {
  return (
    <footer className="footer section-pad">
      <Reveal className="partners">
        <span className="mono">LEARNING WITHOUT BORDERS</span>
        <div>
          <span>
            University of
            <br />
            <strong>Waterloo</strong>
          </span>
          <span>
            The University of
            <br />
            <strong>Queensland</strong>
          </span>
          <span className="unsw-mark">
            <strong>UNSW</strong>
            <span>SYDNEY</span>
          </span>
        </div>
      </Reveal>
      <Reveal className="footer-main">
        <SectionLabel number="05">YOUR NEXT CHAPTER</SectionLabel>
        <div className="footer-cta-row">
          <h2>
            Bring your
            <br />
            <span className="serif-word">what if.</span>
          </h2>
          <MagneticLink
            href="#journey"
            className="footer-circle"
            motionEnabled={motionEnabled}
            ariaLabel="Explore your learning journey"
          >
            <MoveUpRight size={57} strokeWidth={1} />
          </MagneticLink>
        </div>
        <p>Start with a question. We’ll help you find your way.</p>
        <a href="#journey" className="footer-small-link">
          Find your first activity
          <ArrowDownRight size={17} />
        </a>
      </Reveal>
      <div className="footer-bottom">
        <a className="footer-brand" href="#home" aria-label="ELC home">
          <span className="brand-mark">
            <span>E</span>
            <span>L</span>
            <span>C</span>
          </span>
          <span>
            EXPERIENTIAL LEARNING CENTRE<span>Thapar Institute of Engineering & Technology</span>
          </span>
        </a>
        <div className="footer-address mono">
          <MapPin size={12} />
          PATIALA, PUNJAB · INDIA
        </div>
        <a className="back-top mono" href="#home">
          BACK TO TOP
          <ArrowUpRight size={13} />
        </a>
      </div>
      <div className="footer-legal mono">
        <span>© {new Date().getFullYear()} EXPERIENTIAL LEARNING CENTRE, TIET.</span>
        <span>BUILT WITH CURIOSITY.</span>
      </div>
    </footer>
  )
}

export default function App() {
  const [motionEnabled, setMotionEnabled] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 100, damping: 30 })
  useEffect(() => {
    document.documentElement.dataset.motion = motionEnabled ? 'on' : 'off'
  }, [motionEnabled])
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setMotionEnabled(!query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return (
    <MotionConfig reducedMotion={motionEnabled ? 'user' : 'always'}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <motion.div
        className="scroll-progress"
        aria-hidden="true"
        style={{ scaleX: motionEnabled ? progress : scrollYProgress }}
      />
      <Header
        motionEnabled={motionEnabled}
        onToggleMotion={() => setMotionEnabled((value) => !value)}
      />
      <main id="main">
        <Hero motionEnabled={motionEnabled} />
        <Stats />
        <About motionEnabled={motionEnabled} />
        <Projects />
        <Marquee motionEnabled={motionEnabled} />
        <Journey />
        <Spaces motionEnabled={motionEnabled} />
      </main>
      <Footer motionEnabled={motionEnabled} />
    </MotionConfig>
  )
}
