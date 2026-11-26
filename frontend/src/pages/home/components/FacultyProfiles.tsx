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
    <section className="leadership-section-wrapper" aria-labelledby="leadership-heading">
      <div className="leadership-section-header">
        <div className="centre-kicker font-mono">
          <span aria-hidden="true" />
          FACULTY MENTORSHIP &amp; GOVERNANCE
        </div>
        <h2 id="leadership-heading" className="font-display">
          <Link
            to="/people"
            style={{
              color: 'inherit',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#be1e2d')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'inherit')}
            title="View all faculty & department coordinators"
          >
            Leadership and mentorship
            <span style={{ fontSize: '0.7em', color: '#be1e2d' }} aria-hidden="true">
              ↗
            </span>
          </Link>
        </h2>
        <p className="font-body">
          Faculty expertise supports the work from its first idea to its practical application.
        </p>
      </div>

      {/* TWO PROMINENT CENTRE LEADERS */}
      <div className="leadership-duo-grid" role="region" aria-label="ELC Leadership">
        {leaders.map((leader) => (
          <button
            key={leader.id}
            type="button"
            className="leader-spotlight-card"
            onClick={(e) => onSelect(leader.id, e.currentTarget)}
            aria-label={`View full leadership profile: ${leader.name}, ${leader.role}`}
          >
            <div className="leader-portrait-frame">
              <img
                src={leader.photo}
                alt={leader.name}
                width="200"
                height="240"
                loading="lazy"
                decoding="async"
                style={{ objectPosition: leader.photoPosition }}
                className="leader-portrait-img"
              />
            </div>
            <div className="leader-info-content">
              <span className="leader-role-kicker font-mono">{leader.role}</span>
              <h3 className="leader-name font-display">{leader.name}</h3>
              <p className="leader-designation font-body">
                {leader.designation} · {leader.department}
              </p>
              {leader.specialisation && (
                <p className="leader-spec font-body">{leader.specialisation}</p>
              )}
              {leader.email && <span className="leader-email font-mono">{leader.email}</span>}
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}
