import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gallery } from '../../../data/content'
import PhotoViewer from '../../../components/media/PhotoViewer'

export interface StudioInfo {
  id: string
  name: string
  shortLabel: string
  summary: string
  equipment: string[]
  hours: string
  image: string
  imageAlt: string
  link: string
}

export const STUDIOS: StudioInfo[] = [
  {
    id: 'mechanical',
    name: 'Mechanical makerspace',
    shortLabel: 'Mechanical Makerspace',
    summary:
      'Fabrication, machining, and materials testing where CAD assemblies become working vehicle chassis and load rigs.',
    equipment: [
      'Multi-axis CNC laser cutting',
      'FDM 3D printing farm',
      'Benchtop lathes & milling rigs',
      'Tensile & compression testers',
    ],
    hours: 'Mon–Sat · 09:00–18:00 IST',
    image: '/images/studio-mechanical-wide.jpg',
    imageAlt: 'Pneumatic gantry fabrication rig inside the Mechanical makerspace',
    link: '/infrastructure',
  },
  {
    id: 'electrical',
    name: 'Electrical & electronics makerspace',
    shortLabel: 'Electrical & Electronics',
    summary:
      'Circuit prototyping, PCB etching, and power validation for embedded boards, sensor nodes, and motor drives.',
    equipment: [
      '4-channel digital oscilloscopes',
      'Soldering & rework stations',
      'Dual-channel DC power supplies',
      'Chemical PCB etching bay',
    ],
    hours: 'Mon–Sat · 09:00–18:00 IST',
    image: '/images/studio-electronics-bench.jpg',
    imageAlt: 'Dark-blue PCB prototype, jumper wires, and oscilloscope on an ESD electronics bench',
    link: '/infrastructure',
  },
  {
    id: 'robotics',
    name: 'Robotics makerspace',
    shortLabel: 'Robotics Makerspace',
    summary:
      'Integration studio combining actuators, edge vision, and control software for arms, autonomous rovers, and drones.',
    equipment: [
      '6-DOF robotic arms & servos',
      'NVIDIA Jetson edge AI kits',
      'Stereo depth vision rigs',
      'Drive-by-wire & drone test area',
    ],
    hours: 'Mon–Sat · 09:00–18:00 IST',
    image: '/images/studio-robotics-wide.jpg',
    imageAlt: 'Robo Sahayak autonomous delivery robot built in the Robotics makerspace',
    link: '/infrastructure',
  },
]

export default function PhotoGallery() {
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null)
  const [activeStudio, setActiveStudio] = useState<string>('mechanical')
  const opener = useRef<HTMLButtonElement | null>(null)

  const currentStudio = STUDIOS.find((s) => s.id === activeStudio) || STUDIOS[0]

  return (
    <>
      <div className="home-studios-header">
        <div>
          <p className="home-kicker">Makerspaces &amp; workspaces</p>
          <h2 id="inside-elc-heading" className="home-band-title">
            Inside ELC
          </h2>
          <p className="home-band-lead">
            Three dedicated studios built for turning sketches into tested hardware.
          </p>
        </div>
        <Link to="/infrastructure" className="home-action-link">
          Explore facilities <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* HYUNDAI-STYLE TABBED VISUAL SHOWCASE */}
      <div className="home-studio-tabs" role="tablist" aria-label="ELC Maker Studios">
        {STUDIOS.map((stg, idx) => {
          const isActive = activeStudio === stg.id
          return (
            <button
              key={stg.id}
              type="button"
              role="tab"
              id={`tab-${stg.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${stg.id}`}
              className={`home-studio-tab ${isActive ? 'is-active' : ''}`}
              tabIndex={isActive ? 0 : -1}
              onKeyDown={(event) => {
                const next =
                  event.key === 'ArrowRight'
                    ? (idx + 1) % STUDIOS.length
                    : event.key === 'ArrowLeft'
                      ? (idx + STUDIOS.length - 1) % STUDIOS.length
                      : event.key === 'Home'
                        ? 0
                        : event.key === 'End'
                          ? STUDIOS.length - 1
                          : null
                if (next !== null) {
                  event.preventDefault()
                  setActiveStudio(STUDIOS[next].id)
                  document.getElementById(`tab-${STUDIOS[next].id}`)?.focus()
                }
              }}
              onClick={() => setActiveStudio(stg.id)}
            >
              <span className="home-studio-tab-num">0{idx + 1}</span>
              <span>{stg.shortLabel}</span>
            </button>
          )
        })}
      </div>

      <div
        key={currentStudio.id}
        id={`panel-${currentStudio.id}`}
        role="tabpanel"
        aria-labelledby={`tab-${currentStudio.id}`}
        className="home-studio-stage"
      >
        <div className="home-studio-visual">
          <img src={currentStudio.image} alt={currentStudio.imageAlt} loading="lazy" />
        </div>
        <div className="home-studio-info">
          <div>
            <h3 className="home-studio-name">{currentStudio.name}</h3>
            <p className="home-studio-summary">{currentStudio.summary}</p>
            <ul className="home-studio-specs">
              {currentStudio.equipment.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="home-studio-footer">
            <span className="home-studio-hours">{currentStudio.hours}</span>
            <Link to={currentStudio.link} className="home-action-link">
              View studio <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>

      {/* COMPACT 6-PHOTO WORKSHOP CONTACT STRIP */}
      <div className="centre-photographs" role="region" aria-label="ELC workbench photo gallery">
        <div className="home-gallery-strip-header">
          <h3>Workbench moments</h3>
          <span>Click any photo to inspect</span>
        </div>
        <div className="home-gallery-strip">
          {gallery.map((photo, index) => (
            <button
              key={photo.src}
              type="button"
              className="home-gallery-tile"
              aria-label={`Inspect photo: ${photo.title}. ${photo.description}`}
              onClick={(event) => {
                opener.current = event.currentTarget
                setSelectedPhoto(index)
              }}
            >
              <div className="home-gallery-thumb">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  loading="lazy"
                  decoding="async"
                />
                <span className="home-gallery-fig" aria-hidden="true">
                  FIG 0{index + 1}
                </span>
                <span className="home-gallery-inspect" aria-hidden="true">
                  Inspect ↗
                </span>
              </div>
              <span className="home-gallery-label">{photo.title}</span>
            </button>
          ))}
        </div>
      </div>

      {selectedPhoto !== null && (
        <PhotoViewer
          photos={gallery}
          selected={selectedPhoto}
          onChange={setSelectedPhoto}
          onClose={() => {
            setSelectedPhoto(null)
            opener.current?.focus()
          }}
        />
      )}
    </>
  )
}
