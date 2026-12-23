import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

let lenisInstance = null
let tickerFn = null

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function getLenis() {
  return lenisInstance
}

export function startSmoothScroll() {
  if (prefersReducedMotion() || lenisInstance) return undefined

  document.documentElement.style.scrollBehavior = 'auto'

  const lenis = new Lenis({
    lerp: 0.09,
    smoothWheel: true,
    syncTouch: true,
    autoRaf: false,
  })

  lenis.on('scroll', ScrollTrigger.update)
  tickerFn = (time) => {
    lenis.raf(time * 1000)
  }
  gsap.ticker.add(tickerFn)
  gsap.ticker.lagSmoothing(0)
  lenisInstance = lenis

  return () => {
    if (tickerFn) gsap.ticker.remove(tickerFn)
    lenis.destroy()
    lenisInstance = null
    tickerFn = null
  }
}

export function scrollToTop() {
  if (lenisInstance) {
    lenisInstance.scrollTo(0, { immediate: true })
    return
  }
  window.scrollTo(0, 0)
}
