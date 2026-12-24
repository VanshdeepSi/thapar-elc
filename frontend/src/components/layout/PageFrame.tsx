import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import SectionMasthead, { type MastheadHeroImage } from './SectionMasthead'

export default function PageFrame({
  name,
  title,
  intro,
  heroImage,
  children,
}: {
  name: string
  title: string
  intro: string
  heroImage?: MastheadHeroImage
  children: ReactNode
}) {
  return (
    <main
      id="page-content"
      className={`centre-page inner-page editorial-page ${name.toLowerCase()}-editorial ${heroImage ? 'has-photo-masthead' : ''}`}
      tabIndex={-1}
    >
      <SectionMasthead name={name} title={title} intro={intro} heroImage={heroImage} />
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
