let chapter = null
const listeners = new Set()

export function setHomeChapter(next) {
  const value = next || null
  if (chapter === value) return
  chapter = value
  listeners.forEach((listener) => listener())
}

export function getHomeChapter() {
  return chapter
}

export function subscribeHomeChapter(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
