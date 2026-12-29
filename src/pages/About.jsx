import { useEffect, useRef } from 'react'
import PhotoStage from '../components/PhotoStage'

const chapters = [
  {
    title: 'Vision',
    copy: 'A world where every software, regardless of budget or reach, finds the people who need it with little to no hassle.',
  },
  {
    title: 'Goal',
    copy: 'Position ourselves at the center of that flow as the default channel where software easily meets its needs, making it easier to monetize and we earn our share of the value we help create.',
  },
]

export default function About() {
  const pageRef = useRef(null)

  useEffect(() => {
    const page = pageRef.current
    if (!page) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      page.classList.add('is-in')
      return undefined
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          page.classList.add('is-in')
          observer.disconnect()
        }
      },
      { threshold: 0.2 },
    )

    observer.observe(page)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <PhotoStage
        images={[
          {
            src: '/images/about-mission.jpg',
            alt: 'Nairobi skyline across the lake in Uhuru Park',
          },
        ]}
        active={0}
      />
      <section className="page-panel about-page about-essay reveal" ref={pageRef}>
        <div className="about-essay__inner">
          <header className="about-essay__head">
            <h1 className="label">About Hackstreet Boys Limited</h1>
          </header>

          <p className="about-essay__lede">
            We aim to digitize the world. We do this since software is the easiest way to
            erect effective systems for world processes in need of efficiency.
          </p>

          {chapters.map((chapter) => (
            <article key={chapter.title} className="about-essay__block">
              <h2>{chapter.title}</h2>
              <p>{chapter.copy}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
