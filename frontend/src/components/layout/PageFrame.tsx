import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import SectionMasthead from './SectionMasthead'

export default function PageFrame({
  name,
  title,
  intro,
  children,
}: {
  name: string
  title: string
  intro: string
  children: ReactNode
}) {
  return (
    <main
      id="page-content"
      className={`centre-page inner-page editorial-page ${name.toLowerCase()}-editorial`}
      tabIndex={-1}
    >
      <SectionMasthead name={name} title={title} intro={intro} />
      {children}
      {name !== 'Our Team' && (
        <div className="centre-page-end">
          <span>Learn by making.</span>
          <Link to="/activities">
            Explore the activities <span aria-hidden="true">↗</span>
          </Link>
        </div>
      )}
    </main>
  )
}
