import { Link } from 'react-router-dom'
export default function NotFoundPage() {
  return (
    <main id="page-content" className="not-found inner-page" tabIndex={-1}>
      <p className="eyebrow">Page not found</p>
      <h1>This page isn’t available</h1>
      <p>Explore the ELC homepage or browse the learning activities.</p>
      <div className="portal-actions">
        <Link className="button-link" to="/">
          ELC home
        </Link>
        <Link to="/activities">Browse activities</Link>
      </div>
    </main>
  )
}
