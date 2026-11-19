import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api, type UserRole } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  PortalShell,
  RequireRole,
  Section,
  Stats,
  TableWrap,
  ackFlash,
  formatDateTime,
  useAction,
} from '../components/PortalShell'
import { SearchField, SelectFilter, countLabel, directoryQuery, useFilters } from './shared'

interface Account {
  id: string
  email: string
  name: string
  role: UserRole
  department: string | null
  lastLoginAt: string | null
}

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'faculty', label: 'Faculty' },
  { value: 'admin', label: 'Admin' },
  { value: 'student', label: 'Student' },
]

const roleLabel = (role: UserRole) => ROLES.find((item) => item.value === role)?.label ?? role

function AccountForm({ onSaved }: { onSaved: (text: string) => void }) {
  const id = useId()
  const [form, setForm] = useState<{
    name: string
    email: string
    role: UserRole
    department: string
  }>({ name: '', email: '', role: 'faculty', department: '' })
  const [error, setError] = useState('')
  const [errorField, setErrorField] = useState<'name' | 'email' | null>(null)
  const action = useAction()

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    action.clear()
    const email = form.email.trim().toLowerCase()
    if (form.name.trim().length < 2) {
      setErrorField('name')
      return setError('Name is required.')
    }
    if (!/^[^\s@]+@thapar\.edu$/.test(email)) {
      setErrorField('email')
      return setError('Email must be an @thapar.edu address.')
    }
    setErrorField(null)
    setError('')
    const saved = await action.run(() =>
      api('/api/admin/users', { method: 'POST', body: { ...form, email } }),
    )
    if (saved) onSaved(`${form.name.trim()} added as ${roleLabel(form.role)}.`)
  }

  return (
    <form className="portal-form" onSubmit={add} noValidate>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-name`}>Name</label>
          <input
            id={`${id}-name`}
            value={form.name}
            maxLength={120}
            autoComplete="off"
            aria-invalid={errorField === 'name'}
            aria-describedby={errorField === 'name' ? `${id}-error` : undefined}
            onChange={(event) => {
              setForm({ ...form, name: event.target.value })
              setErrorField(null)
              setError('')
            }}
          />
          {errorField === 'name' && (
            <p className="field-error" id={`${id}-error`}>
              {error}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor={`${id}-email`}>Email</label>
          <input
            id={`${id}-email`}
            type="email"
            value={form.email}
            maxLength={254}
            autoComplete="off"
            aria-invalid={errorField === 'email'}
            aria-describedby={errorField === 'email' ? `${id}-error` : undefined}
            onChange={(event) => {
              setForm({ ...form, email: event.target.value })
              setErrorField(null)
              setError('')
            }}
          />
          {errorField === 'email' && (
            <p className="field-error" id={`${id}-error`}>
              {error}
            </p>
          )}
        </div>
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-department`}>Department</label>
          <input
            id={`${id}-department`}
            value={form.department}
            maxLength={120}
            onChange={(event) => setForm({ ...form, department: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-role`}>Role</label>
          <select
            id={`${id}-role`}
            value={form.role}
            onChange={(event) => {
              const role = ROLES.find((item) => item.value === event.target.value)
              if (role) setForm({ ...form, role: role.value })
            }}
          >
            {ROLES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <ActionMessage message={error ? { tone: 'error', text: error } : action.message} />
      <button className="portal-button is-primary" type="submit" disabled={action.busy}>
        Add account
      </button>
    </form>
  )
}

function Accounts() {
  const { user } = useSession()
  const { parameters } = useFilters()
  const people = useApi<{ users: Account[]; configuredAdmins: string[] }>(
    `/api/admin/users${directoryQuery(parameters, ['q', 'role'])}`,
  )
  const action = useAction(people.reload)
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState<{ tone: 'success'; text: string } | null>(null)
  const [pendingRole, setPendingRole] = useState<{ id: string; role: UserRole } | null>(null)
  const rowElements = useRef(new Map<string, HTMLTableRowElement>())
  const accounts = people.data?.users ?? []
  const locked = people.data?.configuredAdmins ?? []

  useEffect(() => {
    if (
      pendingRole &&
      accounts.some((item) => item.id === pendingRole.id && item.role === pendingRole.role)
    )
      setPendingRole(null)
  }, [accounts, pendingRole])

  async function changeRole(account: Account, value: string) {
    const next = ROLES.find((item) => item.value === value)
    if (!next) return
    setAdded(null)
    setPendingRole({ id: account.id, role: next.value })
    const saved = await action.run(
      () => api(`/api/admin/users/${account.id}`, { method: 'PUT', body: { role: next.value } }),
      `${account.name}: ${next.label}.`,
    )
    if (saved) ackFlash(rowElements.current.get(account.id) ?? null)
    else setPendingRole(null)
  }

  return (
    <PortalShell
      title="Roles"
      meta={people.data && countLabel(accounts.length, 'account', 'accounts')}
      actions={
        <button type="button" className="portal-button is-primary" onClick={() => setAdding(true)}>
          Add account
        </button>
      }
    >
      <div className="portal-toolbar">
        <SearchField label="Search" />
        <SelectFilter label="Role" parameter="role" all="All roles" options={ROLES} />
      </div>
      <ActionMessage message={action.message ?? added} />
      <Loadable loading={people.loading} error={people.error} onRetry={people.reload}>
        {accounts.length === 0 ? (
          <p className="portal-empty">No accounts.</p>
        ) : (
          <>
            <Stats
              items={[
                { label: 'Accounts in view', value: accounts.length, tally: true },
                {
                  label: 'Faculty',
                  value: accounts.filter((account) => account.role === 'faculty').length,
                  tally: true,
                },
                {
                  label: 'Admins',
                  value: accounts.filter((account) => account.role === 'admin').length,
                  tally: true,
                },
              ]}
            />
            <Section title="Account ledger">
              <div className="people-ledger people-role-ledger">
                <TableWrap label="Accounts">
                  <table className="portal-table">
                    <thead>
                      <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Email</th>
                        <th scope="col">Last sign-in</th>
                        <th scope="col">Role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accounts.map((account) => {
                        const own = account.id === user?.id
                        const fixed = own || locked.includes(account.email)
                        return (
                          <tr
                            key={account.id}
                            ref={(element) => {
                              if (element) rowElements.current.set(account.id, element)
                              else rowElements.current.delete(account.id)
                            }}
                          >
                            <th scope="row">
                              {account.name}
                              {account.department && <small>{account.department}</small>}
                            </th>
                            <td>{account.email}</td>
                            <td>
                              {account.lastLoginAt ? formatDateTime(account.lastLoginAt) : 'Never'}
                            </td>
                            <td>
                              <select
                                className="people-role-select"
                                aria-label={`Role of ${account.name}`}
                                value={
                                  pendingRole?.id === account.id ? pendingRole.role : account.role
                                }
                                disabled={action.busy || fixed}
                                title={
                                  own ? 'Own account' : fixed ? 'Set in ADMIN_EMAILS' : undefined
                                }
                                onChange={(event) => changeRole(account, event.target.value)}
                              >
                                {ROLES.map((item) => (
                                  <option key={item.value} value={item.value}>
                                    {item.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </TableWrap>
              </div>
            </Section>
          </>
        )}
      </Loadable>
      <Dialog title="Add account" open={adding} onClose={() => setAdding(false)}>
        <AccountForm
          onSaved={(text) => {
            setAdding(false)
            action.clear()
            setAdded({ tone: 'success', text })
            people.reload()
          }}
        />
      </Dialog>
    </PortalShell>
  )
}

export default function RolesPage() {
  return (
    <RequireRole roles={['admin']}>
      <Accounts />
    </RequireRole>
  )
}
