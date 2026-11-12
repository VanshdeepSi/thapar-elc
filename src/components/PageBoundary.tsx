import { Component, type ReactNode } from 'react'

export default class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed)
      return (
        <main id="page-content" className="page-recovery inner-page" tabIndex={-1}>
          <p className="centre-kicker">Connection interrupted</p>
          <h1>Let’s get you back on track.</h1>
          <p>This page couldn’t load. Check your connection and try again.</p>
          <button className="folio-button" onClick={() => window.location.reload()}>
            Reload this page
          </button>
          <a href="/" className="centre-text-link">
            Return to ELC home ↗
          </a>
        </main>
      )
    return this.props.children
  }
}
export function PageLoading() {
  return (
    <main className="page-recovery page-loading" data-loading="true" aria-busy="true">
      <p role="status">Loading ELC…</p>
      <span className="loading-rule" aria-hidden="true" />
    </main>
  )
}
