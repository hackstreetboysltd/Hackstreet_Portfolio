import { prefersReducedMotion } from '../lib/motion'

export default function PhotoStage({ images, active = 0, kenBurns = true }) {
  const drift = kenBurns && !prefersReducedMotion()

  return (
    <div className="photo-stage" aria-hidden="true">
      {images.map((image, index) => (
        <div
          key={image.src}
          className={`photo-stage__layer${index === active ? ' is-active' : ''}${
            drift ? ' has-drift' : ''
          }`}
        >
          <img src={image.src} alt="" />
        </div>
      ))}
      <div className="photo-stage__wash" />
      <div className="photo-stage__dim" />
    </div>
  )
}
