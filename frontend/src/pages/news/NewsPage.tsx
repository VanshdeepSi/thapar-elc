import { Link, useSearchParams } from 'react-router-dom'
import PageFrame from '../../components/layout/PageFrame'
import SourceNote from '../../components/ui/SourceNote'
import { projects } from '../../data/content'

const getProject = (id: string) => projects.find((p) => p.id === id)

const rawMilestones = [
  {
    date: 'Summer 2025',
    datetime: '2025',
    title: 'A self-balancing robot, from CAD to control.',
    text: 'The summer-internship poster documents mechanical design, sensing, hardware and the control approach for an autonomous self-balancing robot.',
    project: getProject('autonomous-self-balancing-robot'),
    category: 'Summer internship',
  },
  {
    date: 'Summer 2023',
    datetime: '2023',
    title: 'Satellite imagery meets cyclone detection.',
    text: 'An original project poster presents a cyclone-detection model and its deployment through a cross-platform graphical interface.',
    project: getProject('cyclone-detection-model'),
    category: 'Student project',
  },
  {
    date: 'March 2023',
    datetime: '2023-03',
    title: 'THAR-EV reaches a working milestone.',
    text: 'Following development that began in November 2018, the interdisciplinary team completed the first fully functional electric conversion in March 2023.',
    project: getProject('thar-ev'),
    category: 'Project milestone',
  },
  {
    date: '28–29 January 2023',
    datetime: '2023-01-28',
    title: 'An autonomous-vehicle prototype goes on show.',
    text: 'Faculty and students showcased the functional outdoor autonomous-vehicle prototype at the Military Literature Festival in Patiala.',
    project: getProject('outdoor-autonomous-vehicle'),
    category: 'Public showcase',
  },
  {
    date: 'January 2021',
    datetime: '2021-01',
    title: 'The Jee-1 development programme concludes.',
    text: 'The centre brief records development of the Ambu-bag-based mechanical ventilator from June 2020 to January 2021 under a project from CIBioD, PGIMER, Chandigarh.',
    project: getProject('jee-1-mechanical-ventilator'),
    category: 'Faculty-led research',
  },
]

const milestones = rawMilestones.filter(
  (item): item is Omit<typeof item, 'project'> & { project: (typeof projects)[number] } =>
    Boolean(item.project),
)

export default function NewsPage() {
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
      heroImage={{
        src: '/images/hero-news.jpg',
        alt: 'Students and spectators gathered around a live robotics competition arena',
        objectPosition: 'center 45%',
      }}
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
