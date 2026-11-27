import { useSession } from '../../../hooks/useSession'
import { PortalShell, Tabs, useTab } from '../components/PortalShell'
import AttendanceTab from './AttendanceTab'
import CohortTab from './CohortTab'
import PipelineTab from './PipelineTab'
import ScheduleTab from './ScheduleTab'
import './dashboard.css'

const TABS = [
  { id: 'pipeline', label: 'Pipeline', view: PipelineTab },
  { id: 'attendance', label: 'Attendance', view: AttendanceTab },
  { id: 'schedule', label: 'Schedule', view: ScheduleTab },
  { id: 'cohort', label: 'Cohort', view: CohortTab, staffOnly: true },
] as const

/** The landing page for every role. Each view shows the signed-in person's slice of the data. */
export default function DashboardPage() {
  const { user } = useSession()
  // The cohort registry is staff data; students are not offered the view.
  const tabs = TABS.filter((tab) => !('staffOnly' in tab) || user?.role !== 'student')
  const active = useTab(tabs.map((tab) => tab.id))
  const View = tabs.find((tab) => tab.id === active)?.view ?? PipelineTab
  return (
    <PortalShell title="Dashboard">
      <Tabs label="Dashboard views" tabs={tabs} active={active} />
      <div className="dashboard-view" data-view={active}>
        <View />
      </div>
    </PortalShell>
  )
}
