import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Waves from '../components/Waves'
import PhotoStage from '../components/PhotoStage'
import { homeSectors, sectors } from '../data/suites'
import { prefersReducedMotion } from '../lib/motion'
import useNearestChapter from '../lib/useNearestChapter'

gsap.registerPlugin(ScrollTrigger)

const HERO_SCALE_FROM = 1.05
const HERO_SCALE_TO = 1.28
const CHANNEL_SCALE_TO = 1.42
const GALLERY_SCALE_TO = 1.52
const CLOSE_SCALE_TO = 1.62
const SECTOR_STAGE_START = 4
const CLOSE_STAGE = SECTOR_STAGE_START + sectors.length

function applyPhotoScale(from, to, progress) {
  const next = from + progress * (to - from)
  document.documentElement.style.setProperty('--hero-scale', String(next))
  return next
}

const frames = [
  {
    kicker: 'Software exists',
    title: 'Working systems are already being built.',
    copy: 'SACCOs, clinics, markets, classrooms, and crews already have software that can run the work.',
    foot: 'SACCOs · Clinics · Markets · Classrooms · Crews',
    image: { src: '/images/home-software.jpg', alt: 'A laptop, notebook, and pen on a wooden desk' },
  },
  {
    kicker: 'People need it',
    title: 'The people who need that software still miss it.',
    copy: 'Budget, reach, and hassle keep useful systems away from the people they were made for.',
    foot: 'Budget · Reach · Hassle',
    image: { src: '/images/home-people.jpg', alt: 'Open market stalls with clothes and bags' },
  },
  {
    kicker: 'The channel',
    title: 'Hackstreet sits where software meets those people.',
    copy: 'We make it easier for software to find its users, and for that value to be shared.',
    image: { src: '/images/home-channel.jpg', alt: 'A wet Nairobi road at night' },
  },
]

function ChannelFoot({ frame }) {
  if (frame.foot) {
    return <p className="channel__foot">{frame.foot}</p>
  }

  return (
    <div className="channel__foot channel__foot--actions">
      <Link className="text-link" to="/products">
        See the software
      </Link>
      <Link className="text-link" to="/collaborate">
        Request a collaboration
      </Link>
    </div>
  )
}

const catalogSectors = homeSectors()

const stageImages = [
  { src: '/images/home-hero.jpg', alt: 'Nairobi skyline from Uhuru Park at sunset' },
  ...frames.map((frame) => frame.image),
  ...catalogSectors.map((item) => item.cover),
  { src: '/images/home-close.jpg', alt: 'An empty office desk with laptops and monitors' },
]

function enterChannel(reduceMotion) {
  document.getElementById('channel')?.scrollIntoView({
    behavior: reduceMotion ? 'auto' : 'smooth',
  })
}

function HoldEnter({ reduceMotion }) {
  const [fill, setFill] = useState(0)
  const frame = useRef(0)
  const started = useRef(0)

  const stopHold = () => {
    cancelAnimationFrame(frame.current)
    started.current = 0
    setFill(0)
  }

  const startHold = (event) => {
    if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()

    if (reduceMotion) {
      enterChannel(true)
      return
    }

    cancelAnimationFrame(frame.current)
    started.current = 0

    const tick = (now) => {
      if (!started.current) started.current = now
      const next = Math.min(1, (now - started.current) / 720)
      setFill(next)
      if (next >= 1) {
        stopHold()
        enterChannel(false)
        return
      }
      frame.current = requestAnimationFrame(tick)
    }

    frame.current = requestAnimationFrame(tick)
  }

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return (
    <button
      type="button"
      className="hero__enter"
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={startHold}
      onKeyUp={stopHold}
    >
      <span className="hero__enter-fill" style={{ transform: `scaleX(${fill})` }} />
      <span>Hold or scroll into the channel</span>
    </button>
  )
}

export default function Home() {
  const heroRef = useRef(null)
  const storyRef = useRef(null)
  const pinRef = useRef(null)
  const [shift, setShift] = useState({ x: 0, y: 0 })
  const [progress, setProgress] = useState(0)
  const [stageIndex, setStageIndex] = useState(0)
  const [heroScale, setHeroScale] = useState(HERO_SCALE_FROM)
  const [sectorFocus, setSectorFocus] = useState(null)
  const reduceMotion = useMemo(() => prefersReducedMotion(), [])
  const reducedChapter = useNearestChapter(reduceMotion ? '[data-home-step]' : '')

  useLayoutEffect(() => {
    const scale = reduceMotion ? 1 : HERO_SCALE_FROM
    document.documentElement.style.setProperty('--hero-scale', String(scale))
    return () => {
      document.documentElement.style.removeProperty('--hero-scale')
    }
  }, [reduceMotion])

  useEffect(() => {
    const node = heroRef.current
    if (!node || reduceMotion) return undefined

    const setFromPoint = (clientX, clientY) => {
      const rect = node.getBoundingClientRect()
      const x = (clientX - rect.left) / rect.width - 0.5
      const y = (clientY - rect.top) / rect.height - 0.5
      setShift({ x, y })
    }

    const onMove = (event) => {
      setFromPoint(event.clientX, event.clientY)
    }

    const onScrollShift = () => {
      const rect = node.getBoundingClientRect()
      const travel = Math.max(rect.height, window.innerHeight, 1)
      const y = Math.min(0.5, Math.max(-0.5, -rect.top / travel))
      setShift({ x: y * 0.42, y })
    }

    node.addEventListener('pointermove', onMove)
    window.addEventListener('scroll', onScrollShift, { passive: true })
    onScrollShift()
    return () => {
      node.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScrollShift)
    }
  }, [reduceMotion])

  useLayoutEffect(() => {
    if (reduceMotion) {
      setProgress(1)
      setStageIndex(0)
      setHeroScale(1)
      document.documentElement.style.setProperty('--hero-scale', '1')
      return () => {
        document.documentElement.style.removeProperty('--hero-scale')
        document.documentElement.style.removeProperty('--hero-dim')
      }
    }

    const landing = heroRef.current
    const story = storyRef.current
    const pin = pinRef.current
    if (!landing || !story || !pin) return undefined

    document.documentElement.style.setProperty('--hero-scale', String(HERO_SCALE_FROM))
    setHeroScale(HERO_SCALE_FROM)

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: landing,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.4,
        onUpdate: (self) => {
          const next = applyPhotoScale(HERO_SCALE_FROM, HERO_SCALE_TO, self.progress)
          setHeroScale(next)
          document.documentElement.style.setProperty('--hero-dim', String(self.progress * 0.38))
        },
      })

      ScrollTrigger.create({
        trigger: story,
        start: 'top top',
        end: 'bottom top',
        onEnter: () => setStageIndex(1),
        onEnterBack: () => setStageIndex(1),
        onLeaveBack: () => setStageIndex(0),
      })

      ScrollTrigger.create({
        trigger: story,
        start: 'top top',
        end: 'bottom bottom',
        pin,
        scrub: 0.4,
        onUpdate: (self) => {
          setProgress(self.progress)
          const next = Math.min(frames.length - 1, Math.floor(self.progress * frames.length))
          setStageIndex(next + 1)
          setHeroScale(applyPhotoScale(HERO_SCALE_TO, CHANNEL_SCALE_TO, self.progress))
        },
      })

      ScrollTrigger.create({
        trigger: landing,
        start: 'top top',
        end: 'bottom center',
        onToggle: (self) => self.isActive && setStageIndex(0),
      })
      ScrollTrigger.create({
        trigger: '.sector-shelf',
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => self.isActive && setStageIndex(SECTOR_STAGE_START),
      })
      ScrollTrigger.create({
        trigger: '.close-band',
        start: 'top center',
        onEnter: () => setStageIndex(CLOSE_STAGE),
        onEnterBack: () => setStageIndex(CLOSE_STAGE),
      })

      ScrollTrigger.create({
        trigger: '.sector-shelf',
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.4,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          setHeroScale(applyPhotoScale(CHANNEL_SCALE_TO, GALLERY_SCALE_TO, self.progress))
        },
      })

      ScrollTrigger.create({
        trigger: '.close-band',
        start: 'top bottom',
        end: () => ScrollTrigger.maxScroll(window),
        scrub: 0.4,
        invalidateOnRefresh: true,
        onEnter: () => {
          setHeroScale(applyPhotoScale(GALLERY_SCALE_TO, CLOSE_SCALE_TO, 0))
        },
        onUpdate: (self) => {
          setHeroScale(applyPhotoScale(GALLERY_SCALE_TO, CLOSE_SCALE_TO, self.progress))
        },
      })
    })

    return () => {
      ctx.revert()
      document.documentElement.style.removeProperty('--hero-scale')
      document.documentElement.style.removeProperty('--hero-dim')
    }
  }, [reduceMotion])

  const frameIndex = Math.min(frames.length - 1, Math.floor(progress * frames.length))
  const frame = frames[frameIndex]
  const chapter = reduceMotion ? reducedChapter : null
  const onShelf = reduceMotion ? chapter === 4 : stageIndex === SECTOR_STAGE_START
  const photoActive =
    sectorFocus != null
      ? SECTOR_STAGE_START + sectorFocus
      : onShelf
        ? SECTOR_STAGE_START
        : reduceMotion
          ? chapter <= 3
            ? chapter
            : CLOSE_STAGE
          : stageIndex

  return (
    <>
      <PhotoStage
        images={stageImages}
        active={photoActive}
        kenBurns={!reduceMotion}
      />

      <section
        className="landing"
        ref={heroRef}
        id="top"
        data-home-step
        style={{ '--hero-scale': heroScale }}
      >
        <Waves shift={shift} />
        <div className="hero">
          <div className="hero__center animate-rise">
            <p className="hero__eyebrow">Hackstreet Boys Limited</p>
            <h1 className="hero__brand">
              <span>Software</span>
              <span>finds people</span>
            </h1>
            <p className="hero__lede">
              We digitize the world by putting working software in front of the people who
              need it, with as little hassle as possible.
            </p>
            <div className="hero__actions">
              <Link className="hero__cta" to="/products">
                <span className="hero__cta-icon hero__cta-icon--start" aria-hidden="true">
                  <span className="hero__cta-arrow">→</span>
                </span>
                <span className="hero__cta-label">See the software</span>
                <span className="hero__cta-icon hero__cta-icon--end" aria-hidden="true">
                  <span className="hero__cta-arrow">→</span>
                </span>
              </Link>
              <HoldEnter reduceMotion={reduceMotion} />
            </div>
          </div>
        </div>
      </section>

      <section
        className={`channel${reduceMotion ? ' is-static' : ''}`}
        id="channel"
        ref={storyRef}
      >
        <div className="channel__pin" ref={pinRef}>
          <div className="channel__path">
            <div className="channel__rail" aria-hidden="true">
              <span
                className="channel__rail-fill"
                style={{ transform: `scaleY(${reduceMotion ? 1 : progress})` }}
              />
              <span
                className="channel__rail-dot"
                style={{
                  top: `${Math.min(96, Math.max(4, (reduceMotion ? 1 : progress) * 100))}%`,
                }}
              />
            </div>
            <ol className="channel__names">
              {frames.map((item, index) => {
                const top =
                  frames.length === 1 ? 0 : (index / (frames.length - 1)) * 100
                const active = reduceMotion || index === frameIndex
                return (
                  <li
                    key={item.kicker}
                    className={`channel__suite${active ? ' is-active' : ''}`}
                    style={{ top: `${top}%` }}
                  >
                    {item.kicker}
                  </li>
                )
              })}
            </ol>
          </div>

          {reduceMotion ? (
            <div className="channel__copy channel__copy--static">
              {frames.map((item) => (
                <article key={item.kicker} data-home-step>
                  <p className="label">{item.kicker}</p>
                  <h2>{item.title}</h2>
                  <p>{item.copy}</p>
                  <ChannelFoot frame={item} />
                </article>
              ))}
            </div>
          ) : (
            <div className="channel__copy">
              <div className="channel__copy-main">
                <p className="label">{frame.kicker}</p>
                <h2>{frame.title}</h2>
                <p>{frame.copy}</p>
              </div>
              <ChannelFoot frame={frame} />
            </div>
          )}
        </div>
      </section>

      <section className="sector-shelf" data-home-step>
        <div className="sector-shelf__head">
          <p className="label">Software by sector</p>
          <h2>Choose the work you need to run.</h2>
        </div>
        <div className="sector-shelf__grid">
          {catalogSectors.map((item, index) => (
            <Link
              key={item.sector}
              className={`sector-plate${sectorFocus === index ? ' is-active' : ''}`}
              to={item.path}
              onPointerEnter={() => setSectorFocus(index)}
              onPointerLeave={() => setSectorFocus(null)}
              onFocus={() => setSectorFocus(index)}
              onBlur={() => setSectorFocus(null)}
            >
              <span className="sector-plate__media">
                <img src={item.cover.src} alt={item.cover.alt} />
              </span>
              <span className="sector-plate__shade" />
              <span className="sector-plate__copy">
                <p className="label">
                  {item.count} {item.count === 1 ? 'app' : 'apps'}
                </p>
                <h3>{item.sector}</h3>
                <p>{item.blurb}</p>
              </span>
            </Link>
          ))}
        </div>
        <Link className="text-link" to="/products">
          See all sectors ↗
        </Link>
      </section>

      <section className="close-band close-band--photo" data-home-step>
        <h2>Need software, or a partner to build the next one?</h2>
        <div className="close-band__actions">
          <Link className="btn btn--gold" to="/products">
            Buy software
          </Link>
          <Link className="btn btn--outline" to="/collaborate">
            Request a collaboration
          </Link>
        </div>
      </section>
    </>
  )
}
