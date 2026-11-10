import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { centreFacts, gallery, leaders, learningJourney, projects } from '../content'
import { faculty } from '../data/faculty'
import FacultyProfiles from '../components/FacultyProfiles'
import FacultyProfileDialog from '../components/FacultyProfileDialog'
import ProjectShowcase from '../components/ProjectShowcase'
import PhotoViewer from '../components/PhotoViewer'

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
    <main id="page-content" className="centre-page inner-page" tabIndex={-1}>
      <header className="centre-page-heading">
        <p className="centre-kicker">
          <span aria-hidden="true" />
          {name}
        </p>
        <h1>{title}</h1>
        <p className="centre-page-intro">{intro}</p>
      </header>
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

function useFacultySelection() {
  const [selected, setSelected] = useState<string | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const member = faculty.find((person) => person.id === selected)
  return {
    select: (id: string, button: HTMLButtonElement) => {
      opener.current = button
      setSelected(id)
    },
    dialog: member && (
      <FacultyProfileDialog
        member={member}
        onClose={(restore) => {
          setSelected(null)
          if (restore) opener.current?.focus()
        }}
      />
    ),
  }
}

export function AboutPage() {
  return (
    <PageFrame
      name="About"
      title="An idea becomes understanding when you build it."
      intro="The Experiential Learning Centre at TIET, Patiala brings engineering out of the textbook and onto the workbench."
    >
      <dl className="centre-stat-strip">
        {centreFacts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <section className="centre-split centre-section">
        <div>
          <p className="centre-kicker">Since January 2018</p>
          <h2>
            A place to ask.
            <br />A place to make.
          </h2>
        </div>
        <div className="centre-prose">
          <p>
            ELC gives students an environment to explore open-ended engineering problems, work in
            small teams and develop solutions for societal and industrial needs.
          </p>
          <p>
            Activities begin in the first undergraduate semester and continue through the fifth.
            Summer internships give students time to take a prototype further, building experience
            they can carry into final-year capstone projects.
          </p>
          <p>
            Faculty mentorship and exposure to industrial practices connect the decisions made at
            the workbench with the principles taught in class.
          </p>
          <Link className="centre-text-link" to="/people">
            Meet the people behind the centre ↗
          </Link>
        </div>
      </section>
      <figure className="centre-wide-photo">
        <img src={gallery[5].src} alt={gallery[5].alt} width="400" height="266" loading="lazy" />
        <figcaption>
          Ideas take shape at a shared workbench. <span>Thapar ELC gallery</span>
        </figcaption>
      </figure>
      <section className="centre-section">
        <div className="centre-section-title">
          <p className="centre-kicker">The learning process</p>
          <h2>From a question to a working solution.</h2>
        </div>
        <ol className="centre-steps">
          {learningJourney.map((step, index) => (
            <li key={step.title}>
              <span>0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </li>
          ))}
        </ol>
      </section>
      <SourceNote />
    </PageFrame>
  )
}

export function PeoplePage() {
  const profiles = useFacultySelection()
  return (
    <PageFrame
      name="People"
      title="Good questions. Experienced guides."
      intro="Meet the leadership and department coordinators connecting students, disciplines and hands-on engineering at ELC."
    >
      <section className="centre-section people-section" aria-labelledby="leadership-heading">
        <div className="centre-section-title">
          <h2 id="leadership-heading">Leadership & faculty</h2>
          <p>Two centre leaders. Twelve department coordinators.</p>
        </div>
        <FacultyProfiles expanded onSelect={profiles.select} />
      </section>
      <SourceNote>
        Faculty names, roles, departments and portraits follow the supplied ELC centre brief.
        Leadership expertise and contact details also use the{' '}
        <a href="https://elc-portal.pages.dev/">public ELC portal</a>.
      </SourceNote>
      {profiles.dialog}
    </PageFrame>
  )
}

const spaces = [
  {
    name: 'Mechanical makerspace',
    subtitle: 'Give a design its physical form.',
    detail:
      'A space for mechanical fabrication, assembly and experimentation. Documented projects include the THAR-EV conversion and student-built materials-testing machines.',
    photo: projects[2].photo,
    link: '/projects#project-materials-testing-machines',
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

export function InfrastructurePage() {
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
        <div className="space-list">
          {spaces.map((space, index) => (
            <article className="space-row" key={space.name}>
              <div className="space-photo">
                <img
                  src={space.photo.preview ?? space.photo.src}
                  alt={space.photo.alt}
                  width={space.photo.width}
                  height={space.photo.height}
                  loading="lazy"
                />
                <span>Related work at ELC</span>
              </div>
              <div>
                <p className="centre-kicker">0{index + 1} / Makerspace</p>
                <h3>{space.name}</h3>
                <p className="space-subtitle">{space.subtitle}</p>
                <p>{space.detail}</p>
                <Link className="centre-text-link" to={space.link}>
                  {space.action} ↗
                </Link>
              </div>
            </article>
          ))}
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

export function ProjectsPage() {
  const profiles = useFacultySelection()
  return (
    <PageFrame
      name="Projects"
      title="Engineering you can point to."
      intro="Explore six documented projects: electric mobility, autonomous systems, experimental equipment, robotics, satellite imagery and healthcare engineering."
    >
      <div className="project-index" aria-label="Jump to a project">
        {projects.map((project, index) => (
          <a key={project.id} href={`#project-${project.id}`}>
            <span>0{index + 1}</span>
            {project.name}
            <span aria-hidden="true">↓</span>
          </a>
        ))}
      </div>
      <section className="centre-projects centre-section" aria-label="Project stories">
        <ProjectShowcase interactive items={projects} onFacultySelect={profiles.select} />
      </section>
      {profiles.dialog}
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
                <p className="centre-kicker">{project.period} / Student project poster</p>
                <h3>{project.name}</h3>
                <p>{project.description}</p>
                <Link className="centre-text-link" to={`/projects#project-${project.id}`}>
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
      <section className="news-list" aria-label="Centre milestones">
        {milestones.map((item) => (
          <article className="news-item" key={item.title}>
            <div className="news-date">
              <time dateTime={item.datetime}>{item.date}</time>
              <span>{item.category}</span>
            </div>
            <div>
              <h2>
                <Link to={`/projects#project-${item.project.id}`}>{item.title}</Link>
              </h2>
              <p>{item.text}</p>
              <Link className="centre-text-link" to={`/projects#project-${item.project.id}`}>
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

export function ContactPage() {
  return (
    <PageFrame
      name="Contact"
      title="Start a conversation."
      intro="Have a question about learning at ELC, a project idea or a potential collaboration? Connect with the centre’s leadership."
    >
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
            <a className="contact-email" href={`mailto:${leader.email}`}>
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
