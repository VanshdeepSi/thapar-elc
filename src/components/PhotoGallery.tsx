import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gallery } from '../content'
import PhotoViewer from './PhotoViewer'

export default function PhotoGallery() {
  const [selected, setSelected] = useState<number | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)

  return (
    <>
      <figure className="centre-photographs">
        <div className="gallery-introduction">
          <h2>Inside ELC</h2>
          <p>From the first tool session to a prototype on the workbench.</p>
        </div>
        <div className="photo-row">
          {gallery.map((item, index) => (
            <button
              key={item.src}
              className="photograph"
              type="button"
              aria-label={`View photograph: ${item.title}`}
              onClick={(event) => {
                opener.current = event.currentTarget
                setSelected(index)
              }}
            >
              <span className="photo-frame">
                <img
                  src={item.src}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <span className="photo-caption">
                <span>{item.title}</span>
                <span className="photo-action">View photo</span>
              </span>
            </button>
          ))}
        </div>
        <figcaption>
          Photographs from Thapar’s ELC gallery. Select a photograph to take a closer look.{' '}
          <Link to="/activities/robotic-arm-arduino">Explore the robotic-arm activity</Link>
        </figcaption>
      </figure>
      {selected !== null && (
        <PhotoViewer
          photos={gallery}
          selected={selected}
          onChange={setSelected}
          onClose={() => {
            setSelected(null)
            opener.current?.focus()
          }}
        />
      )}
    </>
  )
}
