import { useEffect, useState } from 'react'
import RollingReviews from './components/RollingReviews'
import EyeTracker from './components/EyeTracker'
import { TypeLine } from './components/HeroType'
import { useHeroTyping } from './hooks/useHeroTyping'
import { usePage } from './hooks/usePage'

const HERO_LEDE =
  'Future-ready software, products, and cloud — custom-built to elevate your brand, drive growth, and adapt as you scale.'

const HERO_LINES = [
  { id: 'brand1', text: 'Hackstreet', ms: 92, pause: 120 },
  { id: 'brand2', text: 'Limited', ms: 92, pause: 200 },
  { id: 'tag1', text: 'Design.Develop.', ms: 76, pause: 110 },
  { id: 'tag2', text: 'Deliver.', ms: 76, pause: 220 },
  { id: 'lede', text: HERO_LEDE, ms: 32, pause: 140 },
]

const TITLES = {
  '/': 'Hackstreet Boys Limited',
  '/expertise': 'Expertise · Hackstreet Boys Limited',
  '/work': 'Work · Hackstreet Boys Limited',
  '/reviews': 'Reviews · Hackstreet Boys Limited',
  '/about': 'About · Hackstreet Boys Limited',
  '/contact': 'Contact · Hackstreet Boys Limited',
}

function Arrow({ className = '' }) {
  return (
    <span className={`arrow ${className}`} aria-hidden="true">
      ↗
    </span>
  )
}

function ScrollArrow({ className = '' }) {
  return (
    <span className={`scroll-arrow ${className}`} aria-hidden="true">
      ↓
    </span>
  )
}

function PageLink({ to, navigate, className, onClick, children, ...rest }) {
  return (
    <a
      href={to}
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
          return
        }
        event.preventDefault()
        navigate(to)
        onClick?.(event)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}

function SiteHeader({ path, navigate, menuOpen, setMenuOpen, closeMenu }) {

  const link = (to, label) => (
    <PageLink
      to={to}
      navigate={navigate}
      className={path === to ? 'is-active' : undefined}
      aria-current={path === to ? 'page' : undefined}
    >
      {label}
    </PageLink>
  )

  return (
    <>
      <header className="nav">
        <PageLink className="wordmark" to="/" navigate={navigate} onClick={closeMenu}>
          <span className="wordmark__mark">h/b</span>
          <span className="wordmark__text">
            <span>HACKSTREET</span>
            <span>BOYS LIMITED</span>
          </span>
        </PageLink>
        <nav className="nav__links" aria-label="Primary">
          {link('/expertise', 'Expertise')}
          {link('/work', 'Work')}
          {link('/reviews', 'Reviews')}
          {link('/about', 'About')}
          {link('/contact', 'Contact')}
        </nav>
        <PageLink className="btn btn--outline nav__talk" to="/contact" navigate={navigate}>
          Let’s talk
          <Arrow />
        </PageLink>
        <button
          type="button"
          className="nav__menu-btn"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className={menuOpen ? 'is-open' : undefined} />
        </button>
      </header>

      <div
        id="mobile-menu"
        className={`mobile-menu ${menuOpen ? 'is-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <nav className="mobile-menu__nav" aria-label="Mobile">
          <PageLink
            to="/"
            navigate={navigate}
            onClick={closeMenu}
            className={path === '/' ? 'is-active' : undefined}
            aria-current={path === '/' ? 'page' : undefined}
          >
            Home
          </PageLink>
          <PageLink
            to="/expertise"
            navigate={navigate}
            onClick={closeMenu}
            className={path === '/expertise' ? 'is-active' : undefined}
            aria-current={path === '/expertise' ? 'page' : undefined}
          >
            Expertise
          </PageLink>
          <PageLink
            to="/work"
            navigate={navigate}
            onClick={closeMenu}
            className={path === '/work' ? 'is-active' : undefined}
            aria-current={path === '/work' ? 'page' : undefined}
          >
            Work
          </PageLink>
          <PageLink
            to="/reviews"
            navigate={navigate}
            onClick={closeMenu}
            className={path === '/reviews' ? 'is-active' : undefined}
            aria-current={path === '/reviews' ? 'page' : undefined}
          >
            Reviews
          </PageLink>
          <PageLink
            to="/about"
            navigate={navigate}
            onClick={closeMenu}
            className={path === '/about' ? 'is-active' : undefined}
            aria-current={path === '/about' ? 'page' : undefined}
          >
            About
          </PageLink>
          <PageLink
            to="/contact"
            navigate={navigate}
            onClick={closeMenu}
            className={path === '/contact' ? 'is-active' : undefined}
            aria-current={path === '/contact' ? 'page' : undefined}
          >
            Contact
          </PageLink>
          <PageLink
            className="btn btn--gold mobile-menu__cta"
            to="/contact"
            navigate={navigate}
            onClick={closeMenu}
          >
            Let’s talk
            <Arrow />
          </PageLink>
        </nav>
      </div>
    </>
  )
}

function SiteFooter({ navigate }) {
  return (
    <footer className="footer">
      <div className="footer__top">
        <strong>Hackstreet Boys Limited</strong>
        <nav className="footer__links" aria-label="Footer">
          <PageLink to="/expertise" navigate={navigate}>
            Expertise
          </PageLink>
          <PageLink to="/work" navigate={navigate}>
            Selected work
          </PageLink>
          <PageLink to="/reviews" navigate={navigate}>
            Reviews
          </PageLink>
          <PageLink to="/about" navigate={navigate}>
            About us
          </PageLink>
          <PageLink to="/" navigate={navigate}>
            Back to top ↑
          </PageLink>
        </nav>
      </div>
      <div className="footer__bottom">
        <p className="footer__legal">© 2026 Hackstreet Boys Limited. All rights reserved.</p>
        <div className="footer__socials" aria-label="Social links">
          <a
            href="https://www.instagram.com/_.hackstreetboys"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect
                x="3"
                y="3"
                width="18"
                height="18"
                rx="5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" />
            </svg>
          </a>
          <a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3.5 4.5h4.2l4.1 5.7L16.8 4.5H20.5l-6.3 7.3 6.6 7.7h-4.2l-4.5-6.1-5.1 6.1H3.5l6.7-7.7L3.5 4.5Z"
                fill="currentColor"
              />
            </svg>
          </a>
          <a
            href="https://github.com/hackstreetboysltd"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 2.5c-5.2 0-9.5 4.3-9.5 9.5 0 4.2 2.7 7.8 6.5 9 .5.1.7-.2.7-.5v-1.8c-2.6.6-3.2-1.1-3.2-1.1-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .8.1-.7.4-1.1.7-1.4-2.1-.2-4.3-1.1-4.3-4.7 0-1 .4-1.9 1-2.6-.1-.2-.4-1.2.1-2.5 0 0 .8-.3 2.7 1a9.3 9.3 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.6 1 2.6 0 3.6-2.2 4.5-4.3 4.7.4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5 3.8-1.2 6.5-4.8 6.5-9 0-5.2-4.3-9.5-9.5-9.5Z"
                fill="currentColor"
              />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  )
}

function HomePage({ navigate, menuOpen, setMenuOpen, closeMenu }) {
  const typed = useHeroTyping(HERO_LINES)

  return (
    <section className="landing" id="top">
      <svg
        className="landing__waves landing__waves--tl"
        viewBox="0 0 520 400"
        preserveAspectRatio="xMinYMin meet"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
          <path d="M-40 225 C30 245 70 255 110 235 C155 210 175 165 210 140 C255 105 295 95 350 55 C395 25 440 -10 500 -40" />
          <path d="M-40 262 C40 282 90 290 135 268 C185 240 210 190 250 160 C300 120 345 110 405 65 C455 30 505 -10 575 -40" />
          <path d="M-40 298 C50 318 110 325 160 300 C215 270 245 215 290 180 C345 135 395 125 460 75 C515 35 570 -10 650 -40" />
        </g>
      </svg>
      <svg
        className="landing__waves landing__waves--br"
        viewBox="0 0 520 400"
        preserveAspectRatio="xMinYMin meet"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
          <path d="M-40 225 C30 245 70 255 110 235 C155 210 175 165 210 140 C255 105 295 95 350 55 C395 25 440 -10 500 -40" />
          <path d="M-40 262 C40 282 90 290 135 268 C185 240 210 190 250 160 C300 120 345 110 405 65 C455 30 505 -10 575 -40" />
          <path d="M-40 298 C50 318 110 325 160 300 C215 270 245 215 290 180 C345 135 395 125 460 75 C515 35 570 -10 650 -40" />
        </g>
      </svg>
      <SiteHeader
        path="/"
        navigate={navigate}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        closeMenu={closeMenu}
      />

      <div className="hero">
        <div className="hero__center">
          <h1 className="hero__brand">
            <span className="hero__sr-only">Hackstreet Limited</span>
            <TypeLine text="Hackstreet" shown={typed.shown('brand1')} caret={typed.caret('brand1')} />
            <TypeLine text="Limited" shown={typed.shown('brand2')} caret={typed.caret('brand2')} />
          </h1>
          <p className="hero__tagline" aria-label="Design. Develop. Deliver.">
            <TypeLine
              className="hero__tagline-row"
              text="Design.Develop."
              shown={typed.shown('tag1')}
              caret={typed.caret('tag1')}
            />
            <TypeLine
              className="hero__tagline-row"
              text="Deliver."
              shown={typed.shown('tag2')}
              caret={typed.caret('tag2')}
            />
          </p>
          <p className="hero__lede">
            <span className="hero__sr-only">{HERO_LEDE}</span>
            <TypeLine text={HERO_LEDE} shown={typed.shown('lede')} caret={typed.caret('lede')} />
          </p>
          <PageLink
            className={`hero__cta${typed.done ? ' is-ready' : ''}`}
            to="/work"
            navigate={navigate}
          >
            <span className="hero__cta-icon hero__cta-icon--start" aria-hidden="true">
              <span className="hero__cta-arrow">→</span>
            </span>
            <span className="hero__cta-label">Explore our work</span>
            <span className="hero__cta-icon hero__cta-icon--end" aria-hidden="true">
              <span className="hero__cta-arrow">→</span>
            </span>
          </PageLink>
        </div>

        <div className="hero__rail">
          <PageLink className="hero__rail-link" to="/work" navigate={navigate}>
            See portfolio
          </PageLink>
          <PageLink
            className="hero__rail-link hero__rail-link--scroll"
            to="/expertise"
            navigate={navigate}
          >
            Scroll down
            <ScrollArrow />
          </PageLink>
        </div>
      </div>

      <div className="landing__tracker">
        <EyeTracker size={88} within="#top" />
      </div>
    </section>
  )
}

function ExpertisePage() {
  return (
    <section className="expertise" id="expertise">
      <div className="expertise__intro">
        <p className="label label--green">01 / EXPERTISE</p>
        <h2>Built for what’s next.</h2>
      </div>
      <div className="service-grid">
        <article className="service-card service-card--blue">
          <div className="service-visual">
            <img src="/assets/hero-browser.svg" alt="" width="160" height="116" />
          </div>
          <h3>Custom software</h3>
          <p>
            Platforms and integrations,
            <br />
            built for your business.
          </p>
        </article>
        <article className="service-card service-card--green">
          <div className="service-visual">
            <img src="/assets/hero-mobile.svg" alt="" width="56" height="100" />
          </div>
          <h3>Digital products</h3>
          <p>
            Thoughtful experiences,
            <br />
            from idea to launch.
          </p>
        </article>
        <article className="service-card service-card--tan">
          <div className="service-visual">
            <img src="/assets/hero-database.svg" alt="" width="88" height="64" />
          </div>
          <h3>Cloud &amp; scale</h3>
          <p>
            Reliable infrastructure,
            <br />
            ready to grow.
          </p>
        </article>
      </div>
    </section>
  )
}

function WorkPage() {
  return (
    <section className="work" id="work">
      <div className="section-heading">
        <div>
          <p className="label label--gold">02 / SELECTED CONCEPTS</p>
          <h2>Selected concepts.</h2>
        </div>
        <p className="section-aside">Illustrative concepts and client work</p>
      </div>

      <article className="project project--meridian">
        <img
          className="meridian__shot"
          src="/assets/meridian-dashboard.png"
          alt="Mo-Shakers savings platform dashboard"
        />
        <div className="project__caption">
          <div>
            <h4>Mo-Shakers</h4>
            <p className="meta">SAVINGS PLATFORM</p>
          </div>
          <span className="project__index">01 &nbsp;↗</span>
        </div>
      </article>

      <div className="project-grid">
        <article className="project">
          <div className="preview preview--flow">
            <div className="preview__label">
              <span>FLOWPAY / FINTECH</span>
              <Arrow />
            </div>
            <div className="mini-app">
              <div className="mini-app__header">
                <strong className="brand-flow">flowpay.</strong>
                <span>Overview &nbsp;&nbsp; Transactions</span>
              </div>
              <h3>Your money, in the clear.</h3>
              <div className="balance">
                <span>Available balance</span>
                <div className="balance__row">
                  <strong>$48,250.00</strong>
                  <button type="button">Send money ↗</button>
                </div>
              </div>
              <p className="mini-app__subhead">Recent transactions</p>
              <div className="txn">
                <div>
                  <strong>Acme Studio</strong>
                  <span>Invoice payment</span>
                </div>
                <em>+$2,400.00</em>
              </div>
              <div className="txn">
                <div>
                  <strong>Cloud services</strong>
                  <span>Monthly subscription</span>
                </div>
                <em>−$128.00</em>
              </div>
            </div>
          </div>
          <div className="project__caption project__caption--stack">
            <h4>Flowpay</h4>
            <p className="meta">FINANCE APPLICATION</p>
          </div>
        </article>

        <article className="project">
          <div className="preview preview--relay">
            <div className="preview__label">
              <span>RELAY / CUSTOMER EXPERIENCE</span>
              <Arrow />
            </div>
            <div className="mini-app">
              <div className="mini-app__header">
                <strong className="brand-relay">relay</strong>
                <span>Home &nbsp;&nbsp; Requests &nbsp;&nbsp; Documents</span>
              </div>
              <h3>Hello, Alex.</h3>
              <p className="mini-app__lede">Everything you need. All in one place.</p>
              <div className="progress-card">
                <div className="progress-card__top">
                  <strong>Your website redesign</strong>
                  <span>Phase 3 of 4</span>
                </div>
                <div className="progress-track">
                  <div className="progress-track__fill" />
                </div>
                <p>Development is looking good.</p>
              </div>
              <div className="doc-row">
                <strong>Brand guidelines.pdf</strong>
                <span>Ready to download ↗</span>
              </div>
              <div className="doc-row">
                <strong>Homepage design</strong>
                <span>Awaiting your review ↗</span>
              </div>
            </div>
          </div>
          <div className="project__caption project__caption--stack">
            <h4>Relay</h4>
            <p className="meta">CUSTOMER PORTAL</p>
          </div>
        </article>
      </div>
    </section>
  )
}

function ReviewsPage() {
  return (
    <section className="reviews" id="reviews">
      <div className="section-heading reviews__heading">
        <div>
          <p className="label label--gold">03 / REVIEWS</p>
          <h2>What partners say.</h2>
        </div>
        <p className="section-aside">Rolling notes from clients we’ve shipped with</p>
      </div>
      <RollingReviews />
      <ul className="reviews__sr-only">
        <li>
          Amara Okonkwo, COO at Meridian Savings — Hackstreet rebuilt our platform in weeks —
          clean, fast, and ready to scale.
        </li>
        <li>Jordan Ellis, Founder at Flowpay — They treat product and engineering as one craft.</li>
        <li>
          Priya Raman, CTO at Relay — From first workshop to production cloud, the team stayed
          sharp and accountable.
        </li>
        <li>
          Marcus Chen, Head of Product at Northline — Rare partner who understands brand, UX, and
          infrastructure.
        </li>
        <li>Sofia Martins, VP Digital at Atlas Retail — Delivery was calm under pressure.</li>
        <li>
          David Njoroge, Managing Partner at Mo-Shakers — The dashboard work alone paid for itself.
        </li>
        <li>
          Elena Vogt, Engineering Lead at Cobalt — Thoughtful process, senior taste, and maintainable
          code.
        </li>
        <li>
          James Adeyemi, CEO at Harbor &amp; Co. — They elevated our brand without slowing the
          business.
        </li>
      </ul>
    </section>
  )
}

function AboutPage() {
  return (
    <section className="about" id="about">
      <div className="about__columns">
        <div>
          <p className="label label--gold">04 / ABOUT</p>
          <h2>
            Small team.
            <br />
            Serious craft.
          </h2>
        </div>
        <p className="about__copy">
          An independent team of designers and engineers.
          <br />
          Your partner from first idea to launch.
        </p>
      </div>
    </section>
  )
}

function ContactPage() {
  return (
    <section className="contact" id="contact">
      <p className="label label--contact">05 / CONTACT</p>
      <div className="contact__row">
        <h2>
          Let’s build
          <br />
          what’s next.
        </h2>
        <a className="btn btn--navy" href="mailto:hello@hackstreetboys.com">
          Start a conversation
          <Arrow />
        </a>
      </div>
    </section>
  )
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [path, navigate] = usePage()
  const isHome = path === '/'

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
    return () => document.body.classList.remove('menu-open')
  }, [menuOpen])

  useEffect(() => {
    document.title = TITLES[path] || TITLES['/']
    setMenuOpen(false)
  }, [path])

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className={`page ${isHome ? 'page--home' : 'page--inner'} ${menuOpen ? 'page--menu-open' : ''}`}>
      {isHome ? (
        <>
          <HomePage
            navigate={navigate}
            menuOpen={menuOpen}
            setMenuOpen={setMenuOpen}
            closeMenu={closeMenu}
          />
          <SiteFooter navigate={navigate} />
        </>
      ) : (
        <>
          <SiteHeader
            path={path}
            navigate={navigate}
            menuOpen={menuOpen}
            setMenuOpen={setMenuOpen}
            closeMenu={closeMenu}
          />
          <main className="page__main">
            {path === '/expertise' ? <ExpertisePage /> : null}
            {path === '/work' ? <WorkPage /> : null}
            {path === '/reviews' ? <ReviewsPage /> : null}
            {path === '/about' ? <AboutPage /> : null}
            {path === '/contact' ? <ContactPage /> : null}
          </main>
          <SiteFooter navigate={navigate} />
        </>
      )}
    </div>
  )
}
