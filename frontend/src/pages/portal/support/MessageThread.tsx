import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { api, type UserRole } from '../../../utils/api'
import { ActionMessage, formatDateTime, useAction } from '../components/PortalShell'
import './support.css'

export interface Message {
  id: string
  body: string
  createdAt: string
  userId: string
  userName: string
  userRole: UserRole
  mine: boolean
}

export const MESSAGE_MAX = 500

/** `null` is the general channel; an id is that opening's thread. */
export const threadPath = (projectId: string | null) =>
  projectId ? `/api/messages?projectId=${encodeURIComponent(projectId)}` : '/api/messages'

const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Admin',
  faculty: 'Faculty',
  student: 'Student',
}

/** The loaded messages, newest last, and the form that posts to the same thread. */
export default function MessageThread({
  label,
  projectId,
  messages,
  reload,
}: {
  label: string
  projectId: string | null
  messages: Message[]
  reload: () => void
}) {
  const [draft, setDraft] = useState('')
  const action = useAction(reload)
  const list = useRef<HTMLOListElement>(null)
  const fieldId = useId()
  const newest = messages[messages.length - 1]?.id

  // Keep the newest message in view when the thread loads or grows.
  useEffect(() => {
    const element = list.current
    if (element) element.scrollTop = element.scrollHeight
  }, [newest])

  const send = async (event: FormEvent) => {
    event.preventDefault()
    const body = draft.trim()
    if (!body) return
    const sent = await action.run(() =>
      api('/api/messages', { method: 'POST', body: projectId ? { body, projectId } : { body } }),
    )
    if (sent) setDraft('')
  }

  return (
    <>
      {messages.length ? (
        <ol className="support-thread" ref={list} tabIndex={0} aria-label={label}>
          {messages.map((message) => (
            <li key={message.id} data-mine={message.mine}>
              <p className="support-thread-head">
                <strong>{message.userName}</strong>
                <span>{ROLE_LABEL[message.userRole]}</span>
                <time dateTime={message.createdAt}>{formatDateTime(message.createdAt)}</time>
              </p>
              <p className="support-thread-body">{message.body}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="portal-empty">No messages.</p>
      )}
      <ActionMessage message={action.message} />
      <form className="portal-form support-compose" onSubmit={send}>
        <div className="field">
          <label htmlFor={fieldId}>Message</label>
          <textarea
            id={fieldId}
            rows={2}
            maxLength={MESSAGE_MAX}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </div>
        <div className="support-compose-bar">
          <span>
            {draft.length} / {MESSAGE_MAX}
          </span>
          <button
            type="submit"
            className="portal-button is-primary"
            disabled={action.busy || !draft.trim()}
          >
            {action.busy ? 'Sending…' : 'Send'}
          </button>
        </div>
      </form>
    </>
  )
}
