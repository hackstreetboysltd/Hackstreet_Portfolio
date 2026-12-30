import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import RequestForm from '../components/RequestForm'
import SignInGateLink from '../components/SignInGateLink'
import { customServices } from '../data/customServices'
import { homeSectors, sectors } from '../data/suites'
import { useApps } from '../hooks/useApps'
import { sendCollabRequest } from '../lib/email'
import { getLenis } from '../lib/motion'
import './about.css'

gsap.registerPlugin(ScrollTrigger)

const monogram = ['H.', 'B.', 'L.']

const intro = [
  'We aim to digitize the world.',
  'We do this since software is the easiest way to erect effective systems for world processes in need of efficiency.',
]

const vision = [
  'A world where every software, regardless of budget or reach,',
  'finds the people who need it with little to no hassle.',
]

const goals = [
  {
    title: 'Connect',
    copy: 'and become the default channel where software easily meets its needs.',
  },
  {
    title: 'Simplify',
    copy: 'how software is monetized, so good products reach the people who need them.',
  },
  {
    title: 'Share',
    copy: 'in the value we help create, earning our part as our partners grow.',
  },
]

const advantages = [
  'Get your time back by letting software handle the daily admin.',
  'Tools made for how you work, across six sectors.',
  'Buy ready software or build the next one with us.',
  'Replace scattered spreadsheets and paperwork with a single system.',
  'Custom software, product builds, rollout, and support from one partner.',
  'We read every request and reply from the company inbox.',
]

const serviceTitles = customServices.map((service) => service.title)
const catalogSectors = homeSectors()
const ticker = 'Where software finds people'

const pad = (index) => String(index + 1).padStart(2, '0')

function Words({ text, chars = false }) {
  return text.split(' ').map((word, w) => (
    <Fragment key={w}>
      {w > 0 ? ' ' : null}
      <span className="ab-word" aria-hidden="true">
        {chars
          ? [...word].map((char, c) => (
              <span key={c} className="ab-char">
                {char}
              </span>
            ))
          : word}
      </span>
    </Fragment>
  ))
}

function Heading({ as: Tag = 'h2', className = '', text }) {
  return (
    <Tag className={`ab-title ${className}`.trim()} aria-label={text}>
      <Words text={text} chars />
    </Tag>
  )
}

function Reading({ lines, className = '' }) {
  return (
    <div className={`ab-reading ${className}`.trim()}>
      {lines.map((line) => (
        <p key={line}>
          <span className="ab-sr">{line}</span>
          <Words text={line} />
        </p>
      ))}
    </div>
  )
}

function Roll({ children }) {
  return (
    <span className="ab-roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  )
}

function Monogram({ className }) {
  return (
    <div className={className} aria-hidden="true">
      {monogram.map((letter) => (
        <span key={letter}>{letter}</span>
      ))}
    </div>
  )
}

export default function About() {
  const rootRef = useRef(null)
  const sectorsRef = useRef(null)
  const formRef = useRef(null)
  const [active, setActive] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const { apps } = useApps()

  const facts = [
    { value: apps.length, copy: `${apps.length} working apps in our catalog.` },
    { value: sectors.length, copy: `${sectors.length} sectors, from finance and health to events.` },
    {
      value: customServices.length,
      copy: `${customServices.length} custom services, from websites to launch and support.`,
    },
  ]

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const q = gsap.utils.selector(root)
    const mm = gsap.matchMedia(root)

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from(q('.ab-hero .ab-char'), { yPercent: 60, opacity: 0, duration: 0.8, stagger: 0.05 })
        .from(q('.ab-hero__line'), { scaleX: 0, duration: 1 }, 0.3)
        .from(q('.ab-hero__brand > *, .ab-hero__copy'), { opacity: 0, y: 20, duration: 0.7, stagger: 0.1 }, 0.4)

      q('.ab-title').forEach((title) => {
        if (title.closest('.ab-hero')) return
        gsap.from(title.querySelectorAll('.ab-char'), {
          yPercent: 50,
          opacity: 0,
          duration: 0.6,
          ease: 'power3.out',
          stagger: 0.025,
          scrollTrigger: { trigger: title, start: 'top 88%', once: true },
        })
      })

      q('.ab-reading').forEach((block) => {
        gsap.fromTo(
          block.querySelectorAll('.ab-word'),
          { opacity: 0.12 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.5,
            scrollTrigger: { trigger: block, start: 'top 80%', end: 'bottom 50%', scrub: true },
          },
        )
      })

      q('.ab-rise').forEach((el) => {
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        })
      })

      q('.ab-scale').forEach((el) => {
        gsap.fromTo(
          el,
          { scale: 0.94 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 45%', scrub: true },
          },
        )
      })
    })

    mm.add('(min-width: 900px)', () => {
      gsap.fromTo(
        q('.ab-adv__fill'),
        { scaleX: 0.1 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: q('.ab-adv__list')[0],
            start: 'top 15%',
            end: 'bottom bottom',
            scrub: true,
          },
        },
      )
    })

    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const track = sectorsRef.current
      track.classList.add('is-pinned')
      const sync = ({ progress }) => {
        setActive(Math.min(catalogSectors.length - 1, Math.floor(progress * catalogSectors.length)))
      }
      ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: sync,
        onRefresh: sync,
      })
      return () => {
        track.classList.remove('is-pinned')
        setActive(0)
      }
    })

    let alive = true
    document.fonts?.ready.then(() => alive && ScrollTrigger.refresh())

    return () => {
      alive = false
      mm.revert()
    }
  }, [])

  const goToSector = (index) => {
    const track = sectorsRef.current
    if (!track) return
    const travel = track.offsetHeight - window.innerHeight
    const top =
      track.getBoundingClientRect().top +
      window.scrollY +
      ((index + 0.5) / catalogSectors.length) * travel
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(top)
    else window.scrollTo({ top })
  }

  const openForm = () => {
    setFormOpen(true)
    requestAnimationFrame(() => {
      ScrollTrigger.refresh()
      formRef.current?.querySelector('#name')?.focus({ preventScroll: true })
      const lenis = getLenis()
      if (formRef.current && lenis) {
        lenis.resize()
        lenis.scrollTo(formRef.current, { offset: -140 })
      }
      else formRef.current?.scrollIntoView({ block: 'center' })
    })
  }

  return (
    <div className="ab" ref={rootRef}>
      <section className="ab-hero">
        <img
          className="ab-hero__photo"
          src="/images/about-mission.jpg"
          alt="Nairobi skyline across the lake in Uhuru Park"
          fetchPriority="high"
        />
        <div className="ab-wrap ab-hero__inner">
          <div className="ab-hero__head">
            <Heading as="h1" className="ab-hero__title" text="About us" />
            <div className="ab-hero__brand">
              <Monogram className="ab-hero__mono" />
              <span className="ab-hero__name">Hackstreet Boys Limited</span>
              <span className="ab-hero__line" aria-hidden="true" />
            </div>
          </div>
          <div className="ab-hero__copy">
            <p className="ab-hero__caption">
              is a software company that digitizes the world by putting working software in front
              of the people who need it.
            </p>
            <p>
              We offer ready-made tools for finance, commerce, health, education, operations, and
              events.
            </p>
            <p>
              When nothing off the shelf fits, we build custom software with you, roll it out, and
              support it.
            </p>
          </div>
        </div>
      </section>

      <section className="ab-wrap ab-intro" aria-label="Mission">
        <Reading lines={intro} className="ab-reading--center" />
      </section>

      <section className="ab-wrap ab-block">
        <div className="ab-story ab-scale">
          <div className="ab-bar">
            <span>Why us?</span>
            <span>Hackstreet Boys Limited</span>
          </div>
          <div className="ab-story__grid">
            <div className="ab-story__left">
              <h2>Hackstreet Boys</h2>
              <p>
                is a tech partner for teams and individuals who want their everyday work to run on
                software.
              </p>
              <p>
                We cover the full path: from choosing an app that already works to building a new
                product from scratch.
              </p>
            </div>
            <div className="ab-story__right">
              <p className="ab-caption">
                Buy ready software or build the next one with us. Either way, you get a partner in
                your corner.
              </p>
              <p>
                Our catalog serves SACCOs, investors, traders, patients, law pupils, event
                organisers, and internal teams.
              </p>
              <p>
                Each app does one clear job, so you can see what it is for before you commit.
              </p>
              <SignInGateLink className="ab-btn" to="/products">
                <Roll>Our products</Roll>
              </SignInGateLink>
            </div>
          </div>
          <div className="ab-ticker" aria-hidden="true">
            <div className="ab-ticker__track">
              {[0, 1, 2, 3].map((i) => (
                <span key={i}>{ticker}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="ab-wrap ab-block">
        <Heading className="ab-title--center" text="Our main goals" />
        <ol className="ab-cards">
          {goals.map((goal, i) => (
            <li key={goal.title} className="ab-card ab-goal ab-rise">
              <span className="ab-ghost" aria-hidden="true">
                {pad(i)}
              </span>
              <div>
                <h3>{goal.title}</h3>
                <p>{goal.copy}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="ab-wrap ab-block ab-adv">
        <div className="ab-adv__side">
          <Heading text="Our key advantages" />
          <div className="ab-progress" aria-hidden="true">
            <span className="ab-adv__fill" />
          </div>
        </div>
        <ol className="ab-adv__list">
          {advantages.map((item, i) => (
            <li key={item} className="ab-adv__item">
              <span className="ab-ghost" aria-hidden="true">
                {pad(i)}
              </span>
              <p>{item}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="ab-wrap ab-vision">
        <Heading text="Our vision" />
        <Reading lines={vision} />
      </section>

      <section className="ab-wrap ab-block" aria-label="What we stand for">
        <div className="ab-note ab-scale">
          <Monogram className="ab-note__mono" />
          <p className="ab-note__title">Working software for the people who need it.</p>
        </div>
      </section>

      <section className="ab-wrap ab-block">
        <Heading className="ab-title--center" text="Facts about us" />
        <ul className="ab-cards">
          {facts.map((fact, i) => (
            <li key={i} className="ab-card ab-fact ab-rise">
              <span className="ab-fact__value" aria-hidden="true">
                {fact.value}
              </span>
              <p>{fact.copy}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="ab-sectors"
        ref={sectorsRef}
        style={{ '--ab-count': catalogSectors.length }}
      >
        <div className="ab-wrap ab-sectors__pin">
          <div className="ab-sectors__side">
            <img src="/images/home-close.jpg" alt="" loading="lazy" />
            <Heading text="Our sectors" />
            <SignInGateLink className="ab-btn ab-sectors__all" to="/products">
              <Roll>All products</Roll>
            </SignInGateLink>
            <div className="ab-sectors__nav">
              <div className="ab-progress" aria-hidden="true">
                <span style={{ transform: `scaleX(${(active + 1) / catalogSectors.length})` }} />
              </div>
              <div className="ab-sectors__dots">
                {catalogSectors.map((item, i) => (
                  <button
                    key={item.sector}
                    type="button"
                    aria-label={`Show ${item.sector}`}
                    aria-current={i === active ? 'true' : undefined}
                    onClick={() => goToSector(i)}
                  >
                    {pad(i)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <ol className="ab-sectors__list">
            {catalogSectors.map((item, i) => (
              <li
                key={item.sector}
                className={`ab-sector${i % 2 ? ' is-dark' : ''}${i <= active ? ' is-in' : ''}${
                  i === active ? ' is-active' : ''
                }`}
              >
                <div className="ab-sector__body">
                  <span className="ab-sector__num" aria-hidden="true">
                    {pad(i)}
                  </span>
                  <div>
                    <h3>{item.sector} software</h3>
                    <p>{item.blurb}</p>
                  </div>
                </div>
                <SignInGateLink
                  className="ab-sector__go"
                  to={item.path}
                  aria-label={`View ${item.sector} software`}
                >
                  <span aria-hidden="true">+</span>
                </SignInGateLink>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ab-wrap ab-block">
        <div className="ab-contact ab-scale">
          <div className="ab-bar">
            <span>Collaborate</span>
            <span>Need software? Talk to us!</span>
          </div>
          <Heading text="Build what your team needs." />
          <div className="ab-contact__body">
            <p className="ab-caption">
              Tell us what you want built, rolled out, or supported. We reply from the company
              inbox.
            </p>
            {formOpen ? (
              <div className="ab-contact__form" ref={formRef}>
                <RequestForm
                  submitLabel="Send request"
                  busyLabel="Sending…"
                  successLabel="Request sent."
                  onSubmit={(values) =>
                    sendCollabRequest({
                      intent: 'A service we can build',
                      target: values.target,
                      name: values.name,
                      email: values.email,
                      message: values.message,
                    })
                  }
                  fields={[
                    { name: 'name', label: 'Your name', autoComplete: 'name', maxLength: 120 },
                    { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', maxLength: 254 },
                    { name: 'target', label: 'Service', type: 'select', options: serviceTitles },
                    { name: 'message', label: 'What should we know?', type: 'textarea', maxLength: 4000 },
                  ]}
                />
              </div>
            ) : (
              <button
                type="button"
                className="ab-btn ab-btn--dark"
                aria-expanded="false"
                onClick={openForm}
              >
                <Roll>Leave a request</Roll>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
