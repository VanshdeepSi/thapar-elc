import { useRef, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { gallery } from '../../../data/content'
import PhotoViewer from '../../../components/media/PhotoViewer'

export interface StudioInfo {
  id: string
  name: string
  kicker: string
  summary: string
  equipment: string[]
  hours: string
  link: string
}

export const STUDIOS: StudioInfo[] = [
  {
    id: 'mechanical',
    name: 'Mechanical makerspace',
    kicker: 'STUDIO 01 • PHYSICAL FABRICATION',
    summary:
      'A dedicated space for fabrication, assembly, machining and materials testing. Students turn mechanical assemblies into working prototypes including vehicle chassis, suspension rigs and custom tensile testing apparatus.',
    equipment: [
      'Multi-axis CNC laser cutting system',
      'High-precision FDM 3D printing farm',
      'Precision benchtop lathe & milling tools',
      'Fabrication & assembly workbenches',
      'Materials tensile and compression testing rigs',
    ],
    hours: '09:00 – 18:00 IST (Mon–Sat)',
    link: '/infrastructure',
  },
  {
    id: 'electrical',
    name: 'Electrical & electronics makerspace',
    kicker: 'STUDIO 02 • CIRCUITS & CONTROL',
    summary:
      'A specialised laboratory for circuit prototyping, sensor interfacing, and power electronic validation. Students design and test microcontroller boards, linear power supplies and switch-mode motor drives.',
    equipment: [
      'Digital storage oscilloscopes (4-channel, 100MHz)',
      'Temperature-controlled soldering and rework stations',
      'Regulated dual-channel DC power supplies (0-30V, 5A)',
      'Chemical PCB etching and prototyping tanks',
      'Signal generators and digital multimeter suites',
    ],
    hours: '09:00 – 18:00 IST (Mon–Sat)',
    link: '/infrastructure',
  },
  {
    id: 'robotics',
    name: 'Robotics makerspace',
    kicker: 'STUDIO 03 • KINEMATICS & AUTONOMY',
    summary:
      'An integration studio bringing mechanisms, actuators, vision systems and real-time control algorithms together. Students assemble 6-DOF robotic arms, autonomous drive-by-wire rovers and aerial quadcopter testbeds.',
    equipment: [
      '6-DOF articulated robotic arms & servo actuators',
      'NVIDIA Jetson edge AI computing platforms',
      'Stereo depth cameras & OpenCV vision rigs',
      'Autonomous drive-by-wire rover development chassis',
      'Indoor netted quadcopter & flight-testing cage',
    ],
    hours: '09:00 – 18:00 IST (Mon–Sat)',
    link: '/infrastructure',
  },
]

export default function PhotoGallery() {
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null)
  const [activeStudio, setActiveStudio] = useState<string>('mechanical')
  const opener = useRef<HTMLButtonElement | null>(null)

  // Compute live IST status (Mon–Sat 09:00 to 18:00 IST)
  const istStatus = useMemo(() => {
    try {
      const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
      const day = now.getDay() // 0 = Sun, 1-6 = Mon-Sat
      const hour = now.getHours()
      const minute = now.getMinutes()
      const timeNum = hour + minute / 60

      if (day >= 1 && day <= 6) {
        if (timeNum >= 9.0 && timeNum < 18.0) {
          return { isOpen: true, text: 'Open now · Closes 18:00 IST' }
        } else if (timeNum < 9.0) {
          return { isOpen: false, text: 'Opens today at 09:00 IST' }
        } else {
          return { isOpen: false, text: 'Opens tomorrow at 09:00 IST' }
        }
      }
      return { isOpen: false, text: 'Opens Monday at 09:00 IST' }
    } catch {
      return { isOpen: true, text: 'Mon–Sat: 09:00 – 18:00 IST' }
    }
  }, [])

  const currentStudio = STUDIOS.find((s) => s.id === activeStudio) || STUDIOS[0]

  return (
    <>
      <section
        className="centre-photographs inside-elc-section"
        aria-labelledby="inside-elc-heading"
      >
        <div className="gallery-introduction">
          <div className="gallery-header-main">
            <div className="centre-kicker font-mono">
              <span aria-hidden="true" />
              MAKERSPACES &amp; WORKSPACES
            </div>
            <h2 id="inside-elc-heading" className="font-display">
              Inside ELC
            </h2>
          </div>
          <p className="font-body">From the first tool session to a prototype on the workbench.</p>
        </div>

        {/* EQUAL-HEIGHT 3x2 ARCHIVAL CONTACT SHEET */}
        <div
          className="mosaic-grid-12"
          role="region"
          aria-label="ELC makerspace photo contact sheet"
        >
          {gallery.map((photo, index) => {
            const spanClass =
              index === 0
                ? 'mosaic-span-6 mosaic-hero-tile'
                : index === 1
                  ? 'mosaic-span-3'
                  : index === 2
                    ? 'mosaic-span-3'
                    : 'mosaic-span-4'

            return (
              <button
                key={photo.src}
                type="button"
                className={`mosaic-tile ${spanClass}`}
                aria-label={`Inspect photo: ${photo.title}. ${photo.description}`}
                onClick={(event) => {
                  opener.current = event.currentTarget
                  setSelectedPhoto(index)
                }}
              >
                <div className="mosaic-image-frame">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="mosaic-hover-caption">
                  <span className="mosaic-caption-num font-mono">FIG 0{index + 1}</span>
                  <span className="mosaic-caption-title font-display">{photo.title}</span>
                  <span className="mosaic-action-tag font-mono">Inspect ↗</span>
                </div>
              </button>
            )
          })}
        </div>

        {/* THREE STUDIO TABS UNDER MOSAIC (Equipment & Live IST Open Status) */}
        <div
          className="inside-studios-panel"
          role="region"
          aria-label="ELC Specialized Maker Studios"
        >
          <div className="studio-tabs-bar" role="tablist" aria-label="ELC Maker Studios">
            {STUDIOS.map((stg) => {
              const isActive = activeStudio === stg.id
              return (
                <button
                  key={stg.id}
                  type="button"
                  role="tab"
                  id={`tab-${stg.id}`}
                  aria-selected={isActive}
                  aria-controls={`panel-${stg.id}`}
                  className={`studio-tab-btn font-mono ${isActive ? 'is-active' : ''}`}
                  tabIndex={isActive ? 0 : -1}
                  onKeyDown={(event) => {
                    const index = STUDIOS.findIndex((studio) => studio.id === stg.id)
                    const next =
                      event.key === 'ArrowRight'
                        ? (index + 1) % STUDIOS.length
                        : event.key === 'ArrowLeft'
                          ? (index + STUDIOS.length - 1) % STUDIOS.length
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
                  <span className="studio-tab-dot" aria-hidden="true" />
                  <span>{stg.name}</span>
                </button>
              )
            })}
          </div>

          <div
            id={`panel-${currentStudio.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${currentStudio.id}`}
            className="studio-detail-card"
          >
            <div className="studio-card-header">
              <div className="studio-title-group">
                <span className="studio-kicker font-mono">{currentStudio.kicker}</span>
                <h3 className="studio-name font-display">{currentStudio.name}</h3>
              </div>
              <div
                className={`studio-status-chip font-mono ${istStatus.isOpen ? 'is-open' : 'is-closed'}`}
                aria-label={`Current status: ${istStatus.text}`}
              >
                <span className="status-indicator-dot" aria-hidden="true" />
                <span>{istStatus.text}</span>
              </div>
            </div>

            <p className="studio-summary font-body">{currentStudio.summary}</p>

            <div className="studio-equipment-section">
              <h4 className="equipment-heading font-mono">SOURCED APPARATUS &amp; EQUIPMENT:</h4>
              <ul className="studio-equipment-grid font-body">
                {currentStudio.equipment.map((item) => (
                  <li key={item} className="equipment-item">
                    <span className="equipment-bullet" aria-hidden="true">
                      ■
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="studio-card-footer">
              <span className="studio-hours-note font-mono">HOURS: {currentStudio.hours}</span>
              <Link to="/infrastructure" className="studio-explore-link font-mono">
                Explore all facilities &amp; makerspaces →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* LIGHTBOX FOR HIGH-RESOLUTION PHOTO INSPECTION */}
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
