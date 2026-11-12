import { useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { gallery, leaders, projects } from '../content'
import PhotoViewer from '../components/PhotoViewer'
import SectionMasthead from '../components/SectionMasthead'
import HardwarePictogram, { type PictogramKey } from '../components/HardwarePictogram'

function PageFrame({
  name,
  title,
  intro,
  children,
}: {
  name: string
  title: string
  intro: string
  children: ReactNode
}) {
  return (
    <main
      id="page-content"
      className={`centre-page inner-page editorial-page ${name.toLowerCase()}-editorial`}
      tabIndex={-1}
    >
      <SectionMasthead name={name} title={title} intro={intro} />
      {children}
      <div className="centre-page-end">
        <span>Learn by making.</span>
        <Link to="/activities">
          Explore the activities <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </main>
  )
}

function SourceNote({ children }: { children?: ReactNode }) {
  return (
    <p className="centre-source">
      {children ??
        'Source: ELC centre brief supplied for this website. Figures and project milestones describe the documented programme.'}
    </p>
  )
}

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

export function InfrastructurePage() {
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

const posters = projects.filter((project) => project.photo.kind === 'poster')

export function PublicationsPage() {
  const [selected, setSelected] = useState<number | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  return (
    <PageFrame
      name="Publications"
      title="The work, documented."
      intro="Read original student project posters and explore the methods, prototypes and findings recorded by ELC teams."
    >
      <div className="archive-register" aria-label="Publication collection">
        <div>
          <strong>02</strong>
          <span>Original project posters</span>
        </div>
        <div>
          <strong>2023–25</strong>
          <span>Summer internship records</span>
        </div>
        <div>
          <strong>Open access</strong>
          <span>Read the original artwork</span>
        </div>
      </div>
      <section className="centre-section" aria-labelledby="posters-heading">
        <div className="centre-section-title">
          <p className="centre-kicker">Student work</p>
          <h2 id="posters-heading">Project posters</h2>
          <p>Original summer-internship posters reproduced from the centre brief.</p>
        </div>
        <div className="publication-list">
          {posters.map((project, index) => (
            <article className="publication-item" key={project.id}>
              <button
                className="publication-art"
                aria-label={`Read poster: ${project.name}`}
                onClick={(event) => {
                  opener.current = event.currentTarget
                  setSelected(index)
                }}
              >
                <img
                  src={project.photo.preview}
                  alt={project.photo.alt}
                  width={project.photo.width}
                  height={project.photo.height}
                  loading="lazy"
                />
                <span>Open original poster ↗</span>
              </button>
              <div>
                <p className="centre-kicker">
                  Record 0{index + 1} / {project.period}
                </p>
                <h3>{project.name}</h3>
                <p>{project.description}</p>
                <dl className="publication-index">
                  <div>
                    <dt>Format</dt>
                    <dd>Original student poster</dd>
                  </div>
                  <div>
                    <dt>Inside</dt>
                    <dd>Methodology · findings · team credits</dd>
                  </div>
                </dl>
                <Link className="centre-text-link" to={`/projects/${project.id}`}>
                  Project context ↗
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="publication-note">
        <p className="centre-kicker">Journal & conference publications</p>
        <h2>A verified bibliography is still to come.</h2>
        <p>
          A confirmed list of ELC-affiliated research papers is not available in the current source
          material. The student posters above are project records, not peer-reviewed publications.
        </p>
        <Link className="centre-text-link" to="/contact">
          Contact the centre for publication enquiries ↗
        </Link>
      </section>
      <SourceNote>
        Source: original ELC Summer Internship 2023 and 2025 posters in the supplied centre brief.
        Full-size posters retain the original methodology and team credits.
      </SourceNote>
      {selected !== null && (
        <PhotoViewer
          photos={posters.map((project) => project.photo)}
          selected={selected}
          onChange={setSelected}
          onClose={() => {
            setSelected(null)
            opener.current?.focus()
          }}
        />
      )}
    </PageFrame>
  )
}

const milestones = [
  {
    date: 'Summer 2025',
    datetime: '2025',
    title: 'A self-balancing robot, from CAD to control.',
    text: 'The summer-internship poster documents mechanical design, sensing, hardware and the control approach for an autonomous self-balancing robot.',
    project: projects[3],
    category: 'Summer internship',
  },
  {
    date: 'Summer 2024',
    datetime: '2024',
    title: 'Students build equipment for materials testing.',
    text: 'The ELC Summer Internship 2024 record shows the student team with the materials-testing machines they developed.',
    project: projects[2],
    category: 'Summer internship',
  },
  {
    date: 'Summer 2023',
    datetime: '2023',
    title: 'Satellite imagery meets cyclone detection.',
    text: 'An original project poster presents a cyclone-detection model and its deployment through a cross-platform graphical interface.',
    project: projects[4],
    category: 'Student project',
  },
  {
    date: 'March 2023',
    datetime: '2023-03',
    title: 'THAR-EV reaches a working milestone.',
    text: 'Following development that began in November 2018, the interdisciplinary team completed the first fully functional electric conversion in March 2023.',
    project: projects[0],
    category: 'Project milestone',
  },
  {
    date: '28–29 January 2023',
    datetime: '2023-01-28',
    title: 'An autonomous-vehicle prototype goes on show.',
    text: 'Faculty and students showcased the functional outdoor autonomous-vehicle prototype at the Military Literature Festival in Patiala.',
    project: projects[1],
    category: 'Public showcase',
  },
  {
    date: 'January 2021',
    datetime: '2021-01',
    title: 'The Jee-1 development programme concludes.',
    text: 'The centre brief records development of the Ambu-bag-based mechanical ventilator from June 2020 to January 2021 under a project from CIBioD, PGIMER, Chandigarh.',
    project: projects[5],
    category: 'Faculty-led research',
  },
]

export function NewsPage() {
  const [parameters, setParameters] = useSearchParams()
  const years = [...new Set(milestones.map((item) => item.datetime.slice(0, 4)))]
  const requestedYear = parameters.get('year') ?? ''
  const year = years.includes(requestedYear) ? requestedYear : ''
  const visible = milestones.filter((item) => !year || item.datetime.startsWith(year))
  return (
    <PageFrame
      name="News"
      title="Moments of progress."
      intro="A look back at student work, prototypes and project milestones documented by the centre."
    >
      <div className="archive-label">
        <span>From the archive</span>
        <p>2021–2025 · Documented milestones</p>
      </div>
      <div className="archive-years" role="group" aria-label="Filter milestones by year">
        {['', ...years].map((value) => (
          <button
            key={value}
            aria-pressed={year === value}
            onClick={() => setParameters(value ? { year: value } : {}, { replace: true })}
          >
            {value || 'All years'}
            <span>
              {value
                ? milestones.filter((item) => item.datetime.startsWith(value)).length
                : milestones.length}
            </span>
          </button>
        ))}
      </div>
      <p className="archive-result" role="status">
        {visible.length} documented milestones{year ? ` in ${year}` : ''}
      </p>
      <section className="news-list" aria-label="Centre milestones">
        {visible.map((item) => (
          <article className="news-item" key={item.title}>
            <div className="news-date">
              <time dateTime={item.datetime}>{item.date}</time>
              <span>{item.category}</span>
            </div>
            <div>
              <h2>
                <Link to={`/projects/${item.project.id}`}>{item.title}</Link>
              </h2>
              <p>{item.text}</p>
              <Link className="centre-text-link" to={`/projects/${item.project.id}`}>
                Explore the project ↗
              </Link>
            </div>
            <img
              src={item.project.photo.preview}
              alt={item.project.photo.alt}
              width={item.project.photo.width}
              height={item.project.photo.height}
              loading="lazy"
            />
          </article>
        ))}
      </section>
      <SourceNote>
        Source: dated project records and original internship posters in the ELC centre brief. This
        is a milestone archive, not a feed of current announcements.
      </SourceNote>
    </PageFrame>
  )
}

const enquiryTopics = [
  {
    label: 'General enquiry',
    subject: '',
    guidance: 'Tell us a little about yourself and how the centre can help.',
  },
  {
    label: 'Activities & learning',
    subject: 'ELC activity enquiry',
    guidance: 'Include your course, semester and the activity you are interested in.',
  },
  {
    label: 'Project collaboration',
    subject: 'ELC project collaboration',
    guidance:
      'Share your organisation, the problem you want to explore and your proposed timeline.',
  },
  {
    label: 'Workspace visit',
    subject: 'ELC workspace visit',
    guidance: 'Mention your preferred date, group size and the workspace you would like to visit.',
  },
]
export function ContactPage() {
  const [topic, setTopic] = useState(0)
  return (
    <PageFrame
      name="Contact"
      title="Start a conversation."
      intro="Have a question about learning at ELC, a project idea or a potential collaboration? Connect with the centre’s leadership."
    >
      <section className="enquiry-routing" aria-labelledby="enquiry-heading">
        <div>
          <p className="centre-kicker">Make a connection</p>
          <h2 id="enquiry-heading">What brings you to ELC?</h2>
        </div>
        <div>
          <div className="enquiry-options" role="group" aria-label="Enquiry topic">
            {enquiryTopics.map((item, index) => (
              <button
                key={item.label}
                aria-pressed={topic === index}
                onClick={() => setTopic(index)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p role="status">{enquiryTopics[topic].guidance}</p>
        </div>
      </section>
      <section className="contact-grid" aria-label="Centre contacts">
        {leaders.map((leader) => (
          <article className="contact-person" key={leader.id}>
            <div className="contact-person-header">
              <img
                src={leader.photo}
                alt={leader.name}
                width="72"
                height="86"
                style={{ objectPosition: leader.photoPosition }}
              />
              <p className="centre-kicker">{leader.role}</p>
            </div>
            <h2>{leader.name}</h2>
            <p>{leader.department}</p>
            <Link className="contact-profile-link" to={`/people/${leader.id}`}>
              Faculty profile ↗
            </Link>
            <a
              className="contact-email"
              href={`mailto:${leader.email}${enquiryTopics[topic].subject ? `?subject=${encodeURIComponent(enquiryTopics[topic].subject)}` : ''}`}
            >
              {leader.email}
              <span aria-hidden="true">↗</span>
            </a>
          </article>
        ))}
      </section>
      <section className="contact-location centre-section">
        <div>
          <p className="centre-kicker">Find us</p>
          <h2>
            On campus.
            <br />
            Open to possibilities.
          </h2>
          <address>
            Experiential Learning Centre
            <br />
            Thapar Institute of Engineering and Technology
            <br />
            Bhadson Road, Patiala
            <br />
            Punjab, India · 147004
          </address>
          <a
            className="centre-text-link"
            href="https://www.google.com/maps/search/?api=1&query=Thapar+Institute+of+Engineering+and+Technology+Patiala"
          >
            View campus on Google Maps ↗
          </a>
        </div>
        <div className="contact-visit">
          <h3>Before you visit</h3>
          <p>
            Email the centre to confirm the relevant workspace, equipment access and availability.
            Include your course or organisation and a short description of what you would like to
            work on.
          </p>
          <h3>Looking for an activity?</h3>
          <p>
            The activity directory lists the learning objectives, equipment and faculty for each
            documented activity.
          </p>
          <Link className="centre-text-link" to="/activities">
            Find your activity ↗
          </Link>
        </div>
      </section>
      <SourceNote>
        Leadership email addresses: <a href="https://elc-portal.pages.dev/">public ELC portal</a>.
        Centre and campus details: supplied ELC centre brief.
      </SourceNote>
    </PageFrame>
  )
}
