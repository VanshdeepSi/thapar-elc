import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { projects } from '../../../data/content'
import useReducedMotion from '../../../hooks/useReducedMotion'

const focusProjects = [
  projects.find((p) => p.id === 'thar-ev'),
  projects.find((p) => p.id === 'outdoor-autonomous-vehicle'),
  projects.find((p) => p.id === 'jee-1-mechanical-ventilator'),
].filter((p): p is (typeof projects)[0] => Boolean(p))

const hiResFocusSrc: Record<string, string> = {
  'thar-ev': '/images/project-thar-ev.jpg',
  'outdoor-autonomous-vehicle': '/images/project-dbw-rover.jpg',
}

export default function ProjectFocus() {
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()
  const project = focusProjects[active] || focusProjects[0]

  if (!project) return null
  const heroSrc = hiResFocusSrc[project.id] ?? project.photo.src

  return (
    <section className="project-focus" aria-label="Project showcase">
      <div className="focus-grid" aria-hidden="true" />
      <div className="focus-topline">
        <span>Selected projects</span>
        <span>Design, development and testing</span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          className="focus-stage"
          key={project.id}
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
          transition={{ duration: reduced ? 0 : 0.22 }}
        >
          <div className="focus-copy">
            <p className="folio-label">{project.field}</p>
            <h2>{project.name}</h2>
            <p>{project.description}</p>
            <Link className="folio-button light" to={`/projects/${project.id}`}>
              Inside the project <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <Link
            className="focus-image"
            to={`/projects/${project.id}`}
            aria-label={`Explore ${project.name}`}
          >
            <img
              src={heroSrc}
              alt={project.photo.alt}
              width={project.photo.width}
              height={project.photo.height}
            />
            <span className="focus-image-caption">
              <span>{project.category}</span>
              <span>{project.period}</span>
            </span>
          </Link>
        </motion.div>
      </AnimatePresence>
      <div className="focus-selectors" role="group" aria-label="Choose a featured project">
        {focusProjects.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={index === active}
            onClick={() => setActive(index)}
          >
            <span>0{index + 1}</span>
            <span>{item.name}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
