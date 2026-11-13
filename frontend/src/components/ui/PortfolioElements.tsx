import { Link } from 'react-router-dom'

export function Source({ children }: { children: string }) {
  return <p className="folio-source">{children}</p>
}
export function EndLink({ to, label, title }: { to: string; label: string; title: string }) {
  return (
    <Link className="folio-next" to={to}>
      <span>
        <span className="folio-label">{label}</span>
        <strong>{title}</strong>
      </span>
      <span className="folio-next-arrow" aria-hidden="true">
        ↗
      </span>
    </Link>
  )
}
