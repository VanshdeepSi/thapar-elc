import { useLayoutEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import type { Activity } from '../data/activities'
import { getActivityPresentation } from '../data/activityPresentation'

function learningSummary(text: string) {
  const first = text.split(/(?<=\.)\s/)[0]
  return first.length <= 400 ? first : `${first.slice(0, 397).replace(/\s+\S*$/, '')}…`
}

export default function ActivityPreview({
  activity,
  suffix,
  onClose,
}: {
  activity: Activity
  suffix: string
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const { tools, photo } = getActivityPresentation(activity)
  useLayoutEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.current?.showModal()
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])
  return createPortal(
    <dialog
      ref={dialog}
      className="photo-viewer activity-preview"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          dialog.current?.close()
      }}
    >
      <div className="viewer-toolbar">
        <span>Activity preview</span>
        <button type="button" autoFocus onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
      <div
        className="activity-preview-content"
        tabIndex={0}
        role="region"
        aria-label="Activity preview content"
      >
        <p className="eyebrow">
          Semester {activity.semester} · {activity.department}
        </p>
        <h2 id={titleId}>{activity.title}</h2>
        <div className="activity-preview-grid">
          <div>
            {photo && (
              <figure className="activity-preview-photo">
                <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />
                <figcaption>{photo.caption}</figcaption>
              </figure>
            )}
            <h3>The challenge</h3>
            <p>{activity.summary}</p>
          </div>
          <div>
            <h3>What students learn</h3>
            <p>{learningSummary(activity.outcome)}</p>
            <h3 className="preview-tools-heading">Tools &amp; techniques</h3>
            <ul className="preview-tools">
              {tools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="media-source">
          Activity details: ELC programme brief.{photo && ` Photo: ${photo.source}.`}
        </p>
      </div>
      <div className="activity-preview-footer">
        <span>Read the process, equipment and faculty details.</span>
        <Link className="button-link" to={`/activities/${activity.slug}${suffix}`}>
          Open full activity
        </Link>
      </div>
    </dialog>,
    document.body,
  )
}
