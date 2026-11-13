import { useState, useMemo } from 'react'
import { faculty, facultyDepartments } from '../../../data/faculty'

export type SelectFaculty = (id: string, opener: HTMLButtonElement) => void

export default function FacultyProfiles({
  onSelect,
}: {
  onSelect: SelectFaculty
  expanded?: boolean
}) {
  const [selectedDept, setSelectedDept] = useState<string>('')

  const leaders = useMemo(() => faculty.slice(0, 2), [])
  const coordinators = useMemo(() => faculty.slice(2), [])

  const filteredCoordinators = useMemo(() => {
    return coordinators.filter((m) => {
      const matchDept = !selectedDept || m.department === selectedDept
      return matchDept
    })
  }, [coordinators, selectedDept])

  return (
    <section className="leadership-section-wrapper" aria-labelledby="leadership-heading">
      <div className="leadership-section-header">
        <div className="centre-kicker font-mono">
          <span aria-hidden="true" />
          FACULTY MENTORSHIP &amp; GOVERNANCE
        </div>
        <h2 id="leadership-heading" className="font-display">
          Leadership and mentorship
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

      {/* COMPACT ROSTER OF 12 DEPARTMENT COORDINATORS */}
      <div
        className="coordinators-roster-block"
        role="region"
        aria-label="Department Coordinators Roster"
      >
        <div className="roster-header-bar">
          <div className="roster-meta-col">
            <span className="roster-kicker font-mono">12 DEPARTMENT COORDINATORS</span>
            <h3 className="roster-heading font-display">
              Cross-disciplinary academic coordinators
            </h3>
          </div>

          {/* Department Filter Chips */}
          <div
            className="roster-filter-pills"
            role="group"
            aria-label="Filter coordinators by department"
          >
            <button
              type="button"
              className={`roster-pill-btn font-mono ${!selectedDept ? 'is-active' : ''}`}
              onClick={() => setSelectedDept('')}
              aria-pressed={!selectedDept}
            >
              All Departments
            </button>
            {facultyDepartments.map((dept) => (
              <button
                key={dept}
                type="button"
                className={`roster-pill-btn font-mono ${selectedDept === dept ? 'is-active' : ''}`}
                onClick={() => setSelectedDept(dept)}
                aria-pressed={selectedDept === dept}
              >
                {dept}
              </button>
            ))}
          </div>
        </div>

        {/* Compact Coordinator Cards Grid (Whole card is the clickable link) */}
        <div className="coordinators-compact-grid">
          {filteredCoordinators.map((member) => (
            <button
              key={member.id}
              type="button"
              className="coordinator-compact-card"
              onClick={(e) => onSelect(member.id, e.currentTarget)}
              aria-label={`View coordinator profile: ${member.name}, ${member.department}`}
            >
              <div className="coordinator-avatar-frame">
                <img
                  src={member.photo}
                  alt={member.name}
                  width="64"
                  height="64"
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: member.photoPosition }}
                  className="coordinator-avatar-img"
                />
              </div>
              <div className="coordinator-text-body">
                <h4 className="coordinator-name font-display">{member.name}</h4>
                <p className="coordinator-dept font-body">{member.department}</p>
                <span className="coordinator-role font-mono">{member.role}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
