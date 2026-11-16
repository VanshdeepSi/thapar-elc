import useApi from '../../../hooks/useApi'
import { Loadable, Section } from '../components/PortalShell'
import MessageThread, { threadPath, type Message } from './MessageThread'

/**
 * The message thread for one opening. The API limits it to the opening's mentors, enrolled
 * students and admins; for anyone else it answers 404 and this renders nothing.
 */
export default function ProjectMessages({ projectId }: { projectId: string }) {
  const { data, error, loading, reload } = useApi<Message[]>(threadPath(projectId))
  if (error && (error.status === 403 || error.status === 404)) return null
  return (
    <Section
      title="Messages"
      meta={data ? `${data.length} ${data.length === 1 ? 'message' : 'messages'}` : undefined}
    >
      <Loadable loading={loading} error={error} onRetry={reload}>
        {data && (
          <MessageThread
            label="Opening messages"
            projectId={projectId}
            messages={data}
            reload={reload}
          />
        )}
      </Loadable>
    </Section>
  )
}
