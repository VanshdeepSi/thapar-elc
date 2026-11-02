import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { gallery } from '../content'

export default function PhotoGallery() {
  const [selected, setSelected] = useState<number | null>(null)
  const viewer = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const photo = selected === null ? null : gallery[selected]
  const isOpen = selected !== null

  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  useEffect(() => {
    if (photo && !viewer.current?.open) viewer.current?.showModal()
  }, [photo])

  function changePhoto(direction: number) {
    setSelected((current) =>
      current === null ? null : (current + direction + gallery.length) % gallery.length,
    )
  }

  return (
    <>
      <figure className="centre-photographs">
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
                  width="400"
                  height="266"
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
          Students, faculty and working prototypes at ELC, TIET. Select a photograph to take a
          closer look.
        </figcaption>
      </figure>
      {photo &&
        createPortal(
          <dialog
            ref={viewer}
            className="photo-viewer"
            aria-labelledby="photo-title"
            onClose={() => {
              setSelected(null)
              opener.current?.focus()
            }}
            onClick={(event) => {
              if (event.target !== event.currentTarget) return
              const bounds = event.currentTarget.getBoundingClientRect()
              if (
                event.clientX < bounds.left ||
                event.clientX > bounds.right ||
                event.clientY < bounds.top ||
                event.clientY > bounds.bottom
              )
                viewer.current?.close()
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault()
                changePhoto(event.key === 'ArrowLeft' ? -1 : 1)
              }
            }}
          >
            <div className="viewer-toolbar">
              <span>Inside ELC</span>
              <button type="button" autoFocus onClick={() => viewer.current?.close()}>
                Close
              </button>
            </div>
            <div className="viewer-content">
              <img src={photo.src} alt={photo.alt} width="400" height="266" />
              <div className="viewer-caption">
                <p className="eyebrow">Experiential Learning Centre</p>
                <h2 id="photo-title">{photo.title}</h2>
                <p>{photo.description}</p>
              </div>
            </div>
            <div className="viewer-navigation">
              <button type="button" onClick={() => changePhoto(-1)}>
                Previous
              </button>
              <span aria-live="polite">
                {selected! + 1} of {gallery.length}
              </span>
              <button type="button" onClick={() => changePhoto(1)}>
                Next
              </button>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  )
}
