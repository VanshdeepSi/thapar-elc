import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { activities, departments } from '../data/activities'

export default function ActivitiesPage() {
  const [parameters, setParameters] = useSearchParams()
  const [visibleCount, setVisibleCount] = useState(8)
  const query = parameters.get('q') ?? ''
  const department = parameters.get('department') ?? ''
  const semester = parameters.get('semester') ?? ''
  const filtered = activities.filter((activity) => {
    const text =
      `${activity.title} ${activity.department} ${activity.summary} ${activity.equipment}`.toLowerCase()
    return (
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((term) => text.includes(term)) &&
      (!department || activity.department === department) &&
      (!semester || String(activity.semester) === semester)
    )
  })

  useEffect(() => {
    setVisibleCount(8)
  }, [query, department, semester])

  function changeFilter(name: string, value: string) {
    const next = new URLSearchParams(parameters)
    if (value) next.set(name, value)
    else next.delete(name)
    setParameters(next, { replace: true })
  }
  const suffix = parameters.size ? `?${parameters.toString()}` : ''
  const hasFilters = Boolean(query || department || semester)

  return (
    <main id="page-content" className="activities-page inner-page" tabIndex={-1}>
      <div className="page-introduction">
        <div>
          <Link className="back-home" to="/">
            ELC home
          </Link>
          <p className="eyebrow">Experiential learning</p>
          <h1>Explore ELC activities</h1>
        </div>
        <p>
          Discover practical engineering activities across undergraduate semesters. Explore the
          problem, the tools and what students learn by working through it.
        </p>
      </div>
      <div className="activity-filters" role="search" aria-label="Find learning activities">
        <div className="field">
          <label htmlFor="activity-search">Search activities</label>
          <input
            id="activity-search"
            type="search"
            value={query}
            placeholder="Try robotics, IoT or image processing"
            onChange={(event) => changeFilter('q', event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="department-filter">Department</label>
          <select
            id="department-filter"
            value={department}
            onChange={(event) => changeFilter('department', event.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="semester-filter">Semester</label>
          <select
            id="semester-filter"
            value={semester}
            onChange={(event) => changeFilter('semester', event.target.value)}
          >
            <option value="">All semesters</option>
            {[1, 2, 3, 4, 5].map((item) => (
              <option key={item} value={item}>
                Semester {item}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="results-summary">
        <p role="status">
          {filtered.length} {filtered.length === 1 ? 'activity' : 'activities'}
          {hasFilters ? ' found' : ' to explore'}
        </p>
        {hasFilters && (
          <button className="text-button" type="button" onClick={() => setParameters({})}>
            Clear filters
          </button>
        )}
      </div>
      {filtered.length ? (
        <>
          <div className="activity-catalogue">
            {filtered.slice(0, visibleCount).map((activity) => (
              <Link
                className="activity-entry"
                key={activity.slug}
                to={`/activities/${activity.slug}${suffix}`}
              >
                <div className="activity-meta">
                  <span>Semester {activity.semester}</span>
                  <span>{activity.department}</span>
                </div>
                <div className="activity-entry-copy">
                  <h2>{activity.title}</h2>
                  <p>{activity.summary}</p>
                </div>
                <span className="activity-view">View activity</span>
              </Link>
            ))}
          </div>
          <div className="catalogue-bottom">
            <p>
              Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} activities
            </p>
            {visibleCount < filtered.length && (
              <button
                className="outline-button"
                type="button"
                onClick={() => setVisibleCount((count) => count + 8)}
              >
                Show more activities
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <h2>No activities match these filters</h2>
          <p>Try another search term or explore all departments and semesters.</p>
          <button className="outline-button" type="button" onClick={() => setParameters({})}>
            Show all activities
          </button>
        </div>
      )}
      <p className="activity-source">
        These learning activities are drawn from the ELC programme brief. Semester labels describe
        curriculum placement.
      </p>
    </main>
  )
}
