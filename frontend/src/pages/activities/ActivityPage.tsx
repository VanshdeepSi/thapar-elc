import { Link, useParams, useSearchParams } from 'react-router-dom'
import { activities } from '../../data/activities'
import { getActivityPresentation } from '../../data/activityPresentation'
import NotFoundPage from '../not-found/NotFoundPage'

function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n+/)
        .filter(Boolean)
        .map((line, index) => (
          <p key={index}>{line.replace(/^•\s*/, '')}</p>
        ))}
    </>
  )
}

export default function ActivityPage() {
  const { slug } = useParams()
  const [parameters] = useSearchParams()
  const activity = activities.find((item) => item.slug === slug)
  if (!activity) return <NotFoundPage />
  const { photo } = getActivityPresentation(activity)
  const browsing = new URLSearchParams(parameters)
  browsing.delete('view')
  const suffix = browsing.size ? `?${browsing.toString()}` : ''
  return (
    <main id="page-content" className="activity-detail inner-page" tabIndex={-1}>
      <Link className="back-home" to={`/activities${suffix}`}>
        All activities
      </Link>
      <div className="detail-heading">
        <p className="eyebrow">
          Semester {activity.semester} · {activity.department}
        </p>
        <h1>{activity.title}</h1>
      </div>
      {photo && (
        <figure className="activity-context-photo">
          <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />
          <figcaption>
            <strong>{photo.caption}</strong>
            <span>{photo.source}. A related learning environment.</span>
          </figcaption>
        </figure>
      )}
      <div className="activity-detail-layout">
        <article className="activity-prose" aria-label="Activity information">
          <div>
            <h2>The challenge</h2>
            <Paragraphs text={activity.challenge} />
          </div>
          <div>
            <h2>How the activity works</h2>
            <Paragraphs text={activity.process} />
          </div>
          <div>
            <h2>What students learn</h2>
            <Paragraphs text={activity.outcome} />
          </div>
          <Link className="outline-button" to={`/activities${suffix}`}>
            Explore more activities
          </Link>
        </article>
        <aside className="activity-facts" aria-label="Activity details">
          <dl>
            <div>
              <dt>Department</dt>
              <dd>{activity.department}</dd>
            </div>
            <div>
              <dt>Semester</dt>
              <dd>{activity.semester}</dd>
            </div>
            <div>
              <dt>Programme</dt>
              <dd>Undergraduate</dd>
            </div>
          </dl>
          <div>
            <h2>Equipment and tools</h2>
            <Paragraphs text={activity.equipment} />
          </div>
          <div>
            <h2>Faculty</h2>
            <Paragraphs text={activity.faculty} />
          </div>
        </aside>
      </div>
    </main>
  )
}
