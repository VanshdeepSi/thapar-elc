import type { Cycle } from '../../../utils/api'

/** Calendar dates arrive as `YYYY-MM-DD`; read them as local midnight, not UTC. */
export function calendarDate(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

const DAY = 86_400_000

/** Whole days from today to a calendar date; negative once it has passed. */
export function daysUntil(value: string, today = new Date()): number {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((calendarDate(value).getTime() - start.getTime()) / DAY)
}

export function inDays(days: number): string {
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days === -1) return 'yesterday'
  return days > 0 ? `in ${days} days` : `${-days} days ago`
}

export interface CyclePhase {
  label: string
  /** Start date, when the cycle records one. Proposals have no recorded opening date. */
  from: string | null
  to: string
  state: 'past' | 'now' | 'next'
  /** Share of the phase already elapsed, 0–1; only known when both ends are recorded. */
  progress: number | null
}

/**
 * The cycle as consecutive phases built only from recorded dates. A phase whose closing date
 * is missing is left out rather than estimated.
 */
export function cyclePhases(cycle: Cycle, today = new Date()): CyclePhase[] {
  const raw: { label: string; from: string | null; to: string | null }[] = [
    { label: 'Proposals', from: null, to: cycle.facultyProposalsDeadline },
    {
      label: 'Enrolment',
      from: cycle.facultyProposalsDeadline,
      to: cycle.studentEnrolmentDeadline,
    },
    {
      label: 'Preparation',
      from: cycle.studentEnrolmentDeadline ?? cycle.facultyProposalsDeadline,
      to: cycle.startDate,
    },
    { label: 'Programme', from: cycle.startDate, to: cycle.endDate },
  ]
  const now = today.getTime()
  return raw
    .filter((phase): phase is { label: string; from: string | null; to: string } =>
      Boolean(phase.to),
    )
    .filter((phase) => !phase.from || calendarDate(phase.from) < calendarDate(phase.to))
    .map((phase) => {
      const end = calendarDate(phase.to).getTime()
      const start = phase.from ? calendarDate(phase.from).getTime() : null
      const state: CyclePhase['state'] =
        now >= end ? 'past' : start === null || now >= start ? 'now' : 'next'
      const progress =
        state === 'now' && start !== null ? Math.min(1, (now - start) / (end - start)) : null
      return { ...phase, state, progress }
    })
    .map((phase, index, phases): CyclePhase => ({
      ...phase,
      // Only the earliest unfinished phase is current.
      state:
        phase.state === 'now' && phases.slice(0, index).some((item) => item.state === 'now')
          ? 'next'
          : phase.state,
    }))
}

/** The next recorded deadline still ahead, for a single countdown line. */
export function nextDeadline(
  cycle: Cycle,
  today = new Date(),
): { label: string; date: string; days: number } | null {
  const candidates = [
    { label: 'Proposals close', date: cycle.facultyProposalsDeadline },
    { label: 'Enrolment closes', date: cycle.studentEnrolmentDeadline },
    { label: 'Programme starts', date: cycle.startDate },
    { label: 'Programme ends', date: cycle.endDate },
  ]
  for (const candidate of candidates) {
    if (!candidate.date) continue
    const days = daysUntil(candidate.date, today)
    if (days >= 0) return { label: candidate.label, date: candidate.date, days }
  }
  return null
}
