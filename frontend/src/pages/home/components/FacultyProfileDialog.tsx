import { useEffect, useId, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { projects } from '../../../data/content'
import type { FacultyMember } from '../../../data/faculty'

export default function FacultyProfileDialog({
  member,
  onClose,
}: {
  member: FacultyMember
  onClose: (restoreFocus: boolean) => void
}) {
  const { pathname } = useLocation()
  const viewer = useRef<HTMLDialogElement>(null)
  const restoreFocus = useRef(true)
  const titleId = useId()
  const relatedProjects = projects.filter((project) =>
    project.facultyIds.some((id) => id === member.id),
  )

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const previousRootOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    viewer.current?.showModal()
    return () => {
      document.body.style.overflow = previousOverflow
      document.documentElement.style.overflow = previousRootOverflow
    }
  }, [])

  return createPortal(
    <dialog
      ref={viewer}
      className="photo-viewer profile-viewer"
      aria-labelledby={titleId}
      onClose={() => onClose(restoreFocus.current)}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          viewer.current?.close()
      }}
    >
      <div className="viewer-toolbar">
        <span>Faculty at ELC</span>
        <button type="button" autoFocus onClick={() => viewer.current?.close()}>
          Close
        </button>
      </div>
      <div className="profile-content">
        <div className="profile-introduction">
          <img
            src={member.photo}
            alt={member.name}
            width="112"
            height="136"
            style={{ objectPosition: member.photoPosition }}
          />
          <div>
            <p className="eyebrow">{member.role}</p>
            <h2 id={titleId}>{member.name}</h2>
            <p>{member.designation}</p>
            <p>{member.department}</p>
          </div>
        </div>
        {member.specialisation && (
          <div className="profile-detail">
            <h3>Areas of expertise</h3>
            <p>{member.specialisation}</p>
          </div>
        )}
        {relatedProjects.length > 0 && (
          <div className="profile-detail">
            <h3>Project mentorship at ELC</h3>
            <p>Credited in the centre brief for the following projects.</p>
            <ul className="profile-projects">
              {relatedProjects.map((project) => (
                <li key={project.id}>
                  <Link
                    to={`${pathname === '/' ? '/' : '/projects'}#project-${project.id}`}
                    onClick={() => {
                      restoreFocus.current = false
                      viewer.current?.close()
                    }}
                  >
                    {project.name}
                  </Link>
                  <span>{project.period}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {member.email && (
          <p className="profile-contact">
            <a href={`mailto:${member.email}`}>{member.email}</a>
          </p>
        )}
        <p className="profile-contact">
          <Link
            to={`/people/${member.id}`}
            onClick={() => {
              restoreFocus.current = false
              viewer.current?.close()
            }}
          >
            Open full profile ↗
          </Link>
        </p>
        <p className="media-source">Source: {member.source}</p>
      </div>
    </dialog>,
    document.body,
  )
}
