import { useEffect, useState } from 'react'

export default function useNearestChapter(selector) {
  const [active, setActive] = useState(0)

  useEffect(() => {
    let frame = 0

    const measure = () => {
      if (!selector) return
      const nodes = [...document.querySelectorAll(selector)]
      if (!nodes.length) return

      const mid = window.innerHeight * 0.5
      let best = 0
      let bestDist = Number.POSITIVE_INFINITY

      nodes.forEach((node, index) => {
        const rect = node.getBoundingClientRect()
        const center = rect.top + rect.height / 2
        const dist = Math.abs(center - mid)
        if (dist < bestDist) {
          bestDist = dist
          best = index
        }
      })

      setActive((current) => (current === best ? current : best))
    }

    const loop = () => {
      measure()
      frame = requestAnimationFrame(loop)
    }

    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [selector])

  return active
}
