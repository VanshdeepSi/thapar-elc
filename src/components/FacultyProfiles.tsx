import { useId, useState } from 'react'
import { faculty, facultyDepartments } from '../data/faculty'
import type { FacultyMember } from '../data/faculty'

export type SelectFaculty = (id: string, opener: HTMLButtonElement) => void

function FacultyCard({ member, onSelect }: { member: FacultyMember; onSelect: SelectFaculty }) {
  return (
    <div className="faculty-card">
      <img
        src={member.photo}
        alt={member.name}
        width="112"
        height="136"
        loading="lazy"
        decoding="async"
        style={{ objectPosition: member.photoPosition }}
      />
      <div className="faculty-card-copy">
        <p className="eyebrow">{member.role}</p>
        <h3>{member.name}</h3>
        <p className="faculty-designation">{member.designation}</p>
        <p className="faculty-department">{member.department}</p>
        <button
          type="button"
          aria-label={`View profile: ${member.name}`}
          onClick={(event) => onSelect(member.id, event.currentTarget)}
        >
          View profile
        </button>
      </div>
    </div>
  )
}

export default function FacultyProfiles({
  onSelect,
  expanded = false,
}: {
  onSelect: SelectFaculty
  expanded?: boolean
}) {
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('')
  const selectId = useId()
  const coordinators = faculty.slice(2)
  const visible = coordinators.filter(
    (member) =>
      (!department || member.department === department) &&
      `${member.name} ${member.department}`.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <div>
      <div className="faculty-grid faculty-leadership">
        {faculty.slice(0, 2).map((member) => (
          <FacultyCard key={member.id} member={member} onSelect={onSelect} />
        ))}
      </div>
      <details className="faculty-directory" open={expanded || undefined}>
        <summary>
          <span>Meet the department coordinators</span>
          <span className="directory-count">12 faculty members</span>
          <span className="area-toggle">
            <span className="when-closed">Explore</span>
            <span className="when-open">Less</span>
          </span>
        </summary>
        <div className="faculty-directory-content">
          <div className="faculty-filter">
            {expanded && (
              <label className="people-search">
                Search coordinators
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Name or department"
                />
              </label>
            )}
            <label htmlFor={selectId}>Department</label>
            <select
              id={selectId}
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
            >
              <option value="">All departments</option>
              {facultyDepartments.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <p aria-live="polite">
              {visible.length} faculty {visible.length === 1 ? 'member' : 'members'}
            </p>
          </div>
          {visible.length === 0 && (
            <p className="people-empty">
              No coordinators match. Try a different name or department.
            </p>
          )}
          <div className="faculty-grid faculty-coordinators">
            {visible.map((member) => (
              <FacultyCard key={member.id} member={member} onSelect={onSelect} />
            ))}
          </div>
          <p className="media-source">
            Faculty roles, departments and coordinator portraits are listed in the ELC centre brief.
          </p>
        </div>
      </details>
    </div>
  )
}
