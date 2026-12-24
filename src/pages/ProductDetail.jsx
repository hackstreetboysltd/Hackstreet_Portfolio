import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import RequestForm from '../components/RequestForm'
import PhotoStage from '../components/PhotoStage'
import { getSuite, sectorPath } from '../data/suites'
import { sendBuyRequest } from '../lib/email'

export default function ProductDetail() {
  const { slug } = useParams()
  const suite = getSuite(slug)
  const [buyOpen, setBuyOpen] = useState(false)
  const detailRef = useRef(null)
  const buyRef = useRef(null)

  const openBuy = () => {
    setBuyOpen(true)
    requestAnimationFrame(() => {
      buyRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
        block: 'start',
      })
    })
  }

  useEffect(() => {
    const root = detailRef.current
    if (!root || !suite) return undefined

    const items = [...root.querySelectorAll('[data-reveal]')]
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach((item) => item.classList.add('is-in'))
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('is-in')
        })
      },
      { threshold: 0.35 },
    )

    items.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [suite])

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

  return (
    <>
      <PhotoStage images={[{ src: suite.image, alt: suite.alt }]} active={0} />
      <header className="detail-hero">
        <Link className="text-link" to={sectorPath(suite.sector)}>
          ← {suite.sector}
        </Link>
        <img className="app-logo app-logo--detail" src={suite.logo} alt="" />
        <p className="label">{suite.audience}</p>
        <h1>{suite.name}</h1>
        <p>{suite.job}</p>
      </header>
      <section className="detail" ref={detailRef}>
      <div className="detail__main">
        <img className="detail__photo" src={suite.image} alt={suite.alt} />
        <p className="label" data-reveal>
          {suite.audience}
        </p>
        <h2>The work it does</h2>
        <p className="detail__lede" data-reveal>
          {suite.description}
        </p>
        <ul className="detail__does">
          {suite.does.map((item) => (
            <li key={item} data-reveal>
              {item}
            </li>
          ))}
        </ul>
      </div>

      <aside className="detail__buy" ref={buyRef}>
        <p className="label">Buy this software</p>
        <h2>Send a request. We follow up by email.</h2>
        <p>No payment is taken here. Tell us who you are and we will continue the sale from our inbox.</p>
        {buyOpen ? (
          <RequestForm
            submitLabel="Send buy request"
            busyLabel="Sending…"
            successLabel="Request sent."
            onSubmit={(values) =>
              sendBuyRequest({
                suiteName: suite.name,
                name: values.name,
                email: values.email,
                organisation: values.organisation,
                note: values.note,
              })
            }
            fields={[
              { name: 'name', label: 'Your name', autoComplete: 'name' },
              { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
              {
                name: 'organisation',
                label: 'Organisation',
                autoComplete: 'organization',
                required: false,
              },
              { name: 'note', label: 'What do you need?', type: 'textarea' },
            ]}
          />
        ) : (
          <button className="btn btn--gold" type="button" onClick={openBuy}>
            Buy
          </button>
        )}
      </aside>

      {!buyOpen ? (
        <div className="detail__buy-dock">
          <button className="btn btn--gold" type="button" onClick={openBuy}>
            Buy
          </button>
        </div>
      ) : null}
    </section>
    </>
  )
}
