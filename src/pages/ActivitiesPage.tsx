import { useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Link, useSearchParams } from 'react-router-dom'
import { activities, departments } from '../data/activities'
import type { Activity } from '../data/activities'
import { activityTopics } from '../data/activityPresentation'
import ActivityCard from '../components/ActivityCard'
import ActivityPreview from '../components/ActivityPreview'
import '../activities.css'

export default function ActivitiesPage() {
  const [parameters, setParameters] = useSearchParams()
  const [visibleCount, setVisibleCount] = useState(8)
  const [preview, setPreview] = useState<Activity | null>(null)
  const previewOpener = useRef<HTMLButtonElement | null>(null)
  const view = parameters.get('view') === 'list' ? 'list' : 'cards'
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
  function clearFilters() {
    setParameters(view === 'list' ? { view: 'list' } : {})
  }

  return (
    <main id="page-content" className="activities-page inner-page" tabIndex={-1}>
      <div className="page-introduction">
        <div>
          <Link className="back-home" to="/">
            ELC home
          </Link>
          <p className="eyebrow">Experiential learning</p>
          <h1>Explore ELC activities</h1>
          <p className="activities-lead">
            Find a problem worth solving. Explore the tools, work with your team and learn by
            building something real.
          </p>
          <p className="activities-overview">
            {activities.length} documented activities · {departments.length} departments · Semesters
            1–5
          </p>
        </div>
        <div className="activities-photo-collage" aria-label="Learning at ELC">
          <figure className="collage-primary">
            <img
              src="/images/elc-arm-team.webp"
              alt="Students and a mentor examining a robotic arm at an ELC workbench"
              width="400"
              height="266"
              fetchPriority="high"
            />
            <figcaption>Robotic-arm work at ELC</figcaption>
          </figure>
          <div className="collage-secondary">
            <figure>
              <img
                src="/images/elc-tools-session.webp"
                alt="Students using laptops during a learning session at Thapar"
                width="400"
                height="266"
              />
              <figcaption>Learning the tools</figcaption>
            </figure>
            <figure>
              <img
                src="/images/elc-workspace.webp"
                alt="Teams working in a shared ELC activity workspace"
                width="400"
                height="266"
              />
              <figcaption>Working together</figcaption>
            </figure>
          </div>
        </div>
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
      <div className="activity-topic-filters">
        <span>Explore a topic</span>
        {activityTopics.map((topic) => (
          <button
            key={topic.query}
            type="button"
            aria-pressed={query.toLowerCase() === topic.query}
            onClick={() =>
              changeFilter('q', query.toLowerCase() === topic.query ? '' : topic.query)
            }
          >
            {topic.label}
          </button>
        ))}
      </div>
      <div className="results-summary">
        <div className="results-status">
          <p role="status">
            {filtered.length} {filtered.length === 1 ? 'activity' : 'activities'}
            {hasFilters ? ' found' : ' to explore'}
          </p>
          {hasFilters && (
            <button className="text-button" type="button" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
        <div className="catalogue-view-controls" aria-label="Catalogue display">
          <button
            type="button"
            aria-label="Card view"
            aria-pressed={view === 'cards'}
            onClick={() => changeFilter('view', '')}
          >
            Cards
          </button>
          <button
            type="button"
            aria-label="List view"
            aria-pressed={view === 'list'}
            onClick={() => changeFilter('view', 'list')}
          >
            List
          </button>
        </div>
      </div>
      {filtered.length ? (
        <>
          <div className="activity-catalogue" data-view={view}>
            <AnimatePresence initial={false}>
              {filtered.slice(0, visibleCount).map((activity) => (
                <ActivityCard
                  key={activity.slug}
                  activity={activity}
                  suffix={suffix}
                  onPreview={(item, opener) => {
                    previewOpener.current = opener
                    setPreview(item)
                  }}
                />
              ))}
            </AnimatePresence>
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
          <button className="outline-button" type="button" onClick={clearFilters}>
            Show all activities
          </button>
        </div>
      )}
      <p className="activity-source">
        These learning activities are drawn from the ELC programme brief. Semester labels describe
        curriculum placement. Photographs show related learning environments from Thapar’s ELC
        gallery.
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
