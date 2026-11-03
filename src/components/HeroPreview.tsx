import { Link } from 'react-router-dom'
import { gallery, projects } from '../content'

const previews = [
  { label: 'Learning together', photo: gallery[0], to: '/activities' },
  { label: 'Robotics in practice', photo: gallery[4], to: '/activities/robotic-arm-arduino' },
  { label: 'Student projects', photo: projects[0].photo, to: '/#project-thar-ev' },
]

export default function HeroPreview() {
  return (
    <div className="hero-preview" role="group" aria-label="A glimpse inside ELC">
      <p className="hero-preview-label">Inside ELC</p>
      <div className="hero-preview-track">
        {previews.map(({ label, photo, to }) => (
          <Link className="hero-preview-card" to={to} key={label}>
            <span className="hero-preview-image">
              <img
                src={photo.preview ?? photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                decoding="async"
              />
            </span>
            <span>{label}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
