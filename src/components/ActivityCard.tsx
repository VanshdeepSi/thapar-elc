import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import type { Activity } from '../data/activities'
import { getActivityPresentation } from '../data/activityPresentation'
import useReducedMotion from '../hooks/useReducedMotion'

export default function ActivityCard({
  activity,
  suffix,
  onPreview,
}: {
  activity: Activity
  suffix: string
  onPreview: (activity: Activity, opener: HTMLButtonElement) => void
}) {
  const reduced = useReducedMotion()
  const { tools, photo } = getActivityPresentation(activity)
  return (
    <motion.article
      className="activity-entry"
      layout={reduced ? false : 'position'}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? undefined : { opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.2, ease: [0.2, 0.65, 0.3, 1] }}
    >
      <Link
        className={`activity-cover${photo ? ' activity-cover-photo' : ' activity-cover-tools'}`}
        to={`/activities/${activity.slug}${suffix}`}
        aria-label={`Open ${activity.title}`}
      >
        {photo ? (
          <>
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
            />
            <span className="activity-photo-caption">{photo.caption}</span>
          </>
        ) : (
          <>
            <span className="cover-label">Tools &amp; techniques</span>
            <ul>
              {tools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
            <span className="cover-note">From the activity brief</span>
          </>
        )}
      </Link>
      <div className="activity-entry-copy">
        <div className="activity-meta">
          <span>Semester {activity.semester}</span>
          <span>{activity.department}</span>
        </div>
        <h2>
          <Link to={`/activities/${activity.slug}${suffix}`}>{activity.title}</Link>
        </h2>
        <p>{activity.summary}</p>
        <div className="activity-entry-actions">
          <Link className="activity-view" to={`/activities/${activity.slug}${suffix}`}>
            View activity
          </Link>
          <button
            type="button"
            aria-label={`Preview ${activity.title}`}
            onClick={(event) => onPreview(activity, event.currentTarget)}
          >
            Quick view
          </button>
        </div>
      </div>
    </motion.article>
  )
}
