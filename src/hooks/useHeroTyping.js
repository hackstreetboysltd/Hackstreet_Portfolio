import { useEffect, useState } from 'react'

const stillness = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function useHeroTyping(lines) {
  const still = stillness()
  const [step, setStep] = useState(still ? lines.length : 0)
  const [count, setCount] = useState(0)
  const [started, setStarted] = useState(still)

  useEffect(() => {
    if (still) {
      setStep(lines.length)
      return undefined
    }
    const boot = window.setTimeout(() => setStarted(true), 180)
    return () => window.clearTimeout(boot)
  }, [still, lines.length])

  useEffect(() => {
    if (still || !started || step >= lines.length) return undefined
    const line = lines[step]
    if (count < line.text.length) {
      const tick = window.setTimeout(() => setCount((n) => n + 1), line.ms)
      return () => window.clearTimeout(tick)
    }
    const pause = window.setTimeout(() => {
      setStep((n) => n + 1)
      setCount(0)
    }, line.pause ?? 90)
    return () => window.clearTimeout(pause)
  }, [still, started, step, count, lines])

  const shown = (id) => {
    const i = lines.findIndex((line) => line.id === id)
    if (i < 0) return ''
    if (still || step > i) return lines[i].text
    if (step < i) return ''
    return lines[i].text.slice(0, count)
  }

  const caret = (id) => !still && started && step < lines.length && lines[step].id === id

  return { shown, caret, done: still || step >= lines.length }
}
