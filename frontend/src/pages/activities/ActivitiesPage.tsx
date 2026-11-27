import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { activities, departments, type Activity } from '../../data/activities'
import ActivityDrawer from './components/ActivityDrawer'
import ActivitySpine, { ACTIVITIES_SPINE_ITEMS } from './components/ActivitySpine'
import RocketAscentCurve, { STAGES } from './components/RocketAscentCurve'
import HardwarePictogram, {
  getPictogramKeyForActivity,
} from '../../components/media/HardwarePictogram'

/* ==========================================================================
   HARDWARE STACK AUDIT & DOCX DISCREPANCIES (Bug 7 & QA Report)

   1. air-thermodynamics (Chemical Engineering, Semester 1):
      Documented in ELC docx as Energy Technology Laboratory (B119). Uses benchtop
      apparatus (syringes, water bath, digital temperature/pressure sensors, glass wool).
      Categorized under 'Process & Power', NOT digital embedded IoT.

   2. design-tools (Computer Science, Semester 1):
      Documented in ELC docx as online introductory lecture sessions introducing students
      to cross-disciplinary software tools (Android Studio, Xcode, Flutter, React Native,
      Tableau, Power BI, Python, MATLAB, firewalls, Arduino, Raspberry Pi, AWS, GitHub, Spark).
      This is a cross-disciplinary tools survey lecture, NOT physical hardware fabrication.
   ========================================================================== */

export const HARDWARE_LENSES = [
  'All Hardware',
  'Robotics & Control',
  'Embedded & IoT',
  'AI & Vision',
  'Process & Power',
] as const

export type HardwareLens = (typeof HARDWARE_LENSES)[number]

export function matchesHardwareLens(activity: Activity, lens: HardwareLens): boolean {
  if (lens === 'All Hardware') return true
  const text = `${activity.title} ${activity.equipment} ${activity.summary}`.toLowerCase()
  if (lens === 'Robotics & Control') {
    return /robot|arm|actuator|motor|servo|kinematics|control|stepper|pneumatic/.test(text)
  }
  if (lens === 'Embedded & IoT') {
    if (activity.slug === 'air-thermodynamics') return false
    return /arduino|iot|edge|mqtt|raspberry|fpga|verilog|pcb|etching|microcontroller|firmware|circuit/.test(
      text,
    )
  }
  if (lens === 'AI & Vision') {
    return /opencv|vision|camera|ml|machine learning|wearable|matlab|data|analytics/.test(text)
  }
  if (lens === 'Process & Power') {
    return /power|inverter|thermodynamics|pvt|isobaric|pressure|stator|winding|energy|chemical|biotech|syringe|water bath/.test(
      text,
    )
  }
  return true
}

export function getHardwareBlueprintTags(activity: Activity): string[] {
  const equip = activity.equipment.toLowerCase()
  const title = activity.title.toLowerCase()
  const tags: string[] = []

  if (equip.includes('robot') || title.includes('robot') || equip.includes('arm'))
    tags.push('Robotics / 6-DOF Arm')
  if (equip.includes('actuator') || equip.includes('motor') || equip.includes('servo'))
    tags.push('Servo Actuators / PWM')
  if (title.includes('kinematics') || equip.includes('kinematics'))
    tags.push('Forward/Inv Kinematics')
  if (title.includes('stator') || equip.includes('rewinding') || equip.includes('stator'))
    tags.push('DC Stator / Coil Winding')

  if (equip.includes('arduino') || title.includes('arduino'))
    tags.push('Arduino / Microcontrollers')
  if (equip.includes('raspberry') || equip.includes('pi')) tags.push('Raspberry Pi / Linux')
  if (equip.includes('pcb') || equip.includes('etching') || title.includes('pcb'))
    tags.push('Chemical PCB Etching')
  if (equip.includes('fpga') || equip.includes('verilog') || title.includes('fpga'))
    tags.push('FPGA / Verilog HDL')
  if (equip.includes('iot') || equip.includes('mqtt') || equip.includes('edge'))
    tags.push('Edge IoT / MQTT')

  if (equip.includes('opencv') || equip.includes('vision') || title.includes('vision'))
    tags.push('OpenCV / Vision')
  if (equip.includes('ml') || title.includes('ml') || equip.includes('wearable'))
    tags.push('Wearable ML / Sensors')
  if (equip.includes('matlab')) tags.push('MATLAB / Simulation')
  if (equip.includes('tableau') || equip.includes('power bi')) tags.push('Data Analytics / Tableau')

  if (
    equip.includes('pvt') ||
    equip.includes('isobaric') ||
    equip.includes('syringe') ||
    title.includes('pressure')
  )
    tags.push('PVT / Thermodynamics')
  if (equip.includes('power supply') || equip.includes('inverter') || title.includes('inverter'))
    tags.push('Switch-Mode Inverter')
  if (equip.includes('firewall') || equip.includes('security') || title.includes('firewall'))
    tags.push('Firewall / Packet Filter')
  if (equip.includes('water bath') || equip.includes('conical flask'))
    tags.push('Process Instrumentation')
  if (title.includes('cad') || equip.includes('cad')) tags.push('CAD / Parametric Solid')

  if (tags.length === 0) {
    if (activity.semester === 1) tags.push('Precision Hand Tools', 'Benchtop CAD')
    else if (activity.semester === 2) tags.push('Microcontroller I/O', 'Sensor Interfacing')
    else if (activity.semester === 3) tags.push('Closed-Loop Control', 'Signal Conditioning')
    else if (activity.semester === 4) tags.push('Embedded Firmware', 'Embedded Kinematics')
    else tags.push('System Synthesis', 'Hardware Validation')
  } else if (tags.length === 1) {
    tags.push(activity.department.replace('Engineering', '').trim() + ' Tools')
  }

  return tags.slice(0, 3)
}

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
    firstTwo: cleanedNames.slice(0, 2).join(', '),
    extraCount: Math.max(0, cleanedNames.length - 2),
    lead: leads.length > 0 ? clean(leads[0]) : null,
  }
}

export default function ActivitiesPage() {
  const [parameters, setParameters] = useSearchParams()
  const previewOpener = useRef<HTMLButtonElement | null>(null)
  const [isDepartmentMenuOpen, setIsDepartmentMenuOpen] = useState(false)
  const departmentMenuRef = useRef<HTMLDivElement | null>(null)

  const query = parameters.get('q') ?? ''
  const department = parameters.get('department') ?? ''
  const semester = parameters.get('semester') ?? ''
  const hardwareParam = parameters.get('hardware') ?? ''
  const viewSlug = parameters.get('view') ?? ''
  const requestedGroup = parameters.get('group') ?? 'semester'
  const groupBy = ['semester', 'department', 'matrix'].includes(requestedGroup)
    ? requestedGroup
    : 'semester'

  const hardwareLens: HardwareLens = HARDWARE_LENSES.includes(hardwareParam as HardwareLens)
    ? (hardwareParam as HardwareLens)
    : 'All Hardware'

  // Dynamic sticky stacking calculation (BUG 1)
  useEffect(() => {
    const updateStackVars = () => {
      const headerEl = document.querySelector('.site-header') as HTMLElement | null
      const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 94
      const isMobile = window.innerWidth <= 768
      const telemetryH = isMobile ? 116 : 88
      const stack = headerBottom + telemetryH
      document.documentElement.style.setProperty('--header-bottom', `${headerBottom}px`)
      document.documentElement.style.setProperty('--header-h', `${headerBottom}px`)
      document.documentElement.style.setProperty('--telemetry-h', `${telemetryH}px`)
      document.documentElement.style.setProperty('--stack', `${stack}px`)
    }

    updateStackVars()
    const headerEl = document.querySelector('.site-header')
    let observer: ResizeObserver | null = null
    if (headerEl && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateStackVars)
      observer.observe(headerEl)
    }
    window.addEventListener('resize', updateStackVars, { passive: true })

    return () => {
      if (observer) observer.disconnect()
      window.removeEventListener('resize', updateStackVars)
    }
  }, [])

  // Department dropdown dismissal (outside click / Escape)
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

  // Term and semester matching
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
        (!semester || String(activity.semester) === semester) &&
        matchesHardwareLens(activity, hardwareLens)
      )
    })
  }, [terms, searchedSemesters, department, semester, hardwareLens])

  // Deep-linkable side drawer
  const drawerActivity = useMemo(() => {
    if (!viewSlug) return null
    return activities.find((a) => a.slug === viewSlug) || null
  }, [viewSlug])

  const hasFilters = Boolean(query || department || semester || hardwareLens !== 'All Hardware')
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

  // Dynamic H1 heading
  const headingText = useMemo(() => {
    if (!hasFilters) {
      return `${activities.length} activities across semesters 1 to 5`
    }
    if (semester && !department && !query && hardwareLens === 'All Hardware') {
      return `${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'} in semester ${semester}`
    }
    if (department && !semester && !query && hardwareLens === 'All Hardware') {
      return `${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'} in ${department}`
    }
    return `${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'} matched`
  }, [hasFilters, semester, department, query, hardwareLens, filtered.length])

  // Grouped by semester with stage metadata
  const semesterGroups = useMemo(() => {
    return STAGES.map((stg) => {
      const items = filtered.filter((a) => String(a.semester) === stg.sem)
      return {
        id: `sem-${stg.sem}`,
        sem: stg.sem,
        numeral: `0${stg.sem}`,
        title: stg.title,
        topics: stg.topics,
        items,
        count: items.length,
        cumulative: stg.cumulative,
        percent: Math.round((stg.cumulative / 26) * 100),
      }
    }).filter((g) => g.items.length > 0)
  }, [filtered])

  // Grouped by department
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

  return (
    <main id="page-content" className="activities-page activity-directory inner-page" tabIndex={-1}>
      {/* 1. LEFT SPINE PAGE-POSITION SLIDER (Matches Image 2 reference; >= 1360px) */}
      <ActivitySpine items={ACTIVITIES_SPINE_ITEMS} />

      {/* 2. OVERVIEW / INTRODUCTION */}
      <div id="activities-hero" className="directory-introduction">
        <div className="directory-intro-col">
          <div className="centre-kicker font-mono">
            <span aria-hidden="true" />
            CURRICULAR ARC • SEMESTERS 1 TO 5
          </div>
          <h1 className="font-display">{headingText}</h1>
        </div>
        <p className="directory-lead font-body">
          Every undergraduate discipline completes required experiential coursework each term,
          moving systematically from precision hand tools to advanced multi-disciplinary robotics,
          machine learning, and autonomous power systems.
        </p>
      </div>

      {/* 3. DIRECTORY SEARCH & STICKY FILTERS BAR */}
      <div
        id="directory-search-section"
        className="directory-search"
        role="search"
        aria-label="Find learning activities"
      >
        <div className="directory-search-row">
          <div className="directory-search-field">
            <label className="visually-hidden" htmlFor="activity-search">
              Search activities
            </label>
            <input
              id="activity-search"
              type="search"
              value={query}
              placeholder="Search by activity, faculty, skill or hardware..."
              onChange={(event) => changeFilter('q', event.target.value)}
            />
          </div>

          {/* Department Filter Dropdown */}
          <div className="department-dropdown" ref={departmentMenuRef}>
            <button
              type="button"
              className="dept-pill-btn department-dropdown-trigger font-mono"
              aria-haspopup="menu"
              aria-expanded={isDepartmentMenuOpen}
              aria-controls="department-menu"
              data-active={department ? 'true' : 'false'}
              onClick={() => setIsDepartmentMenuOpen((open) => !open)}
            >
              <span className="department-dropdown-value">{department || 'All Departments'}</span>
              <span className="department-dropdown-caret" aria-hidden="true">
                ▾
              </span>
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
                  className="department-dropdown-option font-mono"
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
                    className="department-dropdown-option font-mono"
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
        </div>

        {/* Active Filter Chips & View Mode Controls */}
        <div className="directory-filter-summary">
          <div className="directory-status">
            <p role="status" className="font-mono">
              {filtered.length} {filtered.length === 1 ? 'activity' : 'activities'} shown
            </p>
            {hasFilters && (
              <div className="active-filter-chips">
                {semester && (
                  <button
                    type="button"
                    className="active-chip font-mono"
                    onClick={() => changeFilter('semester', '')}
                    aria-label={`Remove Semester ${semester} filter`}
                  >
                    Sem {semester} <span aria-hidden="true">×</span>
                  </button>
                )}
                {department && (
                  <button
                    type="button"
                    className="active-chip font-mono"
                    onClick={() => changeFilter('department', '')}
                    aria-label={`Remove ${department} filter`}
                  >
                    {department} <span aria-hidden="true">×</span>
                  </button>
                )}
                {hardwareLens !== 'All Hardware' && (
                  <button
                    type="button"
                    className="active-chip font-mono"
                    onClick={() => changeFilter('hardware', '')}
                    aria-label={`Remove ${hardwareLens} filter`}
                  >
                    {hardwareLens} <span aria-hidden="true">×</span>
                  </button>
                )}
                {query && (
                  <button
                    type="button"
                    className="active-chip font-mono"
                    onClick={() => changeFilter('q', '')}
                    aria-label="Remove search query filter"
                  >
                    "{query}" <span aria-hidden="true">×</span>
                  </button>
                )}
                <button className="directory-clear font-mono" type="button" onClick={clearFilters}>
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* Group View Mode Selector */}
          <div className="directory-view-toggle" role="group" aria-label="Display mode">
            <span className="view-toggle-label font-mono">GROUP BY:</span>
            <button
              type="button"
              className={`view-mode-btn font-mono ${groupBy === 'semester' ? 'is-active' : ''}`}
              onClick={() => changeFilter('group', 'semester')}
              aria-pressed={groupBy === 'semester'}
            >
              Semester
            </button>
            <button
              type="button"
              className={`view-mode-btn font-mono ${groupBy === 'department' ? 'is-active' : ''}`}
              onClick={() => changeFilter('group', 'department')}
              aria-pressed={groupBy === 'department'}
            >
              Department
            </button>
            <button
              type="button"
              className={`view-mode-btn font-mono ${groupBy === 'matrix' ? 'is-active' : ''}`}
              onClick={() => changeFilter('group', 'matrix')}
              aria-pressed={groupBy === 'matrix'}
            >
              Matrix
            </button>
          </div>
        </div>
      </div>

      {/* 4. UNIFIED STICKY TELEMETRY RIBBON (BUG 2 & 3) */}
      <label className="semester-filter">
        Filter by semester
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
      <RocketAscentCurve
        selectedSemester={semester}
        onSelectSemester={(sem) => changeFilter('semester', sem)}
        visibleSemesters={semesterGroups.map((g) => g.sem)}
        groupBy={groupBy}
      />

      {/* 5. CURRICULUM MATRIX VIEW */}
      {groupBy === 'matrix' && (
        <section className="activity-matrix-section" aria-label="Curriculum Matrix View">
          <table className="curriculum-matrix-table">
            <thead>
              <tr>
                <th className="font-mono matrix-dept-th">Department</th>
                {[1, 2, 3, 4, 5].map((s) => (
                  <th key={s} className="font-mono matrix-sem-th">
                    Sem {s}
                  </th>
                ))}
                <th className="font-mono matrix-total-th">Total</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((deptName) => {
                const deptActivities = activities.filter((a) => a.department === deptName)
                return (
                  <tr key={deptName}>
                    <td className="matrix-dept-cell font-body">
                      <strong>{deptName}</strong>
                    </td>
                    {[1, 2, 3, 4, 5].map((s) => {
                      const matchesInCell = deptActivities.filter((a) => a.semester === s)
                      const isCellActive = department === deptName && semester === String(s)
                      return (
                        <td key={s} className="matrix-count-cell">
                          {matchesInCell.length > 0 ? (
                            <button
                              type="button"
                              className={`matrix-cell-btn font-mono ${isCellActive ? 'is-active' : ''}`}
                              onClick={() => {
                                const next = new URLSearchParams(window.location.search)
                                next.set('department', deptName)
                                next.set('semester', String(s))
                                next.set('group', 'semester')
                                setParameters(next, { replace: true })
                              }}
                              aria-label={`${matchesInCell.length} activities in ${deptName} Semester ${s}. Click to filter.`}
                            >
                              {matchesInCell.length}
                            </button>
                          ) : (
                            <span className="matrix-empty font-mono">—</span>
                          )}
                        </td>
                      )
                    })}
                    <td className="matrix-total-cell font-mono">{deptActivities.length}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      )}

      {/* 6. SPLIT LAYOUT PER SEMESTER (A3 Specification: Left Sticky Panel + Right Hairline Pictogram Rows) */}
      {groupBy !== 'matrix' && (
        <div className="activity-directory-groups">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <h2 className="font-display">No activities match these filters</h2>
              <p className="font-body">Try clearing search terms or selecting all departments.</p>
              <button className="outline-button font-mono" type="button" onClick={clearFilters}>
                Show all 26 activities
              </button>
            </div>
          ) : groupBy === 'semester' ? (
            // Split layout per semester
            semesterGroups.map((group) => (
              <section
                className="semester-split-section"
                key={group.id}
                id={group.id}
                aria-labelledby={`h-${group.id}`}
              >
                {/* LEFT STICKY STAGE PANEL */}
                <div className="semester-sticky-panel">
                  <span className="semester-numeral font-display">{group.numeral}</span>
                  <div className="semester-panel-meta">
                    <span className="semester-kicker font-mono">SEMESTER {group.sem}</span>
                    <h2 id={`h-${group.id}`} className="semester-panel-title font-display">
                      {group.title}
                    </h2>
                    <span className="semester-panel-count font-mono">
                      {group.count} {group.count === 1 ? 'activity' : 'activities'}
                    </span>
                  </div>

                  {/* Cumulative Progress Bar */}
                  <div
                    className="semester-cumulative-box"
                    aria-label={`Cumulative progression: ${group.cumulative} of 26 activities`}
                  >
                    <div className="cumulative-label-row font-mono">
                      <span>CUMULATIVE</span>
                      <span>{group.cumulative}</span>
                    </div>
                    <div className="cumulative-track">
                      <div className="cumulative-fill" style={{ width: `${group.percent}%` }} />
                    </div>
                  </div>

                  <p className="semester-panel-topics font-body">{group.topics}</p>
                </div>

                {/* RIGHT SPEC-SHEET ROWS LIST WITH HAIRLINE SVG PICTOGRAMS */}
                <div className="semester-rows-list">
                  {group.items.map((activity) => {
                    const faculty = parseFacultySummary(activity.faculty)
                    const hardwareTags = getHardwareBlueprintTags(activity)
                    const pictogram = getPictogramKeyForActivity(activity)

                    return (
                      <article
                        key={activity.slug}
                        className="activity-spec-row"
                        aria-labelledby={`title-${activity.slug}`}
                      >
                        {/* 120x90 Hairline SVG Pictogram Diagram Cover (NO generic repeated photos) */}
                        <div className="activity-diagram-frame">
                          <HardwarePictogram
                            name={pictogram}
                            width={120}
                            height={90}
                            strokeWidth={1.25}
                          />
                        </div>

                        {/* Activity Copy & Specs */}
                        <div className="activity-spec-copy">
                          <div className="activity-spec-dept font-mono">{activity.department}</div>
                          <h3
                            id={`title-${activity.slug}`}
                            className="activity-spec-title font-display"
                          >
                            <Link to={`/activities/${activity.slug}${suffix}`}>
                              {activity.title}
                            </Link>
                          </h3>

                          {/* Monospace Hardware Blueprint Tags */}
                          <div
                            className="activity-spec-tags"
                            aria-label="Hardware blueprint specification"
                          >
                            {hardwareTags.map((tag) => (
                              <span key={tag} className="hardware-tag-pill font-mono">
                                {tag}
                              </span>
                            ))}
                          </div>

                          {faculty.lead && (
                            <p className="activity-spec-lead font-body">Lead: {faculty.lead}</p>
                          )}
                          <p className="activity-spec-faculty font-body">
                            <span className="visually-hidden">Faculty: </span>
                            {faculty.firstTwo}
                            {faculty.extraCount > 0 && (
                              <Link
                                to="/people"
                                className="faculty-extra-chip font-mono"
                                title="View all faculty mentors"
                              >
                                +{faculty.extraCount}
                              </Link>
                            )}
                          </p>
                        </div>

                        {/* Preview button with plain + icon (A3/Bug 8) */}
                        <button
                          className="directory-row-preview font-mono"
                          type="button"
                          aria-label={`Preview ${activity.title}`}
                          onClick={(event) => openDrawer(activity, event.currentTarget)}
                        >
                          Preview <span aria-hidden="true">+</span>
                        </button>
                      </article>
                    )
                  })}
                </div>
              </section>
            ))
          ) : (
            // Grouped by Department
            departmentGroups.map((group) => (
              <section
                className="activity-department"
                key={group.id}
                id={group.id}
                aria-labelledby={`h-${group.id}`}
              >
                <div className="department-heading">
                  <h2 id={`h-${group.id}`} className="font-display">
                    {group.name}
                  </h2>
                  <span className="font-mono">
                    {group.items.length} {group.items.length === 1 ? 'activity' : 'activities'}
                  </span>
                </div>
                <div className="activity-rows-container">
                  {group.items.map((activity) => {
                    const faculty = parseFacultySummary(activity.faculty)
                    const hardwareTags = getHardwareBlueprintTags(activity)
                    const pictogram = getPictogramKeyForActivity(activity)

                    return (
                      <article
                        key={activity.slug}
                        className="activity-spec-row"
                        aria-labelledby={`title-${activity.slug}`}
                      >
                        <div className="activity-diagram-frame">
                          <HardwarePictogram
                            name={pictogram}
                            width={120}
                            height={90}
                            strokeWidth={1.25}
                          />
                        </div>

                        <div className="activity-spec-copy">
                          <span className="activity-spec-sem-tag font-mono">
                            SEM {activity.semester}
                          </span>
                          <h3
                            id={`title-${activity.slug}`}
                            className="activity-spec-title font-display"
                          >
                            <Link to={`/activities/${activity.slug}${suffix}`}>
                              {activity.title}
                            </Link>
                          </h3>

                          <div
                            className="activity-spec-tags"
                            aria-label="Hardware blueprint specification"
                          >
                            {hardwareTags.map((tag) => (
                              <span key={tag} className="hardware-tag-pill font-mono">
                                {tag}
                              </span>
                            ))}
                          </div>

                          {faculty.lead && (
                            <p className="activity-spec-lead font-body">Lead: {faculty.lead}</p>
                          )}
                          <p className="activity-spec-faculty font-body">
                            <span className="visually-hidden">Faculty: </span>
                            {faculty.firstTwo}
                            {faculty.extraCount > 0 && (
                              <Link
                                to="/people"
                                className="faculty-extra-chip font-mono"
                                title="View all faculty mentors"
                              >
                                +{faculty.extraCount}
                              </Link>
                            )}
                          </p>
                        </div>

                        <button
                          className="directory-row-preview font-mono"
                          type="button"
                          aria-label={`Preview ${activity.title}`}
                          onClick={(event) => openDrawer(activity, event.currentTarget)}
                        >
                          Preview <span aria-hidden="true">+</span>
                        </button>
                      </article>
                    )
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      <p className="activity-source font-mono">
        Activities and faculty are listed in the ELC programme brief. Diagrams illustrate underlying
        hardware domains.
      </p>

      {/* 7. SIDE DRAWER (Deep-linkable via ?view=slug, keyboard accessible, genuine photos only) */}
      {drawerActivity && (
        <ActivityDrawer
          activity={drawerActivity}
          allActivities={activities}
          suffix={suffix}
          onClose={closeDrawer}
          onNavigate={navigateDrawer}
        />
      )}
    </main>
  )
}
