import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import AuthModal from '../components/AuthModal'
import GetAppFlow from '../components/checkout/GetAppFlow'
import PhotoStage from '../components/PhotoStage'
import Icon from '../components/app-detail/Icon'
import StarRow from '../components/app-detail/StarRow'
import SuccessCheck from '../components/app-detail/SuccessCheck'
import MediaGallery from '../components/app-detail/MediaGallery'
import '../components/app-detail/app-detail.css'
import { officialName, sectorPath } from '../data/suites'
import { companyEmail } from '../lib/email'
import { formatKsh } from '../lib/api'
import { authErrorMessage, stripAuthErrorFromSearch } from '../auth/authErrors'
import { useSession } from '../context/SessionContext'
import { useEntitlements } from '../hooks/useEntitlements'
import { useApp, useApps } from '../hooks/useApps'
import { getLenis } from '../lib/motion'

const TABS = [
  { id: 'overview', label: 'About' },
  { id: 'faq', label: 'FAQ' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'changelogs', label: 'Changelogs' },
  { id: 'apis', label: 'APIs' },
]

const STAR_LABELS = {
  1: 'Poor',
  2: 'Needs work',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent',
}

const RATINGS_KEY = 'hackstreet-app-ratings'
const LIKES_KEY = 'hackstreet-app-likes'

function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable */
  }
}

function reviewCount(count) {
  return count === 1 ? '1 review' : `${count} reviews`
}

function relatedSuites(suite, allApps) {
  const others = allApps.filter((item) => item.slug !== suite.slug)
  return [
    ...others.filter((item) => item.sector === suite.sector),
    ...others.filter((item) => item.sector !== suite.sector),
  ].slice(0, 4)
}

function suiteFaqs(suite, owned) {
  return [
    { question: `Who is ${suite.name} for?`, answer: `${suite.audience}.` },
    {
      question: `How do I get ${suite.name}?`,
      answer: owned
        ? 'You already own this app. Use Launch to open it anytime.'
        : 'Sign in with Google, select Get App, review your order, and pay with M-Pesa. We provision access and email your receipt.',
    },
    {
      question: `Can ${suite.name} be adapted for my organisation?`,
      answer:
        'Tell us what you need in your request, or reach out through the Collaborate page, and we will discuss it with you.',
    },
  ]
}

function EmptyState({ title, description, action }) {
  return (
    <div className="shiriki-empty shiriki-empty--inline" role="status">
      <h3 className="shiriki-empty__title">{title}</h3>
      <p className="shiriki-empty__desc">{description}</p>
      {action ? (
        <div className="shiriki-empty__actions">
          <button type="button" className="cta-button shiriki-empty__cta" onClick={action.onClick}>
            {action.label}
          </button>
        </div>
      ) : null}
    </div>
  )
}

function Modal({ id, className, cardClassName, label, onClose, onMouseLeave, children }) {
  const cardRef = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const previous = document.activeElement
    const lenis = getLenis()
    lenis?.stop()
    cardRef.current?.focus({ preventScroll: true })
    const onKey = (event) => {
      if (event.key === 'Escape') closeRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lenis?.start()
      previous?.focus?.({ preventScroll: true })
    }
  }, [])

  return (
    <div
      id={id}
      className={className}
      role="presentation"
      style={{ display: 'flex' }}
      onClick={onClose}
      data-lenis-prevent
    >
      <div
        ref={cardRef}
        className={cardClassName}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        style={{ outline: 'none' }}
        onClick={(event) => event.stopPropagation()}
        onMouseLeave={onMouseLeave}
      >
        {children}
      </div>
    </div>
  )
}

function RelatedCard({ suite, liked, onLike }) {
  const navigate = useNavigate()
  const open = () => navigate(`/products/${suite.slug}`)

  return (
    <div
      className="card-v"
      role="link"
      tabIndex={0}
      aria-label={suite.name}
      onClick={open}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          open()
        }
      }}
    >
      <div
        className="card-thumb-wrapper"
        style={{ position: 'relative', width: '100%', display: 'flex', flexDirection: 'column', marginBottom: 16 }}
      >
        <div className="card-thumb" style={{ position: 'relative' }}>
          <img className="media-bitmap" src={suite.cardImage || suite.image} alt="" loading="lazy" />
          <div
            className="card-thumb-overlay"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to bottom, transparent, rgba(0,0,0,0.4))',
            }}
          />
          <button
            type="button"
            className={`card-like${liked ? ' active' : ''}`}
            style={{ zIndex: 3 }}
            onClick={(event) => {
              event.stopPropagation()
              onLike(suite.slug)
            }}
            aria-label={liked ? `Unlike ${suite.name}` : `Like ${suite.name}`}
            aria-pressed={liked}
          >
            <Icon name={liked ? 'heart-solid' : 'heart'} />
          </button>
        </div>
      </div>
      <div className="card-info-main">
        <img className="card-icon-small media-bitmap" src={suite.logo} alt="" width={40} height={40} />
        <div className="card-text-block">
          <div className="card-title-row">
            <div className="card-title">{suite.name}</div>
          </div>
          <div className="card-category">{suite.sector}</div>
        </div>
      </div>
    </div>
  )
}

function AppDetail({ suite, allApps }) {
  const navigate = useNavigate()
  const { owns, launchUrl, reload: reloadEntitlements } = useEntitlements()
  const owned = owns(suite.slug)
  const launch = launchUrl(suite.slug) || suite.launchUrl
  const [tab, setTab] = useState('overview')
  const [openFaq, setOpenFaq] = useState(null)
  const [modal, setModal] = useState(null)
  const [rating, setRating] = useState(() => readStore(RATINGS_KEY, {})[suite.slug] ?? null)
  const [likes, setLikes] = useState(() => readStore(LIKES_KEY, []))
  const [score, setScore] = useState(0)
  const [hoverScore, setHoverScore] = useState(0)
  const [comment, setComment] = useState('')
  const [question, setQuestion] = useState('')
  const [questionError, setQuestionError] = useState('')
  const [questionSent, setQuestionSent] = useState(false)
  const [copied, setCopied] = useState(false)

  const ratingValue = rating?.score || 0
  const ratingCount = rating ? 1 : 0
  const faqs = suiteFaqs(suite, owned)
  const related = relatedSuites(suite, allApps)
  const shareUrl = window.location.href
  const gallery = [
    { src: suite.image, alt: suite.alt },
    { src: suite.cardImage, alt: suite.cardAlt },
  ].filter((item, i, all) => item.src && all.findIndex((other) => other.src === item.src) === i)
  const tags = [suite.sector, suite.aliases?.[0]].filter(Boolean)
  const closeModal = () => setModal(null)

  const openGetApp = () => setModal('buy')

  useEffect(() => {
    if (modal !== 'thanks') return undefined
    const timer = window.setTimeout(() => setModal(null), 3000)
    return () => window.clearTimeout(timer)
  }, [modal])

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(sectorPath(suite.sector))
  }

  const openRating = (initial) => {
    setScore(initial ?? rating?.score ?? 0)
    setComment(rating?.comment || '')
    setHoverScore(0)
    setModal('rating')
  }

  const submitRating = () => {
    if (!score) return
    const next = { score, comment: comment.trim(), date: new Date().toISOString() }
    writeStore(RATINGS_KEY, { ...readStore(RATINGS_KEY, {}), [suite.slug]: next })
    setRating(next)
    setModal('thanks')
  }

  const toggleLike = (slug) => {
    const next = likes.includes(slug) ? likes.filter((item) => item !== slug) : [...likes, slug]
    setLikes(next)
    writeStore(LIKES_KEY, next)
  }

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: suite.name, text: suite.description, url: shareUrl })
        return
      } catch {
        /* fall back to the share dialog */
      }
    }
    setModal('share')
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
    } catch {
      /* clipboard unavailable */
    }
  }

  const sendQuestion = () => {
    const text = question.trim()
    if (text.length < 5) {
      setQuestionError('Please enter a valid question.')
      return
    }
    setQuestionError('')
    const subject = encodeURIComponent(`Question about ${suite.name}`)
    window.location.href = `mailto:${companyEmail}?subject=${subject}&body=${encodeURIComponent(text)}`
    setQuestion('')
    setQuestionSent(true)
  }

  const displayScore = hoverScore || score
  const socials = [
    {
      label: 'WhatsApp',
      icon: 'whatsapp',
      color: '#25D366',
      href: `https://wa.me/?text=${encodeURIComponent(`${suite.name} ${shareUrl}`)}`,
    },
    {
      label: 'X',
      icon: 'x-twitter',
      color: '#000',
      href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(suite.name)}`,
    },
    {
      label: 'Facebook',
      icon: 'facebook-f',
      color: '#1877F2',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    },
  ]

  return (
    <div id="app-content" className="app-detail-module">
      <div className="container app-detail-wrapper">
        <header className="app-header" style={{ border: 'none', marginBottom: 20 }}>
          <div className="back-btn-container">
            <button type="button" className="back-link" aria-label="Back" title="Back" onClick={goBack}>
              <Icon name="chevron-left" />
            </button>
          </div>
          <h1>{suite.name}</h1>
          <div className="share-btn-container">
            <button
              type="button"
              className="share-btn-circle"
              aria-label="Share"
              title="Share this app"
              onClick={() => void share()}
            >
              <Icon name="share" />
            </button>
          </div>
          <div className="rating-container">
            <button
              type="button"
              id="app-rating-stars"
              aria-label="Rate this app"
              onClick={() => openRating(ratingValue || undefined)}
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            >
              <StarRow value={ratingValue} className="app-header-star-row" />
            </button>
            {ratingCount > 0 ? (
              <span className="rating-count" id="app-rating-count">
                ({reviewCount(ratingCount)})
              </span>
            ) : null}
          </div>
        </header>

        <div className="app-main-layout">
          <div className="app-left-col">
            <MediaGallery items={gallery} />

            <nav
              className="app-nav"
              aria-label="App details"
              style={{ marginBottom: 30, borderBottom: '1px solid var(--border-light)' }}
            >
              {TABS.map(({ id, label }) => (
                <a
                  key={id}
                  href={`#tab-${id}`}
                  className={`nav-tab${tab === id ? ' active' : ''}`}
                  aria-current={tab === id ? 'true' : undefined}
                  onClick={(event) => {
                    event.preventDefault()
                    setTab(id)
                  }}
                >
                  {label}
                </a>
              ))}
            </nav>

            {tab === 'overview' ? (
              <div id="tab-overview" className="tab-content active">
                <div className="app-description" style={{ marginBottom: 30 }}>
                  <div className="rich-text-body">
                    <p>{suite.job}</p>
                    <p>{suite.description}</p>
                    {suite.brandName ? (
                      <p>
                        <strong>Official product name:</strong> {officialName(suite)}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="rich-content-section" style={{ marginBottom: 40 }}>
                  <h3>App features</h3>
                  <ul className="app-features-list">
                    {suite.does.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="system-requirements" style={{ marginTop: 30 }}>
                  <div
                    className="bb-requirements-content"
                    style={{ fontSize: 'var(--text-body)', lineHeight: 1.6, color: '#d1d5db' }}
                  >
                    <p>
                      <strong>Built for:</strong> {suite.audience}
                      <br />
                      <strong>Sector:</strong> {suite.sector}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {tab === 'faq' ? (
              <div id="tab-faq" className="tab-content active">
                <div className="faq-list">
                  {faqs.map((faq, i) => {
                    const toggle = () => setOpenFaq((current) => (current === i ? null : i))
                    return (
                      <div key={faq.question} className={`faq-item${openFaq === i ? ' active' : ''}`}>
                        <div
                          className="faq-question"
                          role="button"
                          tabIndex={0}
                          aria-expanded={openFaq === i}
                          onClick={toggle}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              toggle()
                            }
                          }}
                        >
                          {faq.question}
                          <Icon name="chevron-down" />
                        </div>
                        <div className="faq-answer">
                          <div className="faq-answer-content">
                            <div className="rich-text-body">{faq.answer}</div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="ask-question-section">
                  <div className="ask-form-grid">
                    <textarea
                      id="faq-msg"
                      className="faq-input form-full"
                      style={{ minHeight: 120 }}
                      placeholder="What would you like to know?"
                      aria-label="Your question"
                      value={question}
                      onChange={(event) => setQuestion(event.target.value)}
                      disabled={questionSent}
                    />
                    {!questionSent ? (
                      <button type="button" className="btn-submit-faq" onClick={sendQuestion}>
                        Send Question
                      </button>
                    ) : null}
                  </div>
                  {questionError ? (
                    <div className="faq-error" role="alert">
                      {questionError}
                    </div>
                  ) : null}
                  {questionSent ? (
                    <div className="faq-success" role="status" style={{ display: 'block' }}>
                      <Icon name="check-circle" /> Your question is ready in your email app. Send it
                      from there and we&apos;ll reply.
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {tab === 'reviews' ? (
              <div id="tab-reviews" className="tab-content active">
                <div className="reviews-list">
                  {rating?.comment ? (
                    <div className="review-item">
                      <div className="review-header">
                        <div className="reviewer-info">
                          <div className="reviewer-avatar">Y</div>
                          <div>
                            <div className="reviewer-name">You</div>
                            <div className="review-date">
                              {new Date(rating.date).toLocaleDateString('en-US')}
                            </div>
                          </div>
                        </div>
                        <div className="review-rating">
                          <StarRow value={rating.score} size="0.85rem" />
                        </div>
                      </div>
                      <div className="review-comment">&ldquo;{rating.comment}&rdquo;</div>
                    </div>
                  ) : (
                    <EmptyState
                      title="No written reviews yet"
                      description="Be the first to share how this app works for you."
                      action={{ label: 'Write a review', onClick: () => openRating() }}
                    />
                  )}
                </div>
              </div>
            ) : null}

            {tab === 'changelogs' ? (
              <div id="tab-changelogs" className="tab-content active">
                <div id="changelogs-tab-container" className="changelog-timeline">
                  <EmptyState
                    title="No release history yet"
                    description="Changelogs will appear here when the publisher ships updates."
                  />
                </div>
              </div>
            ) : null}

            {tab === 'apis' ? (
              <div id="tab-apis" className="tab-content active">
                <div
                  id="apis-tab-container"
                  className="apis-list"
                  style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
                >
                  <EmptyState
                    title="No APIs listed"
                    description="This application has not published API documentation yet."
                  />
                </div>
              </div>
            ) : null}
          </div>

          <aside className="app-sidebar">
            <div className="buy-box">
              <div className={`bb-price-badge${suite.priceKsh != null ? ' is-paid' : ''}`}>
                {owned ? 'OWNED' : formatKsh(suite.priceKsh)}
              </div>
              <div className="bb-logo-wrap">
                <img src={suite.logo} alt={suite.name} />
              </div>
              <div className="bb-app-name">{suite.name}</div>
              {suite.brandName && suite.brandName !== suite.name ? (
                <div className="bb-app-brand">{officialName(suite)}</div>
              ) : null}
              <div className="bb-vendor">
                by{' '}
                <Link to="/about" title="About Hackstreet Boys">
                  Hackstreet Boys
                </Link>
              </div>
              <div className="bb-rating">
                <div className="bb-rating-row">
                  <StarRow value={ratingValue} interactive className="bb-star-row" onSelect={openRating} />
                  <span className="bb-rating-text" id="buy-box-rating-text">
                    ({reviewCount(ratingCount)})
                  </span>
                </div>
              </div>
              <p className="bb-subtext">
                {owned
                  ? 'You have access to this app.'
                  : suite.priceKsh != null
                    ? 'Pay with M-Pesa after you sign in with Google.'
                    : 'Contact us for pricing on this app.'}
              </p>
              {owned && launch ? (
                <a className="btn-buy-now btn-launch" href={launch} target="_blank" rel="noreferrer">
                  Launch
                </a>
              ) : (
                <button type="button" className="btn-buy-now" onClick={openGetApp}>
                  Get App
                </button>
              )}
              <div className="secondary-actions" style={{ marginTop: 12, display: 'grid', gap: 8 }} />
              <div className="bb-tags" style={{ marginBottom: 5 }}>
                {tags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>
              <div className="bb-requirements-compliance">
                <div className="bb-compliance-links">
                  <Link to="/about">
                    About <Icon name="external-link-alt" style={{ fontSize: 'var(--text-meta)' }} />
                  </Link>
                  <Link to="/collaborate">
                    Collaborate <Icon name="external-link-alt" style={{ fontSize: 'var(--text-meta)' }} />
                  </Link>
                  <a href={`mailto:${companyEmail}`}>
                    Contact <Icon name="external-link-alt" style={{ fontSize: 'var(--text-meta)' }} />
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {related.length ? (
          <div
            className="related-apps-container page-row"
            style={{
              marginTop: 'var(--section-gap, 24px)',
              paddingTop: 'var(--section-gap, 24px)',
              borderTop: '1px solid var(--border-light)',
              width: '100%',
            }}
          >
            <div className="row-header">
              <div className="row-title-group">
                <div className="row-title">Related Apps</div>
              </div>
            </div>
            <div id="related-apps-row" className="related-apps-grid cards-row">
              {related.map((item) => (
                <RelatedCard
                  key={item.slug}
                  suite={item}
                  liked={likes.includes(item.slug)}
                  onLike={toggleLike}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {modal === 'buy' ? (
        <GetAppFlow
          app={suite}
          onClose={closeModal}
          onPaid={() => void reloadEntitlements()}
        />
      ) : null}

      {modal === 'share' ? (
        <Modal
          key="share"
          id="share-modal-overlay"
          className="share-modal-overlay active"
          cardClassName="share-modal-content"
          label={`Share ${suite.name}`}
          onClose={closeModal}
        >
          <div className="share-header">
            <h3>Share {suite.name}</h3>
            <button type="button" className="share-close-btn" onClick={closeModal} aria-label="Close">
              <Icon name="times" />
            </button>
          </div>
          <div className="share-social-grid">
            {socials.map((social) => (
              <a key={social.label} className="share-social-item" href={social.href} target="_blank" rel="noreferrer">
                <div className="social-icon-circle" style={{ background: social.color }}>
                  <Icon name={social.icon} />
                </div>
                <span>{social.label}</span>
              </a>
            ))}
            <button
              type="button"
              className="share-social-item"
              onClick={() => void copyLink()}
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <div className="social-icon-circle" style={{ background: '#6c5ce7' }}>
                <Icon name="link" />
              </div>
              <span>{copied ? 'Copied!' : 'Copy link'}</span>
            </button>
          </div>
          <div className="share-link-box">
            <input className="share-url" readOnly value={shareUrl} aria-label="Share URL" />
            <button
              type="button"
              className={`copy-link-btn${copied ? ' copied' : ''}`}
              onClick={() => void copyLink()}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </Modal>
      ) : null}

      {modal === 'rating' ? (
        <Modal
          key="rating"
          id="rating-modal"
          className="rating-modal-overlay"
          cardClassName="rating-modal-card"
          label={rating ? 'Update your review' : 'Leave a Review'}
          onClose={closeModal}
          onMouseLeave={() => setHoverScore(0)}
        >
          <button type="button" className="rating-modal-close" aria-label="Close" onClick={closeModal}>
            &times;
          </button>
          <h2 className="rating-modal-title">{rating ? 'Update your review' : 'Leave a Review'}</h2>
          <p className="rating-modal-sub">How was your experience?</p>
          <div id="modal-star-picker">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={`modal-star-btn${n <= displayScore ? ' lit' : ''}`}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onMouseEnter={() => setHoverScore(n)}
                onClick={() => setScore(n)}
              >
                <Icon name="star" />
              </button>
            ))}
          </div>
          <div id="modal-star-label">{displayScore ? STAR_LABELS[displayScore] : 'Tap a star to rate'}</div>
          <textarea
            id="modal-rating-reason"
            className={`rating-modal-textarea${score ? '' : ' is-hidden'}`}
            maxLength={1000}
            placeholder="Optional message..."
            aria-label="Review message"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <button
            type="button"
            id="modal-submit-btn"
            className="btn-submit-rating-modal"
            disabled={!score}
            onClick={submitRating}
          >
            {rating ? 'Update Rating' : 'Submit Rating'}
          </button>
        </Modal>
      ) : null}

      {modal === 'thanks' ? (
        <Modal
          key="thanks"
          id="rating-thankyou-modal"
          className="rating-modal-overlay"
          cardClassName="rating-thankyou-card"
          label="Thank you for the review"
          onClose={closeModal}
        >
          <SuccessCheck />
          <h3>Thank you for the review!</h3>
          <p>Your review is saved on this device.</p>
        </Modal>
      ) : null}
    </div>
  )
}

export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { app: suite, loading } = useApp(slug)
  const { apps: allApps } = useApps()
  const { signedIn, loading: sessionLoading } = useSession()
  const productPath = `/products/${slug}`
  const [authError, setAuthError] = useState('')
  const authErrorCode = searchParams.get('auth_error')

  useEffect(() => {
    if (!authErrorCode) return
    setAuthError(authErrorMessage(authErrorCode))
    setSearchParams(stripAuthErrorFromSearch(searchParams), { replace: true })
  }, [authErrorCode, searchParams, setSearchParams])

  if (loading || sessionLoading) {
    return (
      <section className="page-panel">
        <p>Loading…</p>
      </section>
    )
  }

  if (!suite) {
    return (
      <section className="page-panel">
        <h1>That software is not in the catalog.</h1>
        <Link className="text-link" to="/products">
          Back to products
        </Link>
      </section>
    )
  }

  const leaveApp = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate(sectorPath(suite.sector))
  }

  return (
    <>
      <PhotoStage images={[{ src: suite.image, alt: suite.alt }]} active={0} />
      <div className={`app-detail-shell${signedIn ? '' : ' is-auth-locked'}`} {...(!signedIn ? { inert: true } : {})}>
        <AppDetail key={suite.slug} suite={suite} allApps={allApps} />
      </div>
      {!signedIn ? (
        <AuthModal nextPath={productPath} error={authError} onBack={leaveApp} />
      ) : null}
    </>
  )
}
