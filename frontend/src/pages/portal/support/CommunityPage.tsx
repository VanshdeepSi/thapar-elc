import useApi from '../../../hooks/useApi'
import { Loadable, PortalShell, Section } from '../components/PortalShell'
import MessageThread, { threadPath, type Message } from './MessageThread'

/** The general channel: every signed-in person reads and posts here. */
export default function CommunityPage() {
  const { data, error, loading, reload } = useApi<Message[]>(threadPath(null))
  return (
    <PortalShell
      title="Community"
      meta={data ? `${data.length} ${data.length === 1 ? 'message' : 'messages'}` : undefined}
    >
      <div className="support-community">
        <Section title="General channel">
          <Loadable loading={loading} error={error} onRetry={reload}>
            {data && (
              <MessageThread
                label="General channel"
                projectId={null}
                messages={data}
                reload={reload}
              />
            )}
          </Loadable>
        </Section>
      </div>
    </PortalShell>
  )
}
