import { useRef, useState } from 'react'
import Icon from './Icon'

export default function MediaGallery({ items }) {
  const [index, setIndex] = useState(0)
  const thumbsRef = useRef(null)
  const current = items[index] || items[0]

  if (!current) return null

  const selectIndex = (next) => setIndex((next + items.length) % items.length)
  const scrollThumbnails = (direction) => {
    thumbsRef.current?.scrollBy({ left: 200 * direction, behavior: 'smooth' })
  }

  return (
    <div className="hero-carousel" style={{ marginBottom: 30 }}>
      <div className="main-media">
        {items.length > 1 ? (
          <>
            <button
              type="button"
              className="media-nav-btn prev"
              aria-label="Previous media"
              onClick={() => selectIndex(index - 1)}
            >
              <Icon name="chevron-left" />
            </button>
            <button
              type="button"
              className="media-nav-btn next"
              aria-label="Next media"
              onClick={() => selectIndex(index + 1)}
            >
              <Icon name="chevron-right" />
            </button>
          </>
        ) : null}
        <div id="active-media-container" style={{ width: '100%', height: '100%' }}>
          <img
            src={current.src}
            alt={current.alt}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      </div>

      {items.length > 1 ? (
        <div className="thumbnail-carousel-wrapper">
          <button
            type="button"
            className="carousel-arrow prev"
            aria-label="Scroll thumbnails left"
            onClick={() => scrollThumbnails(-1)}
          >
            <Icon name="chevron-left" />
          </button>
          <div ref={thumbsRef} className="media-thumbnails" id="media-thumbnails-container">
            {items.map((item, i) => (
              <div
                key={item.src}
                className={`thumb-item${i === index ? ' active' : ''}`}
                role="button"
                tabIndex={0}
                aria-label={`Show image ${i + 1}`}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setIndex(i)
                  }
                }}
              >
                <div className="thumb-pulse-ring" style={{ animationDelay: '0s' }} />
                <div className="thumb-pulse-ring" style={{ animationDelay: '1.5s' }} />
                <img src={item.src} alt="" />
              </div>
            ))}
          </div>
          <button
            type="button"
            className="carousel-arrow next"
            aria-label="Scroll thumbnails right"
            onClick={() => scrollThumbnails(1)}
          >
            <Icon name="chevron-right" />
          </button>
        </div>
      ) : null}
    </div>
  )
}
