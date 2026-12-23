import { useEffect, useRef } from 'react'
import PhotoStage from '../components/PhotoStage'
import useNearestChapter from '../lib/useNearestChapter'

const chapters = [
  {
    title: 'Mission',
    copy: 'We aim to digitize the world. We do this since software is the easiest way to erect effective systems for world processes in need of efficiency.',
    image: '/images/about-mission.jpg',
    alt: 'Nairobi skyline across the lake in Uhuru Park',
  },
  {
    title: 'Vision',
    copy: 'A world where every software, regardless of budget or reach, finds the people who need it with little to no hassle.',
    image: '/images/about-vision.jpg',
    alt: 'Hands holding a phone with a market chart',
  },
  {
    title: 'Goal',
    copy: 'Position ourselves at the center of that flow as the default channel where software easily meets its needs, making it easier to monetize and we earn our share of the value we help create.',
    image: '/images/about-goal.jpg',
    alt: 'Nairobi skyline seen from Uhuru Park',
  },
]

export default function About() {
  const pageRef = useRef(null)
  const active = useNearestChapter('[data-about-step]')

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
        images={chapters.map((chapter) => ({ src: chapter.image, alt: chapter.alt }))}
        active={active}
      />
      <section className="page-panel about-page reveal" ref={pageRef}>
        <div>
          <p className="label">About us</p>
          <h1>Hackstreet Boys Limited</h1>
        </div>
        <div className="about-page__grid">
          {chapters.map((chapter) => (
            <article key={chapter.title} data-about-step>
              <img src={chapter.image} alt={chapter.alt} />
              <h2>{chapter.title}</h2>
              <p>{chapter.copy}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
