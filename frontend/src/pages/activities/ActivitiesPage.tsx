import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { activities, departments, type Activity } from '../../data/activities'
import {
  getActivityFallbackSvg,
  getActivityPresentation,
} from '../../data/activityPresentation'
import ActivityDrawer from './components/ActivityDrawer'
import ActivitySpine, { ACTIVITIES_SPINE_ITEMS } from './components/ActivitySpine'
import RocketAscentCurve, { STAGES } from './components/RocketAscentCurve'

function parseFacultySummary(text: string) {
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
  const cleanedNames = lines.map(clean).filter(Boolean)
  return {
    names: cleanedNames,
    first: cleanedNames[0] ?? null,
    extraCount: Math.max(0, cleanedNames.length - 1),
    lead: leads.length > 0 ? clean(leads[0]) : (cleanedNames[0] ?? null),
  }
}

function conciseSummary(text: string, maxWords = 16): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  const firstSentence = clean.split(/(?<=[.!?])\s+/)[0] || clean
  const words = firstSentence.split(' ')
  if (words.length <= maxWords) return firstSentence
  return `${words.slice(0, maxWords).join(' ').replace(/[,;:]$/, '')}…`
}

export default function ActivitiesPage() {
  const [parameters, setParameters] = useSearchParams()
  const previewOpener = useRef<HTMLButtonElement | null>(null)
  const [isDepartmentMenuOpen, setIsDepartmentMenuOpen] = useState(false)
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid')
  const departmentMenuRef = useRef<HTMLDivElement | null>(null)

  const query = parameters.get('q') ?? ''
  const department = parameters.get('department') ?? ''
  const semester = parameters.get('semester') ?? ''
  const viewSlug = parameters.get('view') ?? ''
  const requestedGroup = parameters.get('group') ?? 'semester'
  const groupBy = ['semester', 'department', 'matrix'].includes(requestedGroup)
    ? requestedGroup
    : 'semester'

  // Measure floating header height for fixed paper shield, sticky rocket ribbon & left spine
  useEffect(() => {
    const updateStackVars = () => {
      const headerEl = document.querySelector('.site-header') as HTMLElement | null
      const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 94
      const telemetryH = window.innerWidth <= 768 ? 116 : 88
      document.documentElement.style.setProperty('--header-bottom', `${headerBottom}px`)
      document.documentElement.style.setProperty('--header-h', `${headerBottom}px`)
      document.documentElement.style.setProperty('--telemetry-h', `${telemetryH}px`)
      document.documentElement.style.setProperty('--stack', `${headerBottom + telemetryH}px`)
    }
    updateStackVars()
    window.addEventListener('resize', updateStackVars, { passive: true })
    return () => window.removeEventListener('resize', updateStackVars)
  }, [])

  // Dismiss department menu on outside click or Escape
  useEffect(() => {
    if (!isDepartmentMenuOpen) return
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!departmentMenuRef.current?.contains(event.target as Node)) {
        setIsDepartmentMenuOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsDepartmentMenuOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isDepartmentMenuOpen])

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

  const filtered = useMemo(() => {
    return activities.filter((activity) => {
      const text =
        `${activity.title} ${activity.department} ${activity.summary} ${activity.equipment} ${activity.faculty}`.toLowerCase()
      return (
        terms.every((term) => text.includes(term)) &&
        searchedSemesters.every((value) => value === activity.semester) &&
        (!department || activity.department === department) &&
        (!semester || String(activity.semester) === semester)
      )
    })
  }, [terms, searchedSemesters, department, semester])

  const drawerActivity = useMemo(() => {
    if (!viewSlug) return null
    return activities.find((a) => a.slug === viewSlug) || null
  }, [viewSlug])

  const hasFilters = Boolean(query || department || semester)
  const detailParameters = new URLSearchParams(window.location.search)
  detailParameters.delete('view')
  const suffix = detailParameters.size ? `?${detailParameters.toString()}` : ''

  function changeFilter(name: string, value: string) {
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(name, value)
    else next.delete(name)
    setParameters(next, { replace: true })
  }

  function clearFilters() {
    const next = new URLSearchParams()
    if (groupBy !== 'semester') next.set('group', groupBy)
    setParameters(next, { replace: true })
  }

  function openDrawer(activity: Activity, opener?: HTMLButtonElement) {
    if (opener) previewOpener.current = opener
    const next = new URLSearchParams(window.location.search)
    next.set('view', activity.slug)
    setParameters(next, { replace: true })
  }

  function closeDrawer() {
    const next = new URLSearchParams(window.location.search)
    next.delete('view')
    setParameters(next, { replace: true })
    previewOpener.current?.focus()
  }

  function navigateDrawer(nextActivity: Activity) {
    const next = new URLSearchParams(window.location.search)
    next.set('view', nextActivity.slug)
    setParameters(next, { replace: true })
  }

  const headingText = useMemo(() => {
    if (!hasFilters) return `${activities.length} activities across semesters 1 to 5`
    if (semester && !department && !query) {
      return `${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'} in semester ${semester}`
    }
    if (department && !semester && !query) {
      return `${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'} in ${department}`
    }
    return `${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'} matched`
  }, [hasFilters, semester, department, query, filtered.length])

  const semesterGroups = useMemo(() => {
    return STAGES.map((stg) => {
      const items = filtered.filter((a) => String(a.semester) === stg.sem)
      return {
        id: `sem-${stg.sem}`,
        sem: stg.sem,
        title: stg.title,
        topics: stg.topics,
        items,
      }
    }).filter((g) => g.items.length > 0)
  }, [filtered])

  const departmentGroups = useMemo(() => {
    return departments
      .map((name, idx) => ({
        name,
        id: `dept-${idx}`,
        items: filtered
          .filter((a) => a.department === name)
          .sort((a, b) => a.semester - b.semester),
      }))
      .filter((g) => g.items.length > 0)
  }, [filtered])

  function renderCard(activity: Activity, showSemBadge = true) {
    const faculty = parseFacultySummary(activity.faculty)
    const { tools, photo } = getActivityPresentation(activity)
    const topTools = tools.slice(0, 2)

    return (
      <article
        key={activity.slug}
        className={`activity-visual-card activity-spec-row ${layoutMode === 'list' ? 'is-list' : ''}`}
        aria-labelledby={`title-${activity.slug}`}
      >
        <div className="act-card-media">
          <img
            src={photo.src}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            loading="eager"
            decoding="async"
            onError={(event) => {
              const img = event.currentTarget
              if (img.dataset.fallbackApplied) return
              img.dataset.fallbackApplied = '1'
              img.src = getActivityFallbackSvg(activity.department, activity.semester)
            }}
          />
          {showSemBadge && (
            <span className="act-sem-badge activity-spec-sem-tag">Sem {activity.semester}</span>
          )}
        </div>

        <div className="act-card-body">
          <p className="act-card-dept">{activity.department}</p>
          <h3 id={`title-${activity.slug}`} className="act-card-title">
            <Link to={`/activities/${activity.slug}${suffix}`}>{activity.title}</Link>
          </h3>
          <p className="act-card-summary">{conciseSummary(activity.summary, 14)}</p>
          {topTools.length > 0 && (
            <ul className="act-card-tags" aria-label="Primary tools">
              {topTools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
          )}
          <div className="act-card-footer">
            <span className="act-card-lead">
              {faculty.lead ? `Lead: ${faculty.lead}` : 'Faculty-mentored'}
            </span>
            <button
              className="act-card-preview"
              type="button"
              aria-label={`Preview ${activity.title}`}
              onClick={(event) => openDrawer(activity, event.currentTarget)}
            >
              Preview →
            </button>
          </div>
        </div>
      </article>
    )
  }

  return (
    <main id="page-content" className="activities-page activity-directory inner-page" tabIndex={-1}>
      {/* WARM STONE EDITORIAL HEADER BAND */}
      <section className="act-hero-band" aria-label="Activities catalog">
        <div className="act-container">
          <p className="act-kicker">Curricular catalogue · Sem 1–5</p>
          <div className="act-hero-grid">
            <h1>{headingText}</h1>
            <p className="act-hero-lead">
              Required studio builds moving from first-year tools to autonomous systems, power
              electronics, and applied AI.
            </p>
          </div>

          {/* SINGLE-ROW CLEAN FILTER & VIEW BAR */}
          <div className="act-toolbar" role="search" aria-label="Find learning activities">
            <div className="act-toolbar-top">
              <div className="act-search-wrap">
                <label className="visually-hidden" htmlFor="activity-search">
                  Search activities
                </label>
                <input
                  id="activity-search"
                  type="search"
                  value={query}
                  placeholder="Search activity, faculty, or tool…"
                  onChange={(event) => changeFilter('q', event.target.value)}
                />
              </div>

              <div className="department-dropdown" ref={departmentMenuRef}>
                <button
                  type="button"
                  className="act-dropdown-btn"
                  aria-label={`Department: ${department || 'All Departments'}`}
                  aria-haspopup="menu"
                  aria-expanded={isDepartmentMenuOpen}
                  aria-controls="department-menu"
                  data-active={department ? 'true' : 'false'}
                  onClick={() => setIsDepartmentMenuOpen((open) => !open)}
                >
                  <span>{department || 'All Departments'}</span>
                  <span aria-hidden="true">▾</span>
                </button>
                {isDepartmentMenuOpen && (
                  <div
                    id="department-menu"
                    className="department-dropdown-menu"
                    role="menu"
                    aria-label="Filter by department"
                  >
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={!department}
                      className="department-dropdown-option"
                      onClick={() => {
                        changeFilter('department', '')
                        setIsDepartmentMenuOpen(false)
                      }}
                    >
                      All Departments
                    </button>
                    {departments.map((name) => (
                      <button
                        key={name}
                        type="button"
                        role="menuitemradio"
                        aria-checked={department === name}
                        className="department-dropdown-option"
                        onClick={() => {
                          changeFilter('department', name)
                          setIsDepartmentMenuOpen(false)
                        }}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <label className="act-sem-select-wrap">
                <span className="visually-hidden">Filter by semester</span>
                <select
                  aria-label="Filter by semester"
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
              </label>

              <div className="act-layout-toggle" role="group" aria-label="Card layout">
                <button
                  type="button"
                  aria-pressed={layoutMode === 'grid'}
                  onClick={() => setLayoutMode('grid')}
                >
                  Grid
                </button>
                <button
                  type="button"
                  aria-pressed={layoutMode === 'list'}
                  onClick={() => setLayoutMode('list')}
                >
                  List
                </button>
              </div>
            </div>

            {/* 5-SEMESTER QUICK FILTER STRIP + GROUPING + STATUS */}
            <div className="act-toolbar-bottom">
              <div className="act-sem-tabs" role="group" aria-label="Semester tabs">
                {['', '1', '2', '3', '4', '5'].map((semVal) => (
                  <button
                    key={semVal || 'all'}
                    type="button"
                    className={`act-sem-tab ${semester === semVal ? 'is-active' : ''}`}
                    aria-pressed={semester === semVal}
                    onClick={() => changeFilter('semester', semVal)}
                  >
                    {semVal ? `Sem ${semVal}` : 'All'}
                  </button>
                ))}
              </div>

              <div className="act-meta-controls">
                <p role="status" className="act-status-text">
                  {filtered.length} {filtered.length === 1 ? 'activity' : 'activities'} shown
                </p>
                {hasFilters && (
                  <button type="button" className="act-clear-btn" onClick={clearFilters}>
                    Clear all
                  </button>
                )}
                <div className="act-group-toggle" role="group" aria-label="Display mode">
                  <button
                    type="button"
                    aria-pressed={groupBy === 'semester'}
                    onClick={() => changeFilter('group', 'semester')}
                  >
                    Semester
                  </button>
                  <button
                    type="button"
                    aria-pressed={groupBy === 'department'}
                    onClick={() => changeFilter('group', 'department')}
                  >
                    Department
                  </button>
                  <button
                    type="button"
                    aria-pressed={groupBy === 'matrix'}
                    onClick={() => changeFilter('group', 'matrix')}
                  >
                    Matrix
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STICKY SCROLL-DRIVEN ROCKET ASCENT TELEMETRY RIBBON */}
      <div className="act-telemetry-dock">
        <div className="act-container">
          <RocketAscentCurve
            selectedSemester={semester}
            visibleSemesters={semesterGroups.map((g) => g.sem)}
            groupBy={groupBy}
          />
        </div>
      </div>

      {/* LEFT VERTICAL LERPED SPINE PROGRESS SCROLLER (>= 1360px) + 2px MOBILE TOP BAR */}
      {groupBy === 'semester' && semesterGroups.length >= 2 && (
        <ActivitySpine
          items={ACTIVITIES_SPINE_ITEMS.filter((item) =>
            semesterGroups.some((g) => g.id === item.id),
          )}
        />
      )}

      {/* MAIN VISUAL CATALOG */}
      <section className="act-catalog-band">
        <div className="act-container">
          {groupBy === 'matrix' ? (
            <div className="activity-matrix-section" aria-label="Curriculum Matrix View">
              <table className="curriculum-matrix-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <th key={s}>Sem {s}</th>
                    ))}
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((deptName) => {
                    const deptActivities = activities.filter((a) => a.department === deptName)
                    return (
                      <tr key={deptName}>
                        <td>
                          <strong>{deptName}</strong>
                        </td>
                        {[1, 2, 3, 4, 5].map((s) => {
                          const matches = deptActivities.filter((a) => a.semester === s)
                          const active = department === deptName && semester === String(s)
                          return (
                            <td key={s}>
                              {matches.length > 0 ? (
                                <button
                                  type="button"
                                  className={`matrix-cell-btn ${active ? 'is-active' : ''}`}
                                  onClick={() => {
                                    const next = new URLSearchParams(window.location.search)
                                    next.set('department', deptName)
                                    next.set('semester', String(s))
                                    next.set('group', 'semester')
                                    setParameters(next, { replace: true })
                                  }}
                                  aria-label={`${matches.length} activities in ${deptName} Semester ${s}. Click to filter.`}
                                >
                                  {matches.length}
                                </button>
                              ) : (
                                <span className="matrix-empty">—</span>
                              )}
                            </td>
                          )
                        })}
                        <td className="matrix-total-cell">{deptActivities.length}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : filtered.length === 0 ? (
            <div className="act-empty">
              <h2>No activities match these filters</h2>
              <p>Try clearing search terms or switching back to all semesters.</p>
              <button type="button" className="act-empty-btn" onClick={clearFilters}>
                Show all 26 activities
              </button>
            </div>
          ) : groupBy === 'semester' ? (
            <div className="act-groups-stack">
              {semesterGroups.map((group) => (
                <section
                  className="semester-split-section act-group-section"
                  key={group.id}
                  id={group.id}
                  aria-labelledby={`h-${group.id}`}
                >
                  <header className="act-group-header">
                    <div>
                      <span className="act-group-kicker">
                        0{group.sem} · Semester {group.sem}
                      </span>
                      <h2 id={`h-${group.id}`}>{group.title}</h2>
                    </div>
                    <span className="act-group-count">
                      {group.items.length} {group.items.length === 1 ? 'activity' : 'activities'}
                    </span>
                  </header>
                  <div className={layoutMode === 'list' ? 'act-cards-list' : 'act-cards-grid'}>
                    {group.items.map((activity) => renderCard(activity, true))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="act-groups-stack">
              {departmentGroups.map((group) => (
                <section
                  className="activity-department act-group-section"
                  key={group.id}
                  id={group.id}
                  aria-labelledby={`h-${group.id}`}
                >
                  <header className="department-heading act-group-header">
                    <h2 id={`h-${group.id}`}>{group.name}</h2>
                    <span className="act-group-count">
                      {group.items.length} {group.items.length === 1 ? 'activity' : 'activities'}
                    </span>
                  </header>
                  <div className={layoutMode === 'list' ? 'act-cards-list' : 'act-cards-grid'}>
                    {group.items.map((activity) => renderCard(activity, true))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>

      {drawerActivity && (
        <ActivityDrawer
          activity={drawerActivity}
          allActivities={filtered.length > 0 ? filtered : activities}
          suffix={suffix}
          onClose={closeDrawer}
          onNavigate={navigateDrawer}
        />
      )}
    </main>
  )
}
