import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { faculty } from '../../../data/faculty'

export type SelectFaculty = (id: string, opener: HTMLButtonElement) => void

export default function FacultyProfiles({
  onSelect,
}: {
  onSelect: SelectFaculty
  expanded?: boolean
}) {
  const leaders = useMemo(() => faculty.slice(0, 2), [])

  return (
    <div>
      <div className="home-leaders-header">
        <div>
          <p className="home-kicker">Faculty mentorship &amp; governance</p>
          <h2 id="leadership-heading" className="home-band-title">
            Leadership and mentorship
          </h2>
          <p className="home-band-lead">
            Faculty guidance anchors every studio build from concept to tested hardware.
          </p>
        </div>
        <Link to="/people" className="home-action-link">
          Meet all {faculty.length} faculty <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="home-leaders-grid" role="region" aria-label="ELC Leadership">
        {leaders.map((leader) => (
          <button
            key={leader.id}
            type="button"
            className="home-leader-card"
            onClick={(e) => onSelect(leader.id, e.currentTarget)}
            aria-label={`View full leadership profile: ${leader.name}, ${leader.role}`}
          >
            <div className="home-leader-photo">
              <img
                src={leader.photo}
                alt={leader.name}
                width="200"
                height="240"
                loading="lazy"
                decoding="async"
                style={{ objectPosition: leader.photoPosition }}
              />
            </div>
            <div className="home-leader-info">
              <span className="home-leader-role">{leader.role}</span>
              <h3>{leader.name}</h3>
              <p className="home-leader-dept">
                {leader.designation} · {leader.department}
              </p>
              {leader.email && <span className="home-leader-email">{leader.email}</span>}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
