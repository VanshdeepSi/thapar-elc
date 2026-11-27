import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  PortalShell,
  Section,
  StatusBadge,
  TableWrap,
  Tabs,
  formatDate,
  formatDateTime,
  useAction,
  useTab,
  useToast,
} from '../components/PortalShell'
import './support.css'
import useFormValidation from './useFormValidation'

type Category = 'hardware' | 'software' | 'process' | 'other'

interface Doubt {
  id: string
  category: Category
  title: string
  body: string
  status: 'open' | 'resolved'
  resolution: string | null
  resolvedAt: string | null
  resolvedByName: string | null
  createdAt: string
  /** Hidden (null) when a student reads another student's resolved doubt. */
  studentId: string | null
  studentName: string | null
  projectId: string | null
  projectTitle: string | null
  mine: boolean
}

const CATEGORY_LABEL: Record<Category, string> = {
  hardware: 'Hardware',
  software: 'Software',
  process: 'Process',
  other: 'Other',
}
const CATEGORIES: Category[] = ['hardware', 'software', 'process', 'other']
const FILTERS = ['all', 'open', 'resolved'] as const

export default function DoubtsPage() {
  const { user } = useSession()
  const { data, error, loading, reload } = useApi<Doubt[]>('/api/doubts')
  const filter = useTab(FILTERS, 'status')
  const [filing, setFiling] = useState(false)
  const [viewing, setViewing] = useState<string | null>(null)
  const [resolving, setResolving] = useState<string | null>(null)

  const doubts = data ?? []
  const count = (status: Doubt['status']) => doubts.filter((item) => item.status === status).length
  const shown = filter === 'all' ? doubts : doubts.filter((item) => item.status === filter)
  const find = (id: string | null) => doubts.find((item) => item.id === id) ?? null
  const viewed = find(viewing)
  const toResolve = find(resolving)
  const isStudent = user?.role === 'student'

  return (
    <PortalShell
      title="Doubt desk"
      meta={data ? `${doubts.length} ${doubts.length === 1 ? 'doubt' : 'doubts'}` : undefined}
      actions={
        isStudent && (
          <button
            type="button"
            className="portal-button is-primary"
            onClick={() => setFiling(true)}
          >
            New doubt
          </button>
        )
      }
    >
      <Section title="Questions" meta={data ? `${shown.length} / ${doubts.length}` : undefined}>
        <Tabs
          label="Doubt status"
          parameter="status"
          active={filter}
          tabs={[
            { id: 'all', label: 'All', count: data ? doubts.length : undefined },
            { id: 'open', label: 'Open', count: data ? count('open') : undefined, tone: 'wait' },
            {
              id: 'resolved',
              label: 'Resolved',
              count: data ? count('resolved') : undefined,
              tone: 'ok',
            },
          ]}
        />
        <Loadable loading={loading} error={error} onRetry={reload}>
          {shown.length ? (
            <TableWrap label="Doubts">
              <table className="portal-table support-doubts-ledger">
                <thead>
                  <tr>
                    <th scope="col">Title</th>
                    <th scope="col">Category</th>
                    <th scope="col">Opening</th>
                    <th scope="col">Filed by</th>
                    <th scope="col">Filed</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((doubt) => (
                    <tr key={doubt.id}>
                      <th scope="row">
                        <span className="support-clip">{doubt.title}</span>
                      </th>
                      <td>{CATEGORY_LABEL[doubt.category]}</td>
                      <td>{doubt.projectTitle ?? '—'}</td>
                      <td>
                        {doubt.studentName ?? 'A student'}
                        {doubt.mine && <small>You</small>}
                      </td>
                      <td>{formatDate(doubt.createdAt)}</td>
                      <td>
                        <StatusBadge status={doubt.status} />
                      </td>
                      <td className="is-actions">
                        <button
                          type="button"
                          className="portal-button is-small"
                          aria-label={`View ${doubt.title}`}
                          onClick={() => setViewing(doubt.id)}
                        >
                          View
                        </button>
                        {!isStudent && doubt.status === 'open' && (
                          <button
                            type="button"
                            className="portal-button is-small is-primary"
                            aria-label={`Resolve ${doubt.title}`}
                            onClick={() => setResolving(doubt.id)}
                          >
                            Resolve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          ) : (
            <p className="portal-empty">No doubts.</p>
          )}
        </Loadable>
      </Section>

      <Dialog title="New doubt" open={filing} onClose={() => setFiling(false)}>
        <DoubtForm onDone={reload} onClose={() => setFiling(false)} />
      </Dialog>
      <Dialog
        title={viewed?.title ?? 'Doubt'}
        open={Boolean(viewed)}
        onClose={() => setViewing(null)}
        variant={isStudent ? 'dialog' : 'sheet'}
      >
        {viewed && <DoubtFacts doubt={viewed} />}
        {!isStudent && viewed?.status === 'open' && (
          <button
            type="button"
            className="portal-button is-primary"
            onClick={() => setResolving(viewed.id)}
          >
            Resolve
          </button>
        )}
      </Dialog>
      <Dialog
        title={toResolve ? `Resolve: ${toResolve.title}` : 'Resolve'}
        open={Boolean(toResolve)}
        onClose={() => setResolving(null)}
      >
        {toResolve && (
          <ResolveForm doubt={toResolve} onDone={reload} onClose={() => setResolving(null)} />
        )}
      </Dialog>
    </PortalShell>
  )
}

function DoubtFacts({ doubt }: { doubt: Doubt }) {
  return (
    <div className="support-doubt-record">
      <dl className="portal-facts">
        <div>
          <dt>Status</dt>
          <dd>
            <StatusBadge status={doubt.status} />
          </dd>
        </div>
        <div>
          <dt>Category</dt>
          <dd>{CATEGORY_LABEL[doubt.category]}</dd>
        </div>
        <div>
          <dt>Opening</dt>
          <dd>{doubt.projectTitle ?? '—'}</dd>
        </div>
      </dl>
      <ol className="support-doubt-thread" aria-label="Question and answer">
        <li>
          <div className="support-doubt-thread-head">
            <h3>Question</h3>
            <span>{doubt.studentName ?? 'A student'}</span>
            <time dateTime={doubt.createdAt}>{formatDateTime(doubt.createdAt)}</time>
          </div>
          <p className="support-text">{doubt.body}</p>
        </li>
        {doubt.resolution && (
          <li data-answer="true">
            <div className="support-doubt-thread-head">
              <h3>Answer</h3>
              <span>{doubt.resolvedByName}</span>
              {doubt.resolvedAt && (
                <time dateTime={doubt.resolvedAt}>{formatDateTime(doubt.resolvedAt)}</time>
              )}
            </div>
            <p className="support-text">{doubt.resolution}</p>
          </li>
        )}
      </ol>
    </div>
  )
}

interface OpeningOption {
  id: string
  title: string
  projectNumber: string | null
}

function DoubtForm({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const id = useId()
  const openings = useApi<{ projects: OpeningOption[] }>('/api/projects')
  const action = useAction(onDone)
  const { toast } = useToast()
  const [category, setCategory] = useState<Category>('hardware')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [projectId, setProjectId] = useState('')
  const validation = useFormValidation()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validation.validate(event.currentTarget)) return
    const filed = await action.run(() =>
      api('/api/doubts', {
        method: 'POST',
        body: { category, title, body, projectId: projectId || null },
      }),
    )
    if (filed) {
      toast('Doubt filed.', { tone: 'success' })
      onClose()
    }
  }

  return (
    <form className="portal-form" onSubmit={submit} noValidate onChange={validation.clear}>
      {validation.message || <ActionMessage message={action.message} />}
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-category`}>Category</label>
          <select
            id={`${id}-category`}
            value={category}
            onChange={(event) => {
              const next = CATEGORIES.find((item) => item === event.target.value)
              if (next) setCategory(next)
            }}
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {CATEGORY_LABEL[item]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-opening`}>Opening</label>
          <select
            id={`${id}-opening`}
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">None</option>
            {(openings.data?.projects ?? []).map((opening) => (
              <option key={opening.id} value={opening.id}>
                {opening.projectNumber ? `${opening.projectNumber} ` : ''}
                {opening.title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-title`}>Title</label>
        <input
          id={`${id}-title`}
          {...validation.field(`${id}-title`)}
          type="text"
          required
          minLength={5}
          maxLength={160}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor={`${id}-body`}>Question</label>
        <textarea
          id={`${id}-body`}
          {...validation.field(`${id}-body`)}
          rows={5}
          required
          minLength={10}
          maxLength={2000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </div>
      <div className="portal-actions">
        <button type="submit" className="portal-button is-primary" disabled={action.busy}>
          {action.busy ? 'Filing…' : 'File doubt'}
        </button>
        <button type="button" className="portal-button is-quiet" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function ResolveForm({
  doubt,
  onDone,
  onClose,
}: {
  doubt: Doubt
  onDone: () => void
  onClose: () => void
}) {
  const id = useId()
  const action = useAction(onDone)
  const { toast } = useToast()
  const [resolution, setResolution] = useState('')
  const validation = useFormValidation()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validation.validate(event.currentTarget)) return
    const resolved = await action.run(() =>
      api(`/api/doubts/${doubt.id}/resolve`, { method: 'POST', body: { resolution } }),
    )
    if (resolved) {
      toast('Doubt resolved.', { tone: 'success' })
      onClose()
    }
  }

  return (
    <form
      className="portal-form support-resolve-form"
      onSubmit={submit}
      noValidate
      onChange={validation.clear}
    >
      {validation.message || <ActionMessage message={action.message} />}
      <dl className="portal-facts">
        <div>
          <dt>Filed by</dt>
          <dd>{doubt.studentName ?? 'A student'}</dd>
        </div>
        <div>
          <dt>Category</dt>
          <dd>{CATEGORY_LABEL[doubt.category]}</dd>
        </div>
        <div className="is-wide">
          <dt>Question</dt>
          <dd className="support-text">{doubt.body}</dd>
        </div>
      </dl>
      <div className="field">
        <label htmlFor={`${id}-answer`}>Answer</label>
        <textarea
          id={`${id}-answer`}
          {...validation.field(`${id}-answer`)}
          rows={5}
          required
          minLength={5}
          maxLength={2000}
          value={resolution}
          onChange={(event) => setResolution(event.target.value)}
        />
      </div>
      <div className="portal-actions">
        <button type="submit" className="portal-button is-primary" disabled={action.busy}>
          {action.busy ? 'Saving…' : 'Resolve'}
        </button>
        <button type="button" className="portal-button is-quiet" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  )
}
