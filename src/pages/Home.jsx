import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Waves from '../components/Waves'
import PhotoStage from '../components/PhotoStage'
import { featuredSuites, suites } from '../data/suites'
import { getLenis, prefersReducedMotion } from '../lib/motion'
import useNearestChapter from '../lib/useNearestChapter'

gsap.registerPlugin(ScrollTrigger)

const HERO_SCALE_FROM = 1.05
const HERO_SCALE_TO = 1.28

const frames = [
  {
    kicker: 'Software exists',
    title: 'Working systems are already being built.',
    copy: 'SACCOs, clinics, markets, classrooms, and crews already have software that can run the work.',
    image: { src: '/images/home-software.jpg', alt: 'A developer writing code at a laptop' },
  },
  {
    kicker: 'People need it',
    title: 'The people who need that software still miss it.',
    copy: 'Budget, reach, and hassle keep useful systems away from the people they were made for.',
    image: { src: '/images/home-people.jpg', alt: 'A crowded Nairobi market street' },
  },
  {
    kicker: 'The channel',
    title: 'Hackstreet sits where software meets those people.',
    copy: 'We make it easier for software to find its users, and for that value to be shared.',
    image: { src: '/images/home-channel.jpg', alt: 'A wet Nairobi road at night' },
  },
]

const stageImages = [
  { src: '/images/home-hero.jpg', alt: 'Nairobi skyline from Uhuru Park at sunset' },
  ...frames.map((frame) => frame.image),
  { src: '/images/home-close.jpg', alt: 'A team working together at office desks' },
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
  const galleryRef = useRef(null)
  const trackRef = useRef(null)
  const marqueeRef = useRef(null)
  const [shift, setShift] = useState({ x: 0, y: 0 })
  const [progress, setProgress] = useState(0)
  const [stageIndex, setStageIndex] = useState(0)
  const [heroScale, setHeroScale] = useState(HERO_SCALE_FROM)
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
          const next = HERO_SCALE_FROM + self.progress * (HERO_SCALE_TO - HERO_SCALE_FROM)
          setHeroScale(next)
          document.documentElement.style.setProperty('--hero-scale', String(next))
          document.documentElement.style.setProperty('--hero-dim', String(self.progress * 0.38))
        },
      })

      ScrollTrigger.create({
        trigger: story,
        start: 'top 72%',
        end: 'top top',
        onEnter: () => setStageIndex(1),
        onEnterBack: () => setStageIndex(1),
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
        },
      })

      ScrollTrigger.create({
        trigger: landing,
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => self.isActive && setStageIndex(0),
      })
      ScrollTrigger.create({
        trigger: '.suite-gallery',
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => self.isActive && setStageIndex(3),
      })
      ScrollTrigger.create({
        trigger: '.close-band',
        start: 'top center',
        onEnter: () => setStageIndex(4),
        onEnterBack: () => setStageIndex(4),
      })
    })

    return () => {
      ctx.revert()
      document.documentElement.style.removeProperty('--hero-scale')
      document.documentElement.style.removeProperty('--hero-dim')
    }
  }, [reduceMotion])

  useLayoutEffect(() => {
    if (reduceMotion) return undefined
    const gallery = galleryRef.current
    const track = trackRef.current
    if (!gallery || !track) return undefined

    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 80)
    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: gallery,
        start: 'top 72px',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.55,
        invalidateOnRefresh: true,
      },
    })

    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
    }
  }, [reduceMotion])

  useEffect(() => {
    if (reduceMotion) return undefined
    const node = marqueeRef.current
    if (!node) return undefined

    let offset = 0
    let frame = 0
    const tick = () => {
      const velocity = Math.abs(getLenis()?.velocity || 0)
      offset -= 0.45 + velocity * 0.18
      const width = node.scrollWidth / 2
      if (Math.abs(offset) > width) offset += width
      node.style.transform = `translate3d(${offset}px,0,0)`
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduceMotion])

  const frameIndex = Math.min(frames.length - 1, Math.floor(progress * frames.length))
  const frame = frames[frameIndex]
  const marqueeItems = [...suites, ...suites]
  const reducedActive =
    reducedChapter <= 3 ? reducedChapter : reducedChapter === 4 ? 3 : 4

  return (
    <>
      <PhotoStage
        images={stageImages}
        active={reduceMotion ? reducedActive : stageIndex}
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
                <span className="hero__cta-label">See the suites</span>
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
          <div className="channel__path" aria-hidden="true">
            <div className="channel__rail">
              <span
                className="channel__rail-fill"
                style={{ transform: `scaleY(${reduceMotion ? 1 : progress})` }}
              />
              <span
                className="channel__rail-dot"
                style={{ top: `${Math.min(96, (reduceMotion ? 1 : progress) * 100)}%` }}
              />
            </div>
            <div className="channel__names">
              {featuredSuites.map((suite, index) => {
                const travel = reduceMotion
                  ? index / Math.max(featuredSuites.length - 1, 1)
                  : (progress + index / featuredSuites.length) % 1
                const closeness = 1 - Math.min(1, Math.abs(travel - (reduceMotion ? 1 : progress)))
                return (
                  <span
                    key={suite.slug}
                    className="channel__suite"
                    style={{
                      top: `${travel * 100}%`,
                      opacity: 0.28 + closeness * 0.72,
                    }}
                  >
                    {suite.name}
                  </span>
                )
              })}
            </div>
          </div>

          {reduceMotion ? (
            <div className="channel__copy channel__copy--static">
              {frames.map((item) => (
                <article key={item.kicker} data-home-step>
                  <p className="label">{item.kicker}</p>
                  <h2>{item.title}</h2>
                  <p>{item.copy}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="channel__copy">
              <p className="label">{frame.kicker}</p>
              <h2>{frame.title}</h2>
              <p>{frame.copy}</p>
              <ol className="channel__steps">
                {frames.map((item, index) => (
                  <li key={item.kicker} className={index === frameIndex ? 'is-active' : undefined}>
                    {item.kicker}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>

      <section className="suite-gallery" ref={galleryRef} data-home-step>
        <div className="suite-gallery__head">
          <p className="label">Suites on sale</p>
          <h2>Open a system. Put it to work.</h2>
        </div>
        <div className="marquee" aria-hidden="true">
          <div className="marquee__track" ref={marqueeRef}>
            {marqueeItems.map((suite, index) => (
              <span key={`${suite.slug}-${index}`}>{suite.name}</span>
            ))}
          </div>
        </div>
        <div className="suite-gallery__track" ref={trackRef}>
          {featuredSuites.map((suite) => (
            <Link key={suite.slug} className="suite-card suite-card--photo" to={`/products/${suite.slug}`}>
              <span className="suite-card__media">
                <img src={suite.image} alt={suite.alt} />
              </span>
              <p className="label">{suite.audience}</p>
              <h3>{suite.name}</h3>
              <p>{suite.job}</p>
            </Link>
          ))}
        </div>
        <Link className="text-link" to="/products">
          See every suite ↗
        </Link>
      </section>

      <section className="close-band close-band--photo" data-home-step>
        <h2>Need a suite, or a partner to build the next one?</h2>
        <div className="close-band__actions">
          <Link className="btn btn--gold" to="/products">
            Buy a suite
          </Link>
          <Link className="btn btn--outline" to="/collaborate">
            Request a collaboration
          </Link>
        </div>
      </section>
    </>
  )
}
