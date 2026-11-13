import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { CentrePhoto } from '../../data/content'

type PhotoViewerProps = {
  photos: CentrePhoto[]
  selected: number
  onChange: (index: number) => void
  onClose: () => void
}

export default function PhotoViewer({ photos, selected, onChange, onClose }: PhotoViewerProps) {
  const viewer = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const photo = photos[selected]

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const previousRootOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    viewer.current?.showModal()
    return () => {
      document.body.style.overflow = previousOverflow
      document.documentElement.style.overflow = previousRootOverflow
    }
  }, [])

  function changePhoto(direction: number) {
    onChange((selected + direction + photos.length) % photos.length)
  }

  return createPortal(
    <dialog
      ref={viewer}
      className="photo-viewer"
      aria-labelledby={titleId}
      onClose={onClose}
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
        <div className="viewer-artwork">
          <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />
          <a href={photo.src} target="_blank" rel="noopener noreferrer">
            Open full-size {photo.kind === 'poster' ? 'poster' : 'photo'}
          </a>
        </div>
        <div className="viewer-caption">
          <p className="eyebrow">{photo.context ?? 'Experiential Learning Centre'}</p>
          <h2 id={titleId}>{photo.title}</h2>
          <p className="viewer-description">{photo.description}</p>
          {photo.mentors && (
            <p className="viewer-mentors">
              <strong>Mentors</strong>
              {photo.mentors}
            </p>
          )}
          <p className="media-source">Source: {photo.source}</p>
        </div>
      </div>
      <div className="viewer-navigation">
        <button type="button" onClick={() => changePhoto(-1)}>
          Previous
        </button>
        <span aria-live="polite">
          {selected + 1} of {photos.length}
        </span>
        <button type="button" onClick={() => changePhoto(1)}>
          Next
        </button>
      </div>
    </dialog>,
    document.body,
  )
}
