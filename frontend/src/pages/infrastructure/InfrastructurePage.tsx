import { Link } from 'react-router-dom'
import PageFrame from '../../components/layout/PageFrame'
import SourceNote from '../../components/ui/SourceNote'
import { useState } from 'react'
import { gallery, projects } from '../../data/content'
import HardwarePictogram, { type PictogramKey } from '../../components/media/HardwarePictogram'

const spaces = [
  {
    name: 'Mechanical makerspace',
    subtitle: 'Give a design its physical form.',
    detail:
      'A space for mechanical fabrication, assembly and experimentation. Documented projects include the THAR-EV conversion and student-built materials-testing machines.',
    photo: projects[2].photo,
    link: '/projects/materials-testing-machines',
    action: 'Explore materials-testing machines',
  },
  {
    name: 'Electrical & electronics makerspace',
    subtitle: 'Connect the parts. Understand the system.',
    detail:
      'A space for work with circuits, sensors and electronic control. The activity programme connects programming and electronics through Arduino, measurement and instrumentation.',
    photo: gallery[0],
    link: '/activities',
    action: 'Browse the activity programme',
  },
  {
    name: 'Robotics makerspace',
    subtitle: 'Make sensing become movement.',
    detail:
      'A space for bringing mechanisms, actuators and control together. Robotic-arm activities introduce design, assembly, Arduino programming and iterative testing.',
    photo: gallery[2],
    link: '/activities/robotic-arm-arduino',
    action: 'Explore the robotic-arm activity',
  },
]

const studioTools: { diagram: PictogramKey; tools: string[]; label: string }[] = [
  {
    diagram: 'cad-tools',
    tools: ['Fabrication & assembly', 'Materials testing', 'Mechanical design'],
    label: 'Design → fabricate → test',
  },
  {
    diagram: 'pcb',
    tools: ['Sensors & measurement', 'Arduino programming', 'Electronic control'],
    label: 'Connect → measure → refine',
  },
  {
    diagram: 'robotic-arm',
    tools: ['Mechanisms & actuators', 'Robotic-arm assembly', 'Motion control'],
    label: 'Sense → compute → move',
  },
]

export default function InfrastructurePage() {
  const [selected, setSelected] = useState(0)
  const space = spaces[selected]
  const studio = studioTools[selected]
  return (
    <PageFrame
      name="Infrastructure"
      title="Room to think. Tools to make."
      intro="Shared activity spaces and dedicated makerspaces support the journey from an early sketch to an assembled, tested prototype."
    >
      <div className="facility-overview">
        <img src={gallery[5].src} alt={gallery[5].alt} width="400" height="266" />
        <div>
          <p className="centre-kicker">The shared workspace</p>
          <h2>Built for working together.</h2>
          <dl>
            <div>
              <dt>Activity spaces</dt>
              <dd>3</dd>
            </div>
            <div>
              <dt>Powered workbenches with internet</dt>
              <dd>60</dd>
            </div>
            <div>
              <dt>Students accommodated</dt>
              <dd>240</dd>
            </div>
          </dl>
          <p>
            Documented activity-space capacity; access and availability are coordinated by the
            centre.
          </p>
        </div>
      </div>
      <section className="centre-section" aria-labelledby="makerspaces-heading">
        <div className="centre-section-title">
          <p className="centre-kicker">Three makerspaces</p>
          <h2 id="makerspaces-heading">Different tools. A shared way of learning.</h2>
        </div>
        <div className="studio-workbench">
          <div className="workbench-tabs" role="tablist" aria-label="Explore makerspaces">
            {spaces.map((item, index) => (
              <button
                key={item.name}
                id={`studio-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={selected === index}
                aria-controls={`studio-panel-${index}`}
                tabIndex={selected === index ? 0 : -1}
                onClick={() => setSelected(index)}
                onKeyDown={(event) => {
                  const next =
                    event.key === 'ArrowRight'
                      ? (selected + 1) % spaces.length
                      : event.key === 'ArrowLeft'
                        ? (selected + spaces.length - 1) % spaces.length
                        : event.key === 'Home'
                          ? 0
                          : event.key === 'End'
                            ? spaces.length - 1
                            : null
                  if (next !== null) {
                    event.preventDefault()
                    setSelected(next)
                    document.getElementById(`studio-tab-${next}`)?.focus()
                  }
                }}
              >
                <span>0{index + 1}</span>
                {item.name}
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
          <div
            className="workbench-panel"
            role="tabpanel"
            id={`studio-panel-${selected}`}
            aria-labelledby={`studio-tab-${selected}`}
            key={selected}
            tabIndex={0}
          >
            <figure className="workbench-photo">
              <img
                src={space.photo.src}
                alt={space.photo.alt}
                width={space.photo.width}
                height={space.photo.height}
                loading="lazy"
              />
              <figcaption>0{selected + 1} / Related work at ELC</figcaption>
            </figure>
            <div className="workbench-spec">
              <div className="workbench-diagram" aria-hidden="true">
                <HardwarePictogram name={studio.diagram} width={160} height={120} />
              </div>
              <p className="centre-kicker">{studio.label}</p>
              <h3>{space.subtitle}</h3>
              <p>{space.detail}</p>
              <ul>
                {studio.tools.map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
              <Link className="centre-text-link" to={space.link}>
                {space.action} ↗
              </Link>
            </div>
          </div>
        </div>
      </section>
      <div className="centre-callout">
        <div>
          <h2>Planning a visit or a project?</h2>
          <p>Contact the centre about access, equipment and the right space for your work.</p>
        </div>
        <Link className="button-link" to="/contact">
          Contact ELC ↗
        </Link>
      </div>
      <SourceNote />
    </PageFrame>
  )
}
