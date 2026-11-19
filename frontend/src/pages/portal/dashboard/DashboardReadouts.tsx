import type { ComponentProps } from 'react'
import { useSession } from '../../../hooks/useSession'
import { Stats } from '../components/PortalShell'

/** Reserves the readout strip while data arrives, without presenting placeholder numbers. */
export default function DashboardReadouts({
  loading,
  items,
}: ComponentProps<typeof Stats> & { loading: boolean }) {
  const { user } = useSession()
  if (!loading) return <Stats items={items} />
  if (user?.role === 'student')
    return (
      <div className="portal-loading" role="status">
        <span className="portal-sr">Loading…</span>
        {[0, 1, 2, 3].map((row) => (
          <i key={row} aria-hidden="true" />
        ))}
      </div>
    )
  return (
    <div role="status">
      <span className="portal-sr">Loading…</span>
      <dl
        className="portal-stats dashboard-readouts-loading"
        data-count={items.length}
        aria-hidden="true"
      >
        {items.map((item) => (
          <div key={item.label}>
            <dt>
              <i />
            </dt>
            <dd>
              <i />
              {item.note !== undefined && (
                <small>
                  <i />
                </small>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
