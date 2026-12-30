import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import SignInGateLink from '../components/SignInGateLink'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Waves from '../components/Waves'
import PhotoStage from '../components/PhotoStage'
import SectorCard from '../components/SectorCard'
import { homeSectors, sectors } from '../data/suites'
import { useApps } from '../hooks/useApps'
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
// Narrow or short screens stack the story instead of pinning it.
const COMPACT_QUERY = '(max-width: 599px), (max-height: 500px)'

function useCompact() {
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_QUERY).matches)

  useEffect(() => {
    const media = window.matchMedia(COMPACT_QUERY)
    const onChange = () => setCompact(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return compact
}

function applyPhotoScale(from, to, progress) {
  const next = from + progress * (to - from)
  document.documentElement.style.setProperty('--hero-scale', String(next))
  return next
}

const frames = [
  {
    title: 'Get your time back.',
    copy: 'Let software handle the daily admin.',
    image: { src: '/images/home-software.jpg', alt: 'A laptop, notebook, and pen on a wooden desk' },
  },
  {
    title: 'Made for how you work.',
    copy: 'Tools tuned to make your daily operations more effective.',
    image: { src: '/images/home-people.jpg', alt: 'Open market stalls with clothes and bags' },
  },
  {
    title: 'Keep your costs down.',
    copy: 'Software built to make your business more affordable to run.',
    image: { src: '/images/home-channel.jpg', alt: 'A wet Nairobi road at night' },
  },
]

const catalogSectors = homeSectors()

const stageImages = [
  { src: '/images/home-hero.jpg', alt: 'Nairobi skyline from Uhuru Park at sunset' },
  ...frames.map((frame) => frame.image),
  ...catalogSectors.map((item) => item.cover),
  { src: '/images/home-close.jpg', alt: 'An empty office desk with laptops and monitors' },
]

export default function Home() {
  const { apps } = useApps()
  const heroRef = useRef(null)
  const storyRef = useRef(null)
  const pinRef = useRef(null)
  const [shift, setShift] = useState({ x: 0, y: 0 })
  const [progress, setProgress] = useState(0)
  const [stageIndex, setStageIndex] = useState(0)
  const [heroScale, setHeroScale] = useState(HERO_SCALE_FROM)
  const [sectorFocus, setSectorFocus] = useState(null)
  const reduceMotion = useMemo(() => prefersReducedMotion(), [])
  const compact = useCompact()
  const stacked = reduceMotion || compact
  const nearestChapter = useNearestChapter(stacked ? '[data-home-step]' : '')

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

      if (stacked) {
        ScrollTrigger.create({
          trigger: story,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.4,
          onUpdate: (self) => {
            setHeroScale(applyPhotoScale(HERO_SCALE_TO, CHANNEL_SCALE_TO, self.progress))
          },
        })
      } else {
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
      }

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
  }, [reduceMotion, stacked])

  const frameIndex = Math.min(frames.length - 1, Math.floor(progress * frames.length))
  const frame = frames[frameIndex]
  const chapter = stacked ? nearestChapter : null
  const onShelf = stacked ? chapter === 4 : stageIndex === SECTOR_STAGE_START

  const photoActive =
    sectorFocus != null
      ? SECTOR_STAGE_START + sectorFocus
      : onShelf
        ? SECTOR_STAGE_START
        : stacked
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
              <span>Where</span>
              <span>software</span>
              <span>finds people</span>
            </h1>
            <p className="hero__lede">
              We digitize the world by putting working software in front of the people who
              need it.
            </p>
            <div className="hero__actions">
              <SignInGateLink className="hero__cta" to="/products">
                <span className="hero__cta-label">Software Suites</span>
              </SignInGateLink>
            </div>
          </div>
        </div>
      </section>

      <section
        className={`channel${stacked ? ' is-static' : ''}`}
        id="channel"
        ref={storyRef}
      >
        <div className="channel__pin" ref={pinRef}>
          {stacked ? (
            <div className="channel__copy channel__copy--static">
              {frames.map((item, index) => (
                <article
                  key={item.title}
                  data-home-step
                  className={chapter === index + 1 ? 'is-active' : undefined}
                >
                  <h2>{item.title}</h2>
                  <p>{item.copy}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="channel__copy">
              <div className="channel__copy-main">
                <h2>{frame.title}</h2>
                <p>{frame.copy}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="sector-shelf" data-home-step>
        <div className="sector-shelf__head">
          <h2 className="label">Our softwares by sector</h2>
        </div>
        <div className="sector-grid sector-shelf__grid">
          {catalogSectors.map((item, index) => (
            <SectorCard
              key={item.sector}
              sector={item.sector}
              items={apps.filter((app) => app.sector === item.sector)}
              active={sectorFocus === index}
              heading="h3"
              onPointerEnter={() => setSectorFocus(index)}
              onPointerLeave={() => setSectorFocus(null)}
              onFocus={() => setSectorFocus(index)}
              onBlur={() => setSectorFocus(null)}
            />
          ))}
        </div>
        <SignInGateLink className="btn btn--outline" to="/products">
          See all sectors
        </SignInGateLink>
      </section>

      <section className="close-band close-band--photo" data-home-step>
        <h2>Need a software, or a partner?</h2>
        <div className="close-band__actions">
          <SignInGateLink className="btn btn--gold" to="/products">
            Buy software
          </SignInGateLink>
          <Link className="btn btn--outline" to="/collaborate">
            Request a collaboration
          </Link>
        </div>
      </section>
    </>
  )
}
