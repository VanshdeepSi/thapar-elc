import type { CSSProperties } from 'react'
import { WEEKDAYS, type TimetableBlock } from './ScheduleTypes'

const minutes = (time: string) => {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}
const HALF_HOUR_HEIGHT = 64
const clock = (value: number) =>
  `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`

/** Shared time rows keep real weekly blocks aligned; overlapping blocks get separate lanes. */
export default function WeekGrid({ blocks }: { blocks: TimetableBlock[] }) {
  const first = Math.floor(Math.min(...blocks.map((block) => minutes(block.startTime))) / 60) * 60
  const last = Math.ceil(Math.max(...blocks.map((block) => minutes(block.endTime))) / 60) * 60
  const marks = Array.from({ length: (last - first) / 30 + 1 }, (_, index) => first + index * 30)
  const days = WEEKDAYS.map((name, index) => {
    const ends: number[] = []
    const entries = blocks
      .filter((block) => block.weekday === index + 1)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((block) => {
        let lane = ends.findIndex((end) => end <= minutes(block.startTime))
        if (lane === -1) lane = ends.length
        ends[lane] = minutes(block.endTime)
        return { block, lane }
      })
    return { name, entries, lanes: Math.max(ends.length, 1) }
  })
  const style: CSSProperties = {
    gridTemplateColumns: `72px ${days.map((day) => `minmax(${day.lanes * 158}px, ${day.lanes}fr)`).join(' ')}`,
    gridTemplateRows: `44px repeat(${marks.length - 1}, ${HALF_HOUR_HEIGHT}px) 28px`,
  }
  return (
    <div className="dashboard-week-wrap" role="region" aria-label="Weekly timeline" tabIndex={0}>
      <div className="dashboard-week" style={style}>
        <span className="dashboard-week-corner">Time</span>
        {marks.map((mark, index) => (
          <span className="dashboard-week-time" key={mark} style={{ gridRow: index + 2 }}>
            {clock(mark)}
          </span>
        ))}
        {days.map((day, index) => (
          <div
            className="dashboard-week-day"
            key={day.name}
            style={{
              gridColumn: index + 2,
              gridRow: `1 / ${marks.length + 2}`,
              gridTemplateColumns: `repeat(${day.lanes}, minmax(0, 1fr))`,
            }}
          >
            <h3 style={{ gridColumn: `1 / ${day.lanes + 1}` }}>{day.name}</h3>
            {marks.slice(0, -1).map((mark, row) => (
              <i
                className="dashboard-week-rule"
                key={mark}
                aria-hidden="true"
                style={{ gridRow: row + 2, gridColumn: `1 / ${day.lanes + 1}` }}
              />
            ))}
            {!day.entries.length && (
              <span className="dashboard-week-empty" aria-label="No blocks">
                —
              </span>
            )}
            {day.entries.map(({ block, lane }) => (
              <article
                key={block.id}
                className="dashboard-week-block"
                aria-label={block.title}
                tabIndex={0}
                style={{
                  gridRow: Math.floor((minutes(block.startTime) - first) / 30) + 2,
                  marginTop: (((minutes(block.startTime) - first) % 30) / 30) * HALF_HOUR_HEIGHT,
                  height:
                    ((minutes(block.endTime) - minutes(block.startTime)) / 30) * HALF_HOUR_HEIGHT -
                    4,
                  gridColumn: lane + 1,
                }}
              >
                <span className="dashboard-week-range">
                  {clock(minutes(block.startTime)).replace(/^0/, '')}–
                  {clock(minutes(block.endTime)).replace(/^0/, '')}
                </span>
                <h4>{block.title}</h4>
                {block.location && <span>{block.location}</span>}
              </article>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
