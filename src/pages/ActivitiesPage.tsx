import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { activities, departments } from '../data/activities'
import type { Activity } from '../data/activities'
import { getActivityPresentation } from '../data/activityPresentation'
import ActivityPreview from '../components/ActivityPreview'
import '../activities.css'
import '../activityDirectory.css'

// Preserve the supplied names; only remove list markers and repeated role labels for the directory.
function facultySummary(text: string) {
  const lines = text
    .split(/\n+/)
    .filter((line) => line.trim() && !/^activity coordinators:?$/i.test(line.trim()))
  const clean = (line: string) =>
    line
      .replace(/^\s*(?:[•*]|\d+[.)]|[lI][.)])\s*/, '')
      .replace(/\s*\((?:Activity|Team) Lead\)/gi, '')
      .replace(/\s*\((?:(?:Assistant|Associate) )?Professor[^)]*\)/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim()
  const leads = lines.filter((line) => /\((?:Activity|Team) Lead\)/i.test(line))
  return { names: lines.map(clean).join(', '), lead: leads.length === 1 ? clean(leads[0]) : null }
}

export default function ActivitiesPage() {
  const [parameters, setParameters] = useSearchParams()
  const [preview, setPreview] = useState<Activity | null>(null)
  const previewOpener = useRef<HTMLButtonElement | null>(null)
  const query = parameters.get('q') ?? ''
  const department = parameters.get('department') ?? ''
  const semester = parameters.get('semester') ?? ''
  const normalized = query.trim().toLowerCase()
  const searchedSemesters = [...normalized.matchAll(/\bsem(?:ester)?\s*([1-5])\b/g)].map((match) =>
    Number(match[1]),
  )
  if (/^[1-5]$/.test(normalized)) searchedSemesters.push(Number(normalized))
  const terms = (
    /^[1-5]$/.test(normalized) ? '' : normalized.replace(/\bsem(?:ester)?\s*[1-5]\b/g, ' ')
  )
    .split(/\s+/)
    .filter(Boolean)
  const filtered = activities.filter((activity) => {
    const text =
      `${activity.title} ${activity.department} ${activity.summary} ${activity.equipment} ${activity.faculty}`.toLowerCase()
    return (
      terms.every((term) => text.includes(term)) &&
      searchedSemesters.every((value) => value === activity.semester) &&
      (!department || activity.department === department) &&
      (!semester || String(activity.semester) === semester)
    )
  })
  const groups = departments
    .map((name, index) => ({
      name,
      id: `department-${index}`,
      items: filtered
        .filter((activity) => activity.department === name)
        .sort((a, b) => a.semester - b.semester),
    }))
    .filter((group) => group.items.length)
  const hasFilters = Boolean(query || department || semester)
  const suffix = parameters.size ? `?${parameters.toString()}` : ''

  function changeFilter(name: string, value: string) {
    const next = new URLSearchParams(window.location.search)
    next.delete('view')
    if (value) next.set(name, value)
    else next.delete(name)
    setParameters(next, { replace: true })
  }
  function clearFilters() {
    setParameters({}, { replace: true })
  }

  return (
    <main id="page-content" className="activities-page activity-directory inner-page" tabIndex={-1}>
      <div className="directory-introduction">
        <p className="directory-eyebrow">Activities</p>
        <h1>
          {activities.length} activities across <br />
          semesters 1 to 5
        </h1>
      </div>
      <div className="directory-search" role="search" aria-label="Find learning activities">
        <label className="visually-hidden" htmlFor="activity-search">
          Search activities
        </label>
        <input
          id="activity-search"
          type="search"
          value={query}
          placeholder="Search by activity, faculty or semester"
          onChange={(event) => changeFilter('q', event.target.value)}
        />
        <div className="department-pills" role="group" aria-label="Filter by department">
          <button
            type="button"
            aria-pressed={!department}
            onClick={() => changeFilter('department', '')}
          >
            All
          </button>
          {departments.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={department === name}
              onClick={() => changeFilter('department', name)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="directory-filter-summary">
          <div className="directory-status">
            <p role="status">
              {filtered.length} {filtered.length === 1 ? 'activity' : 'activities'} shown
            </p>
            {hasFilters && (
              <button className="directory-clear" type="button" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
          <div className="directory-semester">
            <label htmlFor="semester-filter">Semester</label>
            <select
              id="semester-filter"
              value={semester}
              onChange={(event) => changeFilter('semester', event.target.value)}
            >
              <option value="">All semesters</option>
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  Semester {value}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      {groups.length ? (
        <div className="activity-directory-groups">
          {groups.map((group) => (
            <section className="activity-department" key={group.name} aria-labelledby={group.id}>
              <div className="department-heading">
                <h2 id={group.id}>{group.name}</h2>
                <span>
                  {group.items.length} {group.items.length === 1 ? 'activity' : 'activities'}
                </span>
              </div>
              <div>
                {group.items.map((activity) => {
                  const faculty = facultySummary(activity.faculty)
                  const { photo } = getActivityPresentation(activity)
                  return (
                    <article
                      key={activity.slug}
                      className="directory-row"
                      aria-labelledby={`title-${activity.slug}`}
                    >
                      <span className="directory-row-semester">
                        <span className="visually-hidden">Semester </span>
                        <span aria-hidden="true">Sem </span>
                        {activity.semester}
                      </span>
                      <div className="directory-row-copy">
                        <h3 id={`title-${activity.slug}`}>
                          <Link to={`/activities/${activity.slug}${suffix}`}>{activity.title}</Link>
                        </h3>
                        {faculty.lead && <p className="directory-row-lead">Lead: {faculty.lead}</p>}
                        <p className="directory-row-faculty">
                          <span className="visually-hidden">Faculty: </span>
                          {faculty.names}
                        </p>
                      </div>
                      <button
                        className="directory-row-preview"
                        type="button"
                        aria-label={`Preview ${activity.title}`}
                        onClick={(event) => {
                          previewOpener.current = event.currentTarget
                          setPreview(activity)
                        }}
                      >
                        {photo ? 'Photo preview' : 'Quick view'} <span aria-hidden="true">↗</span>
                      </button>
                    </article>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No activities match these filters</h2>
          <p>Try another search term or explore all departments and semesters.</p>
          <button className="outline-button" type="button" onClick={clearFilters}>
            Show all activities
          </button>
        </div>
      )}
      <p className="activity-source">
        Activities and faculty are listed in the ELC programme brief. Photo previews show related
        learning environments from Thapar’s ELC gallery.
      </p>
      {preview && (
        <ActivityPreview
          activity={preview}
          suffix={suffix}
          onClose={() => {
            setPreview(null)
            previewOpener.current?.focus()
          }}
        />
      )}
    </main>
  )
}
